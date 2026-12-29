import { describe, expect, it } from 'vitest';
import { bestValueId, per100Label } from '@/utils/unit-price';

const v = (id: string, label: string, price: number) => ({ id, label, price, inStock: true });

describe('pack price helpers', () => {
  it('reads the weight from the pack label', () => {
    expect(per100Label({ label: '500 g', price: 6000 })).toMatch(/^₹12\/100 g$/);
    expect(per100Label({ label: 'Ragi · 1 kg', price: 10000 })).toMatch(/^₹10\/100 g$/);
    expect(per100Label({ label: '1 litre', price: 7000 })).toMatch(/^₹7\/100 ml$/);
  });

  it('says nothing when the weight is not exact, or is 100 g already', () => {
    for (const label of ['1 pc', '1 box', '400–500 g', '1 combo (approx. 4 kg)', '100 g', '1 dozen']) expect(per100Label({ label, price: 5000 })).toBeNull();
    expect(per100Label({ label: '500 g', price: 0 })).toBeNull();
  });

  it('marks the cheapest pack by weight only for sizes of the same thing', () => {
    expect(bestValueId([v('a', '250 g', 3000), v('b', '1 kg', 10000)])).toBe('b');
    expect(bestValueId([v('a', '500 g', 5000), v('b', '1 kg', 10000)])).toBeNull();
    expect(bestValueId([v('a', 'Ragi · 1 kg', 9900), v('b', 'Bajra · 1 kg', 8900)])).toBeNull();
    expect(bestValueId([v('a', '1 pc', 1000), v('b', '1 kg', 10000)])).toBeNull();
  });
});
