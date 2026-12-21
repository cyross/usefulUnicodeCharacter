<template>
  <div class="py-2 mb-4 justify-items-center">
    <div v-for="category in categories" class="mb-2">
      <button type="button" class="py-1 px-4 text-sm rounded-lg border border-black bg-blue-500" @click="() => onClickCategory(category)">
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