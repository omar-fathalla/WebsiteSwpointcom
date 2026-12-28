import { useEffect } from "react";
import { Link, useSearchParams } from "react-router";
import { ArrowLeft, Printer, ShieldCheck } from "lucide-react";
import { Logo } from "../md3/Logo";
import {
  LanguageToggle,
  PrivacyPolicyContent,
  type PolicyLang,
} from "../components/legal/PrivacyPolicyContent";

/** /privacy — Official bilingual (EN / AR) Privacy Policy for Tashil Employee (Switch Point). */
export function PrivacyPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const langParam = searchParams.get("lang");
  const lang: PolicyLang = langParam === "ar" ? "ar" : "en";

  const handleLangChange = (next: PolicyLang) => {
    const updated = new URLSearchParams(searchParams);
    if (next === "ar") {
      updated.set("lang", "ar");
    } else {
      updated.delete("lang");
    }
    setSearchParams(updated, { replace: true });
  };

  useEffect(() => {
    if (!window.location.hash) {
      window.scrollTo(0, 0);
    }
  }, []);

  return (
    <section className="bg-surface pt-24 md:pt-28 pb-16">
      <div className="md-container max-w-4xl">
        <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link to="/" className="md-btn md-btn-text has-icon -ml-3">
            <ArrowLeft /> <span>Back to home</span>
          </Link>
          <span className="md-chip selected">
            <ShieldCheck /> <span>Official Privacy Policy</span>
          </span>
        </div>

        <div className="md-card md-card-filled p-5 sm:p-6 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <Logo
            sub={
              lang === "ar"
                ? "تسهيل للموظفين · سياسة الخصوصية"
                : "Tashil Employee · Privacy Policy"
            }
          />
          <div className="no-print flex flex-wrap items-center gap-2">
            <LanguageToggle lang={lang} onChange={handleLangChange} />
            <button
              type="button"
              onClick={() => window.print()}
              className="md-icon-btn md-icon-btn-outlined"
              title={lang === "ar" ? "طباعة" : "Print"}
              aria-label={lang === "ar" ? "طباعة سياسة الخصوصية" : "Print privacy policy"}
            >
              <Printer />
            </button>
          </div>
        </div>

        <div className="md-card md-card-outlined p-5 sm:p-8 md:p-10">
          <PrivacyPolicyContent
            lang={lang}
            onLangChange={handleLangChange}
            showControls={false}
            headingLevel="page"
          />
        </div>
      </div>
    </section>
  );
}
