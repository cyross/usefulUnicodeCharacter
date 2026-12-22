import { shallowRef } from 'vue'

// 読みを表示中の文字（同時に表示するのは1つだけなので、全体で共有する）
export const hoveredReading = shallowRef<{ anchor: HTMLElement, reading: string } | null>(null)

export const showReading = (event: Event, reading: string | undefined) => {
  hoveredReading.value = reading ? { anchor: event.currentTarget as HTMLElement, reading } : null
}

export const hideReading = () => {
  hoveredReading.value = null
}
