import { useLocation } from 'react-router-dom';
import { sectionOfChain } from '@shared';
import { useCategories } from '@/hooks/useStoreInfo';

/** True when the shop is showing the Fresh section (Fresh itself or any category under it). */
export function useIsFreshCategory(slug: string | null | undefined) {
  const { data: categories } = useCategories();
  if (!slug || !categories) return false;
  const byId = new Map(categories.map((c) => [c.id, c]));
  const chain: string[] = [];
  let c = categories.find((x) => x.slug === slug);
  while (c) {
    chain.push(c.slug);
    c = c.parentId ? byId.get(c.parentId) : undefined;
  }
  return chain.length > 0 && sectionOfChain(chain) === 'FRESH';
}

/** The current page is a Fresh section listing. */
export function useOnFreshPage() {
  const loc = useLocation();
  const slug = loc.pathname === '/shop' ? new URLSearchParams(loc.search).get('category') : null;
  return useIsFreshCategory(slug);
}
