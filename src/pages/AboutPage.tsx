import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Leaf, MapPin, Phone, ShieldCheck, Sprout, Truck } from 'lucide-react';
import { useContact, useStoreInfo } from '@/hooks/useStoreInfo';
import { BrioMark } from '@/components/ui/Brand';
import { ProductImage } from '@/components/ui/misc';
import { FOUNDERS_PHOTO, SHORT_STORY, paragraphs } from '@/utils/about';

/** Built-in wording until the store writes its own in Store settings → About page. */
const DEFAULT_CHEMICAL_FREE = [
  'We choose produce that is grown and ripened naturally, and we don’t polish, wax or artificially ripen what we sell.',
  'If anything you receive doesn’t meet that promise, tell us and we’ll make it right.',
];

export default function AboutPage() {
  const { data } = useStoreInfo();
  const { phoneDisplay } = useContact();
  const about = data?.settings.about;
  const eta = data?.settings.eta;

  useEffect(() => {
    document.title = 'About us — Brio Cart';
  }, []);

  return (
    <div className="pb-16">
      <section className="border-b border-line bg-gradient-to-br from-[#f1faf3] to-[#e2f4e7]">
        <div className="container-page grid items-center gap-8 py-10 md:grid-cols-[1fr_20rem] md:py-14">
          <div>
            <nav aria-label="Breadcrumb" className="text-xs font-semibold uppercase tracking-[0.16em] text-charcoal-500">
              <Link to="/" className="hover:text-forest-800">
                Home
              </Link>{' '}
              › About us
            </nav>
            <h1 className="mt-3 font-sans text-4xl font-bold tracking-tight text-charcoal-900 sm:text-5xl">About Brio Cart</h1>
            <p className="mt-3 max-w-2xl text-lg text-charcoal-700">Quality groceries, fresh produce and handmade goods, delivered with care.</p>
          </div>
          <div className="relative mx-auto hidden size-56 place-items-center md:grid" aria-hidden>
            <span className="absolute inset-0 rounded-full bg-white/70" />
            <BrioMark className="relative h-28 w-auto" />
          </div>
        </div>
      </section>

      <div className="container-page mt-10 space-y-10">
        <StoryBlock
          id="brand-story"
          icon={<Sprout className="size-5" />}
          title="Our Brand Story"
          paragraphs={paragraphs(about?.story, [SHORT_STORY]).slice(0, 1)}
          image={about?.storyImage ?? FOUNDERS_PHOTO}
          more={{ to: '/brand-story', label: 'Read our brand story' }}
        />
        <StoryBlock
          id="chemical-free"
          icon={<Leaf className="size-5" />}
          title="Chemical Free"
          paragraphs={paragraphs(about?.chemicalFree, DEFAULT_CHEMICAL_FREE)}
          image={about?.chemicalImage ?? '/uploads/products/spinach.webp'}
          flip
        />

        <section aria-labelledby="how-we-deliver" className="rounded-3xl border border-line bg-white p-6 sm:p-8">
          <h2 id="how-we-deliver" className="font-sans text-2xl font-bold tracking-tight text-charcoal-900">
            How we deliver
          </h2>
          <p className="mt-2 text-charcoal-700">We deliver all over India. Delivery time depends on your PIN code.</p>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <Fact icon={<Truck className="size-5" />} title="All over India">
              Grocery and Handmade by courier to any PIN code, {eta?.india.toLowerCase() ?? 'within 7 days'}.
            </Fact>
            <Fact icon={<MapPin className="size-5" />} title="Fresh, where we’re open">
              Fruits and vegetables are delivered {eta?.local.toLowerCase() ?? 'next morning'} in the areas where Fresh is open.{' '}
              <Link to="/shop?category=fresh" className="font-semibold text-forest-700 underline underline-offset-2">
                See Fresh areas
              </Link>
            </Fact>
            <Fact icon={<ShieldCheck className="size-5" />} title="Packed with care">
              Every order is checked, packed safely and tracked until it reaches you.
            </Fact>
          </div>
        </section>

        <section className="flex flex-col items-start justify-between gap-4 rounded-3xl bg-forest-900 p-6 text-ivory-50 sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="font-sans text-xl font-bold">Questions? We’re happy to help.</h2>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 text-ivory-50/80">
              <Phone className="size-4 shrink-0 text-lime-300" /> <span className="whitespace-nowrap">Call or WhatsApp</span> <span className="select-all whitespace-nowrap font-bold text-ivory-50">{phoneDisplay}</span>
            </p>
          </div>
          <Link to="/shop" className="inline-flex h-12 items-center gap-2 rounded-full bg-lime-300 px-6 font-bold text-forest-900 hover:bg-lime-200">
            Start shopping <ArrowRight className="size-4" />
          </Link>
        </section>
      </div>
    </div>
  );
}

function StoryBlock({ id, icon, title, paragraphs, image, flip, more }: { id: string; icon: React.ReactNode; title: string; paragraphs: string[]; image: string | null; flip?: boolean; more?: { to: string; label: string } }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="grid scroll-mt-40 items-center gap-6 md:grid-cols-2 md:gap-10">
      <div className={flip ? 'md:order-2' : undefined}>
        <p className="eyebrow text-leaf-600">
          {icon} Brio Cart
        </p>
        <h2 id={`${id}-h`} className="mt-2 font-sans text-3xl font-bold tracking-tight text-charcoal-900">
          {title}
        </h2>
        <div className="mt-4 space-y-3 text-charcoal-700">
          {paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        {more && (
          <Link to={more.to} className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-forest-800 px-5 text-sm font-bold text-white hover:bg-forest-700">
            {more.label} <ArrowRight className="size-4" />
          </Link>
        )}
      </div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-mint-50">
        {image ? (
          <div className="absolute inset-0 p-8">
            <ProductImage src={image} alt="" className="size-full rounded-2xl object-contain" />
          </div>
        ) : (
          // No photo yet: the Brio Cart logo.
          <div className="absolute inset-0 grid place-items-center">
            <BrioMark className="h-24 w-auto" />
          </div>
        )}
      </div>
    </section>
  );
}

function Fact({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-mint-50 p-5">
      <span className="grid size-10 place-items-center rounded-xl bg-white text-forest-700">{icon}</span>
      <p className="mt-3 font-bold text-charcoal-900">{title}</p>
      <p className="mt-1 text-sm text-charcoal-700">{children}</p>
    </div>
  );
}
