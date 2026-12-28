import { onMounted, shallowRef, watch } from 'vue'

const DECORATIONS_STORAGE_KEY = 'myweather.decorationsEnabled'

export function useDecorations() {
  const enabled = shallowRef(true)

  onMounted(() => {
    try {
      const saved = localStorage.getItem(DECORATIONS_STORAGE_KEY)
      if (saved === 'true' || saved === 'false') enabled.value = saved === 'true'
    } catch {
      // Le stockage local est facultatif, notamment en navigation privée.
    }
  })

  watch(enabled, (value) => {
    try { localStorage.setItem(DECORATIONS_STORAGE_KEY, String(value)) } catch { /* facultatif */ }
  })

  return { enabled }
}
