import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import NewsletterCta from "@/components/NewsletterCta";
import QuienesSomos from "@/components/acerca-de/QuienesSomos";
import PorQueExiste from "@/components/acerca-de/PorQueExiste";
import MisionVisionValores from "@/components/acerca-de/MisionVisionValores";
import QueOfrecemos from "@/components/acerca-de/QueOfrecemos";
import Faq from "@/components/acerca-de/Faq";
import JsonLd from "@/components/JsonLd";
import { FAQ_COLUMNS } from "@/lib/acercaDeData";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Acerca de",
  description: "Qué es Visit San Carlos, nuestra misión y para quién es.",
  path: "/acerca-de",
});

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ_COLUMNS.flatMap((column) =>
    column.items.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } }))
  ),
};

export default function AcercaDe() {
  return (
    <div style={{ maxWidth: "100%", overflowX: "hidden", background: "#ffffff" }}>
      <JsonLd data={faqJsonLd} />
      <Header />
      <QuienesSomos />
      <PorQueExiste />
      <MisionVisionValores />
      <QueOfrecemos />
      <Faq />
      <NewsletterCta margin="20px auto 56px" />
      <Footer marginTop={0} padding="0 48px 28px" />
    </div>
  );
}
