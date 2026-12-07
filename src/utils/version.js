import { httpGet } from '@/utils/request'
import { name } from '../../package.json'
import { PROJECT_URL, PROJECT_REPOSITORY } from '@/config/project'
import { downloadFile, stopDownload, temporaryDirectoryPath } from '@/utils/fs'
import { getSupportedAbis, installApk } from '@/utils/nativeModules/utils'
import { APP_PROVIDER_NAME } from '@/config/constant'
const abis = [
  'arm64-v8a',
  'armeabi-v7a',
  'x86_64',
  'x86',
  'universal',
]
const GH_PROXY = 'https://gh-proxy.com/'
// Try gh-proxy first for faster access, then fall back to GitHub directly.
const withProxy = url => [GH_PROXY + url, url]
// Version info comes from this fork's GitHub Releases, which CI creates on every master build.
// Never fall back to upstream channels.
const address = withProxy(`https://api.github.com/repos/${PROJECT_REPOSITORY}/releases?per_page=10`)
const versionRxp = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/
const request = async(url, retryNum = 0) => {
  return new Promise((resolve, reject) => {
    httpGet(url, {
      timeout: 10000,
    }, (err, resp, body) => {
      if (err || resp.statusCode != 200) {
        ++retryNum >= 3
          ? reject(err || new Error(resp.statusMessage || resp.statusCode))
          : request(url, retryNum).then(resolve).catch(reject)
      } else resolve(body)
    })
  })
}
const formatReleaseDesc = (body = '') => {
  return String(body ?? '')
    .replace(/\r\n/g, '\n')
    // CI appends APK checksums to the release notes; they are not useful in the update dialog.
    .replace(/\n*#{1,6} *File MD5[\s\S]*$/i, '')
    .replace(/(?:^|(\n))#{1,6} (.+)\n/g, '$1$2')
    .trim()
}
const parseReleases = releases => {
  if (!Array.isArray(releases)) throw new Error('Invalid release metadata for ' + name)
  const versions = []
  for (const release of releases) {
    if (!release || release.draft || release.prerelease || typeof release.tag_name != 'string') continue
    const version = release.tag_name.replace(/^v/i, '')
    if (!versionRxp.test(version)) continue
    versions.push({ version, desc: formatReleaseDesc(release.body) })
  }
  if (!versions.length) throw new Error('No release found for ' + name)
  const [latest, ...history] = versions
  return { ...latest, history }
}
export const getVersionInfo = async(index = 0) => {
  try {
    return parseReleases(await request(address[index]))
  } catch (err) {
    if (index + 1 >= address.length) throw err
    return getVersionInfo(index + 1)
  }
}
const getTargetAbi = async() => {
  const supportedAbis = await getSupportedAbis()
  for (const abi of abis) {
    if (supportedAbis.includes(abi)) return abi
  }
  return abis[abis.length - 1]
}
let downloadJobId = null
const noop = (total, download) => {}
let apkSavePath
export const downloadNewVersion = async(version, onDownload = noop) => {
  const abi = await getTargetAbi()
  const urls = withProxy(`${PROJECT_URL}/releases/download/v${version}/${name}-v${version}-${abi}.apk`)
  let savePath = `${temporaryDirectoryPath}/${name}.apk`
  const download = (index = 0) => {
    if (downloadJobId) stopDownload(downloadJobId)
    const { jobId, promise } = downloadFile(urls[index], savePath, {
      progressInterval: 500,
      connectionTimeout: 20000,
      readTimeout: 30000,
      begin({ statusCode, contentLength }) {
        onDownload(contentLength, 0)
      },
      progress({ contentLength, bytesWritten }) {
        onDownload(contentLength, bytesWritten)
      },
    })
    downloadJobId = jobId
    return promise.then(({ statusCode }) => {
      if (statusCode != 200) throw new Error(`APK download failed: HTTP ${statusCode}`)
    }).catch(err => {
      if (index + 1 >= urls.length) throw err
      return download(index + 1)
    })
  }
  return download().then(() => {
    apkSavePath = savePath
    return updateApp()
  })
}
export const updateApp = async() => {
  if (!apkSavePath) throw new Error('apk Save Path is null')
  await installApk(apkSavePath, APP_PROVIDER_NAME)
}
