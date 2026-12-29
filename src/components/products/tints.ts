/** Each category gets a natural produce tint that the product photos blend into. */
const TINTS: Record<string, { plate: string; ring: string; text: string }> = {
  'fresh-vegetables': { plate: 'bg-mint-100', ring: 'ring-mint-200', text: 'text-forest-700' },
  'fresh-fruits': { plate: 'bg-peach-100', ring: 'ring-marigold-100', text: 'text-marigold-700' },
  'dairy-milk': { plate: 'bg-sky-100', ring: 'ring-sky-100', text: 'text-info-600' },
  'exotic-vegetables': { plate: 'bg-mint-100', ring: 'ring-lime-200', text: 'text-forest-700' },
};
const FALLBACK = { plate: 'bg-ivory-200', ring: 'ring-ivory-300', text: 'text-forest-700' };

export const tintFor = (categorySlug: string | undefined) => (categorySlug && TINTS[categorySlug]) || FALLBACK;
