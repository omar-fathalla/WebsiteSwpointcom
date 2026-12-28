import { useEffect, type ReactNode } from "react";
import { ExternalLink, Globe } from "lucide-react";
import { EnglishLegalFooterLine } from "../components/legal/LegalEntity";

const TASHIL = {
  deep: "rgb(33, 0, 93)",
  primary: "rgb(79, 55, 139)",
  container: "rgb(234, 221, 255)",
  surface: "rgb(254, 247, 255)",
  onSurface: "rgb(29, 27, 32)",
  onSurfaceVariant: "rgb(73, 69, 79)",
  outline: "rgb(202, 196, 208)",
  card: "rgb(255, 255, 255)",
} as const;

type LinkKind = "website" | "play" | "appstore" | "youtube" | "facebook" | "linkedin";

interface BioLink {
  readonly kind: LinkKind;
  readonly href: string;
  readonly label: string;
  readonly hint: string;
}

const BIO_LINKS: readonly BioLink[] = [
  {
    kind: "website",
    href: "https://www.sw-point.com",
    label: "زيارة الموقع الرئيسي",
    hint: "sw-point.com",
  },
  {
    kind: "play",
    href: "https://play.google.com/store/apps/details?id=com.tashil.delegate",
    label: "تحميل تطبيق تسهيل على Google\u00A0Play",
    hint: "أندرويد",
  },
  {
    kind: "appstore",
    href: "https://apps.apple.com/app/tashil-employee/id6761501337",
    label: "تحميل تطبيق تسهيل على App\u00A0Store",
    hint: "آيفون وآيباد",
  },
  {
    kind: "youtube",
    href: "https://www.youtube.com/@TashilEmployee",
    label: "قناة يوتيوب @TashilEmployee",
    hint: "شروحات تسهيل",
  },
  {
    kind: "facebook",
    href: "https://www.facebook.com/tashilhr",
    label: "صفحة فيسبوك تسهيل",
    hint: "facebook.com/tashilhr",
  },
  {
    kind: "linkedin",
    href: "https://www.linkedin.com/company/111152120",
    label: "صفحة Switch Point على LinkedIn",
    hint: "Switch Point",
  },
];

function iconFor(kind: LinkKind): ReactNode {
  switch (kind) {
    case "website":
      return <Globe aria-hidden="true" />;
    case "play":
      return <PlayStoreIcon />;
    case "appstore":
      return <AppStoreIcon />;
    case "youtube":
      return <YoutubeIcon />;
    case "facebook":
      return <FacebookIcon />;
    case "linkedin":
      return <LinkedinIcon />;
    default: {
      const exhaustive: never = kind;
      return exhaustive;
    }
  }
}

function PlayStoreIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="currentColor">
      <path d="M3.6 2.3c-.4.2-.6.6-.6 1.1v17.2c0 .5.2.9.6 1.1l9.7-9.7L3.6 2.3zm11.1 8.4 2.6-2.6-11-6.3 8.4 8.9zm3.7-2.1-2.8 2.8 2.8 2.8 3.1-1.8c.7-.4.7-1.6 0-2l-3.1-1.8zM6.3 21.9l11-6.3-2.6-2.6-8.4 8.9z" />
    </svg>
  );
}

function AppStoreIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="currentColor">
      <path d="M16.4 12.6c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.2-2.8.9-3.5.9s-1.8-.8-3-.8c-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7 2-1.1 2.8-2.2c.9-1.3 1.2-2.5 1.2-2.6-.1 0-2.4-.9-2.4-3.9zM14.7 6.3c.6-.8 1.1-1.9.9-3-1 .1-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1.1.1 2.2-.6 2.9-1.4z" />
    </svg>
  );
}

function YoutubeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="currentColor">
      <path d="M23 12.2s0-3.2-.4-4.7c-.2-.9-.9-1.6-1.8-1.8C19.3 5.2 12 5.2 12 5.2s-7.3 0-8.8.5c-.9.2-1.6.9-1.8 1.8C1 9 1 12.2 1 12.2s0 3.2.4 4.7c.2.9.9 1.6 1.8 1.8 1.5.5 8.8.5 8.8.5s7.3 0 8.8-.5c.9-.2 1.6-.9 1.8-1.8.4-1.5.4-4.7.4-4.7zM9.8 15.5V8.9l6.2 3.3-6.2 3.3z" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="currentColor">
      <path d="M14 9h3V6h-3c-2.2 0-4 1.8-4 4v2H8v3h2v7h3v-7h2.6l.4-3H13v-2c0-.6.4-1 1-1z" />
    </svg>
  );
}

function LinkedinIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="currentColor">
      <path d="M6.5 9H3.7v11.3h2.8V9zM5.1 3.7A1.6 1.6 0 1 0 5.1 7a1.6 1.6 0 0 0 0-3.3zM20.3 13.3c0-3.1-1.7-4.6-3.9-4.6-1.8 0-2.6 1-3 1.7V9H10.6c0 .8 0 11.3 0 11.3h2.8v-6.3c0-.3 0-.7.1-1 .3-.7.9-1.4 2-1.4 1.4 0 2 1.1 2 2.6v6.1h2.8v-6.99z" />
    </svg>
  );
}

/** /links — Arabic RTL Instagram bio links for Tashil Employee. */
export function LinksPage() {
  useEffect(() => {
    const html = document.documentElement;
    const previousLang = html.lang;
    const previousDir = html.dir;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    const previousTheme = themeMeta?.getAttribute("content") ?? "";

    html.lang = "ar";
    html.dir = "rtl";
    themeMeta?.setAttribute("content", TASHIL.deep);
    window.scrollTo(0, 0);

    return () => {
      html.lang = previousLang || "en";
      html.dir = previousDir || "ltr";
      if (previousTheme) themeMeta?.setAttribute("content", previousTheme);
    };
  }, []);

  return (
    <div
      className="tashil-links"
      dir="rtl"
      lang="ar"
      style={{
        minHeight: "100dvh",
        background: TASHIL.surface,
        color: TASHIL.onSurface,
        fontFamily: 'Cairo, "Noto Sans Arabic", sans-serif',
        letterSpacing: "0px",
      }}
    >
      <style>{`
        .tashil-links-card:focus-visible {
          outline: 3px solid ${TASHIL.primary};
          outline-offset: 2px;
        }
        .tashil-links-card:active {
          background: ${TASHIL.container};
        }
      `}</style>
      <header
        style={{
          background: `linear-gradient(${TASHIL.deep} 0%, ${TASHIL.primary} 100%)`,
          color: "rgb(255, 255, 255)",
          padding: "max(28px, env(safe-area-inset-top)) 20px 36px",
          textAlign: "center",
        }}
      >
        <img
          src="/tashil-logo.png"
          alt="شعار تسهيل"
          width={112}
          height={112}
          suppressHydrationWarning
          style={{
            width: "112px",
            height: "112px",
            borderRadius: "28px",
            display: "block",
            margin: "0px auto 16px",
            boxShadow: "rgba(0, 0, 0, 0.28) 0px 10px 28px",
            background: TASHIL.container,
          }}
        />
        <p style={{ margin: "0px", fontSize: "14px", fontWeight: 600, opacity: 0.86 }}>تسهيل للموظفين</p>
        <h1 style={{ margin: "8px 0px 0px", fontSize: "28px", lineHeight: 1.35, fontWeight: 700 }}>
          روابط تسهيل
        </h1>
        <p style={{ margin: "10px auto 0px", maxWidth: "320px", fontSize: "15px", lineHeight: 1.7, opacity: 0.9 }}>
          حضور وانصراف ومتابعة فرق الميدان من تطبيق واحد.
        </p>
      </header>

      <main
        id="main"
        style={{
          width: "100%",
          maxWidth: "440px",
          margin: "0px auto",
          padding: "20px 16px max(28px, env(safe-area-inset-bottom))",
        }}
      >
        <nav aria-label="روابط تسهيل">
          <ul style={{ listStyle: "none", margin: "0px", padding: "0px", display: "grid", gap: "12px" }}>
            {BIO_LINKS.map((item) => (
              <li key={item.kind}>
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tashil-links-card"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "14px",
                    minHeight: "72px",
                    padding: "12px 14px",
                    borderRadius: "16px",
                    background: TASHIL.card,
                    color: TASHIL.onSurface,
                    textDecoration: "none",
                    border: `1px solid ${TASHIL.outline}`,
                    boxShadow: "rgba(33, 0, 93, 0.06) 0px 1px 2px",
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: "48px",
                      height: "48px",
                      borderRadius: "14px",
                      display: "grid",
                      placeItems: "center",
                      background: TASHIL.container,
                      color: TASHIL.deep,
                      flexShrink: 0,
                    }}
                  >
                    {iconFor(item.kind)}
                  </span>
                  <span style={{ flex: "1 1 0%", minWidth: "0px", textAlign: "right" }}>
                    <span style={{ display: "block", fontSize: "16px", fontWeight: 700, lineHeight: 1.45 }}>
                      {item.label}
                    </span>
                    <span style={{ display: "block", marginTop: "2px", fontSize: "13px", color: TASHIL.onSurfaceVariant }}>
                      {item.hint}
                    </span>
                  </span>
                  <ExternalLink size={18} aria-hidden="true" style={{ color: TASHIL.primary, flexShrink: 0 }} />
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <p
          style={{
            margin: "24px 0px 0px",
            textAlign: "center",
            fontSize: "14px",
            color: TASHIL.onSurfaceVariant,
          }}
        >
          <a
            href="https://www.sw-point.com"
            style={{ color: TASHIL.primary, fontWeight: 700, textDecoration: "none" }}
          >
            sw-point.com
          </a>
        </p>
        <div style={{ color: TASHIL.onSurfaceVariant }}>
          <EnglishLegalFooterLine className="mt-3 text-center text-[13px] leading-6" />
        </div>
      </main>
    </div>
  );
}
