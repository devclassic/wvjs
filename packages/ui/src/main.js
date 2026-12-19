import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import App from './App.vue'
import './assets/css/base.css'

const app = createApp(App)
app.use(ElementPlus)
app.mount('#app')

native.dev().then(dev => {
  if (dev) {
    document.addEventListener('keydown', async event => {
      if (event.key === 'F12') {
        event.preventDefault()
        await native.debug()
      }
    })
  } else {
    document.addEventListener('contextmenu', event => {
      event.preventDefault()
    })
  }
})
