import {
  OG_IMAGE,
  SITE_URL,
  findPublicRoute,
  type PublicRouteSeo,
} from "./publicRoutes";

function setMeta(name: string, content: string, isProperty = false): void {
  const attr = isProperty ? "property" : "name";
  let el = document.querySelector(`meta[${attr}="${name}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, name);
    document.head.appendChild(el);
  }
  el.content = content;
}

function setCanonical(href: string): void {
  let el = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement("link");
    el.rel = "canonical";
    document.head.appendChild(el);
  }
  el.href = href;
}

function setHreflang(route: PublicRouteSeo): void {
  document.querySelectorAll('link[rel="alternate"][hreflang]').forEach((node) => node.remove());
  for (const alternate of route.alternates) {
    const link = document.createElement("link");
    link.rel = "alternate";
    link.hreflang = alternate.hreflang;
    link.href = alternate.href;
    document.head.appendChild(link);
  }
}

function setJsonLd(id: string, data: Record<string, unknown> | undefined): void {
  const existing = document.querySelector(`#${id}`);
  if (!data) {
    existing?.remove();
    return;
  }
  let el = existing as HTMLScriptElement | null;
  if (!el) {
    el = document.createElement("script");
    el.id = id;
    el.type = "application/ld+json";
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(data);
}

/** Apply unique title, description, canonical, OG/Twitter, hreflang, and html lang/dir. */
export function applyPublicRouteSeo(pathname: string): PublicRouteSeo | undefined {
  const route = findPublicRoute(pathname);
  if (!route) return undefined;

  document.title = route.title;
  document.documentElement.lang = route.lang;
  document.documentElement.dir = route.dir;

  setMeta("title", route.title);
  setMeta("description", route.description);
  setMeta("robots", route.robots);
  setMeta("googlebot", route.robots.startsWith("noindex") ? "noindex, nofollow" : "index, follow");
  setMeta("language", route.lang === "ar" ? "Arabic" : "English");

  setCanonical(route.canonical);
  setHreflang(route);

  setMeta("og:type", "website", true);
  setMeta("og:url", route.canonical, true);
  setMeta("og:title", route.title, true);
  setMeta("og:description", route.description, true);
  setMeta("og:image", route.ogImage, true);
  setMeta("og:image:width", route.ogImage.endsWith("tashil-logo.png") ? "1024" : "1200", true);
  setMeta("og:image:height", route.ogImage.endsWith("tashil-logo.png") ? "1024" : "630", true);
  setMeta("og:image:type", route.ogImage.endsWith(".png") ? "image/png" : "image/jpeg", true);
  setMeta("og:image:alt", route.ogImageAlt, true);
  setMeta("og:site_name", "Switch Point", true);
  setMeta("og:locale", route.ogLocale, true);

  setMeta("twitter:card", "summary_large_image");
  setMeta("twitter:url", route.canonical);
  setMeta("twitter:title", route.title);
  setMeta("twitter:description", route.description);
  setMeta("twitter:image", route.ogImage);
  setMeta("twitter:image:alt", route.ogImageAlt);

  setJsonLd("ld-route", route.jsonLd);
  return route;
}

export { OG_IMAGE, SITE_URL };
