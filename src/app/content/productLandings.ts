import type { ProductId } from "../components/productsData";
import type { RouteLang } from "../seo/publicRoutes";

export interface LandingCopy {
  readonly eyebrow: string;
  readonly title: string;
  readonly lead: string;
  readonly problemTitle: string;
  readonly problem: string;
  readonly solutionTitle: string;
  readonly solution: string;
  readonly featuresTitle: string;
  readonly features: readonly string[];
  readonly workflowTitle: string;
  readonly workflow: readonly { title: string; text: string }[];
  readonly pricingTitle: string;
  readonly pricing: string;
  readonly ctaDemo: string;
  readonly ctaContact: string;
  readonly ctaSubscribe: string;
  readonly otherLang: string;
  readonly home: string;
  readonly products: string;
}

export interface ProductLanding {
  readonly id: ProductId;
  readonly slug: "tashil" | "tashil-gift" | "tashil-data-sharing";
  readonly image: string;
  readonly imageAlt: Record<RouteLang, string>;
  readonly copy: Record<RouteLang, LandingCopy>;
}

export const PRODUCT_LANDINGS: readonly ProductLanding[] = [
  {
    id: "tashil",
    slug: "tashil",
    image: "/products/tashil-app/03_supervisor_home.webp",
    imageAlt: {
      en: "Tashil supervisor home for attendance and branch operations",
      ar: "الشاشة الرئيسية لمشرف تسهيل لمتابعة الحضور والفروع",
    },
    copy: {
      en: {
        eyebrow: "Tashil Employee",
        title: "Employee attendance, QR check-in, and HR for multi-branch teams",
        lead: "Tashil helps retail and multi-branch companies record attendance, track shifts and branches, assign tasks, and run day-to-day HR from one employee app and supervisor workspace.",
        problemTitle: "The operating gap",
        problem:
          "Supervisors cannot reliably confirm that staff are on site, shift coverage is hard to see across branches, and HR still closes attendance from scattered sheets.",
        solutionTitle: "What Tashil does",
        solution:
          "Employees check in with QR or branch location rules, supervisors follow live attendance and tasks, and HR reviews leave, permissions, and payroll inputs in one system.",
        featuresTitle: "Core capabilities",
        features: [
          "QR check-in and check-out for employees",
          "Shift and branch tracking across retail locations",
          "Task assignment and field follow-up",
          "Leave, permission, and HR request workflows",
          "Supervisor visibility for multi-branch companies",
          "Android, iOS, and web command center",
        ],
        workflowTitle: "How teams use Tashil",
        workflow: [
          { title: "Set branches", text: "Define branches, shifts, and who belongs to each location." },
          { title: "Check in", text: "Employees record attendance with QR or approved branch rules." },
          { title: "Track the day", text: "Supervisors follow attendance, tasks, and exceptions live." },
          { title: "Close HR", text: "Leave, permissions, and payroll inputs stay in one audit trail." },
        ],
        pricingTitle: "Subscription",
        pricing: "83.33 EGP per employee / month, billed in EGP.",
        ctaDemo: "Book a Tashil demo",
        ctaContact: "Contact Switch Point",
        ctaSubscribe: "View subscriptions",
        otherLang: "العربية",
        home: "Switch Point home",
        products: "All products",
      },
      ar: {
        eyebrow: "تسهيل الموظف",
        title: "حضور وانصراف الموظفين وتسجيل QR وإدارة الموارد البشرية للفروع المتعددة",
        lead: "تسهيل يساعد شركات التجزئة والشركات متعددة الفروع على تسجيل الحضور، ومتابعة الورديات والفروع، وتوزيع المهام، وإدارة الموارد البشرية من تطبيق الموظف ومساحة المشرف.",
        problemTitle: "فجوة التشغيل",
        problem:
          "يصعب على المشرف التأكد من وجود الموظف في الفرع، ومتابعة تغطية الورديات بين الفروع، بينما تُغلق الموارد البشرية الحضور من جداول متفرقة.",
        solutionTitle: "ماذا يقدّم تسهيل",
        solution:
          "يسجّل الموظف الحضور برمز QR أو وفق قواعد موقع الفرع، ويتابع المشرف الحضور والمهام مباشرة، وتراجع الموارد البشرية الإجازات والأذونات ومدخلات الرواتب في نظام واحد.",
        featuresTitle: "القدرات الأساسية",
        features: [
          "تسجيل حضور وانصراف برمز QR",
          "متابعة الورديات والفروع في مواقع التجزئة",
          "توزيع المهام والمتابعة الميدانية",
          "مسارات الإجازات والأذونات وطلبات الموارد البشرية",
          "رؤية المشرف للشركات متعددة الفروع",
          "تطبيق أندرويد وآيفون ولوحة ويب للمشرف",
        ],
        workflowTitle: "كيف تستخدم الفرق تسهيل",
        workflow: [
          { title: "إعداد الفروع", text: "تحديد الفروع والورديات وانتماء كل موظف لموقع العمل." },
          { title: "تسجيل الحضور", text: "يسجّل الموظف الحضور برمز QR أو وفق قواعد الفرع المعتمدة." },
          { title: "متابعة اليوم", text: "يتابع المشرف الحضور والمهام والاستثناءات مباشرة." },
          { title: "إغلاق الموارد البشرية", text: "تبقى الإجازات والأذونات ومدخلات الرواتب في سجل واحد." },
        ],
        pricingTitle: "الاشتراك",
        pricing: "٨٣٫٣٣ جنيه لكل موظف / شهرياً، بالفوترة بالجنيه المصري.",
        ctaDemo: "احجز عرض تسهيل",
        ctaContact: "تواصل مع Switch Point",
        ctaSubscribe: "عرض الاشتراكات",
        otherLang: "English",
        home: "الصفحة الرئيسية",
        products: "كل المنتجات",
      },
    },
  },
  {
    id: "gift",
    slug: "tashil-gift",
    image: "/products/tashil-gift/04-admin-campaigns.webp",
    imageAlt: {
      en: "Tashil Gift campaigns overview",
      ar: "نظرة عامة على حملات تسهيل جيفت",
    },
    copy: {
      en: {
        eyebrow: "Tashil Gift",
        title: "Loyalty, gifts, and rewards management for retail campaigns",
        lead: "Tashil Gift runs in-store loyalty and reward programs: shoppers qualify, prizes are issued, and branch teams see stock and campaign results without spreadsheet follow-up.",
        problemTitle: "The operating gap",
        problem:
          "Gift and loyalty campaigns leak through reused receipts, prize stock is hard to trust, and brand teams cannot see redemptions per branch in time.",
        solutionTitle: "What Tashil Gift does",
        solution:
          "Campaign rules, receipt checks, prize inventory, and shopper rewards stay in one portal so retail and brand teams can run gifts and loyalty with a clear record.",
        featuresTitle: "Core capabilities",
        features: [
          "Loyalty and rewards campaign setup",
          "Gift and prize stock per branch",
          "Receipt validation before a reward is issued",
          "Shopper games and instant reward flows",
          "Partner visibility for stock and daily results",
          "Campaign reports for brand and retail teams",
        ],
        workflowTitle: "How a reward campaign runs",
        workflow: [
          { title: "Launch", text: "Set branches, prize rules, and the reward experience." },
          { title: "Qualify", text: "A valid purchase unlocks the shopper reward flow." },
          { title: "Redeem", text: "The gift or prize is issued and stock updates immediately." },
          { title: "Report", text: "Teams review redemptions, remaining stock, and campaign totals." },
        ],
        pricingTitle: "Subscription",
        pricing: "1,000 EGP per branch / month, billed in EGP.",
        ctaDemo: "Request a Gift demo",
        ctaContact: "Contact Switch Point",
        ctaSubscribe: "View subscriptions",
        otherLang: "العربية",
        home: "Switch Point home",
        products: "All products",
      },
      ar: {
        eyebrow: "تسهيل جيفت",
        title: "إدارة الولاء والهدايا والمكافآت لحملات التجزئة",
        lead: "تسهيل جيفت يشغّل برامج الولاء والمكافآت داخل الفروع: يتأهل المتسوق، تُصرف الجائزة، ويرى فريق الفرع المخزون ونتائج الحملة دون متابعة يدوية على الجداول.",
        problemTitle: "فجوة التشغيل",
        problem:
          "تتسرب حملات الهدايا والولاء بسبب الإيصالات المعاد استخدامها، ويصعب الوثوق بمخزون الجوائز، ولا ترى فرق العلامات الاستبدالات لكل فرع في الوقت المناسب.",
        solutionTitle: "ماذا يقدّم تسهيل جيفت",
        solution:
          "تبقى قواعد الحملة وفحص الإيصال ومخزون الجوائز ومكافآت المتسوقين في بوابة واحدة، حتى تدير فرق التجزئة والعلامات الهدايا والولاء بسجل واضح.",
        featuresTitle: "القدرات الأساسية",
        features: [
          "إعداد حملات الولاء والمكافآت",
          "مخزون الهدايا والجوائز لكل فرع",
          "التحقق من الإيصال قبل صرف المكافأة",
          "ألعاب المتسوق ومسارات المكافأة الفورية",
          "رؤية الشريك للمخزون والنتائج اليومية",
          "تقارير الحملات لفرق العلامة والتجزئة",
        ],
        workflowTitle: "كيف تسير حملة المكافآت",
        workflow: [
          { title: "الإطلاق", text: "تحديد الفروع وقواعد الجوائز وتجربة المكافأة." },
          { title: "التأهل", text: "عملية شراء صحيحة تفتح مسار مكافأة المتسوق." },
          { title: "الاستبدال", text: "تُصرف الهدية أو الجائزة ويتحدث المخزون فوراً." },
          { title: "التقرير", text: "تراجع الفرق الاستبدالات والمخزون المتبقي وإجمالي الحملة." },
        ],
        pricingTitle: "الاشتراك",
        pricing: "١٬٠٠٠ جنيه لكل فرع / شهرياً، بالفوترة بالجنيه المصري.",
        ctaDemo: "اطلب عرض تسهيل جيفت",
        ctaContact: "تواصل مع Switch Point",
        ctaSubscribe: "عرض الاشتراكات",
        otherLang: "English",
        home: "الصفحة الرئيسية",
        products: "كل المنتجات",
      },
    },
  },
  {
    id: "data",
    slug: "tashil-data-sharing",
    image: "/products/tashil-data-sharing/01-executive-dashboard.webp",
    imageAlt: {
      en: "Tashil Data Sharing executive dashboard",
      ar: "لوحة المتابعة التنفيذية لتسهيل لمشاركة البيانات",
    },
    copy: {
      en: {
        eyebrow: "Tashil Data Sharing",
        title: "Supplier and retailer sales and inventory data sharing",
        lead: "Tashil Data Sharing gives manufacturers and retail chains one portal for sell-in, sell-out, and inventory visibility, so replenishment and branch performance are based on shared numbers.",
        problemTitle: "The operating gap",
        problem:
          "Suppliers receive chain sales as delayed files, retailers cannot share a clean inventory picture, and both sides miss out-of-stock risk until it is expensive.",
        solutionTitle: "What Tashil Data Sharing does",
        solution:
          "Sales and inventory files are ingested into a tenant portal with dashboards, store comparisons, and replenishment views that suppliers and retailers can review together.",
        featuresTitle: "Core capabilities",
        features: [
          "Shared sales and inventory reporting",
          "Sell-in and sell-out visibility",
          "Out-of-stock monitoring by branch",
          "Store matrix and performance comparison",
          "Replenishment and purchase-order follow-up",
          "Arabic and English portal experience",
        ],
        workflowTitle: "How shared data becomes action",
        workflow: [
          { title: "Share files", text: "Upload sales, inventory, and product master data." },
          { title: "Validate", text: "Rows are checked and unmatched items are flagged." },
          { title: "Review", text: "Dashboards show branch sales, stock, and gaps." },
          { title: "Replenish", text: "Teams act on shared numbers instead of late spreadsheets." },
        ],
        pricingTitle: "Subscription",
        pricing: "5,000 EGP flat / month, billed in EGP.",
        ctaDemo: "Talk to us about Data Sharing",
        ctaContact: "Contact Switch Point",
        ctaSubscribe: "View subscriptions",
        otherLang: "العربية",
        home: "Switch Point home",
        products: "All products",
      },
      ar: {
        eyebrow: "تسهيل لمشاركة البيانات",
        title: "مشاركة بيانات المبيعات والمخزون بين المورّد والتاجر",
        lead: "تسهيل لمشاركة البيانات يمنح المصنّعين وسلاسل التجزئة بوابة واحدة لرؤية التوريد والمبيعات والمخزون، حتى تعتمد إعادة التوريد وأداء الفروع على أرقام مشتركة.",
        problemTitle: "فجوة التشغيل",
        problem:
          "يستلم المورّد مبيعات السلسلة في ملفات متأخرة، ولا يستطيع التاجر مشاركة صورة مخزون واضحة، ويكتشف الطرفان خطر نفاد المخزون بعد أن يصبح مكلفاً.",
        solutionTitle: "ماذا يقدّم تسهيل لمشاركة البيانات",
        solution:
          "تُدخل ملفات المبيعات والمخزون إلى بوابة خاصة مع لوحات متابعة ومقارنة الفروع وخطط إعادة التوريد ليراجعها المورّد والتاجر معاً.",
        featuresTitle: "القدرات الأساسية",
        features: [
          "تقارير مشتركة للمبيعات والمخزون",
          "رؤية التوريد والمبيعات",
          "متابعة نفاد المخزون حسب الفرع",
          "مصفوفة المتاجر ومقارنة الأداء",
          "متابعة إعادة التوريد وأوامر الشراء",
          "تجربة بوابة بالعربية والإنجليزية",
        ],
        workflowTitle: "كيف تتحول البيانات المشتركة إلى إجراء",
        workflow: [
          { title: "مشاركة الملفات", text: "رفع بيانات المبيعات والمخزون والمنتجات الأساسية." },
          { title: "التحقق", text: "تُراجع الصفوف وتُعلَّم العناصر غير المطابقة." },
          { title: "المراجعة", text: "تعرض اللوحات مبيعات الفروع والمخزون والفجوات." },
          { title: "إعادة التوريد", text: "تعمل الفرق على أرقام مشتركة بدل الجداول المتأخرة." },
        ],
        pricingTitle: "الاشتراك",
        pricing: "٥٬٠٠٠ جنيه ثابت / شهرياً، بالفوترة بالجنيه المصري.",
        ctaDemo: "تحدث معنا عن مشاركة البيانات",
        ctaContact: "تواصل مع Switch Point",
        ctaSubscribe: "عرض الاشتراكات",
        otherLang: "English",
        home: "الصفحة الرئيسية",
        products: "كل المنتجات",
      },
    },
  },
];

export function landingBySlug(slug: string): ProductLanding | undefined {
  return PRODUCT_LANDINGS.find((item) => item.slug === slug);
}

export const HUB_COPY: Record<
  RouteLang,
  {
    title: string;
    lead: string;
    open: string;
    home: string;
    otherLang: string;
    contact: string;
  }
> = {
  en: {
    title: "Switch Point products",
    lead: "Arabic and English product pages for Tashil employee attendance, Tashil Gift rewards, and Tashil Data Sharing.",
    open: "Open product page",
    home: "Switch Point home",
    otherLang: "العربية",
    contact: "Contact Switch Point",
  },
  ar: {
    title: "منتجات Switch Point",
    lead: "صفحات المنتجات بالعربية والإنجليزية لتسهيل الموظف، وتسهيل جيفت، وتسهيل لمشاركة البيانات.",
    open: "افتح صفحة المنتج",
    home: "الصفحة الرئيسية",
    otherLang: "English",
    contact: "تواصل مع Switch Point",
  },
};
