import { useRef, type PointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Hand, Headphones, ShieldCheck, Truck } from 'lucide-react';
import { LocationPicker } from '@/components/layout/LocationPicker';
import { SearchBox } from '@/components/layout/SearchBox';
import { ProductImage } from '@/components/ui/misc';
import { useCategories, useStoreInfo } from '@/hooks/useStoreInfo';
import type { Category } from '@/types';
import { cn } from '@/utils';
import { LoopFilm, prefersReducedMotion, PremiumTitle, Reveal } from './Premium';

/* ---------------- Front banner (wine maroon, with the 3D film) ---------------- */
const HERO_BADGES = [
  { Icon: Hand, text: 'Handmade by Local Makers' },
  { Icon: ShieldCheck, text: 'Secure Payments' },
  { Icon: Truck, text: 'Delivery Across India' },
];

/** Moves the hero's layers a little with the mouse (not on touch screens, not with reduced motion). */
function useParallax() {
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || e.pointerType !== 'mouse' || prefersReducedMotion()) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    el.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };
  return { ref, onPointerMove: move };
}

export function FrontHero() {
  const { data } = useStoreInfo();
  const hero = data?.settings.hero;
  const parallax = useParallax();
  const rise = 'animate-fade-up';
  return (
    <section className="container-page pt-2 md:pt-6" aria-labelledby="front-title">
      <div className="mb-3 space-y-1.5 md:hidden">
        <LocationPicker />
        <SearchBox />
      </div>
      <div {...parallax} className="relative overflow-hidden rounded-[2rem] bg-[radial-gradient(circle_at_50%_18%,var(--color-kumkum-700)_0,var(--color-kumkum-800)_10rem,var(--color-kumkum-900)_100%)] md:bg-[radial-gradient(circle_at_76%_48%,var(--color-kumkum-700)_0,var(--color-kumkum-800)_20rem,var(--color-kumkum-900)_100%)] text-white">
        <span aria-hidden className="absolute hidden -left-32 -top-32 size-96 rounded-full bg-lime-300/10 blur-3xl md:block" />
        <img src="/media/p-chocolate.webp" alt="" className="pointer-events-none absolute -left-8 bottom-6 hidden w-28 animate-float-slow opacity-90 blur-[2px] [--r:-14deg] lg:block" />
        <div className="relative z-10 grid items-center gap-2 p-6 pb-4 sm:p-10 md:grid-cols-[1.15fr_1fr] md:gap-4 lg:px-12 lg:py-8">
          <div className="lg:pl-8">
            <p className={cn('eyebrow mb-3 text-lime-300 sm:mb-4', rise)}>
              <span aria-hidden className="h-px w-8 bg-current" /> Handmade · Grocery · Fresh
            </p>
            <h1 id="front-title" className="font-display text-[2.15rem] font-medium leading-[1.04] text-ivory-50 sm:text-5xl lg:text-[3rem] xl:text-[3.45rem]">
              {hero?.title ? (
                hero.title
              ) : (
                <>
                  <span className={cn('block', rise)} style={{ animationDelay: '90ms' }}>
                    India’s Goodness,
                  </span>
                  <span className={cn('block', rise)} style={{ animationDelay: '200ms' }}>
                    <span className="gold-text pb-1 italic">Delivered to Your Door.</span>
                  </span>
                </>
              )}
            </h1>
            <p className={cn('mt-5 max-w-lg text-base text-ivory-50/85 sm:text-lg', rise)} style={{ animationDelay: '320ms' }}>
              {hero?.subtitle || 'Handmade chocolates, laddu, masala and everyday groceries, all in one place.'}
            </p>
            <div className={cn('mt-7 flex gap-3', rise)} style={{ animationDelay: '420ms' }}>
              <Link to="/shop?category=handmade" className="sheen inline-flex h-13 items-center gap-2 whitespace-nowrap rounded-full bg-lime-300 px-4 text-sm sm:px-7 sm:text-base font-bold text-forest-900 shadow-lg shadow-black/25 transition hover:bg-lime-200 active:scale-[0.98]">
                Shop Handmade <ArrowRight className="size-5" />
              </Link>
              <Link to="/shop?category=grocery" className="inline-flex h-13 items-center rounded-full border whitespace-nowrap border-ivory-50/40 px-4 text-sm sm:px-7 sm:text-base font-bold text-ivory-50 transition hover:border-ivory-50 hover:bg-white/10">
                Shop Grocery
              </Link>
            </div>
            <ul className={cn('mt-8 grid max-w-xl grid-cols-3 gap-3 text-[0.72rem] font-semibold leading-tight text-ivory-50/90 sm:text-sm', rise)} style={{ animationDelay: '540ms' }}>
              {HERO_BADGES.map(({ Icon, text }) => (
                <li key={text} className="flex flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:gap-2">
                  <Icon className="size-5 shrink-0 text-lime-300" /> <span>{text}</span>
                </li>
              ))}
            </ul>
          </div>
          <HeroArt image={hero?.imageUrl ?? null} />
        </div>
      </div>
    </section>
  );
}

/** The store's own banner photo when set in Store settings, otherwise the 3D film of chocolates, laddu and masala. */
function HeroArt({ image }: { image: string | null }) {
  if (image) {
    return (
      <div className="relative mx-auto aspect-[4/3] w-full max-w-[34rem] overflow-hidden rounded-3xl bg-white/10">
        <ProductImage src={image} alt="" eager className="!absolute inset-0" imgClassName="object-cover!" />
      </div>
    );
  }
  return (
    <div
      className="relative mx-auto aspect-square w-full max-w-[16.5rem] animate-fade-up transition-transform duration-700 ease-out-expo max-md:order-first max-md:-mb-2 max-md:-mt-10 sm:max-w-[24rem] md:max-w-[36rem]"
      style={{ animationDelay: '150ms', translate: 'calc(var(--px, 0) * -22px) calc(var(--py, 0) * -14px)' }}
    >
      <LoopFilm
        eager
        plain
        src="/media/hero-loop.mp4"
        poster="/media/hero-loop.webp"
        label="Chocolates, laddu and masala"
        className="size-full object-cover [mask-composite:intersect] [mask-image:linear-gradient(to_right,transparent,#000_9%,#000_91%,transparent),linear-gradient(to_bottom,transparent,#000_9%,#000_93%,transparent)]"
      />
    </div>
  );
}

/* ---------------- Shop by category: 3D renders in arches ---------------- */
/** No vegetables here: Fresh has its own button in the section switch below. */
const ARCHES = [
  { art: 'chocolate', name: 'Chocolates', slugs: ['handmade-chocolates', 'chocolate-bites'] },
  { art: 'masala', name: 'Spices & Masala', slugs: ['spices-masala'] },
  { art: 'laddu', name: 'Mithai & Laddu', slugs: ['mithai-laddu'] },
  { art: 'atta', name: 'Atta & Premixes', slugs: ['atta-premix'] },
  { art: 'namkeen', name: 'Namkeen', slugs: ['namkeen'] },
  { art: 'gift', name: 'Gift Boxes', slugs: ['chocolate-gift-boxes', 'gifting'] },
  { art: 'oil', name: 'Cooking Oil', slugs: ['cooking-oil'] },
];

export function ShopByCategory() {
  const { data: categories, isLoading } = useCategories();
  const find = (slugs: string[]) => slugs.map((s) => categories?.find((c) => c.slug === s && c.productCount > 0)).find(Boolean);
  const own = ARCHES.map((a) => ({ ...a, c: find(a.slugs) })).filter((a): a is typeof a & { c: Category } => !!a.c);
  // A store that renamed its categories still gets tiles: its two non-Fresh sections.
  const tiles = own.length >= 2 ? own.slice(0, 6) : [{ art: 'chocolate', name: 'Handmade', slugs: ['handmade'] }, { art: 'masala', name: 'Grocery', slugs: ['grocery'] }].map((a) => ({ ...a, c: categories?.find((c) => c.slug === a.slugs[0]) }));
  return (
    <section className="container-page pt-14 sm:pt-20" aria-labelledby="cats-h">
      <PremiumTitle
        id="cats-h"
        eyebrow="Our kitchen shelf"
        title="Shop by category"
        action={
          <Link to="/shop" className="inline-flex items-center gap-1.5 text-sm font-bold text-forest-800 transition-all hover:gap-3">
            View all <ArrowRight className="size-4" />
          </Link>
        }
      />
      <ul className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-5 sm:overflow-visible sm:px-0 lg:grid-cols-6" data-testid="category-arches">
        {isLoading
          ? Array.from({ length: 6 }, (_, i) => <li key={i} className="arch h-52 w-36 shrink-0 animate-pulse bg-mint-100 sm:w-auto" />)
          : tiles.map((t, i) => (
              <Reveal as="li" key={t.art} i={i} className="w-36 shrink-0 snap-start sm:w-auto">
                <Link to={`/shop?category=${t.c?.slug ?? t.slugs[0]}`} className="group block text-center">
                  <span className="arch relative block aspect-[4/5] overflow-hidden border border-mint-200 bg-gradient-to-b from-white via-mint-50 to-mint-200 transition duration-500 group-hover:border-lime-300 group-hover:shadow-lift">
                    <span aria-hidden className="absolute inset-x-[18%] bottom-[13%] h-4 rounded-[50%] bg-forest-900/25 blur-md transition-all duration-500 group-hover:inset-x-[24%] group-hover:opacity-60" />
                    <img src={`/media/r-${t.art}.webp`} alt="" loading="lazy" width={560} height={560} className="absolute inset-x-[6%] bottom-[14%] w-[88%] transition-transform duration-700 ease-out-expo group-hover:-translate-y-2 group-hover:scale-[1.08]" />
                  </span>
                  <span className="mt-3 block text-[0.95rem] font-bold leading-tight text-forest-900">{t.name}</span>
                  {!!t.c?.productCount && <span className="text-xs text-charcoal-500">{t.c.productCount} products</span>}
                </Link>
              </Reveal>
            ))}
      </ul>
    </section>
  );
}

/* ---------------- Trust strip ---------------- */
const TRUST = [
  { Icon: BadgeCheck, title: 'Premium Quality', text: 'You Can Trust' },
  { Icon: Truck, title: 'On-Time Delivery', text: 'Across India' },
  { Icon: Headphones, title: 'Dedicated Support', text: 'Always Here for You' },
  { Icon: Hand, title: 'Handmade', text: 'By Local Makers' },
];

export function TrustStrip() {
  return (
    <section className="container-page pt-8 sm:pt-10" aria-label="Why shop with Brio Cart">
      <ul className="grid grid-cols-2 gap-y-5 rounded-[1.75rem] bg-forest-900 px-5 py-6 text-white sm:px-8 lg:grid-cols-4 lg:py-7">
        {TRUST.map(({ Icon, title, text }, i) => (
          <li key={title} className={cn('flex items-center gap-3 lg:justify-center lg:px-4', i > 0 && 'lg:border-l lg:border-white/20')}>
            <Icon className="size-8 shrink-0 text-lime-300 sm:size-9" strokeWidth={1.8} />
            <span className="leading-tight">
              <span className="block text-sm font-bold sm:text-base">{title}</span>
              <span className="block text-xs text-white/75 sm:text-sm">{text}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
