import { useState, useEffect, useRef } from "react";
import {
  QrCode,
  ShieldAlert,
  MapPin,
  CalendarCheck2,
  Camera,
  Wallet,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Phone,
  MessageCircle,
  Clock,
  Mail,
  ChevronDown,
  Smartphone,
} from "lucide-react";

interface TashilDemoSectionProps {
  readonly onOpenLegal?: (tab: string) => void;
}

interface AttributionData {
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_term: string;
  utm_content: string;
  referrer: string;
  landing_url: string;
}

interface FormState {
  name: string;
  company: string;
  country: "" | "EG" | "AE";
  phone: string;
  email: string;
  team_size: string;
  preferred_time: string;
  website: string;
}

type FieldKey = "name" | "company" | "country" | "phone" | "email" | "team_size" | "preferred_time";

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

const DEMO_ENDPOINT = "https://jothqlhfefptrgtvjqpr.supabase.co/functions/v1/demo-lead";
const STORAGE_KEY = "tashil_demo_attribution_v1";
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;
const VALID_TEAM_SIZES = new Set(["1-15", "16-50", "51-150", "151-500", "500+"]);
const VALID_COUNTRIES = new Set(["EG", "AE"]);
const VALID_TIMES = new Set(["morning", "afternoon", "evening", "anytime"]);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const EGYPT_PHONE_RE = /^(?:\+?20|0)?1[0125]\d{8}$/;
const UAE_PHONE_RE = /^(?:\+?971|0)?5[024568]\d{7}$/;

const WA_PREFILL = encodeURIComponent("السلام عليكم، حابب أحجز ديمو لتطبيق تسهيل.");
const WA_EG_URL = `https://wa.me/201211857725?text=${WA_PREFILL}`;
const WA_AE_URL = `https://wa.me/971558715615?text=${WA_PREFILL}`;

const PANO_SLIDES = [
  {
    id: "01",
    pano: "/products/tashil-employee/pano-01.webp",
    phone: "/products/tashil-employee/play-phone-01.webp",
    title: "إدارة المناديب والفرق الميدانية",
    caption: "ملخص الحضور والغياب والطلبات في مكان واحد",
    alt: "الشاشة الرئيسية في تطبيق تسهيل للمندوبين مع ملخص الحضور والغياب وآخر نشاط",
  },
  {
    id: "02",
    pano: "/products/tashil-employee/pano-02.webp",
    phone: "/products/tashil-employee/play-phone-02.webp",
    title: "حضور بـ QR أو نطاق الفرع",
    caption: "التطبيق بيكشف الموقع المزيّف ويوقف التسجيل",
    alt: "شاشة الحضور مع زر تسجيل الحضور بمسح QR الفرع",
  },
  {
    id: "03",
    pano: "/products/tashil-employee/pano-03.webp",
    phone: "/products/tashil-employee/play-phone-03.webp",
    title: "طلبات الإجازات والأذونات",
    caption: "تقديم الطلبات من التطبيق ومتابعة حالتها",
    alt: "شاشة طلباتي لطلب الإجازات والأذونات ومتابعة حالتها",
  },
  {
    id: "04",
    pano: "/products/tashil-employee/pano-04.webp",
    phone: "/products/tashil-employee/play-phone-04.webp",
    title: "تقارير مصوّرة بدون إنترنت",
    caption: "الصور بتتحفظ بدون نت وبتترفع تلقائياً عند الاتصال",
    alt: "شاشة تصوير العروض بتقارير تحمل اسم الفرع والتاريخ والوقت",
  },
  {
    id: "05",
    pano: "/products/tashil-employee/pano-05.webp",
    phone: "/products/tashil-employee/play-phone-05.webp",
    title: "إدارة الرواتب",
    caption: "متابعة رواتب الفريق وأيام الحضور",
    alt: "شاشة مرتبي بملخص أيام الحضور والجزاءات",
  },
  {
    id: "06",
    pano: "/products/tashil-employee/pano-06.webp",
    phone: "/products/tashil-employee/play-phone-06.webp",
    title: "دخول سهل للمندوبين والموظفين",
    caption: "تسجيل دخول مخصّص للمندوب والموظف الإداري",
    alt: "شاشة تسجيل الدخول في تطبيق تسهيل للمندوبين",
  },
] as const;

const FEATURES = [
  {
    icon: QrCode,
    title: "الحضور عبر QR أو النطاق الجغرافي",
    body: "تسجيل الحضور والانصراف عبر مسح رمز QR أو من داخل النطاق الجغرافي المحدد للفرع.",
  },
  {
    icon: ShieldAlert,
    title: "كشف تزييف الموقع (Fake GPS)",
    body: "التطبيق بيكشف الموقع المزيّف ويوقف التسجيل.",
  },
  {
    icon: MapPin,
    title: "تتبع مباشر للمشرفين",
    body: "متابعة موقع الفريق الميداني بشكل مباشر للمشرفين أثناء العمل.",
  },
  {
    icon: CalendarCheck2,
    title: "الإجازات والأذونات",
    body: "تقديم طلبات الإجازات والأذونات من التطبيق ومتابعة الموافقات.",
  },
  {
    icon: Camera,
    title: "تقارير مصوّرة بدون إنترنت",
    body: "التقاط التقارير المصوّرة وحفظها على التطبيق بدون إنترنت، ثم رفعها تلقائياً فور عودة الاتصال.",
  },
  {
    icon: Wallet,
    title: "إدارة الرواتب",
    body: "إدارة ومتابعة رواتب الفريق من داخل النظام.",
  },
] as const;

const STEPS = [
  { num: "01", title: "ابعت طلبك", body: "سجّل بيانات شركتك وحجم فريقك في النموذج." },
  { num: "02", title: "هنتواصل معاك", body: "هنتواصل معاك عبر الهاتف أو واتساب لتحديد موعد مناسب للديمو." },
  { num: "03", title: "جلسة الديمو", body: "بنستعرض تطبيق تسهيل ومميزاته بما يناسب طبيعة عمل فريقك." },
] as const;

const FAQS = [
  {
    q: "إزاي بيتم الديمو؟",
    a: "بعد ما تبعت بياناتك في النموذج، هنتواصل معاك لتحديد موعد مناسب واستعراض مميزات تطبيق تسهيل حسب احتياجات فريقك.",
  },
  {
    q: "إزاي «تسهيل» بيتعامل مع الموقع المزيّف (Fake GPS)؟",
    a: "التطبيق بيكشف الموقع المزيّف قبل تسجيل الحضور ويوقف التسجيل.",
  },
  {
    q: "هل التقارير المصوّرة بتشتغل بدون إنترنت؟",
    a: "نعم، التطبيق بيحفظ الصور والتقارير المصوّرة على الموبايل عند انقطاع الإنترنت، وبيرفعها تلقائياً بمجرد عودة الاتصال.",
  },
  {
    q: "هل النظام بيدعم الفروع والمشرفين في مصر والإمارات؟",
    a: "نعم، تقدر تضيف فروعك وتتابع حضور الفريق والمشرفين في مصر والإمارات.",
  },
] as const;

function captureAttribution(): AttributionData {
  let existing: Partial<AttributionData> = {};
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (raw) existing = JSON.parse(raw) || {};
  } catch {
    existing = {};
  }

  const params = new URLSearchParams(window.location.search);
  const next: AttributionData = {
    utm_source: existing.utm_source || "",
    utm_medium: existing.utm_medium || "",
    utm_campaign: existing.utm_campaign || "",
    utm_term: existing.utm_term || "",
    utm_content: existing.utm_content || "",
    referrer: existing.referrer || (document.referrer ? document.referrer.slice(0, 500) : ""),
    landing_url: existing.landing_url || window.location.href.slice(0, 500),
  };

  for (const key of UTM_KEYS) {
    const val = params.get(key)?.trim();
    if (val) next[key] = val.slice(0, 150);
  }

  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota / privacy mode errors
  }

  return next;
}

function trackDemoEvent(eventName: string, detail?: Record<string, unknown>) {
  const payload = {
    event: eventName,
    product: "tashil",
    page: "/demo/",
    ...detail,
  };
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(payload);
  try {
    window.dispatchEvent(new CustomEvent("tashil:demo_event", { detail: payload }));
  } catch {
    // Ignore unsupported environments
  }
}

function isValidPhoneForCountry(phone: string, country: string): boolean {
  const compact = phone.replace(/[\s\-()]/g, "");
  if (country === "EG") return EGYPT_PHONE_RE.test(compact);
  if (country === "AE") return UAE_PHONE_RE.test(compact);
  return EGYPT_PHONE_RE.test(compact) || UAE_PHONE_RE.test(compact);
}

const INITIAL_FORM: FormState = {
  name: "",
  company: "",
  country: "",
  phone: "",
  email: "",
  team_size: "",
  preferred_time: "anytime",
  website: "",
};

export function TashilDemoSection({ onOpenLegal }: Readonly<TashilDemoSectionProps>) {
  const [attribution, setAttribution] = useState<AttributionData>({
    utm_source: "",
    utm_medium: "",
    utm_campaign: "",
    utm_term: "",
    utm_content: "",
    referrer: "",
    landing_url: "",
  });
  const [activeSlide, setActiveSlide] = useState(0);
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [errorBanner, setErrorBanner] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const fieldRefs = useRef<Partial<Record<FieldKey, HTMLInputElement | HTMLSelectElement | null>>>({});

  useEffect(() => {
    setAttribution(captureAttribution());
  }, []);

  const validateSingle = (key: FieldKey, state: FormState): string => {
    const val = state[key].trim();
    switch (key) {
      case "name":
        if (!val) return "يرجى إدخال الاسم الكامل.";
        if (val.length < 2) return "يجب أن يحتوي الاسم على حرفين على الأقل.";
        if (val.length > 120) return "الاسم طويل جداً (الحد الأقصى 120 حرفاً).";
        return "";
      case "company":
        if (!val) return "يرجى إدخال اسم الشركة.";
        if (val.length < 2) return "يجب أن يحتوي اسم الشركة على حرفين على الأقل.";
        if (val.length > 120) return "اسم الشركة طويل جداً (الحد الأقصى 120 حرفاً).";
        return "";
      case "country":
        if (!VALID_COUNTRIES.has(val)) return "يرجى اختيار الدولة (مصر أو الإمارات).";
        return "";
      case "phone":
        if (!val) return "يرجى إدخال رقم الهاتف أو واتساب.";
        if (val.length > 30 || !isValidPhoneForCountry(val, state.country)) {
          if (state.country === "EG") {
            return "يرجى إدخال رقم موبايل مصري صحيح (مثال: \u206601000000000\u2069 أو \u2066+201000000000\u2069).";
          }
          if (state.country === "AE") {
            return "يرجى إدخال رقم موبايل إماراتي صحيح (مثال: \u20660500000000\u2069 أو \u2066+971500000000\u2069).";
          }
          return "يرجى إدخال رقم هاتف مصري أو إماراتي صحيح.";
        }
        return "";
      case "email":
        if (!val) return "يرجى إدخال البريد الإلكتروني للعمل.";
        if (val.length > 254 || !EMAIL_RE.test(val)) return "يرجى إدخال بريد إلكتروني صحيح.";
        return "";
      case "team_size":
        if (!VALID_TEAM_SIZES.has(val)) return "يرجى اختيار حجم الفريق.";
        return "";
      case "preferred_time":
        if (val && !VALID_TIMES.has(val)) return "يرجى اختيار وقت تواصل صحيح.";
        return "";
      default: {
        const _exhaustive: never = key;
        return _exhaustive;
      }
    }
  };

  const updateField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    const next = { ...form, [key]: value };
    setForm(next);
    if (key !== "website") {
      const fieldKey = key as FieldKey;
      if (fieldErrors[fieldKey]) {
        setFieldErrors((prev) => ({ ...prev, [fieldKey]: validateSingle(fieldKey, next) }));
      }
    }
    if (key === "country" && fieldErrors.phone) {
      setFieldErrors((prev) => ({ ...prev, phone: validateSingle("phone", next) }));
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorBanner("");

    const order: FieldKey[] = ["name", "company", "country", "phone", "email", "team_size", "preferred_time"];
    const nextErrors: Partial<Record<FieldKey, string>> = {};
    let firstInvalidKey: FieldKey | null = null;

    for (const key of order) {
      const msg = validateSingle(key, form);
      if (msg) {
        nextErrors[key] = msg;
        if (!firstInvalidKey) firstInvalidKey = key;
      }
    }

    setFieldErrors(nextErrors);

    if (firstInvalidKey) {
      setErrorBanner("يرجى مراجعة الحقول المطلوبة وتصحيح البيانات قبل الإرسال.");
      fieldRefs.current[firstInvalidKey]?.focus();
      trackDemoEvent("demo_form_validation_error");
      return;
    }

    const payload = {
      name: form.name.trim(),
      company: form.company.trim(),
      country: form.country,
      phone: form.phone.trim(),
      email: form.email.trim().toLowerCase(),
      team_size: form.team_size,
      preferred_time: form.preferred_time || "anytime",
      website: form.website,
      utm_source: attribution.utm_source,
      utm_medium: attribution.utm_medium,
      utm_campaign: attribution.utm_campaign,
      utm_term: attribution.utm_term,
      utm_content: attribution.utm_content,
      referrer: attribution.referrer,
      landing_url: attribution.landing_url || window.location.href.slice(0, 500),
    };

    trackDemoEvent("demo_form_submit_attempt", {
      country: payload.country,
      team_size: payload.team_size,
    });

    setLoading(true);
    try {
      const res = await fetch(DEMO_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (res.status === 429) {
          setErrorBanner(
            (typeof data?.error === "string" && data.error) ||
              "تم استلام عدة طلبات مؤخراً. يرجى المحاولة لاحقاً أو التواصل معنا عبر واتساب.",
          );
        } else if (data?.fields && typeof data.fields === "object") {
          const srvErrors: Partial<Record<FieldKey, string>> = {};
          let firstSrvKey: FieldKey | null = null;
          for (const key of order) {
            if (typeof data.fields[key] === "string") {
              srvErrors[key] = data.fields[key];
              if (!firstSrvKey) firstSrvKey = key;
            }
          }
          setFieldErrors(srvErrors);
          setErrorBanner(
            (typeof data?.error === "string" && data.error) ||
              "يرجى مراجعة البيانات المدخلة والمحاولة مرة أخرى.",
          );
          if (firstSrvKey) fieldRefs.current[firstSrvKey]?.focus();
        } else {
          setErrorBanner(
            (typeof data?.error === "string" && data.error) ||
              "تعذّر إرسال الطلب حالياً. يرجى المحاولة مرة أخرى أو التواصل معنا عبر واتساب.",
          );
        }
        trackDemoEvent("demo_form_submit_error", { status: res.status });
        return;
      }

      setSubmitted(true);
      trackDemoEvent("generate_lead", {
        country: payload.country,
        team_size: payload.team_size,
      });
    } catch {
      setErrorBanner(
        "حدث خطأ في الاتصال بالشبكة. يرجى التحقق من اتصالك بالإنترنت والمحاولة مرة أخرى، أو التواصل معنا عبر واتساب.",
      );
      trackDemoEvent("demo_form_submit_error", { status: 0 });
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setFieldErrors({});
    setErrorBanner("");
    setSubmitted(false);
    setTimeout(() => fieldRefs.current.name?.focus(), 50);
  };

  const phonePlaceholder = form.country === "AE" ? "0500000000" : "01000000000";

  const fieldInputClass = (hasErr: boolean) =>
    `w-full min-h-[48px] px-3.5 py-2.5 rounded-[12px] border text-[15px] transition-colors outline-none focus:ring-2 ${
      hasErr
        ? "border-error bg-error-container/20 text-on-surface focus:ring-error/30"
        : "border-outline bg-surface text-on-surface hover:border-on-surface focus:border-[#6750A4] focus:ring-[#6750A4]/25"
    }`;

  return (
    <div
      dir="rtl"
      lang="ar"
      className="pt-16"
      style={{
        fontFamily: '"Cairo", var(--md-ref-typeface-plain)',
        letterSpacing: 0,
      }}
    >
      {/* ── HERO SECTION ── */}
      <section
        id="demo-hero"
        className="relative overflow-hidden py-12 md:py-20"
        style={{
          background:
            "linear-gradient(135deg, #21005D 0%, #4F378B 48%, #6750A4 100%)",
          color: "#FFFFFF",
        }}
      >
        {/* Decorative subtle purple radial glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 82% 20%, rgba(234,221,255,0.22), transparent 45%), radial-gradient(circle at 18% 85%, rgba(101,85,143,0.35), transparent 50%)",
          }}
        />

        <div className="md-container relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Hero Copy */}
            <div className="lg:col-span-6 flex flex-col gap-5 min-w-0">
              <div className="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full text-[13px] font-bold"
                style={{ background: "#EADDFF", color: "#21005D" }}>
                <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>تسهيل من سويتش بوينت · مصر والإمارات</span>
              </div>

              <h1 className="text-[28px] sm:text-[36px] lg:text-[42px] leading-[1.3] font-extrabold text-white m-0">
                <span className="block">تابع مناديبك في الميدان من تطبيق واحد</span>
                <span
                  className="block mt-2 text-[20px] sm:text-[24px] lg:text-[26px] font-bold leading-[1.45]"
                  style={{ color: "#EADDFF" }}
                >
                  حضور بالـ QR أو نطاق الفرع — والـ Fake GPS بيوقف التسجيل
                </span>
              </h1>

              <p className="text-[16px] sm:text-[17px] leading-[1.75] m-0 max-w-xl" style={{ color: "rgba(255,255,255,0.9)" }}>
                تطبيق تسهيل لإدارة حضور وانصراف الفرق الميدانية، التتبع المباشر للمشرفين،
                التقارير المصوّرة بدون إنترنت، الإجازات والأذونات، وإدارة الرواتب.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <a
                  href="#demo-form"
                  className="md-btn w-full sm:w-auto min-h-[50px] px-7 text-[16px] font-bold rounded-full"
                  style={{ background: "#EADDFF", color: "#21005D" }}
                >
                  احجز ديمو
                  <ArrowLeft className="w-5 h-5" aria-hidden="true" />
                </a>
                <a
                  href="#demo-features"
                  className="md-btn w-full sm:w-auto min-h-[50px] px-7 text-[16px] font-bold rounded-full border"
                  style={{
                    background: "rgba(255,255,255,0.08)",
                    color: "#FFFFFF",
                    borderColor: "rgba(234,221,255,0.45)",
                  }}
                >
                  استكشف المميزات
                </a>
              </div>
            </div>

            {/* Hero Visual: Connected 3-Phone Panoramic Preview (New App Store Visuals) */}
            <div className="lg:col-span-6 min-w-0">
              <div
                className="rounded-[28px] p-3 sm:p-4 border overflow-hidden"
                style={{
                  background: "rgba(33, 0, 93, 0.36)",
                  borderColor: "rgba(234, 221, 255, 0.25)",
                  boxShadow: "var(--md-elevation-4)",
                }}
              >
                <div className="grid grid-cols-3 gap-2 sm:gap-3 items-end">
                  {[PANO_SLIDES[0], PANO_SLIDES[1], PANO_SLIDES[3]].map((slide, idx) => (
                    <figure
                      key={slide.id}
                      className={`m-0 rounded-[18px] overflow-hidden border transition-transform duration-300 ${
                        idx === 1 ? "scale-[1.03] z-10" : "opacity-95"
                      }`}
                      style={{
                        borderColor: "rgba(234, 221, 255, 0.28)",
                        background: "#21005D",
                      }}
                    >
                      <img
                        src={slide.pano}
                        alt={slide.alt}
                        width={360}
                        height={780}
                        loading="eager"
                        decoding="async"
                        className="w-full h-auto block"
                      />
                    </figure>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── PANORAMIC APP SHOWCASE + CONFIRMED FEATURES ── */}
      <section id="demo-features" className="md-section bg-surface scroll-mt-20">
        <div className="md-container">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span
              className="inline-block px-3.5 py-1 rounded-full text-[13px] font-bold mb-3"
              style={{ background: "#EADDFF", color: "#21005D" }}
            >
              جولة داخل التطبيق
            </span>
            <h2 className="text-[26px] sm:text-[34px] font-extrabold text-on-surface leading-[1.35] m-0">
              شاشات تطبيق تسهيل للمندوبين والمشرفين
            </h2>
            <p className="mt-3 text-[16px] text-on-surface-variant m-0">
              استعرض الشاشات الفعلية للتطبيق — من تسجيل الحضور والانصراف حتى التقارير المصوّرة والرواتب.
            </p>
          </div>

          {/* Connected Panoramic Strip (App Store style on MD3 purple gradient container) */}
          <div
            className="rounded-[28px] p-4 sm:p-6 mb-10 overflow-hidden"
            style={{
              background: "linear-gradient(135deg, #21005D 0%, #523A8E 55%, #6750A4 100%)",
              boxShadow: "var(--md-elevation-2)",
            }}
          >
            {/* Interactive Slide Selector Chips */}
            <div className="flex flex-wrap gap-2 justify-center mb-5" role="tablist" aria-label="شاشات تطبيق تسهيل">
              {PANO_SLIDES.map((slide, idx) => {
                const isSelected = activeSlide === idx;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveSlide(idx)}
                    className="px-3.5 py-2 rounded-full text-[13px] font-bold transition-colors cursor-pointer border"
                    style={
                      isSelected
                        ? { background: "#EADDFF", color: "#21005D", borderColor: "#EADDFF" }
                        : {
                            background: "rgba(255,255,255,0.1)",
                            color: "#FFFFFF",
                            borderColor: "rgba(234,221,255,0.28)",
                          }
                    }
                  >
                    {slide.title}
                  </button>
                );
              })}
            </div>

            {/* Panoramic Horizontal Strip (snap-scrollable on compact, 6-up connected feel on desktop) */}
            <div className="flex lg:grid lg:grid-cols-6 gap-2.5 overflow-x-auto pb-2 snap-x snap-mandatory">
              {PANO_SLIDES.map((slide, idx) => {
                const isSelected = activeSlide === idx;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setActiveSlide(idx)}
                    aria-label={slide.title}
                    className={`snap-center shrink-0 w-[68%] sm:w-[38%] lg:w-auto rounded-[18px] overflow-hidden border-2 text-right transition-all cursor-pointer p-0 bg-transparent ${
                      isSelected ? "scale-[1.02]" : "opacity-85 hover:opacity-100"
                    }`}
                    style={{
                      borderColor: isSelected ? "#EADDFF" : "rgba(234,221,255,0.2)",
                    }}
                  >
                    <img
                      src={slide.pano}
                      alt={slide.alt}
                      width={360}
                      height={780}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-auto block"
                    />
                  </button>
                );
              })}
            </div>

            {/* Active Slide Play-Phone Detail Bar */}
            <div
              className="mt-5 rounded-[20px] p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-5 border"
              style={{
                background: "rgba(255,255,255,0.1)",
                borderColor: "rgba(234,221,255,0.25)",
                color: "#FFFFFF",
              }}
            >
              <img
                src={PANO_SLIDES[activeSlide].phone}
                alt={PANO_SLIDES[activeSlide].alt}
                width={180}
                height={360}
                loading="lazy"
                decoding="async"
                className="w-28 sm:w-32 h-auto rounded-[16px] shrink-0 shadow-lg"
              />
              <div className="text-center sm:text-right">
                <span
                  className="inline-block px-3 py-0.5 rounded-full text-[12px] font-bold mb-2"
                  style={{ background: "#EADDFF", color: "#21005D" }}
                >
                  شاشة {PANO_SLIDES[activeSlide].id} من 06
                </span>
                <h3 className="text-[20px] font-extrabold text-white m-0">
                  {PANO_SLIDES[activeSlide].title}
                </h3>
                <p className="mt-1.5 text-[15px] m-0" style={{ color: "rgba(255,255,255,0.9)" }}>
                  {PANO_SLIDES[activeSlide].caption}
                </p>
                <p className="mt-2 text-[13px] m-0" style={{ color: "#EADDFF" }}>
                  {PANO_SLIDES[activeSlide].alt}
                </p>
              </div>
            </div>
          </div>

          {/* 6 Confirmed Feature Cards (MD3 Surfaces, Light/Dark aware) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <article
                  key={f.title}
                  className="md-card md-card-elevated p-6 rounded-[20px] flex flex-col gap-3 border border-outline-variant/60"
                >
                  <span
                    className="w-12 h-12 rounded-[14px] grid place-items-center shrink-0"
                    style={{ background: "#EADDFF", color: "#21005D" }}
                    aria-hidden="true"
                  >
                    <Icon className="w-6 h-6" />
                  </span>
                  <h3 className="text-[18px] font-extrabold text-on-surface m-0">
                    {f.title}
                  </h3>
                  <p className="text-[15px] leading-[1.7] text-on-surface-variant m-0">
                    {f.body}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── HOW THE DEMO WORKS (3 STEPS) ── */}
      <section id="demo-steps" className="md-section bg-surface-container-low scroll-mt-20">
        <div className="md-container">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span
              className="inline-block px-3.5 py-1 rounded-full text-[13px] font-bold mb-3"
              style={{ background: "#EADDFF", color: "#21005D" }}
            >
              خطوات الديمو
            </span>
            <h2 className="text-[26px] sm:text-[34px] font-extrabold text-on-surface leading-[1.35] m-0">
              كيف يتم الديمو؟
            </h2>
            <p className="mt-3 text-[16px] text-on-surface-variant m-0">
              ثلاث خطوات بسيطة لحجز ديمو لتطبيق تسهيل حسب احتياجات فريقك.
            </p>
          </div>

          <ol className="grid grid-cols-1 md:grid-cols-3 gap-5 list-none p-0 m-0">
            {STEPS.map((s) => (
              <li
                key={s.num}
                className="md-card md-card-outlined p-6 rounded-[20px] flex flex-col gap-3"
              >
                <span
                  className="w-10 h-10 rounded-[12px] grid place-items-center text-[15px] font-extrabold"
                  style={{ background: "#6750A4", color: "#FFFFFF" }}
                  aria-hidden="true"
                >
                  {s.num}
                </span>
                <h3 className="text-[18px] font-extrabold text-on-surface m-0">{s.title}</h3>
                <p className="text-[15px] leading-[1.7] text-on-surface-variant m-0">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── FAQ SECTION ── */}
      <section id="demo-faq" className="md-section bg-surface scroll-mt-20">
        <div className="md-container max-w-3xl">
          <div className="text-center mb-10">
            <span
              className="inline-block px-3.5 py-1 rounded-full text-[13px] font-bold mb-3"
              style={{ background: "#EADDFF", color: "#21005D" }}
            >
              الأسئلة الشائعة
            </span>
            <h2 className="text-[26px] sm:text-[34px] font-extrabold text-on-surface leading-[1.35] m-0">
              إجابات سريعة قبل حجز الديمو
            </h2>
          </div>

          <div className="flex flex-col gap-3">
            {FAQS.map((item, idx) => (
              <details
                key={item.q}
                open={idx === 0}
                className="group md-card md-card-outlined rounded-[16px] px-5 py-4"
              >
                <summary className="flex items-center justify-between gap-3 cursor-pointer list-none font-bold text-[16px] text-on-surface">
                  <span>{item.q}</span>
                  <ChevronDown
                    className="w-5 h-5 shrink-0 text-on-surface-variant transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-3 mb-0 text-[15px] leading-[1.75] text-on-surface-variant">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── FORM & DIRECT CONTACTS SECTION ── */}
      <section id="demo-form" className="md-section bg-surface-container-low scroll-mt-20">
        <div className="md-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Direct Contacts Column */}
            <div className="lg:col-span-5 flex flex-col gap-5 min-w-0">
              <div>
                <span
                  className="inline-block px-3.5 py-1 rounded-full text-[13px] font-bold mb-3"
                  style={{ background: "#EADDFF", color: "#21005D" }}
                >
                  ابدأ الآن
                </span>
                <h2 className="text-[26px] sm:text-[32px] font-extrabold text-on-surface leading-[1.3] m-0">
                  احجز ديمو لتطبيق تسهيل
                </h2>
                <p className="mt-2.5 text-[16px] text-on-surface-variant m-0">
                  ابعت بياناتك وهنتواصل معاك لتنسيق موعد الديمو.
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <h3 className="text-[16px] font-extrabold text-on-surface m-0">
                  أو تواصل معنا مباشرة عبر الهاتف أو واتساب
                </h3>

                {/* Egypt Contact Card */}
                <div className="md-card md-card-outlined p-4 rounded-[16px] flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[12px] font-extrabold"
                      style={{ background: "#EADDFF", color: "#21005D" }}
                    >
                      مصر
                    </span>
                    <strong className="text-[16px] text-on-surface">
                      <span dir="ltr" style={{ unicodeBidi: "isolate" }}>
                        +20 121 185 7725
                      </span>
                    </strong>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={WA_EG_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        trackDemoEvent("whatsapp_click", { country: "EG", link_url: WA_EG_URL })
                      }
                      className="md-btn min-h-[40px] px-4 rounded-full text-[14px] font-bold"
                      style={{ background: "#EADDFF", color: "#21005D" }}
                    >
                      <MessageCircle className="w-4 h-4" aria-hidden="true" />
                      واتساب مصر
                    </a>
                    <a
                      href="tel:+201211857725"
                      aria-label="اتصال +20 121 185 7725"
                      onClick={() =>
                        trackDemoEvent("call_click", {
                          country: "EG",
                          link_url: "tel:+201211857725",
                        })
                      }
                      className="md-btn md-btn-outlined min-h-[40px] px-4 rounded-full text-[14px] font-bold"
                    >
                      <Phone className="w-4 h-4" aria-hidden="true" />
                      اتصال
                    </a>
                  </div>
                </div>

                {/* UAE Contact Card */}
                <div className="md-card md-card-outlined p-4 rounded-[16px] flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[12px] font-extrabold"
                      style={{ background: "#EADDFF", color: "#21005D" }}
                    >
                      الإمارات
                    </span>
                    <strong className="text-[16px] text-on-surface">
                      <span dir="ltr" style={{ unicodeBidi: "isolate" }}>
                        +971 55 871 5615
                      </span>
                    </strong>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={WA_AE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        trackDemoEvent("whatsapp_click", { country: "AE", link_url: WA_AE_URL })
                      }
                      className="md-btn min-h-[40px] px-4 rounded-full text-[14px] font-bold"
                      style={{ background: "#EADDFF", color: "#21005D" }}
                    >
                      <MessageCircle className="w-4 h-4" aria-hidden="true" />
                      واتساب الإمارات
                    </a>
                    <a
                      href="tel:+971558715615"
                      aria-label="اتصال +971 55 871 5615"
                      onClick={() =>
                        trackDemoEvent("call_click", {
                          country: "AE",
                          link_url: "tel:+971558715615",
                        })
                      }
                      className="md-btn md-btn-outlined min-h-[40px] px-4 rounded-full text-[14px] font-bold"
                    >
                      <Phone className="w-4 h-4" aria-hidden="true" />
                      اتصال
                    </a>
                  </div>
                </div>

                {/* Working Hours & Non-wrapping Support Email */}
                <div className="flex flex-col gap-1.5 pt-1 text-[14px] text-on-surface-variant">
                  <p className="m-0 flex items-center gap-2">
                    <Clock className="w-4 h-4 shrink-0 text-on-surface-variant" aria-hidden="true" />
                    <span>الأحد – الخميس: 9 ص – 6 م (GMT+2 / GMT+4)</span>
                  </p>
                  <p className="m-0 flex items-center gap-2">
                    <Mail className="w-4 h-4 shrink-0 text-on-surface-variant" aria-hidden="true" />
                    <a
                      href="mailto:support@sw-point.com"
                      dir="ltr"
                      className="inline-block whitespace-nowrap font-bold underline-offset-4 hover:underline text-primary"
                    >
                      support@sw-point.com
                    </a>
                  </p>
                </div>
              </div>
            </div>

            {/* Form Card Column */}
            <div className="lg:col-span-7 min-w-0">
              <div className="md-card md-card-elevated p-6 sm:p-8 rounded-[28px] border border-outline-variant/60">
                {submitted ? (
                  <div
                    id="demo-form-success"
                    role="status"
                    aria-live="polite"
                    className="flex flex-col items-center text-center gap-4 py-8"
                  >
                    <span
                      className="w-14 h-14 rounded-full grid place-items-center"
                      style={{ background: "#EADDFF", color: "#21005D" }}
                    >
                      <CheckCircle2 className="w-8 h-8" />
                    </span>
                    <h3 className="text-[22px] font-extrabold text-on-surface m-0">
                      تم استلام طلبك بنجاح!
                    </h3>
                    <p className="text-[16px] text-on-surface-variant max-w-md m-0">
                      شكراً لتواصلك مع فريق «تسهيل». هنتواصل معاك لتحديد موعد الديمو.
                    </p>
                    <div className="flex flex-wrap justify-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={resetForm}
                        className="md-btn md-btn-outlined px-5 rounded-full font-bold"
                      >
                        إرسال طلب آخر
                      </button>
                      <a
                        href={WA_EG_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          trackDemoEvent("whatsapp_click", { country: "EG", link_url: WA_EG_URL })
                        }
                        className="md-btn px-5 rounded-full font-bold"
                        style={{ background: "#EADDFF", color: "#21005D" }}
                      >
                        تواصل عبر واتساب
                      </a>
                    </div>
                  </div>
                ) : (
                  <form id="tashil-demo-form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
                    {errorBanner && (
                      <div
                        role="alert"
                        aria-live="assertive"
                        className="flex items-start gap-2.5 rounded-[14px] p-3.5 bg-error-container text-on-error-container text-[14px] font-semibold"
                      >
                        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{errorBanner}</span>
                      </div>
                    )}

                    {/* Honeypot field */}
                    <div
                      aria-hidden="true"
                      style={{
                        position: "absolute",
                        insetInlineStart: "-9999px",
                        width: 1,
                        height: 1,
                        overflow: "hidden",
                        opacity: 0,
                        pointerEvents: "none",
                      }}
                    >
                      <label htmlFor="demo-website">Website</label>
                      <input
                        id="demo-website"
                        name="website"
                        type="text"
                        tabIndex={-1}
                        autoComplete="off"
                        value={form.website}
                        onChange={(e) => updateField("website", e.target.value)}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Full Name */}
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="demo-name" className="text-[14px] font-bold text-on-surface">
                          الاسم الكامل <span className="text-error" aria-hidden="true">*</span>
                        </label>
                        <input
                          ref={(el) => {
                            fieldRefs.current.name = el;
                          }}
                          id="demo-name"
                          name="name"
                          type="text"
                          required
                          minLength={2}
                          maxLength={120}
                          autoComplete="name"
                          placeholder="مثال: أحمد محمود"
                          value={form.name}
                          onChange={(e) => updateField("name", e.target.value)}
                          aria-invalid={Boolean(fieldErrors.name) || undefined}
                          aria-describedby="demo-err-name"
                          className={fieldInputClass(Boolean(fieldErrors.name))}
                        />
                        <span id="demo-err-name" role="alert" className="min-h-[18px] text-[13px] font-semibold text-error">
                          {fieldErrors.name || ""}
                        </span>
                      </div>

                      {/* Company */}
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="demo-company" className="text-[14px] font-bold text-on-surface">
                          اسم الشركة <span className="text-error" aria-hidden="true">*</span>
                        </label>
                        <input
                          ref={(el) => {
                            fieldRefs.current.company = el;
                          }}
                          id="demo-company"
                          name="company"
                          type="text"
                          required
                          minLength={2}
                          maxLength={120}
                          autoComplete="organization"
                          placeholder="مثال: شركة النور للتوزيع"
                          value={form.company}
                          onChange={(e) => updateField("company", e.target.value)}
                          aria-invalid={Boolean(fieldErrors.company) || undefined}
                          aria-describedby="demo-err-company"
                          className={fieldInputClass(Boolean(fieldErrors.company))}
                        />
                        <span id="demo-err-company" role="alert" className="min-h-[18px] text-[13px] font-semibold text-error">
                          {fieldErrors.company || ""}
                        </span>
                      </div>

                      {/* Country */}
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="demo-country" className="text-[14px] font-bold text-on-surface">
                          الدولة <span className="text-error" aria-hidden="true">*</span>
                        </label>
                        <select
                          ref={(el) => {
                            fieldRefs.current.country = el;
                          }}
                          id="demo-country"
                          name="country"
                          required
                          value={form.country}
                          onChange={(e) => updateField("country", e.target.value as FormState["country"])}
                          aria-invalid={Boolean(fieldErrors.country) || undefined}
                          aria-describedby="demo-err-country"
                          className={fieldInputClass(Boolean(fieldErrors.country))}
                        >
                          <option value="">اختر الدولة</option>
                          <option value="EG">مصر</option>
                          <option value="AE">الإمارات العربية المتحدة</option>
                        </select>
                        <span id="demo-err-country" role="alert" className="min-h-[18px] text-[13px] font-semibold text-error">
                          {fieldErrors.country || ""}
                        </span>
                      </div>

                      {/* Phone */}
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="demo-phone" className="text-[14px] font-bold text-on-surface">
                          رقم الهاتف / واتساب <span className="text-error" aria-hidden="true">*</span>
                        </label>
                        <input
                          ref={(el) => {
                            fieldRefs.current.phone = el;
                          }}
                          id="demo-phone"
                          name="phone"
                          type="tel"
                          required
                          maxLength={30}
                          dir="ltr"
                          inputMode="tel"
                          autoComplete="tel"
                          placeholder={phonePlaceholder}
                          value={form.phone}
                          onChange={(e) => updateField("phone", e.target.value)}
                          aria-invalid={Boolean(fieldErrors.phone) || undefined}
                          aria-describedby="demo-err-phone"
                          className={fieldInputClass(Boolean(fieldErrors.phone))}
                        />
                        <span id="demo-err-phone" role="alert" className="min-h-[18px] text-[13px] font-semibold text-error">
                          {fieldErrors.phone || ""}
                        </span>
                      </div>

                      {/* Work Email */}
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="demo-email" className="text-[14px] font-bold text-on-surface">
                          البريد الإلكتروني للعمل <span className="text-error" aria-hidden="true">*</span>
                        </label>
                        <input
                          ref={(el) => {
                            fieldRefs.current.email = el;
                          }}
                          id="demo-email"
                          name="email"
                          type="email"
                          required
                          maxLength={254}
                          dir="ltr"
                          autoComplete="email"
                          placeholder="name@company.com"
                          value={form.email}
                          onChange={(e) => updateField("email", e.target.value)}
                          aria-invalid={Boolean(fieldErrors.email) || undefined}
                          aria-describedby="demo-err-email"
                          className={fieldInputClass(Boolean(fieldErrors.email))}
                        />
                        <span id="demo-err-email" role="alert" className="min-h-[18px] text-[13px] font-semibold text-error">
                          {fieldErrors.email || ""}
                        </span>
                      </div>

                      {/* Team Size */}
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="demo-team-size" className="text-[14px] font-bold text-on-surface">
                          حجم الفريق <span className="text-error" aria-hidden="true">*</span>
                        </label>
                        <select
                          ref={(el) => {
                            fieldRefs.current.team_size = el;
                          }}
                          id="demo-team-size"
                          name="team_size"
                          required
                          value={form.team_size}
                          onChange={(e) => updateField("team_size", e.target.value)}
                          aria-invalid={Boolean(fieldErrors.team_size) || undefined}
                          aria-describedby="demo-err-team_size"
                          className={fieldInputClass(Boolean(fieldErrors.team_size))}
                        >
                          <option value="">اختر حجم الفريق</option>
                          <option value="1-15">1 – 15 موظفاً</option>
                          <option value="16-50">16 – 50 موظفاً</option>
                          <option value="51-150">51 – 150 موظفاً</option>
                          <option value="151-500">151 – 500 موظف</option>
                          <option value="500+">أكثر من 500 موظف</option>
                        </select>
                        <span id="demo-err-team_size" role="alert" className="min-h-[18px] text-[13px] font-semibold text-error">
                          {fieldErrors.team_size || ""}
                        </span>
                      </div>

                      {/* Preferred Time (Optional, defaults to anytime) */}
                      <div className="flex flex-col gap-1.5 sm:col-span-2">
                        <label htmlFor="demo-preferred-time" className="text-[14px] font-bold text-on-surface">
                          الوقت المفضل للتواصل (اختياري)
                        </label>
                        <select
                          ref={(el) => {
                            fieldRefs.current.preferred_time = el;
                          }}
                          id="demo-preferred-time"
                          name="preferred_time"
                          value={form.preferred_time}
                          onChange={(e) => updateField("preferred_time", e.target.value)}
                          aria-invalid={Boolean(fieldErrors.preferred_time) || undefined}
                          aria-describedby="demo-err-preferred_time"
                          className={fieldInputClass(Boolean(fieldErrors.preferred_time))}
                        >
                          <option value="anytime">أي وقت</option>
                          <option value="morning">صباحاً (9:00 ص – 12:00 ظ)</option>
                          <option value="afternoon">ظهراً (12:00 ظ – 3:00 ع)</option>
                          <option value="evening">مساءً (3:00 ع – 6:00 م)</option>
                        </select>
                        <span id="demo-err-preferred_time" role="alert" className="min-h-[18px] text-[13px] font-semibold text-error">
                          {fieldErrors.preferred_time || ""}
                        </span>
                      </div>
                    </div>

                    <button
                      type="submit"
                      id="demo-submit-btn"
                      disabled={loading}
                      className="md-btn w-full min-h-[50px] rounded-full text-[16px] font-bold"
                      style={{ background: "#6750A4", color: "#FFFFFF" }}
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                          جارٍ إرسال طلبك...
                        </>
                      ) : (
                        "احجز ديمو"
                      )}
                    </button>

                    <p className="text-[13px] text-on-surface-variant text-center m-0">
                      بنستخدم بياناتك للتواصل بخصوص طلب الديمو بس —{" "}
                      {onOpenLegal ? (
                        <button
                          type="button"
                          onClick={() => onOpenLegal("privacy")}
                          className="font-bold underline underline-offset-4 text-primary bg-transparent border-0 p-0 cursor-pointer"
                        >
                          سياسة الخصوصية
                        </button>
                      ) : (
                        <a
                          href="/#privacy-policy"
                          className="font-bold underline underline-offset-4 text-primary"
                        >
                          سياسة الخصوصية
                        </a>
                      )}
                      .
                    </p>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
