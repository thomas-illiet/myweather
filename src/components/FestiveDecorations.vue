<script setup lang="ts">
import { computed } from 'vue'

import type { ThemeKey } from '@/types'

const props = defineProps<{
  theme: ThemeKey
  enabled: boolean
}>()

interface DecorationItem {
  symbol: string
  left: string
  top: string
  delay: string
  duration: string
  size: string
}

const snowflakes = Array.from({ length: 14 }, (_, index): DecorationItem => ({
  symbol: index % 3 === 0 ? '✦' : '·',
  left: `${5 + ((index * 29) % 90)}%`,
  top: `${-8 - ((index * 17) % 28)}%`,
  delay: `${-index * 1.8}s`,
  duration: `${12 + (index % 5) * 2}s`,
  size: `${0.65 + (index % 4) * 0.18}rem`,
}))

const decorations = computed<DecorationItem[]>(() => {
  const sets: Partial<Record<ThemeKey, string[]>> = {
    stpatrick: ['☘', '🍺', '☘', '♧', '🍀', '🍺'],
    spring: ['🌸', '🥚', '🌷', '🐣', '🌼', '🥚'],
    summer: ['☀', '🌴', '✺', '☀', '🌊'],
    autumn: ['🍂', '🎃', '🍁', '🍂', '🎃', '✦'],
    newyear: ['✦', '✧', '✦', '🎉', '✧', '✦'],
  }
  return (sets[props.theme] ?? []).map((symbol, index) => ({
    symbol,
    left: `${8 + ((index * 23) % 84)}%`,
    top: `${10 + ((index * 31) % 70)}%`,
    delay: `${-index * 1.2}s`,
    duration: `${7 + (index % 4) * 1.5}s`,
    size: `${1.2 + (index % 3) * 0.25}rem`,
  }))
})
</script>

<template>
  <div v-if="enabled && theme !== 'default'" class="festive-decorations" aria-hidden="true">
    <template v-if="theme === 'winter'">
      <span
        v-for="flake in snowflakes"
        :key="`${flake.left}-${flake.delay}`"
        class="decoration-symbol snowflake"
        :style="{ '--left': flake.left, '--top': flake.top, '--delay': flake.delay, '--duration': flake.duration, '--size': flake.size }"
      >{{ flake.symbol }}</span>
    </template>
    <template v-else>
      <span
        v-for="item in decorations"
        :key="`${item.symbol}-${item.left}-${item.delay}`"
        class="decoration-symbol"
        :style="{ '--left': item.left, '--top': item.top, '--delay': item.delay, '--duration': item.duration, '--size': item.size }"
      >{{ item.symbol }}</span>
    </template>
  </div>
</template>

<style scoped>
.festive-decorations { position: absolute; z-index: 0; inset: 0; overflow: hidden; contain: paint; pointer-events: none; }
.decoration-symbol { position: absolute; top: var(--top); left: var(--left); display: block; color: var(--color-accent); font-size: var(--size); line-height: 1; opacity: .28; text-shadow: 0 .25rem .8rem rgba(0,0,0,.2); animation: decoration-float var(--duration) ease-in-out var(--delay) infinite alternate; }
.snowflake { top: var(--top); opacity: .52; animation-name: snow-fall; animation-timing-function: linear; animation-iteration-count: infinite; }
@keyframes decoration-float { from { transform: translate3d(-.3rem, -.25rem, 0) rotate(-8deg); } to { transform: translate3d(.35rem, .45rem, 0) rotate(8deg); } }
@keyframes snow-fall { from { transform: translate3d(-1rem, -2rem, 0) rotate(0deg); } to { transform: translate3d(1.2rem, 115vh, 0) rotate(180deg); } }
@media (prefers-reduced-motion: reduce) { .decoration-symbol { animation: none; } }
</style>
