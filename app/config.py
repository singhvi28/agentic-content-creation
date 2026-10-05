from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    gemini_api_key: str = ""
    gemini_api_key1: str = ""
    gemini_api_key2: str = ""
    gemini_api_key3: str = ""
    gemini_api_key4: str = ""
    gemini_api_key5: str = ""
    cursor_api_key: str = ""
    groq_api_key: str = ""
    groq_api_key1: str = ""
    groq_api_key2: str = ""
    groq_api_key3: str = ""
    groq_api_key4: str = ""
    groq_api_key5: str = ""
    litellm_model: str = "groq/openai/gpt-oss-20b"
    litellm_api_key: str = ""
    database_url: str = (
        "postgresql+asyncpg://postgres:postgres@localhost:5432/content_pipeline"
    )
    redis_url: str = "redis://localhost:6379"
    critic_score_threshold: float = 7.0
    gemini_model: str = "gemini-3.5-flash"
    gemini_critic_model: str = "gemini-3.5-flash"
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
    def gemini_api_keys(self) -> list[str]:
        """Returns valid Gemini keys (prefers key1..5, excludes known invalid default)."""
        keys: list[str] = []
        for val in [
            self.gemini_api_key1,
            self.gemini_api_key2,
            self.gemini_api_key3,
            self.gemini_api_key4,
            self.gemini_api_key5,
        ]:
            s = val.strip()
            if s and s not in keys:
                keys.append(s)

        # Only add default gemini_api_key if no numbered keys exist
        if not keys and self.gemini_api_key.strip():
            keys.append(self.gemini_api_key.strip())

        return keys

    @property
    def groq_api_keys(self) -> list[str]:
        """Returns valid Groq keys (prefers key1..5, falls back to groq_api_key)."""
        keys: list[str] = []
        for val in [
            self.groq_api_key1,
            self.groq_api_key2,
            self.groq_api_key3,
            self.groq_api_key4,
            self.groq_api_key5,
        ]:
            s = val.strip()
            if s and s not in keys:
                keys.append(s)

        if not keys and self.groq_api_key.strip():
            keys.append(self.groq_api_key.strip())

        return keys

    @property
    def is_langfuse_enabled(self) -> bool:
        return bool(self.langfuse_public_key and self.langfuse_secret_key)


@lru_cache
def get_settings() -> Settings:
    return Settings()
