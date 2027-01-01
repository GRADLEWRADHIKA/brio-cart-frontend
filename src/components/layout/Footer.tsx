import { Link } from 'react-router-dom';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { useCategories, useContact, useStoreInfo } from '@/hooks/useStoreInfo';
import { Logo } from '@/components/ui/Brand';
import { mainCategories } from '@/utils/categories';

export function Footer() {
  const { data: categories } = useCategories();
  const { data } = useStoreInfo();
  const { whatsapp, phoneDisplay, email } = useContact();
  const year = new Date().getFullYear();

  return (
    <footer className="grain relative mt-20 overflow-hidden bg-forest-900 pb-24 text-ivory-50 md:pb-0">
      {/* oversized wordmark watermark */}
      <p aria-hidden className="pointer-events-none absolute -bottom-10 left-1/2 z-0 -translate-x-1/2 select-none whitespace-nowrap font-display text-[22vw] font-semibold leading-none tracking-tighter text-white/[0.035] display-soft">
        brio cart
      </p>
      <div className="container-page relative z-10 py-14 sm:py-16">
        <div className="flex flex-col items-center text-center">
          {/* The logo in its own colours, on white. */}
          <span className="inline-flex rounded-2xl bg-white px-4 py-3">
            <Logo />
          </span>
          <p className="mt-5 max-w-xl text-balance text-ivory-50/70">
            Quality groceries, fresh produce and handmade goods — carefully packed and delivered all over India.
          </p>
          <p className="mt-6 inline-flex max-w-full items-center gap-2 whitespace-nowrap rounded-full bg-white/10 px-4 py-3 text-sm text-ivory-50/85">
            <Phone className="size-4 shrink-0 text-lime-300" /> Call / WhatsApp: <span className="select-all font-bold text-white">{phoneDisplay}</span>
          </p>
        </div>

        <div className="mx-auto mt-12 grid max-w-5xl grid-cols-2 gap-x-6 gap-y-10 border-t border-white/10 pt-10 md:grid-cols-[1fr_1fr_1.3fr] md:justify-items-center">
        <div>
          <h2 className="eyebrow text-lime-300">Shop</h2>
          <ul className="mt-4 space-y-2.5 text-ivory-50/80">
            {mainCategories(categories).map((c) => (
              <li key={c.id}>
                <Link to={`/shop?category=${c.slug}`} className="hover:text-white">
                  {c.name}
                </Link>
              </li>
            ))}
            <li>
              <Link to="/shop?collection=essentials" className="hover:text-white">
                Daily Essentials
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="eyebrow text-lime-300">Help</h2>
          <ul className="mt-4 space-y-2.5 text-ivory-50/80">
            <li><Link to="/track" className="hover:text-white">Track your order</Link></li>
            <li><Link to="/shops" className="hover:text-white">Local shops</Link></li>
            <li><Link to="/seller/register" className="hover:text-white">Sell on Brio Cart</Link></li>
            <li><Link to="/account" className="hover:text-white">My account</Link></li>
            <li><Link to="/help" className="hover:text-white">Help & contact</Link></li>
            <li><Link to="/privacy" className="hover:text-white">Privacy policy</Link></li>
            <li><Link to="/terms" className="hover:text-white">Terms of service</Link></li>
          </ul>
        </div>

        <div className="col-span-2 md:col-span-1">
          <h2 className="eyebrow text-lime-300">Reach us</h2>
          <ul className="mt-4 space-y-3.5 text-ivory-50/80">
            <li className="flex gap-3">
              <Phone className="mt-0.5 size-4 shrink-0 text-lime-300" />
              <a href={`tel:+91${whatsapp.replace(/\D/g, '').slice(-10)}`} className="hover:text-white">
                {phoneDisplay} <span className="text-ivory-50/65">(Call / WhatsApp)</span>
              </a>
            </li>
            {email && (
              <li className="flex gap-3">
                <Mail className="mt-0.5 size-4 shrink-0 text-lime-300" />
                <a href={`mailto:${email}`} className="break-all hover:text-white">{email}</a>
              </li>
            )}
            <li className="flex gap-3">
              <Clock className="mt-0.5 size-4 shrink-0 text-lime-300" />
              <span>{data?.settings.deliveryNote ?? 'Order by 12 AM for next-morning delivery.'}</span>
            </li>
            <li className="flex gap-3">
              <MapPin className="mt-0.5 size-4 shrink-0 text-lime-300" />
              <span>Delivering all over India</span>
            </li>
          </ul>
        </div>
        </div>
      </div>
      <div className="relative z-10 border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-6 text-center text-sm text-ivory-50/55 sm:flex-row sm:text-left sm:items-center sm:justify-between">
          <p>© {year} Brio Cart, Lucknow. Fresh • Safe • Responsible.</p>
          <p>
            Crafted by <span className="font-semibold text-ivory-50/80">TheGradleW Technologies</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
