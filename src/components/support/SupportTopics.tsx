import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Boxes, ChevronDown, MessageCircle, PackageSearch, Phone, ShoppingBasket, Truck, Wallet, type LucideIcon } from 'lucide-react';
import { useContact, useStoreInfo } from '@/hooks/useStoreInfo';
import { cn } from '@/utils';

interface Topic {
  id: string;
  title: string;
  note: string;
  Icon: LucideIcon;
  points: ReactNode[];
  link?: { to: string; label: string };
}

/** "Questions or support": each topic opens its answer, with the number to call for anything else. */
export function SupportTopics() {
  const { whatsapp, phoneDisplay } = useContact();
  const { data } = useStoreInfo();
  const s = data?.settings;
  const areas = data?.areas.map((a) => a.name).join(', ');
  // Topics stay open until closed, so opening one never moves the page under the reader's finger.
  const [open, setOpen] = useState<string[]>(['delivery']);
  const pay = s?.paymentMethods;
  const onDelivery = [pay?.COD !== false && 'cash', pay?.UPI_ON_DELIVERY !== false && 'UPI'].filter(Boolean).join(' or ');

  const topics: Topic[] = [
    {
      id: 'delivery',
      title: 'Delivery & timings',
      note: 'When and where we deliver',
      Icon: Truck,
      points: [
        <>Fresh: {s?.eta?.local.toLowerCase() ?? 'next morning'} in {areas || 'our Lucknow areas'}. {s?.deliveryNote ?? 'Order by 12 AM for next-morning delivery.'}</>,
        ...(s?.deliverySlots.length ? [<>Morning slots: {s.deliverySlots.map((x) => x.replace(/^Morning,\s*/, '')).join(' and ')}. You choose one at checkout.</>] : []),
        <>Grocery and Handmade go all over India by courier: {s?.eta?.city ?? '1–3 days'} in the rest of Lucknow, {s?.eta?.india.toLowerCase() ?? 'within 7 days'} elsewhere.</>,
        <>The delivery charge for your PIN code is shown in your cart before you order.</>,
      ],
      link: { to: '/shop', label: 'Start shopping' },
    },
    {
      id: 'order',
      title: 'Order status / changes',
      note: 'Track, change or cancel an order',
      Icon: PackageSearch,
      points: [
        <>See where your order is at any time with your order number and mobile number.</>,
        <>You can cancel from your order page while the order is still pending.</>,
        <>To change the address, slot or items, call us as early as you can with your order number.</>,
        ...(s?.returnWindowHours ? [<>Something wrong or damaged? Report it from your order page within {s.returnWindowHours} hours of delivery.</>] : []),
      ],
      link: { to: '/track', label: 'Track your order' },
    },
    {
      id: 'item',
      title: 'Item request',
      note: 'Can’t find something? Ask us',
      Icon: ShoppingBasket,
      points: [
        <>Search the shop first: many items come in more than one pack size.</>,
        <>Not there? Tell us the product name, brand, pack size and how many you need.</>,
        <>We’ll let you know if we can arrange it, and the price, before you order.</>,
      ],
      link: { to: '/shop', label: 'Search the shop' },
    },
    {
      id: 'payment',
      title: 'Payment & billing',
      note: 'Ways to pay, bills and refunds',
      Icon: Wallet,
      points: [
        ...(onDelivery ? [<>Pay by {onDelivery} when your order arrives, where it is offered at checkout.</>] : []),
        ...(pay?.ONLINE ? [<>Or pay online at checkout by UPI, card or net banking.</>] : []),
        <>Paid online but the order didn’t go through? Keep the payment ID from your bank or UPI app ready and call us.</>,
        <>Refunds for online payments go back to the account or card you paid with.</>,
      ],
    },
    {
      id: 'bulk',
      title: 'Bulk / wholesale order',
      note: 'Weddings, offices, gifting and shops',
      Icon: Boxes,
      points: [
        <>For large quantities of groceries, chocolates, laddu or gift boxes, talk to us before ordering.</>,
        <>Keep ready: the items, the quantity, the date you need them and your delivery PIN code.</>,
        <>We’ll confirm availability, price and the delivery date with you on the phone.</>,
      ],
      link: { to: '/shop?category=chocolate-gift-boxes', label: 'See gift boxes' },
    },
  ];

  return (
    <section id="support" className="mt-8 scroll-mt-40 rounded-[1.75rem] bg-mint-50 p-4 sm:p-6" aria-labelledby="support-title">
      <h2 id="support-title" className="flex items-center gap-2 px-1 font-display text-2xl font-semibold text-forest-900">
        <MessageCircle className="size-5" aria-hidden /> Questions or support
      </h2>
      <p className="mt-1.5 px-1 text-charcoal-700">Choose a topic to see the answer.</p>
      <ul className="mt-4 space-y-2.5">
        {topics.map(({ id, title, note, Icon, points, link }) => {
          const on = open.includes(id);
          return (
            <li key={id} className={cn('overflow-hidden rounded-2xl border bg-white transition', on ? 'border-turmeric-400 shadow-soft' : 'border-line hover:border-turmeric-400')}>
              <h3>
                <button
                  type="button"
                  aria-expanded={on}
                  aria-controls={`support-${id}`}
                  onClick={() => setOpen((o) => (on ? o.filter((x) => x !== id) : [...o, id]))}
                  className="flex w-full items-center gap-3.5 p-4 text-left font-sans"
                >
                  <span className={cn('grid size-11 shrink-0 place-items-center rounded-full transition', on ? 'bg-kumkum-700 text-lime-300' : 'bg-mint-100 text-forest-700')}>
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold text-charcoal-900">{title}</span>
                    <span className="block text-sm font-normal text-charcoal-500">{note}</span>
                  </span>
                  <ChevronDown className={cn('size-5 shrink-0 text-forest-700 transition-transform duration-300', on && 'rotate-180')} aria-hidden />
                </button>
              </h3>
              <div id={`support-${id}`} hidden={!on} className="px-4 pb-5 sm:pl-[4.6rem]">
                <ul className="space-y-2 text-[0.95rem] text-charcoal-700">
                  {points.map((p, i) => (
                    <li key={i} className="flex gap-2.5">
                      <span aria-hidden className="mt-2 size-1.5 shrink-0 rotate-45 bg-turmeric-400" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-bold text-forest-800">
                  {link && (
                    <Link to={link.to} className="inline-flex min-h-10 items-center gap-1.5 underline underline-offset-4">
                      {link.label} <ArrowRight className="size-4" aria-hidden />
                    </Link>
                  )}
                  <a href={`tel:+91${whatsapp.replace(/\D/g, '').slice(-10)}`} className="inline-flex min-h-10 items-center gap-1.5 underline underline-offset-4">
                    <Phone className="size-4" aria-hidden /> Call {phoneDisplay}
                  </a>
                </p>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 px-1 text-sm text-charcoal-700">
        Something else? Call or WhatsApp <span className="select-all whitespace-nowrap font-bold text-forest-800">{phoneDisplay}</span>.
      </p>
    </section>
  );
}
