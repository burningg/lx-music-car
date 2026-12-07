// Module hooks that let Node load the app's source files under test:
// resolves the `@/` alias and extensionless imports, loads src files as ESM
// (TypeScript via Node's type stripping), and swaps React Native native
// modules for Node stand-ins.
import { existsSync, statSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const root = path.resolve(fileURLToPath(import.meta.url), '../../..')
const srcDir = path.join(root, 'src')
const stubDir = path.join(root, 'test/support/stubs')

const stubs = {
  'react-native': 'react-native.mjs',
  'react-native-quick-base64': 'react-native-quick-base64.mjs',
  'react-native-quick-md5': 'react-native-quick-md5.mjs',
  'react-native-background-timer': 'react-native-background-timer.mjs',
}
// Source files replaced by a stub, keyed by path relative to src without extension.
const srcStubs = {
  'utils/nativeModules/crypto': 'nativeCrypto.mjs',
}

const isFile = p => existsSync(p) && statSync(p).isFile()
const withExtension = base => {
  for (const candidate of [base, `${base}.js`, `${base}.ts`, `${base}.tsx`, path.join(base, 'index.js'), path.join(base, 'index.ts')]) {
    if (isFile(candidate)) return candidate
  }
  return null
}
const toStub = file => pathToFileURL(path.join(stubDir, file)).href

export async function resolve(specifier, context, nextResolve) {
  if (stubs[specifier]) return { url: toStub(stubs[specifier]), shortCircuit: true }

  let base = null
  if (specifier.startsWith('@/')) base = path.join(srcDir, specifier.slice(2))
  else if ((specifier.startsWith('./') || specifier.startsWith('../')) && context.parentURL?.startsWith('file:')) {
    base = path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier)
  }
  if (base && base.startsWith(srcDir)) {
    const rel = path.relative(srcDir, base).replace(/\.(js|ts|tsx)$/, '').split(path.sep).join('/')
    if (srcStubs[rel]) return { url: toStub(srcStubs[rel]), shortCircuit: true }
    const file = withExtension(base)
    if (file) return { url: pathToFileURL(file).href, shortCircuit: true }
  }
  return nextResolve(specifier, context)
}

export async function load(url, context, nextLoad) {
  if (url.startsWith('file:')) {
    const file = fileURLToPath(url)
    if (file.startsWith(srcDir)) {
      if (file.endsWith('.js')) return nextLoad(url, { ...context, format: 'module' })
      if (file.endsWith('.ts')) return nextLoad(url, { ...context, format: 'module-typescript' })
    }
  }
  return nextLoad(url, context)
}
