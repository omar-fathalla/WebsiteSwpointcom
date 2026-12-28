import { Link } from "react-router";
import { ArrowRight, Check } from "lucide-react";
import { Logo } from "../md3/Logo";
import { TONE } from "../components/productTone";
import { landingBySlug, PRODUCT_LANDINGS } from "../content/productLandings";
import type { RouteLang } from "../seo/publicRoutes";

interface ProductLandingPageProps {
  readonly lang: RouteLang;
  readonly slug: string;
}

export function ProductLandingPage({ lang, slug }: Readonly<ProductLandingPageProps>) {
  const landing = landingBySlug(slug);
  if (!landing) return null;

  const copy = landing.copy[lang];
  const tone = TONE[landing.id];
  const otherLang: RouteLang = lang === "ar" ? "en" : "ar";
  const dir = lang === "ar" ? "rtl" : "ltr";
  const hubPath = `/${lang}/`;
  const otherPath = `/${otherLang}/${landing.slug}/`;

  return (
    <div lang={lang} dir={dir} className="min-h-screen bg-surface text-on-surface">
      <header className="border-b border-outline-variant bg-surface-container">
        <div className="md-container flex flex-wrap items-center justify-between gap-3 py-4">
          <Link to="/" className="min-w-0" aria-label={copy.home}>
            <Logo sub={copy.eyebrow} />
          </Link>
          <nav aria-label={copy.products} className="flex flex-wrap items-center gap-2">
            <Link to={hubPath} className="md-btn md-btn-text">
              {copy.products}
            </Link>
            <Link to={otherPath} className="md-btn md-btn-outlined" hrefLang={otherLang}>
              {copy.otherLang}
            </Link>
            <Link to="/demo/" className="md-btn md-btn-filled">
              {copy.ctaDemo}
            </Link>
          </nav>
        </div>
      </header>

      <main id="main" className="md-container py-10 md:py-16">
        <p className="text-title-small text-primary">{copy.eyebrow}</p>
        <h1 className="mt-3 max-w-4xl text-headline-large md:text-display-small">{copy.title}</h1>
        <p className="mt-4 max-w-3xl text-body-large text-on-surface-variant">{copy.lead}</p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/demo/" className="md-btn md-btn-filled trailing-icon">
            <span>{copy.ctaDemo}</span> <ArrowRight />
          </Link>
          <Link to="/#subscriptions" className="md-btn md-btn-tonal">
            {copy.ctaSubscribe}
          </Link>
          <Link to="/#contact" className="md-btn md-btn-outlined">
            {copy.ctaContact}
          </Link>
        </div>

        <div className="mt-10 overflow-hidden rounded-[28px] bg-surface-container-low">
          <img
            src={landing.image}
            alt={landing.imageAlt[lang]}
            width={1280}
            height={720}
            className="h-auto w-full object-cover"
          />
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          <section className="md-card md-card-outlined p-5">
            <h2 className="text-title-large text-error">{copy.problemTitle}</h2>
            <p className="mt-2 text-body-medium text-on-surface-variant">{copy.problem}</p>
          </section>
          <section className="md-card md-card-outlined p-5">
            <h2 className="text-title-large" style={{ color: tone.fg }}>
              {copy.solutionTitle}
            </h2>
            <p className="mt-2 text-body-medium text-on-surface-variant">{copy.solution}</p>
          </section>
        </div>

        <section className="mt-12">
          <h2 className="text-headline-medium">{copy.featuresTitle}</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {copy.features.map((feature) => (
              <li key={feature} className="flex items-start gap-2 text-body-medium text-on-surface-variant">
                <Check size={18} className="mt-0.5 shrink-0" style={{ color: tone.fg }} />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-12">
          <h2 className="text-headline-medium">{copy.workflowTitle}</h2>
          <ol className="mt-4 grid gap-3 md:grid-cols-2">
            {copy.workflow.map((step, index) => (
              <li key={step.title} className="md-card md-card-filled p-5">
                <p className="text-label-large" style={{ color: tone.fg }}>
                  <span>{`${index + 1}. ${step.title}`}</span>
                </p>
                <p className="mt-2 text-body-medium text-on-surface-variant">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-12 md-card md-card-filled p-6">
          <h2 className="text-title-large">{copy.pricingTitle}</h2>
          <p className="mt-2 text-body-large text-on-surface-variant">{copy.pricing}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link to="/#subscriptions" className="md-btn md-btn-filled">
              {copy.ctaSubscribe}
            </Link>
            <a href="https://www.sw-point.com/" className="md-btn md-btn-text">
              sw-point.com
            </a>
          </div>
        </section>

        <nav aria-label={copy.products} className="mt-12">
          <h2 className="text-title-large">{copy.products}</h2>
          <ul className="mt-4 grid gap-3 md:grid-cols-3">
            {PRODUCT_LANDINGS.map((item) => (
              <li key={item.slug}>
                <Link to={`/${lang}/${item.slug}/`} className="md-card md-card-outlined block p-4">
                  <span className="text-title-small text-on-surface">{item.copy[lang].eyebrow}</span>
                  <span className="mt-1 block text-body-small text-on-surface-variant">{item.copy[lang].title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </main>

      <footer className="border-t border-outline-variant bg-surface-container py-8">
        <div className="md-container flex flex-wrap items-center justify-between gap-3 text-body-small text-on-surface-variant">
          <p>© 2026 Switch Point · sw-point.com</p>
          <div className="flex flex-wrap gap-3">
            <Link to="/">{copy.home}</Link>
            <Link to="/privacy/">Privacy</Link>
            <a href="mailto:support@sw-point.com">support@sw-point.com</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
