import { useStoreInfo } from '@/hooks/useStoreInfo';

/**
 * False while the store has paused orders (Admin → Store settings → “Accepting new orders” off):
 * products show “Coming soon” instead of Add to cart. True while the store info is still loading.
 */
export function useShoppingOpen() {
  const { data } = useStoreInfo();
  return data?.settings.acceptingOrders !== false;
}
