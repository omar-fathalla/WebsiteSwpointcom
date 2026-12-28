import { useEffect } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowLeft } from "lucide-react";
import { Projects } from "../components/Projects";
import { TechStack } from "../components/TechStack";

/** /works — client portfolio (moved off the homepage). */
export function WorksPage() {
  const navigate = useNavigate();

  useEffect(() => {
    const h = window.location.hash;
    if (!h) window.scrollTo(0, 0);
    else setTimeout(() => document.querySelector(h)?.scrollIntoView({ block: "start" }), 120);
    // Footer / in-page "#section" anchors that only exist on the homepage → go to /#section.
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.("a[href^='#']") as HTMLAnchorElement | null;
      if (!a) return;
      const hash = a.getAttribute("href")!;
      if (hash.length > 1 && !document.querySelector(hash)) {
        e.preventDefault();
        navigate("/" + hash);
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [navigate]);

  return (
    <>
      <div className="md-container pt-24 md:pt-28">
        <Link to="/" className="md-btn md-btn-text has-icon -ml-3"><ArrowLeft /> <span>Back to home</span></Link>
        <p className="mt-2 text-title-small text-on-surface-variant">Switch Point · Studio Works &amp; Services</p>
      </div>
      <div className="-mt-10 md:-mt-16">
        <Projects />
      </div>
      <section className="md-container pb-8" aria-label="Switch Point product pages">
        <h2 className="text-title-large text-on-surface">Product pages</h2>
        <p className="mt-2 text-body-medium text-on-surface-variant">Dedicated Arabic and English pages for Tashil, Tashil Gift, and Tashil Data Sharing.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link to="/en/tashil/" className="md-btn md-btn-tonal">Tashil</Link>
          <Link to="/en/tashil-gift/" className="md-btn md-btn-tonal">Tashil Gift</Link>
          <Link to="/en/tashil-data-sharing/" className="md-btn md-btn-tonal">Tashil Data Sharing</Link>
          <Link to="/ar/" className="md-btn md-btn-outlined" hrefLang="ar">الصفحات العربية</Link>
        </div>
      </section>
      <TechStack />
    </>
  );
}
