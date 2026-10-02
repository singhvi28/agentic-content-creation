"""LLM usage logging wrapper."""

from __future__ import annotations

import logging
from contextvars import ContextVar
from typing import Any
from uuid import UUID

import time
from app.db.models import LlmUsage
from app.db.session import AsyncSessionLocal
from app.llm.gemini import LLMClient
from app.observability.langfuse import record_llm_generation

logger = logging.getLogger(__name__)

current_job_id: ContextVar[UUID | None] = ContextVar("current_job_id", default=None)


def _count_tokens(text: str) -> int:
    """Count tokens using tiktoken if available, otherwise fall back to char heuristic."""
    try:
        import tiktoken
        enc = tiktoken.get_encoding("cl100k_base")
        return len(enc.encode(text))
    except Exception:
        # Fallback: ~4 chars per token for English prose (rough but beats nothing)
        return max(1, (len(text) + 3) // 4)


def estimate_tokens(prompt: str, completion: str) -> int:
    return max(1, _count_tokens(prompt) + _count_tokens(completion))


class LoggingLLMClient:
    """Wraps any LLMClient, persists token usage rows, and records Langfuse traces."""

    def __init__(
        self,
        inner: LLMClient,
        *,
        provider: str,
        model: str,
        critic_model: str | None = None,
    ) -> None:
        self.inner = inner
        self.provider = provider
        self.model = model
        self.critic_model = critic_model or model

    async def _record(
        self,
        *,
        operation: str,
        model: str,
        prompt: str,
        completion: str,
        temperature: float,
        latency_seconds: float,
    ) -> None:
        job_id = current_job_id.get()
        tokens = estimate_tokens(prompt, completion)
        row = LlmUsage(
            job_id=job_id,
            provider=self.provider,
            model=model,
            operation=operation,
            prompt_chars=len(prompt),
            completion_chars=len(completion),
            estimated_tokens=tokens,
        )
        try:
            async with AsyncSessionLocal() as session:
                session.add(row)
                await session.commit()
        except Exception:
            logger.exception("Failed to record llm_usage")

        # Record generation to Langfuse
        record_llm_generation(
            operation=operation,
            model=model,
            prompt=prompt,
            completion=completion,
            provider=self.provider,
            temperature=temperature,
            estimated_tokens=tokens,
            job_id=job_id,
            latency_seconds=latency_seconds,
        )

    async def generate(self, prompt: str, *, temperature: float = 0.7) -> str:
        t0 = time.time()
        text = await self.inner.generate(prompt, temperature=temperature)
        latency = time.time() - t0
        await self._record(
            operation="generate",
            model=self.model,
            prompt=prompt,
            completion=text,
            temperature=temperature,
            latency_seconds=latency,
        )
        return text

    async def generate_json(
        self, prompt: str, *, temperature: float = 0.2
    ) -> dict[str, Any]:
        t0 = time.time()
        data = await self.inner.generate_json(prompt, temperature=temperature)
        latency = time.time() - t0
        # Approximate completion size from JSON string length
        completion = str(data)
        await self._record(
            operation="generate_json",
            model=self.critic_model,
            prompt=prompt,
            completion=completion,
            temperature=temperature,
            latency_seconds=latency,
        )
        return data
