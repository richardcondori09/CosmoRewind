# CosmoRewind · COSMOKING

Landing estática (sin backend ni rutas de servidor) — Vite + React 19 + TypeScript + Tailwind CSS v4, con Lenis (scroll suave) y GSAP + ScrollTrigger.

## Ejecutar

```bash
npm install
npm run dev      # desarrollo
npm run build    # typecheck + build de producción
npm run gen:milestones  # regenera src/data/milestones.ts desde src/videos/rutas.txt
npm run fetch:anilist   # one-shot LOCAL: genera src/data/animes.json desde AniList (sin llamadas en runtime)
```

## Arquitectura (Hexagonal ligera + Repository + Composition Root)

```
src/
  config/site.ts                 · datos de marca (único lugar)
  domain/                        · modelo + puertos (interfaces), sin framework
    audio/audio.ts               · AudioState, IAudioUnlocker, reducer
    animes/anime.ts              · AnimeEntry (Real | Placeholder), IAnimeRepository
    rewind/milestone.ts          · Milestone, IMilestoneRepository
    scroll/scroll.ts             · IScrollEngine
  data/milestones.ts             · AUTOGENERADO (no editar a mano)
  data/animes.json + animes.ts   · preset COSMOKING: 18 animes exactos, sin TBD
  infrastructure/                · adaptadores concretos
    audio/WebAudioUnlocker.ts    · desbloqueo WebAudio (autoplay policy)
    animes/StaticAnimeRepository.ts · adapta el catálogo estático al puerto
    rewind/GeneratedMilestoneRepository.ts · adapta data/milestones.ts al puerto
    scroll/LenisScrollEngine.ts  · Lenis ↔ ticker GSAP + ScrollTrigger.update
  state/audio/AudioContext.tsx   · store global: audioUnlocked, muted
  state/pool/PoolContext.tsx     · pool del visitante (localStorage + enlace #pool=)
  state/competition/CompetitionContext.tsx · torneo + tierlist dinámicos desde el pool (fuente del resumen)
  services/anilistClient.ts      · buscador AniList en cliente (debounce en UI, caché 24 h, errores 429 tipados)
  app/providers/AppProviders.tsx · providers + init de Lenis
  hooks/                         · useScrollReveal (GSAP), useCenterFocus (IO), useScrollEngine
  lib/                           · gsap.ts (registro único), cn.ts
  components/                    · ui/ · layout/ · vhs/  (reutilizables)
  features/                      · hero/ · rewind/ · pool/ · brackets/ · tierlist/ · export/ · cta/ · marquee/
tools/parse-milestones.ts       · parser tipado rutas.txt → src/data/milestones.ts
scripts/fetch-anilist.mjs       · one-shot local: AniList GraphQL → src/data/animes.json (nunca en runtime)
  pages/LandingPage.tsx          · composición de secciones
  App.tsx                        · composition root (cablea adaptadores)
```

**SOLID**: la UI depende de puertos (`IAudioUnlocker`, `IMilestoneRepository`, `IScrollEngine`), nunca de Lenis/WebAudio/URLs concretas. Cambiar el origen de clips o el motor de scroll no toca ninguna pantalla (OCP/DIP).

## Recorrido vertical (RewindTimeline)

- **Ingestión**: `tools/parse-milestones.ts` lee las 7 líneas `<Título> CLIP - <url>` de `src/videos/rutas.txt`, valida que sean exactamente 7 `.mp4` y genera `src/data/milestones.ts` con `{ id, index, title, label, videoUrl, posterUrl }` (`posterUrl: ""` — la fuente no aporta posters). `npm run gen:milestones` lo regenera.
- **Foco**: IntersectionObserver (`hooks/useCenterFocus`, banda central −45%/−45%) marca un único hito en foco; GSAP ScrollTrigger anima el progreso del riel (scrub) y la entrada de cada tarjeta.
- **Reproducción**: solo el clip en foco se reproduce. Si `audioUnlocked && !muted`, suena; si no, va muteado y una `AudioFallbackNotice` indica cómo desbloquear. Al salir del foco: pausa, `currentTime = 0` y estado del control manual reseteado. `preload="metadata"` en todos.
- **Fallback**: si una URL de Supabase falla o caduca (`onError`), `VideoStage` muestra un aviso limpio con botón de reintento (remonta el `<video>`). Cada escenario tiene un control mínimo accesible (play/pause con `aria-label`/`aria-pressed`).

## Catálogo de animes (AniList, one-shot)

`npm run fetch:anilist` consulta AniList una sola vez en local y guarda `src/data/animes.json` con las **18 entradas exactas** del preset (sin TBD; `TOTAL_ENTRIES = 18` en el script). Cada entrada: `{ id, titleRomaji, titleEnglish, coverImage, seasonInfo: { season, seasonYear, label }, opening: null, ending: null, placeholder: false }` — `opening`/`ending` quedan como slots vacíos para rellenar a mano. En la app, el consumo tipado va por `data/animes.ts` + `domain/animes/anime.ts`; la búsqueda en cliente (bajo demanda) vive en `services/anilistClient.ts`.

## Openings/Endings (torneo mundial + YouTube)

Los torneos de Opening/Ending NO usan API: consumen `src/data/anisongs.json`. **Openings: 42 entradas cargadas** con enlace de YouTube (de ellas entran 32 al azar en cada sorteo/re-roll). Endings: los **42 seleccionados ya están cargados** con su enlace (de ellos entran 32 al azar por sorteo, igual que en openings). Vista de test en `#test-links` (acceso discreto en el footer con la clave «rata»): lista todos los OP/ED con reproductor para detectar bloqueos regionales y reemplazarlos en el JSON. Para editar/añadir en cualquier tipo: pega la URL en `youtubeUrl` (y el título/artista en `songTitle`); para OP 2/3… añade filas con `id` único (`<animeId>-opening-2`…), su `label` (`"OP 2"`) y enlace. El cuadro es **fijo de 32** (16avos → octavos → cuartos → semis → final) con conectores: si pasas de 32 entradas, las sobrantes quedan fuera al azar (indicadas bajo el bracket); si aún no llegas a 32 (p. ej. endings), los huecos se rellenan con slots TBD que se auto-resuelven a favor del rival. Flujo: bracket siempre abierto; clic en un enfrentamiento abre la ventana de duelo, la miniatura abre el vídeo en flotante y el check avanza al instante (sin pre-confirmación).

## Rewind secuencial

«Empezar Rewind» (hero) desbloquea el audio y reproduce los 7 clips en orden con sonido, avanzando solo al siguiente al terminar cada uno (con scroll suave y animación). Al terminar el séptimo, la secuencia y el sonido se cortan (`rewindFinished`, mute forzado): el botón flotante solo mutear/desmutear a la fuerza, sin reanudar la cinta. Sin secuencia activa, cada clip suena en foco y se detiene al salir (comportamiento clásico).

## Pool personalizado (sin backend)

Los pools son **independientes por sección**: el del Torneo (x animes) y el de la Tierlist (y animes) guardan en claves separadas de `localStorage` y cada vista abre su propio editor («Edición de pool» del Torneo edita el del torneo; el de la Tierlist, el suyo). La tierlist es **solo de animes** (sin selector de categoría). Presets: torneo = 16 exactos (sin The Fragrant Flower ni Rent-a-Girlfriend); tierlist = los 18 de `animes.json`. Se quita/añade con el buscador AniList (`services/anilistClient.ts`: debounce 450 ms, caché 24 h, 429 tipado), se restaura con un botón y se comparte **importando/exportando un JSON** (`cosmoking-pool.json`). Al cambiar IDs se reconstruyen brackets (N genérico con byes) y se podan asignaciones huérfanas; los tiers son renombrables y añadibles/borrables hasta 8. (El antiguo enlace `#pool=` sigue leyéndose si alguien lo abre.)

## Resumen descargable (PNG)

Los botones «Resumen PNG» son **individuales por sección** (torneo anime, torneo openings, torneo endings o tierlist): abren `features/export/ShareSummaryModal` con su variante y rasterizan `ShareSummaryCard` con `html-to-image` descargando `cosmoking-resumen-<variante>.png` — solo el ganador de esa sección o solo su acomodo, nunca mezclas incompletas. La tarjeta capturable usa solo estilos inline hex/rgba (sin clases Tailwind oklch, filtros ni blur que rastericen a negro) y reintenta sin portadas si la CDN bloquea por CORS. El modal se carga con `lazy()` (chunk separado) y es usable en anchos estrechos. Nota: el bundle sí contiene el cliente de búsqueda AniList (`graphql.anilist.co`, solo bajo demanda del buscador) y ningún ruta de servidor `/api/`.

## Audio

- **«Empezar Rewind»** (hero) ejecuta el gesto que desbloquea el audio del navegador: `audioUnlocked = true` y sonido activado; el clip en foco de la timeline reproduce entonces con audio.
- **Botón flotante** inferior derecho: mute/unmute global. Si aún no se ha desbloqueado, activarlo también lo desbloquea.

## Estética

Modo oscuro VHS/CRT **sutil**: las scanlines aparecen únicamente en la transición fugaz al pulsar «Empezar Rewind» (`components/vhs/RewindOverlay`), nunca de forma permanente. Paleta en `src/index.css` (`@theme` de Tailwind): índigo noche `#0b0b1e`, negro mate `#0a0a0f`, púrpura espacial `#7c3aed`, turquesa `#2ec4b6`, lavanda `#c4b5fd`, blanco roto `#f2f0e9`. Tipografías: Space Grotesk (titulares), Inter (texto), JetBrains Mono (etiquetas tipo cinta).

> Nota: los tokens firmados de Supabase caducan (ver `src/videos/rutas.txt`); al renovarlos, editar solo `rutas.txt` y ejecutar `npm run gen:milestones`. Los enlaces sociales están en `src/config/site.ts`. La antigua galería (`features/clips`) fue sustituida por `features/rewind/RewindTimeline`.
