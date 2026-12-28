import { computed, onMounted, readonly, shallowRef, watch } from 'vue'

import type { ThemeKey, ThemeMode } from '@/types'
import { getThemeOption, resolveAutomaticTheme } from '@/utils/themes'

const THEME_MODE_STORAGE_KEY = 'myweather.themeMode'
const MANUAL_THEME_STORAGE_KEY = 'myweather.manualTheme'

export function useTheme() {
  const mode = shallowRef<ThemeMode>('manual')
  const manualTheme = shallowRef<ThemeKey>('default')
  const activeTheme = computed(() => mode.value === 'automatic' ? resolveAutomaticTheme(new Date()) : manualTheme.value)
  const activeThemeLabel = computed(() => getThemeOption(activeTheme.value).label)
  const themeClass = computed(() => `theme-${activeTheme.value}`)

  function isThemeMode(value: string | null): value is ThemeMode {
    return value === 'manual' || value === 'automatic'
  }

  function isThemeKey(value: string | null): value is ThemeKey {
    return value === 'default' || value === 'winter' || value === 'stpatrick'
      || value === 'spring' || value === 'summer' || value === 'autumn' || value === 'newyear'
  }

  onMounted(() => {
    try {
      const savedMode = localStorage.getItem(THEME_MODE_STORAGE_KEY)
      const savedTheme = localStorage.getItem(MANUAL_THEME_STORAGE_KEY)
      if (isThemeMode(savedMode)) mode.value = savedMode
      if (isThemeKey(savedTheme)) manualTheme.value = savedTheme
    } catch {
      // Le stockage local est facultatif, notamment en navigation privée.
    }
  })

  watch(mode, (value) => {
    try { localStorage.setItem(THEME_MODE_STORAGE_KEY, value) } catch { /* facultatif */ }
  })

  watch(manualTheme, (value) => {
    try { localStorage.setItem(MANUAL_THEME_STORAGE_KEY, value) } catch { /* facultatif */ }
  })

  return {
    mode,
    manualTheme,
    activeTheme: readonly(activeTheme),
    activeThemeLabel: readonly(activeThemeLabel),
    themeClass: readonly(themeClass),
  }
}
