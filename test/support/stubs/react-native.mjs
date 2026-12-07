export const NativeModules = {}
export const Platform = { OS: 'android', select: options => options.android ?? options.default }
export class NativeEventEmitter {
  addListener() { return { remove() {} } }
}
