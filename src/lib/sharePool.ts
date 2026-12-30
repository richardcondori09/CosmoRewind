import type { PoolItem } from '@/domain/animes/pool';
import type { TierDefinition } from '@/domain/animes/competition';

/**
 * Código/enlace de pool: JSON compacto en base64url dentro del hash (#pool=…).
 * Lleva los IDs del preset en orden, los items personalizados completos,
 * las ediciones de metadatos y las definiciones de tiers (id+label).
 * Sin backend: quien abre el enlace reconstruye la misma selección.
 */
export interface PoolSharePayload {
  v: 1;
  ids: number[];
  custom: PoolItem[];
  edits: Record<number, { opening: string | null; ending: string | null; note: string }>;
  tiers: { id: string; label: string }[];
}

const HASH_PREFIX = '#pool=';

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(code: string): string {
  const base64 = code.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodePoolShare(
  items: readonly PoolItem[],
  presetUids: ReadonlySet<string>,
  tiers: readonly TierDefinition[],
): string {
  const custom: PoolItem[] = [];
  const ids: number[] = [];
  const edits: PoolSharePayload['edits'] = {};

  for (const item of items) {
    if (item.anilistId !== null && !presetUids.has(item.uid)) custom.push(item);
    else if (item.anilistId !== null) ids.push(item.anilistId);
    else custom.push(item);

    if (
      item.anilistId !== null &&
      (item.opening !== null || item.ending !== null || item.note !== '')
    ) {
      edits[item.anilistId] = { opening: item.opening, ending: item.ending, note: item.note };
    }
  }

  const payload: PoolSharePayload = {
    v: 1,
    ids,
    custom,
    edits,
    tiers: tiers.map((t) => ({ id: t.id, label: t.label })),
  };
  return toBase64Url(JSON.stringify(payload));
}

export function buildPoolShareUrl(code: string): string {
  const { origin, pathname } = window.location;
  return `${origin}${pathname}${HASH_PREFIX}${code}`;
}

export function parsePoolShareFromHash(hash: string): PoolSharePayload | null {
  if (!hash.startsWith(HASH_PREFIX)) return null;
  try {
    const parsed = JSON.parse(fromBase64Url(hash.slice(HASH_PREFIX.length))) as PoolSharePayload;
    if (parsed.v !== 1 || !Array.isArray(parsed.ids) || !Array.isArray(parsed.custom)) return null;
    return parsed;
  } catch {
    return null;
  }
}

/** Reconstruye el pool desde un payload (preset por ids + custom + edits). */
export function poolItemsFromShare(
  payload: PoolSharePayload,
  preset: readonly PoolItem[],
): PoolItem[] {
  const byId = new Map<number, PoolItem>(
    preset.filter((p) => p.anilistId !== null).map((p) => [p.anilistId as number, p]),
  );
  const items: PoolItem[] = [];

  for (const id of payload.ids) {
    const base = byId.get(id);
    if (!base) continue;
    const edit = payload.edits[id];
    items.push(edit ? { ...base, opening: edit.opening, ending: edit.ending, note: edit.note } : { ...base });
  }
  for (const item of payload.custom) {
    if (!items.some((i) => i.uid === item.uid)) items.push(item);
  }
  return items;
}
