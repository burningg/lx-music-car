// 发版前更新版本号与更新日志：npm run publish [新版本号]
// 读取 publish/changeLog.md，写入 CHANGELOG.md，并递增 package.json 的 version / versionCode。
const chalk = require('chalk')
const updateChangeLog = require('./utils/updateChangeLog')

const run = async() => {
  await updateChangeLog(process.argv.slice(2)[0])
  console.log(chalk.green('日志更新完成~'))
}

run()
