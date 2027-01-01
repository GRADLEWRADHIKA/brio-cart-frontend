import type { ReactNode } from 'react';
import { Hand, ShieldCheck, Truck } from 'lucide-react';
import { Logo } from '@/components/ui/Brand';
import { LoopFilm } from '@/components/home/Premium';

const PERKS = [
  { Icon: Hand, title: 'Handmade by local makers', body: 'Chocolates, laddu, masala and more' },
  { Icon: Truck, title: 'Delivered across India', body: 'Track every order to your door' },
  { Icon: ShieldCheck, title: 'Safe & secure', body: 'Your data is always protected' },
];

/** Sign in / create account, in the front page's look: the wine panel with the 3D film, and the form beside it (under it on phones). */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: ReactNode; children: ReactNode }) {
  return (
    <div className="container-page py-5 sm:py-12">
      <div className="mx-auto grid max-w-md overflow-hidden rounded-[2rem] border border-line bg-white shadow-lift md:max-w-xl lg:max-w-6xl lg:grid-cols-[1.05fr_1fr]">
        {/* Phones and tablets: a short banner, so the form stays on the first screen. */}
        <div className="relative h-36 overflow-hidden bg-[radial-gradient(circle_at_78%_50%,var(--color-kumkum-700)_0,var(--color-kumkum-800)_9rem,var(--color-kumkum-900)_100%)] sm:h-44 lg:hidden">
          <div className="relative z-10 flex h-full max-w-[64%] flex-col justify-center pl-5 sm:pl-8">
            <p className="font-display text-[1.35rem] font-medium leading-[1.15] text-ivory-50 sm:text-3xl">
              India’s Goodness,
              <span className="gold-text block text-balance pb-0.5 italic">Delivered to Your Door.</span>
            </p>
          </div>
          <img src="/media/r-gift.webp" alt="" className="absolute -right-3 top-1/2 size-36 -translate-y-1/2 object-contain sm:right-6 sm:size-44" />
        </div>

        {/* Laptops: the front page's hero, upright. */}
        <div className="relative hidden flex-col overflow-hidden bg-[radial-gradient(circle_at_50%_34%,var(--color-kumkum-700)_0,var(--color-kumkum-800)_20rem,var(--color-kumkum-900)_100%)] p-10 text-ivory-50 lg:flex">
          <div className="mx-auto aspect-square w-full max-w-[18.5rem] animate-fade-up">
            <LoopFilm
              eager
              plain
              src="/media/hero-loop.mp4"
              poster="/media/hero-loop.webp"
              label="Chocolates, laddu and masala"
              className="size-full object-cover [mask-composite:intersect] [mask-image:linear-gradient(to_right,transparent,#000_12%,#000_88%,transparent),linear-gradient(to_bottom,transparent,#000_12%,#000_90%,transparent)]"
            />
          </div>
          <p className="mt-2 animate-fade-up font-display text-[2.1rem] font-medium leading-[1.1] [animation-delay:120ms]">
            India’s Goodness,
            <span className="gold-text block pb-1 italic">Delivered to Your Door.</span>
          </p>
          <ul className="mt-auto space-y-4 pt-7">
            {PERKS.map(({ Icon, title: t, body }) => (
              <li key={t} className="flex items-center gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-full border border-lime-300/35 bg-white/5 text-lime-300">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span>
                  <span className="block font-semibold">{t}</span>
                  <span className="block text-sm text-ivory-50/75">{body}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center p-6 sm:p-10">
          <div className="mx-auto w-full max-w-sm">
            <div className="hidden justify-center lg:flex">
              <Logo />
            </div>
            <h1 className="text-center font-display text-[1.75rem] font-semibold leading-tight text-forest-900 lg:mt-5 lg:text-[2rem]">{title}</h1>
            <p className="mt-1.5 text-balance text-center text-sm text-charcoal-500">{subtitle}</p>
            <div className="mt-6 sm:mt-7">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
