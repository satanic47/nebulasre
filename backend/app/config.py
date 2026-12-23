"""Configuration management for NebulaSRE backend."""

from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables or .env file."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Nebius Token Factory
    nebius_api_key: str = ""
    nebius_base_url: str = "https://api.tokenfactory.us-north1.nebius.com/v1/"
    nebius_triage_model: str = "deepseek-ai/DeepSeek-V4.1-Flash-1017"
    nebius_reasoning_model: str = "nvidia/Nemotron-3.5-Super-VL"

    # Nebius AI Cloud GPU Embedder Worker (optional)
    nebius_cloud_embedder_url: str = ""

    # Tavily Research
    tavily_api_key: str = ""

    # Composio Action Router
    composio_api_key: str = ""
    composio_user_id: str = "default"

    # App behavior
    demo_mode: str = "auto"  # "auto" | "true" | "false"
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
