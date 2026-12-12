import type { CharacterId } from "@sovia/shared/seo/character-path";
import Image from "next/image";
import canon from "../../../../data/canon/sovia.json";
import { characterAccents } from "../data/character-art";

export function CharacterPortrait({ id }: { id: CharacterId }) {
  return (
    <span
      className="relative block h-full w-full overflow-hidden rounded-full"
      style={{
        backgroundColor: `color-mix(in srgb, ${characterAccents[id]} 16%, #f7efe0)`,
      }}
    >
      <Image
        src={canon.entities.characters[id].images.avatar}
        alt=""
        fill
        sizes="100px"
        className="origin-top scale-[1.24] object-cover object-top"
      />
    </span>
  );
}
