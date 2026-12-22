<template>
  <div class="px-1 py-1">
    <div class="flex bg-white px-2 py-2">
      <div v-if="spaceLabels[char]" class="self-center text-center text-sm">{{ spaceLabels[char] }}</div>
      <div v-else class="text-4xl text-center" :class="{ 'font-emoji': isEmoji(char) }">{{  char }}</div>
      <div class="text-center pl-2">
        <CopyButton :char="char" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import CopyButton from '@/components/CopyButton.vue';

import { spaceLabels } from '@/data/asciiArt';
import { isEmoji } from '@/data/readings';

defineProps<{
  char: string,
}>()
</script>