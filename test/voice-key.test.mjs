// Steering-wheel voice key: JS bridge (src/utils/nativeModules/voiceKey.ts)
// and the native press state machine (VoiceKeyHandler.java, needs a JDK).
import { it } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { NativeModules, emitNativeEvent } from 'react-native'

const enabled = []
NativeModules.VoiceKeyModule = { setEnabled: value => enabled.push(value), addListener() {}, removeListeners() {} }
const { onVoiceKey } = await import('../src/utils/nativeModules/voiceKey.ts')

it('enables key capture only while at least one subscriber exists', () => {
  const calls = []
  const removeA = onVoiceKey(() => calls.push('a'))
  const removeB = onVoiceKey(() => calls.push('b'))
  assert.deepEqual(enabled, [true], 'the second subscriber does not re-enable')
  emitNativeEvent('voice-key')
  assert.deepEqual(calls, ['a', 'b'])
  removeA()
  removeA()
  assert.deepEqual(enabled, [true], 'removing twice is a no-op and one subscriber remains')
  removeB()
  assert.deepEqual(enabled, [true, false])
  emitNativeEvent('voice-key')
  assert.deepEqual(calls, ['a', 'b'], 'removed handlers are not called')
})

const root = path.resolve(fileURLToPath(import.meta.url), '../..')
const hasJdk = spawnSync('javac', ['-version']).status === 0
it('native press state machine handles release, repeat, cancellation, page changes and key identity', { skip: !hasJdk && 'javac not found' }, () => {
  const output = mkdtempSync(path.join(tmpdir(), 'lx-voice-key-'))
  try {
    const sources = [
      path.join(root, 'android/app/src/main/java/cn/toside/music/car/utils/VoiceKeyHandler.java'),
      path.join(root, 'test/fixtures/voice-key/VoiceKeyHandlerTest.java'),
    ]
    const compile = spawnSync('javac', ['-d', output, ...sources], { encoding: 'utf8' })
    assert.equal(compile.status, 0, `javac failed: ${compile.stderr}`)
    const run = spawnSync('java', ['-cp', output, 'VoiceKeyHandlerTest'], { encoding: 'utf8' })
    assert.equal(run.status, 0, `native press test failed: ${run.stderr}`)
  } finally {
    rmSync(output, { recursive: true, force: true })
  }
})
