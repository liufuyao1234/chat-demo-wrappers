# Third-party notices

## Upstream web application

`desktop/web/` 与 `android/assets/web/` 来自 DeepSeek 发布的网页版示例 “API 使用 demo” v0.1.4，随附 MIT 许可证：

```
MIT License

Copyright (c) 2026 DeepSeek

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Runtime dependencies

- **Electron** (MIT) — 桌面版运行时，构建产物内含 Chromium 与 Node.js 的许可证文件。
- **electron-builder** (MIT) — 打包工具。
- **Android WebView / Android SDK** — 安卓版未引入任何第三方库，只用系统 `android.webkit` API。
- **KaTeX 字体** — 上游网页包自带，随上游 MIT 许可分发。
