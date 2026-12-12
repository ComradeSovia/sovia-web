import Image, { type StaticImageData } from "next/image";
import characters from "../../../../public/assets/home-cards/characters.webp";
import community from "../../../../public/assets/home-cards/community.webp";
import conceptDesign from "../../../../public/assets/home-cards/concept-design.webp";
import lyricsLibrary from "../../../../public/assets/home-cards/lyrics-library.webp";
import musicRelease from "../../../../public/assets/home-cards/music-release-v2.webp";
import videoImages from "../../../../public/assets/home-cards/video-images.webp";

const covers: Readonly<Record<string, StaticImageData | undefined>> = {
  characters,
  community,
  "concept-design": conceptDesign,
  "lyrics-library": lyricsLibrary,
  "music-release": musicRelease,
  "video-images": videoImages,
};

export function HomeCardArt({ kind }: { kind: string }) {
  return (
    <div className="home-card-art" aria-hidden="true">
      <Image
        src={covers[kind] ?? `/assets/home-cards/${kind}.webp`}
        placeholder={covers[kind] ? "blur" : "empty"}
        alt=""
        fill
        sizes="(max-width: 639px) 100vw, (max-width: 1023px) 48vw, (max-width: 1320px) 31vw, 400px"
        className="card-composition"
      />
    </div>
  );
}
