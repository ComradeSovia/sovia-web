import { WORLD_ORIGIN_PATH } from "@sovia/shared/constants/routes";
import type { SiteLocale } from "@sovia/shared/i18n/site-locale";
import { getSiteLocalizedPath } from "@sovia/shared/i18n/site-routing";
import {
  characterIds,
  getCharacterPath,
} from "@sovia/shared/seo/character-path";
import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import canon from "../../../../data/canon/sovia.json";
import { characterAccents } from "../data/character-art";
import type { HomeCopy } from "../i18n/copy";
import styles from "./character-archive.module.css";

export function CharacterArchive({
  copy,
  worldTitle,
  locale,
}: {
  copy: HomeCopy["characters"];
  worldTitle: string;
  locale: SiteLocale;
}) {
  return (
    <section aria-labelledby="archive-title">
      <header className={styles.heading}>
        <h1 id="archive-title">{copy.title}</h1>
        <Link href={getSiteLocalizedPath(WORLD_ORIGIN_PATH, locale)}>
          {worldTitle} <ArrowUpRight aria-hidden="true" size={18} />
        </Link>
      </header>
      <ol className={styles.roster}>
        {characterIds.map((id, index) => {
          const profile = canon.entities.characters[id];
          const name = profile.localizedNames[locale];
          const dossier = copy.dossiers[id];
          return (
            <li
              key={id}
              style={
                { "--character-accent": characterAccents[id] } as CSSProperties
              }
            >
              <Link
                href={getSiteLocalizedPath(getCharacterPath(id), locale)}
                className={styles.entry}
              >
                <div className={styles.art}>
                  <div className={styles.portrait}>
                    <Image
                      fill
                      src={profile.images.avatar}
                      alt=""
                      sizes="(max-width: 640px) 52vw, (max-width: 1000px) 26vw, (max-width: 1440px) 18vw, 250px"
                      priority={index === 0}
                    />
                  </div>
                </div>
                <div className={styles.caption}>
                  <div className={styles.index} aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                    {profile.displayName !== name && (
                      <span>{profile.displayName}</span>
                    )}
                  </div>
                  <h2>{name}</h2>
                  <p>
                    {dossier.identity === copy.labels.undisclosed
                      ? dossier.species
                      : dossier.identity}
                  </p>
                </div>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
