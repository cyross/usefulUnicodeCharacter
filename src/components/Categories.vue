<template>
  <div class="py-2 mb-4">
    <div v-for="category in categories" class="mb-2">
      <button type="button" class="w-full py-1 px-2 text-sm font-bold rounded-lg border border-black bg-[#faf9f6] text-[#222222]" @click="() => onClickCategory(category)">
        {{ category }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<
{
  categories: string[]
}
>()

const emits = defineEmits(['on-click-category'])

const onClickCategory = (category: string) => {
  emits('on-click-category', { category })
}
</script>