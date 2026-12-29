import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, HandHeart, Leaf, ShieldCheck, Users } from 'lucide-react';
import { useStoreInfo } from '@/hooks/useStoreInfo';
import { ProductImage } from '@/components/ui/misc';
import { DEFAULT_STORY, FOUNDERS_PHOTO, STORY_STEPS, STORY_VALUES, isStoryHeading, paragraphs } from '@/utils/about';

const VALUE_ICONS = [Leaf, ShieldCheck, Users, HandHeart];

/**
 * Brio Cart's brand story: the "Our Story" poster, then the story in full. The full text and the
 * photos can be replaced in Store settings → About page.
 */
export default function BrandStoryPage() {
  const { data } = useStoreInfo();
  const about = data?.settings.about;
  const story = paragraphs(about?.story, DEFAULT_STORY);
  const gallery = about?.storyGallery ?? [];

  useEffect(() => {
    document.title = 'Our Story — Brio Cart';
  }, []);

  return (
    <div className="pb-16">
      <section className="overflow-hidden bg-ivory-50">
        <div className="container-page grid items-end gap-6 pt-8 md:grid-cols-2 md:gap-10 md:pt-0">
          <div className="md:self-center md:py-12">
            <nav aria-label="Breadcrumb" className="text-xs font-semibold uppercase tracking-[0.16em] text-charcoal-500">
              <Link to="/" className="hover:text-forest-800">
                Home
              </Link>{' '}
              ›{' '}
              <Link to="/about" className="hover:text-forest-800">
                About us
              </Link>{' '}
              › Our story
            </nav>
            <h1 className="mt-4 text-5xl font-bold tracking-tight text-forest-800 sm:text-6xl">Our Story</h1>
            <p lang="hi" className="mt-5 text-2xl font-semibold leading-relaxed text-forest-800">
              छोटे शहर के दो सपने,
              <br />
              एक बड़े बदलाव का संकल्प…
            </p>
            <p className="mt-5 text-sm font-bold text-forest-600">Fresh • Safe • Responsible</p>
          </div>
          <img
            src={about?.storyImage ?? FOUNDERS_PHOTO}
            alt="The two founders of Brio Cart"
            width={453}
            height={351}
            className="mx-auto aspect-[453/351] w-full max-w-xl rounded-t-3xl object-cover md:mr-0 md:rounded-none"
          />
        </div>
      </section>

      <section className="container-page mt-10" lang="hi" aria-label="हमारी कहानी, पाँच पड़ाव">
        <p className="text-xl font-semibold leading-relaxed text-charcoal-900">“जो हम अपने बच्चों को खिला रहे हैं, क्या वो सच में शुद्ध है?”</p>
        <p className="mt-1 text-lg text-charcoal-700">इसी सवाल से हमारी कहानी शुरू हुई।</p>

        <ol className="mt-8 max-w-4xl space-y-8">
          {STORY_STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-4 sm:gap-6">
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-mint-100 font-sans text-lg font-bold text-forest-800" aria-hidden>
                {i + 1}
              </span>
              <div>
                <h2 className="font-deva text-xl font-semibold leading-snug text-forest-800">{s.title}</h2>
                <p className="mt-2 leading-relaxed text-charcoal-700">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-12 rounded-3xl bg-forest-800 px-6 py-8 text-center text-2xl font-semibold leading-relaxed text-white sm:text-3xl">
          <p>हमारी कोशिश है —</p>
          <p className="mt-1 text-turmeric-400">हर घर तक शुद्धता, हर थाली तक सेहत।</p>
        </div>

        <ul className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {STORY_VALUES.map((v, i) => {
            const Icon = VALUE_ICONS[i]!;
            return (
              <li key={v} className="flex flex-col items-center gap-2 rounded-2xl bg-mint-50 px-3 py-5 text-center font-semibold text-forest-800">
                <Icon className="size-6 text-forest-600" aria-hidden /> {v}
              </li>
            );
          })}
        </ul>
      </section>

      <article className="container-page mt-14" lang="hi">
        <h2 className="font-deva text-3xl font-semibold leading-snug text-charcoal-900">हमारी कहानी, विस्तार से</h2>
        <div className="mt-5 max-w-3xl space-y-4 text-lg leading-relaxed text-charcoal-700">
          {story.map((p, i) =>
            isStoryHeading(p) ? (
              <h3 key={i} className="pt-4 font-deva text-2xl font-semibold leading-snug text-forest-800">
                {p}
              </h3>
            ) : (
              <p key={i}>{p}</p>
            ),
          )}
        </div>
        {gallery.length > 0 && (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {gallery.map((src, i) => (
              <figure key={src + i} className="overflow-hidden rounded-3xl bg-mint-50">
                <ProductImage src={src} alt="" className="aspect-[4/3] w-full object-cover" />
              </figure>
            ))}
          </div>
        )}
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
