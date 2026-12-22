import { asciiArtReadings } from '@/data/asciiArt'
import { currencyData } from '@/data/currency'
import { emojiData, flagData } from '@/data/emoji'

import { arabicReadings } from './arabic'
import { letterReadings, markReadings } from './letters'
import { contextReadings } from './symbols'

// 絵文字は異体字セレクタ(U+FE0F)の有無を区別しない
const stripVariation = (text: string) => text.replace(/\uFE0F/g, '')

const emojiReadings = new Map(
  [emojiData, flagData].flatMap((data) => Object.values(data).flat()).map(([emoji, name]) => [stripVariation(emoji), name])
)

// カテゴリや中・小カテゴリによって変わる読み。通貨単位は地域ごと、AA文字は用途ごとに持つ
const contexts: Record<string, Record<string, string>> = {
  ...contextReadings,
  ...Object.fromEntries(
    Object.entries(currencyData).map(([region, currencies]) => [`通貨単位/${region}`, Object.fromEntries(currencies)])
  ),
  ...Object.fromEntries(Object.entries(asciiArtReadings).map(([name, readings]) => [`AA文字/${name}`, readings])),
}

const codeReading = (char: string): string | undefined => {
  if (char.length !== 1) return undefined

  const code = char.charCodeAt(0)

  for (const [start, readings] of arabicReadings) {
    if (code >= start && code < start + readings.length) return readings[code - start]
  }

  // タイ文字ブロックのうち letters.ts にないものは、文字が割り当てられていない
  return code >= 0x0E00 && code <= 0x0E7F ? '未割り当て' : undefined
}

// 1文字分の読み。アクセント付きの文字は「元の文字・記号」の形にする
const singleReading = (char: string): string | undefined => {
  const lower = char.toLowerCase()
  const known = letterReadings[char] ?? letterReadings[lower] ?? emojiReadings.get(stripVariation(char)) ?? codeReading(char)

  if (known) return known

  const [base, ...marks] = Array.from(lower.normalize('NFD'))
  const parts = [letterReadings[base], ...marks.map((mark) => markReadings[mark])]

  return marks.length > 0 && parts.every(Boolean) ? parts.join('・') : undefined
}

const segmenter = new Intl.Segmenter('ja', { granularity: 'grapheme' })

const splitCharacters = (text: string): string[] =>
  Array.from(segmenter.segment(text), ({ segment }) => segment).filter((segment) => segment.trim())

// 絵文字だけでできているかどうか
export const isEmoji = (text: string): boolean => {
  const chars = splitCharacters(text)

  return chars.length > 0 && chars.every((char) => emojiReadings.has(stripVariation(char)))
}

// 文字の日本語の読みを返す。複数の文字を並べたものは、それぞれの読みを「+」で区切る
export const getReading = (category: string, subCategory: string, text: string): string | undefined => {
  // ゼロ幅スペースのように trim すると空になる文字は、そのまま扱う
  const trimmed = text.trim() || text
  const known = contexts[`${category}/${subCategory}`]?.[trimmed]
    ?? contexts[category]?.[trimmed]
    ?? singleReading(trimmed)

  if (known) return known

  const segments = splitCharacters(trimmed)
  const readings = segments.map(singleReading)

  return segments.length > 1 && readings.every(Boolean) ? readings.join('+') : undefined
}
