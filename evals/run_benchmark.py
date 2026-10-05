"""Harness to run full pipeline vs 1-shot baseline benchmark across the evaluation dataset."""

from __future__ import annotations

import argparse
import asyncio
import json
import logging
import random
import time
from collections import defaultdict
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from numpy.random import default_rng

from app.bandit.thompson import ThompsonSamplingBandit
from app.config import get_settings
from app.llm.gemini import GeminiClient, LLMClient
from app.llm.litellm_client import LiteLLMClient
from app.llm.logging_client import estimate_tokens
from app.orchestrator.evaluator import critique_draft
from app.orchestrator.prompts import draft_prompt, plan_prompt, revise_prompt
from app.platforms import get_preset, preset_rules_block
from evals.dataset import DATASET, EvalBrief
from evals.judge import judge_pairwise

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("evals.benchmark")


class TokenCountingLLMClient:
    """Wraps any LLMClient and tracks prompt/completion tokens & call count per run."""

    def __init__(self, inner: LLMClient) -> None:
        self.inner = inner
        self.total_tokens = 0
        self.call_count = 0

    async def generate(self, prompt: str, *, temperature: float = 0.7) -> str:
        text = await self.inner.generate(prompt, temperature=temperature)
        self.total_tokens += estimate_tokens(prompt, text)
        self.call_count += 1
        return text

    async def generate_json(
        self, prompt: str, *, temperature: float = 0.2
    ) -> dict:
        data = await self.inner.generate_json(prompt, temperature=temperature)
        self.total_tokens += estimate_tokens(prompt, json.dumps(data))
        self.call_count += 1
        return data


@dataclass
class CandidateRun:
    text: str
    tokens: int
    calls: int
    latency: float
    rounds: int
    meta: dict[str, Any]


async def run_1shot_baseline(
    client: LLMClient, brief: str, platform: str
) -> CandidateRun:
    """Run direct 1-shot generation prompt."""
    preset = get_preset(platform)
    rules = preset_rules_block(preset)
    format_hint = (
        "Use Markdown formatting."
        if preset.formatting == "markdown"
        else "Use plain text only."
    )
    thread_hint = (
        "Format as a numbered thread (1/, 2/, …). Respect per-post character limit strictly."
        if preset.structure == "thread"
        else ""
    )

    prompt = f"""You are a professional content creator. Write a finished piece directly based on this brief.

{rules}
{format_hint}
{thread_hint}

Brief:
{brief}

Return only the finished content — no preamble, no meta commentary."""

    counter = TokenCountingLLMClient(client)
    t0 = time.time()
    completion = await counter.generate(prompt, temperature=0.7)
    latency = time.time() - t0

    return CandidateRun(
        text=completion,
        tokens=counter.total_tokens,
        calls=counter.call_count,
        latency=latency,
        rounds=1,
        meta={"prompt_type": "1-shot-direct"},
    )


async def run_full_pipeline_candidate(
    client: LLMClient,
    brief: str,
    platform: str,
    *,
    bandit: ThompsonSamplingBandit,
) -> CandidateRun:
    """Run full loop: Plan -> Draft -> Critique -> Revise -> Finalize."""
    settings = get_settings()
    arm = bandit.select_arm(platform, [])
    style = arm.prompt_style

    counter = TokenCountingLLMClient(client)
    t0 = time.time()

    # Step 1: Plan
    p_prompt = plan_prompt(brief, platform, style)
    plan = await counter.generate(p_prompt, temperature=0.5)

    # Step 2: Draft
    d_prompt = draft_prompt(brief, platform, style, plan)
    current_draft = await counter.generate(d_prompt, temperature=0.7)

    # Step 3: Critique & Revise loop (mirrors app/orchestrator/helpers.py)
    revision_rounds = 0
    max_rounds = settings.max_revision_rounds
    critique_history = []

    for rev_round in range(1, max_rounds + 1):
        critique = await critique_draft(counter, brief, platform, current_draft)
        critique_history.append(
            {
                "round": rev_round - 1,
                "score": critique.critic_score,
                "notes": critique.critic_notes,
                "length_score": critique.length_score,
            }
        )

        if (
            critique.critic_score >= settings.critic_score_threshold
            and critique.length_score >= 8.0
        ):
            break

        length_note = ""
        if critique.length_score < 8.0:
            length_note = (
                " Also shorten to fit the platform length cap "
                f"(length_score={critique.length_score})."
            )

        r_prompt = revise_prompt(
            brief,
            current_draft,
            critique.critic_notes + length_note,
            platform=platform,
        )
        current_draft = await counter.generate(r_prompt, temperature=0.7)
        revision_rounds += 1

    # Final critique if max_rounds revisions ran (to score final draft consistently)
    if revision_rounds == max_rounds:
        final_critique = await critique_draft(counter, brief, platform, current_draft)
        critique_history.append(
            {
                "round": revision_rounds,
                "score": final_critique.critic_score,
                "notes": final_critique.critic_notes,
                "length_score": final_critique.length_score,
            }
        )

    latency = time.time() - t0

    return CandidateRun(
        text=current_draft,
        tokens=counter.total_tokens,
        calls=counter.call_count,
        latency=latency,
        rounds=revision_rounds,
        meta={
            "prompt_style": style,
            "plan": plan,
            "critique_history": critique_history,
        },
    )


async def evaluate_single_brief(
    gen_client: LLMClient,
    judge_client: LLMClient,
    item: EvalBrief,
    *,
    bandit: ThompsonSamplingBandit,
    rng: random.Random,
    delay: float = 0.5,
) -> dict[str, Any]:
    logger.info("Evaluating [%s] %s on %s...", item.id, item.topic, item.platform)

    # 1. Run 1-shot baseline
    base_run = await run_1shot_baseline(gen_client, item.brief, item.platform)
    if not base_run.text.strip():
        raise RuntimeError(f"Empty 1-shot baseline output for {item.id}")
    if delay > 0:
        await asyncio.sleep(delay)

    # 2. Run Full Pipeline
    pipe_run = await run_full_pipeline_candidate(
        gen_client, item.brief, item.platform, bandit=bandit
    )
    if not pipe_run.text.strip():
        raise RuntimeError(f"Empty pipeline output for {item.id}")
    if delay > 0:
        await asyncio.sleep(delay)

    # 3. Blind Head-to-Head Judge
    judge_res = await judge_pairwise(
        judge_client,
        item.brief,
        item.platform,
        baseline_text=base_run.text,
        pipeline_text=pipe_run.text,
        rng=rng,
    )
    if delay > 0:
        await asyncio.sleep(delay)

    logger.info(
        "Finished [%s] -> Winner: %s | Style: %s | Tokens: Base %d (%dc) vs Pipe %d (%dc) | Latency: %.1fs vs %.1fs",
        item.id,
        judge_res.winner.upper(),
        pipe_run.meta.get("prompt_style"),
        base_run.tokens,
        base_run.calls,
        pipe_run.tokens,
        pipe_run.calls,
        base_run.latency,
        pipe_run.latency,
    )

    return {
        "id": item.id,
        "topic": item.topic,
        "category": item.category,
        "platform": item.platform,
        "brief": item.brief,
        "baseline": {
            "text": base_run.text,
            "tokens": base_run.tokens,
            "calls": base_run.calls,
            "latency_seconds": round(base_run.latency, 2),
            "rounds": base_run.rounds,
        },
        "pipeline": {
            "text": pipe_run.text,
            "tokens": pipe_run.tokens,
            "calls": pipe_run.calls,
            "latency_seconds": round(pipe_run.latency, 2),
            "revision_rounds": pipe_run.rounds,
            "style": pipe_run.meta.get("prompt_style"),
            "critiques": pipe_run.meta.get("critique_history"),
        },
        "judge": {
            "winner": judge_res.winner,
            "confidence": judge_res.confidence,
            "swapped": judge_res.swapped,
            "reasoning": judge_res.reasoning,
            "baseline_scores": asdict(judge_res.baseline_score),
            "pipeline_scores": asdict(judge_res.pipeline_score),
            "baseline_metrics": asdict(judge_res.baseline_metrics),
            "pipeline_metrics": asdict(judge_res.pipeline_metrics),
        },
    }


def _avg(values: list[float]) -> float:
    return sum(values) / len(values) if values else 0.0


def _fmt_delta(delta: float, suffix: str = "") -> str:
    sign = "+" if delta >= 0 else ""
    return f"{sign}{delta:.2f}{suffix}"


def generate_markdown_report(
    results: list[dict[str, Any]],
    elapsed_total: float,
    *,
    provider: str,
    gen_model: str,
    judge_model: str,
    key_count: int,
) -> str:
    n = len(results)
    if n == 0:
        return "# Benchmark Report: Empty Results\n"

    pipeline_wins = sum(1 for r in results if r["judge"]["winner"] == "pipeline")
    baseline_wins = sum(1 for r in results if r["judge"]["winner"] == "baseline")
    ties = sum(1 for r in results if r["judge"]["winner"] == "tie")

    pipe_win_pct = round(100.0 * pipeline_wins / n, 1)
    base_win_pct = round(100.0 * baseline_wins / n, 1)
    tie_pct = round(100.0 * ties / n, 1)

    avg_base_tokens = _avg([r["baseline"]["tokens"] for r in results])
    avg_pipe_tokens = _avg([r["pipeline"]["tokens"] for r in results])
    token_mult = round(avg_pipe_tokens / max(1.0, avg_base_tokens), 2)

    avg_base_latency = _avg([r["baseline"]["latency_seconds"] for r in results])
    avg_pipe_latency = _avg([r["pipeline"]["latency_seconds"] for r in results])
    latency_mult = round(avg_pipe_latency / max(0.01, avg_base_latency), 2)

    avg_base_hook = _avg([r["judge"]["baseline_scores"]["hook_score"] for r in results])
    avg_pipe_hook = _avg([r["judge"]["pipeline_scores"]["hook_score"] for r in results])
    avg_base_struct = _avg([r["judge"]["baseline_scores"]["structure_score"] for r in results])
    avg_pipe_struct = _avg([r["judge"]["pipeline_scores"]["structure_score"] for r in results])
    avg_base_style = _avg([r["judge"]["baseline_scores"]["platform_style_score"] for r in results])
    avg_pipe_style = _avg([r["judge"]["pipeline_scores"]["platform_style_score"] for r in results])

    avg_base_overall = (avg_base_hook + avg_base_struct + avg_base_style) / 3.0
    avg_pipe_overall = (avg_pipe_hook + avg_pipe_struct + avg_pipe_style) / 3.0

    avg_base_flesch = _avg([r["judge"]["baseline_metrics"]["flesch_reading_ease"] for r in results])
    avg_pipe_flesch = _avg([r["judge"]["pipeline_metrics"]["flesch_reading_ease"] for r in results])
    avg_base_length = _avg([r["judge"]["baseline_metrics"]["length_compliance"] for r in results])
    avg_pipe_length = _avg([r["judge"]["pipeline_metrics"]["length_compliance"] for r in results])
    avg_base_rep = _avg([r["judge"]["baseline_metrics"]["repetition_penalty"] for r in results])
    avg_pipe_rep = _avg([r["judge"]["pipeline_metrics"]["repetition_penalty"] for r in results])

    avg_revisions = _avg([r["pipeline"]["revision_rounds"] for r in results])

    # Per-platform breakdown
    by_platform: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for r in results:
        by_platform[r["platform"]].append(r)

    platform_rows = []
    for plat, items in by_platform.items():
        pn = len(items)
        pw = sum(1 for r in items if r["judge"]["winner"] == "pipeline")
        bw = sum(1 for r in items if r["judge"]["winner"] == "baseline")
        pt = sum(1 for r in items if r["judge"]["winner"] == "tie")
        pb_tok = _avg([r["baseline"]["tokens"] for r in items])
        pp_tok = _avg([r["pipeline"]["tokens"] for r in items])
        pb_len = _avg([r["judge"]["baseline_metrics"]["length_compliance"] for r in items])
        pp_len = _avg([r["judge"]["pipeline_metrics"]["length_compliance"] for r in items])
        pb_ov = _avg([
            (
                r["judge"]["baseline_scores"]["hook_score"]
                + r["judge"]["baseline_scores"]["structure_score"]
                + r["judge"]["baseline_scores"]["platform_style_score"]
            ) / 3.0
            for r in items
        ])
        pp_ov = _avg([
            (
                r["judge"]["pipeline_scores"]["hook_score"]
                + r["judge"]["pipeline_scores"]["structure_score"]
                + r["judge"]["pipeline_scores"]["platform_style_score"]
            ) / 3.0
            for r in items
        ])
        platform_rows.append(
            f"| `{plat}` | {pn} | {pw}W / {bw}L / {pt}T | "
            f"{pp_ov:.2f} vs {pb_ov:.2f} ({_fmt_delta(pp_ov - pb_ov)}) | "
            f"{pp_len:.2f} vs {pb_len:.2f} ({_fmt_delta(pp_len - pb_len)}) | "
            f"{pp_tok:.0f} vs {pb_tok:.0f} ({pp_tok / max(1.0, pb_tok):.2f}x) |"
        )

    platform_table = "\n".join(platform_rows)

    md = f"""# Empirical Benchmark Report: 1-Shot Baseline vs. Content Pipeline

**Date:** {datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")}  
**Provider:** `{provider}` ({key_count} rotating API keys)  
**Generator & Critic Model:** `{gen_model}`  
**Blind Pairwise Judge Model:** `{judge_model}` (50/50 randomized A/B position swapping)  
**Total Evaluation Briefs:** {n}  
**Total Wall-Clock Time:** {round(elapsed_total, 1)}s (~{round(elapsed_total / 60, 1)} mins)  

---

## 1. Executive Summary & Overall Delta

| Metric | 1-Shot Direct Baseline | Full Pipeline (Plan→Draft→Critique→Revise) | Delta / Ratio |
|---|:---:|:---:|:---:|
| **Blind Judge Win Rate** | **{base_win_pct}%** ({baseline_wins}/{n}) | **{pipe_win_pct}%** ({pipeline_wins}/{n}) | **{tie_pct}%** ties ({ties}/{n}) |
| **Avg Tokens / Brief** | {int(round(avg_base_tokens))} tokens | {int(round(avg_pipe_tokens))} tokens | **{token_mult}x compute cost** |
| **Avg Latency / Brief** | {round(avg_base_latency, 2)}s | {round(avg_pipe_latency, 2)}s | **{latency_mult}x wall time** |
| **Avg Revision Rounds** | 0 | {round(avg_revisions, 2)} | max=2 |
| **Judge Composite (1-10)** | {round(avg_base_overall, 2)} | {round(avg_pipe_overall, 2)} | **{_fmt_delta(avg_pipe_overall - avg_base_overall)}** |
| **Hook & Engagement (1-10)** | {round(avg_base_hook, 2)} | {round(avg_pipe_hook, 2)} | **{_fmt_delta(avg_pipe_hook - avg_base_hook)}** |
| **Structure & Depth (1-10)** | {round(avg_base_struct, 2)} | {round(avg_pipe_struct, 2)} | **{_fmt_delta(avg_pipe_struct - avg_base_struct)}** |
| **Platform Native Tone (1-10)** | {round(avg_base_style, 2)} | {round(avg_pipe_style, 2)} | **{_fmt_delta(avg_pipe_style - avg_base_style)}** |
| **Length Compliance (1-10)** | {round(avg_base_length, 2)} | {round(avg_pipe_length, 2)} | **{_fmt_delta(avg_pipe_length - avg_base_length)}** |
| **Flesch Readability (1-10)** | {round(avg_base_flesch, 2)} | {round(avg_pipe_flesch, 2)} | **{_fmt_delta(avg_pipe_flesch - avg_base_flesch)}** |
| **Low Repetition (1-10)** | {round(avg_base_rep, 2)} | {round(avg_pipe_rep, 2)} | **{_fmt_delta(avg_pipe_rep - avg_base_rep)}** |

---

## 2. Per-Platform Breakdown

| Platform | Briefs | Pipeline Record (W/L/T) | Judge Avg (Pipe vs Base) | Length Compliance (Pipe vs Base) | Tokens (Pipe vs Base) |
|---|:---:|:---:|:---:|:---:|:---:|
{platform_table}

---

## 3. Granular Brief-by-Brief Results

| ID | Platform | Topic | Winner | Baseline (Tokens / Latency) | Pipeline (Tokens / Latency / Revs) | Judge Summary |
|---|---|---|:---:|:---:|:---:|---|
"""

    for r in results:
        b = r["baseline"]
        p = r["pipeline"]
        j = r["judge"]
        reason = j["reasoning"].replace("\n", " ").replace("|", "/")
        if len(reason) > 140:
            reason = reason[:137] + "..."
        md += (
            f"| `{r['id']}` | {r['platform']} | {r['topic']} | **{j['winner'].upper()}** | "
            f"{b['tokens']}t / {b['latency_seconds']}s | "
            f"{p['tokens']}t / {p['latency_seconds']}s ({p['revision_rounds']}r) | "
            f"{reason} |\n"
        )

    return md


def build_eval_clients(
    provider: str,
    gen_model: str | None,
    judge_model: str | None,
) -> tuple[LLMClient, LLMClient, str, str, int]:
    settings = get_settings()
    prov = provider.lower().strip()
    if prov == "auto":
        prov = "groq" if settings.groq_api_keys else "gemini"

    if prov == "groq":
        keys = settings.groq_api_keys
        if not keys:
            raise RuntimeError("No GROQ_API_KEY* configured")
        g_model = gen_model or "groq/qwen/qwen3.8-27b"
        j_model = judge_model or "groq/openai/gpt-oss-120b"
        gen_client: LLMClient = LiteLLMClient(model=g_model, api_keys=keys, critic_model=g_model)
        judge_client: LLMClient = LiteLLMClient(model=j_model, api_keys=keys, critic_model=j_model)
        return gen_client, judge_client, g_model, j_model, len(keys)

    if prov == "gemini":
        keys = settings.gemini_api_keys
        if not keys:
            raise RuntimeError("No GEMINI_API_KEY* configured")
        g_model = gen_model or settings.gemini_model
        j_model = judge_model or settings.gemini_critic_model
        gen_client = GeminiClient(model=g_model, critic_model=g_model, api_keys=keys)
        judge_client = GeminiClient(model=j_model, critic_model=j_model, api_keys=keys)
        return gen_client, judge_client, g_model, j_model, len(keys)

    raise ValueError(f"Unsupported provider: {provider}")


def _save_outputs(
    results: list[dict[str, Any]],
    elapsed: float,
    *,
    provider: str,
    gen_model: str,
    judge_model: str,
    key_count: int,
) -> None:
    order = {item.id: idx for idx, item in enumerate(DATASET)}
    ordered_results = sorted(results, key=lambda r: order.get(r.get("id", ""), 9999))

    out_dir = Path("evals")
    out_dir.mkdir(exist_ok=True)
    json_path = out_dir / "benchmark_results.json"
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(ordered_results, f, indent=2)

    report_md = generate_markdown_report(
        ordered_results,
        elapsed,
        provider=provider,
        gen_model=gen_model,
        judge_model=judge_model,
        key_count=key_count,
    )
    report_path = out_dir / "BENCHMARK_REPORT.md"
    with open(report_path, "w", encoding="utf-8") as f:
        f.write(report_md)


async def main() -> None:
    parser = argparse.ArgumentParser(description="Run 1-shot vs Full Pipeline Benchmark")
    parser.add_argument("--samples", type=int, default=25, help="Number of briefs to evaluate (max 25)")
    parser.add_argument("--delay", type=float, default=0.5, help="Delay in seconds between phases")
    parser.add_argument("--provider", type=str, default="auto", choices=["auto", "groq", "gemini"])
    parser.add_argument("--model", type=str, default=None, help="Override generator/critic model")
    parser.add_argument("--judge-model", type=str, default=None, help="Override blind judge model")
    parser.add_argument("--seed", type=int, default=42, help="RNG seed for bandit & judge position swap")
    parser.add_argument("--resume", action="store_true", help="Resume from existing evals/benchmark_results.json")
    args = parser.parse_args()

    gen_client, judge_client, gen_model, judge_model, key_count = build_eval_clients(
        args.provider, args.model, args.judge_model
    )
    prov_label = "groq" if (args.provider == "auto" and get_settings().groq_api_keys) or args.provider == "groq" else "gemini"

    dataset = DATASET[: args.samples]
    results: list[dict[str, Any]] = []
    done_ids: set[str] = set()

    json_path = Path("evals/benchmark_results.json")
    if args.resume and json_path.exists():
        try:
            existing = json.loads(json_path.read_text(encoding="utf-8"))
            if isinstance(existing, list):
                results = existing
                done_ids = {r["id"] for r in results if isinstance(r, dict) and "id" in r}
                logger.info("Resuming from %d previously completed briefs", len(done_ids))
        except Exception as exc:
            logger.warning("Could not load existing results for resume: %s", exc)

    bandit = ThompsonSamplingBandit(rng=default_rng(args.seed))
    rng = random.Random(args.seed)
    total_start = time.time()

    logger.info(
        "Starting benchmark: samples=%d, provider=%s (%d keys), gen=%s, judge=%s",
        len(dataset),
        prov_label,
        key_count,
        gen_model,
        judge_model,
    )

    for i, item in enumerate(dataset):
        if item.id in done_ids:
            logger.info("Skipping [%s] (already completed)", item.id)
            continue
        logger.info("=== Progress: %d/%d ===", i + 1, len(dataset))
        try:
            res = await evaluate_single_brief(
                gen_client,
                judge_client,
                item,
                bandit=bandit,
                rng=rng,
                delay=args.delay,
            )
            results.append(res)
            done_ids.add(item.id)
            # Incremental checkpoint after every brief
            _save_outputs(
                results,
                time.time() - total_start,
                provider=prov_label,
                gen_model=gen_model,
                judge_model=judge_model,
                key_count=key_count,
            )
        except Exception as exc:
            logger.exception("Failed on brief %s: %s", item.id, exc)

    total_elapsed = time.time() - total_start
    _save_outputs(
        results,
        total_elapsed,
        provider=prov_label,
        gen_model=gen_model,
        judge_model=judge_model,
        key_count=key_count,
    )
    report_text = Path("evals/BENCHMARK_REPORT.md").read_text(encoding="utf-8")
    print("\n" + report_text)


if __name__ == "__main__":
    asyncio.run(main())
