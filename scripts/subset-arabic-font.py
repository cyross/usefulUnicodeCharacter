"""OS のフォントに入っていないことが多いアラビア文字だけを抜き出した Web フォントを作る。

使い方: python scripts/subset-arabic-font.py <ScheherazadeNew-Regular.ttf> <unifont.otf>
  必要なパッケージ: fonttools brotli
  元のフォント（どちらも SIL OFL 1.1）:
    https://github.com/silnrsi/font-scheherazade/releases （4.500 で作成）
    https://ftp.gnu.org/gnu/unifont/ （18.0.02 で作成。Scheherazade New にない文字だけに使う）
対象の文字を変えたら、表示される unicode-range を src/style.css に反映すること。
"""
import sys
from pathlib import Path

from fontTools import subset

ROOT = Path(__file__).resolve().parent.parent

TARGETS = [
    0x08B5, *range(0x08BE, 0x08D4),
    *range(0xFBC2, 0xFBD3), *range(0xFD40, 0xFD50), 0xFD90, 0xFD91, *range(0xFDC8, 0xFDD0), 0xFDFE, 0xFDFF,
]


def unicode_range(codes: list[int]) -> str:
    ranges: list[list[int]] = []
    for code in codes:
        if ranges and code == ranges[-1][1] + 1:
            ranges[-1][1] = code
        else:
            ranges.append([code, code])
    return ', '.join(f'U+{a:04X}' if a == b else f'U+{a:04X}-{b:04X}' for a, b in ranges)


def make(source: str, codes: list[int], file_name: str, family: str) -> list[int]:
    """codes のうち source にある文字を抜き出し、source になかった文字を返す"""
    options = subset.Options()
    options.flavor = 'woff2'
    options.layout_features = []  # 1文字ずつ表示するため、字形をつなぐ情報は不要
    options.name_IDs = ['*']  # 著作権・ライセンス表記を残す
    options.name_languages = ['*']

    font = subset.load_font(source, options)
    available = font.getBestCmap()
    included = [code for code in codes if code in available]

    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=included)
    subsetter.subset(font)

    # OFL の予約フォント名（Scheherazade・SIL）は改変版に使えないため、名前を変える
    names = {1: family, 3: family, 4: family, 6: family.replace(' ', ''), 16: family}
    for record in list(font['name'].names):
        if record.nameID in names:
            record.string = names[record.nameID]
        elif record.nameID in (18, 21, 25):
            font['name'].removeNames(nameID=record.nameID)
    if 'CFF ' in font:
        cff = font['CFF '].cff
        cff.fontNames[0] = names[6]
        for key in ('FullName', 'FamilyName'):
            if hasattr(cff.topDictIndex[0], key):
                setattr(cff.topDictIndex[0], key, family)

    output = ROOT / 'src/assets/fonts' / file_name
    subset.save_font(font, str(output), options)
    print(f'{file_name}: {len(included)} 文字, {output.stat().st_size:,} bytes\n  unicode-range: {unicode_range(included)};')
    return [code for code in codes if code not in available]


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    rest = make(sys.argv[1], TARGETS, 'arabic-extra.woff2', 'Arabic Extra Web')
    rest = make(sys.argv[2], rest, 'arabic-extra-bitmap.woff2', 'Arabic Extra Bitmap Web')
    if rest:
        sys.exit(f'どちらのフォントにもない文字: {unicode_range(rest)}')
