import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, MapPinOff, Package, PackageX, ShieldCheck, ShoppingBag } from 'lucide-react';
import { formatINR } from '@shared/core';
import { catalogApi } from '@/api/endpoints';
import { ApiError } from '@/api/client';
import { useCart } from '@/store/cart';
import { useUi } from '@/store/ui';
import { useAddToCart } from '@/hooks/useAddToCart';
import { useProductReach } from '@/hooks/useShopper';
import { useShoppingOpen } from '@/hooks/useShoppingOpen';
import { useNoIndex } from '@/hooks/useNoIndex';
import { BestSellerBadge, isBestSeller, ProductCard } from '@/components/products/ProductCard';
import { StockAlertButton } from '@/components/products/StockAlertButton';
import { WishlistButton } from '@/components/products/WishlistButton';
import { ProductRating } from '@/components/products/ProductRating';
import { tintFor } from '@/components/products/tints';
import { DeliveryBox, ProductDetails, ProductGallery, ProductQuestions, ProductReviews } from '@/components/products/ProductExtras';
import { Button, ButtonLink } from '@/components/ui/Button';
import { EmptyState, Price, QuantityStepper, SectionHeading } from '@/components/ui/misc';
import { TrustMarquee } from '@/components/home/TrustMarquee';
import { cn, discountPercent, reopensLabel } from '@/utils';
import { bestValueId, per100Label } from '@/utils/unit-price';

export default function ProductPage() {
  const { slug = '' } = useParams();
  const { data, isLoading, error } = useQuery({ queryKey: ['product', slug], queryFn: () => catalogApi.product(slug) });
  const product = data?.product;
  const reach = useProductReach(product);
  const open = useShoppingOpen() && !product?.variants.every((v) => v.price <= 0);
  const [variantId, setVariantId] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const addToCart = useAddToCart();
  const navigate = useNavigate();
  // The sticky bar on phones shows only while the main buttons are off screen.
  const [buyRow, setBuyRow] = useState<HTMLDivElement | null>(null);
  const [buyRowSeen, setBuyRowSeen] = useState(true);
  useEffect(() => {
    if (!buyRow || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setBuyRowSeen(e!.isIntersecting));
    io.observe(buyRow);
    return () => io.disconnect();
  }, [buyRow]);
  const setCartOpen = useUi((s) => s.setCartOpen);

  useEffect(() => {
    if (product) {
      setVariantId((product.variants.find((v) => v.inStock) ?? product.variants[0])!.id);
      setQty(1);
      document.title = `${product.name} — Brio Cart`;
    }
  }, [product]);

  const variant = product?.variants.find((v) => v.id === variantId) ?? product?.variants[0];
  const inCart = useCart((s) => (variant ? (s.lines.find((l) => l.variantId === variant.id)?.quantity ?? 0) : 0));

  // A product that doesn't exist (or was removed) shouldn't be indexed by search engines.
  useNoIndex(error instanceof ApiError && error.status === 404);

  if (isLoading) {
    return (
      <div className="container-page grid gap-10 py-10 lg:grid-cols-2" aria-busy>
        <div className="skeleton aspect-square rounded-[2rem]" />
        <div className="space-y-4">
          <div className="skeleton h-5 w-32" />
          <div className="skeleton h-12 w-3/4" />
          <div className="skeleton h-8 w-40" />
          <div className="skeleton h-28 w-full" />
        </div>
      </div>
    );
  }
  if (error || !product || !variant) {
    const nf = error instanceof ApiError && error.status === 404;
    return (
      <EmptyState as="h1" icon={<PackageX className="size-10" strokeWidth={1.5} />} title={nf ? 'This product isn’t available' : 'Couldn’t load this product'} action={<ButtonLink to="/shop">Browse all groceries</ButtonLink>}>
        {nf ? 'It may have been removed from our catalogue.' : (error as Error)?.message}
      </EmptyState>
    );
  }

  const tint = tintFor(product.category.slug);
  const remaining = Math.max(0, variant.maxQty - inCart);
  const off = discountPercent(variant.price, variant.mrp);
  const per100 = per100Label(variant);
  const bestValue = bestValueId(product.variants);
  const canBuy = open && reach.ok && variant.inStock;
  const amount = formatINR(variant.price * Math.min(qty, Math.max(remaining, 1)));
  const add = () => addToCart(product, variant, Math.min(qty, remaining));
  const buyNow = () => {
    // Enough of it already in the cart (e.g. Buy now, then back): don't add it twice.
    if (inCart >= qty || remaining < 1 || add() === 'added') navigate('/checkout');
  };

  return (
    <div className="pb-10">
      <div className="container-page pt-6">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm text-charcoal-500">
          <Link to="/" className="hover:text-forest-700">Home</Link>
          <ChevronRight className="size-3.5" />
          {(product.categoryPath ?? [product.category]).map((c) => (
            <span key={c.slug} className="contents">
              <Link to={`/shop?category=${c.slug}`} className="hover:text-forest-700">{c.name}</Link>
              <ChevronRight className="size-3.5" />
            </span>
          ))}
          <span className="truncate text-charcoal-700">{product.name}</span>
        </nav>
      </div>

      <div className="container-page grid gap-8 pt-6 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
        <div className="relative">
          <ProductGallery product={product} plate={tint.plate} grey={(!product.inStock && !product.variants.every((v) => v.price <= 0)) || !reach.ok} />
          <div className="pointer-events-none absolute left-5 top-5 flex flex-col items-start gap-2">
            {isBestSeller(product) && <BestSellerBadge size="lg" />}
            {off > 0 && <span className="rounded-full bg-tomato-500 px-3 py-1.5 text-sm font-extrabold text-white">{off}% OFF</span>}
          </div>
        </div>

        <div className="lg:py-4">
          <Link to={`/shop?category=${product.category.slug}`} className={cn('eyebrow', tint.text)}>
            {product.category.name}
          </Link>
          <div className="mt-3 flex items-start justify-between gap-3">
            <h1 className="font-display text-4xl font-semibold leading-[1.05] text-forest-900 sm:text-5xl">{product.name}</h1>
            <WishlistButton product={product} size="lg" className="mt-1 shrink-0" />
          </div>
          {product.nameHi && (
            <p lang="hi" className="mt-2 font-deva text-xl text-charcoal-500">
              {product.nameHi}
            </p>
          )}
          {product.shop && (
            <p className="mt-2 text-sm text-charcoal-500">
              Sold by{' '}
              <Link to={`/shops/${product.shop.slug}`} className="font-bold text-forest-700 underline underline-offset-2">
                {product.shop.name}
              </Link>
              , a local shop on Brio Cart
            </p>
          )}
          {product.highlight && <p className={cn('mt-3 inline-flex rounded-full bg-white px-3 py-1 text-sm font-bold ring-1', tint.text, tint.ring)}>{product.highlight}</p>}
          <ProductRating product={product} size="lg" className="mt-3" />

          <div className="mt-6">
            <Price price={variant.price} mrp={variant.mrp} size="lg" />
            {variant.price > 0 && (off > 0 || per100) && (
              <p className="mt-1.5 flex flex-wrap items-center gap-x-3 text-sm tabular-nums text-charcoal-500">
                {off > 0 && <span className="font-extrabold text-tomato-500">Save {formatINR(variant.mrp! - variant.price)}</span>}
                {per100}
              </p>
            )}
            <p className="mt-2 flex w-fit items-center gap-2 rounded-full bg-mint-100 px-3 py-1 text-sm text-forest-800" data-testid="you-get">
              <Package className="size-4" /> You get <strong className="font-extrabold">{variant.label}</strong>
            </p>
            {variant.price > 0 && <p className="mt-1 text-sm text-charcoal-500">Price for {variant.label} · inclusive of all taxes</p>}
          </div>

          <fieldset className="mt-7">
            <legend className="text-sm font-extrabold text-charcoal-700">Pack size</legend>
            <div className="mt-3 flex flex-wrap gap-2.5">
              {product.variants.map((v) => (
                <label
                  key={v.id}
                  className={cn(
                    'relative flex min-w-28 cursor-pointer flex-col rounded-2xl border-2 px-4 py-3 transition',
                    v.id === variant.id ? 'border-forest-700 bg-mint-50' : 'border-line bg-white hover:border-forest-700/40',
                    !v.inStock && 'cursor-not-allowed opacity-50',
                  )}
                >
                  <input type="radio" name="variant" value={v.id} checked={v.id === variant.id} disabled={!v.inStock} onChange={() => { setVariantId(v.id); setQty(1); }} className="sr-only" />
                  <span className="font-extrabold">{v.label}</span>
                  {v.id === bestValue && <span className="absolute -top-2.5 right-3 rounded-full bg-lime-300 px-2 py-0.5 text-[0.65rem] font-extrabold text-forest-900">Best value</span>}
                  {v.price <= 0 || !v.inStock ? (
                    <span className="text-sm text-charcoal-500">{v.price <= 0 ? 'Price soon' : 'Out of stock'}</span>
                  ) : (
                    <>
                      <span className="text-sm tabular-nums">
                        <span className="font-bold">{formatINR(v.price)}</span>
                        {discountPercent(v.price, v.mrp) > 0 && (
                          <>
                            <s className="ml-1.5 text-xs text-charcoal-500">{formatINR(v.mrp!)}</s>
                            <span className="ml-1.5 text-xs font-extrabold text-tomato-500">{discountPercent(v.price, v.mrp)}% off</span>
                          </>
                        )}
                      </span>
                      {per100Label(v) && <span className="text-xs tabular-nums text-charcoal-500">{per100Label(v)}</span>}
                    </>
                  )}
                </label>
              ))}
            </div>
          </fieldset>

          <div ref={setBuyRow} className="mt-8 flex flex-wrap items-center gap-3">
            {!open ? (
              <p className="rounded-2xl bg-lime-100 px-5 py-3 text-sm font-bold text-forest-800">Coming soon — ordering opens shortly. Stay tuned!</p>
            ) : !reach.ok ? (
              <p className="flex items-center gap-2 rounded-2xl bg-ivory-100 px-4 py-3 text-sm font-semibold text-charcoal-700">
                <MapPinOff className="size-5 shrink-0" /> {reach.message}
              </p>
            ) : variant.inStock ? (
              <>
                <QuantityStepper tone="light" value={qty} max={Math.max(1, remaining)} label={product.name} onChange={(n) => setQty(Math.max(1, n))} />
                <Button
                  variant="buy"
                  size="lg"
                  className="flex-1 sm:flex-none"
                  icon={<ShoppingBag className="size-5" />}
                  disabled={remaining < 1}
                  onClick={add}
                >
                  {remaining < 1 ? 'Maximum in cart' : `Add to cart · ${amount}`}
                </Button>
                <Button variant="buyOutline" size="lg" className="w-full sm:w-auto" onClick={buyNow}>
                  Buy now
                </Button>
              </>
            ) : product.shop && !product.shop.isOpen ? (
              <p className="rounded-2xl bg-turmeric-100 px-4 py-3 text-sm font-semibold text-turmeric-800">
                {product.shop.name} is closed right now.{' '}
                {product.shop.reopensAt ? `It opens again ${reopensLabel(product.shop.reopensAt)}.` : 'You can order once it opens again.'}
              </p>
            ) : (
              <StockAlertButton variantId={variant.id} label={`${product.name} (${variant.label})`} className="flex-1 sm:flex-none" />
            )}
          </div>
          {inCart > 0 && (
            <p className="mt-3 text-sm font-semibold text-forest-600">
              {inCart} in your cart ·{' '}
              <button type="button" onClick={() => setCartOpen(true)} className="underline underline-offset-2">
                view cart
              </button>
            </p>
          )}
          {variant.lowStock !== null && <p className="mt-2 text-sm font-bold text-turmeric-800">Only {variant.lowStock} left</p>}

          <DeliveryBox product={product} />
          <ProductDetails product={product} />
          <p className="mt-4 flex items-center gap-2 text-xs text-charcoal-500">
            <ShieldCheck className="size-4 text-forest-600" /> Weights of fresh produce can vary slightly by piece.
          </p>
        </div>
      </div>

      <TrustMarquee className="mt-12" />
      <ProductReviews product={product} />
      <ProductQuestions slug={product.slug} />

      {data!.related.length > 0 && (
        <section className="container-page pt-16">
          <SectionHeading eyebrow="You may also like" title={`More from ${product.category.name}`} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {data!.related.slice(0, 4).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {canBuy && !buyRowSeen && (
        <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 flex items-center gap-3 border-t border-line bg-ivory-50 px-4 py-2.5 shadow-lift md:hidden" data-testid="sticky-buy">
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-sm font-bold">{product.name}</p>
            <p className="text-sm tabular-nums text-charcoal-500">
              <span className="font-extrabold text-charcoal-900">{formatINR(variant.price)}</span> / {variant.label}
            </p>
          </div>
          <Button variant="buy" disabled={remaining < 1} onClick={add}>
            {remaining < 1 ? 'Maximum in cart' : 'Add to cart'}
          </Button>
        </div>
      )}
    </div>
  );
}
