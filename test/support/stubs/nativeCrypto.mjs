// Node stand-in for src/utils/nativeModules/crypto.ts. Mirrors
// android/.../crypto/AES.java and RSA.java: inputs and outputs are base64,
// mode 'AES' is Java's default AES/ECB/PKCS5Padding.
import { createCipheriv, createDecipheriv, publicEncrypt, constants } from 'node:crypto'

export const AES_MODE = { CBC_128_PKCS7Padding: 'AES/CBC/PKCS7Padding', ECB_128_NoPadding: 'AES' }
export const RSA_PADDING = { OAEPWithSHA1AndMGF1Padding: 'RSA/ECB/OAEPWithSHA1AndMGF1Padding', NoPadding: 'RSA/ECB/NoPadding' }

const cipherArgs = (key, iv, mode) => {
  const keyBuf = Buffer.from(key, 'base64')
  const bits = keyBuf.length * 8
  if (mode == AES_MODE.ECB_128_NoPadding) return [`aes-${bits}-ecb`, keyBuf, null]
  const ivBuf = Buffer.alloc(16)
  Buffer.from(iv, 'base64').copy(ivBuf, 0, 0, 16)
  return [`aes-${bits}-cbc`, keyBuf, ivBuf]
}

export const aesEncryptSync = (text, key, iv, mode) => {
  const cipher = createCipheriv(...cipherArgs(key, iv, mode))
  return Buffer.concat([cipher.update(Buffer.from(text, 'base64')), cipher.final()]).toString('base64')
}
export const aesDecryptSync = (text, key, iv, mode) => {
  const decipher = createDecipheriv(...cipherArgs(key, iv, mode))
  return Buffer.concat([decipher.update(Buffer.from(text, 'base64')), decipher.final()]).toString('utf8')
}
export const aesEncrypt = async(...args) => aesEncryptSync(...args)
export const aesDecrypt = async(...args) => aesDecryptSync(...args)

const toPem = key => key.includes('BEGIN') ? key : `-----BEGIN PUBLIC KEY-----\n${key.trim()}\n-----END PUBLIC KEY-----`
export const rsaEncryptSync = (text, key, padding) => publicEncrypt({
  key: toPem(key),
  padding: padding == RSA_PADDING.NoPadding ? constants.RSA_NO_PADDING : constants.RSA_PKCS1_OAEP_PADDING,
}, Buffer.from(text, 'base64')).toString('base64')
export const rsaEncrypt = async(...args) => rsaEncryptSync(...args)
