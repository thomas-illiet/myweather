import { computed, onMounted, onUnmounted, readonly, shallowRef, watch, type Ref } from 'vue'

import type { NightMode } from '@/types'
import { isNightTime } from '@/utils/nightMode'

interface UseNightModeOptions {
  sunrise: Readonly<Ref<string | undefined>>
  sunset: Readonly<Ref<string | undefined>>
}

const MODE_STORAGE_KEY = 'myweather.nightMode'

export function useNightMode(options: UseNightModeOptions) {
  const mode = shallowRef<NightMode>('automatic')
  const now = shallowRef(Date.now())
  let clock: ReturnType<typeof setInterval> | undefined

  const isNight = computed(() => mode.value === 'dark'
    || (mode.value === 'automatic' && isNightTime(new Date(now.value), options.sunrise.value, options.sunset.value)))

  function isNightMode(value: string | null): value is NightMode {
    return value === 'light' || value === 'dark' || value === 'automatic'
  }

  onMounted(() => {
    try {
      const savedMode = localStorage.getItem(MODE_STORAGE_KEY)
      if (isNightMode(savedMode)) mode.value = savedMode
    } catch {
      // Le stockage local est facultatif.
    }
    clock = setInterval(() => { now.value = Date.now() }, 60_000)
  })

  onUnmounted(() => {
    if (clock) clearInterval(clock)
  })

  watch(mode, (value) => {
    try { localStorage.setItem(MODE_STORAGE_KEY, value) } catch { /* facultatif */ }
  })

  return {
    mode,
    isNight: readonly(isNight),
  }
}
