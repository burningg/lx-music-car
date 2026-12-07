# lx-music-car change log

All notable changes to this project will be documented in this file.

Project versioning adheres to [Semantic Versioning](http://semver.org/).

## [1.1.1](https://github.com/burningg/lx-music-car/compare/v1.0.0...v1.1.1) - 2026-12-07

### 新增

- AI 语音助手（可选，默认关闭）：在设置中填写兼容 OpenAI 接口的服务地址、API Key 和模型后，可通过导航栏按钮或方向盘语音键唤起，回复由系统 TTS 朗读。
- “下一首”“暂停”“打开搜索”“收藏这首”“收藏这个歌单”等常用指令在本地直接执行，不请求模型。
- 助手可搜索并播放歌曲和歌单、收藏在线歌单到“我的列表”、切换或播放“我的列表”中的歌单。
- 方向盘语音键支持在搜索页进行语音搜索。
- 全屏模式，可隐藏系统状态栏和导航栏。
- 备份与恢复。

### 优化

- 语音识别的断句检测加入噪声基线跟踪，减少车内噪声干扰。
- 语音键服务更稳定，并可选择 TTS 引擎。
- 重做设置界面布局。
- 简化横屏播放页布局，并在播放页增加设置入口。
- 导航栏避开状态栏，不再遮挡时间。

### 修复

- 修复小芸歌单无法加载的问题。
- 修复弹窗中浮层的层级问题。

### 移除

- 移除全屏歌词。

## [1.0.0](https://github.com/burningg/lx-music-car/releases/tag/v1.0.0) - 2026-11-12

### 首个车机版

- LX Music Car 从 1.0.0 开始独立版本编号。
- 面向车机与平板优化横屏导航、音乐列表及播放界面。
- 提供白天与黑夜主题。
- 更新检测与安装包下载使用本项目仓库。
