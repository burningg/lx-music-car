# LX Music Car

基于 [lx-music-mobile](https://github.com/lyswhut/lx-music-mobile) 二次修改的 Android 音乐播放器 UI，面向**车机与平板**，为横屏大屏重新设计布局与交互。

## 基础功能

- **横屏布局**：侧边导航、音乐列表与播放界面针对大屏触控重新设计。
- **找歌**：搜索歌曲与歌单，浏览歌单广场和排行榜。
- **我的列表**：试听列表、我的收藏与自建歌单。
- **播放**：正在播放页提供播放控制与歌词显示。
- **音源**：使用自定义音源脚本。
- **语音输入**：搜索页支持离线语音识别，可由方向盘语音键触发。
- **显示**：白天、黑夜主题；可开启全屏，隐藏系统状态栏和导航栏。

## 音源
本项目不包含内置音源，初次使用需要手动添加音源

可参考项目 [pdone/lx-music-source](https://github.com/pdone/lx-music-source)

## AI 助手（需要在车机辅助功能开启lx-music-car的语音功能支持，否则默认会唤醒车机助手）

可选功能，默认关闭。在设置中开启，并填写兼容 OpenAI 接口的服务地址、API Key 和模型（默认 DeepSeek）。
开启后可通过导航栏按钮或方向盘语音键唤起，回复由系统 TTS 朗读。对话内容会发送到所配置的服务。

“下一首”“暂停”“打开搜索”“收藏这首”“收藏这个歌单”等常用指令在本地直接执行，不请求模型。

助手只能调用以下工具，不提供删除、清空列表或修改设置等破坏性操作：

| 工具 | 作用 |
| --- | --- |
| `switch_menu` | 切换页面：搜索、歌单广场、排行榜、我的列表、正在播放、设置 |
| `playback_control` | 播放、暂停、播放/暂停切换、上一首、下一首、停止 |
| `get_now_playing` | 获取当前歌曲和歌手 |
| `collect_current` | 收藏当前歌曲 |
| `search_music` | 搜索歌曲并展示结果，可直接播放第 1 首 |
| `play_search_result` | 播放最近一次歌曲搜索结果中的第 N 首 |
| `search_songlist` | 搜索歌单并展示结果，可直接播放第 1 个歌单，可随机 |
| `open_songlist` | 打开最近一次歌单搜索结果中的第 N 个歌单 |
| `play_songlist` | 播放最近一次歌单搜索结果中的第 N 个歌单，可随机 |
| `collect_songlist` | 收藏在线歌单到“我的列表”：搜索结果中的第 N 个，或当前打开、正在播放的歌单 |
| `list_my_playlists` | 列出“我的列表”中的歌单及歌曲数 |
| `switch_my_playlist` | 切换到“我的列表”中的指定歌单，不播放 |
| `play_my_playlist` | 播放“我的列表”中的指定歌单，可随机 |

## 界面预览

### 白天主题

![LX Music Car 白天主题](docs/images/theme-day.png)

### 黑夜主题

![LX Music Car 黑夜主题](docs/images/theme-night.png)

## 本地运行

安装依赖并连接 Android 设备后，运行 `npm run android`；独立 APK 打包使用 `npm run pack:android:standalone`。离线语音构建还需要 Rust 和 Android 编译目标，见 [离线语音输入](docs/Android语音输入.md)。详见 [Android 启动与打包](docs/Android启动与打包.md)。

## 备份与恢复

卸载前可在 **设置 → 备份与恢复 → 应用备份** 手动导出设置、音源脚本、收藏和歌单等数据，
保存到 `Download`、`Documents` 或外置存储的公共目录。重装后选择 **恢复备份**，确认后重新打开应用生效。
不自动备份、不上传数据；备份文件未加密，请妥善保管。详见 [手动备份与恢复](docs/手动备份与恢复.md)。

## 版本与更新

本项目从 **1.0.0** 开始独立编号。
应用只检查 `package.json` 中 `repository.url` 对应仓库的 `master/publish/version.json`，
不使用其他更新源。更新元数据必须包含 `name: "lx-music-car"`，
缺少标识或标识不匹配的旧元数据会被拒绝。

发布时请同步维护 `package.json` 的 `version`、递增的 Android `versionCode`、
`package-lock.json` 的根版本，以及 `publish/version.json`、`publish/changeLog.md`。
更新元数据中的 `history` 与 `CHANGELOG.md` 只记录本项目版本。
安装包沿用 `lx-music-car-v<版本号>-<ABI>.apk` 命名，发布到同一仓库的 `v<版本号>` Release。
更新检测读取的是远程文件，本地改动需合入 `master` 后才会在更新源生效。

## 致谢与协议

感谢 [LX Music Mobile](https://github.com/lyswhut/lx-music-mobile) 提供开源基础。本项目遵循 [Apache-2.0](LICENSE) 及[补充协议](docs/使用协议.md)。请尊重音乐版权，支持正版。

**离线语音组件授权提示**：新增的第三方推理源码及模型不因本项目的 Apache-2.0 声明而获得授权。当前接入用于本地验证，对外分发前必须确认代码、模型的使用及分发许可，见 [第三方说明](third_party/offline-stt/NOTICE.md)。
