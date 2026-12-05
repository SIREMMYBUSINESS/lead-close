"""
NVIDIA NIM Microservices Integration
Real integration layer for NVIDIA NIM API endpoints.
Supports: Llama, Mixtral, Nemotron, and Retriever models.
"""

import os
import json
import logging
import time
import httpx
from typing import Dict, Any, List, Optional

logger = logging.getLogger(__name__)

NIM_BASE_URL = os.getenv("NIM_BASE_URL", "https://integrate.api.nvidia.com")
NIM_API_KEY = os.getenv("NIM_API_KEY", "")

# Available NIM models for different tasks
NIM_MODELS = {
    "chat": "meta/llama-3.3-70b-instruct",
    "retriever": "nvidia/nv-embedqa-e5-v5",
    "ranking": "nvidia/nv-rerankqa-mistral-4b-v3",
    "ner": "nvidia/llama-3.1-nemotron-70b-instruct",
}

DEFAULT_MODEL = NIM_MODELS["chat"]


class NIMClient:
    """NVIDIA NIM API client for microservice inference."""

    def __init__(
        self,
        api_key: str = "",
        base_url: str = "",
        model: str = "",
        timeout: float = 30.0,
    ):
        self.api_key = api_key or NIM_API_KEY
        self.base_url = base_url or NIM_BASE_URL
        self.model = model or DEFAULT_MODEL
        self.timeout = timeout
        self._client: Optional[httpx.Client] = None

    @property
    def client(self) -> httpx.Client:
        if self._client is None:
            self._client = httpx.Client(
                base_url=self.base_url,
                headers={
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                },
                timeout=self.timeout,
            )
        return self._client

    def chat_completion(
        self,
        messages: List[Dict[str, str]],
        model: str = "",
        temperature: float = 0.7,
        max_tokens: int = 1024,
        top_p: float = 0.9,
    ) -> Dict[str, Any]:
        """Send a chat completion request to NVIDIA NIM.

        Args:
            messages: List of {"role": "system|user|assistant", "content": "..."}
            model: Model ID (defaults to configured model)
            temperature: Sampling temperature
            max_tokens: Max tokens to generate
            top_p: Top-p sampling

        Returns:
            Dict with "content", "model", "usage", "latency_ms"
        """
        model = model or self.model
        start = time.time()

        if not self.api_key:
            return self._fallback_chat(messages, temperature)

        payload = {
            "model": model,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
            "top_p": top_p,
        }

        try:
            response = self.client.post("/v1/chat/completions", json=payload)
            response.raise_for_status()
            data = response.json()

            content = ""
            if data.get("choices") and len(data["choices"]) > 0:
                content = data["choices"][0].get("message", {}).get("content", "")

            usage = data.get("usage", {})
            latency_ms = int((time.time() - start) * 1000)

            return {
                "content": content,
                "model": model,
                "usage": {
                    "prompt_tokens": usage.get("prompt_tokens", 0),
                    "completion_tokens": usage.get("completion_tokens", 0),
                    "total_tokens": usage.get("total_tokens", 0),
                },
                "latency_ms": latency_ms,
                "provider": "nim",
            }

        except httpx.HTTPStatusError as e:
            logger.error(f"NIM API HTTP error: {e.response.status_code} - {e.response.text[:200]}")
            return self._fallback_chat(messages, temperature)
        except httpx.RequestError as e:
            logger.error(f"NIM API request error: {e}")
            return self._fallback_chat(messages, temperature)
        except Exception as e:
            logger.error(f"NIM API unexpected error: {e}")
            return self._fallback_chat(messages, temperature)

    def embed_query(self, text: str, model: str = "") -> Dict[str, Any]:
        """Generate embeddings using NIM Retriever model.

        Returns:
            Dict with "embedding", "model", "latency_ms"
        """
        model = model or NIM_MODELS["retriever"]
        start = time.time()

        if not self.api_key:
            return {"embedding": [], "model": model, "latency_ms": 0, "provider": "fallback"}

        payload = {
            "model": model,
            "input": [{"text": text}],
            "input_type": "query",
        }

        try:
            response = self.client.post("/v1/embeddings", json=payload)
            response.raise_for_status()
            data = response.json()

            embedding = []
            if data.get("data") and len(data["data"]) > 0:
                embedding = data["data"][0].get("embedding", [])

            latency_ms = int((time.time() - start) * 1000)
            return {
                "embedding": embedding,
                "model": model,
                "latency_ms": latency_ms,
                "provider": "nim",
            }

        except Exception as e:
            logger.error(f"NIM embedding error: {e}")
            return {"embedding": [], "model": model, "latency_ms": 0, "provider": "fallback"}

    def extract_entities(self, text: str, entity_types: List[str] = None) -> Dict[str, Any]:
        """Extract named entities using NIM NER model.

        Args:
            text: Input text to analyze
            entity_types: Entity types to extract (company, person, product, etc.)

        Returns:
            Dict with "entities", "model", "latency_ms"
        """
        entity_types = entity_types or ["company", "person", "product", "technology", "pain_point"]
        model = NIM_MODELS["ner"]
        start = time.time()

        system_prompt = (
            f"You are a named entity recognition system for B2B sales context. "
            f"Extract the following entity types from the text: {', '.join(entity_types)}. "
            f"Return JSON: {{\"entities\": [{{\"type\": \"\", \"text\": \"\", \"confidence\": 0}}]}}"
        )

        result = self.chat_completion(
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": text},
            ],
            model=model,
            temperature=0.1,
            max_tokens=512,
        )

        content = result.get("content", "{}")
        try:
            parsed = json.loads(content)
            entities = parsed.get("entities", [])
        except (json.JSONDecodeError, AttributeError):
            entities = []

        latency_ms = int((time.time() - start) * 1000)
        return {
            "entities": entities,
            "model": model,
            "latency_ms": latency_ms,
            "provider": result.get("provider", "nim"),
        }

    def _fallback_chat(self, messages: List[Dict[str, str]], temperature: float) -> Dict[str, Any]:
        """Fallback response when NIM API is unavailable.
        Tries OpenAI as secondary, then returns a template response.
        """
        # Try OpenAI as secondary provider
        openai_key = os.getenv("OPENAI_API_KEY", "")
        if openai_key:
            try:
                import openai
                client = openai.OpenAI(api_key=openai_key)
                response = client.chat.completions.create(
                    model="gpt-4",
                    messages=messages,
                    temperature=temperature,
                    max_tokens=1024,
                )
                return {
                    "content": response.choices[0].message.content,
                    "model": "gpt-4",
                    "usage": {
                        "prompt_tokens": response.usage.prompt_tokens,
                        "completion_tokens": response.usage.completion_tokens,
                        "total_tokens": response.usage.total_tokens,
                    },
                    "latency_ms": 0,
                    "provider": "openai_fallback",
                }
            except Exception as e:
                logger.error(f"OpenAI fallback failed: {e}")

        # Template fallback
        last_user_msg = ""
        for m in reversed(messages):
            if m.get("role") == "user":
                last_user_msg = m.get("content", "")[:100]
                break

        return {
            "content": json.dumps({
                "subject": "Following up on our conversation",
                "email_body": "I wanted to reach out regarding how we might help your team.",
                "cta": "Schedule a brief call",
                "confidence_score": 30,
            }),
            "model": "fallback",
            "usage": {"prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0},
            "latency_ms": 0,
            "provider": "template_fallback",
        }

    def close(self):
        if self._client:
            self._client.close()
            self._client = None


# Singleton client
_nim_client: Optional[NIMClient] = None


def get_nim_client() -> NIMClient:
    """Get or create the shared NIM client."""
    global _nim_client
    if _nim_client is None:
        _nim_client = NIMClient()
    return _nim_client


def nim_chat(messages: List[Dict[str, str]], **kwargs) -> Dict[str, Any]:
    """Convenience function for NIM chat completion."""
    return get_nim_client().chat_completion(messages, **kwargs)


def nim_embed(text: str, **kwargs) -> Dict[str, Any]:
    """Convenience function for NIM embedding."""
    return get_nim_client().embed_query(text, **kwargs)


def nim_extract_entities(text: str, **kwargs) -> Dict[str, Any]:
    """Convenience function for NIM entity extraction."""
    return get_nim_client().extract_entities(text, **kwargs)
