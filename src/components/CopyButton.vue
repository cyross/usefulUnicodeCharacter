<template>
  <button class="bg-cyan-200 py-1 px-2 border border-spacing-1 border-black rounded-lg" @click="copyToClipboard">
    <span class="material-symbols-outlined">content_copy</span>
  </button>
</template>

<script setup lang="ts">
// Props 定義
const props = defineProps<{
  char: string;
}>();

// クリップボードにコピーする関数
const copyToClipboard = async () => {
  try {
    await navigator.clipboard.writeText(props.char);
  } catch (err) {
    console.error("Failed to copy: ", err);
  }
};
</script>
