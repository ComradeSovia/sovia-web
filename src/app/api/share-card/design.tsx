// SVGs exported from Lucide so the image renderer can embed them directly.
import symbols from "./symbols.json";

export type ShareCardSymbol = keyof typeof symbols;

const paper = "#f4ecd6";
const gold = "#f5c400";
const ink = "#211919";

export function ShareCardDesign({
  title,
  symbol,
  language,
  fontFamily,
  artwork,
  characterAccent,
  isCharacterArchive,
}: {
  title: string;
  symbol: ShareCardSymbol;
  language: string;
  fontFamily: string;
  artwork?: string;
  characterAccent?: string;
  isCharacterArchive?: boolean;
}) {
  const { color: defaultColor, svg } = symbols[symbol];
  const color = characterAccent ?? defaultColor;
  const image =
    artwork ??
    `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
  const imageSize = artwork ? 320 : 170;
  const letters = Array.from(title.replace(/\s+/gu, " ").trim());
  const displayTitle =
    letters.length > 100
      ? `${letters.slice(0, 99).join("")}…`
      : letters.join("");
  const widthEstimate = Array.from(displayTitle).reduce(
    (width, char) =>
      width +
      (/\p{Script=Han}|\p{Script=Hangul}|\p{Script=Hiragana}|\p{Script=Katakana}/u.test(
        char,
      )
        ? 2
        : 1),
    0,
  );
  const fontSize = isCharacterArchive
    ? Math.min(76, Math.floor(870 / widthEstimate))
    : widthEstimate <= 22
      ? 83
      : widthEstimate <= 45
        ? 68
        : 54;
  const direction = language === "ar" || language === "fa-IR" ? "rtl" : "ltr";

  return (
    <div
      lang={language}
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        background: paper,
        overflow: "hidden",
        position: "relative",
        fontFamily,
        fontWeight: 700,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: -40,
          left: -85,
          width: characterAccent ? 718 : 850,
          height: 720,
          background: color,
          borderRight: `17px solid ${ink}`,
          transform: "skewX(-11deg)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 28,
          top: 28,
          right: 28,
          bottom: 28,
          border: "2px solid rgba(33,25,25,0.42)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 63,
          top: 65,
          display: "flex",
          alignItems: "center",
          gap: 16,
          color: paper,
          fontSize: 33,
          fontWeight: 700,
          letterSpacing: 4,
        }}
      >
        <div
          style={{
            width: 24,
            height: 29,
            background: gold,
            transform: "skewY(-13deg)",
          }}
        />
        SOVIA
      </div>
      <div
        style={{
          position: "absolute",
          left: 63,
          top: 119,
          width: characterAccent ? 474 : 566,
          height: 2,
          background: "rgba(244,236,214,0.35)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 62,
          top: 145,
          width: characterAccent ? 492 : 575,
          height: 329,
          display: "flex",
          alignItems: "center",
          color: paper,
          fontWeight: 700,
          fontSize,
        }}
      >
        <div
          dir={direction}
          style={{
            maxWidth: "100%",
            lineHeight: 1.06,
            wordBreak: "break-word",
          }}
        >
          {displayTitle}
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          left: 63,
          top: 501,
          width: characterAccent ? 440 : 507,
          height: 2,
          background: gold,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 63,
          bottom: 61,
          color: paper,
          fontSize: 26,
          letterSpacing: 1.3,
        }}
      >
        sovia.work
      </div>
      {characterAccent && artwork ? (
        // biome-ignore lint/performance/noImgElement: ImageResponse embeds the illustration directly.
        <img
          src={artwork}
          alt=""
          width={564}
          height={564}
          style={{ position: "absolute", right: 38, top: 33 }}
        />
      ) : (
        <div
          style={{
            position: "absolute",
            left: 763,
            top: 125,
            width: 368,
            height: 368,
            borderRadius: "50%",
            border: `2px solid ${color}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              width: 323,
              height: 323,
              background: "#ead9b7",
              border: `1px solid ${color}`,
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color,
            }}
          >
            {/* biome-ignore lint/performance/noImgElement: ImageResponse embeds the image directly. */}
            <img
              src={image}
              alt=""
              width={imageSize}
              height={imageSize}
              style={
                artwork
                  ? { objectFit: "cover", borderRadius: "50%" }
                  : undefined
              }
            />
          </div>
        </div>
      )}
      {!characterAccent && (
        <div
          style={{
            position: "absolute",
            top: 99,
            right: 60,
            width: 64,
            height: 10,
            background: gold,
            transform: "skewX(-16deg)",
          }}
        />
      )}
      {!characterAccent && (
        <div
          style={{
            position: "absolute",
            bottom: 88,
            right: 66,
            width: 132,
            height: 3,
            background: color,
          }}
        />
      )}
    </div>
  );
}
