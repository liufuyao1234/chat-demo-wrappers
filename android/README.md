# ChatDemo 安卓版（原生 WebView 外壳）

不依赖 Gradle、不引入任何第三方库：一个 `Activity` 加系统 `WebView`，网页资源打进 `assets/`，用 `shouldInterceptRequest` 把 `http://127.0.0.1:8080/*` 映射到 assets。

## 要求

- JDK 17+（构建与签名都用它）
- Android SDK：`build-tools` 34.0.0 或更高、`platforms/android-34` 或更高
- Python 3（仅用于把 `classes.dex` 写进 APK）

## 构建

```bash
export ANDROID_HOME=/path/to/android-sdk
# 可选：export JAVA_HOME=/path/to/jdk-17
./build.sh
```

产物：`dist/ChatDemo-<versionName>.apk`。脚本会自动挑最新的 build-tools 与 platform，
首次运行会生成 `keystore/chatdemo-release.jks`（口令 `chatdemo2024`，可用
`KEYSTORE_PASS` / `KEY_PASS` / `KEY_ALIAS` 覆盖）。

**发布前务必换成自己的 keystore**：换签名后老用户需要先卸载旧版本才能装。

## 工作原理

1. `Base URL` 固定为 `http://127.0.0.1:8080/`，`WebView` 不会真的发请求——
   `shouldInterceptRequest` 命中该 host 时直接从 `assets/web/<path>` 读文件，
   按扩展名给出 MIME；路径没有扩展名（客户端路由）时回落到 `index.html`。
2. 其他域名（`api.deepseek.com`）返回 `null`，照常走系统网络栈。
3. 页面 origin 为 `http://127.0.0.1:8080`，DeepSeek 接口回显该 Origin 并放行预检，
   所以网页里的 `fetch` 可以直接调 API。
4. 补齐 WebView 里网页版默认缺失的三件事：
   - `onShowFileChooser` → 系统文件选择器（导入历史对话 ZIP）
   - `HTMLAnchorElement.prototype.click` 的 JS 钩子 + `@JavascriptInterface` 桥（导出对话的 blob 下载）
   - 外部链接转系统浏览器

## 安装测试

```bash
adb install -r dist/ChatDemo-0.1.4.apk
adb shell am start -n com.chatdemo.app/.MainActivity
# 也可以直接打开某个资源页面，便于排查：
adb shell am start -n com.chatdemo.app/.MainActivity -e path index.html
```

日志里搜 `ChatDemoWeb` 可以看到页面 `console` 输出。

## 说明

- `minSdkVersion 24`（Android 7.0），`targetSdkVersion 34`，`compileSdkVersion` 跟构建时选的 platform 走。
- 没有引入 AndroidX，`aapt2` 直接链接，dex 用 `d8`，签名为 v2 + v3。
- 导航栏/状态栏按浅色背景设置，浅色主题固定 `Theme.DeviceDefault.Light.NoActionBar`。
