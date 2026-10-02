from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    gemini_api_key: str = ""
    cursor_api_key: str = ""
    groq_api_key: str = ""
    litellm_model: str = "groq/openai/gpt-oss-20b"
    litellm_api_key: str = ""
    database_url: str = (
        "postgresql+asyncpg://postgres:postgres@localhost:5432/content_pipeline"
    )
    redis_url: str = "redis://localhost:6379"
    critic_score_threshold: float = 7.0
    gemini_model: str = "gemini-2.0-flash"
    gemini_critic_model: str = "gemini-2.0-flash"
    cursor_model: str = "composer-2.5"
    cursor_critic_model: str = "composer-2.5"
    cursor_cwd: str = "."
    # Secondary bandit update weight from automated critic (0–1 scale mapped to soft update)
    critic_reward_weight: float = 0.3
    # Forget factor applied before each posterior write so exploration does not freeze
    bandit_decay: float = 0.995
    max_revision_rounds: int = 2
    # When true, worker uses FakeLLMClient (no external LLM calls)
    use_fake_llm: bool = False
    # llm provider: auto | cursor | gemini | fake
    # auto prefers Cursor when CURSOR_API_KEY is set, else Gemini
    llm_provider: str = "auto"
    # In-memory IP rate limit for generate/choose/feedback (0 disables)
    rate_limit_per_minute: int = 30
    # Langfuse Observability
    langfuse_public_key: str = ""
    langfuse_secret_key: str = ""
    langfuse_host: str = "https://cloud.langfuse.com"

    @property
    def is_langfuse_enabled(self) -> bool:
        return bool(self.langfuse_public_key and self.langfuse_secret_key)


@lru_cache
def get_settings() -> Settings:
    return Settings()
