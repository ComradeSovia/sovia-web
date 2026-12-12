import { getDefaultSharedCopy, type SharedCopy } from "./default-copy";
import { createDictionaryGetter } from "./dictionary";
import jaJP from "./ja-JP.json";
import koKR from "./ko-KR.json";
import ruRU from "./ru-RU.json";
import zhCN from "./zh-CN.json";
import zhTW from "./zh-TW.json";

export { getDefaultSharedCopy, type SharedCopy };

const fallbackCopy = getDefaultSharedCopy();
const getDictionary = createDictionaryGetter(fallbackCopy, {
  "en-US": fallbackCopy,
  "zh-CN": zhCN,
  "zh-TW": zhTW,
  "ja-JP": jaJP,
  "ko-KR": koKR,
  "ru-RU": ruRU,
});

export function getSharedCopy(locale?: string): SharedCopy {
  return getDictionary(locale);
}
