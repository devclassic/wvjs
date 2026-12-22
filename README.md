# wvjs

基于 [WebviewJS](https://webview.js.org)（`@webviewjs/webview`）的桌面应用开发模板：原生外壳负责窗口与系统能力，前端使用 Vue 3 + Vite + Element Plus，开发时热更新，构建时打包为单个可执行文件。

## 技术栈

- **桌面端**：`@webviewjs/webview`（Rust / N-API 绑定 tao + wry，Windows 下使用系统 WebView2）
- **前端**：Vue 3（`<script setup>`）、Vite 8、Element Plus、vfonts（FiraCode / FiraSans）
- **工程**：pnpm workspace、tsx（开发运行 / 文件监听）、Deno（`deno compile` 打包可执行文件）
- **辅助**：cross-spawn、fs-extra、Prettier

## 目录结构

```text
.
├─ packages/
│  ├─ ui/                        # 前端（Vue 3 + Vite）
│  │  ├─ public/favicon.svg
│  │  ├─ src/
│  │  │  ├─ main.js              # 前端入口：挂载 Vue、注册 F12 / 右键行为
│  │  │  ├─ App.vue              # 示例页面：调用 native.hello()
│  │  │  └─ assets/css/base.css  # 全局样式与字体变量
│  │  ├─ index.html
│  │  └─ vite.config.js          # 开发端口 2222、base './'、HMR ws 配置
│  └─ app/                       # 桌面端（WebviewJS）
│     ├─ src/
│     │  ├─ main.js              # 创建窗口与 webview，暴露 native API
│     │  └─ protocol.js          # app:// 自定义协议：开发转发 Vite / 生产读 dist-ui
│     ├─ scripts/
│     │  ├─ dev.js               # 设置 NODE_ENV=development，tsx watch 启动
│     │  └─ build.js             # deno compile 打包，macOS 产出 dist/hello.app，其余平台产出 dist/hello(.exe)
│     ├─ icons/                  # icon.ico / icon.icns / icon.png
│     └─ dist-ui/                # 构建时由 ui/dist 复制而来（已忽略）
├─ scripts/
│  ├─ dev.js                     # 同时启动 ui 与 app 的开发进程
│  └─ build.js                   # 串联前端构建 → 复制产物 → 打包桌面端 → 汇总到根 dist
├─ dist/                         # 最终交付产物（已忽略）；macOS 下含 hello.app 与配套的 fix.sh
├─ package.json
└─ pnpm-workspace.yaml
```

## 环境要求

- Node.js >= 22（当前使用 v22）
- pnpm（当前使用 v12）
- Windows 需安装 WebView2 Runtime（Windows 11 通常自带，Windows 10 可手动安装）
- Linux 需安装 WebKitGTK 4.1 运行库 `libwebkit2gtk-4.1-0`（如 Debian / Ubuntu：`sudo apt install libwebkit2gtk-4.1-0`；Fedora：`sudo dnf install webkit2gtk4.1`；Arch：`sudo pacman -S webkit2gtk-4.1`）
- 仅打包可执行文件时需要安装 [Deno](https://deno.com) 并加入 `PATH`

## 快速开始

```bash
pnpm install
pnpm dev
```

`pnpm dev` 会同时启动两个进程：

1. `ui`：Vite 开发服务器，固定监听 `http://localhost:2222`（`strictPort: true`，端口被占用会直接报错）
2. `app`：以 `NODE_ENV=development` 运行桌面端，使用 `tsx watch src/main.js`

桌面窗口通过 `app://localhost/index.html` 加载页面。**开发环境下 `app://` 协议的请求会被转发到 `http://localhost:2222`**，因此修改前端代码会立即热更新，无需先构建前端产物。

开发模式下：

- 按 `F12` 打开 / 关闭开发者工具（由前端调用 `native.debug()` 实现）
- 浏览器右键菜单可用
- 若 Vite 未启动，访问 `app://` 会返回 `502 Dev server unavailable: http://localhost:2222`

## 常用命令

| 命令                | 位置   | 说明                                          |
| ------------------- | ------ | --------------------------------------------- |
| `pnpm dev`          | 根目录 | 同时启动 Vite（2222）和桌面端（开发模式）     |
| `pnpm build`        | 根目录 | 完整构建，最终产物复制到根目录 `dist/`        |
| `pnpm format`       | 根目录 | Prettier 格式化整个仓库                       |
| `pnpm -F ui dev`    | 根目录 | 仅启动 Vite 开发服务器                        |
| `pnpm -F ui build`  | 根目录 | 仅构建前端，产物在 `packages/ui/dist`         |
| `pnpm -F app dev`   | 根目录 | 仅启动桌面端（需 Vite 已在 2222 运行）        |
| `pnpm -F app build` | 根目录 | 仅打包桌面端（需已有 `packages/app/dist-ui`） |

## 运行与构建原理

### 开发模式

```text
Webview (app://localhost/index.html)
        │  custom protocol "app"
        ▼
packages/app/src/protocol.js
        │  NODE_ENV === 'development'
        ▼
http://localhost:2222  (Vite dev server，含 HMR)
```

- `packages/app/scripts/dev.js` 设置 `process.env.NODE_ENV = 'development'`，再用 `tsx watch` 启动 `src/main.js`，桌面端改动会自动重启。
- `protocol.js` 用 `fetch` 转发请求到 Vite，并移除 `content-encoding` / `content-length` / `transfer-encoding` 响应头，避免与已解压的响应体冲突。
- Vite 的 HMR WebSocket 通过 `vite.config.js` 中的 `server.ws` 显式指向 `ws://localhost:2222`，否则页面源为 `app.localhost` 时会连接失败。
- 页面必须用 `win.createWebview({ url: 'app://localhost/index.html' })` 创建，而不是创建后再单独 `loadUrl()`，否则 `webview.expose()` 注入的绑定脚本不会生效（表现为 `native is not defined`）。

### 生产构建

`pnpm build` 依次执行：

1. `pnpm -F ui build`：Vite 构建前端（`base: './'`，适配自定义协议）
2. 复制 `packages/ui/dist` → `packages/app/dist-ui`
3. `pnpm -F app build`：调用 `deno compile` 打包 `src/main.js`
   - 使用 QuickJS 引擎（`--engine=quickjs`）
   - 将 `dist-ui`、自定义图标 `icons/icon.ico` 一并内嵌
   - 输出 `packages/app/dist/hello.exe`（Windows）、`packages/app/dist/hello`（Linux）或 `packages/app/dist/hello.app`（macOS，标准应用包，含 `Info.plist` 与 `icons/icon.icns`；同时额外生成 `packages/app/dist/fix.sh`）
4. 将 `packages/app/dist` 复制到根目录 `dist/`

### 跨平台编译与 macOS 注意事项

- 默认编译到当前平台；可用环境变量 `DENO_TARGET` 交叉编译，例如在 Windows 上打 macOS 包：
  `DENO_TARGET=x86_64-apple-darwin pnpm build`（Apple Silicon 原生包用 `aarch64-apple-darwin`，x86_64 包在 M 系列芯片上依赖 Rosetta 2）
- macOS 产物是 `.app` 应用包，直接双击 `hello.app` 即可启动，不会像双击裸可执行文件那样弹出终端窗口；`hello.app` 可直接拖进「应用程序」或打 DMG。
- 在 macOS 上构建时脚本会自动执行 `codesign --force --deep --sign - hello.app` 做 ad-hoc 签名；在 Windows / Linux 上交叉编译出的 `.app` 未签名（经 zip/网络传到 Mac 后还可能丢失可执行权限）。
- macOS 目标的构建产物会**连同修复脚本一起生成**在 `dist/` 下，`fix.sh` 与 `hello.app` 同级，脚本会自动定位到自己所在目录的 `.app`，无需传路径；其他平台只产出可执行文件，不生成 `.sh`：

  ```text
  dist/
  ├─ hello.app/
  └─ fix.sh
  ```

  把整个 `dist/` 拷到 Mac 后执行一次（之后直接双击 `hello.app` 即可）：

  ```bash
  bash fix.sh
  ```

  脚本依次完成：补可执行权限 → 清隔离属性 → ad-hoc 重新签名 → Apple Silicon 上按需自动安装 Rosetta 2 → `open` 启动应用。若仍打不开，脚本最后会打印可执行文件路径，直接在终端运行它即可看到具体报错；也可以改用 `DENO_TARGET=aarch64-apple-darwin` 重新打 Apple Silicon 原生包。

生产模式下 `protocol.js` 直接从 `packages/app/src/../dist-ui`（即内嵌的 `dist-ui`）读取文件并返回对应的 MIME 类型；前端 `native.dev()` 返回 `false`，此时右键菜单会被禁用。

## 原生能力桥接

桌面端通过 `webview.expose('native', { ... })` 向前端暴露全局对象 `window.native`，其中所有函数在前端调用时都返回 Promise，参数与返回值必须可 JSON 序列化。

当前暴露的接口（`packages/app/src/main.js`）：

| 接口             | 返回值             | 说明                                               |
| ---------------- | ------------------ | -------------------------------------------------- |
| `native.hello()` | `Promise<string>`  | 返回 `'hello world'`，示例用                       |
| `native.dev()`   | `Promise<boolean>` | 当前是否为开发环境（`NODE_ENV === 'development'`） |
| `native.debug()` | `Promise<object>`  | 切换开发者工具打开 / 关闭状态                      |

前端调用示例（`packages/ui/src/App.vue`）：

```js
const show = async () => {
  state.hello = await native.hello()
  state.show = true
}
```

新增绑定：在 `main.js` 的 `webview.expose('native', { ... })` 对象中添加方法，前端通过 `native.方法名()` 调用即可；如需新增命名空间，可再调用一次 `webview.expose('xxx', { ... })`，前端通过 `window.xxx` 访问。

## 代码风格

Prettier 配置（`.prettierrc`）：

- 无分号、单引号、`printWidth: 100`、`arrowParens: 'avoid'`
- `bracketSameLine: true`、`quoteProps: 'consistent'`
- Vue 的 `<script>` / `<style>` 内容缩进（`vueIndentScriptAndStyle: true`）

已忽略目录：`node_modules`、`dist`、`dist-ui`。
