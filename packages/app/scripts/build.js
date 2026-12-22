import { spawnSync } from 'cross-spawn'
import fse from 'fs-extra'
import os from 'os'

const NAME = 'hello'
const HOST = os.platform()
const ARCH = os.arch() === 'arm64' ? 'aarch64' : 'x86_64'

const target =
  process.env.DENO_TARGET ||
  process.argv[2] ||
  {
    win32: `${ARCH}-pc-windows-msvc`,
    darwin: `${ARCH}-apple-darwin`,
    linux: `${ARCH}-unknown-linux-gnu`,
  }[HOST]

const isMac = target.includes('apple-darwin')
const isWin = target.includes('windows')
const appDir = `dist/${NAME}.app`

fse.removeSync('dist')
fse.ensureDirSync(isMac ? `${appDir}/Contents/MacOS` : 'dist')

const out = isMac ? `${appDir}/Contents/MacOS/${NAME}` : `dist/${NAME}${isWin ? '.exe' : ''}`

const result = spawnSync(
  'deno',
  [
    'compile',
    '--sloppy-imports',
    '-A',
    '--engine=quickjs',
    '--node-modules-dir=none',
    '--exclude-unused-npm',
    '--include=dist-ui',
    `--target=${target}`,
    `-o=${out}`,
    ...(isWin ? ['--no-terminal', '--icon=icons/icon.ico'] : []),
    'src/main.js',
  ],
  { stdio: 'inherit' },
)

if (result.status !== 0) process.exit(result.status ?? 1)

if (!isMac) process.exit(0)

fse.outputFileSync(
  `${appDir}/Contents/Info.plist`,
  `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleExecutable</key><string>${NAME}</string>
  <key>CFBundleIdentifier</key><string>com.example.${NAME}</string>
  <key>CFBundleName</key><string>${NAME}</string>
  <key>CFBundleDisplayName</key><string>${NAME}</string>
  <key>CFBundleIconFile</key><string>icon.icns</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>1.0.0</string>
  <key>CFBundleVersion</key><string>1.0.0</string>
  <key>LSMinimumSystemVersion</key><string>10.15</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>NSPrincipalClass</key><string>NSApplication</string>
</dict>
</plist>
`,
)

fse.outputFileSync(`${appDir}/Contents/Resources/icon.icns`, fse.readFileSync('icons/icon.icns'))

const fixSh = `#!/usr/bin/env bash
# 与同目录的 ${NAME}.app 配套：补权限、清隔离、ad-hoc 签名并启动（在 macOS 执行 bash fix.sh）
set -euo pipefail
cd "$(dirname "$0")"

set -- *.app
APP="$1"
BIN="$APP/Contents/MacOS/$(/usr/libexec/PlistBuddy -c 'Print :CFBundleExecutable' "$APP/Contents/Info.plist" 2>/dev/null || echo ${NAME})"

if [ "$(uname -m)" = arm64 ] && [[ "$(lipo -archs "$BIN")" != *arm64* ]] && ! arch -x86_64 /usr/bin/true 2>/dev/null; then
  softwareupdate --install-rosetta --agree-to-license
fi

chmod +x "$BIN"
xattr -cr "$APP" 2>/dev/null || true
codesign --force --deep --sign - "$APP"

echo done
`.replace(/\r/g, '')

fse.outputFileSync('dist/fix.sh', fixSh)

if (HOST === 'darwin') {
  fse.chmodSync('dist/fix.sh', 0o755)
  const sign = spawnSync('codesign', ['--force', '--deep', '--sign', '-', appDir], {
    stdio: 'inherit',
  })
  if (sign.status !== 0) process.exit(sign.status ?? 1)
}
