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
          <div v-if="isLoading(subCategory)" role="status" class="flex w-full items-center justify-center gap-3 py-8 text-xl text-white">
            <span class="size-8 rounded-full border-4 border-white border-t-transparent animate-spin" aria-hidden="true"></span>
            読み込み中…
          </div>
          <!-- 文字リストは開いたときに初めて描画する -->
          <div v-for="code in isReady(subCategory) ? codes[subCategory] : []" class="flex">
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

import { getReading, isEmoji } from '@/data/readings';

import { loadEmojiFont } from '@/utils/emojiFont';

import { JsonDataBySubCategory } from '@/types/jsonData';

const props = defineProps<{
  category: string
  codes: JsonDataBySubCategory
}>()

const subCategories = computed(() => Array.from(Object.keys(props.codes)))

// 開いている中カテゴリ（初期状態はすべて閉じる）
const openSubCategories = ref<Map<string, 'loading' | 'ready'>>(new Map())

const isOpen = (subCategory: string) => openSubCategories.value.has(subCategory)
const isLoading = (subCategory: string) => openSubCategories.value.get(subCategory) === 'loading'
const isReady = (subCategory: string) => openSubCategories.value.get(subCategory) === 'ready'

// この数を超える文字リストは描画に時間がかかるため、読み込み中の表示を出す
const heavyListSize = 150

// 直前の変更が画面に表示されるまで待つ（非表示のタブでは rAF が止まるため、時間切れでも進める）
const nextPaint = () => new Promise<void>((resolve) => {
  requestAnimationFrame(() => setTimeout(resolve))
  setTimeout(resolve, 100)
})

const open = async (subCategory: string) => {
  const { category, codes } = props
  const usesEmoji = codes[subCategory].some(isEmoji)

  if (!usesEmoji && codes[subCategory].length <= heavyListSize) {
    openSubCategories.value.set(subCategory, 'ready')
    return
  }

  openSubCategories.value.set(subCategory, 'loading')
  await nextTick()
  await Promise.all([nextPaint(), usesEmoji && loadEmojiFont()])

  // 待っている間に閉じたり、カテゴリを切り替えたりした場合は描画しない
  if (props.category === category && isLoading(subCategory)) {
    openSubCategories.value.set(subCategory, 'ready')
  }
}

const toggle = async (subCategory: string, event: MouseEvent) => {
  if (!isOpen(subCategory)) {
    await open(subCategory)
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
