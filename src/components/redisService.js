// src/services/redisService.js
const API_BASE_URL = process.env.REACT_APP_API_URL || "https://your-backend-url.com";

/**
 * Get a value from Redis by key
 * @param {string} key
 * @returns {Promise<string|null>}
 */
export async function getRedisValue(key) {
  const res = await fetch(`${API_BASE_URL}/redis/get/${encodeURIComponent(key)}`);
  if (!res.ok) throw new Error("Failed to fetch value from Redis");
  const data = await res.json();
  return data.value;
}

/**
 * Set a key-value pair in Redis
 * @param {string} key
 * @param {string} value
 * @returns {Promise<object>}
 */
export async function setRedisValue(key, value) {
  const res = await fetch(`${API_BASE_URL}/redis/set`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key, value })
  });
  if (!res.ok) throw new Error("Failed to set value in Redis");
  return await res.json();
}
