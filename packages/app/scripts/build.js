import { spawnSync } from 'cross-spawn'
import fse from 'fs-extra'
import os from 'os'

fse.removeSync('dist')

const args = [
  'compile',
  '--sloppy-imports',
  '-A',
  '--engine=quickjs',
  '--node-modules-dir=none',
  '--exclude-unused-npm',
  '--include=dist-ui',
  '-o=dist/hello',
]

if (os.platform() === 'win32') {
  args.push('--no-terminal')
  args.push('--icon=icons/icon.ico')
}

args.push('src/main.js')

spawnSync('deno', args, { stdio: 'inherit' })
