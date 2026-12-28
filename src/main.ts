import { createApp } from 'vue'

import App from './App.vue'
import './assets/main.css'

createApp(App).mount('#app')

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js?build=${encodeURIComponent(__APP_BUILD_ID__)}`, {
      scope: import.meta.env.BASE_URL,
      updateViaCache: 'none',
    }).then((registration) => {
      void registration.update()
    })
  })

  navigator.serviceWorker.addEventListener('message', (event) => {
    if (event.data?.type === 'MYWEATHER_UPDATED' && navigator.serviceWorker.controller) {
      window.dispatchEvent(new Event('myweather:sw-updated'))
    }
  })
}
