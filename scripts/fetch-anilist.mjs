#!/usr/bin/env node
/**
 * Script one-shot (LOCAL, nunca en runtime): consulta AniList GraphQL
 * y genera `src/data/animes.json`. La app solo lee ese JSON estático;
 * aquí no hay ninguna llamada de red en tiempo de ejecución.
 *
 * Uso:  npm run fetch:anilist
 *
 * Esquema de salida (18 entradas exactas = preset COSMOKING, sin TBD):
 *   { id, titleRomaji, titleEnglish, coverImage,
 *     seasonInfo: { season, seasonYear, label } | null,
 *     opening: string | null, ending: string | null, placeholder: boolean }
 * `opening`/`ending` nacen como slots vacíos (null) para completar a mano.
 * Si el streamer añade títulos, se añaden a TITLES: los TBD sobrantes
 * se reducen solos hasta completar TOTAL_ENTRIES, sin tocar el resto.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const TOTAL_ENTRIES = 18; // ← preset COSMOKING: exactamente los 18 títulos de TITLES
const API_URL = 'https://graphql.anilist.co';
const DELAY_MS = 350; // cortesía con el rate-limit de AniList (~90 req/min)
const MAX_RETRIES = 3;

/** `search`: título base que se consulta. `seasonLabel`: etiqueta si difiere de la 1ª temporada. */
const TITLES = [
  { search: 'Re:ZERO -Starting Life in Another World-' },
  { search: 'Tsukimichi -Moonlit Fantasy-' },
  { search: 'ERASED' },
  { search: 'Mushoku Tensei: Jobless Reincarnation' },
  { search: 'Oshi no Ko' },
  { search: 'Solo Leveling' },
  { search: 'Horimiya' },
  { search: 'Classroom of the Elite' },
  { search: 'Black Clover', seasonLabel: 'Season 1' },
  { search: 'The Eminence in Shadow' },
  { search: 'The 100 Girlfriends Who Really, Really, Really, Really, Really Love You' },
  { search: 'Alya Sometimes Hides Her Feelings in Russian' },
  { search: 'The Quintessential Quintuplets' },
  { search: 'Akame ga Kill!' },
  { search: 'The Fragrant Flower Blooms with Dignity' },
  { search: 'Blue Lock' },
  { search: 'The Apothecary Diaries', seasonLabel: 'Seasons 1 & 2' },
  { search: 'Rent-a-Girlfriend', seasonLabel: 'Season 1' },
];

const QUERY = /* GraphQL */ `
  query ($search: String) {
    Media(search: $search, type: ANIME, sort: POPULARITY_DESC) {
      id
      title { romaji english }
      coverImage { extraLarge }
      season
      seasonYear
    }
  }
`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchAnime(search, attempt = 1) {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query: QUERY, variables: { search } }),
  });

  if (res.status === 429 && attempt <= MAX_RETRIES) {
    const wait = Number(res.headers.get('retry-after') ?? 2) * 1000;
    console.warn(`  ⏳ 429 en "${search}", reintentando en ${wait} ms…`);
    await sleep(wait);
    return fetchAnime(search, attempt + 1);
  }
  if (!res.ok) throw new Error(`AniList HTTP ${res.status} para "${search}"`);

  const json = await res.json();
  return json?.data?.Media ?? null;
}

function toEntry(media, seasonLabel) {
  return {
    id: media.id,
    titleRomaji: media.title?.romaji ?? null,
    titleEnglish: media.title?.english ?? null,
    coverImage: media.coverImage?.extraLarge ?? null,
    seasonInfo: {
      season: media.season ?? null,
      seasonYear: media.seasonYear ?? null,
      label: seasonLabel ?? 'Season 1',
    },
    opening: null, // slot para rellenar a mano
    ending: null, //  slot para rellenar a mano
    placeholder: false,
  };
}

const placeholderEntry = () => ({
  id: null,
  titleRomaji: 'TBD',
  titleEnglish: 'TBD',
  coverImage: null,
  seasonInfo: null,
  opening: null,
  ending: null,
  placeholder: true,
});

async function main() {
  if (TITLES.length > TOTAL_ENTRIES) {
    throw new Error(`TITLES (${TITLES.length}) supera TOTAL_ENTRIES (${TOTAL_ENTRIES}); sube la constante o recorta la lista.`);
  }

  const entries = [];
  const failures = [];

  for (const [i, { search, seasonLabel }] of TITLES.entries()) {
    process.stdout.write(`[${i + 1}/${TOTAL_ENTRIES}] ${search} … `);
    try {
      const media = await fetchAnime(search);
      if (!media) throw new Error('sin resultados');
      entries.push(toEntry(media, seasonLabel));
      console.log(`#${media.id} ${media.title?.romaji ?? search}`);
    } catch (err) {
      failures.push(search);
      entries.push(placeholderEntry());
      console.log(`✗ ${err.message}`);
    }
    await sleep(DELAY_MS);
  }

  // Relleno TBD hasta TOTAL_ENTRIES (si añades títulos a TITLES, se reduce solo).
  while (entries.length < TOTAL_ENTRIES) entries.push(placeholderEntry());

  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const targetPath = resolve(root, 'src/data/animes.json');
  mkdirSync(dirname(targetPath), { recursive: true });
  writeFileSync(targetPath, `${JSON.stringify(entries, null, 2)}\n`, 'utf8');

  const tbd = entries.filter((e) => e.placeholder).length;
  console.log(`\n✓ ${entries.length - tbd} animes + ${tbd} TBD -> src/data/animes.json`);
  if (failures.length) {
    console.error(`✗ Fallaron ${failures.length}: ${failures.join(' | ')} (marcados placeholder)`);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('✗', err.message);
  process.exitCode = 1;
});
