export const SITE_URL = "https://www.sw-point.com";
export const OG_IMAGE = `${SITE_URL}/og-image.png`;

export type RouteLang = "en" | "ar";

export interface AlternateLink {
  readonly hreflang: string;
  readonly href: string;
}

export interface PublicRouteSeo {
  readonly path: string;
  readonly title: string;
  readonly description: string;
  readonly lang: RouteLang;
  readonly dir: "ltr" | "rtl";
  readonly robots: string;
  readonly ogLocale: string;
  readonly ogImage: string;
  readonly ogImageAlt: string;
  readonly canonical: string;
  readonly alternates: readonly AlternateLink[];
  readonly changefreq: "weekly" | "monthly";
  readonly priority: string;
  readonly sitemap: boolean;
  readonly jsonLd?: Record<string, unknown>;
}

const INDEX_ROBOTS = "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";
const NOINDEX_ROBOTS = "noindex, nofollow";

export function withTrailingSlash(path: string): string {
  if (path === "/") return "/";
  const clean = path.endsWith("/") ? path : `${path}/`;
  return clean.startsWith("/") ? clean : `/${clean}`;
}

export function canonicalUrl(path: string): string {
  return `${SITE_URL}${withTrailingSlash(path)}`;
}

function pairAlternates(enPath: string, arPath: string): AlternateLink[] {
  return [
    { hreflang: "en", href: canonicalUrl(enPath) },
    { hreflang: "ar", href: canonicalUrl(arPath) },
    { hreflang: "x-default", href: canonicalUrl(enPath) },
  ];
}

const ORG_JSON_LD = {
  "@type": "Organization",
  name: "Switch Point",
  url: SITE_URL,
  logo: `${SITE_URL}/logo.png`,
  email: "support@sw-point.com",
};

function softwareJsonLd(opts: {
  name: string;
  description: string;
  url: string;
  price: string;
  priceUnit: string;
}): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: opts.name,
        description: opts.description,
        url: opts.url,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web, Android, iOS",
        image: OG_IMAGE,
        publisher: ORG_JSON_LD,
        offers: {
          "@type": "Offer",
          price: opts.price,
          priceCurrency: "EGP",
          description: opts.priceUnit,
          url: `${SITE_URL}/#subscriptions`,
        },
      },
      {
        ...ORG_JSON_LD,
        "@context": "https://schema.org",
      },
    ],
  };
}

export const PUBLIC_ROUTES: readonly PublicRouteSeo[] = [
  {
    path: "/",
    title: "Switch Point — Digital Product Studio | UI/UX Design & App Development",
    description:
      "Switch Point is a digital product studio in Egypt & UAE. We run Tashil, Tashil Gift and Tashil Data Sharing as monthly SaaS subscriptions (billed in EGP via Paymob), and design and build Flutter apps, Angular platforms and Firebase backends for clients.",
    lang: "en",
    dir: "ltr",
    robots: INDEX_ROBOTS,
    ogLocale: "en_US",
    ogImage: OG_IMAGE,
    ogImageAlt: "Switch Point Digital Product Studio",
    canonical: canonicalUrl("/"),
    alternates: [],
    changefreq: "weekly",
    priority: "1.0",
    sitemap: true,
  },
  {
    path: "/works/",
    title: "Studio Works & Services — Switch Point",
    description:
      "Switch Point studio works and services: mobile, web, backend and UI/UX capabilities, our engineering process, and client platforms: LUX-Line, Emirates Delivery Hub, UK Transport & Removals, Chapeau ERP — Flutter, Angular, React and Firebase case studies.",
    lang: "en",
    dir: "ltr",
    robots: INDEX_ROBOTS,
    ogLocale: "en_US",
    ogImage: OG_IMAGE,
    ogImageAlt: "Switch Point studio works and services",
    canonical: canonicalUrl("/works/"),
    alternates: [],
    changefreq: "monthly",
    priority: "0.8",
    sitemap: true,
  },
  {
    path: "/privacy/",
    title: "Privacy Policy: Tashil Employee — Switch Point",
    description:
      "Official bilingual (English & Arabic) Privacy Policy for the Tashil Employee mobile app and web dashboard operated by Switch Point. Effective December 11, 2026.",
    lang: "en",
    dir: "ltr",
    robots: INDEX_ROBOTS,
    ogLocale: "en_US",
    ogImage: OG_IMAGE,
    ogImageAlt: "Tashil Employee privacy policy",
    canonical: canonicalUrl("/privacy/"),
    alternates: [],
    changefreq: "monthly",
    priority: "0.6",
    sitemap: true,
  },
  {
    path: "/links/",
    title: "روابط تسهيل للموظفين | Tashil Employee",
    description:
      "روابط تسهيل للموظفين: زيارة الموقع، تحميل التطبيق من Google Play وApp Store، قناة يوتيوب، صفحة فيسبوك، وLinkedIn. sw-point.com",
    lang: "ar",
    dir: "rtl",
    robots: INDEX_ROBOTS,
    ogLocale: "ar_EG",
    ogImage: `${SITE_URL}/tashil-logo.png`,
    ogImageAlt: "شعار تسهيل للموظفين",
    canonical: canonicalUrl("/links/"),
    alternates: [],
    changefreq: "monthly",
    priority: "0.7",
    sitemap: true,
  },
  {
    path: "/demo/",
    title: "Book a Tashil Demo | Switch Point",
    description:
      "Book a demo of Tashil for field team attendance and operations: QR or branch-radius check-in, Fake GPS blocking, live supervisor tracking, offline photo reports, leave & permission requests, and payroll management.",
    lang: "en",
    dir: "ltr",
    robots: NOINDEX_ROBOTS,
    ogLocale: "en_US",
    ogImage: OG_IMAGE,
    ogImageAlt: "Book a Tashil demo",
    canonical: canonicalUrl("/demo/"),
    alternates: [],
    changefreq: "monthly",
    priority: "0.3",
    sitemap: false,
  },
  {
    path: "/en/",
    title: "Switch Point Products | Tashil, Tashil Gift, Tashil Data Sharing",
    description:
      "Explore Switch Point products in English: Tashil employee attendance, Tashil Gift loyalty rewards, and Tashil Data Sharing for supplier and retailer sales and inventory.",
    lang: "en",
    dir: "ltr",
    robots: INDEX_ROBOTS,
    ogLocale: "en_US",
    ogImage: OG_IMAGE,
    ogImageAlt: "Switch Point products",
    canonical: canonicalUrl("/en/"),
    alternates: pairAlternates("/en/", "/ar/"),
    changefreq: "weekly",
    priority: "0.9",
    sitemap: true,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "Switch Point",
      url: SITE_URL,
      logo: `${SITE_URL}/logo.png`,
      email: "support@sw-point.com",
    },
  },
  {
    path: "/ar/",
    title: "منتجات Switch Point | تسهيل، تسهيل جيفت، تسهيل لمشاركة البيانات",
    description:
      "تعرّف على منتجات Switch Point بالعربية: تسهيل الموظف للحضور والانصراف، تسهيل جيفت للمكافآت والولاء، وتسهيل لمشاركة بيانات المبيعات والمخزون بين المورّد والتاجر.",
    lang: "ar",
    dir: "rtl",
    robots: INDEX_ROBOTS,
    ogLocale: "ar_EG",
    ogImage: OG_IMAGE,
    ogImageAlt: "منتجات Switch Point",
    canonical: canonicalUrl("/ar/"),
    alternates: pairAlternates("/en/", "/ar/"),
    changefreq: "weekly",
    priority: "0.9",
    sitemap: true,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "Switch Point",
      url: SITE_URL,
      logo: `${SITE_URL}/logo.png`,
      email: "support@sw-point.com",
    },
  },
  {
    path: "/en/tashil/",
    title: "Tashil Employee Attendance & HR | Switch Point",
    description:
      "Tashil is Switch Point’s employee attendance and HR platform for retail and multi-branch companies: QR check-in, shift and branch tracking, tasks, and workforce management.",
    lang: "en",
    dir: "ltr",
    robots: INDEX_ROBOTS,
    ogLocale: "en_US",
    ogImage: OG_IMAGE,
    ogImageAlt: "Tashil employee attendance platform",
    canonical: canonicalUrl("/en/tashil/"),
    alternates: pairAlternates("/en/tashil/", "/ar/tashil/"),
    changefreq: "weekly",
    priority: "0.9",
    sitemap: true,
    jsonLd: softwareJsonLd({
      name: "Tashil",
      description:
        "Employee attendance, QR check-in, shift and branch tracking, tasks, and HR management for retail and multi-branch companies.",
      url: canonicalUrl("/en/tashil/"),
      price: "83.33",
      priceUnit: "Monthly subscription per employee",
    }),
  },
  {
    path: "/ar/tashil/",
    title: "تسهيل الموظف — حضور وانصراف وإدارة موارد بشرية | Switch Point",
    description:
      "تسهيل الموظف من Switch Point: حضور وانصراف برمز QR، متابعة الورديات والفروع، المهام، وإدارة الموارد البشرية لشركات التجزئة ومتعددة الفروع.",
    lang: "ar",
    dir: "rtl",
    robots: INDEX_ROBOTS,
    ogLocale: "ar_EG",
    ogImage: OG_IMAGE,
    ogImageAlt: "منصة تسهيل الموظف",
    canonical: canonicalUrl("/ar/tashil/"),
    alternates: pairAlternates("/en/tashil/", "/ar/tashil/"),
    changefreq: "weekly",
    priority: "0.9",
    sitemap: true,
    jsonLd: softwareJsonLd({
      name: "تسهيل الموظف",
      description:
        "حضور وانصراف الموظفين، تسجيل الدخول برمز QR، متابعة الورديات والفروع، المهام، وإدارة الموارد البشرية.",
      url: canonicalUrl("/ar/tashil/"),
      price: "83.33",
      priceUnit: "اشتراك شهري لكل موظف",
    }),
  },
  {
    path: "/en/tashil-gift/",
    title: "Tashil Gift Loyalty & Rewards | Switch Point",
    description:
      "Tashil Gift manages loyalty, gifts, and rewards campaigns for brands and retail branches, with receipt validation, prize stock, and shopper rewards.",
    lang: "en",
    dir: "ltr",
    robots: INDEX_ROBOTS,
    ogLocale: "en_US",
    ogImage: OG_IMAGE,
    ogImageAlt: "Tashil Gift loyalty and rewards",
    canonical: canonicalUrl("/en/tashil-gift/"),
    alternates: pairAlternates("/en/tashil-gift/", "/ar/tashil-gift/"),
    changefreq: "weekly",
    priority: "0.8",
    sitemap: true,
    jsonLd: softwareJsonLd({
      name: "Tashil Gift",
      description: "Loyalty, gifts, and rewards management for retail campaigns.",
      url: canonicalUrl("/en/tashil-gift/"),
      price: "1000",
      priceUnit: "Monthly subscription per branch",
    }),
  },
  {
    path: "/ar/tashil-gift/",
    title: "تسهيل جيفت — الولاء والهدايا والمكافآت | Switch Point",
    description:
      "تسهيل جيفت لإدارة الولاء والهدايا والمكافآت: حملات داخل الفروع، التحقق من الإيصالات، مخزون الجوائز، ومكافآت المتسوقين.",
    lang: "ar",
    dir: "rtl",
    robots: INDEX_ROBOTS,
    ogLocale: "ar_EG",
    ogImage: OG_IMAGE,
    ogImageAlt: "تسهيل جيفت للولاء والمكافآت",
    canonical: canonicalUrl("/ar/tashil-gift/"),
    alternates: pairAlternates("/en/tashil-gift/", "/ar/tashil-gift/"),
    changefreq: "weekly",
    priority: "0.8",
    sitemap: true,
    jsonLd: softwareJsonLd({
      name: "تسهيل جيفت",
      description: "إدارة الولاء والهدايا والمكافآت لحملات التجزئة.",
      url: canonicalUrl("/ar/tashil-gift/"),
      price: "1000",
      priceUnit: "اشتراك شهري لكل فرع",
    }),
  },
  {
    path: "/en/tashil-data-sharing/",
    title: "Tashil Data Sharing for Suppliers & Retailers | Switch Point",
    description:
      "Tashil Data Sharing connects suppliers and retailers with shared sales and inventory data, dashboards, out-of-stock alerts, and replenishment views.",
    lang: "en",
    dir: "ltr",
    robots: INDEX_ROBOTS,
    ogLocale: "en_US",
    ogImage: OG_IMAGE,
    ogImageAlt: "Tashil Data Sharing portal",
    canonical: canonicalUrl("/en/tashil-data-sharing/"),
    alternates: pairAlternates("/en/tashil-data-sharing/", "/ar/tashil-data-sharing/"),
    changefreq: "weekly",
    priority: "0.8",
    sitemap: true,
    jsonLd: softwareJsonLd({
      name: "Tashil Data Sharing",
      description: "Supplier and retailer sales and inventory data sharing.",
      url: canonicalUrl("/en/tashil-data-sharing/"),
      price: "5000",
      priceUnit: "Flat monthly company subscription",
    }),
  },
  {
    path: "/ar/tashil-data-sharing/",
    title: "تسهيل لمشاركة البيانات — مبيعات ومخزون المورّد والتاجر | Switch Point",
    description:
      "تسهيل لمشاركة البيانات يربط المورّد والتاجر ببيانات المبيعات والمخزون، مع لوحات متابعة وتنبيهات نفاد المخزون وخطط إعادة التوريد.",
    lang: "ar",
    dir: "rtl",
    robots: INDEX_ROBOTS,
    ogLocale: "ar_EG",
    ogImage: OG_IMAGE,
    ogImageAlt: "تسهيل لمشاركة البيانات",
    canonical: canonicalUrl("/ar/tashil-data-sharing/"),
    alternates: pairAlternates("/en/tashil-data-sharing/", "/ar/tashil-data-sharing/"),
    changefreq: "weekly",
    priority: "0.8",
    sitemap: true,
    jsonLd: softwareJsonLd({
      name: "تسهيل لمشاركة البيانات",
      description: "مشاركة بيانات المبيعات والمخزون بين المورّد والتاجر.",
      url: canonicalUrl("/ar/tashil-data-sharing/"),
      price: "5000",
      priceUnit: "اشتراك شهري ثابت للشركة",
    }),
  },
];

export const PRERENDER_PATHS: readonly string[] = PUBLIC_ROUTES.map((route) => route.path);

export function normalizePathname(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, "") || "/";
  if (trimmed === "/tashil-links") return "/links/";
  return withTrailingSlash(trimmed);
}

export function findPublicRoute(pathname: string): PublicRouteSeo | undefined {
  const normalized = normalizePathname(pathname);
  return PUBLIC_ROUTES.find((route) => route.path === normalized);
}

export function sitemapXml(lastmod = "2026-12-28"): string {
  const urls = PUBLIC_ROUTES.filter((route) => route.sitemap)
    .map((route) => {
      const image = `    <image:image>
      <image:loc>${route.ogImage}</image:loc>
      <image:title>${escapeXml(route.title)}</image:title>
    </image:image>`;
      return `  <url>
    <loc>${route.canonical}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
${image}
  </url>`;
    })
    .join("\n\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">

  <!-- Switch Point — www.sw-point.com | Sitemap -->

${urls}

</urlset>
`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
