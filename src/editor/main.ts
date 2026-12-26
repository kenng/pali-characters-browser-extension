import { createApp } from 'vue'
import App from './Editor.vue'
import { registerZenPwa } from './pwa'
import '~/styles'

const app = createApp(App)
app.mount('#app')
registerZenPwa()
