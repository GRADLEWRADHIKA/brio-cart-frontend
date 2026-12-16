import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sprout } from 'lucide-react';
import { useStoreInfo } from '@/hooks/useStoreInfo';
import { BrioMark } from '@/components/ui/Brand';
import { ProductImage } from '@/components/ui/misc';
import { DEFAULT_STORY, paragraphs } from '@/utils/about';

/** Brio Cart's brand story on its own page, to read in full. Text and photos come from Store settings → About page. */
export default function BrandStoryPage() {
  const { data } = useStoreInfo();
  const about = data?.settings.about;
  const story = paragraphs(about?.story, DEFAULT_STORY);
  const photos = [about?.storyImage, ...(about?.storyGallery ?? [])].filter((u): u is string => !!u);

  useEffect(() => {
    document.title = 'Our Brand Story — Brio Cart';
  }, []);

  return (
    <div className="pb-16">
      <section className="border-b border-line bg-gradient-to-br from-[#f1faf3] to-[#e2f4e7]">
        <div className="container-page py-10 md:py-14">
          <nav aria-label="Breadcrumb" className="text-xs font-semibold uppercase tracking-[0.16em] text-charcoal-500">
            <Link to="/" className="hover:text-forest-800">
              Home
            </Link>{' '}
            ›{' '}
            <Link to="/about" className="hover:text-forest-800">
              About us
            </Link>{' '}
            › Brand story
          </nav>
          <p className="eyebrow mt-4 text-leaf-600">
            <Sprout className="size-5" /> Brio Cart
          </p>
          <h1 className="mt-2 font-sans text-4xl font-bold tracking-tight text-charcoal-900 sm:text-5xl">Our Brand Story</h1>
        </div>
      </section>

      <article className="container-page mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="max-w-2xl space-y-5 text-lg leading-relaxed text-charcoal-700">
          {story.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        <aside className="space-y-4">
          {photos.length ? (
            photos.map((src, i) => (
              <figure key={src + i} className="overflow-hidden rounded-3xl bg-mint-50">
                <ProductImage src={src} alt="" className="aspect-[4/3] w-full object-cover" />
              </figure>
            ))
          ) : (
            <div className="grid aspect-[4/3] place-items-center rounded-3xl bg-mint-50">
              <BrioMark className="h-24 w-auto" />
            </div>
          )}
        </aside>
      </article>

      <div className="container-page mt-12 flex flex-wrap gap-3">
        <Link to="/about" className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-white px-5 text-sm font-bold text-charcoal-900 hover:border-forest-700">
          About Brio Cart
        </Link>
        <Link to="/shop" className="inline-flex h-11 items-center gap-2 rounded-full bg-forest-800 px-5 text-sm font-bold text-white hover:bg-forest-700">
          Start shopping <ArrowRight className="size-4" />
        </Link>
      </div>
    </div>
  );
}
