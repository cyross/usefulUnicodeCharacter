<template>
  <div>
    <div v-if="subCategories.length === 0" class="py-2 px-2 bg-white">
      左側のカテゴリリストからカテゴリをクリックしてください
    </div>
    <div v-else>
      <!-- 見出しの高さ(h-16)は、中カテゴリの固定位置(top-16)とスクロール位置(scroll-mt-16)に揃える -->
      <h2 class="sticky top-0 z-20 h-16 leading-16 px-2 truncate text-center text-xl sm:text-3xl lg:text-5xl font-bold bg-slate-700 text-white">
        {{ category }}
      </h2>
      <section
        v-for="(subCategory, index) in subCategories"
        :key="`${category}/${subCategory}`"
        class="scroll-mt-16"
      >
        <h3 class="sticky top-16 z-10">
          <button
            type="button"
            class="flex w-full items-center justify-center gap-1 pt-1 pb-2 px-2 bg-slate-300 text-2xl font-bold"
            :aria-expanded="isOpen(subCategory)"
            :aria-controls="`codes-panel-${index}`"
            @click="toggle(subCategory, $event)"
          >
            <span class="material-symbols-outlined w-6 overflow-hidden" aria-hidden="true">
              {{ isOpen(subCategory) ? 'expand_less' : 'expand_more' }}
            </span>
            <span>{{ subCategory }}</span>
          </button>
        </h3>
        <div :id="`codes-panel-${index}`" v-show="isOpen(subCategory)" class="flex flex-wrap py-2">
          <!-- 文字リストは開いたときに初めて描画する -->
          <div v-for="code in isOpen(subCategory) ? codes[subCategory] : []" class="flex">
            <CodeLine
              :char="code"
              @mouseenter="showReading($event, subCategory, code)"
              @mouseleave="hideReading"
              @focusin="showReading($event, subCategory, code)"
              @focusout="hideReading"
            />
          </div>
        </div>
        <div v-show="!isOpen(subCategory)" class="h-2"></div>
      </section>
    </div>
    <ReadingTooltip v-if="hovered" :key="hovered.reading" :anchor="hovered.anchor" :reading="hovered.reading" />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';

import CodeLine from '@/components/CodeLine.vue';
import ReadingTooltip from '@/components/ReadingTooltip.vue';

import { getReading } from '@/data/readings';

import { JsonDataBySubCategory } from '@/types/jsonData';

const props = defineProps<{
  category: string
  codes: JsonDataBySubCategory
}>()

const subCategories = computed(() => Array.from(Object.keys(props.codes)))

// 開いている中カテゴリ（初期状態はすべて閉じる）
const openSubCategories = ref<Set<string>>(new Set())

const isOpen = (subCategory: string) => openSubCategories.value.has(subCategory)

const toggle = async (subCategory: string, event: MouseEvent) => {
  if (!isOpen(subCategory)) {
    openSubCategories.value.add(subCategory)
    return
  }

  // 見出しが固定表示中に閉じると表示位置が先の中カテゴリへ飛ぶため、閉じた見出しの位置まで戻す
  const section = (event.currentTarget as HTMLElement).closest('section')!
  const scrolledPast = section.getBoundingClientRect().top < parseFloat(getComputedStyle(section).scrollMarginTop)

  openSubCategories.value.delete(subCategory)

  if (scrolledPast) {
    await nextTick()
    section.scrollIntoView({ block: 'start' })
  }
}

// 読みを表示中の文字
const hovered = shallowRef<{ anchor: HTMLElement, reading: string } | null>(null)

const showReading = (event: Event, subCategory: string, code: string) => {
  const reading = getReading(props.category, subCategory, code)

  hovered.value = reading ? { anchor: event.currentTarget as HTMLElement, reading } : null
}

const hideReading = () => {
  hovered.value = null
}

// 読みは画面に固定して表示するため、スクロールしたら消す
onMounted(() => window.addEventListener('scroll', hideReading, { passive: true }))
onBeforeUnmount(() => window.removeEventListener('scroll', hideReading))

watch(
  () => props.category,
  () => {
    hideReading()
    openSubCategories.value.clear()
  }
)
</script>
