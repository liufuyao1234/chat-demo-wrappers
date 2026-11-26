'use strict'

const { app, BrowserWindow, Menu, shell } = require('electron')
const http = require('http')
const path = require('path')
const fs = require('fs')

const APP_TITLE = 'API 使用 demo'
const WEB_ROOT = path.join(__dirname, 'web')
const HOST = '127.0.0.1'

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.eot': 'application/vnd.ms-fontobject',
  '.wasm': 'application/wasm',
  '.pdf': 'application/pdf'
}

function sendFile (filePath, res) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('Failed to read asset')
      return
    }
    const type = MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream'
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': data.length, 'Cache-Control': 'no-cache' })
    res.end(data)
  })
}

function startStaticServer () {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      let pathname = '/'
      try {
        pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
      } catch (_) {
        pathname = '/'
      }
      if (pathname.endsWith('/')) pathname += 'index.html'

      const target = path.normalize(path.join(WEB_ROOT, pathname))
      if (target !== WEB_ROOT && !target.startsWith(WEB_ROOT + path.sep)) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' })
        res.end('Forbidden')
        return
      }

      fs.stat(target, (err, stat) => {
        if (!err && stat.isFile()) {
          sendFile(target, res)
          return
        }
        // Single-page app fallback for client-side routes.
        if (!path.extname(pathname)) {
          sendFile(path.join(WEB_ROOT, 'index.html'), res)
          return
        }
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
        res.end('Not found')
      })
    })
    server.on('error', reject)
    server.listen(0, HOST, () => resolve({ server, port: server.address().port }))
  })
}

function buildMenu () {
  const template = [
    {
      label: '编辑',
      submenu: [
        { role: 'undo', label: '撤销' },
        { role: 'redo', label: '重做' },
        { type: 'separator' },
        { role: 'cut', label: '剪切' },
        { role: 'copy', label: '复制' },
        { role: 'paste', label: '粘贴' },
        { role: 'selectAll', label: '全选' }
      ]
    },
    {
      label: '视图',
      submenu: [
        { role: 'reload', label: '重新加载' },
        { role: 'toggleDevTools', label: '开发者工具' },
        { type: 'separator' },
        { role: 'resetZoom', label: '实际大小' },
        { role: 'zoomIn', label: '放大' },
        { role: 'zoomOut', label: '缩小' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: '全屏' }
      ]
    }
  ]
  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}

async function createWindow () {
  const { server, port } = await startStaticServer()
  const origin = `http://${HOST}:${port}`

  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 900,
    minHeight: 600,
    title: APP_TITLE,
    backgroundColor: '#ffffff',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false
    }
  })

  win.once('ready-to-show', () => win.show())

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url)
    return { action: 'deny' }
  })

  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(origin)) {
      event.preventDefault()
      if (/^https?:/i.test(url)) shell.openExternal(url)
    }
  })

  win.on('closed', () => server.close())

  win.webContents.on('did-fail-load', (_event, code, description, url, isMainFrame) => {
    if (isMainFrame) console.error('[chatdemo] failed to load', code, description, url)
  })

  await win.loadURL(origin + '/index.html')

  // Optional headless smoke check used while packaging: render, screenshot, exit.
  if (process.env.CHATDEMO_SMOKE) {
    await new Promise((resolve) => setTimeout(resolve, 2500))
    try {
      const image = await win.webContents.capturePage()
      if (!image.isEmpty()) fs.writeFileSync(process.env.CHATDEMO_SMOKE, image.toPNG())
      console.log('[chatdemo] smoke screenshot written to', process.env.CHATDEMO_SMOKE)
    } catch (error) {
      console.error('[chatdemo] smoke capture failed', error)
    }
    setTimeout(() => app.quit(), 300)
  }

  return win
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    const [win] = BrowserWindow.getAllWindows()
    if (win) {
      if (win.isMinimized()) win.restore()
      win.focus()
    }
  })

  app.whenReady().then(async () => {
    app.setAppUserModelId('com.deepseek.chatdemo')
    buildMenu()
    await createWindow()
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })

  app.on('window-all-closed', () => {
    app.quit()
  })
}
