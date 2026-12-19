import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css',
}

const DEV_SERVER = 'http://localhost:2222'

const forwardToDevServer = async url => {
  try {
    const res = await fetch(new URL(url.pathname + url.search, DEV_SERVER))
    const headers = new Headers(res.headers)
    headers.delete('content-encoding')
    headers.delete('content-length')
    headers.delete('transfer-encoding')
    return new Response(res.body, {
      status: res.status,
      statusText: res.statusText,
      headers,
    })
  } catch {
    return new Response(`Dev server unavailable: ${DEV_SERVER}`, {
      status: 502,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
  }
}

const register = win => {
  win.registerProtocol('app', async request => {
    const url = new URL(request.url)

    if (process.env.NODE_ENV === 'development') {
      return forwardToDevServer(url)
    }

    const path = join(import.meta.dirname, '..', 'dist-ui', url.pathname)
    console.log(path)
    try {
      return new Response(await readFile(path), {
        headers: { 'Content-Type': MIME[extname(path)] ?? 'application/octet-stream' },
      })
    } catch {
      return new Response(`Not found: ${url.pathname}`, {
        status: 404,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      })
    }
  })
}

export default { register }
