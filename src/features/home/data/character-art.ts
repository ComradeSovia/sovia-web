import type { CharacterId } from "@sovia/shared/seo/character-path";

// Each accent comes from the character's collage and also anchors their share card.
export const characterAccents = {
  sovia: "#a43720",
  kata: "#24504e",
  runa: "#355783",
  qi7: "#63503c",
  hina: "#19669c",
  kio: "#665178",
  lucy: "#86561d",
  "lucy-m": "#394978",
  nono: "#91354a",
} satisfies Record<CharacterId, string>;
