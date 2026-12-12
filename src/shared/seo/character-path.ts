import canon from "../../../data/canon/sovia.json";

export type CharacterId = keyof typeof canon.entities.characters;
export const characterIds = Object.keys(
  canon.entities.characters,
) as CharacterId[];

export function getCharacterSlug(id: CharacterId) {
  const character = canon.entities.characters[id];
  return "publicSlug" in character ? character.publicSlug : id;
}

export function getCharacterId(slug: string) {
  return characterIds.find(
    (id) => getCharacterSlug(id) === slug || id === slug,
  );
}

export function getCharacterPath(id: CharacterId) {
  return `/characters/${getCharacterSlug(id)}`;
}

export function getCharacterDataPath(id?: CharacterId) {
  return id
    ? `/knowledge/characters/${getCharacterSlug(id)}.json`
    : "/knowledge/characters.json";
}
