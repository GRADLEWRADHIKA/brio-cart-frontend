import { useEffect, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Copy, MapPin, Package, PackageSearch, Phone, Wallet } from 'lucide-react';
import { formatINR } from '@shared/core';
import { orderApi } from '@/api/endpoints';
import { ApiError } from '@/api/client';
import { useGuestOrders } from '@/store/guest-orders';
import { ShippingCard } from '@/components/checkout/ShippingCard';
import { RefundCard } from '@/components/checkout/RefundCard';
import { PayOnDelivery } from '@/components/checkout/RazorpayPay';
import { useContact } from '@/hooks/useStoreInfo';
import { OrderStatusTracker, StatusPill } from '@/components/checkout/OrderStatusTracker';
import { LiveTracking } from '@/components/checkout/LiveTracking';
import { RateOrder } from '@/components/checkout/RateOrder';
import { OrderExtras } from '@/components/account/OrderExtras';
import { useReorder } from '@/hooks/useReorder';
import { EditDeliveryAddress } from '@/components/checkout/EditDeliveryAddress';
import { CreditCard, RotateCcw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button, ButtonLink } from '@/components/ui/Button';
import { EmptyState, ProductImage } from '@/components/ui/misc';
import { BrioMark } from '@/components/ui/Brand';
import { formatDate } from '@/utils';
import { PushPrompt, useArrivedPopup } from '@/components/notifications/RiderArrivedAlert';

function Confetti() {
  // A light shower of leaves for the moment the order is confirmed by the server.
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 18 }, (_, i) => (
        <svg
          key={i}
          viewBox="0 0 20 20"
          className="absolute size-4 motion-safe:animate-[leaf-fall_3.2s_ease-in_forwards] motion-reduce:hidden"
          style={{ left: `${(i * 53) % 100}%`, top: '-8%', animationDelay: `${(i % 6) * 0.18}s`, color: ['var(--color-lime-300)', 'var(--color-leaf-500)', 'var(--color-turmeric-400)', 'var(--color-white)'][i % 4] }}
        >
          <path d="M2 18C2 8 8 2 18 2C18 12 12 18 2 18Z" fill="currentColor" />
        </svg>
      ))}
      <style>{`@keyframes leaf-fall{0%{transform:translateY(0) rotate(0);opacity:1}100%{transform:translateY(420px) rotate(320deg);opacity:0}}`}</style>
    </div>
  );
}

export default function OrderPage() {
  const { orderNumber = '' } = useParams();
  const [params] = useSearchParams();
  const location = useLocation();
  const placed = location.state as { justPlaced?: boolean; siblings?: Array<{ orderNumber: string; accessKey: string | null; sellerName: string; total: number }> } | null;
  const wasPlaced = placed?.justPlaced;
  const deviceKey = useGuestOrders((s) => s.keyFor(orderNumber));
  const key = params.get('key') ?? deviceKey;
  const { phoneDisplay } = useContact();
  const qc = useQueryClient();
  const [copied, setCopied] = useState(false);

  const { data: order, isLoading, error } = useQuery({
    queryKey: ['order', orderNumber, key],
    queryFn: () => orderApi.get(orderNumber, key ?? undefined),
    // Fast polling while the rider is on the road, gentle polling otherwise.
    refetchInterval: (q) => {
      const st = q.state.data?.status;
      if (q.state.data?.refund?.status === 'PROCESSING') return 15_000;
      if (!st || st === 'DELIVERED' || st === 'CANCELLED') return st ? false : 30_000;
      return st === 'OUT_FOR_DELIVERY' ? 4_000 : 15_000;
    },
  });
  const navigate = useNavigate();
  const reorder = useReorder();
  const cancel = useMutation({
    mutationFn: () => orderApi.cancel(orderNumber, key ?? undefined),
    onSuccess: (o) => qc.setQueryData(['order', orderNumber, key], o),
  });

  useEffect(() => {
    document.title = `Order ${orderNumber} — Brio Cart`;
  }, [orderNumber]);
  const arrivedPopup = useArrivedPopup(order);

  if (isLoading) {
    return (
      <div className="container-page max-w-4xl space-y-4 py-12" aria-busy>
        <div className="skeleton h-40 rounded-[2rem]" />
        <div className="skeleton h-72 rounded-[2rem]" />
      </div>
    );
  }
  if (error || !order) {
    const auth = error instanceof ApiError && (error.status === 401 || error.status === 404);
    return (
      <EmptyState
        className="min-h-[50vh] justify-center"
        icon={<PackageSearch className="size-10" strokeWidth={1.5} />}
        title={auth ? 'We couldn’t open this order' : 'Something went wrong'}
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <ButtonLink to="/login">Sign in</ButtonLink>
            <ButtonLink to="/track" variant="outline">
              Track an order
            </ButtonLink>
          </div>
        }
      >
        {auth ? 'Sign in to the account that placed it, or open the link from the device you ordered on.' : (error as Error)?.message}
      </EmptyState>
    );
  }

  /** Other orders from the same checkout (one per seller), shown right after placing. */
  const justPlaced = wasPlaced && order.status !== 'CANCELLED';
  const siblings = placed?.siblings?.filter((o) => o.orderNumber !== order.orderNumber) ?? [];

  return (
    <div className="container-page max-w-5xl py-8 sm:py-12">
      {arrivedPopup}
      {order.status !== 'DELIVERED' && order.status !== 'CANCELLED' && !order.shipping && (
        <PushPrompt className="mb-4" text="Get an alert on your phone when your rider arrives, even if this page is closed." />
      )}
      <section className="relative overflow-hidden rounded-3xl border border-mint-200 bg-gradient-to-br from-mint-50 to-mint-100 p-6 sm:p-10">
        {justPlaced && <Confetti />}
        <div className="relative z-10 grid items-center gap-6 md:grid-cols-[14rem_1fr]">
          <div className="relative mx-auto hidden size-44 place-items-center md:grid" aria-hidden>
            <span className="absolute inset-x-4 bottom-2 h-6 rounded-full bg-leaf-500/20 blur-md" />
            <span className="grid size-36 place-items-center rounded-[2.25rem] bg-white shadow-lift">
              <BrioMark className="h-20 w-auto" />
            </span>
          </div>
          <div className="text-center md:text-left">
            {justPlaced ? (
              <>
                <span className="mx-auto grid size-14 place-items-center rounded-full bg-leaf-600 text-white shadow-lg md:mx-0">
                  <Check className="size-7" strokeWidth={3} />
                </span>
                <h1 className="mt-4 font-sans text-3xl font-bold tracking-tight text-charcoal-900 sm:text-4xl">Order Confirmed!</h1>
                <p className="mt-2 max-w-xl text-charcoal-700">
                  Thank you{order.customer.name ? `, ${order.customer.name.split(' ')[0]}` : ''}!{' '}
                  {order.shop
                    ? `Your order has been sent to ${order.shop.name}. They’ll confirm it shortly and a Brio Cart rider will deliver it`
                    : 'Your order has been placed successfully. We’ll confirm it shortly and deliver'}{' '}
                  {order.deliverySlot ? `in your slot, ${order.deliverySlot}` : 'soon'}.
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold text-forest-600">{order.shop ? `Order from ${order.shop.name}` : 'Order details'}</p>
                <h1 className="mt-1 font-sans text-3xl font-bold tracking-tight text-charcoal-900 sm:text-4xl">Order {order.orderNumber}</h1>
                <p className="mt-1 text-charcoal-500">Placed {formatDate(order.createdAt)}</p>
              </>
            )}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3 md:justify-start">
              <p className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2" data-testid="order-number">
                <span className="text-sm text-charcoal-500">Order ID:</span>
                <span className="font-mono font-bold tracking-wide">#{order.orderNumber}</span>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(order.orderNumber);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  }}
                  className="grid size-7 place-items-center rounded-full hover:bg-ivory-100"
                  aria-label="Copy order number"
                >
                  {copied ? <Check className="size-4 text-forest-600" /> : <Copy className="size-4" />}
                </button>
              </p>
              <StatusPill status={order.status} />
            </div>
          </div>
        </div>
      </section>

      {siblings.length > 0 && (
        <section className="mt-6 rounded-[1.75rem] border border-line bg-white p-5" aria-label="Other orders from this checkout" data-testid="sibling-orders">
          <h2 className="font-sans text-base font-extrabold text-forest-900">Your checkout became {siblings.length + 1} orders</h2>
          <p className="mt-1 text-sm text-charcoal-500">Items from different sellers are packed and delivered as separate orders. This page shows the {order.shop?.name ?? 'Brio Cart'} order.</p>
          <ul className="mt-3 divide-y divide-line text-sm">
            {siblings.map((o) => (
              <li key={o.orderNumber} className="flex items-center justify-between gap-3 py-2">
                <span>
                  <span className="font-bold">{o.sellerName}</span> · <span className="font-mono">{o.orderNumber}</span>
                </span>
                <Link to={`/orders/${o.orderNumber}${o.accessKey ? `?key=${encodeURIComponent(o.accessKey)}` : ''}`} className="font-bold text-forest-700 underline underline-offset-2">
                  View order
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ShippingCard order={order} className="mt-6" accessKey={key ?? undefined} tracking />

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          {order.paymentMethod === 'ONLINE' && order.paymentStatus === 'UNPAID' && order.status !== 'CANCELLED' && (
            <div className="flex flex-wrap items-center gap-4 rounded-[1.75rem] border-2 border-dashed border-turmeric-400 bg-turmeric-100 p-5">
              <CreditCard className="size-7 text-turmeric-800" />
              <div className="min-w-[14rem] flex-1">
                <p className="font-extrabold text-forest-900">Payment pending</p>
                <p className="text-sm text-charcoal-700">Pay now, or pay when your order arrives.</p>
              </div>
              <Button onClick={() => navigate(`/pay/${order.orderNumber}${key ? `?key=${encodeURIComponent(key)}` : ''}`)}>Pay {formatINR(order.total)}</Button>
              <PayOnDelivery orderNumber={order.orderNumber} accessKey={key ?? undefined} />
            </div>
          )}
          <RefundCard order={order} />
          <LiveTracking order={order} />
          <RateOrder order={order} accessKey={key ?? undefined} queryKey={['order', orderNumber, key]} />
          <OrderExtras order={order} accessKey={key} />
          <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6" aria-labelledby="items-h">
            <h2 id="items-h" className="flex items-center gap-2 font-sans text-lg font-bold tracking-tight text-charcoal-900">
              <Package className="size-5 text-forest-600" /> Order Details ({order.items.length})
            </h2>
            <ul className="mt-4 divide-y divide-line">
              {order.items.map((i) => (
                <li key={i.id} className="flex items-center gap-3 py-3">
                  <ProductImage src={i.imageUrl} alt="" className="size-14 shrink-0 rounded-xl bg-ivory-100 p-1" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold">{i.productName}</span>
                    <span className="text-sm text-charcoal-500">
                      {i.variantLabel} · {i.quantity} × {formatINR(i.unitPrice)}
                    </span>
                  </span>
                  <span className="font-bold tabular-nums">{formatINR(i.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-2 border-t border-dashed border-line pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-charcoal-500">Subtotal</dt><dd className="font-bold tabular-nums">{formatINR(order.subtotal)}</dd></div>
              {order.discount > 0 && <div className="flex justify-between text-forest-600"><dt>Discount</dt><dd className="font-bold">−{formatINR(order.discount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-charcoal-500">Delivery</dt><dd className="font-bold tabular-nums">{order.deliveryFee ? formatINR(order.deliveryFee) : 'FREE'}</dd></div>
              <div className="flex items-baseline justify-between rounded-xl bg-mint-50 px-4 py-3"><dt className="font-bold">{order.paymentStatus === 'PAID' || order.refund ? 'Total Paid' : 'Total'}</dt><dd className="text-2xl font-extrabold tabular-nums">{formatINR(order.total)}</dd></div>
            </dl>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-line bg-white p-5 shadow-soft">
              <h2 className="flex items-center gap-2 font-sans text-sm font-extrabold uppercase tracking-wider text-charcoal-500"><MapPin className="size-4" /> Delivering to</h2>
              <p className="mt-3 font-bold">{order.customer.name}</p>
              <p className="text-sm text-charcoal-700">
                {order.customer.house}, {order.customer.street}
                {order.customer.landmark && `, ${order.customer.landmark}`}
                <br />
                {order.customer.areaName}, Lucknow
              </p>
              <p className="mt-1 text-sm text-charcoal-500">+91 {order.customer.phone}</p>
              {order.customer.instructions && <p className="mt-2 rounded-xl bg-ivory-100 p-2 text-sm">“{order.customer.instructions}”</p>}
              {!['DELIVERED', 'CANCELLED'].includes(order.status) && (
                <EditDeliveryAddress order={order} accessKey={key ?? undefined} onSaved={(o) => qc.setQueryData(['order', orderNumber, key], o)} />
              )}
            </div>
            <div className="rounded-2xl border border-line bg-white p-5 shadow-soft">
              <h2 className="flex items-center gap-2 font-sans text-sm font-extrabold uppercase tracking-wider text-charcoal-500"><Wallet className="size-4" /> Payment</h2>
              <p className="mt-3 font-bold">{order.paymentMethodLabel}</p>
              <p className="text-sm text-charcoal-700">{order.refund ? (order.refund.status === 'DONE' ? 'Refunded' : 'Refund in progress') : order.paymentStatus === 'REFUNDED' ? 'Refunded' : order.status === 'CANCELLED' && order.paymentStatus === 'UNPAID' ? 'Nothing was charged' : order.paymentStatus === 'PAID' ? 'Paid' : order.paymentStatus === 'DEMO_PAID' ? 'Paid (demo payment — no money charged)' : order.paymentMethod === 'ONLINE' ? 'Awaiting online payment' : `Pay ${formatINR(order.total)} on delivery`}</p>
              {order.deliverySlot && (
                <>
                  <h3 className="mt-4 text-sm font-extrabold uppercase tracking-wider text-charcoal-500">Slot</h3>
                  <p className="font-bold">{order.deliverySlot}</p>
                </>
              )}
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6" aria-labelledby="track-h">
            <h2 id="track-h" className="mb-5 flex items-center gap-2 font-sans text-lg font-bold tracking-tight text-charcoal-900"><MapPin className="size-5 text-forest-600" /> Order Tracking</h2>
            <OrderStatusTracker order={order} />
            <p className="mt-5 text-xs text-charcoal-500">Status updates come from our team as your order progresses. This page refreshes automatically.</p>
          </section>
          <section className="rounded-2xl bg-mint-50 p-5">
            <p className="text-sm font-bold text-forest-900">Questions about this order?</p>
            <p className="mt-2 flex items-center gap-2 text-sm text-charcoal-700">
              <Phone className="size-4 text-forest-600" /> Call or WhatsApp <span className="select-all font-bold text-forest-800">{phoneDisplay}</span>
            </p>
          </section>
          {order.canCancel && (
            <Button
              variant="ghost"
              block
              loading={cancel.isPending}
              onClick={() => window.confirm(order.paymentMethod === 'ONLINE' && order.paymentStatus === 'PAID' ? `Cancel this order? ${formatINR(order.total)} will go back to the UPI, card or bank you paid with.` : 'Cancel this order?') && cancel.mutate()}
              className="text-error-600 hover:bg-tomato-100"
            >
              Cancel order
            </Button>
          )}
          {cancel.error && <p className="text-center text-sm font-semibold text-tomato-500">{(cancel.error as Error).message}</p>}
          {(order.status === 'DELIVERED' || order.status === 'CANCELLED') && (
            <Button block icon={<RotateCcw className="size-4" />} loading={reorder.isPending} onClick={() => reorder.mutate(order)}>
              Order again
            </Button>
          )}
          <ButtonLink to="/shop" variant="outline" block>
            Continue shopping
          </ButtonLink>
          <p className="text-center text-xs text-charcoal-500">
            <Link to="/track" className="underline">All orders on this device</Link>
          </p>
        </aside>
      </div>
    </div>
  );
}
