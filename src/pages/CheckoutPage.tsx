import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { Crosshair, AlertCircle, ArrowLeft, ArrowRight, Banknote, CalendarDays, ClipboardList, Clock3, CreditCard, Lock, MapPin, Plus, QrCode, ShieldCheck, ShoppingBag, ShoppingBasket, Tag, Truck, X } from 'lucide-react';
import { addressFields, computeSplitTotals, formatINR, hasPermission, INDIAN_STATES, type PaymentMethod } from '@shared';
import { accountApi, catalogApi, orderApi } from '@/api/endpoints';
import { ApiError } from '@/api/client';
import { useCart } from '@/store/cart';
import { usePrefs } from '@/store/prefs';
import { useGuestOrders } from '@/store/guest-orders';
import { useAuth } from '@/hooks/useAuth';
import { useCartTotals } from '@/hooks/useCartTotals';
import { useCartValidation } from '@/hooks/useCartValidation';
import { SlotPicker } from '@/components/checkout/SlotPicker';
import { useContact, useStoreInfo } from '@/hooks/useStoreInfo';
import { Checkbox, SelectField, TextAreaField, TextField } from '@/components/forms/Field';
import { SellerSplit, TotalsTable } from '@/components/cart/CartBits';
import { Button, ButtonLink } from '@/components/ui/Button';
import { EmptyState, ProductImage } from '@/components/ui/misc';
import { cn, newIdempotencyKey } from '@/utils';
import { PinLocation, type Pin } from '@/components/checkout/PinLocation';
import { detectedStreet, useDetectLocation } from '@/hooks/useDetectLocation';

const formSchema = z.object({
  ...addressFields,
  instructions: z.string().trim().max(300).optional(),
  deliverySlot: z.string().optional(),
  paymentMethod: z.enum(['COD', 'UPI_ON_DELIVERY', 'ONLINE']),
  confirmed: z.boolean().refine((v) => v, 'Please confirm your order details'),
  saveAddress: z.boolean().optional(),
  rememberDetails: z.boolean().optional(),
});
type FormIn = z.input<typeof formSchema>;
type FormOut = z.output<typeof formSchema>;

const IDEM_KEY = 'briocart.checkout.idem';

/** Same payload → same key (safe retries); edited payload → fresh key. */
function idempotencyKeyFor(signature: string) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(IDEM_KEY) ?? 'null') as { sig: string; key: string } | null;
    if (saved?.sig === signature) return saved.key;
    const key = newIdempotencyKey();
    sessionStorage.setItem(IDEM_KEY, JSON.stringify({ sig: signature, key }));
    return key;
  } catch {
    return newIdempotencyKey();
  }
}

const PAYMENT_CARDS: Array<{ id: PaymentMethod; title: string; body: string; icon: typeof Banknote; chips?: string[] }> = [
  { id: 'ONLINE', title: 'UPI / Credit / Debit Card / Net Banking', body: 'Pay securely online now (Google Pay, PhonePe, Paytm, cards).', icon: CreditCard, chips: ['GPay', 'PhonePe', 'Paytm', 'VISA', 'RuPay'] },
  { id: 'UPI_ON_DELIVERY', title: 'UPI on Delivery', body: 'Scan & pay with GPay, PhonePe or Paytm at your door.', icon: QrCode },
  { id: 'COD', title: 'Cash on Delivery (COD)', body: 'Pay in cash when your order is delivered.', icon: Banknote },
];

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { phoneDisplay } = useContact();
  const { user } = useAuth();
  const { data: store } = useStoreInfo();
  const { totals, orderable, lines, rules, groups } = useCartTotals();
  const validation = useCartValidation();
  const clearCart = useCart((s) => s.clear);
  const applyValidation = useCart((s) => s.applyValidation);
  const prefs = usePrefs();
  const rememberGuestOrder = useGuestOrders((s) => s.remember);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const addresses = useQuery({ queryKey: ['account', 'addresses'], queryFn: accountApi.addresses, enabled: !!user });

  const slots = useMemo(() => store?.settings.deliverySlots ?? [], [store]);
  const methods = store?.settings.paymentMethods;
  const saved = prefs.savedDetails;

  const form = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(formSchema),
    mode: 'onTouched',
    defaultValues: {
      name: saved?.name ?? user?.name ?? '',
      phone: saved?.phone ?? user?.phone ?? '',
      areaId: prefs.areaId ?? '',
      house: saved?.house ?? '',
      street: saved?.street ?? '',
      landmark: saved?.landmark ?? '',
      instructions: '',
      deliverySlot: '',
      paymentMethod: 'COD',
      confirmed: false,
      saveAddress: true,
      rememberDetails: !!saved,
    },
  });
  const { register, handleSubmit, setValue, setError, control, formState } = form;
  const errors = formState.errors;
  const paymentMethod = useWatch({ control, name: 'paymentMethod' });
  const deliverySlot = useWatch({ control, name: 'deliverySlot' });
  const watched = useWatch({ control });

  useEffect(() => {
    document.title = 'Checkout — Brio Cart';
  }, []);
  useEffect(() => {
    if (slots.length && !form.getValues('deliverySlot')) setValue('deliverySlot', slots[0]);
  }, [slots, setValue, form]);
  // Admin-defined slots with capacity replace the plain slot labels when the store has set them up.
  const slotDays = useQuery({ queryKey: ['delivery-slots'], queryFn: () => catalogApi.deliverySlots(3), refetchInterval: 60_000 });
  const bookable = !!slotDays.data?.some((d) => d.slots.length > 0);
  const [booking, setBooking] = useState<{ slotId: string; date: string } | null>(null);
  /** Delivery outside Brio Cart's areas by courier; starts on when the shopper chose such a PIN code. */
  const [courier, setCourier] = useState(!!prefs.courier);
  const [ship, setShip] = useState({ state: prefs.courier?.state ?? '', city: prefs.courier?.city ?? '', pincode: prefs.courier?.pincode ?? '' });
  const etas = store?.settings.eta ?? { local: 'Next morning', city: '1–3 days', india: 'Within 7 days' };
  const courierEta = ship.pincode.startsWith('226') ? etas.city : etas.india;
  const shipOk = !!ship.state && ship.city.trim().length >= 2 && /^[1-9]\d{5}$/.test(ship.pincode.trim());
  const courierCheck = useQuery({
    queryKey: ['courier-check', ship.state, orderable.map((l) => `${l.variantId}:${l.quantity}`).join('|')],
    queryFn: () => catalogApi.validateCart(orderable.map((l) => ({ variantId: l.variantId, quantity: l.quantity })), undefined, ship.state),
    enabled: courier && !!ship.state && orderable.length > 0,
  });
  const courierIssues = courier ? (courierCheck.data?.issues ?? []) : [];
  const chooseCourier = (on: boolean) => {
    setCourier(on);
    setValue('areaId', on ? 'courier' : (prefs.areaId ?? ''), { shouldValidate: false });
  };
  /** "Use my current location": PIN code, delivery type and street from GPS; the customer adds the house number. */
  const gps = useDetectLocation();
  const fillFromLocation = async () => {
    const d = await gps.detect();
    if (!d) return;
    const loc = d.location;
    if (loc.areas.length) {
      setCourier(false);
      setValue('areaId', loc.areas[0]!.id, { shouldValidate: true });
      setPin(d.coords);
    } else {
      setCourier(true);
      setValue('areaId', 'courier', { shouldValidate: false });
      setShip({ state: loc.state ?? '', city: loc.city ?? d.address.city ?? '', pincode: loc.pincode });
    }
    const street = detectedStreet(d);
    if (street) setValue('street', street.slice(0, 120), { shouldValidate: true });
    setTimeout(() => document.querySelector<HTMLInputElement>('input[autocomplete="address-line1"]')?.focus(), 50);
  };
  const wallet = useQuery({ queryKey: ['account', 'wallet'], queryFn: accountApi.wallet, enabled: hasPermission(user?.role, 'wallet:view_own') });
  const credit = wallet.data?.balance ?? 0;
  const [useCredit, setUseCredit] = useState(false);
  const bookedLabel = booking && slotDays.data?.find((d) => d.date === booking.date)?.slots.find((x) => x.id === booking.slotId)?.label;
  const standardText = bookable ? (bookedLabel && booking ? `${bookedLabel} on ${booking.date}` : '') : deliverySlot;
  // Shops with their own delivery timings: the customer picks a standard slot or one of the shop's.
  const [shopSlots, setShopSlots] = useState<Record<string, string>>({});
  const timedShops = courier ? [] : (validation.result?.groups ?? []).flatMap((g) => (g.shop?.deliverySlots?.length ? [{ id: g.shop.id, name: g.shop.name, slots: g.shop.deliverySlots }] : []));
  const ownTimings = timedShops.flatMap((s) => (shopSlots[s.id] && s.slots.includes(shopSlots[s.id]!) ? [{ ...s, label: shopSlots[s.id]! }] : []));
  /** A standard slot is still needed for any order not on a shop's own timing. */
  const needsStandard = ownTimings.length < (validation.result?.groups?.length ?? Infinity);
  const slotText = [needsStandard ? standardText : '', ...ownTimings.map((t) => `${t.name}: ${t.label}`)].filter(Boolean).join('; ');
  // Cart and checkout totals follow the chosen area's fee rules.
  const setPrefArea = prefs.setArea;
  useEffect(() => {
    if (watched.areaId) setPrefArea(watched.areaId);
  }, [watched.areaId, setPrefArea]);
  useEffect(() => {
    if (user && !form.getValues('name')) setValue('name', user.name);
    if (user && !form.getValues('phone')) setValue('phone', user.phone);
  }, [user, setValue, form]);
  // Prefill from the default saved address for signed-in customers.
  useEffect(() => {
    const def = addresses.data?.find((a) => a.isDefault && a.area.isActive);
    if (def && !form.getValues('house')) applyAddress(def.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addresses.data]);

  /** Pinned door location, from "Pin my exact location" or a saved address. */
  const [pin, setPin] = useState<Pin | null>(null);

  function applyAddress(id: string) {
    const a = addresses.data?.find((x) => x.id === id);
    if (!a) return;
    setPin(a.lat != null && a.lng != null ? { lat: a.lat, lng: a.lng } : null);
    const opts = { shouldValidate: true };
    setValue('name', a.name, opts);
    setValue('phone', a.phone, opts);
    setValue('areaId', a.area.isActive ? a.areaId : '', opts);
    setValue('house', a.house, opts);
    setValue('street', a.street, opts);
    setValue('landmark', a.landmark ?? '', opts);
  }

  const areaName = useMemo(() => store?.areas.find((a) => a.id === watched.areaId)?.name, [store, watched.areaId]);

  // Coupons are validated (and later re-applied) by the server; the client only displays the result.
  const [couponInput, setCouponInput] = useState('');
  const [couponCode, setCouponCode] = useState<string | null>(null);
  const couponCheck = useQuery({
    queryKey: ['coupon', couponCode, orderable.map((l) => `${l.variantId}:${l.quantity}`).join('|')],
    queryFn: () => catalogApi.validateCart(orderable.map((l) => ({ variantId: l.variantId, quantity: l.quantity })), couponCode!),
    enabled: !!couponCode && orderable.length > 0,
  });
  const couponOk = couponCode && couponCheck.data?.coupon ? couponCheck.data.coupon : null;
  const couponError = couponCode ? couponCheck.data?.couponError ?? null : null;
  const shown = useMemo(() => {
    if (!couponOk) return { totals, groups };
    const split = computeSplitTotals(
      groups.map((g) => g.lines.map((l) => ({ unitPrice: l.unitPrice, quantity: l.quantity }))),
      rules,
      { amount: couponOk.discount, label: `Coupon ${couponOk.code}` },
    );
    return { totals: split.totals, groups: groups.map((g, i) => ({ ...g, totals: split.groups[i]! })) };
  }, [couponOk, groups, rules, totals]);
  // A courier order has no delivery fee yet: Brio Cart sets the shipping cost after the shop confirms.
  const shownTotals = courier && courierCheck.data ? courierCheck.data.totals : shown.totals;

  if (lines.length === 0) {
    return (
      <EmptyState className="min-h-[60vh] justify-center" icon={<ShoppingBasket className="size-11" strokeWidth={1.4} />} title="Nothing to check out yet" action={<ButtonLink to="/shop">Browse groceries</ButtonLink>}>
        Your cart is empty.
      </EmptyState>
    );
  }

  const belowMin = rules.minOrderAmount > 0 && !totals.meetsMinimum;
  const closed = store && !store.settings.acceptingOrders;

  const onSubmit = async (v: FormOut) => {
    setServerError(null);
    if (methods && !methods[v.paymentMethod]) {
      setError('paymentMethod', { message: 'Please choose an available payment method' });
      return;
    }
    const items = orderable.map((l) => ({ variantId: l.variantId, quantity: l.quantity }));
    if (items.length === 0) {
      setServerError('None of the items in your cart can be ordered right now.');
      return;
    }
    const payload = {
      customer: {
        name: v.name,
        phone: v.phone,
        areaId: courier ? 'courier' : v.areaId,
        house: v.house,
        street: v.street,
        landmark: v.landmark,
        instructions: v.instructions || undefined,
        ...(pin && !courier ? pin : {}),
      },
      deliverySlot: courier || bookable ? undefined : v.deliverySlot || undefined,
      deliverySlotId: !courier && bookable ? booking?.slotId : undefined,
      deliveryDate: !courier && bookable ? booking?.date : undefined,
      shopSlots: ownTimings.length ? Object.fromEntries(ownTimings.map((t) => [t.id, t.label])) : undefined,
      shipTo: courier ? { state: ship.state, city: ship.city.trim(), pincode: ship.pincode.trim() } : undefined,
      paymentMethod: v.paymentMethod,
      items,
      couponCode: couponOk?.code,
      confirmed: true as const,
      saveAddress: user ? !!v.saveAddress : undefined,
      useWalletCredit: credit > 0 && useCredit ? true : undefined,
    };
    if (courier && (!shipOk || courierIssues.length)) {
      setServerError(shipOk ? 'Some items can’t be shipped to that state. Remove them from your cart first.' : 'Enter the state, city and PIN code for courier delivery.');
      return;
    }
    if (!courier && bookable && !booking && needsStandard) {
      setServerError('Please choose a delivery slot.');
      return;
    }
    const idempotencyKey = idempotencyKeyFor(JSON.stringify(payload));
    setSubmitting(true);
    try {
      const { order, orders = [order] } = await orderApi.create({ ...payload, idempotencyKey });
      // Only now — after the backend acknowledged the order — do we treat it as placed.
      try {
        sessionStorage.removeItem(IDEM_KEY);
      } catch {
        /* ignore */
      }
      prefs.setArea(v.areaId);
      prefs.setSavedDetails(v.rememberDetails ? { name: v.name, phone: v.phone, house: v.house, street: v.street, landmark: v.landmark } : null);
      // A cart with items from several sellers comes back as one order per seller.
      for (const o of orders) {
        if (o.accessKey) rememberGuestOrder({ orderNumber: o.orderNumber, accessKey: o.accessKey, total: o.total, createdAt: o.createdAt });
      }
      clearCart();
      const keyQs = order.accessKey ? `?key=${encodeURIComponent(order.accessKey)}` : '';
      const siblings = orders.map((o) => ({ orderNumber: o.orderNumber, accessKey: o.accessKey ?? null, sellerName: o.shop?.name ?? 'Brio Cart', total: o.total }));
      if (order.paymentMethod === 'ONLINE') navigate(`/pay/${order.orderNumber}${keyQs}`, { replace: true });
      else navigate(`/orders/${order.orderNumber}${keyQs}`, { replace: true, state: { justPlaced: true, siblings: siblings.length > 1 ? siblings : undefined } });
    } catch (e) {
      if (e instanceof ApiError) {
        if (e.code === 'CART_CHANGED' && e.details?.issues) {
          applyValidation({ lines: [], issues: e.details.issues as never });
          setServerError('Some items changed while you were checking out. Please review your cart below and place the order again.');
        } else if (e.details?.fields) {
          for (const [k, msg] of Object.entries(e.details.fields)) {
            if (k === 'couponCode') setCouponCode(null);
            else setError(k.replace(/^customer\./, '') as keyof FormIn, { message: msg });
          }
          setServerError(e.message);
        } else {
          setServerError(e.message);
        }
      } else setServerError('Something went wrong. Please try again.');
      // The confirmation must be given again after any failure.
      setValue('confirmed', false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container-page py-8 sm:py-12">
      <div className="flex items-center gap-3">
        <Link to="/cart" className="grid size-10 place-items-center rounded-full border border-line hover:bg-ivory-100" aria-label="Back to cart">
          <ArrowLeft className="size-5" />
        </Link>
        <div>
          <h1 className="font-sans text-2xl font-bold tracking-tight text-charcoal-900 sm:text-3xl">Complete Your Order</h1>
          <p className="text-sm text-charcoal-500">Review your items, set delivery details and place your order.</p>
        </div>
      </div>
      <p className="mt-4 flex items-center gap-2 text-sm text-charcoal-500">
        <Lock className="size-4" />
        {user ? `Signed in as ${user.name}` : (
          <>
            Checking out as a guest. <Link to="/login?next=/checkout" className="font-bold text-forest-700 underline underline-offset-2">Sign in</Link> to save addresses and see order history.
          </>
        )}
      </p>

      {closed && (
        <p className="mt-6 flex gap-2 rounded-2xl bg-tomato-100 p-4 font-semibold text-error-600" role="alert">
          <AlertCircle className="size-5 shrink-0" /> Coming soon — we’re not taking orders yet. Ordering opens shortly.
        </p>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_24rem]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6" aria-labelledby="addr-h">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="addr-h" className="flex items-center gap-2 font-sans text-lg font-bold tracking-tight text-charcoal-900">
                <MapPin className="size-5 text-forest-600" /> Delivery Address
              </h2>
              {addresses.data && addresses.data.length > 0 && (
                <select className="h-10 rounded-full border border-line bg-ivory-50 px-3 text-sm font-bold" defaultValue="" onChange={(e) => applyAddress(e.target.value)} aria-label="Use a saved address">
                  <option value="" disabled>
                    Use a saved address
                  </option>
                  {addresses.data.map((a) => (
                    <option key={a.id} value={a.id} disabled={!a.area.isActive}>
                      {a.label ?? a.house} · {a.area.name}
                      {!a.area.isActive ? ' (not serviceable)' : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <TextField label="Full name" autoComplete="name" {...register('name')} error={errors.name?.message} />
              <TextField label="Mobile number" type="tel" inputMode="numeric" autoComplete="tel-national" prefix="+91" maxLength={14} {...register('phone')} error={errors.phone?.message} hint="We’ll call this number if we need to reach you." />
              <div className="sm:col-span-2">
                <Button type="button" variant="outline" size="sm" icon={<Crosshair className="size-4" />} loading={gps.busy} onClick={() => void fillFromLocation()}>
                  Use my current location
                </Button>
                {gps.error ? (
                  <p role="alert" className="mt-1 text-xs font-semibold text-tomato-500">
                    {gps.error}
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-charcoal-500">Fills in your PIN code and street. Just add your house number.</p>
                )}
              </div>
              <div className="flex gap-2 sm:col-span-2" role="radiogroup" aria-label="Where to deliver">
                {[
                  { on: false, label: 'Our Lucknow localities' },
                  { on: true, label: 'Anywhere else in India (courier)' },
                ].map((o) => (
                  <button key={o.label} type="button" role="radio" aria-checked={courier === o.on} onClick={() => chooseCourier(o.on)} className={cn('flex-1 rounded-2xl border-2 px-3 py-2.5 text-sm font-bold', courier === o.on ? 'border-forest-700 bg-mint-50' : 'border-line')}>
                    {o.label}
                  </button>
                ))}
              </div>
              {courier ? (
                <>
                  <p className="rounded-2xl bg-ivory-100 p-3 text-sm text-charcoal-700 sm:col-span-2">
                    Grocery and Handmade go by courier and usually arrive <b>{courierEta.toLowerCase()}</b>. Fresh fruit and vegetables are delivered only in our Lucknow localities. After your order is confirmed we’ll tell you the shipping cost and date; it’s added to the total.
                  </p>
                  <label className="text-sm font-bold">
                    State
                    <select value={ship.state} onChange={(e) => setShip({ ...ship, state: e.target.value })} className="mt-1 h-12 w-full rounded-2xl border border-line bg-white px-3 font-normal" aria-label="State">
                      <option value="">Choose your state</option>
                      {INDIAN_STATES.map(([code, name]) => (
                        <option key={code} value={code}>{name}</option>
                      ))}
                    </select>
                  </label>
                  <label className="text-sm font-bold">
                    City
                    <input value={ship.city} onChange={(e) => setShip({ ...ship, city: e.target.value })} maxLength={60} className="mt-1 h-12 w-full rounded-2xl border border-line px-3 font-normal" aria-label="City" />
                  </label>
                  <label className="text-sm font-bold">
                    PIN code
                    <input value={ship.pincode} onChange={(e) => setShip({ ...ship, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })} inputMode="numeric" className="mt-1 h-12 w-full rounded-2xl border border-line px-3 font-normal" aria-label="PIN code" />
                  </label>
                  {courierIssues.length > 0 && (
                    <ul className="space-y-1 rounded-2xl bg-tomato-100 p-3 text-sm font-semibold text-error-600 sm:col-span-2" role="alert">
                      {courierIssues.map((i) => (
                        <li key={i.variantId}>{i.message}</li>
                      ))}
                    </ul>
                  )}
                </>
              ) : (
                <SelectField label="Delivery area" {...register('areaId')} error={errors.areaId?.message} className="sm:col-span-2" hint={areaName ? `Lucknow — we deliver to ${areaName}.` : 'We currently deliver only to these Lucknow localities.'}>
                  <option value="">Choose your locality</option>
                  {store?.areas.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                      {a.pincode ? ` (${a.pincode})` : ''}
                    </option>
                  ))}
                </SelectField>
              )}
              <TextField label="House / flat / building" autoComplete="address-line1" placeholder="e.g. B-12, Shanti Apartments" {...register('house')} error={errors.house?.message} />
              <TextField label="Street / area details" autoComplete="address-line2" placeholder="e.g. Sector C, near park" {...register('street')} error={errors.street?.message} />
              <TextField label="Landmark" optional placeholder="e.g. Opposite Kapoorthala market" {...register('landmark')} error={errors.landmark?.message} />
              <TextAreaField label="Delivery instructions" optional rows={2} placeholder="e.g. Ring the bell once, leave with the guard" {...register('instructions')} error={errors.instructions?.message} className="sm:col-span-2" />
              {!courier && <PinLocation value={pin} onChange={setPin} className="sm:col-span-2" />}
            </div>
            <div className="mt-5 space-y-3">
              {user ? (
                <Checkbox label="Save this address to my account" {...register('saveAddress')} />
              ) : (
                <Checkbox label="Remember my details on this device" description="Stored only on this device to speed up your next order." {...register('rememberDetails')} />
              )}
              {credit > 0 && (
                <Checkbox label={`Use my store credit (${formatINR(credit)} available)`} description="Taken off the amount to pay, up to the order total." checked={useCredit} onChange={(e) => setUseCredit(e.target.checked)} />
              )}
            </div>
          </section>

          {!courier && bookable && slotDays.data && (
            <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6" aria-labelledby="slot-h">
              <h2 id="slot-h" className="flex items-center gap-2 font-sans text-lg font-bold tracking-tight text-charcoal-900">
                <CalendarDays className="size-5 text-forest-600" /> Delivery Date &amp; Time Slot
              </h2>
              <p className="mb-4 mt-1 text-sm text-charcoal-500">{store?.settings.deliveryNote}</p>
              <SlotPicker days={slotDays.data} value={booking} onChange={setBooking} />
            </section>
          )}
          {!courier && !bookable && slots.length > 0 && (
            <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6" aria-labelledby="slot-h">
              <h2 id="slot-h" className="flex items-center gap-2 font-sans text-lg font-bold tracking-tight text-charcoal-900">
                <CalendarDays className="size-5 text-forest-600" /> Delivery Date &amp; Time Slot
              </h2>
              <p className="mt-1 text-sm text-charcoal-500">{store?.settings.deliveryNote}</p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Delivery slot">
                {slots.map((s) => (
                  <label key={s} className={cn('flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-4 transition', deliverySlot === s ? 'border-forest-700 bg-mint-50' : 'border-line hover:border-forest-700/40')}>
                    <input type="radio" value={s} {...register('deliverySlot')} className="size-4 accent-forest-700" />
                    <span>
                      <span className="block font-bold">Tomorrow</span>
                      <span className="text-sm text-charcoal-500">{s}</span>
                    </span>
                  </label>
                ))}
              </div>
            </section>
          )}

          {timedShops.map((s) => {
            const chosen = s.slots.includes(shopSlots[s.id] ?? '') ? shopSlots[s.id]! : '';
            const options = [{ value: '', title: 'Standard slot', sub: standardText || 'The delivery slot you choose above' }, ...s.slots.map((x) => ({ value: x, title: `${s.name}’s timing`, sub: x }))];
            return (
              <section key={s.id} className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6" aria-labelledby={`shop-slot-${s.id}`}>
                <h2 id={`shop-slot-${s.id}`} className="flex items-center gap-2 font-sans text-lg font-bold tracking-tight text-charcoal-900">
                  <Clock3 className="size-5 text-forest-600" /> Delivery time for {s.name}
                </h2>
                <p className="mt-1 text-sm text-charcoal-500">{s.name} also delivers at its own times. Pick the standard slot or one of the shop’s timings for its items.</p>
                <div className="mt-5 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label={`Delivery time for ${s.name}`}>
                  {options.map((o) => (
                    <label key={o.value || 'standard'} className={cn('flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-4 transition', chosen === o.value ? 'border-forest-700 bg-mint-50' : 'border-line hover:border-forest-700/40')}>
                      <input type="radio" name={`shop-slot-${s.id}`} checked={chosen === o.value} onChange={() => setShopSlots((m) => ({ ...m, [s.id]: o.value }))} className="size-4 accent-forest-700" />
                      <span>
                        <span className="block font-bold">{o.title}</span>
                        <span className="text-sm text-charcoal-500">{o.sub}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </section>
            );
          })}

          <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6" aria-labelledby="pay-h">
            <h2 id="pay-h" className="flex items-center gap-2 font-sans text-lg font-bold tracking-tight text-charcoal-900">
              <CreditCard className="size-5 text-forest-600" /> Payment Method
            </h2>
            <div className="mt-5 grid gap-3" role="radiogroup" aria-label="Payment method">
              {PAYMENT_CARDS.map(({ id, title, body, icon: Icon, chips }) => {
                const enabled = methods ? methods[id] : id !== 'ONLINE';
                return (
                  <label
                    key={id}
                    className={cn(
                      'flex items-center gap-4 rounded-xl border p-3.5 transition',
                      !enabled ? 'cursor-not-allowed border-dashed border-line bg-ivory-100 opacity-70' : paymentMethod === id ? 'cursor-pointer border-leaf-500 bg-mint-50 ring-1 ring-leaf-500' : 'cursor-pointer border-line hover:border-forest-700/40',
                    )}
                  >
                    <input type="radio" value={id} disabled={!enabled} {...register('paymentMethod')} className="size-4 accent-forest-700" />
                    <span className={cn('grid size-10 shrink-0 place-items-center rounded-lg', enabled ? 'bg-mint-100 text-forest-700' : 'bg-ivory-200 text-charcoal-700')}>
                      <Icon className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2 text-sm font-bold">
                        {title}
                        {id === 'ONLINE' && <span className={cn('rounded-full px-2 py-0.5 text-[0.65rem] font-extrabold uppercase tracking-wider', enabled ? 'bg-turmeric-100 text-turmeric-800' : 'bg-ivory-200 text-charcoal-700')}>{enabled ? 'Test mode' : 'Coming soon'}</span>}
                      </span>
                      <span className="block text-xs text-charcoal-500">{body}</span>
                    </span>
                    {chips && enabled && (
                      <span className="hidden shrink-0 flex-wrap justify-end gap-1 sm:flex">
                        {chips.map((c) => (
                          <span key={c} className="rounded border border-line bg-white px-1.5 py-0.5 text-[0.62rem] font-extrabold text-charcoal-700">
                            {c}
                          </span>
                        ))}
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
            {errors.paymentMethod && <p className="mt-2 text-sm font-semibold text-tomato-500">{errors.paymentMethod.message}</p>}
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-36" aria-label="Order review">
          <div className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-sans text-lg font-bold tracking-tight text-charcoal-900">
                Your Cart <span className="text-sm font-medium text-charcoal-500">({lines.length} {lines.length === 1 ? 'item' : 'items'})</span>
              </h2>
              <Link to="/shop" className="inline-flex items-center gap-1 rounded-full bg-forest-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-forest-700">
                <Plus className="size-3.5" /> Add More Items
              </Link>
            </div>
            <ul className="mt-4 max-h-64 space-y-3 overflow-y-auto pr-1">
              {lines.map((l) => (
                <li key={l.variantId} className={cn('flex items-center gap-3', l.issue && 'opacity-50')}>
                  <ProductImage src={l.imageUrl} alt="" className="size-12 shrink-0 rounded-xl bg-ivory-100 p-1" />
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="block truncate font-bold">{l.name}</span>
                    <span className="text-charcoal-500">
                      {l.variantLabel} × {l.quantity}
                      {l.issue && <span className="font-semibold text-tomato-500"> · unavailable</span>}
                    </span>
                  </span>
                  <span className="text-sm font-bold tabular-nums">{l.issue ? '—' : formatINR(l.unitPrice * l.quantity)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-5 border-t border-line pt-5">
              <h3 className="mb-3 flex items-center gap-2 font-sans text-base font-bold text-charcoal-900">
                <Tag className="size-4 text-forest-600" /> Apply Coupon
              </h3>
              <div className="mb-5">
                {couponOk ? (
                  <div className="flex items-center gap-2 rounded-2xl border-2 border-dashed border-leaf-500 bg-mint-50 px-3 py-2.5">
                    <Tag className="size-4 text-forest-600" />
                    <span className="flex-1 text-sm">
                      <strong>{couponOk.code}</strong> applied · you save {formatINR(couponOk.discount)}
                    </span>
                    <button type="button" onClick={() => { setCouponCode(null); setCouponInput(''); }} className="grid size-7 place-items-center rounded-full hover:bg-white" aria-label="Remove coupon">
                      <X className="size-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <label className="flex h-11 flex-1 items-center gap-2 rounded-2xl border border-line px-3 focus-within:border-leaf-500">
                      <Tag className="size-4 text-charcoal-500" />
                      <input
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (couponInput) setCouponCode(couponInput); } }}
                        placeholder="Coupon code"
                        aria-label="Coupon code"
                        className="w-full bg-transparent text-sm font-bold uppercase tracking-wider outline-none placeholder:normal-case placeholder:tracking-normal"
                      />
                    </label>
                    <Button variant="secondary" disabled={!couponInput} loading={couponCheck.isFetching} onClick={() => setCouponCode(couponInput)}>
                      Apply
                    </Button>
                  </div>
                )}
                {couponError && <p className="mt-1.5 text-xs font-semibold text-tomato-500" role="alert">{couponError}</p>}
              </div>
              <h3 className="mb-3 flex items-center gap-2 border-t border-line pt-5 font-sans text-base font-bold text-charcoal-900">
                <ClipboardList className="size-4 text-forest-600" /> Order Summary
              </h3>
              <SellerSplit groups={shown.groups} className="mb-4" />
              <TotalsTable totals={shownTotals} deliveryLabel={courier ? 'Set after the shop confirms' : undefined} />
              {courier && <p className="mt-2 text-xs text-charcoal-500" data-testid="shipping-later">Shipping cost: we’ll tell you after the shop confirms. It’s added to the total and paid on delivery.</p>}
              <p className="mt-2 text-xs text-charcoal-500">Final prices are confirmed by our server when you place the order.</p>
            </div>

            {serverError && (
              <p className="mt-4 flex gap-2 rounded-2xl bg-tomato-100 p-3 text-sm font-semibold text-error-600" role="alert">
                <AlertCircle className="mt-0.5 size-4 shrink-0" /> {serverError}
              </p>
            )}
            {belowMin && (
              <p className="mt-4 rounded-2xl bg-tomato-100 p-3 text-sm font-semibold text-error-600" role="alert">
                Minimum order value is {formatINR(rules.minOrderAmount)}.
              </p>
            )}

            {(courier || slotText) && (
              <p className="mt-5 flex items-center gap-3 rounded-xl bg-mint-50 p-3" data-testid="eta">
                <span className="grid size-9 place-items-center rounded-lg bg-mint-100 text-forest-700">
                  <Truck className="size-4" />
                </span>
                <span className="text-sm">
                  <span className="block text-xs text-charcoal-500">Estimated Delivery</span>
                  <span className="font-bold text-charcoal-900">{courier ? `${courierEta} by courier${ship.city ? ` to ${ship.city}` : ''}` : slotText}</span>
                </span>
              </p>
            )}

            <div className="mt-4 rounded-xl bg-ivory-100 p-4">
              <Checkbox
                label={`I confirm my order of ${formatINR(shownTotals.total)}`}
                description={`${courier ? `By courier to ${ship.city || 'your city'}${ship.state ? `, ${INDIAN_STATES.find(([c]) => c === ship.state)?.[1] ?? ''}` : ''}; delivery date and shipping cost follow after the shop confirms` : `To be delivered${areaName ? ` in ${areaName}` : ''}${slotText ? `, ${slotText}` : ''}`}. Payment: ${PAYMENT_CARDS.find((p) => p.id === paymentMethod)?.title ?? ''}.`}
                {...register('confirmed')}
                aria-invalid={!!errors.confirmed || undefined}
              />
              {errors.confirmed && <p className="mt-2 text-sm font-semibold text-tomato-500">{errors.confirmed.message}</p>}
            </div>

            <Button type="submit" variant="buy" size="lg" block className="mt-5" loading={submitting} disabled={(!courier && belowMin) || !!closed || validation.loading || orderable.length === 0 || (courier && (!shipOk || courierIssues.length > 0 || courierCheck.isFetching))}>
              <ShoppingBag className="size-5" />
              {submitting ? 'Placing order…' : paymentMethod === 'ONLINE' ? `Continue to Payment (${formatINR(shownTotals.total)})` : `Place Order (${formatINR(shownTotals.total)})`}
              {!submitting && <ArrowRight className="size-5" />}
            </Button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs font-semibold text-charcoal-700">
              <ShieldCheck className="size-4 text-forest-600" /> 100% Secure Payments
            </p>
            <p className="mt-1 text-center text-xs text-charcoal-500">
              By placing this order you agree to our <Link to="/terms" className="underline">terms</Link> and <Link to="/privacy" className="underline">privacy policy</Link>.
            </p>
          </div>
          <p className="rounded-2xl bg-mint-50 p-4 text-sm text-charcoal-700">
            Questions about your order? Call or WhatsApp <span className="select-all font-bold text-forest-800">{phoneDisplay}</span>
          </p>
        </aside>
      </form>
    </div>
  );
}
