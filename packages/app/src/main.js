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

webview.on('page-load-finished', () => {
  win.center()
  win.show()
  win.focus()
})

app.run()
