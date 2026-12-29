import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import LegalHero from "@/components/legal/LegalHero";
import LegalContent from "@/components/legal/LegalContent";
import LegalSection from "@/components/legal/LegalSection";
import { TERMINOS_INTRO, TERMINOS_SECTIONS, TERMINOS_UPDATED } from "@/lib/terminosData";
import { SOCIAL_SET_MAIN } from "@/lib/nav";
import { pageMetadata, CONTACT_PHONE_DISPLAY, CONTACT_PHONE_TEL } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Términos y condiciones",
  description: "Términos y condiciones de uso de Visit San Carlos.",
  path: "/terminos-y-condiciones",
});

export default function TerminosYCondiciones() {
  return (
    <div style={{ maxWidth: "100%", overflowX: "hidden", background: "#ffffff" }}>
      <Header />
      <LegalHero title="Términos y condiciones" updatedLabel={TERMINOS_UPDATED} />
      <LegalContent intro={TERMINOS_INTRO}>
        {TERMINOS_SECTIONS.map((s) => (
          <LegalSection key={s.title} title={s.title}>
            {s.body}
          </LegalSection>
        ))}
        <LegalSection title="9. Contacto">
          Si tienes dudas sobre estos términos, contáctanos en{" "}
          <a href="mailto:hola@visitsancarlos.com.mx">hola@visitsancarlos.com.mx</a> o al teléfono <a href={`tel:${CONTACT_PHONE_TEL}`}>{CONTACT_PHONE_DISPLAY}</a>.
        </LegalSection>
      </LegalContent>
      <Footer marginTop={0} padding="0 48px 28px" socials={SOCIAL_SET_MAIN} activeHref="/terminos-y-condiciones" />
    </div>
  );
}
