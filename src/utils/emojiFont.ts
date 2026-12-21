const timeout = 10_000

// 絵文字フォントの読み込みを待つ。失敗や時間切れのときは端末の絵文字で表示するため、エラーにしない
export const loadEmojiFont = (): Promise<unknown> =>
  Promise.race([
    document.fonts.load('36px "Noto Color Emoji Web"', '😀').catch(() => undefined),
    new Promise((resolve) => setTimeout(resolve, timeout)),
  ])
