"""LiteLLM client — supports arbitrary cloud and local providers via LiteLLM."""

from __future__ import annotations

import logging
import re
from typing import Any

from app.llm.gemini import _parse_json

logger = logging.getLogger(__name__)


class LiteLLMClient:
    """Multi-provider client using LiteLLM with optional multi-key rotation.

    Supports OpenAI, Anthropic, Groq, Mistral, Ollama, etc.
    Model format examples: 'groq/openai/gpt-oss-20b', 'openai/gpt-4o-mini'
    """

    def __init__(
        self,
        model: str = "groq/openai/gpt-oss-20b",
        api_key: str | None = None,
        critic_model: str | None = None,
        *,
        api_keys: list[str] | None = None,
        api_base: str | None = None,
    ) -> None:
        self.model = model
        self.critic_model = critic_model or model
        if api_keys:
            self.api_keys = [k.strip() for k in api_keys if k.strip()]
        elif api_key and api_key.strip():
            self.api_keys = [api_key.strip()]
        else:
            self.api_keys = []
        self.api_key = self.api_keys[0] if self.api_keys else None
        self.api_base = api_base
        self._current_index = 0

    def _next_api_key(self) -> str | None:
        if not self.api_keys:
            return None
        key = self.api_keys[self._current_index % len(self.api_keys)]
        self._current_index = (self._current_index + 1) % len(self.api_keys)
        return key

    async def _call(self, model: str, prompt: str, temperature: float) -> str:
        import asyncio
        import litellm

        total_attempts = max(len(self.api_keys) * 2, 5)
        delay = 1.5
        max_tokens_override: int | None = None
        last_exc: Exception | None = None
        for attempt in range(total_attempts):
            kwargs: dict[str, Any] = {
                "model": model,
                "messages": [{"role": "user", "content": prompt}],
                "temperature": temperature,
            }
            if max_tokens_override is not None:
                kwargs["max_tokens"] = max_tokens_override
            key = self._next_api_key()
            if key:
                kwargs["api_key"] = key
            if self.api_base:
                kwargs["api_base"] = self.api_base

            try:
                resp = await litellm.acompletion(**kwargs)
                return (resp.choices[0].message.content or "").strip()
            except litellm.exceptions.RateLimitError as exc:
                last_exc = exc
                if attempt < total_attempts - 1:
                    err_str = str(exc)
                    wait_s = delay
                    m = re.search(r"try again in\s+([0-9]+(?:\.[0-9]+)?)\s*s", err_str, re.I)
                    if m:
                        wait_s = max(wait_s, float(m.group(1)) + 0.5)
                    if "OTPM" in err_str or "reduce max_tokens" in err_str.lower():
                        max_tokens_override = 900
                        wait_s = max(wait_s, 60.0)
                    logger.warning(
                        "LiteLLM 429 on %s (attempt %d/%d); rotating key and sleeping %.1fs%s",
                        model,
                        attempt + 1,
                        total_attempts,
                        wait_s,
                        f" (capping max_tokens={max_tokens_override})" if max_tokens_override else "",
                    )
                    await asyncio.sleep(wait_s)
                    delay = min(delay * 1.5, 15.0)
                    continue
                raise
            except (
                litellm.exceptions.ServiceUnavailableError,
                litellm.exceptions.APIConnectionError,
                litellm.exceptions.InternalServerError,
                litellm.exceptions.Timeout,
            ) as exc:
                last_exc = exc
                if attempt < total_attempts - 1:
                    logger.warning(
                        "LiteLLM transient error on %s (attempt %d/%d): %s",
                        model,
                        attempt + 1,
                        total_attempts,
                        exc,
                    )
                    await asyncio.sleep(delay)
                    delay = min(delay * 1.5, 10.0)
                    continue
                raise
        assert last_exc is not None
        raise last_exc

    async def generate(self, prompt: str, *, temperature: float = 0.7) -> str:
        return await self._call(self.model, prompt, temperature)

    async def generate_json(
        self, prompt: str, *, temperature: float = 0.2
    ) -> dict:
        text = await self._call(self.critic_model, prompt, temperature)
        return _parse_json(text)
