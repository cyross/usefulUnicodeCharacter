"""Noto Color Emoji から、このページで使う絵文字だけを抜き出した Web フォントを作る。

使い方: python scripts/subset-emoji-font.py <noto-color-emoji-emoji-400-normal.woff2> [colr|svg]
  必要なパッケージ: fonttools brotli lxml uharfbuzz
  元のフォント: https://www.npmjs.com/package/@fontsource/noto-color-emoji (SIL OFL 1.1)
src/data/emoji.ts を更新したら実行し直すこと（1分ほどかかる）。
"""
import io
import re
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def emoji_text() -> str:
    source = (ROOT / 'src/data/emoji.ts').read_text(encoding='utf-8')
    return ''.join(re.findall(r'^    \["(.*?)",', source, re.M)) + '\ufe0f\u200d'


def make_colr(source: str, output: Path) -> None:
    # fontTools では COLRv1 の処理に時間がかかりすぎるため、HarfBuzz を使う
    import uharfbuzz as hb
    from fontTools.ttLib import woff2

    font = io.BytesIO()
    woff2.decompress(source, font)

    sets = hb.SubsetInputSets
    subset_input = hb.SubsetInput()
    subset_input.sets(sets.UNICODE).update({ord(char) for char in emoji_text()})
    # 著作権・ライセンス表記（name テーブル）と合字の情報はすべて残す
    for kind in (sets.LAYOUT_FEATURE_TAG, sets.NAME_ID, sets.NAME_LANG_ID):
        # 既定値が入っているため、空にしてから反転して「すべて」にする
        subset_input.sets(kind).clear()
        subset_input.sets(kind).invert()
    subset_input.sets(sets.DROP_TABLE_TAG).update({int.from_bytes(b'SVG ', 'big')})

    result = subset_input.subset(hb.Face(font.getvalue()))
    woff2.compress(io.BytesIO(result.blob.data), str(output))


def make_svg(source: str, output: Path) -> None:
    # HarfBuzz は SVG テーブルを抜き出せないため、fontTools を使う
    from fontTools import subset

    options = subset.Options()
    options.layout_features = ['*']
    options.name_IDs = ['*']
    options.name_languages = ['*']
    options.notdef_outline = True
    options.flavor = 'woff2'
    options.drop_tables = [t for t in options.drop_tables if t != 'SVG '] + ['COLR', 'CPAL']

    font = subset.load_font(source, options)
    subsetter = subset.Subsetter(options)
    subsetter.populate(text=emoji_text())
    subsetter.subset(font)
    subset.save_font(font, str(output), options)


MAKERS = {'colr': make_colr, 'svg': make_svg}


def make(source: str, kind: str) -> str:
    output = ROOT / f'src/assets/fonts/noto-color-emoji-{kind}.woff2'
    MAKERS[kind](source, output)
    return f'{output.name}: {output.stat().st_size:,} bytes'


if __name__ == '__main__':
    if len(sys.argv) not in (2, 3) or sys.argv[2:] not in ([], ['colr'], ['svg']):
        sys.exit(__doc__)
    kinds = sys.argv[2:] or list(MAKERS)
    with ProcessPoolExecutor(len(kinds)) as pool:
        for line in pool.map(make, [sys.argv[1]] * len(kinds), kinds):
            print(line)
