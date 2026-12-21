import { Application } from '@webviewjs/webview'
import protocol from './protocol'

const app = new Application()

const win = app.createBrowserWindow({
  title: '测试窗口',
  width: 640,
  height: 480,
  visible: false,
})

protocol.register(win)

const webview = win.createWebview({ url: 'app://localhost/index.html' })

webview.expose('native', {
  dev: () => {
    return process.env.NODE_ENV === 'development'
  },
  debug: () => {
    if (webview.isDevtoolsOpen()) {
      webview.closeDevtools()
    } else {
      webview.openDevtools()
    }
    return {}
  },
  hello: () => {
    return 'hello world'
  },
})

const centerWindow = () => {
  const monitor = win.getCurrentMonitor() ?? win.getPrimaryMonitor()
  if (!monitor) {
    win.center()
    return
  }
  const outer = win.getOuterSize()
  const x = Math.round(monitor.position.x + (monitor.size.width - outer.width) / 2)
  const y = Math.round(monitor.position.y + (monitor.size.height - outer.height) / 2)
  win.setPosition(x, y)
}

webview.on('page-load-finished', () => {
  centerWindow()
  win.show()
  win.focus()
  setTimeout(centerWindow, 50)
})

app.run()
