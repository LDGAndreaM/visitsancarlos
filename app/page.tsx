import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Hero from "@/components/Hero";
import SponsoredCarousel from "@/components/SponsoredCarousel";
import HotelsCarousel from "@/components/HotelsCarousel";
import RestaurantsSection from "@/components/RestaurantsSection";
import EventsSection from "@/components/EventsSection";
import WeatherFacebook from "@/components/WeatherFacebook";
import AdBanner from "@/components/AdBanner";
import BlogPreview from "@/components/BlogPreview";
import NewsletterCta from "@/components/NewsletterCta";
import JsonLd from "@/components/JsonLd";
import { pageMetadata, SITE_NAME, SITE_DESCRIPTION, absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  ...pageMetadata({ title: SITE_NAME, description: SITE_DESCRIPTION, path: "/" }),
  title: { absolute: SITE_NAME },
};

const destinationJsonLd = {
  "@context": "https://schema.org",
  "@type": "TouristDestination",
  name: "San Carlos, Sonora",
  description: SITE_DESCRIPTION,
  url: absoluteUrl("/"),
  address: { "@type": "PostalAddress", addressLocality: "San Carlos", addressRegion: "Sonora", addressCountry: "MX" },
};

export default function Home() {
  return (
    <div style={{ maxWidth: "100%", overflowX: "hidden", background: "#ffffff" }}>
      <JsonLd data={destinationJsonLd} />
      <Header />
      <Hero />
      <SponsoredCarousel />
      <HotelsCarousel />
      <RestaurantsSection />
      <EventsSection />
      <WeatherFacebook />
      <AdBanner />
      <BlogPreview />
      <NewsletterCta id="agregar-negocio" />
      <Footer />
    </div>
  );
}
