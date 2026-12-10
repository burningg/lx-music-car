// Mutable so tests can install a fake native module before importing the wrapper.
export const NativeModules = {}
export const Platform = { OS: 'android', select: options => options.android ?? options.default }
const listeners = new Map()
export class NativeEventEmitter {
  addListener(name, handler) {
    if (!listeners.has(name)) listeners.set(name, new Set())
    listeners.get(name).add(handler)
    return { remove() { listeners.get(name)?.delete(handler) } }
  }
}
/** Test helper: deliver a native event to every JS subscriber. */
export const emitNativeEvent = (name, payload) => {
  for (const handler of [...(listeners.get(name) ?? [])]) handler(payload)
}
