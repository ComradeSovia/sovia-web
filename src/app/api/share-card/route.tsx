import { join } from "node:path";
import { SHARE_CARD_SIZE } from "@sovia/shared/seo/share-image";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { getShareCard } from "./content";
import { ShareCardDesign } from "./design";
import { getShareCardFonts } from "./fonts";

async function loadArtwork(path: string | undefined) {
  if (!path) return undefined;
  try {
    const image = await sharp(join(process.cwd(), "public", path))
      .resize(480, 480, { fit: "cover", position: "attention" })
      .png()
      .toBuffer();
    return `data:image/png;base64,${image.toString("base64")}`;
  } catch {
    return undefined;
  }
}

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const path = query.get("path") ?? "";
  const locale = query.get("locale") ?? "";
  const card = await getShareCard(path, locale);
  if (!card) return new Response(null, { status: 404 });

  const [artwork, fonts] = await Promise.all([
    loadArtwork(card.artwork),
    getShareCardFonts(locale, card.title),
  ]);
  return new ImageResponse(
    <ShareCardDesign
      title={card.title}
      symbol={card.symbol}
      language={locale}
      fontFamily={fonts.map((font) => font.name).join(", ")}
      artwork={artwork}
    />,
    {
      ...SHARE_CARD_SIZE,
      fonts,
      headers: {
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=3600",
      },
    },
  );
}
