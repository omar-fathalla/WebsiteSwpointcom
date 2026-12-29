import { Link } from "react-router";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { Logo } from "../md3/Logo";
import { HUB_COPY, PRODUCT_LANDINGS } from "../content/productLandings";
import {
  LEGAL_BUSINESS_NAME_AR,
  LEGAL_BUSINESS_NAME_EN,
  LEGAL_REGISTERED_ADDRESS_AR,
} from "../legalEntity";
import { LocaleSiteFooter } from "../components/legal/LegalEntity";
import type { RouteLang } from "../seo/publicRoutes";

interface LocaleHubPageProps {
  readonly lang: RouteLang;
}

export function LocaleHubPage({ lang }: Readonly<LocaleHubPageProps>) {
  const copy = HUB_COPY[lang];
  const otherLang: RouteLang = lang === "ar" ? "en" : "ar";
  const dir = lang === "ar" ? "rtl" : "ltr";

  return (
    <div lang={lang} dir={dir} className="min-h-screen bg-surface text-on-surface">
      <header className="border-b border-outline-variant bg-surface-container">
        <div className="md-container flex flex-wrap items-center justify-between gap-3 py-4">
          <Link to="/" aria-label={copy.home}>
            <Logo sub={copy.title} />
          </Link>
          <nav className="flex flex-wrap items-center gap-2">
            <Link to="/" className="md-btn md-btn-text">
              {copy.home}
            </Link>
            <Link to={`/${otherLang}/`} className="md-btn md-btn-outlined" hrefLang={otherLang}>
              {copy.otherLang}
            </Link>
            <Link to="/#contact" className="md-btn md-btn-filled">
              {copy.contact}
            </Link>
          </nav>
        </div>
      </header>

      <main id="main" className="md-container py-10 md:py-16">
        <h1 className="text-headline-large md:text-display-small">{copy.title}</h1>
        <p className="mt-4 max-w-3xl text-body-large text-on-surface-variant">{copy.lead}</p>

        <ul className="mt-10 grid gap-4 md:grid-cols-3">
          {PRODUCT_LANDINGS.map((item) => (
            <li key={item.slug} className="md-card md-card-outlined overflow-hidden">
              <img src={item.image} alt={item.imageAlt[lang]} className="h-44 w-full object-cover" />
              <div className="p-5">
                <h2 className="text-title-large">{item.copy[lang].eyebrow}</h2>
                <p className="mt-2 text-body-medium text-on-surface-variant">{item.copy[lang].lead}</p>
                <Link to={`/${lang}/${item.slug}/`} className="md-btn md-btn-tonal trailing-icon mt-4">
                  <span>{copy.open}</span> <ArrowRight />
                </Link>
              </div>
            </li>
          ))}
        </ul>

        {lang === "ar" && (
          <section
            aria-labelledby="ar-legal-entity-heading"
            className="mt-12 md-card md-card-filled p-5 sm:p-6"
            dir="rtl"
            lang="ar"
          >
            <div className="flex items-start gap-4">
              <span className="w-10 h-10 shrink-0 rounded-full grid place-items-center bg-secondary-container text-on-secondary-container [&_svg]:w-5 [&_svg]:h-5">
                <ShieldCheck aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-1 min-w-0 flex-1">
                <h2 id="ar-legal-entity-heading" className="text-title-small text-on-surface">
                  الاسم القانوني للمنشأة
                </h2>
                <p className="text-body-large font-medium text-on-surface" dir="rtl" lang="ar">
                  {LEGAL_BUSINESS_NAME_AR}
                </p>
                <p className="text-body-medium text-on-surface-variant self-start" dir="ltr" lang="en">
                  {LEGAL_BUSINESS_NAME_EN}
                </p>
                <p className="text-title-small text-on-surface mt-2">
                  العنوان القانوني المسجّل
                </p>
                <p className="text-body-medium text-on-surface-variant" dir="rtl" lang="ar">
                  {LEGAL_REGISTERED_ADDRESS_AR}
                </p>
              </div>
            </div>
          </section>
        )}
      </main>

      <LocaleSiteFooter lang={lang} homeLabel={copy.home} />
    </div>
  );
}
