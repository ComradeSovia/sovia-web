import { join } from "node:path";
import { SHARE_CARD_SIZE } from "@sovia/shared/seo/share-image";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { getShareCard, type ShareCard } from "./content";
import { ShareCardDesign } from "./design";
import { getShareCardFonts } from "./fonts";

const heroSize = 564;
let archiveArtwork: Promise<Buffer> | undefined;

async function renderArchive(paths: string[]) {
  const columns = Math.ceil(Math.sqrt(paths.length));
  const cell = Math.floor(heroSize / columns);
  const tiles = await Promise.all(
    paths.map(async (path, index) => ({
      input: await sharp(join(process.cwd(), "public", path))
        .resize(cell, cell, { fit: "contain", background: "#00000000" })
        .png()
        .toBuffer(),
      left: (index % columns) * cell,
      top: Math.floor(index / columns) * cell,
    })),
  );
  return sharp({
    create: {
      width: heroSize,
      height: heroSize,
      channels: 4,
      background: "#00000000",
    },
  })
    .composite(tiles)
    .png()
    .toBuffer();
}

async function loadArtwork({
  artwork: path,
  characterAccent,
  symbol,
}: ShareCard) {
  if (!path) return undefined;
  try {
    if (Array.isArray(path)) {
      // The roster is shared by all locales. Retry a failed render on the next request.
      archiveArtwork ??= renderArchive(path).catch((error) => {
        archiveArtwork = undefined;
        throw error;
      });
      return `data:image/png;base64,${(await archiveArtwork).toString("base64")}`;
    }
    const source = sharp(join(process.cwd(), "public", path));
    const resized = characterAccent
      ? source.resize(heroSize, heroSize, {
          fit: "contain",
          background: "#00000000",
        })
      : source.resize(480, 480, {
          fit: "cover",
          // Keep both Sovia and Katya inside the circular frame.
          position: symbol === "plans" ? "centre" : "attention",
        });
    const image = await resized.png().toBuffer();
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
    loadArtwork(card),
    getShareCardFonts(locale, card.title),
  ]);
  return new ImageResponse(
    <ShareCardDesign
      title={card.title}
      symbol={card.symbol}
      language={locale}
      fontFamily={fonts.map((font) => font.name).join(", ")}
      artwork={artwork}
      characterAccent={card.characterAccent}
      isCharacterArchive={Array.isArray(card.artwork)}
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
