"""Langfuse observability integration for agentic content pipeline."""

from __future__ import annotations

import contextlib
import logging
import os
import time
import uuid
from contextvars import ContextVar
from typing import Any, AsyncGenerator, Generator

from app.config import get_settings

logger = logging.getLogger(__name__)

# Context variable to correlate pipeline operations with the active job/trace
current_trace_id: ContextVar[str | None] = ContextVar("current_trace_id", default=None)

_langfuse_client = None
_client_initialized = False


def _to_trace_id(val: uuid.UUID | str) -> str:
    """Normalize UUID or string to 32-char hex trace ID matching OpenTelemetry specs."""
    if isinstance(val, uuid.UUID):
        return val.hex
    try:
        return uuid.UUID(str(val)).hex
    except Exception:
        # Pad or truncate string to 32 hex characters if possible, or use md5
        import hashlib
        return hashlib.md5(str(val).encode("utf-8")).hexdigest()


def get_langfuse():
    """Get or create singleton Langfuse client if configured and enabled."""
    global _langfuse_client, _client_initialized
    if _client_initialized:
        return _langfuse_client

    settings = get_settings()
    if not settings.is_langfuse_enabled:
        _client_initialized = True
        _langfuse_client = None
        return None

    try:
        from langfuse import Langfuse

        # Synchronize environment variables for standard Langfuse / OpenTelemetry auto-discovery
        if settings.langfuse_public_key:
            os.environ["LANGFUSE_PUBLIC_KEY"] = settings.langfuse_public_key
        if settings.langfuse_secret_key:
            os.environ["LANGFUSE_SECRET_KEY"] = settings.langfuse_secret_key
        if settings.langfuse_host:
            os.environ["LANGFUSE_HOST"] = settings.langfuse_host
            os.environ["LANGFUSE_BASE_URL"] = settings.langfuse_host

        _langfuse_client = Langfuse(
            public_key=settings.langfuse_public_key,
            secret_key=settings.langfuse_secret_key,
            host=settings.langfuse_host,
        )
        logger.info("Langfuse observability initialized successfully (host=%s)", settings.langfuse_host)
    except Exception as exc:
        logger.warning("Failed to initialize Langfuse client: %s", exc)
        _langfuse_client = None

    _client_initialized = True
    return _langfuse_client


def reset_langfuse_client() -> None:
    """Reset cached client (useful for unit tests with dynamic settings)."""
    global _langfuse_client, _client_initialized
    _langfuse_client = None
    _client_initialized = False


def flush_langfuse() -> None:
    """Flush pending Langfuse observations to remote server."""
    client = get_langfuse()
    if client is not None:
        try:
            client.flush()
        except Exception as exc:
            logger.warning("Failed to flush Langfuse: %s", exc)


def shutdown_langfuse() -> None:
    """Shutdown Langfuse client gracefully on process exit."""
    client = get_langfuse()
    if client is not None:
        try:
            client.shutdown()
        except Exception as exc:
            logger.warning("Failed to shutdown Langfuse: %s", exc)


@contextlib.asynccontextmanager
async def trace_pipeline(
    job_id: uuid.UUID | str,
    job_type: str,
    brief: str,
    *,
    platform: str | None = None,
    platforms: list[str] | None = None,
    ab_variants: int | None = None,
    llm_model: str | None = None,
    prompt_template_id: uuid.UUID | str | None = None,
) -> AsyncGenerator[Any, None]:
    """Context manager to trace an entire content generation pipeline run in Langfuse."""
    trace_id = _to_trace_id(job_id)
    token = current_trace_id.set(trace_id)
    client = get_langfuse()

    metadata: dict[str, Any] = {
        "job_id": str(job_id),
        "job_type": job_type,
        "brief": brief,
    }
    if platform:
        metadata["platform"] = platform
    if platforms:
        metadata["platforms"] = platforms
    if ab_variants:
        metadata["ab_variants"] = ab_variants
    if llm_model:
        metadata["llm_model"] = llm_model
    if prompt_template_id:
        metadata["prompt_template_id"] = str(prompt_template_id)

    span = None
    if client is not None:
        try:
            span = client.start_observation(
                name=f"content_pipeline_{job_type}",
                as_type="chain",
                trace_context={"trace_id": trace_id},
                input={"brief": brief, "platform": platform or platforms},
                metadata=metadata,
            )
        except Exception as exc:
            logger.debug("Failed to start Langfuse pipeline trace: %s", exc)

    start_time = time.time()
    try:
        yield span
        if span is not None:
            try:
                span.update(
                    level="DEFAULT",
                    metadata={**metadata, "duration_seconds": round(time.time() - start_time, 2)},
                )
                span.end()
            except Exception as exc:
                logger.debug("Failed to end Langfuse pipeline span: %s", exc)
    except Exception as exc:
        if span is not None:
            try:
                span.update(
                    level="ERROR",
                    status_message=str(exc)[:500],
                    metadata={**metadata, "error": str(exc)},
                )
                span.end()
            except Exception:
                pass
        raise
    finally:
        current_trace_id.reset(token)


def record_llm_generation(
    *,
    operation: str,
    model: str,
    prompt: str,
    completion: str,
    provider: str,
    temperature: float = 0.7,
    estimated_tokens: int = 0,
    job_id: uuid.UUID | str | None = None,
    latency_seconds: float | None = None,
) -> None:
    """Record an LLM call generation to Langfuse."""
    client = get_langfuse()
    if client is None:
        return

    effective_trace_id = None
    if job_id is not None:
        effective_trace_id = _to_trace_id(job_id)
    else:
        ctx_id = current_trace_id.get()
        if ctx_id:
            effective_trace_id = ctx_id

    trace_context = {"trace_id": effective_trace_id} if effective_trace_id else None

    try:
        gen = client.start_observation(
            name=f"llm_{operation}",
            as_type="generation",
            trace_context=trace_context,
            model=model,
            input=prompt,
            output=completion,
            model_parameters={"temperature": temperature, "provider": provider},
            usage_details={
                "total": estimated_tokens,
            },
            metadata={
                "provider": provider,
                "operation": operation,
                "job_id": str(job_id) if job_id else None,
                "latency_seconds": round(latency_seconds, 3) if latency_seconds is not None else None,
            },
        )
        gen.end()
    except Exception as exc:
        logger.debug("Failed to record Langfuse generation: %s", exc)


def record_critic_score(
    job_id: uuid.UUID | str,
    score: float,
    *,
    notes: str | None = None,
    metadata: dict | None = None,
) -> None:
    """Record automated copy editor / critic score to Langfuse trace."""
    client = get_langfuse()
    if client is None:
        return

    trace_id = _to_trace_id(job_id)
    try:
        client.create_score(
            trace_id=trace_id,
            name="critic_score",
            value=float(score),
            comment=notes,
            metadata=metadata,
        )
    except Exception as exc:
        logger.debug("Failed to record critic score in Langfuse: %s", exc)


def record_cross_surface_score(
    job_id: uuid.UUID | str,
    score: float,
    *,
    notes: str | None = None,
    metadata: dict | None = None,
) -> None:
    """Record campaign cross-surface consistency score to Langfuse trace."""
    client = get_langfuse()
    if client is None:
        return

    trace_id = _to_trace_id(job_id)
    try:
        client.create_score(
            trace_id=trace_id,
            name="cross_surface_score",
            value=float(score),
            comment=notes,
            metadata=metadata,
        )
    except Exception as exc:
        logger.debug("Failed to record cross-surface score in Langfuse: %s", exc)


def record_human_feedback(
    job_id: uuid.UUID | str,
    rating: int,
    *,
    scope: str = "asset",
    edited_text: str | None = None,
    content_version_id: uuid.UUID | str | None = None,
) -> None:
    """Record human star rating and feedback to Langfuse trace."""
    client = get_langfuse()
    if client is None:
        return

    trace_id = _to_trace_id(job_id)
    try:
        client.create_score(
            trace_id=trace_id,
            name="human_rating",
            value=float(rating),
            comment=edited_text or f"Feedback scope: {scope}",
            metadata={
                "scope": scope,
                "has_edited_text": bool(edited_text),
                "content_version_id": str(content_version_id) if content_version_id else None,
            },
        )
    except Exception as exc:
        logger.debug("Failed to record human feedback in Langfuse: %s", exc)


def record_ab_choice(
    job_id: uuid.UUID | str,
    winner_version_id: uuid.UUID | str,
    *,
    winner_style: str | None = None,
    variant_index: int | None = None,
) -> None:
    """Record A/B winner selection score in Langfuse."""
    client = get_langfuse()
    if client is None:
        return

    trace_id = _to_trace_id(job_id)
    try:
        client.create_score(
            trace_id=trace_id,
            name="ab_choice_winner",
            value=1.0,
            comment=f"Selected winner variant #{variant_index} (style={winner_style})",
            metadata={
                "winner_version_id": str(winner_version_id),
                "winner_style": winner_style,
                "variant_index": variant_index,
            },
        )
    except Exception as exc:
        logger.debug("Failed to record A/B choice in Langfuse: %s", exc)
