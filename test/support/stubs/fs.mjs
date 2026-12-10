import { env } from './memoryEnv.mjs'
export const privateStorageDirectoryPath = '/data/user/0/cn.toside.music.car/files'
export const temporaryDirectoryPath = '/data/user/0/cn.toside.music.car/cache'
export const existsFile = async file => env.files.has(file)
export const writeFile = async(file, text) => { env.files.set(file, text) }
export const readFile = async file => {
  if (!env.files.has(file)) throw new Error(`Missing file: ${file}`)
  return env.files.get(file)
}
export const moveFile = async(from, to) => {
  // Mirrors the native library, which can fail a rename without rejecting.
  if (env.fail.move) {
    env.files.delete(from)
    return
  }
  if (!env.files.has(from)) throw new Error('Move failed')
  env.files.set(to, env.files.get(from))
  env.files.delete(from)
}
export const unlink = async file => { env.files.delete(file) }
