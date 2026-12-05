import uuid
from unittest.mock import AsyncMock, patch

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import StaticPool

from app.db.models import Base
from app.db.session import get_db
from app.llm.gemini import FakeLLMClient
from app.main import app
from app.orchestrator.pipeline import run_pipeline
from app.services.bandit_service import seed_bandit_arms


@pytest_asyncio.fixture
async def client():
    engine = create_async_engine(
        "sqlite+aiosqlite:///:memory:",
        poolclass=StaticPool,
    )
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
    factory = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with factory() as s:
        await seed_bandit_arms(s)

    async def override_get_db():
        async with factory() as session:
            try:
                yield session
                await session.commit()
            except Exception:
                await session.rollback()
                raise

    app.dependency_overrides[get_db] = override_get_db

    async def fake_enqueue(job_id: str):
        async with factory() as session:
            from numpy.random import default_rng

            from app.bandit.thompson import ThompsonSamplingBandit

            await run_pipeline(
                session,
                uuid.UUID(job_id),
                FakeLLMClient(),
                bandit=ThompsonSamplingBandit(rng=default_rng(0)),
            )

    mock_pool = AsyncMock()

    async def enqueue_job(name, job_id, *args, **kwargs):
        await fake_enqueue(job_id)
        return None

    mock_pool.enqueue_job = enqueue_job

    with patch("app.api.content.get_arq_pool", AsyncMock(return_value=mock_pool)):
        with patch("app.main.init_db", AsyncMock()):
            with patch("app.main.seed_bandit_arms", AsyncMock()):
                test_ip = f"10.99.{uuid.uuid4().int % 250}.{uuid.uuid4().int % 250}"
                transport = ASGITransport(app=app)
                async with AsyncClient(
                    transport=transport,
                    base_url="http://test",
                    headers={"X-Forwarded-For": test_ip},
                ) as ac:
                    yield ac

    app.dependency_overrides.clear()
    await engine.dispose()


@pytest.mark.asyncio
async def test_health(client):
    r = await client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


@pytest.mark.asyncio
async def test_generate_poll_feedback_flow(client):
    r = await client.post(
        "/content/generate",
        json={
            "brief": "Write a Medium intro about async Python.",
            "job_type": "single",
            "platform": "medium",
        },
    )
    assert r.status_code == 200
    data = r.json()
    job_id = data["job_id"]
    assert data["status"] == "queued"

    detail = await client.get(f"/content/{job_id}")
    assert detail.status_code == 200
    body = detail.json()
    assert body["status"] == "done"
    assert body["platform"] == "medium"
    assert body["job_type"] == "single"
    assert body["final_content"]
    assert len(body["versions"]) >= 1

    version_id = body["versions"][0]["id"]
    fb = await client.post(
        f"/content/{job_id}/feedback",
        json={"scope": "asset", "content_version_id": version_id, "rating": 5},
    )
    assert fb.status_code == 200
    assert fb.json()["ok"] is True

    stats = await client.get("/bandit/stats")
    assert stats.status_code == 200
    assert len(stats.json()["arms"]) == 21


@pytest.mark.asyncio
async def test_campaign_generate_flow(client):
    r = await client.post(
        "/content/generate",
        json={
            "brief": "Campaign about async Python for builders.",
            "job_type": "campaign",
            "include_newsletter": True,
        },
    )
    assert r.status_code == 200
    job_id = r.json()["job_id"]

    detail = await client.get(f"/content/{job_id}")
    assert detail.status_code == 200
    body = detail.json()
    assert body["status"] == "done"
    assert body["job_type"] == "campaign"
    assert body["shared_plan"]
    assert body["cross_surface_score"] is not None
    assert "newsletter" in (body.get("platforms") or [])
    assert len(body.get("assets") or []) >= 4

    pack_fb = await client.post(
        f"/content/{job_id}/feedback",
        json={"scope": "pack", "rating": 5},
    )
    assert pack_fb.status_code == 200

    asset_id = body["assets"][0]["version_id"]
    asset_fb = await client.post(
        f"/content/{job_id}/feedback",
        json={"scope": "asset", "content_version_id": asset_id, "rating": 4},
    )
    assert asset_fb.status_code == 200


@pytest.mark.asyncio
async def test_ab_generate_choose_flow(client):
    r = await client.post(
        "/content/generate",
        json={
            "brief": "A/B hooks about async Python.",
            "job_type": "single",
            "platform": "linkedin",
            "ab_variants": 2,
        },
    )
    assert r.status_code == 200
    job_id = r.json()["job_id"]

    detail = await client.get(f"/content/{job_id}")
    assert detail.status_code == 200
    body = detail.json()
    assert body["status"] == "awaiting_choice"
    assert body["ab_variants"] == 2
    variants = body.get("variants") or []
    assert len(variants) == 2
    assert all("Hook variant" in (v.get("text") or "") for v in variants)

    # Choose rejects wrong status after we finish — first reject non-variant
    bad = await client.post(
        f"/content/{job_id}/choose",
        json={"content_version_id": str(uuid.uuid4())},
    )
    assert bad.status_code == 400

    winner_id = variants[0]["version_id"]
    chosen = await client.post(
        f"/content/{job_id}/choose",
        json={"content_version_id": winner_id},
    )
    assert chosen.status_code == 200
    assert chosen.json()["status"] == "queued"

    detail2 = await client.get(f"/content/{job_id}")
    body2 = detail2.json()
    assert body2["status"] == "done"
    assert body2["chosen_version_id"] == winner_id
    assert body2["final_content"]


@pytest.mark.asyncio
async def test_choose_rejects_non_awaiting(client):
    r = await client.post(
        "/content/generate",
        json={
            "brief": "Plain single job.",
            "job_type": "single",
            "platform": "twitter",
        },
    )
    job_id = r.json()["job_id"]
    detail = (await client.get(f"/content/{job_id}")).json()
    assert detail["status"] == "done"
    version_id = detail["versions"][0]["id"]

    resp = await client.post(
        f"/content/{job_id}/choose",
        json={"content_version_id": version_id},
    )
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_ab_variants_rejected_on_campaign(client):
    r = await client.post(
        "/content/generate",
        json={
            "brief": "Nope",
            "job_type": "campaign",
            "ab_variants": 2,
        },
    )
    assert r.status_code == 422


@pytest.mark.asyncio
async def test_rate_limit_returns_429(monkeypatch):
    from app.config import get_settings
    from app.main import app

    monkeypatch.setenv("RATE_LIMIT_PER_MINUTE", "2")
    get_settings.cache_clear()

    engine = create_async_engine(
        "sqlite+aiosqlite:///:memory:",
        poolclass=StaticPool,
    )
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
    factory = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with factory() as s:
        await seed_bandit_arms(s)

    async def override_get_db():
        async with factory() as session:
            try:
                yield session
                await session.commit()
            except Exception:
                await session.rollback()
                raise

    app.dependency_overrides[get_db] = override_get_db
    mock_pool = AsyncMock()
    mock_pool.enqueue_job = AsyncMock(return_value=None)
    # Unique IP so prior tests' counters do not interfere
    headers = {"x-forwarded-for": "203.0.113.50"}

    with patch("app.api.content.get_arq_pool", AsyncMock(return_value=mock_pool)):
        with patch("app.main.init_db", AsyncMock()):
            with patch("app.main.seed_bandit_arms", AsyncMock()):
                transport = ASGITransport(app=app)
                async with AsyncClient(transport=transport, base_url="http://test") as ac:
                    body = {
                        "brief": "rate limit me",
                        "job_type": "single",
                        "platform": "twitter",
                    }
                    assert (
                        await ac.post("/content/generate", json=body, headers=headers)
                    ).status_code == 200
                    assert (
                        await ac.post("/content/generate", json=body, headers=headers)
                    ).status_code == 200
                    limited = await ac.post(
                        "/content/generate", json=body, headers=headers
                    )
                    assert limited.status_code == 429
                    assert limited.headers.get("retry-after")

    app.dependency_overrides.clear()
    monkeypatch.setenv("RATE_LIMIT_PER_MINUTE", "1000")
    get_settings.cache_clear()
    await engine.dispose()


@pytest.mark.asyncio
async def test_prompt_template_crud_and_override_generation(client):
    # 1. Create prompt template
    create_resp = await client.post(
        "/prompts/",
        json={
            "name": "Custom Tech Draft",
            "stage": "draft",
            "template": "CUSTOM TEMPLATE DRAFT: {brief} for {platform}",
            "version_tag": "v1",
            "description": "Initial draft template",
        },
    )
    assert create_resp.status_code == 201
    tpl_data = create_resp.json()
    tpl_id = tpl_data["id"]
    assert tpl_data["name"] == "Custom Tech Draft"
    assert tpl_data["version_tag"] == "v1"

    # 2. Immutable Update (bump version)
    update_resp = await client.patch(
        f"/prompts/{tpl_id}",
        json={
            "template": "UPDATED CUSTOM TEMPLATE DRAFT: {brief} for {platform}",
        },
    )
    assert update_resp.status_code == 200
    v2_data = update_resp.json()
    v2_id = v2_data["id"]
    assert v2_id != tpl_id
    assert v2_data["version_tag"] == "v2"

    # 3. List prompt templates
    list_resp = await client.get("/prompts/")
    assert list_resp.status_code == 200
    templates = list_resp.json()
    assert len(templates) >= 2

    # 4. Generate content using the new prompt template version (v2)
    gen_resp = await client.post(
        "/content/generate",
        json={
            "brief": "AI in healthcare",
            "job_type": "single",
            "platform": "twitter",
            "prompt_template_id": v2_id,
        },
    )
    assert gen_resp.status_code == 200
    job_id = gen_resp.json()["job_id"]

    # 5. Verify job details and custom template output
    detail = await client.get(f"/content/{job_id}")
    assert detail.status_code == 200
    body = detail.json()
    assert body["status"] == "done"
    assert body["prompt_template_id"] == v2_id
    assert body["prompt_template"]["id"] == v2_id
    assert body["prompt_template"]["version_tag"] == "v2"

    # Soft delete template
    del_resp = await client.delete(f"/prompts/{tpl_id}")
    assert del_resp.status_code == 204

    # Fetch single prompt template by ID
    get_resp = await client.get(f"/prompts/{v2_id}")
    assert get_resp.status_code == 200
    assert get_resp.json()["id"] == v2_id

    # Listing with active_only=false includes soft-deleted v1
    all_resp = await client.get("/prompts/", params={"active_only": "false"})
    assert all_resp.status_code == 200
    all_ids = {t["id"] for t in all_resp.json()}
    assert tpl_id in all_ids and v2_id in all_ids


@pytest.mark.asyncio
async def test_list_jobs_and_usage_and_bandit_admin_routes(client):
    gen = await client.post(
        "/content/generate",
        json={
            "brief": "Explain database indexing trade-offs.",
            "job_type": "single",
            "platform": "linkedin",
        },
    )
    assert gen.status_code == 200
    job_id = gen.json()["job_id"]

    # Both GET /content/ and GET /content/jobs/recent alias return the job
    list_root = await client.get("/content/", params={"limit": 10})
    assert list_root.status_code == 200
    assert any(j["job_id"] == job_id for j in list_root.json())

    list_alias = await client.get("/content/jobs/recent", params={"limit": 10})
    assert list_alias.status_code == 200
    assert any(j["job_id"] == job_id for j in list_alias.json())

    # GET /content/{job_id}/usage returns structured usage breakdown
    usage = await client.get(f"/content/{job_id}/usage")
    assert usage.status_code == 200
    assert usage.json()["job_id"] == job_id
    assert usage.json()["total_estimated_tokens"] >= 0

    # Submit feedback, then verify GET /bandit/feedback audit log
    detail = (await client.get(f"/content/{job_id}")).json()
    version_id = detail["versions"][-1]["id"]
    fb = await client.post(
        f"/content/{job_id}/feedback",
        json={"scope": "asset", "content_version_id": version_id, "rating": 5},
    )
    assert fb.status_code == 200

    fb_logs = await client.get("/bandit/feedback", params={"limit": 10})
    assert fb_logs.status_code == 200
    assert any(item["job_id"] == job_id and item["rating"] == 5 for item in fb_logs.json())

    # POST /bandit/reset single arm & all arms
    reset_one = await client.post("/bandit/reset", json={"arm_id": "concise|linkedin"})
    assert reset_one.status_code == 200
    assert reset_one.json()["ok"] is True

    reset_all = await client.post("/bandit/reset", json={})
    assert reset_all.status_code == 200
    assert reset_all.json()["ok"] is True
    stats = (await client.get("/bandit/stats")).json()["arms"]
    assert all(a["alpha"] == 1.0 and a["beta"] == 1.0 for a in stats)


