import { Sprout } from 'lucide-react';
import { cn } from '@/utils';

/** Only things the store really does. Add "lab tested" or "no preservatives" once there are reports to show. */
const POINTS = ['Fresh delivered next morning in Lucknow', 'Handmade by local makers', 'Cleaned, sorted and packed with care', 'Grocery & Handmade across India', 'Secure payments', 'Real people on support'];

/** Soft gold strip of promises that scrolls slowly; it stands still for people who prefer less motion. */
export function TrustMarquee({ className }: { className?: string }) {
  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {POINTS.map((p) => (
        <li key={p} className="flex items-center gap-6 whitespace-nowrap pr-6 text-sm font-semibold text-forest-900">
          {p} <Sprout className="size-4 text-forest-600" aria-hidden />
        </li>
      ))}
    </ul>
  );
  return (
    <div className={cn('overflow-hidden bg-lime-200 py-3', className)} data-testid="trust-marquee">
      <div className="flex w-max animate-marquee motion-reduce:animate-none">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
