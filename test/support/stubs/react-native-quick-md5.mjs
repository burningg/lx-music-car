import { createHash } from 'node:crypto'

export const stringMd5 = str => createHash('md5').update(str).digest('hex')
