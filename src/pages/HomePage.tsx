import { useEffect } from 'react';
import { SECTION_SLUGS, type Section } from '@shared/core';
import { CampaignBanner } from '@/components/home/CampaignBanner';
import { ProductRail } from '@/components/home/Sections';
import { HowItWorksSteps, PromiseTiles, SupportStrip } from '@/components/home/Redesign';
import { HomeVideo, RecommendedRail } from '@/components/home/FrontPage';
import { FrontHero, ShopByCategory, TrustStrip } from '@/components/home/FrontHero';
import { AisleSwitch, PressPlay, Reveal } from '@/components/home/Premium';
import { TrustMarquee } from '@/components/home/TrustMarquee';
import { useStoreInfo } from '@/hooks/useStoreInfo';

/** Rows shown to everyone. Fresh is not one of them: vegetables appear only after pressing Fresh in the section switch. */
const RAILS: Array<{ section: Section; eyebrow: string; title: string }> = [{ section: 'GROCERY', eyebrow: 'Delivered across India', title: 'From the grocery shelf' }];

/** Front page: 3D hero → categories → section switch → films → product rows → promises. */
export default function HomePage() {
  const { data } = useStoreInfo();
  useEffect(() => {
    document.title = 'Brio Cart — Handmade chocolates, Grocery & Fresh, delivered across India';
  }, []);

  return (
    <>
      <FrontHero />
      <TrustMarquee className="mt-6 sm:mt-8" />
      <ShopByCategory />
      <AisleSwitch />
      <PressPlay />
      <HomeVideo />
      {RAILS.map((r) => (
        <Reveal key={r.section}>
          <ProductRail eyebrow={r.eyebrow} title={r.title} filters={{ category: SECTION_SLUGS[r.section], inStock: false }} href={`/shop?category=${SECTION_SLUGS[r.section]}`} />
        </Reveal>
      ))}
      {data?.campaign && <CampaignBanner campaign={data.campaign} />}
      <Reveal>
        <RecommendedRail hide="FRESH" />
      </Reveal>
      <Reveal>
        <ProductRail eyebrow="Gifting" title="Chocolate gift boxes" filters={{ category: 'chocolate-gift-boxes', inStock: false }} href="/shop?category=chocolate-gift-boxes" />
      </Reveal>
      <Reveal>
        <TrustStrip />
      </Reveal>
      <Reveal>
        <PromiseTiles />
      </Reveal>
      <Reveal>
        <HowItWorksSteps />
      </Reveal>
      <SupportStrip />
    </>
  );
}
