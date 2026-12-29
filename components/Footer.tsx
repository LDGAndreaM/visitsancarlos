import Image from "next/image";
import Link from "next/link";
import SocialIcon from "./SocialIcon";
import { FOOTER_LINKS, SOCIAL_LINKS, type SocialNetwork } from "@/lib/nav";
import { CONTACT_PHONE_DISPLAY, CONTACT_PHONE_TEL } from "@/lib/site";

const DEFAULT_SOCIALS: SocialNetwork[] = ["facebook", "instagram", "twitter", "linkedin"];

type FooterProps = {
  marginTop?: number;
  padding?: string;
  socials?: SocialNetwork[];
  activeHref?: string;
};

export default function Footer({ marginTop = 70, padding = "64px 48px 28px", socials = DEFAULT_SOCIALS, activeHref }: FooterProps) {
  return (
    <footer
      id="contacto"
      className="vsc-desktop-only"
      style={{
        marginTop,
        background: "#ffffff",
        color: "#5C7679",
        padding,
        borderTop: "1px solid #EEF3F3",
      }}
    >
      <div style={{ maxWidth: 1280, margin: "0 auto" }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "auto 1fr 1fr 1fr 1fr",
          gap: 40,
          alignItems: "start",
          paddingBottom: 36,
        }}
      >
        <Image
          src="/uploads/Recurso 4pin.png"
          alt="Visit San Carlos"
          width={96}
          height={120}
          style={{ width: 96, height: "auto", flexShrink: 0 }}
        />

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800, color: "#143840" }}>Contáctanos</h3>
          <div style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 14 }}>
            <span>Guaymas, Sonora</span>
          </div>
          <a href="mailto:hola@visitsancarlos.com.mx" style={{ fontSize: 14, color: "#5C7679" }}>
            hola@visitsancarlos.com.mx
          </a>
          <a href={`tel:${CONTACT_PHONE_TEL}`} style={{ fontSize: 14, color: "#5C7679" }}>
            {CONTACT_PHONE_DISPLAY}
          </a>
          <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
            {socials.map((network) => {
              const { label, href } = SOCIAL_LINKS[network];
              const isExternal = href.startsWith("http");
              return (
                <a
                  key={network}
                  href={href}
                  target={isExternal ? "_blank" : undefined}
                  rel={isExternal ? "noreferrer" : undefined}
                  aria-label={label}
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: "50%",
                    background: "#009BA4",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#ffffff",
                  }}
                >
                  <SocialIcon network={network} />
                </a>
              );
            })}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h3 style={{ margin: "0 0 4px", fontSize: 19, fontWeight: 800, color: "#143840" }}>Sitios de interés</h3>
          {FOOTER_LINKS.interes.map((l) => {
            const linkStyle = { fontSize: 14, color: l.href === activeHref ? "#009BA4" : "#5C7679" };
            return l.href.startsWith("http") ? (
              <a key={l.label} href={l.href} target="_blank" rel="noreferrer" style={linkStyle}>
                {l.label}
              </a>
            ) : (
              <Link key={l.label} href={l.href} style={linkStyle}>
                {l.label}
              </Link>
            );
          })}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h3 style={{ margin: "0 0 4px", fontSize: 19, fontWeight: 800, color: "#143840" }}>Más información</h3>
          {FOOTER_LINKS.info.map((l) => (
            <Link key={l.label} href={l.href} style={{ fontSize: 14, color: l.href === activeHref ? "#009BA4" : "#5C7679" }}>
              {l.label}
            </Link>
          ))}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h3 style={{ margin: "0 0 4px", fontSize: 19, fontWeight: 800, color: "#143840" }}>Números de emergencia</h3>
          {FOOTER_LINKS.emergencias.map((l) => (
            <a key={l.label} href={l.href} style={{ fontSize: 14, color: "#5C7679" }}>
              {l.label}
            </a>
          ))}
        </div>
      </div>
      <div
        style={{
          paddingTop: 22,
          borderTop: "1px solid #EEF3F3",
          textAlign: "center",
          fontSize: 12,
          color: "#A9BCBE",
        }}
      >
        © Derechos reservados Visit San Carlos 2026 | Creado por Black &amp; White Studio
      </div>
      </div>
    </footer>
  );
}
