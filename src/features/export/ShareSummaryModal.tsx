import { toPng } from 'html-to-image';
import { createPortal } from 'react-dom';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, LoaderCircle, TriangleAlert, X } from 'lucide-react';
import { useCompetition } from '@/state/competition/CompetitionContext';
import { Button } from '@/components/ui/Button';
import { exactRoundLabel, resolveSlot } from '@/domain/brackets/bracket';
import { useDragScroll } from '@/lib/useDragScroll';
import {
  ShareSummaryCard,
  type SummaryBracketRound,
  type TierGroup,
} from './ShareSummaryCard';
import { REAL_ANIMES } from '@/data/animes';
import { ANISONG_ENTRIES, youtubeVideoId } from '@/data/anisongs';

/** Cada resumen es individual: torneo anime / openings / endings / tierlist. */
export type ExportVariant = 'anime' | 'opening' | 'ending' | 'tierlist';

/**
 * Modal de exportación: rasteriza ShareSummaryCard a PNG con html-to-image
 * y lo descarga, SOLO con la sección elegida (nada de resúmenes mezclados
 * incompletos). Sin red propia más allá de los assets ya cargados de la
 * página (portadas del catálogo estático; si CORS fallase, reintenta sin ellas).
 */
export function ShareSummaryModal({
  open,
  onClose,
  variant,
}: {
  open: boolean;
  onClose: () => void;
  variant: ExportVariant;
}) {
  const {
    strategies,
    getChampion,
    getAnisongChampion,
    getAnisongBracket,
    tierItems,
    getTierAssignments,
    tiers,
  } = useCompetition();
  const cardRef = useRef<HTMLDivElement>(null);
  const dragScroll = useDragScroll<HTMLDivElement>();
  const [busy, setBusy] = useState(false);
  const [hideImages, setHideImages] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [coverDataUrl, setCoverDataUrl] = useState<string | null>(null);

  const strategyLabel = (id: string): string =>
    strategies.find((s) => s.id === id)?.label ?? id;

  const isTierlist = variant === 'tierlist';
  const winnerCategoryLabel = isTierlist ? '' : strategyLabel(variant);

  const { winner, tierGroups, poolNames, bracketRounds } = useMemo(() => {
    const assignments = getTierAssignments('anime');
    const items = tierItems;
    const groups: TierGroup[] = tiers.map((tier) => ({
      tierId: tier.id,
      label: tier.label,
      hex: tier.hex,
      names: items.filter((i) => assignments[i.id] === tier.id).map((i) => i.title),
    }));
    // Bracket COMPLETO para el resumen de OP/ED (con el camino del ganador).
    let bracketRounds: SummaryBracketRound[] | undefined;
    if (!isTierlist && variant !== 'anime') {
      const bracket = getAnisongBracket(variant);
      if (bracket) {
        bracketRounds = bracket.rounds.map((round) => ({
          label: exactRoundLabel(round.length),
          matches: round.map((match) => {
            const a = resolveSlot(match.slots[0], bracket);
            const b = resolveSlot(match.slots[1], bracket);
            const labelOf = (item: typeof a): string =>
              item ? `${item.subtitle} · ${item.title}` : 'Por definir';
            const winnerItem = match.winnerId
              ? [a, b].find((i) => i?.id === match.winnerId) ?? null
              : null;
            return {
              a: labelOf(a),
              b: labelOf(b),
              winner: winnerItem ? `${winnerItem.subtitle} · ${winnerItem.title}` : null,
            };
          }),
        }));
      }
    }

    return {
      winner: isTierlist
        ? null
        : variant === 'anime'
          ? getChampion('anime')
          : getAnisongChampion(variant),
      tierGroups: groups,
      poolNames: items.filter((i) => !assignments[i.id]).map((i) => i.title),
      bracketRounds,
    };
  }, [variant, isTierlist, getChampion, getAnisongChampion, getAnisongBracket, tierItems, getTierAssignments, tiers]);

  // Portada del ganador como dataURL: html-to-image la incrusta sin red
  // (el <img> remoto con crossOrigin era lo que dejaba el hueco/inicial).
  // Fuente: la imagen del propio ítem, la portada del PRESET global (no del
  // pool del torneo, del que el ganador de anisongs es independiente) y,
  // como respaldo, la miniatura de YouTube del anisong ganador.
  const winnerEntry = winner
    ? ANISONG_ENTRIES.find((e) => `anisong-${e.id}` === winner.id)
    : undefined;
  const winnerVideoId = youtubeVideoId(winnerEntry?.youtubeUrl ?? null);
  const coverCandidates = [
    winner?.imageUrl,
    winner ? REAL_ANIMES.find((a) => a.id === winner.animeId)?.coverImage : undefined,
    winnerVideoId ? `https://img.youtube.com/vi/${winnerVideoId}/mqdefault.jpg` : undefined,
  ].filter((u): u is string => Boolean(u));

  useEffect(() => {
    if (!open || coverCandidates.length === 0) {
      setCoverDataUrl(null);
      return;
    }
    let cancelled = false;
    const toDataUrl = async (url: string): Promise<string> => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`cover ${res.status}`);
      const blob = await res.blob();
      return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error('cover'));
        reader.readAsDataURL(blob);
      });
    };
    (async () => {
      for (const url of coverCandidates) {
        try {
          const dataUrl = await toDataUrl(url);
          if (!cancelled) setCoverDataUrl(dataUrl);
          return;
        } catch {
          /* siguiente candidato */
        }
      }
      if (!cancelled) setCoverDataUrl(null);
    })();
    return () => {
      cancelled = true;
    };
    // coverCandidates cambia de identidad en cada render: depende de sus URLs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, coverCandidates.join('|'), winner?.id]);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setHideImages(false);
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const download = async (): Promise<void> => {
    const node = cardRef.current;
    if (!node || busy) return;
    setBusy(true);
    setError(null);
    const options = { pixelRatio: 2, backgroundColor: '#0B0B1E', cacheBust: false } as const;
    try {
      let dataUrl: string;
      try {
        dataUrl = await toPng(node, options);
      } catch {
        // Reintento sin portadas (posible bloqueo CORS de la CDN de imágenes).
        setHideImages(true);
        await new Promise((r) => setTimeout(r, 80));
        dataUrl = await toPng(node, options);
      }
      const link = document.createElement('a');
      link.download = `cosmoking-resumen-${variant}.png`;
      link.href = dataUrl;
      link.click();
    } catch {
      setError('No se pudo generar el PNG. Prueba de nuevo o desde un navegador de escritorio.');
    } finally {
      setBusy(false);
    }
  };

  // Portal a <body> (mismo motivo que en el resto de modales: ancestros
  // con transform de GSAP desplazarían el `fixed` fuera de la pantalla).
  return createPortal(
    <div
      ref={dragScroll.ref}
      role="dialog"
      aria-modal="true"
      aria-label="Resumen descargable COSMOKING"
      className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-night-950/85 p-4 backdrop-blur-sm sm:p-6"
      onMouseDown={dragScroll.onMouseDown}
      onClick={() => {
        if (!dragScroll.didDrag()) onClose();
      }}
    >
      <div className="my-auto w-full max-w-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <p className="font-mono text-[11px] tracking-[0.3em] text-lav-300 uppercase">
            Resumen · {isTierlist ? 'Tierlist · Anime del Año' : winnerCategoryLabel}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar resumen"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 text-pearl-100 transition-colors hover:border-turq-400/60 hover:text-turq-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-turq-400/70"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        <ShareSummaryCard
          ref={cardRef}
          winner={winner}
          winnerCategoryLabel={winnerCategoryLabel}
          tierCategoryLabel="Anime del Año"
          tierGroups={tierGroups}
          poolNames={poolNames}
          hideImages={hideImages}
          showWinner={!isTierlist}
          showTiers={isTierlist}
          bracketRounds={bracketRounds}
          coverSrc={coverDataUrl}
        />

        {error && (
          <p role="alert" className="mt-4 flex items-center gap-2 text-sm text-lav-300">
            <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden /> {error}
          </p>
        )}

        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Button onClick={() => void download()} disabled={busy}>
            {busy ? (
              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <Camera className="h-4 w-4" aria-hidden />
            )}
            {busy ? 'Generando…' : 'Descargar PNG'}
          </Button>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cerrar
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default ShareSummaryModal;
