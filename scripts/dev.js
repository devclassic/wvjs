import { spawn } from 'cross-spawn'

spawn('pnpm', ['-F', 'ui', 'dev'], { stdio: 'inherit' })

spawn('pnpm', ['-F', 'app', 'dev'], { stdio: 'inherit' })
