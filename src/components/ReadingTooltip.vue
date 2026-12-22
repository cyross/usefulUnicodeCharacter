<template>
  <div
    ref="tooltip"
    role="tooltip"
    class="fixed z-30 w-max max-w-[min(20rem,calc(100vw-1rem))] px-3 py-1 rounded-md bg-black text-white text-sm whitespace-pre-line wrap-break-word pointer-events-none"
    :style="{ left: `${left}px`, top: `${top}px` }"
  >{{ reading }}</div>
</template>

<script setup lang="ts">
import { onMounted, ref, useTemplateRef, watch } from 'vue';

const props = defineProps<{
  anchor: HTMLElement
  reading: string
}>()

const tooltip = useTemplateRef<HTMLElement>('tooltip')
const left = ref(0)
const top = ref(0)

// 文字の下に中央揃えで置き、画面からはみ出す場合は内側に寄せる
const place = () => {
  const gap = 4
  const margin = 8
  const anchor = props.anchor.getBoundingClientRect()
  const { offsetWidth: width, offsetHeight: height } = tooltip.value!
  const viewportWidth = document.documentElement.clientWidth

  left.value = Math.max(margin, Math.min(anchor.left + (anchor.width - width) / 2, viewportWidth - width - margin))
  top.value = anchor.bottom + gap + height > window.innerHeight ? anchor.top - gap - height : anchor.bottom + gap
}

onMounted(place)
watch(() => props.anchor, place)
</script>
