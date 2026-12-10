// Shared in-memory device for tests that exercise storage and file code.
// Tests reset it with resetMemoryEnv() and inject failures through `fail`.
export const env = {
  raw: new Map(),
  files: new Map(),
  fail: { storageWrites: 0, move: false },
}
export const resetMemoryEnv = () => {
  env.raw.clear()
  env.files.clear()
  env.fail.storageWrites = 0
  env.fail.move = false
}
