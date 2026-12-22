// 絵文字データ(src/data/emoji.ts)とアラビア文字の読み(src/data/readings/arabic.ts)を生成する。
//
// 使い方: node scripts/generate-data.mjs <emojibase-data/ja/data.json> <UnicodeData.txt>
//   emojibase-data : https://www.npmjs.com/package/emojibase-data (MIT)
//   UnicodeData.txt: https://www.unicode.org/Public/17.0.0/ucd/UnicodeData.txt
import { readFileSync, writeFileSync } from 'node:fs'

const [, , emojiPath, unicodePath] = process.argv
if (!emojiPath || !unicodePath) {
  console.error('usage: node scripts/generate-data.mjs <data.json> <UnicodeData.txt>')
  process.exit(1)
}
const write = (path, body) => writeFileSync(new URL(path, import.meta.url), body)
const header = '// scripts/generate-data.mjs で生成したファイルのため、直接編集しない\n'

// ---- 絵文字 ----
// group 2 は肌の色・髪型の部品なので含めない
const groups = [
  [0, '顔文字・感情'], [1, '人・人体'], [3, '動物・自然'], [4, '食べ物・飲み物'], [5, '旅行・場所'],
  [6, 'アクティビティ'], [7, '物'], [8, '記号'],
]

// 旗は数が多いため地域別に分ける（国コードは ISO 3166-1、GBENG などは英国の構成国）
const flagGroup = 9
const flagRegions = {
  東アジア: 'JP CN TW HK MO KR KP MN',
  東南アジア: 'BN ID KH LA MM MY PH SG TH TL VN',
  南アジア: 'AF BD BT IN LK MV NP PK',
  中央アジア: 'KG KZ TJ TM UZ',
  西アジア: 'AM AZ GE TR',
  中東: 'AE BH IL IQ IR JO KW LB OM PS QA SA SY YE',
  西ヨーロッパ: 'AT BE CH CQ DE FR GB GBENG GBSCT GBWLS GG IE IM JE LI LU MC NL',
  東ヨーロッパ: 'BG BY CZ HU MD PL RO RU SK UA',
  南ヨーロッパ: 'AD AL BA CY EA ES GI GR HR IC IT ME MK MT PT RS SI SM VA XK',
  北欧: 'AX DK EE FI FO IS LT LV NO SE',
  北米: 'BM CA MX PM US',
  // カリブ海の国・地域を含む
  中米: 'AG AI AW BB BL BQ BS BZ CR CU CW DM DO GD GP GT HN HT JM KN KY LC MF MQ MS NI PA PR SV SX TC TT VC VG VI',
  南米: 'AR BO BR CL CO EC FK GF GY PE PY SR UY VE',
  北アフリカ: 'DZ EG EH LY MA SD TN',
  西アフリカ: 'AC BF BJ CI CV GH GM GN GW LR ML MR NE NG SH SL SN TA TG',
  // インド洋の島々を含む
  東アフリカ: 'BI DG DJ ER ET IO KE KM MG MU RE RW SC SO SS TZ UG YT',
  中央アフリカ: 'AO CD CF CG CM GA GQ ST TD',
  南アフリカ: 'BW LS MW MZ NA SZ ZA ZM ZW',
  太平洋諸国: 'AS CK CP FJ FM GU KI MH MP NC NR NU PF PG PN PW SB TK TO TV UM VU WF WS',
  オセアニア: 'AU CC CX NF NZ',
  北極圏: 'GL SJ',
  南極圏: 'AQ BV GS HM TF',
  // 国際機関。国コードのない旗（チェッカーフラッグなど）も入る
  その他: 'EU UN',
}
const regionByCode = new Map()
for (const [region, codes] of Object.entries(flagRegions)) {
  for (const code of codes.split(' ')) {
    if (regionByCode.has(code)) throw new Error(`旗の地域が重複しています: ${code}`)
    regionByCode.set(code, region)
  }
}

// 旗の絵文字から国コードを取り出す。国や地域の旗でなければ undefined
const flagCode = (emoji) => {
  const points = Array.from(emoji, (char) => char.codePointAt(0))
  if (points.every((point) => point >= 0x1f1e6 && point <= 0x1f1ff)) {
    return String.fromCharCode(...points.map((point) => point - 0x1f1e6 + 65))
  }
  const tags = points.filter((point) => point >= 0xe0061 && point <= 0xe007a)
  return tags.length ? String.fromCharCode(...tags.map((point) => point - 0xe0061 + 65)) : undefined
}
const flagRegion = (emoji) => {
  const code = flagCode(emoji)
  const region = code ? regionByCode.get(code) : 'その他'
  if (!region) throw new Error(`地域が決まっていない旗: ${code}`)
  return region
}
const emojis = JSON.parse(readFileSync(emojiPath, 'utf8'))
const byGroup = (group) => emojis.filter((e) => e.group === group).sort((a, b) => a.order - b.order)
const flags = byGroup(flagGroup)
const emojiObject = (sections) => `{\n${sections
  .filter(([, items]) => items.length > 0)
  .map(([name, items]) => `  ${JSON.stringify(name)}: [\n${items.map((e) => `    ${JSON.stringify([e.emoji, e.label])},\n`).join('')}  ],\n`)
  .join('')}}\n`

write('../src/data/emoji.ts', `${header}// 絵文字と日本語名（emojibase-data / Unicode CLDR 由来）
type EmojiData = Record<string, [emoji: string, name: string][]>

// 種類別の絵文字（旗を除く）
export const emojiData: EmojiData = ${emojiObject(groups.map(([group, name]) => [name, byGroup(group)]))}
// 地域別の旗
export const flagData: EmojiData = ${emojiObject(Object.keys(flagRegions).map((region) => [region, flags.filter((e) => flagRegion(e.emoji) === region)]))}`)

// ---- アラビア文字 ----
const names = new Map(readFileSync(unicodePath, 'utf8').split('\n').filter(Boolean).map((line) => {
  const [code, name] = line.split(';')
  return [parseInt(code, 16), name]
}))

const digits = { ZERO: '0', ONE: '1', TWO: '2', THREE: '3', FOUR: '4', FIVE: '5', SIX: '6', SEVEN: '7', EIGHT: '8', NINE: '9' }

const letters = {
  'ALEF MAKSURA': 'アリフ・マクスーラ', 'ALEF WASLA': 'アリフ・ワスラ', 'SUPERSCRIPT ALEF': '上付きアリフ', 'LOW ALEF': '下付きアリフ', ALEF: 'アリフ',
  'DOTLESS BEH': '点なしバー', BEH: 'バー', 'TEH MARBUTA GOAL': 'ター・マルブータ・ゴール', 'TEH MARBUTA': 'ター・マルブータ', TEH: 'ター', THEH: 'サー',
  JEEM: 'ジーム', HAH: 'ハー', KHAH: 'ハー', DAL: 'ダール', THAL: 'ザール', REH: 'ラー', ZAIN: 'ザーイ', SEEN: 'スィーン', SHEEN: 'シーン',
  SAD: 'サード', DAD: 'ダード', TAH: 'ター', ZAH: 'ザー', AIN: 'アイン', GHAIN: 'ガイン', 'DOTLESS FEH': '点なしファー', 'AFRICAN FEH': 'アフリカ式ファー', FEH: 'ファー',
  'DOTLESS QAF': '点なしカーフ', 'AFRICAN QAF': 'アフリカ式カーフ', QAF: 'カーフ', 'SWASH KAF': 'スワッシュ・カーフ', KAF: 'カーフ', LAM: 'ラーム', MEEM: 'ミーム',
  'NOON GHUNNA': 'ヌーン・グンナ', 'AFRICAN NOON': 'アフリカ式ヌーン', NOON: 'ヌーン', 'HEH DOACHASHMEE': 'ハー・ドーチャシュミー', 'HEH GOAL': 'ハー・ゴール', HEH: 'ハー',
  'STRAIGHT WAW': '直立ワーウ', WAW: 'ワーウ', 'KASHMIRI YEH': 'カシミール語のヤー', 'FARSI YEH': 'ペルシア語のヤー', 'ROHINGYA YEH': 'ロヒンギャ語のヤー',
  'YEH BARREE': 'バリー・イェー', YEH: 'ヤー', 'HIGH HAMZA ALEF': '高ハムザ・アリフ', 'HIGH HAMZA WAW': '高ハムザ・ワーウ', 'HIGH HAMZA YEH': '高ハムザ・ヤー',
  'HIGH HAMZA': '高ハムザ', HAMZA: 'ハムザ', KEHEH: 'ケヘー', TTEHEH: 'テヘー（反舌音）', TTEH: 'テー（反舌音）', BEEH: 'ベー', PEH: 'ペー', TEHEH: 'テヘー', BEHEH: 'ベヘー',
  NYEH: 'ニェー', DYEH: 'ディェー', TCHEHEH: 'チェヘー', TCHEH: 'チェー', DDAL: 'ダール（反舌音）', DAHAL: 'ダハル', DDAHAL: 'ダハル（反舌音）', DUL: 'ドゥル',
  RREH: 'レー（反舌音）', JEH: 'ジェー', VEH: 'ヴェー', PEHEH: 'ペヘー', NGOEH: 'ンゴエー', NG: 'ング', GAF: 'ガーフ', GUEH: 'グエー', RNOON: 'ヌーン（反舌音）',
  'KIRGHIZ OE': 'キルギス語のオエ', OE: 'オエ', 'KIRGHIZ YU': 'キルギス語のユ', YU: 'ユ', U: 'ウ', VE: 'ヴェ', E: 'エ', AE: 'アエ', GRAF: 'グラフ',
}

const signs = {
  SHADDA: 'シャッダ', FATHATAN: 'ファトハターン', DAMMATAN: 'ダンマターン', KASRATAN: 'カスラターン', FATHA: 'ファトハ', DAMMA: 'ダンマ', KASRA: 'カスラ', SUKUN: 'スクーン', TATWEEL: 'タトウィール',
}

// 祈願句などの合字は、語ごとの読みを並べる
const phrases = {
  JALLA: 'ジャッラ', 'WA-ALAA': 'ワ・アラー', DAAMAT: 'ダーマト', BARAKAATUHUM: 'バラカートゥフム', RAHMATU: 'ラフマトゥ', ALLAAHI: 'アッラーヒ', ALLAAHU: 'アッラーフ', ALLAAH: 'アッラー', ALLAH: 'アッラー',
  TAAALAA: 'タアーラー', 'WA-TAAALAA': 'ワ・タアーラー', ALAYH: 'アライヒ', ALAYHI: 'アライヒ', ALAYHE: 'アライヒ', ALAYHAA: 'アライハー', ALAYHIM: 'アライヒム', ALAYHIMAA: 'アライヒマー', ALAYNAA: 'アライナー',
  RAHIMAHU: 'ラヒマフ', RAHIMAHUM: 'ラヒマフム', RAHIMAHUMAA: 'ラヒマフマー', RADI: 'ラディヤ', ANH: 'アンフ', ANHAA: 'アンハー', ANHUM: 'アンフム', ANHUMAA: 'アンフマー', ANHUNNA: 'アンフンナ',
  HAFIZAHU: 'ハフィザフ', HAFIZAHUM: 'ハフィザフム', HAFIZAHUMAA: 'ハフィザフマー', SALLALLAAHU: 'サッラッラーフ', SALLALLAHU: 'サッラッラーフ', SALLALLAHOU: 'サッラッラーフ', SALLA: 'サッラー',
  'WA-SALLAM': 'ワ・サッラム', WASALLAM: 'ワサッラム', 'WA-AALIH': 'ワ・アーリヒ', WAAALIHEE: 'ワ・アーリヒー', AALIHEE: 'アーリヒー', AJJAL: 'アッジャル', FARAJAHU: 'ファラジャフ', 'ASH-SHAREEF': 'アッ＝シャリーフ',
  'AR-RAHMAH': 'アッ＝ラフマ', 'AS-SALAAM': 'アッ＝サラーム', 'AS-SALAATU': 'アッ＝サラートゥ', 'WAS-SALAAM': 'ワッ＝サラーム', QUDDISA: 'クッディサ', SIRRAH: 'スィッルフ', TABAARAKA: 'タバーラカ',
  KARRAMA: 'カッラマ', WAJHAH: 'ワジュハフ', SALAAMUHU: 'サラームフ', AKBAR: 'アクバル', MOHAMMAD: 'ムハンマド', SALAM: 'サラーム', RASOUL: 'ラスール', JALLAJALALOUHOU: 'ジャッラ・ジャラールフ',
  BISMILLAH: 'ビスミッラー', 'AR-RAHMAN': 'アッ＝ラフマーン', 'AR-RAHEEM': 'アッ＝ラヒーム', SUBHAANAHU: 'スブハーナフ', WA: 'ワ', AZZA: 'アッザ', JALL: 'ジャッラ',
}

// LETTER / LIGATURE / 数字以外の記号
const symbols = {
  0x600: '数字記号', 0x601: '年号記号（サナ）', 0x602: '脚注記号', 0x603: 'ページ記号（サフハ）', 0x604: 'サムヴァト暦記号', 0x605: '上付き数字記号',
  0x606: '立方根記号', 0x607: '四乗根記号', 0x608: '光線記号', 0x609: 'パーミル記号', 0x60a: 'パーミリアド記号（一万分率）', 0x60b: 'アフガニ記号',
  0x60c: 'アラビア語のコンマ', 0x60d: '日付区切り記号', 0x60e: '詩句記号', 0x60f: 'ミスラー記号', 0x610: 'サッラッラーフ・アライヒ・ワサッラム記号',
  0x611: 'アライヒ・アッ＝サラーム記号', 0x612: 'ラフマトゥッラー・アライヒ記号', 0x613: 'ラディヤッラーフ・アンフ記号', 0x614: 'タハッルス記号（筆名）',
  0x615: '上付き小文字ター', 0x616: '上付き小合字アリフ・ラーム・ヤー', 0x617: '上付き小文字ザーイ', 0x618: '小さいファトハ', 0x619: '小さいダンマ', 0x61a: '小さいカスラ',
  0x61b: 'アラビア語のセミコロン', 0x61c: 'アラビア文字マーク（制御文字）', 0x61d: '文末記号', 0x61e: '三点句読点', 0x61f: 'アラビア語の疑問符', 0x640: 'タトウィール',
  0x64b: 'ファトハターン', 0x64c: 'ダンマターン', 0x64d: 'カスラターン', 0x64e: 'ファトハ', 0x64f: 'ダンマ', 0x650: 'カスラ', 0x651: 'シャッダ', 0x652: 'スクーン',
  0x653: '上マッダ', 0x654: '上ハムザ', 0x655: '下ハムザ', 0x656: '下付きアリフ', 0x657: '反転ダンマ', 0x658: 'ヌーン・グンナ記号', 0x659: 'ズワラカイ',
  0x65a: '母音記号・上に小さいV', 0x65b: '母音記号・上に逆さの小さいV', 0x65c: '母音記号・下に点', 0x65d: '左右反転ダンマ', 0x65e: 'ファトハ（点2つ付き）', 0x65f: '下波形ハムザ',
  0x66a: 'アラビア語のパーセント記号', 0x66b: '小数点記号', 0x66c: '桁区切り記号', 0x66d: '五芒星',
  0x6d6: '上付き小合字サード・ラーム・アリフ・マクスーラ', 0x6d7: '上付き小合字カーフ・ラーム・アリフ・マクスーラ', 0x6d8: '上付き小文字ミーム（語頭形）', 0x6d9: '上付き小文字ラーム・アリフ',
  0x6da: '上付き小文字ジーム', 0x6db: '上付き小三点', 0x6dc: '上付き小文字スィーン', 0x6dd: 'アーヤ（節）の終わり', 0x6de: 'ルブ・エル・ヒズブの始まり', 0x6df: '上付きの小さい丸ゼロ',
  0x6e0: '上付きの小さい縦長ゼロ', 0x6e1: '上付きの点なしハー（خ）の頭部', 0x6e2: '上付き小文字ミーム（独立形）', 0x6e3: '下付き小文字スィーン', 0x6e4: '上付きの小さいマッダ',
  0x6e5: '小文字ワーウ', 0x6e6: '小文字ヤー', 0x6e7: '上付き小文字ヤー', 0x6e8: '上付き小文字ヌーン', 0x6e9: 'サジダ（平伏）の箇所', 0x6ea: '中空の下付き停止記号', 0x6eb: '中空の上付き停止記号',
  0x6ec: '中心を塗った丸い上付き停止記号', 0x6ed: '下付き小文字ミーム', 0x6d4: 'アラビア語の終止符', 0x6fd: 'シンド語のアンパサンド', 0x6fe: 'シンド語の後置詞メン',
  0x8c9: '小文字ペルシア語のヤー', 0x8ca: '上付き小文字ペルシア語のヤー', 0x8cb: '上付き小文字バリー・イェー（下に点2つ）', 0x8cc: '上付き小文字の語サフ', 0x8cd: '上付き小文字ザー',
  0x8ce: '上に大きい丸点', 0x8cf: '下に大きい丸点', 0x8d0: '下スクーン', 0x8d1: '下に大きい円', 0x8d2: '下に円囲みの大きい丸点', 0x8d3: '下付き小文字ワーウ', 0x8d4: '上付き小文字の語アッ＝ルブウ',
  0x8d5: '上付き小文字サード', 0x8d6: '上付き小文字アイン', 0x8d7: '上付き小文字カーフ', 0x8d8: '上付き小文字ヌーン（カスラ付き）', 0x8d9: '下付き小文字ヌーン（カスラ付き）',
  0x8da: '上付き小文字の語アッ＝サラーサ', 0x8db: '上付き小文字の語アッ＝サジダ', 0x8dc: '上付き小文字の語アン＝ニスフ', 0x8dd: '上付き小文字の語サクタ', 0x8de: '上付き小文字の語キフ', 0x8df: '上付き小文字の語ワクファ',
  0x8e0: '上付きの小さい脚注記号', 0x8e1: '上付きの小さいページ記号（サフハ）', 0x8e2: '異論のあるアーヤ（節）の終わり', 0x8e3: '下に回転ダンマ', 0x8e4: '巻きファトハ', 0x8e5: '巻きダンマ', 0x8e6: '巻きカスラ',
  0x8e7: '巻きファトハターン', 0x8e8: '巻きダンマターン', 0x8e9: '巻きカスラターン', 0x8ea: '声調記号・上に点1つ', 0x8eb: '声調記号・上に点2つ', 0x8ec: '声調記号・上に輪', 0x8ed: '声調記号・下に点1つ',
  0x8ee: '声調記号・下に点2つ', 0x8ef: '声調記号・下に輪', 0x8f0: '開いたファトハターン', 0x8f1: '開いたダンマターン', 0x8f2: '開いたカスラターン', 0x8f3: '上付き小文字ワーウ', 0x8f4: 'ファトハ（輪付き）',
  0x8f5: 'ファトハ（上に点）', 0x8f6: 'カスラ（下に点）', 0x8f7: '上に左向き矢じり', 0x8f8: '上に右向き矢じり', 0x8f9: '下に左向き矢じり', 0x8fa: '下に右向き矢じり', 0x8fb: '上に二重の右向き矢じり',
  0x8fc: '上に二重の右向き矢じり（点付き）', 0x8fd: '上に右向き矢じり（点付き）', 0x8fe: 'ダンマ（点付き）', 0x8ff: '横向きヌーン・グンナ記号',
  0xfbb2: '記号・上に点', 0xfbb3: '記号・下に点', 0xfbb4: '記号・上に点2つ', 0xfbb5: '記号・下に点2つ', 0xfbb6: '記号・上に点3つ', 0xfbb7: '記号・下に点3つ', 0xfbb8: '記号・上に下向きの点3つ', 0xfbb9: '記号・下に下向きの点3つ',
  0xfbba: '記号・上に点4つ', 0xfbbb: '記号・下に点4つ', 0xfbbc: '記号・下に二重縦線', 0xfbbd: '記号・上に縦並びの点2つ', 0xfbbe: '記号・下に縦並びの点2つ', 0xfbbf: '記号・輪', 0xfbc0: '記号・上に小さいター',
  0xfbc1: '記号・下に小さいター', 0xfbc2: '記号・上にワスラ', 0xfd3e: '装飾左括弧', 0xfd3f: '装飾右括弧', 0xfdf0: 'サッラー（コーランの停止記号）', 0xfdf1: 'カラー（コーランの停止記号）', 0xfdfc: 'リヤル記号',
  0xfe73: '尾部の断片', 0xfeff: 'ゼロ幅ノーブレークスペース',
}

const forms = { ISOLATED: '独立形', INITIAL: '語頭形', MEDIAL: '語中形', FINAL: '語尾形' }

const failures = []
const fail = (code, name, part) => {
  failures.push(`U+${code.toString(16)} ${name} (${part})`)
}

// "THREE DOTS POINTING UPWARDS BELOW" のような付加記号を日本語にする
const modifier = (text) => {
  let rest = text.replace('SMALL ARABIC LETTER TAH', 'SMALL TAH')
  if (rest === 'DOT MOVED BELOW') return '点を下に移動'
  if (rest === 'NO DOTS ABOVE') return '上の点なし'
  let place = ''
  const position = rest.match(/ ?(ABOVE DOWNWARDS|ABOVE|BELOW|WITHIN)$/)
  if (position) {
    place = { 'ABOVE DOWNWARDS': '上に下向きの', ABOVE: '上に', BELOW: '下に', WITHIN: '中に' }[position[1]]
    rest = rest.slice(0, position.index)
  }
  const dots = rest.match(/^(?:(TWO|THREE|FOUR) )?DOTS?(?: (VERTICALLY|VERTICAL|HORIZONTALLY|POINTING UPWARDS|POINTING DOWNWARDS))?$/)
  if (dots) {
    const direction = { VERTICALLY: '縦並びの', VERTICAL: '縦並びの', HORIZONTALLY: '横並びの', 'POINTING UPWARDS': '上向きの', 'POINTING DOWNWARDS': '下向きの' }[dots[2]] ?? ''
    return `${place}${direction}点${dots[1] ? `${digits[dots[1]]}つ` : ''}`
  }
  const digit = rest.match(/^EXTENDED ARABIC-INDIC DIGIT (\w+)$/)
  if (digit) return `${place}数字の${digits[digit[1]]}`
  const small = rest.match(/^SMALL (\w+)$/)
  if (small && letters[small[1]]) return `${place}小さい${letters[small[1]]}`
  const shape = {
    RING: '輪', 'SMALL V': '小さいV', 'INVERTED V': '逆さのV', 'INVERTED SMALL V': '逆さの小さいV', HAMZA: 'ハムザ', 'WAVY HAMZA': '波形ハムザ', MADDA: 'マッダ', YEH: 'ヤー', TAIL: '尾',
    STROKE: 'ストローク', 'INVERTED STROKE': '逆ストローク', BAR: '横線', 'DOUBLE BAR': '二重線', LOOP: '輪状の結び',
  }[rest]
  return shape && (place ? place + shape : `${shape}付き`)
}

const arabicReading = (code) => {
  if (symbols[code]) return symbols[code]
  const name = names.get(code)
  if (!name) return code >= 0xfdd0 && code <= 0xfdef ? '非文字（文字の割り当てなし）' : '未割り当て'

  let rest = name.replace(/^ARABIC /, '')
  let form = ''
  const formMatch = rest.match(/ (ISOLATED|INITIAL|MEDIAL|FINAL) FORM$/)
  if (formMatch) {
    form = `（${forms[formMatch[1]]}）`
    rest = rest.slice(0, formMatch.index)
  }

  const digit = rest.match(/^(EXTENDED )?ARABIC-INDIC DIGIT (\w+)$/)
  if (digit) return `${digit[1] ? 'ペルシア数字' : 'アラビア数字'}の${digits[digit[2]]}`

  if (rest.startsWith('LIGATURE ')) {
    rest = rest.slice(9)
    const words = rest.split(' ')
    if (words.every((word) => phrases[word])) return words.map((word) => phrases[word]).join('・') + form
    let prefix = ''
    if (rest.startsWith('UIGHUR KIRGHIZ ')) {
      prefix = 'ウイグル・キルギス語の'
      rest = rest.slice(15)
    }
    const parts = rest.split(' WITH ').map((part) =>
      letters[part] ?? signs[part] ?? { 'HAMZA ABOVE': '上ハムザ', 'HAMZA BELOW': '下ハムザ', 'MADDA ABOVE': '上マッダ' }[part] ?? fail(code, name, part))
    return `${prefix}${parts.join('・')}の合字${form}`
  }

  if (rest.startsWith('LETTER ')) {
    const [base, ...mods] = rest.slice(7).split(/ WITH | AND /)
    if (rest.startsWith('LETTER UIGHUR KAZAKH KIRGHIZ ALEF MAKSURA')) return `ウイグル・カザフ・キルギス語のアリフ・マクスーラ${form}`
    const texts = mods.map((mod) => modifier(mod) || fail(code, name, mod))
    return (letters[base] ?? fail(code, name, base)) + (texts.length ? `（${texts.join('・')}）` : '') + form
  }

  const [sign, above] = rest.split(' WITH ')
  if (signs[sign]) return signs[sign] + (above ? `（上に${signs[above.replace(' ABOVE', '')] ?? fail(code, name, above)}）` : '') + form
  return fail(code, name, rest)
}

const ranges = [[0x600, 0x6ff], [0x750, 0x77f], [0x8a0, 0x8ff], [0xfb50, 0xfdff], [0xfe70, 0xfeff]]
let arabicSource = header + '// アラビア文字の読み（Unicode の文字名をもとに作成）\n// 各要素は [開始コードポイント, 開始位置から順に並べた読み]\nexport const arabicReadings: [start: number, readings: string[]][] = [\n'
for (const [start, end] of ranges) {
  arabicSource += `  [0x${start.toString(16)}, [\n`
  for (let code = start; code <= end; code++) arabicSource += `    ${JSON.stringify(arabicReading(code))}, // ${code.toString(16).toUpperCase().padStart(4, '0')}\n`
  arabicSource += '  ]],\n'
}
if (failures.length) {
  console.error(`読みを作れない文字:\n${failures.join('\n')}`)
  process.exit(1)
}
write('../src/data/readings/arabic.ts', arabicSource + ']\n')
