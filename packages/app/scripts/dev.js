import { spawn } from 'cross-spawn'

process.env.NODE_ENV = 'development'

spawn('tsx', ['watch', 'src/main.js'], { stdio: 'inherit' })
