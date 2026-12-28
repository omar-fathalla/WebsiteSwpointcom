import { mkdir, writeFile, readFile, copyFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { preview } from "vite";
import puppeteer from "puppeteer-core";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROOT, "dist");

const ROUTES = [
  { path: "/", file: "index.html", wait: "h1" },
  { path: "/works/", file: "works/index.html", wait: "h1, h2, h3" },
  { path: "/privacy/", file: "privacy/index.html", wait: "h1" },
  { path: "/links/", file: "links/index.html", wait: "h1" },
  { path: "/demo/", file: "demo/index.html", wait: "h1, h2" },
  { path: "/en/", file: "en/index.html", wait: "h1" },
  { path: "/ar/", file: "ar/index.html", wait: "h1" },
  { path: "/en/tashil/", file: "en/tashil/index.html", wait: "h1" },
  { path: "/ar/tashil/", file: "ar/tashil/index.html", wait: "h1" },
  { path: "/en/tashil-gift/", file: "en/tashil-gift/index.html", wait: "h1" },
  { path: "/ar/tashil-gift/", file: "ar/tashil-gift/index.html", wait: "h1" },
  { path: "/en/tashil-data-sharing/", file: "en/tashil-data-sharing/index.html", wait: "h1" },
  { path: "/ar/tashil-data-sharing/", file: "ar/tashil-data-sharing/index.html", wait: "h1" },
];

function chromePath() {
  return process.env.CHROME_PATH || process.env.PUPPETEER_EXECUTABLE_PATH || "/usr/bin/google-chrome";
}

function normalizeInlineStyles(html) {
  return html.replace(/\sstyle="([^"]*)"/g, (_match, style) => {
    const normalized = style
      .split(";")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const idx = part.indexOf(":");
        if (idx === -1) return part;
        const prop = part.slice(0, idx).trim();
        const value = part.slice(idx + 1).trim();
        // Motion writes the default transform into pre-rendered HTML; React omits it on hydrate.
        if (prop === "transform" && (value === "none" || value === "none ")) return "";
        return `${prop}:${value}`;
      })
      .filter(Boolean)
      .join(";");
    return ` style="${normalized}"`;
  });
}

function sanitizePrerenderedHtml(html, routePath) {
  let next = normalizeInlineStyles(html)
    .replace(/<script[^>]*src="https:\/\/connect\.facebook\.net\/signals\/config\/[^"]*"[^>]*><\/script>/g, "")
    .replace(/<script async="" src="https:\/\/connect\.facebook\.net\/en_US\/fbevents\.js"><\/script>/g, "");

  const isLocale = routePath === "/en/" || routePath === "/ar/" || routePath.startsWith("/en/") || routePath.startsWith("/ar/");
  if (isLocale) {
    next = next
      .replace(/<script(?![^>]*id="ld-route")[^>]*type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/g, "")
      .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, "")
      .replace(/<!-- Structured Data:[\s\S]*?-->/g, "");
    if (/WhatsApp|\+20-121-185-7725|\+971-55-871-5615|wa\.me/i.test(next)) {
      throw new Error(`Locale page ${routePath} still contains a WhatsApp phone number`);
    }
  }
  return next;
}

async function writeSitemap() {
  const lastmod = "2026-12-28";
  const sitemapRoutes = [
    ["https://www.sw-point.com/", "1.0", "weekly"],
    ["https://www.sw-point.com/works/", "0.8", "monthly"],
    ["https://www.sw-point.com/privacy/", "0.6", "monthly"],
    ["https://www.sw-point.com/links/", "0.7", "monthly"],
    ["https://www.sw-point.com/en/", "0.9", "weekly"],
    ["https://www.sw-point.com/ar/", "0.9", "weekly"],
    ["https://www.sw-point.com/en/tashil/", "0.9", "weekly"],
    ["https://www.sw-point.com/ar/tashil/", "0.9", "weekly"],
    ["https://www.sw-point.com/en/tashil-gift/", "0.8", "weekly"],
    ["https://www.sw-point.com/ar/tashil-gift/", "0.8", "weekly"],
    ["https://www.sw-point.com/en/tashil-data-sharing/", "0.8", "weekly"],
    ["https://www.sw-point.com/ar/tashil-data-sharing/", "0.8", "weekly"],
  ];

  const body = sitemapRoutes
    .map(
      ([loc, priority, changefreq]) => `  <url>
    <loc>${loc}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`,
    )
    .join("\n\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">

  <!-- Switch Point — www.sw-point.com | Sitemap -->

${body}

</urlset>
`;
  await writeFile(path.join(DIST, "sitemap.xml"), xml);
  await writeFile(path.join(ROOT, "public", "sitemap.xml"), xml);
}

async function prerenderRoute(page, origin, route) {
  const url = new URL(route.path, origin).href;
  await page.goto(url, { waitUntil: "networkidle0", timeout: 60000 });
  await page.waitForSelector("#root *", { timeout: 30000 });
  await page.waitForSelector(route.wait, { timeout: 30000 });
  await page.evaluate(async () => {
    const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const height = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
    for (let y = 0; y < height; y += 700) {
      window.scrollTo(0, y);
      await delay(80);
    }
    window.scrollTo(0, 0);
    window.dispatchEvent(new Event("scroll"));
    await delay(250);
  });
  await page.waitForFunction(() => document.title && document.title.length > 8, { timeout: 15000 });
  await page.waitForFunction(() => window.scrollY === 0 && !document.querySelector(".md-fab"), { timeout: 10000 }).catch(() => undefined);

  let html = await page.content();
  html = sanitizePrerenderedHtml(html, route.path);
  const rootText = await page.$eval("#root", (el) => el.textContent?.trim() ?? "");
  if (rootText.length < 40) {
    throw new Error(`Pre-render for ${route.path} produced empty body content`);
  }
  if (!html.includes('rel="canonical"')) {
    throw new Error(`Pre-render for ${route.path} is missing a canonical link`);
  }
  if (!html.includes("محمد احمد حسن فتح الله")) {
    throw new Error(`Pre-render for ${route.path} is missing the legal business name`);
  }

  const outFile = path.join(DIST, route.file);
  await mkdir(path.dirname(outFile), { recursive: true });
  await writeFile(outFile, html);
  const title = await page.title();
  console.log(`pre-rendered ${route.path} → ${route.file} (${title})`);
}

async function main() {
  const previewServer = await preview({
    preview: { port: 4179, strictPort: true, host: "127.0.0.1" },
  });
  const origin = previewServer.resolvedUrls?.local[0] ?? "http://127.0.0.1:4179/";

  const browser = await puppeteer.launch({
    executablePath: chromePath(),
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });
    await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
    await page.evaluateOnNewDocument(() => {
      try {
        localStorage.setItem("sp_theme", "light");
      } catch {
        /* ignore */
      }
    });

    const ordered = [...ROUTES.filter((route) => route.path !== "/"), ROUTES.find((route) => route.path === "/")];
    for (const route of ordered) {
      if (!route) continue;
      await prerenderRoute(page, origin, route);
    }
  } finally {
    await browser.close();
    previewServer.httpServer.close();
  }

  await mkdir(path.join(DIST, "tashil-links"), { recursive: true });
  await writeFile(
    path.join(DIST, "tashil-links", "index.html"),
    `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><link rel="canonical" href="https://www.sw-point.com/links/"><meta http-equiv="refresh" content="0;url=/links/"><title>روابط تسهيل</title></head><body><p><a href="/links/">روابط تسهيل</a></p></body></html>`,
  );

  await writeSitemap();
  await copyFile(path.join(ROOT, "public", "robots.txt"), path.join(DIST, "robots.txt"));
  await copyFile(path.join(ROOT, "public", "404.html"), path.join(DIST, "404.html"));
  await writeFile(path.join(DIST, "CNAME"), "www.sw-point.com\n");

  const robots = await readFile(path.join(DIST, "robots.txt"), "utf8");
  if (!robots.includes("Sitemap: https://www.sw-point.com/sitemap.xml")) {
    throw new Error("robots.txt is missing the canonical sitemap URL");
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
