import { Link } from "react-router";
import {
  LEGAL_BUSINESS_NAME_AR,
  LEGAL_BUSINESS_NAME_EN,
  LEGAL_REGISTERED_ADDRESS_AR,
  LEGAL_REGISTERED_ADDRESS_EN,
} from "../../legalEntity";
import type { RouteLang } from "../../seo/publicRoutes";

export function LegalNameAr() {
  return (
    <span dir="rtl" lang="ar" className="whitespace-nowrap">
      {LEGAL_BUSINESS_NAME_AR}
    </span>
  );
}

export function EnglishLegalFooterLine({ className = "" }: Readonly<{ className?: string }>) {
  return (
    <p className={className} dir="ltr" lang="en">
      Switch Point · Operated by {LEGAL_BUSINESS_NAME_EN} (<LegalNameAr />)
    </p>
  );
}

export function ArabicLegalFooterLine({ className = "" }: Readonly<{ className?: string }>) {
  return (
    <p className={className} dir="rtl" lang="ar">
      سويتش بوينت · مملوكة للمنشأة الفردية: <LegalNameAr />
    </p>
  );
}

interface LocaleSiteFooterProps {
  readonly lang: RouteLang;
  readonly homeLabel: string;
}

/** Compact footer used on /en, /ar, and product landing pages. */
export function LocaleSiteFooter({ lang, homeLabel }: Readonly<LocaleSiteFooterProps>) {
  const isAr = lang === "ar";

  return (
    <footer className="border-t border-outline-variant bg-surface-container py-8">
      <div className="md-container text-body-small text-on-surface-variant">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p>© 2026 Switch Point · sw-point.com</p>
          <div className="flex flex-wrap gap-3">
            <Link to="/">{homeLabel}</Link>
            <Link to="/privacy/">Privacy</Link>
            <a href="mailto:support@sw-point.com">support@sw-point.com</a>
          </div>
        </div>
        {isAr ? (
          <ArabicLegalFooterLine className="mt-2 text-right" />
        ) : (
          <EnglishLegalFooterLine className="mt-2" />
        )}
      </div>
    </footer>
  );
}

interface LegalEntityBoxProps {
  readonly lang: "en" | "ar";
}

export function LegalEntityBox({ lang }: Readonly<LegalEntityBoxProps>) {
  const isAr = lang === "ar";

  return (
    <aside
      className="rounded-[12px] border border-outline-variant bg-surface p-4 sm:p-5 text-body-medium text-on-surface-variant"
      aria-label={isAr ? "الكيان القانوني" : "Legal entity"}
      dir={isAr ? "rtl" : "ltr"}
      lang={lang}
    >
      <p className="text-title-small text-on-surface mb-3">{isAr ? "الكيان القانوني" : "Legal entity"}</p>
      <dl className="space-y-1.5">
        <div>
          <dt className="inline font-semibold text-on-surface">
            {isAr ? "الاسم القانوني للمنشأة: " : "Legal business name: "}
          </dt>
          <dd className="inline">
            <LegalNameAr /> ({LEGAL_BUSINESS_NAME_EN})
          </dd>
        </div>
        <div>
          <dt className="inline font-semibold text-on-surface">
            {isAr ? "نوع المنشأة: " : "Business type: "}
          </dt>
          <dd className="inline">{isAr ? "منشأة فردية" : "Sole proprietorship"}</dd>
        </div>
        <div>
          <dt className="inline font-semibold text-on-surface">{isAr ? "التشغيل: " : "Operates: "}</dt>
          <dd className="inline">
            {isAr
              ? 'Switch Point ("Switch Point"، "نحن") ومنتجاتها، بما فيها تسهيل للموظفين'
              : 'Switch Point ("Switch Point", "we", "us") and its products, including Tashil Employee'}
          </dd>
        </div>
        <div>
          <dt className="inline font-semibold text-on-surface">{isAr ? "العنوان: " : "Address: "}</dt>
          <dd className="inline">
            {isAr ? (
              <span dir="rtl" lang="ar">
                {LEGAL_REGISTERED_ADDRESS_AR}
              </span>
            ) : (
              <span dir="ltr" lang="en">
                {LEGAL_REGISTERED_ADDRESS_EN}
              </span>
            )}
          </dd>
        </div>
        <div>
          <dt className="inline font-semibold text-on-surface">{isAr ? "الموقع: " : "Website: "}</dt>
          <dd className="inline">
            <a
              href="https://www.sw-point.com/"
              target="_blank"
              rel="noopener noreferrer"
              dir="ltr"
              className="text-primary underline underline-offset-4 hover:opacity-80 break-words"
            >
              https://www.sw-point.com/
            </a>
          </dd>
        </div>
        <div>
          <dt className="inline font-semibold text-on-surface">{isAr ? "التواصل: " : "Contact: "}</dt>
          <dd className="inline">
            <a
              href="mailto:support@sw-point.com"
              dir="ltr"
              className="text-primary underline underline-offset-4 hover:opacity-80 break-words"
            >
              support@sw-point.com
            </a>
          </dd>
        </div>
      </dl>
    </aside>
  );
}
