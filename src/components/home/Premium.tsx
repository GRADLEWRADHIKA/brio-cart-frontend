import { useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Apple, ArrowRight, Pause, Play } from 'lucide-react';
import { SECTION_SLUGS, type Section } from '@shared/core';
import { catalogApi } from '@/api/endpoints';
import { ProductGrid } from '@/components/products/ProductCard';
import { usePreferenceParams, useShopperLocation } from '@/hooks/useShopper';
import { useCategories } from '@/hooks/useStoreInfo';
import { cn } from '@/utils';
import { FreshAreas } from './FrontPage';
import { DeliveryAreas } from './Redesign';

export const prefersReducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------- Scroll reveal ---------------- */
/** Fades its content up the first time it scrolls into view. `i` staggers neighbours. */
export function Reveal({ as: Tag = 'div', i = 0, className, children }: { as?: ElementType; i?: number; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setSeen(true), { rootMargin: '0px 0px -8% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);
  return (
    <Tag ref={ref} className={cn('reveal', seen && 'is-in', className)} style={{ '--i': i } as CSSProperties}>
      {children}
    </Tag>
  );
}

/** Small gold ornament + label, then a large serif title. */
export function PremiumTitle({ id, eyebrow, title, text, center, light, action }: { id?: string; eyebrow: string; title: string; text?: string; center?: boolean; light?: boolean; action?: ReactNode }) {
  return (
    <Reveal className={cn('mb-7 flex flex-wrap items-end justify-between gap-4 sm:mb-9', center && 'justify-center text-center')}>
      <div>
        <p className={cn('eyebrow', light ? 'text-lime-300' : 'text-leaf-600')}>
          <span aria-hidden className="h-px w-8 bg-current" />
          <span aria-hidden className="size-1.5 rotate-45 bg-current" />
          {eyebrow}
          {center && <span aria-hidden className="size-1.5 rotate-45 bg-current" />}
          {center && <span aria-hidden className="h-px w-8 bg-current" />}
        </p>
        <h2 id={id} className={cn('mt-3 text-balance font-display text-[2rem] font-medium leading-[1.08] sm:text-[2.9rem]', light ? 'text-ivory-50' : 'text-forest-900')}>
          {title}
        </h2>
        {text && <p className={cn('mt-2 max-w-xl text-[0.95rem]', light ? 'text-ivory-50/75' : 'text-charcoal-700')}>{text}</p>}
      </div>
      {action}
    </Reveal>
  );
}

/* ---------------- Films ---------------- */
/**
 * Silent looping film. Downloads only near the screen, plays only while visible, and never starts by itself
 * for people who prefer less motion or save data. The button pauses it; `plain` leaves the button out (the
 * client wants none on the 3D picture, which is decoration).
 */
export function LoopFilm({ src, poster, label, className, eager, plain }: { src: string; poster: string; label: string; className?: string; eager?: boolean; plain?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [near, setNear] = useState(false);
  const stopped = useRef<boolean | null>(null);
  if (stopped.current === null) {
    stopped.current = prefersReducedMotion() || !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  }
  useEffect(() => {
    const v = ref.current;
    if (!v || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          setNear(true);
          if (!stopped.current) void v.play().catch(() => undefined);
        } else v.pause();
      },
      { threshold: 0.15 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (near && !stopped.current) void ref.current?.play().catch(() => undefined);
  }, [near]);
  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    stopped.current = !v.paused;
    if (v.paused) {
      setNear(true);
      void v.play().catch(() => undefined);
    } else v.pause();
  };
  return (
    <>
      <video
        ref={ref}
        className={className}
        src={near ? src : undefined}
        poster={poster}
        muted
        loop
        playsInline
        preload={eager ? 'auto' : 'none'}
        aria-hidden
        tabIndex={-1}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      {!plain && <button
        type="button"
        onClick={toggle}
        aria-label={`${playing ? 'Pause' : 'Play'} video: ${label}`}
        className="absolute right-3 top-3 z-20 grid size-10 place-items-center rounded-full border border-white/35 bg-forest-950/45 text-white backdrop-blur transition hover:bg-forest-950/70"
      >
        {playing ? <Pause className="size-4" fill="currentColor" /> : <Play className="ml-0.5 size-4" fill="currentColor" />}
      </button>}
    </>
  );
}

/** Stock footage (Mixkit Free License, commercial use allowed). Swap for Brio Cart's own films when they are shot. */
const FILMS = [
  { key: 'melt', title: 'Handmade chocolates', text: 'Smooth, glossy, melt-in-mouth.', slugs: ['handmade-chocolates', 'handmade'] },
  { key: 'bars', title: 'Bars & bites', text: 'Dark, milk and everything between.', slugs: ['chocolate-bars', 'chocolate-bites', 'handmade'] },
  { key: 'atta', title: 'Atta, besan & premixes', text: 'The start of every good roti.', slugs: ['atta-premix', 'grocery'] },
  { key: 'pack', title: 'Packed for all India', text: 'Boxed with care, sent to your door.', slugs: [] },
];

export function PressPlay() {
  const { data: categories } = useCategories();
  const has = (slug: string) => categories?.some((c) => c.slug === slug);
  return (
    <section className="mt-16 bg-forest-900 py-14 sm:mt-20 sm:py-20" aria-labelledby="films-h">
      <div className="container-page">
        <PremiumTitle id="films-h" light eyebrow="Press play" title="Good food, up close" />
        <ul className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 sm:mx-0 sm:px-0 lg:grid lg:grid-cols-4 lg:gap-5">
          {FILMS.map((f, i) => {
            const slug = f.slugs.find(has);
            return (
              <Reveal as="li" key={f.key} i={i} className="w-[72%] shrink-0 snap-center sm:w-[42%] lg:w-auto">
                <article className="group relative aspect-[3/4] overflow-hidden rounded-[1.75rem] bg-forest-950 ring-1 ring-lime-300/25 transition duration-500 hover:ring-lime-300/70">
                  <LoopFilm src={`/media/film-${f.key}.mp4`} poster={`/media/film-${f.key}.webp`} label={f.title} className="absolute inset-0 size-full object-cover transition-transform duration-[1.4s] ease-out-expo group-hover:scale-[1.07]" />
                  <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-forest-950 via-forest-950/35 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 z-10 p-5 text-ivory-50">
                    <h3 className="font-display text-2xl font-medium leading-tight">{f.title}</h3>
                    <p className="mt-1 text-sm text-ivory-50/85">{f.text}</p>
                    <Link to={slug ? `/shop?category=${slug}` : '/shop'} className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-lime-300 transition-all hover:gap-3">
                      Shop now <ArrowRight className="size-4" />
                    </Link>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </ul>
        <p className="mt-5 text-xs text-ivory-50/60">Videos are for illustration.</p>
      </div>
    </section>
  );
}

/* ---------------- Section switch: vegetables appear only when Fresh is pressed ---------------- */
const AISLES: Array<{ section: Section; label: string; hint: string; art: string | null }> = [
  { section: 'HANDMADE', label: 'Handmade', hint: 'Chocolates & gifts', art: '/media/p-truffle.webp' },
  { section: 'GROCERY', label: 'Grocery', hint: 'Masala, atta, laddu', art: '/media/p-laddu.webp' },
  { section: 'FRESH', label: 'Fresh', hint: 'Fruits, vegetables, dairy', art: null },
];

export function AisleSwitch() {
  // Handmade first, always: Fresh is never opened for the shopper, only by them.
  const [open, setOpen] = useState<Section>('HANDMADE');
  const aisle = AISLES.find((a) => a.section === open)!;
  const slug = SECTION_SLUGS[open];
  const { params } = useShopperLocation();
  const prefs = usePreferenceParams();
  const ctx = { ...params, ...prefs };
  const q = useQuery({
    queryKey: ['aisle', open, ctx],
    // Grocery and Handmade include products still waiting for a price (shown as "Price coming soon").
    queryFn: () => catalogApi.products({ category: slug, inStock: open === 'FRESH', pageSize: 10, ...ctx }),
  });
  return (
    <section className="container-page pt-16 sm:pt-20" aria-labelledby="aisle-h">
      <PremiumTitle id="aisle-h" center eyebrow="Pick your aisle" title="What are you craving today?" />
      <div className="mx-auto mb-8 grid max-w-2xl grid-cols-3 gap-1.5 rounded-[1.75rem] border border-line bg-white p-1.5 shadow-soft" role="group" aria-label="Choose a section" data-testid="aisle-switch">
        {AISLES.map((a) => {
          const on = a.section === open;
          return (
            <button
              key={a.section}
              type="button"
              aria-pressed={on}
              onClick={() => setOpen(a.section)}
              className={cn(
                'flex items-center justify-center gap-2 rounded-[1.4rem] px-2 py-2.5 transition-all duration-500 ease-out-expo sm:gap-3 sm:py-3',
                on ? 'bg-kumkum-700 text-ivory-50 shadow-lift' : 'text-charcoal-900 hover:bg-mint-50',
              )}
            >
              {a.art ? <img src={a.art} alt="" width={40} height={40} className={cn('hidden size-10 transition-transform duration-700 ease-spring sm:block', on && 'rotate-[18deg] scale-110')} /> : <Apple aria-hidden className={cn('hidden size-7 sm:block', on ? 'text-lime-300' : 'text-marigold-500')} strokeWidth={1.7} />}
              <span className="text-center leading-tight sm:text-left">
                <span className="block text-sm font-extrabold sm:text-base">{a.label}</span>
                <span className={cn('block text-[0.65rem] sm:text-xs', on ? 'text-ivory-50/80' : 'text-charcoal-500')}>{a.hint}</span>
              </span>
            </button>
          );
        })}
      </div>
      <div key={open} className="animate-fade-up" data-testid={`aisle-${open.toLowerCase()}`}>
        {open === 'FRESH' && <FreshAreas slug="fresh" className="mb-5" />}
        {!q.isLoading && !q.data?.items.length ? (
          <p className="rounded-3xl bg-mint-50 p-8 text-center text-charcoal-700">{q.isError ? 'We couldn’t load these products. Please try again.' : `${aisle.label} is coming soon.`}</p>
        ) : (
          <ProductGrid products={q.data?.items} loading={q.isLoading} skeletons={10} />
        )}
        <div className="mt-8 text-center">
          <Link to={`/shop?category=${slug}`} className="sheen inline-flex h-12 items-center gap-2 rounded-full border border-forest-800 px-7 text-sm font-bold text-forest-800 transition hover:bg-forest-800 hover:text-white">
            View all {aisle.label} <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
      {open === 'FRESH' && <DeliveryAreas bare />}
    </section>
  );
}
