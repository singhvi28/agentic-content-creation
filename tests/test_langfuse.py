import sys
import types
import uuid
from unittest.mock import MagicMock, patch

import pytest
from app.config import Settings
from app.db.models import Job, JobStatus, JobType, Platform
from app.llm.gemini import FakeLLMClient
from app.llm.logging_client import LoggingLLMClient, current_job_id
from app.observability.langfuse import (
    _to_trace_id,
    current_trace_id,
    flush_langfuse,
    get_langfuse,
    record_ab_choice,
    record_critic_score,
    record_cross_surface_score,
    record_human_feedback,
    record_llm_generation,
    reset_langfuse_client,
    shutdown_langfuse,
    trace_pipeline,
)


def test_to_trace_id():
    u = uuid.uuid4()
    assert _to_trace_id(u) == u.hex
    assert len(_to_trace_id(u)) == 32
    assert _to_trace_id(str(u)) == u.hex
    # Fallback md5 for arbitrary string
    res = _to_trace_id("non-uuid-string")
    assert len(res) == 32


def test_langfuse_disabled_by_default():
    reset_langfuse_client()
    with patch("app.observability.langfuse.get_settings") as mock_settings:
        mock_settings.return_value = Settings(
            langfuse_public_key="",
            langfuse_secret_key="",
        )
        assert mock_settings.return_value.is_langfuse_enabled is False
        assert get_langfuse() is None

        # Verify no-ops don't raise
        flush_langfuse()
        shutdown_langfuse()
        record_critic_score(uuid.uuid4(), 8.5)
        record_cross_surface_score(uuid.uuid4(), 9.0)
        record_human_feedback(uuid.uuid4(), 5)
        record_ab_choice(uuid.uuid4(), uuid.uuid4())
        record_llm_generation(
            operation="generate",
            model="fake",
            prompt="hi",
            completion="hello",
            provider="fake",
        )
    reset_langfuse_client()


def test_langfuse_enabled_initializes_client():
    reset_langfuse_client()
    mock_lf_instance = MagicMock()
    with patch("app.observability.langfuse.get_settings") as mock_settings:
        mock_settings.return_value = Settings(
            langfuse_public_key="pk-lf-test",
            langfuse_secret_key="sk-lf-test",
            langfuse_host="https://cloud.langfuse.com",
        )
        assert mock_settings.return_value.is_langfuse_enabled is True
        mock_cls = MagicMock(return_value=mock_lf_instance)
        fake_mod = types.ModuleType("langfuse")
        fake_mod.Langfuse = mock_cls  # type: ignore[attr-defined]
        with patch.dict(sys.modules, {"langfuse": fake_mod}):
            client = get_langfuse()
            assert client == mock_lf_instance
            mock_cls.assert_called_once_with(
                public_key="pk-lf-test",
                secret_key="sk-lf-test",
                host="https://cloud.langfuse.com",
            )
            # Repeated call uses singleton cache
            assert get_langfuse() == mock_lf_instance
            assert mock_cls.call_count == 1
    reset_langfuse_client()


@pytest.mark.asyncio
async def test_trace_pipeline_context_manager():
    reset_langfuse_client()
    job_id = uuid.uuid4()
    mock_client = MagicMock()
    mock_span = MagicMock()
    mock_client.start_observation.return_value = mock_span

    with patch("app.observability.langfuse.get_langfuse", return_value=mock_client):
        assert current_trace_id.get() is None
        async with trace_pipeline(
            job_id=job_id,
            job_type="single",
            brief="Test brief",
            platform="linkedin",
        ) as span:
            assert current_trace_id.get() == job_id.hex
            assert span == mock_span
            mock_client.start_observation.assert_called_once()
            call_kwargs = mock_client.start_observation.call_args.kwargs
            assert call_kwargs["name"] == "content_pipeline_single"
            assert call_kwargs["trace_context"] == {"trace_id": job_id.hex}
            assert call_kwargs["metadata"]["job_id"] == str(job_id)

        # Token reset on exit
        assert current_trace_id.get() is None
        mock_span.update.assert_called_once()
        mock_span.end.assert_called_once()
    reset_langfuse_client()


@pytest.mark.asyncio
async def test_trace_pipeline_captures_error():
    reset_langfuse_client()
    job_id = uuid.uuid4()
    mock_client = MagicMock()
    mock_span = MagicMock()
    mock_client.start_observation.return_value = mock_span

    with patch("app.observability.langfuse.get_langfuse", return_value=mock_client):
        with pytest.raises(RuntimeError, match="Pipeline exploded"):
            async with trace_pipeline(
                job_id=job_id,
                job_type="single",
                brief="Failing brief",
            ):
                raise RuntimeError("Pipeline exploded")

        assert current_trace_id.get() is None
        mock_span.update.assert_called_once()
        update_kwargs = mock_span.update.call_args.kwargs
        assert update_kwargs["level"] == "ERROR"
        assert "Pipeline exploded" in update_kwargs["status_message"]
        mock_span.end.assert_called_once()
    reset_langfuse_client()


def test_scoring_helpers_call_create_score():
    reset_langfuse_client()
    job_id = uuid.uuid4()
    mock_client = MagicMock()

    with patch("app.observability.langfuse.get_langfuse", return_value=mock_client):
        # 1. Critic score
        record_critic_score(job_id, 8.2, notes="Good flow", metadata={"coherence": 8})
        mock_client.create_score.assert_called_with(
            trace_id=job_id.hex,
            name="critic_score",
            value=8.2,
            comment="Good flow",
            metadata={"coherence": 8},
        )

        # 2. Cross-surface score
        record_cross_surface_score(job_id, 9.0, notes="Consistent CTA")
        mock_client.create_score.assert_called_with(
            trace_id=job_id.hex,
            name="cross_surface_score",
            value=9.0,
            comment="Consistent CTA",
            metadata=None,
        )

        # 3. Human rating
        record_human_feedback(job_id, 5, scope="asset", edited_text="Polished intro")
        mock_client.create_score.assert_called_with(
            trace_id=job_id.hex,
            name="human_rating",
            value=5.0,
            comment="Polished intro",
            metadata={"scope": "asset", "has_edited_text": True, "content_version_id": None},
        )

        # 4. A/B Choice
        winner_id = uuid.uuid4()
        record_ab_choice(job_id, winner_id, winner_style="storytelling", variant_index=1)
        mock_client.create_score.assert_called_with(
            trace_id=job_id.hex,
            name="ab_choice_winner",
            value=1.0,
            comment="Selected winner variant #1 (style=storytelling)",
            metadata={"winner_version_id": str(winner_id), "winner_style": "storytelling", "variant_index": 1},
        )
    reset_langfuse_client()


@pytest.mark.asyncio
async def test_logging_llm_client_traces_generation():
    from unittest.mock import AsyncMock

    reset_langfuse_client()
    job_id = uuid.uuid4()
    token = current_job_id.set(job_id)

    mock_session = MagicMock()
    mock_session.commit = AsyncMock()
    mock_cm = MagicMock()
    mock_cm.__aenter__ = AsyncMock(return_value=mock_session)
    mock_cm.__aexit__ = AsyncMock(return_value=None)
    mock_factory = MagicMock(return_value=mock_cm)

    with patch("app.llm.logging_client.record_llm_generation") as mock_record:
        with patch("app.llm.logging_client.AsyncSessionLocal", mock_factory):
            client = LoggingLLMClient(
                FakeLLMClient(),
                provider="fake",
                model="fake-model",
                critic_model="fake-critic",
            )
            # Test generate
            res = await client.generate("Write a tip", temperature=0.7)
            assert res
            assert mock_record.call_count == 1
            call_kwargs = mock_record.call_args.kwargs
            assert call_kwargs["operation"] == "generate"
            assert call_kwargs["model"] == "fake-model"
            assert call_kwargs["prompt"] == "Write a tip"
            assert call_kwargs["job_id"] == job_id
            assert call_kwargs["temperature"] == 0.7
            assert call_kwargs["latency_seconds"] is not None

            # Test generate_json
            data = await client.generate_json("Critique this", temperature=0.2)
            assert isinstance(data, dict)
            assert mock_record.call_count == 2
            json_call_kwargs = mock_record.call_args.kwargs
            assert json_call_kwargs["operation"] == "generate_json"
            assert json_call_kwargs["model"] == "fake-critic"
            assert json_call_kwargs["prompt"] == "Critique this"

    current_job_id.reset(token)
    reset_langfuse_client()
