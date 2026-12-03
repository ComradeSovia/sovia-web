import { readFile } from "node:fs/promises";
import { join } from "node:path";

type Font = {
  name: string;
  data: ArrayBuffer;
  weight: 700;
  style: "normal";
};

const localized = {
  "zh-CN": "sc",
  "zh-TW": "tc",
  "ja-JP": "jp",
  "ko-KR": "kr",
  ar: "arabic",
  "fa-IR": "arabic",
  "hi-IN": "devanagari",
  "th-TH": "thai",
} as const;

const fonts = new Map<string, Promise<Font>>();

function getFont(key: string) {
  const cached = fonts.get(key);
  if (cached) return cached;

  const font = readFile(
    join(process.cwd(), "public/assets/share-cards/fonts", `${key}.woff`),
  )
    .then(
      (buffer): Font => ({
        name: `Sovia Share ${key}`,
        data: new Uint8Array(buffer).buffer,
        weight: 700,
        style: "normal",
      }),
    )
    .catch((error: unknown) => {
      fonts.delete(key);
      throw error;
    });
  fonts.set(key, font);
  return font;
}

export function getShareCardFonts(locale: string, title: string) {
  const primary = Object.hasOwn(localized, locale)
    ? localized[locale as keyof typeof localized]
    : "latin";
  const names = new Set<string>([primary, "latin"]);

  if (/\p{Script=Hangul}/u.test(title)) names.add("kr");
  if (/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(title)) names.add("jp");
  if (/\p{Script=Han}/u.test(title) && !["tc", "jp", "kr"].includes(primary)) {
    names.add("sc");
  }
  if (/\p{Script=Arabic}/u.test(title)) names.add("arabic");
  if (/\p{Script=Devanagari}/u.test(title)) names.add("devanagari");
  if (/\p{Script=Thai}/u.test(title)) names.add("thai");

  return Promise.all(Array.from(names, getFont));
}
