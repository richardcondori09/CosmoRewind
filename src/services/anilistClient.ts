/**
 * Cliente AniList GraphQL (SOLO bajo demanda del usuario en el buscador;
 * nunca en el render inicial). Protección: caché en memoria + localStorage
 * (TTL 24 h, máx. 20 consultas), deduplicación de peticiones en vuelo y
 * errores tipados (429 con reintento sugerido, red, HTTP) para la UI.
 */
export interface AniListSearchResult {
  anilistId: number;
  titleRomaji: string;
  titleEnglish: string | null;
  coverImage: string | null;
  season: string | null;
  seasonYear: number | null;
}

export type AniListErrorKind = 'rate-limit' | 'network' | 'http' | 'invalid';

export class AniListClientError extends Error {
  readonly kind: AniListErrorKind;
  readonly retryAfterMs: number | null;

  constructor(kind: AniListErrorKind, message: string, retryAfterMs: number | null = null) {
    super(message);
    this.name = 'AniListClientError';
    this.kind = kind;
    this.retryAfterMs = retryAfterMs;
  }
}

interface CacheEntry {
  ts: number;
  results: AniListSearchResult[];
}

const API_URL = 'https://graphql.anilist.co';
const CACHE_KEY = 'cosmorewind:anilist-cache:v1';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const CACHE_MAX = 20;

const QUERY = /* GraphQL */ `
  query ($search: String, $page: Int, $perPage: Int) {
    Page(page: $page, perPage: $perPage) {
      media(search: $search, type: ANIME, sort: POPULARITY_DESC) {
        id
        title { romaji english }
        coverImage { extraLarge }
        season
        seasonYear
      }
    }
  }
`;

interface AniListResponse {
  data?: {
    Page?: { media?: Array<Record<string, unknown> | null> | null };
  };
}

function toResult(raw: Record<string, unknown>): AniListSearchResult | null {
  const id = raw.id;
  const title = (raw.title ?? {}) as { romaji?: unknown; english?: unknown };
  const cover = (raw.coverImage ?? {}) as { extraLarge?: unknown };
  if (typeof id !== 'number' || typeof title.romaji !== 'string') return null;
  return {
    anilistId: id,
    titleRomaji: title.romaji,
    titleEnglish: typeof title.english === 'string' ? title.english : null,
    coverImage: typeof cover.extraLarge === 'string' && cover.extraLarge.startsWith('http') ? cover.extraLarge : null,
    season: typeof raw.season === 'string' ? raw.season : null,
    seasonYear: typeof raw.seasonYear === 'number' ? raw.seasonYear : null,
  };
}

export class AniListClient {
  private memory = new Map<string, CacheEntry>();
  private inflight = new Map<string, Promise<AniListSearchResult[]>>();

  constructor(
    private readonly fetchFn: typeof fetch = (...args) => fetch(...args),
  ) {}

  /** Busca animes por título. Consulta vacía → []. Lanza AniListClientError. */
  async search(query: string): Promise<AniListSearchResult[]> {
    const key = query.trim().toLowerCase();
    if (!key) return [];

    const cached = this.readCache(key);
    if (cached) return cached;

    const pending = this.inflight.get(key);
    if (pending) return pending;

    const request = this.fetchResults(key)
      .then((results) => {
        this.writeCache(key, results);
        return results;
      })
      .finally(() => this.inflight.delete(key));
    this.inflight.set(key, request);
    return request;
  }

  private async fetchResults(query: string): Promise<AniListSearchResult[]> {
    let res: Response;
    try {
      res = await this.fetchFn(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ query: QUERY, variables: { search: query, page: 1, perPage: 8 } }),
      });
    } catch {
      throw new AniListClientError('network', 'Sin conexión con AniList. Revisa tu red e inténtalo de nuevo.');
    }

    if (res.status === 429) {
      const secs = Number(res.headers.get('retry-after') ?? 60);
      throw new AniListClientError(
        'rate-limit',
        'AniList está limitando las búsquedas (429). Espera un momento antes de seguir.',
        Math.max(1, secs) * 1000,
      );
    }
    if (!res.ok) {
      throw new AniListClientError('http', `AniList respondió HTTP ${res.status}.`);
    }

    let json: AniListResponse;
    try {
      json = (await res.json()) as AniListResponse;
    } catch {
      throw new AniListClientError('invalid', 'Respuesta no válida de AniList.');
    }

    const media = json.data?.Page?.media ?? [];
    return media
      .filter((m): m is Record<string, unknown> => typeof m === 'object' && m !== null)
      .map(toResult)
      .filter((r): r is AniListSearchResult => r !== null);
  }

  private readCache(key: string): AniListSearchResult[] | null {
    const hit = this.memory.get(key);
    if (hit && Date.now() - hit.ts < CACHE_TTL_MS) return hit.results;

    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      const store = JSON.parse(raw) as Record<string, CacheEntry>;
      const entry = store[key];
      if (entry && Date.now() - entry.ts < CACHE_TTL_MS) {
        this.memory.set(key, entry);
        return entry.results;
      }
    } catch {
      /* localStorage no disponible: se ignora y se sigue en memoria */
    }
    return null;
  }

  private writeCache(key: string, results: AniListSearchResult[]): void {
    this.memory.set(key, { ts: Date.now(), results });
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      const store = (raw ? (JSON.parse(raw) as Record<string, CacheEntry>) : {}) as Record<string, CacheEntry>;
      store[key] = { ts: Date.now(), results };
      const keys = Object.keys(store).sort((a, b) => store[a].ts - store[b].ts);
      while (keys.length > CACHE_MAX) {
        const oldest = keys.shift();
        if (oldest) delete store[oldest];
      }
      localStorage.setItem(CACHE_KEY, JSON.stringify(store));
    } catch {
      /* cuota llena/privado: la caché en memoria sigue funcionando */
    }
  }
}
