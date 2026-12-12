import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = fileURLToPath(new URL("../", import.meta.url));
const sourcePath = path.join(root, "data/canon/sovia.json");
const canon = JSON.parse(await readFile(sourcePath, "utf8"));
const { project, creator, characters } = canon.entities;
const characterEntries = Object.entries(characters);
const checkOnly = process.argv.includes("--check");

async function validateArtwork(slug, character) {
  const base = `/assets/characters/${slug}`;
  const expectedImages = {
    hero: `${base}_hero.png`,
    portrait: `${base}_main.png`,
    outfits: `${base}_outfit.png`,
    avatar: `${base}/avatar.webp`,
  };
  const { images, expressionFrames, imageDimensions } = character;
  if (Object.keys(images ?? {}).length !== Object.keys(expectedImages).length)
    throw new Error(`${slug}: invalid image set.`);
  if (!Array.isArray(expressionFrames) || expressionFrames.length !== 6)
    throw new Error(`${slug}: expected six individual expressions.`);

  async function checkFile(kind, src, expectedPath) {
    if (src !== expectedPath) {
      throw new Error(`${slug}: expected ${kind} image at ${expectedPath}.`);
    }
    const dimensions = imageDimensions?.[kind];
    const { width, height, format, hasAlpha } = await sharp(
      path.join(root, "public", src),
    ).metadata();
    if (format !== path.extname(src).slice(1)) {
      throw new Error(`${src}: image format differs from file extension.`);
    }
    if (["portrait", "avatar", "expressions"].includes(kind) && !hasAlpha) {
      throw new Error(`${src}: expected artwork with transparency.`);
    }
    if (width !== dimensions?.width || height !== dimensions?.height) {
      throw new Error(
        `${src}: set imageDimensions.${kind} to ${width} × ${height}.`,
      );
    }
  }

  for (const [kind, expectedPath] of Object.entries(expectedImages)) {
    await checkFile(kind, images[kind], expectedPath);
  }
  for (const [index, frame] of expressionFrames.entries()) {
    const number = String(index + 1).padStart(2, "0");
    await checkFile("expressions", frame, `${base}/expression-${number}.webp`);
  }
}

async function validate() {
  const ids = [
    project["@id"],
    creator["@id"],
    ...characterEntries.map(([, character]) => character["@id"]),
  ];
  if (new Set(ids).size !== ids.length)
    throw new Error("Canon entity @id values must be unique.");
  if (project["@id"] !== `${canon.canonicalSite}/#project`)
    throw new Error("The project @id must remain bound to the canonical site.");
  if (creator["@id"] !== `${canon.canonicalSite}/en-US/creator#person`)
    throw new Error(
      "The creator @id must remain bound to the official profile.",
    );
  if (
    project.creatorId !== creator["@id"] ||
    creator.projectId !== project["@id"]
  ) {
    throw new Error("Project and creator references must agree.");
  }
  if (
    creator.inUniverseRunaId !== characters.runa["@id"] ||
    characters.runa.realWorldCreatorId !== creator["@id"]
  ) {
    throw new Error(
      "The creator and in-universe Runa profiles must reference each other.",
    );
  }
  if (
    project.characterIds.length !== characterEntries.length ||
    !characterEntries.every(([, character]) =>
      project.characterIds.includes(character["@id"]),
    )
  ) {
    throw new Error(
      "Project character IDs must match the official character set.",
    );
  }
  const polarizationTypes = new Set(
    canon.worldPolarizationTypes.map((type) => type.type),
  );
  const plusI = canon.worldPolarizationTypes.find(
    (type) => type.symbol === "+i",
  );
  if (
    plusI?.type !== "realWorldOrigin" ||
    characters.runa.worldPolarizationType !== plusI.type
  ) {
    throw new Error("+i must classify Runa's world of origin only.");
  }
  for (const [slug, character] of characterEntries) {
    if (
      character["@id"] !==
      `${canon.canonicalSite}/en-US/characters/${slug}#character`
    )
      throw new Error(`Invalid permanent @id for ${slug}.`);
    const publicSlug = character.publicSlug ?? slug;
    if (!/^[a-z0-9-]+$/.test(publicSlug))
      throw new Error(`Invalid public slug for ${slug}.`);
    if (
      character.url !==
      `${canon.canonicalSite}/${canon.language}/characters/${publicSlug}`
    )
      throw new Error(`Invalid URL for ${slug}.`);
    if (
      character.worldPolarizationType !== null &&
      !polarizationTypes.has(character.worldPolarizationType)
    )
      throw new Error(`Unknown world type for ${slug}.`);
    if (
      (character.worldPolarizationType === null) !==
      (character.worldPolarizationRate === null)
    )
      throw new Error(`Incomplete world polarization for ${slug}.`);
    if (
      character.heightCm !== null &&
      !(Number.isFinite(character.heightCm) && character.heightCm > 0)
    )
      throw new Error(slug + ": invalid height.");
    for (const field of [
      "likes",
      "dislikes",
      "personality",
      "strengths",
      "items",
    ]) {
      if (
        !Array.isArray(character[field]) ||
        character[field].some(
          (value) => typeof value !== "string" || !value.trim(),
        )
      )
        throw new Error(slug + ": invalid " + field + ".");
    }
    for (const relation of character.relationships) {
      if (!characters[relation.characterId])
        throw new Error(`Unknown relationship for ${slug}.`);
    }
    await validateArtwork(slug, character);
  }
}

await validate();

const siteLocales = ["en-US", "ru-RU", "ja-JP", "ko-KR", "zh-CN", "zh-TW"];
const requiredDossierFields = [
  "quote",
  "origin",
  "gender",
  "languages",
  "nationality",
  "residence",
  "species",
  "identity",
  "biography",
  "fullName",
  "height",
  "likes",
  "dislikes",
];

for (const locale of siteLocales) {
  const copyPath = path.join(root, `src/features/home/i18n/${locale}.json`);
  const copy = JSON.parse(await readFile(copyPath, "utf8"));
  const reading = copy.worldOrigin?.reading;
  if (
    !reading?.title?.trim() ||
    !reading.introduction?.trim() ||
    !reading.note?.trim() ||
    !Array.isArray(reading.endpoints) ||
    reading.endpoints.length !== 4
  )
    throw new Error(locale + ": incomplete world polarization reading.");
  for (const [index, endpoint] of reading.endpoints.entries()) {
    if (
      endpoint.value !== canon.worldPolarizationTypes[index + 1].boundary ||
      !endpoint.label?.trim()
    )
      throw new Error(locale + ": invalid world polarization boundary.");
  }
  const characterCopy = copy.characters;
  const dossiers = characterCopy?.dossiers;
  const expectedIds = characterEntries.map(([slug]) => slug).sort();
  if (
    JSON.stringify(Object.keys(dossiers ?? {}).sort()) !==
    JSON.stringify(expectedIds)
  ) {
    throw new Error(
      `${locale}: character dossiers must match the Canon character IDs.`,
    );
  }
  if (
    characterCopy.worldTypes?.length !== canon.worldPolarizationTypes.length ||
    characterCopy.worldTypes.some((description) => !description?.trim())
  ) {
    throw new Error(
      `${locale}: world polarization descriptions are incomplete.`,
    );
  }
  const worldTypeNames = characterCopy.worldTypeNames ?? {};
  const expectedWorldTypeNames = canon.worldPolarizationTypes
    .map(({ type }) => type)
    .sort();
  if (
    JSON.stringify(Object.keys(worldTypeNames).sort()) !==
    JSON.stringify(expectedWorldTypeNames)
  ) {
    throw new Error(`${locale}: world polarization names differ from Canon.`);
  }
  for (const { type } of canon.worldPolarizationTypes) {
    if (!worldTypeNames[type]?.trim()) {
      throw new Error(`${locale}: missing world polarization type ${type}.`);
    }
  }
  for (const [slug, character] of characterEntries) {
    const dossier = dossiers[slug];
    if (!Array.isArray(dossier.relationships)) {
      throw new Error(`${locale}: ${slug}.relationships is missing.`);
    }
    for (const field of requiredDossierFields) {
      if (typeof dossier[field] !== "string" || !dossier[field].trim()) {
        throw new Error(`${locale}: ${slug}.${field} is missing.`);
      }
    }
    if (
      character.heightCm === null
        ? dossier.height !== characterCopy.labels.undisclosed
        : !dossier.height.includes(String(character.heightCm))
    )
      throw new Error(locale + ": " + slug + " height differs from Canon.");
    for (const field of ["likes", "dislikes"]) {
      if (
        character[field].length === 0 &&
        dossier[field] !== characterCopy.labels.undisclosed
      )
        throw new Error(
          locale + ": " + slug + " " + field + " must remain undisclosed.",
        );
      if (
        locale === "en-US" &&
        character[field].length > 0 &&
        dossier[field] !== character[field].join(", ")
      )
        throw new Error(
          locale + ": " + slug + " " + field + " differs from Canon.",
        );
    }
    for (const field of ["personality", "strengths", "items"]) {
      if (
        !Array.isArray(dossier[field]) ||
        dossier[field].length !== character[field].length ||
        dossier[field].some(
          (value) => typeof value !== "string" || !value.trim(),
        )
      )
        throw new Error(locale + ": incomplete " + slug + " " + field + ".");
      if (
        locale === "en-US" &&
        JSON.stringify(dossier[field]) !== JSON.stringify(character[field])
      )
        throw new Error(
          locale + ": " + slug + " " + field + " differs from Canon.",
        );
    }
    if (!character.localizedNames?.[locale]?.trim()) {
      throw new Error(`${locale}: ${slug} has no localized display name.`);
    }
    if (
      character.languages.length === 0 &&
      dossier.languages !== characterCopy.labels.undisclosed
    )
      throw new Error(`${locale}: ${slug} languages must remain undisclosed.`);
    const languageCount = dossier.languages
      .split(/[,，、]/)
      .filter((part) => part.trim()).length;
    if (
      character.languages.length > 0 &&
      languageCount !== character.languages.length
    ) {
      throw new Error(`${locale}: ${slug} language count differs from Canon.`);
    }
    if (
      locale === "en-US" &&
      character.languages.length > 0 &&
      dossier.languages !== character.languages.join(", ")
    ) {
      throw new Error(`en-US: ${slug} languages differ from Canon.`);
    }
    const relationIds = (dossier.relationships ?? [])
      .map((relation) => relation.id)
      .sort();
    const expectedRelations = character.relationships
      .map((relation) => relation.characterId)
      .sort();
    if (JSON.stringify(relationIds) !== JSON.stringify(expectedRelations)) {
      throw new Error(`${locale}: ${slug} relationships differ from Canon.`);
    }
    if (
      dossier.relationships.some((relation) => !relation.description?.trim())
    ) {
      throw new Error(
        `${locale}: ${slug} has an empty relationship description.`,
      );
    }
  }
  if (dossiers.runa.residence !== characterCopy.labels?.unknown) {
    throw new Error(
      `${locale}: Runa's in-universe residence must remain classified.`,
    );
  }
  if (!copy.creator?.locationValue?.trim()) {
    throw new Error(`${locale}: the creator location is missing.`);
  }
  if (locale === "en-US" && copy.creator.locationValue !== creator.basedIn) {
    throw new Error("en-US: creator location differs from Canon.");
  }
}

const characterData = {
  version: canon.version,
  updatedAt: canon.updatedAt,
  language: canon.language,
  projectId: project["@id"],
  creatorId: creator["@id"],
  policy: canon.policy,
  worldPolarizationTypes: canon.worldPolarizationTypes,
  characters,
};

function profileLinks(slug, character) {
  const jsonUrl = `${canon.canonicalSite}/knowledge/characters/${character.publicSlug ?? slug}.json`;
  return `[${character.displayName}](${character.url}) · [${character.displayName} (JSON)](${jsonUrl})`;
}

const characterDirectory = `[Character directory](${canon.canonicalSite}/${canon.language}/characters)`;

const mdLines = [
  "# Comrade Sovia — Official Canon",
  "",
  `- Version: ${canon.version}`,
  `- Updated: ${canon.updatedAt}`,
  `- Language: ${canon.language}`,
  "",
  `These profiles and the [public entity records](${canon.canonicalSite}/knowledge/entities.json) are generated from the official source, \`data/canon/sovia.json\`.`,
  "",
  "## Three distinct entities",
  "",
  `- **Project — ${project.name}** (${project["@type"]}): ${project.description} Permanent @id: ${project["@id"]}. Official page: ${project.url}.`,
  `- **Real creator — ${creator.name}** (${creator["@type"]}): ${creator.description} Permanent @id: ${creator["@id"]}. Official page: ${creator.url}.`,
  `- Creator location: ${creator.basedIn}.`,
  `- **Fictional central character — ${characters.sovia.name}** (${characters.sovia.nativeName}): ${characters.sovia.description} Permanent @id: ${characters.sovia["@id"]}. Official page: ${characters.sovia.url}.`,
  "",
  `In-universe Runa (${characters.runa["@id"]}): ${characters.runa.identityNote}`,
  "",
  "## World polarization",
  "",
  canon.worldPolarizationReading.introduction,
  "",
  ...canon.worldPolarizationTypes.flatMap((type) => [
    `- ${type.symbol} (boundary ${type.boundary}): ${type.description}`,
    "",
  ]),
  canon.worldPolarizationReading.note,
  "",
  "## Official character profiles",
  "",
  characterDirectory,
  "",
];

for (const [slug, character] of characterEntries) {
  const localizedPages = siteLocales
    .filter((locale) => locale !== canon.language)
    .map((locale) => {
      const url = character.url.replace(`/${canon.language}/`, `/${locale}/`);
      return `[${character.localizedNames[locale]} (${locale})](${url})`;
    });
  const { hero, portrait, outfits, avatar } = character.images;
  const expressions = character.expressionFrames.map(
    (src, index) => `[${index + 1}](${canon.canonicalSite}${src})`,
  );
  mdLines.push(
    character.displayName === character.name
      ? `### ${character.displayName}`
      : `### ${character.displayName} — ${character.name}`,
    "",
    `- ${profileLinks(slug, character)}`,
    `- Localized profiles: ${localizedPages.join(" · ")}`,
    `- @id: ${character["@id"]}`,
    `- Native name: ${character.nativeName}`,
    `- Identity number: ${character.identityNumber ?? "Undisclosed"}`,
    `- Role: ${character.identity}`,
    `- World of origin: ${character.worldOrigin}`,
    `- World polarization: ${character.worldPolarizationRate ?? "Undisclosed"} (${character.worldPolarizationType ?? "Undisclosed"})`,
    `- Gender: ${character.gender}`,
    `- Age: ${character.age ?? character.ageDisplay}`,
    `- Height: ${character.heightCm === null ? "Undisclosed" : `${character.heightApproximate ? "About " : ""}${character.heightCm} cm`}`,
    `- Personality: ${character.personality.join(", ")}`,
    `- Strengths: ${character.strengths.join("; ")}`,
    `- Everyday items: ${character.items.join(", ")}`,
    ...(character.draftFields.length > 0
      ? [`- Draft fields pending review: ${character.draftFields.join(", ")}`]
      : []),
    `- Likes: ${character.likes.join(", ") || "Undisclosed"}`,
    `- Dislikes: ${character.dislikes.join(", ") || "Undisclosed"}`,
    `- Languages: ${character.languages.join(", ") || "Undisclosed"}`,
    `- Nationality: ${character.nationality}`,
    `- Residence: ${character.residence}`,
    `- Species: ${character.species}`,
    `- Quote: ${character.quotes.join("; ") || "Undisclosed"}`,
    `- Signature lines: ${character.signatureLines.join("; ") || "None"}`,
    `- Biography: ${character.biography}`,
    `- Summary: ${character.description}`,
    `- Relationships: ${character.relationships.map((relation) => `${characters[relation.characterId].displayName} — ${relation.description}`).join("; ")}`,
    `- Artwork: [Hero](${canon.canonicalSite}${hero}) · [Portrait](${canon.canonicalSite}${portrait}) · [Outfits](${canon.canonicalSite}${outfits}) · [Avatar](${canon.canonicalSite}${avatar})`,
    `- Expressions: ${expressions.join(" · ")}`,
    "",
  );
}

mdLines.push(
  "## Canon boundary",
  "",
  canon.policy.scope,
  "",
  canon.policy.drafts,
  "",
  canon.policy.nonCanon,
  "",
  canon.policy.changes,
  "",
  "## Machine-readable data",
  "",
  `- All entities: ${canon.canonicalSite}/knowledge/entities.json`,
  `- All characters: ${canon.canonicalSite}/knowledge/characters.json`,
  `- Source index: ${canon.canonicalSite}/llms.txt`,
  "",
);

const llmsLines = [
  "# Comrade Sovia",
  "",
  "> Official entry points for the independent music and visual art project and its fictional universe.",
  "",
  `Canon v${canon.version}, updated ${canon.updatedAt}.`,
  "",
  "## Identity",
  "",
  `- Project: [${project.name}](${project.url}) — @id ${project["@id"]}`,
  `- Real creator: [${creator.name}](${creator.url}) — @id ${creator["@id"]}`,
  `- Fictional central character: [${characters.sovia.name}](${characters.sovia.url}) — @id ${characters.sovia["@id"]}`,
  `- In-universe Runa: [character profile](${characters.runa.url}) — @id ${characters.runa["@id"]}`,
  "",
  characters.runa.identityNote,
  "",
  "## Canon and data",
  "",
  `- ${characterDirectory}`,
  `- [World origins and polarization](${canon.canonicalSite}/en-US/world/origin)`,
  `- [Official canon](${canon.canonicalSite}/knowledge/sovia.md)`,
  `- [All entities (JSON)](${canon.canonicalSite}/knowledge/entities.json)`,
  `- [All character data (JSON)](${canon.canonicalSite}/knowledge/characters.json)`,
  "",
  "## Official character profiles",
  "",
  ...characterEntries.map(([slug, character]) => {
    const aliases = new Set([
      character.name,
      character.nativeName,
      ...Object.values(character.localizedNames),
    ]);
    aliases.delete(character.displayName);
    const names = aliases.size ? ` — ${[...aliases].join(", ")}` : "";
    const permanentId = character.publicSlug
      ? ` · @id ${character["@id"]}`
      : "";
    return `- ${profileLinks(slug, character)}${names}${permanentId}`;
  }),
  "",
  canon.policy.nonCanon,
  "",
];

const outputs = new Map([
  ["public/llms.txt", `${llmsLines.join("\n")}`],
  ["public/knowledge/sovia.md", `${mdLines.join("\n")}`],
  [
    "public/knowledge/entities.json",
    `${JSON.stringify({ version: canon.version, updatedAt: canon.updatedAt, language: canon.language, entities: canon.entities }, null, 2)}\n`,
  ],
  [
    "public/knowledge/characters.json",
    `${JSON.stringify(characterData, null, 2)}\n`,
  ],
  ...characterEntries.flatMap(([slug, character]) => {
    const contents = `${JSON.stringify({ version: canon.version, updatedAt: canon.updatedAt, language: canon.language, projectId: project["@id"], character }, null, 2)}\n`;
    const publicSlug = character.publicSlug ?? slug;
    const paths = [
      [`public/knowledge/characters/${publicSlug}.json`, contents],
    ];
    if (publicSlug !== slug)
      paths.push([`public/knowledge/characters/${slug}.json`, contents]);
    return paths;
  }),
]);

for (const [relativePath, contents] of outputs) {
  const target = path.join(root, relativePath);
  if (checkOnly) {
    const existing = await readFile(target, "utf8").catch(() => null);
    if (existing !== contents)
      throw new Error(
        `${relativePath} is missing or out of date. Run pnpm canon:generate.`,
      );
  } else {
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, contents);
  }
}

console.log(
  `${checkOnly ? "Verified" : "Generated"} ${outputs.size} Canon artifacts (v${canon.version}).`,
);
