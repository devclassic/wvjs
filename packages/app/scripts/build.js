import { spawnSync } from 'cross-spawn'
import fse from 'fs-extra'

fse.removeSync('dist')

const args = [
  'compile',
  '--sloppy-imports',
  '-A',
  '--engine=quickjs',
  '--node-modules-dir=none',
  '--exclude-unused-npm',
  '--no-terminal',
  '--include=dist-ui',
  '--icon=icons/icon.ico',
  '-o=dist/hello',
  'src/main.js',
]

spawnSync('deno', args, { stdio: 'inherit' })
