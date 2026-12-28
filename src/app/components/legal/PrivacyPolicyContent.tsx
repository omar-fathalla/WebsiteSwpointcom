import { Fragment, type ReactNode } from "react";
import { Link } from "react-router";
import { ExternalLink, Printer } from "lucide-react";
import privacyPolicyEn from "../../content/privacy-policy-en.md?raw";
import privacyPolicyAr from "../../content/privacy-policy-ar.md?raw";
import { LegalEntityBox } from "./LegalEntity";

export type PolicyLang = "en" | "ar";

type MarkdownBlock =
  | { type: "h1"; text: string }
  | { type: "h2"; id: string; text: string }
  | { type: "paragraph"; lines: string[] }
  | { type: "list"; items: string[] }
  | { type: "table"; headers: string[]; rows: string[][] };

function parseTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  return /^\|?(\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?$/.test(line.trim());
}

function parseMarkdown(source: string): MarkdownBlock[] {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let sectionIndex = 0;
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = raw.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (trimmed.startsWith("# ")) {
      blocks.push({ type: "h1", text: trimmed.slice(2).trim() });
      i += 1;
      continue;
    }

    if (trimmed.startsWith("## ")) {
      sectionIndex += 1;
      blocks.push({
        type: "h2",
        id: `section-${sectionIndex}`,
        text: trimmed.slice(3).trim(),
      });
      i += 1;
      continue;
    }

    if (trimmed.startsWith("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = parseTableRow(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(parseTableRow(lines[i]));
        i += 1;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }

    if (trimmed.startsWith("- ")) {
      const items: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("- ")) {
        items.push(lines[i].trim().slice(2).trim());
        i += 1;
      }
      blocks.push({ type: "list", items });
      continue;
    }

    const paragraphLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].trim().startsWith("# ") &&
      !lines[i].trim().startsWith("## ") &&
      !lines[i].trim().startsWith("- ") &&
      !(lines[i].trim().startsWith("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
    ) {
      paragraphLines.push(lines[i].trim());
      i += 1;
    }
    if (paragraphLines.length > 0) {
      blocks.push({ type: "paragraph", lines: paragraphLines });
    }
  }

  return blocks;
}

const PARSED_POLICY: Record<PolicyLang, MarkdownBlock[]> = {
  en: parseMarkdown(privacyPolicyEn),
  ar: parseMarkdown(privacyPolicyAr),
};

const LINK_OR_EMAIL_RE = /(https?:\/\/[^\s]+|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;

function renderLinks(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let pendingText = "";

  const flushText = (key: string) => {
    if (!pendingText) return;
    nodes.push(<Fragment key={key}>{pendingText}</Fragment>);
    pendingText = "";
  };

  for (const match of text.matchAll(LINK_OR_EMAIL_RE)) {
    const rawMatch = match[0];
    const start = match.index ?? 0;

    if (start > lastIndex) {
      pendingText += text.slice(lastIndex, start);
    }

    const trailingMatch = /[.,;:)\u060C\u061B]+$/.exec(rawMatch);
    const trailing = trailingMatch ? trailingMatch[0] : "";
    const cleanTarget = trailing ? rawMatch.slice(0, -trailing.length) : rawMatch;

    flushText(`${keyPrefix}-t-${start}`);

    if (cleanTarget.startsWith("http://") || cleanTarget.startsWith("https://")) {
      nodes.push(
        <a
          key={`${keyPrefix}-a-${start}`}
          href={cleanTarget}
          target="_blank"
          rel="noopener noreferrer"
          dir="ltr"
          className="text-primary underline underline-offset-4 hover:opacity-80 break-words"
        >
          {cleanTarget}
        </a>
      );
    } else {
      nodes.push(
        <a
          key={`${keyPrefix}-m-${start}`}
          href={`mailto:${cleanTarget}`}
          dir="ltr"
          className="text-primary underline underline-offset-4 hover:opacity-80 break-words"
        >
          {cleanTarget}
        </a>
      );
    }

    // Keep trailing punctuation in the following text node so the browser cannot
    // merge "." + " Significant changes..." into one node that React did not render.
    pendingText += trailing;
    lastIndex = start + rawMatch.length;
  }

  pendingText += text.slice(lastIndex);
  flushText(`${keyPrefix}-end`);

  return nodes;
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold text-on-surface">
          {renderLinks(part.slice(2, -2), `${keyPrefix}-b-${idx}`)}
        </strong>
      );
    }
    return <Fragment key={`${keyPrefix}-s-${idx}`}>{renderLinks(part, `${keyPrefix}-s-${idx}`)}</Fragment>;
  });
}

export function LanguageToggle({
  lang,
  onChange,
}: Readonly<{
  lang: PolicyLang;
  onChange: (next: PolicyLang) => void;
}>) {
  return (
    <div role="radiogroup" aria-label="Privacy policy language" className="md-segmented shrink-0">
      <button
        type="button"
        role="radio"
        aria-checked={lang === "en"}
        onClick={() => onChange("en")}
        className="md-segment px-4"
      >
        English
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={lang === "ar"}
        onClick={() => onChange("ar")}
        className="md-segment px-4"
        lang="ar"
        style={{ fontFamily: '"Noto Sans Arabic", var(--md-ref-typeface-plain)' }}
      >
        العربية
      </button>
    </div>
  );
}

interface PrivacyPolicyContentProps {
  readonly lang: PolicyLang;
  readonly onLangChange?: (next: PolicyLang) => void;
  readonly showControls?: boolean;
  readonly showStandaloneLink?: boolean;
  readonly onNavigateStandalone?: () => void;
  readonly headingLevel?: "page" | "modal";
}

export function PrivacyPolicyContent({
  lang,
  onLangChange,
  showControls = true,
  showStandaloneLink = false,
  onNavigateStandalone,
  headingLevel = "page",
}: Readonly<PrivacyPolicyContentProps>) {
  const blocks = PARSED_POLICY[lang];
  const isRtl = lang === "ar";

  return (
    <div className="space-y-6">
      {showControls && onLangChange && (
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <LanguageToggle lang={lang} onChange={onLangChange} />
          <div className="flex flex-wrap items-center gap-2">
            {showStandaloneLink && (
              <Link
                to={lang === "ar" ? "/privacy?lang=ar" : "/privacy"}
                onClick={onNavigateStandalone}
                className="md-btn md-btn-tonal trailing-icon"
              >
                {isRtl ? "فتح الصفحة المستقلة" : "Open /privacy page"}
                <ExternalLink />
              </Link>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="md-btn md-btn-outlined has-icon hidden sm:inline-flex"
            >
              <Printer />
              {isRtl ? "طباعة" : "Print"}
            </button>
          </div>
        </div>
      )}

      <article
        dir={isRtl ? "rtl" : "ltr"}
        lang={lang}
        className="space-y-5 text-on-surface-variant"
        style={{
          fontFamily: isRtl
            ? '"Noto Sans Arabic", var(--md-ref-typeface-plain)'
            : "var(--md-ref-typeface-plain)",
          lineHeight: isRtl ? 1.8 : 1.65,
        }}
      >
        {blocks.map((block, index) => {
          switch (block.type) {
            case "h1": {
              const titleClass =
                headingLevel === "page"
                  ? "text-headline-medium sm:text-headline-large text-on-surface font-medium pb-2 border-b border-outline-variant"
                  : "text-headline-small sm:text-headline-medium text-on-surface font-medium pb-2 border-b border-outline-variant";
              return headingLevel === "page" ? (
                <h1 key={index} className={titleClass}>
                  {renderInline(block.text, `h1-${index}`)}
                </h1>
              ) : (
                <h3 key={index} className={titleClass}>
                  {renderInline(block.text, `h1-${index}`)}
                </h3>
              );
            }

            case "h2": {
              const sectionClass =
                "text-title-large text-on-surface font-medium pt-4 scroll-mt-24";
              return headingLevel === "page" ? (
                <h2 key={index} id={block.id} className={sectionClass}>
                  {renderInline(block.text, `h2-${index}`)}
                </h2>
              ) : (
                <h4 key={index} id={block.id} className={sectionClass}>
                  {renderInline(block.text, `h2-${index}`)}
                </h4>
              );
            }

            case "paragraph": {
              const isMetadataBlock = index <= 2;
              const paragraph = (
                <p
                  className={
                    isMetadataBlock
                      ? "text-body-medium sm:text-body-large text-on-surface-variant"
                      : "text-body-medium sm:text-body-large text-on-surface-variant"
                  }
                >
                  {block.lines.map((line, lineIdx) => (
                    <Fragment key={`${index}-l-${lineIdx}`}>
                      {lineIdx > 0 && <br />}
                      {renderInline(line, `p-${index}-${lineIdx}`)}
                    </Fragment>
                  ))}
                </p>
              );
              if (index === 2) {
                return (
                  <Fragment key={index}>
                    {paragraph}
                    <LegalEntityBox lang={lang} />
                  </Fragment>
                );
              }
              return <Fragment key={index}>{paragraph}</Fragment>;
            }

            case "list":
              return (
                <ul
                  key={index}
                  className="list-disc ps-6 space-y-2 text-body-medium sm:text-body-large text-on-surface-variant"
                >
                  {block.items.map((item, itemIdx) => (
                    <li key={`${index}-i-${itemIdx}`}>
                      {renderInline(item, `li-${index}-${itemIdx}`)}
                    </li>
                  ))}
                </ul>
              );

            case "table":
              return (
                <div
                  key={index}
                  className="overflow-x-auto rounded-[12px] border border-outline-variant bg-surface"
                >
                  <table className="w-full min-w-[540px] border-collapse text-start text-body-medium">
                    <thead>
                      <tr className="bg-surface-container-low border-b border-outline-variant">
                        {block.headers.map((header, hIdx) => (
                          <th
                            key={`${index}-th-${hIdx}`}
                            scope="col"
                            className="px-4 py-3 text-start text-title-small text-on-surface font-medium align-top"
                          >
                            {renderInline(header, `th-${index}-${hIdx}`)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant">
                      {block.rows.map((row, rIdx) => (
                        <tr
                          key={`${index}-tr-${rIdx}`}
                          className="hover:bg-surface-container-lowest/60 transition-colors"
                        >
                          {row.map((cell, cIdx) => (
                            <td
                              key={`${index}-td-${rIdx}-${cIdx}`}
                              className={`px-4 py-3 align-top text-start ${
                                cIdx === 0 ? "font-medium text-on-surface" : "text-on-surface-variant"
                              }`}
                            >
                              {renderInline(cell, `td-${index}-${rIdx}-${cIdx}`)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );

            default: {
              const _exhaustive: never = block;
              return _exhaustive;
            }
          }
        })}
      </article>
    </div>
  );
}
