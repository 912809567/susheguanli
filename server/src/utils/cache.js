/**
 * 双模缓存层：
 * - 若配置了 REDIS_URL 且安装了 ioredis，自动连接 Redis
 * - 否则无缝降级为进程内 Map TTL 缓存，确保零外部依赖也能高速运行
 */
class CacheService {
  constructor() {
    this.memoryStore = new Map()
    this.redis = null
    this.mode = "memory"
    this._initRedis()
  }

  _initRedis() {
    const redisUrl = process.env.REDIS_URL
    if (!redisUrl) return
    try {
      // 可选依赖，生产 Docker 环境可通过 npm i ioredis 启用
      const Redis = require("ioredis")
      this.redis = new Redis(redisUrl, {
        maxRetriesPerRequest: 1,
        enableReadyCheck: false,
        lazyConnect: true
      })
      this.redis.on("ready", () => {
        this.mode = "redis"
        console.log("[Cache] Connected to Redis:", redisUrl)
      })
      this.redis.on("error", () => {
        this.mode = "memory"
      })
      this.redis.connect().catch(() => {
        this.mode = "memory"
      })
    } catch (e) {
      this.mode = "memory"
    }
  }

  async get(key) {
    if (this.mode === "redis" && this.redis) {
      try {
        const raw = await this.redis.get(key)
        return raw ? JSON.parse(raw) : null
      } catch (e) {
        // fallback to memory
      }
    }
    const entry = this.memoryStore.get(key)
    if (!entry) return null
    if (Date.now() > entry.expireAt) {
      this.memoryStore.delete(key)
      return null
    }
    return entry.value
  }

  async set(key, value, ttlSeconds = 30) {
    if (this.mode === "redis" && this.redis) {
      try {
        await this.redis.set(key, JSON.stringify(value), "EX", ttlSeconds)
        return
      } catch (e) {
        // fallback to memory
      }
    }
    // 防止内存无限增长
    if (this.memoryStore.size > 500) {
      const oldestKey = this.memoryStore.keys().next().value
      this.memoryStore.delete(oldestKey)
    }
    this.memoryStore.set(key, {
      value,
      expireAt: Date.now() + ttlSeconds * 1000
    })
  }

  async invalidatePrefix(prefix) {
    for (const key of this.memoryStore.keys()) {
      if (key.startsWith(prefix)) {
        this.memoryStore.delete(key)
      }
    }
    if (this.mode === "redis" && this.redis) {
      try {
        const keys = await this.redis.keys(`${prefix}*`)
        if (keys.length) {
          await this.redis.del(...keys)
        }
      } catch (e) {
        // ignore
      }
    }
  }

  getStats() {
    return {
      mode: this.mode,
      memoryKeys: this.memoryStore.size
    }
  }
}

module.exports = new CacheService()
