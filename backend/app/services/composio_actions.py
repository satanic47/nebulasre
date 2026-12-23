"""Composio action execution service for Slack, GitHub, Linear, and Notion."""

import asyncio
import logging
from composio import Composio

from app.models import ExecuteActionRequest, RemediationAction

logger = logging.getLogger(__name__)


class ComposioActionService:
    """Executes incident remediation actions via Composio or simulates safely."""

    def __init__(self, api_key: str, default_user_id: str = "default") -> None:
        self.api_key = (api_key or "").strip()
        self.default_user_id = default_user_id or "default"
        self.is_live = bool(self.api_key)

    async def execute_action(self, req: ExecuteActionRequest) -> RemediationAction:
        action = req.action.model_copy(deep=True)
        effective_key = (req.composio_api_key or self.api_key).strip()
        effective_user = (req.user_id or self.default_user_id).strip()

        if req.dry_run or not effective_key:
            action.status = "simulated"
            action.execution_result = (
                f"[Simulated via Composio {action.tool_name}] Prepared payload for "
                f"toolkit '{action.toolkit}'. Connect COMPOSIO_API_KEY + OAuth account to execute live."
            )
            return action

        try:
            composio = Composio(api_key=effective_key)
            result = await asyncio.to_thread(
                composio.tools.execute,
                slug=action.tool_name,
                arguments=action.payload,
                user_id=effective_user,
            )
            action.status = "executed"
            action.execution_result = f"Live Composio execution succeeded: {str(result)[:300]}"
            return action
        except Exception as exc:
            logger.warning("Composio execution failed for %s: %s", action.tool_name, type(exc).__name__)
            action.status = "failed"
            action.execution_result = (
                f"Composio execution failed for {action.tool_name} ({type(exc).__name__}). "
                "Verify connected OAuth account and required payload fields."
            )
            return action
