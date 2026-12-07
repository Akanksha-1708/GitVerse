import json
import logging
from typing import Optional, Any
import redis.asyncio as redis
from config.settings import settings

logger = logging.getLogger("gitverse.cache")

class CacheService:
    def __init__(self):
        self._memory_cache = {}  # Instant in-memory fallback
        self.client = None
        # Only try Redis if specifically configured and reachable
        try:
            self.client = redis.Redis(
                host=settings.REDIS_HOST,
                port=settings.REDIS_PORT,
                password=settings.REDIS_PASSWORD,
                decode_responses=True,
                socket_connect_timeout=0.2,
                socket_timeout=0.2
            )
        except Exception:
            self.client = None

    async def get(self, key: str) -> Optional[Any]:
        # Check instant memory cache first
        if key in self._memory_cache:
            return self._memory_cache[key]

        if not self.client:
            return None
        try:
            data = await self.client.get(key)
            if data:
                val = json.loads(data)
                self._memory_cache[key] = val
                return val
        except Exception:
            self.client = None
        return None

    async def set(self, key: str, value: Any, ttl: int = settings.CACHE_TTL_SECONDS):
        self._memory_cache[key] = value
        if not self.client:
            return
        try:
            await self.client.setex(key, ttl, json.dumps(value))
        except Exception:
            self.client = None

cache = CacheService()