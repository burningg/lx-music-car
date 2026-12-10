import { env } from './memoryEnv.mjs'
export default {
  async getAllKeys() { return [...env.raw.keys()] },
  async getItem(key) { return env.raw.get(key) ?? null },
  async setItem(key, value) { env.raw.set(key, value) },
  async removeItem(key) { env.raw.delete(key) },
  async multiGet(keys) { return keys.map(key => [key, env.raw.get(key) ?? null]) },
  async multiSet(entries) {
    if (env.fail.storageWrites > 0) {
      env.fail.storageWrites--
      throw new Error('Disk full')
    }
    for (const [key, value] of entries) env.raw.set(key, value)
  },
  async multiRemove(keys) { for (const key of keys) env.raw.delete(key) },
  async clear() { env.raw.clear() },
}
export const useAsyncStorage = () => { throw new Error('useAsyncStorage is not available in tests') }
