// 小カテゴリごとの文字リスト
export interface JsonDataBySmallCategory {
  [smallCategory: string]: string[]
}
// 中カテゴリの中身は、文字リストか、小カテゴリに分けた文字リスト
export interface JsonDataBySubCategory {
  [subCategory: string]: string[] | JsonDataBySmallCategory
}
export interface JsonDataMapInterface {
  [category: string]: JsonDataBySubCategory | (() => JsonDataBySubCategory)
}
