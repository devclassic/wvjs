import { spawnSync } from 'cross-spawn'
import fse from 'fs-extra'

spawnSync('pnpm', ['-F', 'ui', 'build'], { stdio: 'inherit' })

fse.copySync('packages/ui/dist', 'packages/app/dist-ui')

spawnSync('pnpm', ['-F', 'app', 'build'], { stdio: 'inherit' })

fse.removeSync('dist')
fse.copySync('packages/app/dist', 'dist')
