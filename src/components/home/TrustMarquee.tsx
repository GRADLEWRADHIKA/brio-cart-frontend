import { cn } from '@/utils';

/** Only things the store really does. Add "lab tested" or "no preservatives" once there are reports to show. */
const POINTS = ['Handmade by local makers', 'Checked and packed with care', 'Grocery & Handmade across India', 'Secure payments', 'Real people on support', 'Fresh next morning in Lucknow'];

/** Cocoa strip of promises that scrolls slowly; it stands still for people who prefer less motion. */
export function TrustMarquee({ className }: { className?: string }) {
  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {POINTS.map((p) => (
        <li key={p} className="flex items-center gap-6 whitespace-nowrap pr-6 text-sm font-semibold tracking-wide text-ivory-50">
          {p} <span className="size-1.5 rotate-45 bg-lime-300" aria-hidden />
        </li>
      ))}
    </ul>
  );
  return (
    <div className={cn('overflow-hidden bg-forest-800 py-3', className)} data-testid="trust-marquee">
      <div className="flex w-max animate-marquee motion-reduce:animate-none">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
