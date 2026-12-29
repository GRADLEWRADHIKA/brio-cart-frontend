import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Candy, Hand, Headphones, Leaf, ShieldCheck, Truck } from 'lucide-react';
import { LocationPicker } from '@/components/layout/LocationPicker';
import { SearchBox } from '@/components/layout/SearchBox';
import { ProductImage } from '@/components/ui/misc';
import { useCategories, useStoreInfo } from '@/hooks/useStoreInfo';
import type { Category } from '@/types';
import { cn } from '@/utils';
import { RailTitle } from './Redesign';

/* ---------------- Front banner (dark green, full width) ---------------- */
const HERO_BADGES = [
  { Icon: Leaf, text: 'Fresh & Healthy Products' },
  { Icon: ShieldCheck, text: 'Secure Payments' },
  { Icon: Truck, text: 'Fast Delivery Across India' },
];

export function FrontHero() {
  const { data } = useStoreInfo();
  const hero = data?.settings.hero;
  return (
    <section className="container-page pt-5 sm:pt-6" aria-labelledby="front-title">
      <div className="mb-4 space-y-3 md:hidden">
        <LocationPicker />
        <SearchBox />
      </div>
      <div className="relative overflow-hidden rounded-[2rem] bg-[radial-gradient(120%_120%_at_0%_0%,var(--color-forest-700)_0%,var(--color-forest-800)_40%,var(--color-forest-900)_100%)] text-white">
        <span aria-hidden className="absolute -right-24 -top-24 size-80 rounded-full bg-lime-300/10 blur-2xl" />
        <span aria-hidden className="absolute -bottom-32 left-1/3 size-96 rounded-full bg-leaf-500/20 blur-3xl" />
        <div className="relative z-10 grid items-center gap-8 p-6 pb-10 sm:p-10 sm:pb-14 md:grid-cols-[1.2fr_1fr] lg:px-14">
          <div>
            <p className="eyebrow mb-3 text-lime-300">Fresh · Grocery · Handmade</p>
            <h1 id="front-title" className="font-display text-[2.2rem] font-semibold leading-[1.05] text-ivory-50 sm:text-5xl lg:text-[3.4rem]">
              {hero?.title ? (
                hero.title
              ) : (
                <>
                  India’s Goodness,
                  <span className="block">Delivered to Your Door.</span>
                </>
              )}
            </h1>
            <p className="mt-4 max-w-xl text-base text-white/85 sm:text-lg">{hero?.subtitle || 'Fresh fruits, daily groceries, handmade chocolates and authentic Indian products — all in one place.'}</p>
            <Link to="/shop" className="mt-7 inline-flex h-12 items-center gap-2 rounded-full bg-lime-300 px-7 text-base font-bold text-forest-900 shadow-lg shadow-black/20 transition hover:bg-lime-200 active:scale-[0.98]">
              Shop Now <ArrowRight className="size-5" />
            </Link>
            <ul className="mt-8 grid grid-cols-3 gap-3 text-[0.72rem] font-semibold leading-tight text-white/90 sm:text-sm xl:flex xl:gap-0">
              {HERO_BADGES.map(({ Icon, text }, i) => (
                <li key={text} className={cn('flex flex-col items-start gap-1.5 xl:flex-row xl:items-center xl:gap-2 xl:px-4', i === 0 && 'xl:pl-0', i > 0 && 'xl:border-l xl:border-white/25')}>
                  <Icon className="size-5 shrink-0 text-lime-300" /> <span className="max-w-[9rem]">{text}</span>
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

/** The store's own banner photo when set in Store settings, otherwise one tile each for Fresh, Grocery and Handmade. */
function HeroArt({ image }: { image: string | null }) {
  if (image) {
    return (
      <div className="relative mx-auto aspect-[4/3] w-full max-w-[34rem] overflow-hidden rounded-3xl bg-white/10">
        <ProductImage src={image} alt="" eager className="!absolute inset-0" imgClassName="object-cover!" />
      </div>
    );
  }
  return (
    <div className="mx-auto grid w-full max-w-[26rem] grid-cols-[1.15fr_1fr] grid-rows-2 gap-3 sm:max-w-[32rem] sm:gap-4">
      <HeroTile slug="fresh" title="Fresh" text="Vegetables, Fruits & Dairy" className="row-span-2">
        <div className="grid h-full grid-cols-2 grid-rows-[1.7fr_1fr] gap-1">
          <TilePhoto src="/brand/hero-vegetables.webp" className="col-span-2" />
          <TilePhoto src="/brand/hero-fruits.webp" />
          <TilePhoto src="/uploads/products/paneer.webp" />
        </div>
      </HeroTile>
      <HeroTile slug="grocery" title="Grocery" text="Masala, Atta & more">
        <TilePhoto src="/brand/hero-grocery.webp" className="h-full" />
      </HeroTile>
      <HeroTile slug="handmade" title="Handmade" text="Chocolates, Laddu & Achar">
        <TilePhoto src="/brand/hero-handmade.webp" className="h-full" />
      </HeroTile>
    </div>
  );
}

function HeroTile({ slug, title, text, className, children }: { slug: string; title: string; text: string; className?: string; children: ReactNode }) {
  return (
    <Link
      to={`/shop?category=${slug}`}
      className={cn('group flex flex-col overflow-hidden rounded-3xl bg-white text-forest-900 shadow-xl shadow-black/25 ring-4 ring-white/10 transition hover:-translate-y-0.5', className)}
    >
      <div className="aspect-[4/3] min-h-0 flex-1 overflow-hidden">{children}</div>
      <span className="block px-3 py-2 leading-tight sm:px-4 sm:py-2.5">
        <span className="block text-sm font-bold sm:text-base">{title}</span>
        <span className="block text-[0.68rem] text-charcoal-500 sm:text-xs">{text}</span>
      </span>
    </Link>
  );
}

function TilePhoto({ src, className }: { src: string; className?: string }) {
  return <ProductImage src={src} alt="" eager sizes="(min-width: 1024px) 280px, 50vw" className={className} imgClassName="object-cover!" />;
}

/* ---------------- Shop by category ---------------- */
const TILE_FALLBACK: Record<string, string> = {
  fresh: '/uploads/products/tomato.webp',
  'fresh-vegetables': '/uploads/products/carrot.webp',
  'fresh-fruits': '/uploads/products/lemon.webp',
  grocery: '/uploads/products/ghee.webp',
  'dairy-milk': '/uploads/products/paneer.webp',
};

/** Fresh, Grocery and Handmade, then the busiest sub-category of each (one per section), up to 6 tiles. */
function pickTiles(categories: Category[]): Category[] {
  const roots = ['fresh', 'grocery', 'handmade'].map((s) => categories.find((c) => c.slug === s && !c.parentId)).filter((c): c is Category => !!c);
  const picks = roots
    .map((r) => categories.filter((c) => c.parentId === r.id && c.productCount > 0).sort((a, b) => b.productCount - a.productCount)[0])
    .filter((c): c is Category => !!c);
  return [...roots, ...picks].slice(0, 6);
}

function TileIcon({ slug }: { slug: string }) {
  const Icon = slug.includes('choc') ? Candy : slug.includes('handmade') ? Hand : Leaf;
  return <Icon className="size-12 text-forest-800/45" strokeWidth={1.4} />;
}

export function ShopByCategory() {
  const { data: categories, isLoading } = useCategories();
  const tiles = categories ? pickTiles(categories) : [];
  return (
    <section className="container-page pt-10 sm:pt-12" aria-labelledby="cats-h">
      <RailTitle id="cats-h" title="Shop by Category" href="/shop" linkLabel="View All Categories" />
      <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-6">
        {isLoading &&
          Array.from({ length: 6 }, (_, i) => (
            <li key={i} className="h-44 w-36 shrink-0 animate-pulse rounded-3xl bg-mint-50 sm:w-auto" />
          ))}
        {tiles.map((c) => {
          const image = c.imageUrl ?? c.coverUrl ?? TILE_FALLBACK[c.slug] ?? null;
          return (
            <li key={c.id} className="w-36 shrink-0 snap-start sm:w-auto">
              <Link to={`/shop?category=${c.slug}`} className="group flex h-full flex-col items-center rounded-3xl border border-mint-200 bg-mint-50 p-3 text-center transition hover:-translate-y-0.5 hover:border-leaf-500/50 hover:shadow-lift">
                <span className="relative grid aspect-[4/3] w-full place-items-center overflow-hidden rounded-2xl">
                  {image ? (
                    <ProductImage src={image} alt="" className="!absolute inset-0" imgClassName="object-contain! produce-blend transition-transform duration-500 group-hover:scale-105" />
                  ) : (
                    <TileIcon slug={c.slug} />
                  )}
                </span>
                <span className="mt-2 text-sm font-bold leading-tight text-forest-900">{c.name}</span>
                <span className="mt-0.5 text-xs text-charcoal-500">{c.productCount > 0 ? `${c.productCount} products` : 'Coming soon'}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ---------------- Trust strip ---------------- */
const TRUST = [
  { Icon: BadgeCheck, title: 'Premium Quality', text: 'You Can Trust' },
  { Icon: Truck, title: 'On-Time Delivery', text: 'Across India' },
  { Icon: Headphones, title: 'Dedicated Support', text: 'Always Here for You' },
  { Icon: Leaf, title: '100% Fresh & Natural', text: 'Products' },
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
