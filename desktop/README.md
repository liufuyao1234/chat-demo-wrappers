# ChatDemo 桌面版（Electron 外壳）

把上游静态网页包装进 Electron 窗口，并提供一个只监听 `127.0.0.1` 的静态服务，避免 `file://` 的 CORS 限制。

## 结构

- `main.js` — 主进程：起本地静态服务、创建窗口、外链丢给系统浏览器、单实例、页面加载失败打日志。
- `web/` — 上游网页资源（`index.html` + `static/`），原样保留，MIT 许可见 `web/LICENSE.upstream.txt`。
- `build/icon.ico` — 应用图标，由 `../tools/make_icons.py` 生成。

## 开发运行

```bash
npm install
npm start
```

## 打包

```bash
npm run dist:portable    # 单文件便携版 dist/ChatDemo-0.1.4-portable.exe
npm run dist:setup       # NSIS 安装包 dist/ChatDemo-0.1.4-setup.exe
```

国内网络下先设镜像（Electron 与 electron-builder 的二进制都走镜像）：

```bash
export ELECTRON_MIRROR=https://registry.npmmirror.com/-/binary/electron/
export ELECTRON_BUILDER_BINARIES_MIRROR=https://npmmirror.com/mirrors/electron-builder-binaries/
```

如果卡在 `winCodeSign` 解压失败（无符号链接权限），可以手动把
`winCodeSign-2.6.0` 解到 `%LOCALAPPDATA%\\electron-builder\\Cache\\winCodeSign\\`，本仓库不需要代码签名，
也可以临时关掉签名步骤。

## 换图标

```bash
npm run icons   # 等价于 python ../tools/make_icons.py
```

脚本会重绘 1024px 源图并写出 `build/icon.ico`（含 16~256 多尺寸）。
