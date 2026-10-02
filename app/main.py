import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI

from fastapi.middleware.cors import CORSMiddleware

from app.api import bandit, content, prompts
from app.api.content import close_arq_pool
from app.db.session import AsyncSessionLocal, init_db
from app.middleware.rate_limit import IPRateLimitMiddleware
from app.observability.langfuse import flush_langfuse
from app.services.bandit_service import seed_bandit_arms

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    async with AsyncSessionLocal() as session:
        await seed_bandit_arms(session)
    yield
    await close_arq_pool()
    flush_langfuse()


app = FastAPI(
    title="Agentic Content Pipeline",
    description=(
        "Multi-step content generation (Plan → Draft → Critique → Revise) "
        "with Thompson Sampling bandit optimization over prompt strategies."
    ),
    version="0.1.0",
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(IPRateLimitMiddleware)

app.include_router(content.router)
app.include_router(bandit.router)
app.include_router(prompts.router)


@app.get("/health")
async def health() -> dict:
    return {"status": "ok"}
