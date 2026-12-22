<template>
  <div>
    <div v-if="Object.keys(codes).length === 0" class="py-2 px-2 bg-white">
      左側のカテゴリリストからカテゴリをクリックしてください
    </div>
    <div v-else>
      <h2 class="sticky top-0 z-20 h-16 leading-16 px-2 truncate text-center text-xl sm:text-3xl lg:text-5xl font-bold bg-slate-700 text-white">
        {{ category }}
      </h2>
      <!-- カテゴリを切り替えたらすべて閉じた状態に戻すため、key にカテゴリを含める -->
      <CodeSection
        v-for="(content, subCategory) in codes"
        :key="`${category}/${subCategory}`"
        :category="category"
        :title="String(subCategory)"
        :content="content"
      />
    </div>
    <ReadingTooltip v-if="hoveredReading" :key="hoveredReading.reading" :anchor="hoveredReading.anchor" :reading="hoveredReading.reading" />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, watch } from 'vue';

import CodeSection from '@/components/CodeSection.vue';
import ReadingTooltip from '@/components/ReadingTooltip.vue';

import { hideReading, hoveredReading } from '@/composables/readingTooltip';

import { JsonDataBySubCategory } from '@/types/jsonData';

const props = defineProps<{
  category: string
  codes: JsonDataBySubCategory
}>()

// 読みは画面に固定して表示するため、スクロールしたら消す
onMounted(() => window.addEventListener('scroll', hideReading, { passive: true }))
onBeforeUnmount(() => window.removeEventListener('scroll', hideReading))

watch(() => props.category, hideReading)
</script>
