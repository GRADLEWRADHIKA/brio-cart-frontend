import { formatINR } from '@shared/core';

type Priced = { label: string; price: number };

/**
 * Price in paise per 100 g / 100 ml, read from the pack label ("500 g", "Ragi · 1 kg", "1 litre").
 * Null when the label has no exact weight: pieces, boxes, ranges ("400–500 g") and "approx." packs.
 */
export function pricePer100({ label, price }: Priced): { paise: number; unit: 'g' | 'ml' } | null {
  if (price <= 0 || /approx/i.test(label) || /\d\s*[-–]\s*\d/.test(label)) return null;
  const sizes = [...label.matchAll(/(\d+(?:\.\d+)?)\s*(kg|gm|g|litres?|ltr|ml|l)\b/gi)];
  if (sizes.length !== 1) return null;
  const unit = sizes[0]![2]!.toLowerCase();
  const amount = Number(sizes[0]![1]) * (/^(kg|l|ltr|litres?)$/.test(unit) ? 1000 : 1);
  if (!amount) return null;
  return { paise: Math.round((price * 100) / amount), unit: /^(kg|gm|g)$/.test(unit) ? 'g' : 'ml' };
}

/** "₹12/100 g", or null when unknown or when the pack itself is 100 g / 100 ml. */
export function per100Label(v: Priced) {
  const p = pricePer100(v);
  return p && p.paise !== v.price ? `${formatINR(p.paise)}/100 ${p.unit}` : null;
}

/** The pack that is cheapest by weight, if the packs can be compared and one is clearly cheaper. */
export function bestValueId(variants: Array<Priced & { id: string; inStock: boolean }>): string | null {
  const rows = variants.map((v) => ({ v, p: pricePer100(v) }));
  if (rows.length < 2 || rows.some((r) => !r.p) || new Set(rows.map((r) => r.p!.unit)).size > 1) return null;
  // "Ragi · 1 kg" and "Bajra · 1 kg" are different products, not sizes of one.
  if (new Set(variants.map((v) => v.label.split('·').slice(0, -1).join('·').trim())).size > 1) return null;
  rows.sort((a, b) => a.p!.paise - b.p!.paise);
  return rows[0]!.p!.paise < rows[1]!.p!.paise && rows[0]!.v.inStock ? rows[0]!.v.id : null;
}
