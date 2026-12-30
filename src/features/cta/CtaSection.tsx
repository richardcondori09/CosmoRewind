import { Music2, Twitch } from 'lucide-react';
import { site } from '@/config/site';
import { Button } from '@/components/ui/Button';
import profilePic from '@/img/cosmoprofile.webp';

/** CTA final + enlaces sociales (configurados en config/site.ts). */
export function CtaSection() {

  return (
    <section id="unete" className="relative overflow-hidden py-24 sm:py-32">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(124,58,237,0.18),transparent_65%)]"
      />
      <div className="relative mx-auto max-w-3xl px-5 text-center sm:px-8" data-reveal>
        <p className="font-mono text-[11px] tracking-[0.4em] text-turq-300 uppercase">
          Fin de la cinta · Cara B
        </p>
        <h2 className="mt-5 font-display text-4xl font-bold tracking-tight text-pearl-100 sm:text-5xl">
          La<span className="text-space-400"> próxima </span>escena es contigo
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-pearl-400">
          Síguenos en directo y no te pierdas el próximo volumen del rewind.
        </p>

        <div className="mt-9 flex justify-center">
          <img
            src={profilePic}
            alt={`Foto de perfil de ${site.streamer}`}
            width={112}
            height={112}
            loading="lazy"
            className="h-28 w-28 rounded-full border-2 border-turq-400/50 object-cover shadow-[0_0_28px_rgba(46,196,182,0.35)]"
          />
        </div>

        <div className="mt-7 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <a href={site.socials.twitch} target="_blank" rel="noreferrer">
            <Button size="lg" className="w-full sm:w-auto">
              <Twitch className="h-5 w-5" aria-hidden /> Seguir en Twitch
            </Button>
          </a>
          <a href={site.socials.tiktok} target="_blank" rel="noreferrer">
            <Button size="lg" variant="ghost" className="w-full sm:w-auto">
              <Music2 className="h-5 w-5" aria-hidden /> Seguir en TikTok
            </Button>
          </a>
        </div>
      </div>
    </section>
  );
}
