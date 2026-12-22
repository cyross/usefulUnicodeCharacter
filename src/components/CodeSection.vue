<template>
  <section :class="small ? 'scroll-mt-27' : 'scroll-mt-16'">
    <!-- 固定位置は、大見出し(h-16)と中カテゴリの見出し(h-11)の高さに合わせる -->
    <component :is="small ? 'h4' : 'h3'" class="sticky" :class="small ? 'top-27 z-5' : 'top-16 z-10'">
      <button
        type="button"
        class="flex w-full items-center justify-center gap-1 px-2 font-bold"
        :class="small ? 'min-h-9 py-1 bg-slate-200 text-lg' : 'min-h-11 pt-1 pb-2 bg-slate-300 text-xl sm:text-2xl'"
        :aria-expanded="isOpen"
        :aria-controls="panelId"
        @click="toggle"
      >
        <span class="material-symbols-outlined w-6 shrink-0 overflow-hidden" aria-hidden="true">
          {{ isOpen ? 'expand_less' : 'expand_more' }}
        </span>
        <!-- 小カテゴリの見出しを重ねずに固定できるよう、小カテゴリを持つ見出しは必ず1行にする -->
        <span :class="{ truncate: !Array.isArray(content) }">{{ title }}</span>
      </button>
    </component>
    <div :id="panelId" v-show="isOpen">
      <div v-if="state === 'loading'" role="status" class="flex items-center justify-center gap-3 py-8 text-xl text-white">
        <span class="size-8 rounded-full border-4 border-white border-t-transparent animate-spin" aria-hidden="true"></span>
        読み込み中…
      </div>
      <!-- 中身は開いたときに初めて描画する -->
      <template v-else-if="state === 'ready'">
        <div v-if="Array.isArray(content)" class="flex flex-wrap py-2">
          <div v-for="code in content" class="flex">
            <CodeLine
              :char="code"
              @mouseenter="showReading($event, getReading(category, title, code))"
              @mouseleave="hideReading"
              @focusin="showReading($event, getReading(category, title, code))"
              @focusout="hideReading"
            />
          </div>
        </div>
        <div v-else class="pt-2 pl-4">
          <CodeSection
            v-for="(codes, smallCategory) in content"
            :key="smallCategory"
            :category="category"
            :title="String(smallCategory)"
            :content="codes"
            small
          />
        </div>
      </template>
    </div>
    <div v-show="!isOpen" class="h-2"></div>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, useId } from 'vue';

import CodeLine from '@/components/CodeLine.vue';

import { hideReading, showReading } from '@/composables/readingTooltip';

import { getReading, isEmoji } from '@/data/readings';

import { JsonDataBySmallCategory } from '@/types/jsonData';

import { loadEmojiFont } from '@/utils/emojiFont';

const props = defineProps<{
  category: string
  title: string
  content: string[] | JsonDataBySmallCategory
  // 小カテゴリ（中カテゴリの中に入る見出し）かどうか
  small?: boolean
}>()

const panelId = useId()

const state = ref<'closed' | 'loading' | 'ready'>('closed')
const isOpen = computed(() => state.value !== 'closed')

// この数を超える文字リストは描画に時間がかかるため、読み込み中の表示を出す
const heavyListSize = 150

// 直前の変更が画面に表示されるまで待つ（非表示のタブでは rAF が止まるため、時間切れでも進める）
const nextPaint = () => new Promise<void>((resolve) => {
  requestAnimationFrame(() => setTimeout(resolve))
  setTimeout(resolve, 100)
})

const open = async () => {
  const { content } = props
  const usesEmoji = Array.isArray(content) && content.some(isEmoji)

  if (!Array.isArray(content) || (!usesEmoji && content.length <= heavyListSize)) {
    state.value = 'ready'
    return
  }

  state.value = 'loading'
  await nextTick()
  await Promise.all([nextPaint(), usesEmoji && loadEmojiFont()])

  // 待っている間に閉じた場合は描画しない
  if (state.value === 'loading') state.value = 'ready'
}

const close = async (section: HTMLElement) => {
  // 見出しが固定表示中に閉じると表示位置が先の見出しへ飛ぶため、閉じた見出しの位置まで戻す
  const scrolledPast = section.getBoundingClientRect().top < parseFloat(getComputedStyle(section).scrollMarginTop)

  state.value = 'closed'

  if (scrolledPast) {
    await nextTick()
    section.scrollIntoView({ block: 'start' })
  }
}

const toggle = (event: MouseEvent) =>
  isOpen.value ? close((event.currentTarget as HTMLElement).closest('section')!) : open()
</script>
