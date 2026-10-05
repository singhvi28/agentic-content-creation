"""Blind Pairwise Judge and deterministic scoring metrics for evaluation."""

from __future__ import annotations

import json
import random
import re
from dataclasses import dataclass
from typing import Literal

from app.llm.gemini import LLMClient
from app.orchestrator.evaluator import flesch_to_0_10, length_score_0_10, repetition_score_0_10
from app.platforms import get_preset

DecisionType = Literal["baseline", "pipeline", "tie"]


@dataclass
class TextMetrics:
    word_count: int
    char_count: int
    flesch_reading_ease: float
    repetition_penalty: float
    length_compliance: float


@dataclass
class JudgeScore:
    hook_score: float
    structure_score: float
    platform_style_score: float
    reasoning: str


@dataclass
class PairwiseResult:
    winner: DecisionType
    confidence: float
    reasoning: str
    swapped: bool
    baseline_score: JudgeScore
    pipeline_score: JudgeScore
    baseline_metrics: TextMetrics
    pipeline_metrics: TextMetrics


def compute_metrics(text: str, platform: str) -> TextMetrics:
    preset = get_preset(platform)
    words = len(re.findall(r"\b\w+\b", text))
    chars = len(text)
    try:
        import textstat
        flesch_raw = float(textstat.flesch_reading_ease(text))
    except Exception:
        flesch_raw = 50.0

    flesch = flesch_to_0_10(flesch_raw)
    rep = repetition_score_0_10(text)
    length = length_score_0_10(text, preset)

    return TextMetrics(
        word_count=words,
        char_count=chars,
        flesch_reading_ease=flesch,
        repetition_penalty=rep,
        length_compliance=length,
    )


JUDGE_SYSTEM_PROMPT = """You are an expert editorial judge and senior content strategist.
Your job is to compare two candidate drafts written for a specific brief and platform.
You will evaluate both drafts blindly without knowing how they were produced.

Criteria:
1. Hook & First-Line Engagement: Does it grab attention immediately without cheap clickbait?
2. Structure, Depth & Value: Is it logically organized with substance, concrete specifics, and actionable insights?
3. Platform Formatting & Native Tone: Does it feel native to the requested platform (e.g. whitespace for LinkedIn, tight numbered tweets for Twitter threads, scannable headers for Medium, personal tone for Newsletters)?
4. Style & Clarity: Is it clear, compelling, free of repetitive corporate filler, and pleasant to read?

Output JSON format strictly:
{
  "draft_A": {
    "hook_score": <1-10 float>,
    "structure_score": <1-10 float>,
    "platform_style_score": <1-10 float>,
    "reasoning": "<concise evaluation of draft A>"
  },
  "draft_B": {
    "hook_score": <1-10 float>,
    "structure_score": <1-10 float>,
    "platform_style_score": <1-10 float>,
    "reasoning": "<concise evaluation of draft B>"
  },
  "winner": "A" | "B" | "tie",
  "confidence": <0.5 - 1.0 float>,
  "comparative_summary": "<why one beat the other or why they are equal>"
}"""


async def judge_pairwise(
    client: LLMClient,
    brief: str,
    platform: str,
    baseline_text: str,
    pipeline_text: str,
    *,
    rng: random.Random | None = None,
) -> PairwiseResult:
    """Run a blind pairwise comparison between baseline and pipeline text, with random swap to avoid positional bias."""
    # Deterministic metrics
    base_m = compute_metrics(baseline_text, platform)
    pipe_m = compute_metrics(pipeline_text, platform)

    # 50% random chance to swap position A vs B
    chooser = rng if rng is not None else random
    swap = chooser.choice([True, False])
    if swap:
        draft_a, draft_b = pipeline_text, baseline_text
        label_a, label_b = "pipeline", "baseline"
    else:
        draft_a, draft_b = baseline_text, pipeline_text
        label_a, label_b = "baseline", "pipeline"

    preset = get_preset(platform)

    prompt = f"""{JUDGE_SYSTEM_PROMPT}

Platform: {preset.label}
Brief:
{brief}

=== DRAFT A ===
{draft_a}

=== DRAFT B ===
{draft_b}

Evaluate both drafts based on the platform guidelines and provide your structured JSON judgment."""

    result = await client.generate_json(prompt, temperature=0.1)

    raw_winner = str(result.get("winner", "tie")).strip().upper()
    if raw_winner == "A":
        winner = label_a
    elif raw_winner == "B":
        winner = label_b
    else:
        winner = "tie"

    a_eval = result.get("draft_A", {})
    b_eval = result.get("draft_B", {})

    score_a = JudgeScore(
        hook_score=float(a_eval.get("hook_score", 5.0)),
        structure_score=float(a_eval.get("structure_score", 5.0)),
        platform_style_score=float(a_eval.get("platform_style_score", 5.0)),
        reasoning=str(a_eval.get("reasoning", "")),
    )
    score_b = JudgeScore(
        hook_score=float(b_eval.get("hook_score", 5.0)),
        structure_score=float(b_eval.get("structure_score", 5.0)),
        platform_style_score=float(b_eval.get("platform_style_score", 5.0)),
        reasoning=str(b_eval.get("reasoning", "")),
    )

    if swap:
        pipe_score, base_score = score_a, score_b
    else:
        base_score, pipe_score = score_a, score_b

    confidence = float(result.get("confidence", 0.8))
    summary = str(result.get("comparative_summary", ""))

    return PairwiseResult(
        winner=winner,
        confidence=confidence,
        reasoning=summary,
        swapped=swap,
        baseline_score=base_score,
        pipeline_score=pipe_score,
        baseline_metrics=base_m,
        pipeline_metrics=pipe_m,
    )
