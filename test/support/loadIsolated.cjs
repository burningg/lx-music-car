// Loads one source file in its own VM context with every import supplied by the test.
// Use it for hooks and components whose React/React Native dependencies must be faked;
// plain modules can be imported directly through the ESM hooks in hooks.mjs.
const { readFileSync } = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')

const root = path.resolve(__dirname, '../..')

/**
 * @param {string} file path relative to the repository root
 * @param {Record<string, unknown>} dependencies module id → fake module; any other import throws
 * @param {Record<string, unknown>} [context] extra globals for the VM (e.g. `global`, `Date`)
 */
module.exports = function loadIsolated(file, dependencies = {}, context = {}) {
  const filename = path.join(root, file)
  const { outputText } = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true, target: ts.ScriptTarget.ES2020 },
    fileName: filename,
  })
  const module = { exports: {} }
  vm.runInNewContext(outputText, {
    module,
    exports: module.exports,
    ...context,
    require(id) {
      if (Object.hasOwn(dependencies, id)) return dependencies[id]
      throw new Error(`Unmocked dependency ${id} in ${file}`)
    },
  }, { filename })
  return module.exports
}
