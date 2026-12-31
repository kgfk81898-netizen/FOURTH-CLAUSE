#!/usr/bin/env python3
"""Small OpenAI-compatible provider adapter for Gemini and DeepSeek."""
from __future__ import annotations
import json
import os
import urllib.error
import urllib.request

PROVIDERS = {
    "gemini": {
        "key_env": "GEMINI_API_KEY",
        "base_url": "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
        "model_env": "GEMINI_MODEL",
        "default_model": "gemini-4-hydrogen",
    },
    "deepseek": {
        "key_env": "DEEPSEEK_API_KEY",
        "base_url": "https://api.deepseek.com/chat/completions",
        "model_env": "DEEPSEEK_MODEL",
        "default_model": "deepseek-flash",
    },
    "openai": {
        "key_env": "OPENAI_API_KEY",
        "base_url": "https://api.openai.com/v1/chat/completions",
        "model_env": "OPENAI_MODEL",
        "default_model": "gpt-4.1-mini",
    },
}

def _request(provider: str, messages: list[dict], timeout: int, reasoning_effort: str | None = None) -> str:
    config = PROVIDERS[provider]
    key = os.getenv(config["key_env"], "").strip()
    if not key:
        raise RuntimeError(f"{config['key_env']} is not configured.")
    model = os.getenv(config["model_env"], config["default_model"])
    request_payload = {
        "model": model,
        "messages": messages,
        "temperature": 0.2,
    }
    # Gemini 4 Hydrogen defaults to HIGH thinking. MEDIUM is a better
    # latency/cost trade-off for the repeated specialist and implementation
    # turns in this bounded CI agent loop. The setting is configurable.
    if provider == "gemini":
        request_payload["reasoning_effort"] = (reasoning_effort or os.getenv("GEMINI_REASONING_EFFORT", "high")).strip().lower()
    payload = json.dumps(request_payload).encode("utf-8")
    request = urllib.request.Request(
        config["base_url"],
        data=payload,
        headers={
            "Authorization": "Bearer " + key,
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            data = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:2000]
        raise RuntimeError(f"{provider} HTTP {exc.code}: {detail}") from exc
    choices = data.get("choices") or []
    if not choices:
        raise RuntimeError(f"{provider} returned no choices.")
    content = choices[0].get("message", {}).get("content")
    if not isinstance(content, str) or not content.strip():
        raise RuntimeError(f"{provider} returned empty message content.")
    return content.strip()

def chat_completion(messages: list[dict], timeout: int = 120, reasoning_effort: str | None = None) -> tuple[str, str]:
    primary = os.getenv("AI_PRIMARY_PROVIDER", "gemini").strip().lower()
    fallback = os.getenv("AI_FALLBACK_PROVIDER", "deepseek").strip().lower()
    if primary not in PROVIDERS:
        raise RuntimeError(f"Unsupported AI_PRIMARY_PROVIDER: {primary}")
    try:
        return _request(primary, messages, timeout, reasoning_effort), primary
    except Exception as primary_error:
        if fallback == "none" or fallback == primary or fallback not in PROVIDERS:
            raise
        fallback_key = os.getenv(PROVIDERS[fallback]["key_env"], "").strip()
        if not fallback_key:
            raise RuntimeError(
                f"Primary provider {primary} failed ({primary_error}); "
                f"fallback {fallback} is selected but {PROVIDERS[fallback]['key_env']} is missing."
            ) from primary_error
        try:
            return _request(fallback, messages, timeout), fallback
        except Exception as fallback_error:
            raise RuntimeError(
                f"Primary {primary} failed: {primary_error}; fallback {fallback} failed: {fallback_error}"
            ) from fallback_error


def chat_with_provider(provider: str, messages: list[dict], timeout: int = 120) -> str:
    """Call one explicitly selected provider; never silently switch models."""
    if provider not in PROVIDERS:
        raise RuntimeError(f"Unsupported AI provider: {provider}")
    return _request(provider, messages, timeout)
