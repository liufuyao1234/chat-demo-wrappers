# ChatDemo Desktop & Android Wrappers

把 DeepSeek 官方网页版示例 **“API 使用 demo” v0.1.4**（纯静态前端）封装成可双击运行的桌面程序和可安装的安卓 APK 的一套开源外壳。

> 上游网页包版权归 DeepSeek，MIT 许可，见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。本仓库只包含**外壳代码、构建脚本与说明**，不包含任何 API Key。

| 平台 | 产物 | 实现 |
|---|---|---|
| Windows 桌面 | 便携 exe / NSIS 安装包 | Electron 31 外壳 + 本地静态服务 |
| 安卓 | APK（Android 7.0+） | 原生 Java Activity + 系统 WebView + assets 拦截 |

![桌面版](docs/screenshots/desktop.png)

<sub>桌面版（Windows）</sub>

![安卓版](docs/screenshots/android.png)

<sub>安卓版（Android 14 模拟器实机运行）</sub>

## 仓库结构

```
desktop/                 Electron 外壳
  main.js                主进程：内置 127.0.0.1 静态服务、外链转浏览器、单实例
  package.json           electron-builder 配置（portable + nsis）
  build/icon.ico         应用图标（由 tools/make_icons.py 生成）
  web/                   上游网页资源（MIT，保留 LICENSE.upstream.txt）
android/                 Android 外壳
  AndroidManifest.xml
  src/com/chatdemo/app/MainActivity.java
  res/                   启动图标（mipmap-*）
  res/values/strings.xml 应用名
  build.sh               无需 Gradle 的 APK 构建脚本
  assets/web/            上游网页资源
tools/make_icons.py      统一生成桌面 ico 与安卓各密度图标
docs/screenshots/        桌面与安卓截图
```

## 关键设计

**桌面版**：不直接用 `file://` 打开页面，而是在主进程里起一个只监听 `127.0.0.1` 的静态文件服务，窗口加载 `http://127.0.0.1:<随机端口>/index.html`。这样 SPA 的客户端路由、字体、`fetch` 都是正常的 http 语义，避开 `file://` 下的 CORS 限制。

**安卓版**：不需要监听端口。WebView 加载 `http://127.0.0.1:8080/index.html`，`WebViewClient.shouldInterceptRequest` 把该 origin 的请求直接映射到 `assets/web/` 并给出正确 MIME，其余域名（如 `api.deepseek.com`）照常走网络。

两个平台都验证过：页面 origin 是 `http://127.0.0.1:*`，DeepSeek 接口会回显该 Origin 并放行预检，因此 `fetch` 直连 `https://api.deepseek.com` 可用，无需关闭 `webSecurity`、也不需要在 APK 里加代理。

## 构建

### 桌面（Windows）

```bash
cd desktop
npm install
npm start                 # 开发运行
npm run dist:portable     # 生成单文件便携 exe
npm run dist:setup        # 生成 NSIS 安装包
```

国内网络可先设镜像，省去从 GitHub 拉 Electron 的时间：

```bash
export ELECTRON_MIRROR=https://registry.npmmirror.com/-/binary/electron/
export ELECTRON_BUILDER_BINARIES_MIRROR=https://npmmirror.com/mirrors/electron-builder-binaries/
```

### 安卓

需要 JDK 17+、Android SDK（build-tools 34+、platform 34 或更高）、Python 3（用于把 `classes.dex` 放进 APK）。

```bash
export ANDROID_HOME=/path/to/android-sdk
cd android
./build.sh              # 输出 dist/ChatDemo-<version>.apk
```

首次构建会在 `keystore/` 生成签名用的 keystore（默认口令 `chatdemo2024`，可用环境变量覆盖）。**正式发布请换成你自己的 keystore**，并且不要把私钥提交进仓库。

## 下载

已构建好的产物见 [Releases](../../releases)：

- `ChatDemo-0.1.4-portable.exe` — 便携版（约 69 MB）
- `ChatDemo-0.1.4-setup.exe` — 安装版（约 76 MB）
- `ChatDemo-0.1.4.apk` — 安卓安装包（约 1.9 MB）

## 使用

1. 打开程序，在“设置 → 通用设置”里填入自己的 DeepSeek API Key（`sk-` 开头）。
2. 需要联网，应用直连 `https://api.deepseek.com`。

API Key 只保存在本机（桌面：`%APPDATA%\ChatDemo`；安卓：应用私有目录），不会上传到任何第三方。

## 已知限制

- 桌面便携版每次启动会先把 Electron 解压到临时目录，冷启动比安装版慢几秒。
- APK 使用自签名证书，安装时系统会提示“未知来源”，属正常现象；仓库里的 keystore 仅供本地构建演示。
- 上游网页包只有英文文案，未做汉化。
- 老旧国产 ROM 若系统 WebView 版本过旧，可能出现渲染异常，升级系统 WebView 即可。

## License

外壳代码以 [MIT](LICENSE) 发布。上游网页包为 MIT（Copyright (c) 2026 DeepSeek），其许可证随资源一并保留，详见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
