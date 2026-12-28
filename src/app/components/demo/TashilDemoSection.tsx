import { useState, useEffect, useRef } from "react";
import { Link } from "react-router";
import { DEMO_LEAD_URL } from "../../services/demoEndpoint";
import { trackLead } from "../../analytics/tracking";
import {
  QrCode,
  ShieldAlert,
  MapPin,
  CalendarCheck2,
  Camera,
  Wallet,
  ArrowRight,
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

const STORAGE_KEY = "tashil_demo_attribution_v1";
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;
const VALID_TEAM_SIZES = new Set(["1-15", "16-50", "51-150", "151-500", "500+"]);
const VALID_COUNTRIES = new Set(["EG", "AE"]);
const VALID_TIMES = new Set(["morning", "afternoon", "evening", "anytime"]);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const EGYPT_PHONE_RE = /^(?:\+?20|0)?1[0125]\d{8}$/;
const UAE_PHONE_RE = /^(?:\+?971|0)?5[024568]\d{7}$/;
const ARABIC_RE = /[\u0600-\u06FF]/;

const WA_PREFILL = encodeURIComponent("Hello, I would like to book a demo for Tashil.");
const WA_EG_URL = `https://wa.me/201211857725?text=${WA_PREFILL}`;
const WA_AE_URL = `https://wa.me/971558715615?text=${WA_PREFILL}`;

const SERVER_ERROR_MAP: Record<string, string> = {
  "حجم الطلب أكبر من المسموح.": "Request payload is too large.",
  "بيانات الطلب غير صالحة.": "Invalid request data. Please check your entries and try again.",
  "تعذّر إرسال الطلب.": "Could not submit your request. Please try again.",
  "يرجى إتمام التحقق الأمني قبل الإرسال.": "Please complete the security check before submitting.",
  "فشل التحقق الأمني. يرجى المحاولة مرة أخرى.": "Security verification failed. Please try again.",
  "يرجى مراجعة الحقول المطلوبة وتصحيح البيانات.": "Please review the required fields and fix the highlighted errors.",
  "الخدمة غير متاحة مؤقتاً. يرجى المحاولة لاحقاً.": "Service is temporarily unavailable. Please try again later.",
  "تعذّر حفظ الطلب حالياً. يرجى المحاولة مرة أخرى.": "Could not save your request right now. Please try again or contact us on WhatsApp.",
  "تم استلام عدد كبير من الطلبات حالياً. يرجى المحاولة لاحقاً أو التواصل معنا عبر واتساب.":
    "We are receiving a high volume of requests right now. Please try again later or reach out on WhatsApp.",
  "تم استلام عدة طلبات مؤخراً من هذا الاتصال أو البريد الإلكتروني. يرجى المحاولة لاحقاً أو التواصل عبر واتساب.":
    "Multiple requests were received recently from this connection or email. Please try again later or contact us on WhatsApp.",
};

const SERVER_FIELD_FALLBACK: Record<FieldKey, string> = {
  name: "Please enter your full name (2 to 120 characters).",
  company: "Please enter your company name (2 to 120 characters).",
  country: "Please select a country (Egypt or UAE).",
  phone: "Please enter a valid Egypt or UAE phone number.",
  email: "Please enter a valid work email address.",
  team_size: "Please select your team size.",
  preferred_time: "Please select a valid preferred time.",
};

function mapServerError(raw: unknown, fallback: string): string {
  if (typeof raw !== "string" || !raw.trim()) return fallback;
  const trimmed = raw.trim();
  if (SERVER_ERROR_MAP[trimmed]) return SERVER_ERROR_MAP[trimmed];
  if (ARABIC_RE.test(trimmed)) return fallback;
  return trimmed;
}

function mapServerFieldError(key: FieldKey, raw: unknown, country: FormState["country"]): string {
  if (typeof raw !== "string" || !raw.trim()) return SERVER_FIELD_FALLBACK[key];
  const trimmed = raw.trim();
  if (!ARABIC_RE.test(trimmed)) return trimmed;
  if (key === "phone") {
    if (country === "EG") {
      return "Please enter a valid Egyptian mobile number (e.g., 01000000000 or +201000000000).";
    }
    if (country === "AE") {
      return "Please enter a valid UAE mobile number (e.g., 0500000000 or +971500000000).";
    }
  }
  return SERVER_FIELD_FALLBACK[key];
}

const PANO_SLIDES = [
  {
    id: "01",
    pano: "/products/tashil-employee/pano-01.webp",
    phone: "/products/tashil-employee/play-phone-01.webp",
    title: "Field team management",
    caption: "Attendance, absences, and requests summarized in one place",
    alt: "Tashil employee home screen showing attendance summary, absences, and recent activity (Arabic UI)",
  },
  {
    id: "02",
    pano: "/products/tashil-employee/pano-02.webp",
    phone: "/products/tashil-employee/play-phone-02.webp",
    title: "QR or branch-radius check-in",
    caption: "Detects spoofed locations and blocks check-in",
    alt: "Tashil attendance screen with QR code scan check-in button (Arabic UI)",
  },
  {
    id: "03",
    pano: "/products/tashil-employee/pano-03.webp",
    phone: "/products/tashil-employee/play-phone-03.webp",
    title: "Leave & permission requests",
    caption: "Submit requests from the app and track approval status",
    alt: "Tashil My Requests screen for leave and permission tracking (Arabic UI)",
  },
  {
    id: "04",
    pano: "/products/tashil-employee/pano-04.webp",
    phone: "/products/tashil-employee/play-phone-04.webp",
    title: "Offline photo reports",
    caption: "Photos save offline and upload automatically once connected",
    alt: "Tashil display photo reporting screen with branch name, date, and timestamp (Arabic UI)",
  },
  {
    id: "05",
    pano: "/products/tashil-employee/pano-05.webp",
    phone: "/products/tashil-employee/play-phone-05.webp",
    title: "Payroll management",
    caption: "Track team salaries and attendance days",
    alt: "Tashil My Salary screen showing attendance days and deductions summary (Arabic UI)",
  },
  {
    id: "06",
    pano: "/products/tashil-employee/pano-06.webp",
    phone: "/products/tashil-employee/play-phone-06.webp",
    title: "Easy sign-in for reps & staff",
    caption: "Dedicated sign-in for field reps and administrative staff",
    alt: "Tashil sign-in screen for field representatives and employees (Arabic UI)",
  },
] as const;

const FEATURES = [
  {
    icon: QrCode,
    title: "QR or geofence attendance",
    body: "Record check-ins and check-outs by scanning a branch QR code or from within the defined branch geofence.",
  },
  {
    icon: ShieldAlert,
    title: "Fake GPS detection",
    body: "The app detects spoofed locations and blocks check-in.",
  },
  {
    icon: MapPin,
    title: "Live tracking for supervisors",
    body: "Follow your field team's location live for supervisors during working hours.",
  },
  {
    icon: CalendarCheck2,
    title: "Leaves & permissions",
    body: "Submit leave and permission requests from the app and follow approvals.",
  },
  {
    icon: Camera,
    title: "Offline photo reports",
    body: "Capture and save photo reports in the app without internet, then upload automatically when back online.",
  },
  {
    icon: Wallet,
    title: "Payroll management",
    body: "Manage and track team salaries inside the system.",
  },
] as const;

const STEPS = [
  { num: "01", title: "Send your request", body: "Enter your company details and team size in the form." },
  { num: "02", title: "We reach out", body: "We contact you by phone or WhatsApp to schedule a convenient demo time." },
  { num: "03", title: "Live demo session", body: "We walk through Tashil and its features tailored to how your team operates." },
] as const;

const FAQS = [
  {
    q: "How does the demo work?",
    a: "After you submit your details in the form, we contact you to schedule a convenient time and walk through Tashil's features based on your team's needs.",
  },
  {
    q: "How does Tashil handle Fake GPS?",
    a: "The app detects spoofed locations before check-in and blocks the check-in.",
  },
  {
    q: "Do photo reports work offline?",
    a: "Yes. The app saves photos and photo reports on the device when there is no internet connection and uploads them automatically once connectivity returns.",
  },
  {
    q: "Does the system support branches and supervisors in Egypt and the UAE?",
    a: "Yes. You can add your branches and track team attendance and supervisors in both Egypt and the UAE.",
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

export function TashilDemoSection() {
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
        if (!val) return "Please enter your full name.";
        if (val.length < 2) return "Name must be at least 2 characters.";
        if (val.length > 120) return "Name is too long (maximum 120 characters).";
        return "";
      case "company":
        if (!val) return "Please enter your company name.";
        if (val.length < 2) return "Company name must be at least 2 characters.";
        if (val.length > 120) return "Company name is too long (maximum 120 characters).";
        return "";
      case "country":
        if (!VALID_COUNTRIES.has(val)) return "Please select a country (Egypt or UAE).";
        return "";
      case "phone":
        if (!val) return "Please enter your phone or WhatsApp number.";
        if (val.length > 30 || !isValidPhoneForCountry(val, state.country)) {
          if (state.country === "EG") {
            return "Please enter a valid Egyptian mobile number (e.g., 01000000000 or +201000000000).";
          }
          if (state.country === "AE") {
            return "Please enter a valid UAE mobile number (e.g., 0500000000 or +971500000000).";
          }
          return "Please enter a valid Egypt or UAE phone number.";
        }
        return "";
      case "email":
        if (!val) return "Please enter your work email.";
        if (val.length > 254 || !EMAIL_RE.test(val)) return "Please enter a valid email address.";
        return "";
      case "team_size":
        if (!VALID_TEAM_SIZES.has(val)) return "Please select your team size.";
        return "";
      case "preferred_time":
        if (val && !VALID_TIMES.has(val)) return "Please select a valid preferred time.";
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
      setErrorBanner("Please review the required fields and fix the errors before submitting.");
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
      const res = await fetch(DEMO_LEAD_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (res.status === 429) {
          setErrorBanner(
            mapServerError(
              data?.error,
              "Multiple requests were received recently. Please try again later or contact us on WhatsApp.",
            ),
          );
        } else if (data?.fields && typeof data.fields === "object") {
          const srvErrors: Partial<Record<FieldKey, string>> = {};
          let firstSrvKey: FieldKey | null = null;
          for (const key of order) {
            if (typeof data.fields[key] === "string") {
              srvErrors[key] = mapServerFieldError(key, data.fields[key], form.country);
              if (!firstSrvKey) firstSrvKey = key;
            }
          }
          setFieldErrors(srvErrors);
          setErrorBanner(
            mapServerError(data?.error, "Please review your details and try again."),
          );
          if (firstSrvKey) fieldRefs.current[firstSrvKey]?.focus();
        } else {
          setErrorBanner(
            mapServerError(
              data?.error,
              "Could not submit your request right now. Please try again or contact us on WhatsApp.",
            ),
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
      trackLead({ leadSource: "tashil_demo_form", contentName: "Tashil demo form" });
    } catch {
      setErrorBanner(
        "A network error occurred. Please check your internet connection and try again, or contact us on WhatsApp.",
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
    <div dir="ltr" lang="en" className="pt-16">
      {/* ── HERO SECTION ── */}
      <section
        id="demo-hero"
        className="relative overflow-hidden py-12 md:py-20"
        style={{
          background:
            "linear-gradient(135deg, rgb(33, 0, 93) 0%, rgb(79, 55, 139) 48%, rgb(103, 80, 164) 100%)",
          color: "rgb(255, 255, 255)",
        }}
      >
        {/* Decorative subtle purple radial glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          suppressHydrationWarning
          style={{
            background:
              "radial-gradient(circle at 82% 20%, rgba(234, 221, 255, 0.22), transparent 45%), radial-gradient(circle at 18% 85%, rgba(101, 85, 143, 0.35), transparent 50%)",
          }}
        />

        <div className="md-container relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Hero Copy */}
            <div className="lg:col-span-6 flex flex-col gap-5 min-w-0">
              <div
                className="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full text-[13px] font-bold"
                style={{ background: "rgb(234, 221, 255)", color: "rgb(33, 0, 93)" }}
              >
                <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Tashil by Switch Point · Egypt &amp; UAE</span>
              </div>

              <h1
                className="text-[30px] sm:text-[36px] lg:text-[42px] leading-[1.18] font-extrabold text-white m-0"
                style={{ textWrap: "balance" }}
              >
                <span className="block">Track your field team from one app</span>
                <span
                  className="block mt-3 text-[18px] sm:text-[21px] lg:text-[23px] font-semibold leading-[1.45]"
                  style={{ color: "rgb(234, 221, 255)", textWrap: "balance" }}
                >
                  <span className="inline-block whitespace-nowrap">QR</span>
                  <span> or branch-radius attendance, with </span>
                  <span className="inline-block whitespace-nowrap">Fake GPS</span>
                  <span> check-ins blocked</span>
                </span>
              </h1>

              <p
                className="text-[16px] sm:text-[17px] leading-[1.65] m-0 max-w-xl"
                style={{ color: "rgba(255, 255, 255, 0.9)" }}
              >
                Tashil helps you manage field team attendance, live supervisor tracking, offline
                photo reports, leave and permission requests, and payroll.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <a
                  href="#demo-form"
                  className="md-btn w-full sm:w-auto min-h-[50px] px-7 text-[16px] font-bold rounded-full"
                  style={{ background: "rgb(234, 221, 255)", color: "rgb(33, 0, 93)" }}
                >
                  Book a demo
                  <ArrowRight className="w-5 h-5" aria-hidden="true" />
                </a>
                <a
                  href="#demo-features"
                  className="md-btn w-full sm:w-auto min-h-[50px] px-7 text-[16px] font-bold rounded-full border"
                  style={{
                    background: "rgba(255, 255, 255, 0.08)",
                    color: "rgb(255, 255, 255)",
                    borderColor: "rgba(234, 221, 255, 0.45)",
                  }}
                >
                  Explore features
                </a>
              </div>
            </div>

            {/* Hero Visual: Full-bleed on mobile for larger phones, framed on sm+ */}
            <div className="lg:col-span-6 min-w-0 -mx-4 sm:mx-0">
              <div
                className="rounded-none sm:rounded-[28px] px-2 py-3 sm:p-4 border-y sm:border overflow-hidden"
                style={{
                  background: "rgba(33, 0, 93, 0.36)",
                  borderColor: "rgba(234, 221, 255, 0.25)",
                  boxShadow: "var(--md-elevation-4)",
                }}
              >
                <div className="grid grid-cols-3 gap-1.5 sm:gap-3 items-end">
                  {[PANO_SLIDES[0], PANO_SLIDES[1], PANO_SLIDES[3]].map((slide, idx) => (
                    <figure
                      key={slide.id}
                      className={`m-0 rounded-[14px] sm:rounded-[18px] overflow-hidden border transition-transform duration-300 ${
                        idx === 1 ? "scale-[1.03] z-10" : "opacity-95"
                      }`}
                      style={{
                        borderColor: "rgba(234, 221, 255, 0.28)",
                        background: "rgb(33, 0, 93)",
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
              style={{ background: "rgb(234, 221, 255)", color: "rgb(33, 0, 93)" }}
            >
              Inside the app
            </span>
            <h2 className="text-[26px] sm:text-[34px] font-extrabold text-on-surface leading-[1.25] m-0">
              Tashil screens for reps &amp; supervisors
            </h2>
            <p className="mt-3 text-[16px] text-on-surface-variant m-0">
              Explore the actual app screens — from attendance check-ins to offline photo reports
              and payroll.
            </p>
          </div>

          {/* Connected Panoramic Strip (App Store style on MD3 purple gradient container) */}
          <div
            className="rounded-[28px] p-4 sm:p-6 mb-10 overflow-hidden"
            style={{
              background: "linear-gradient(135deg, rgb(33, 0, 93) 0%, rgb(82, 58, 142) 55%, rgb(103, 80, 164) 100%)",
              boxShadow: "var(--md-elevation-2)",
            }}
          >
            {/* Interactive Slide Selector Chips: single horizontal snap-scroll row on mobile, centered on lg+ */}
            <div
              className="flex flex-nowrap lg:flex-wrap lg:justify-center gap-2 overflow-x-auto pb-2 mb-4 snap-x snap-mandatory"
              style={{ scrollbarWidth: "none" }}
              role="tablist"
              aria-label="Tashil app screens"
            >
              {PANO_SLIDES.map((slide, idx) => {
                const isSelected = activeSlide === idx;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveSlide(idx)}
                    className="shrink-0 snap-start whitespace-nowrap px-3.5 py-2 rounded-full text-[13px] font-bold transition-colors cursor-pointer border"
                    style={
                      isSelected
                        ? { background: "rgb(234, 221, 255)", color: "rgb(33, 0, 93)", borderColor: "rgb(234, 221, 255)" }
                        : {
                            background: "rgba(255, 255, 255, 0.1)",
                            color: "rgb(255, 255, 255)",
                            borderColor: "rgba(234, 221, 255, 0.28)",
                          }
                    }
                  >
                    {slide.title}
                  </button>
                );
              })}
            </div>

            {/* Panoramic Horizontal Snap-Scroll Row of Larger Frames */}
            <div className="flex gap-3 overflow-x-auto pb-3 snap-x snap-mandatory">
              {PANO_SLIDES.map((slide, idx) => {
                const isSelected = activeSlide === idx;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setActiveSlide(idx)}
                    aria-label={slide.title}
                    className={`snap-center shrink-0 w-[210px] sm:w-[230px] lg:w-[250px] rounded-[20px] overflow-hidden border-2 text-left transition-all cursor-pointer p-0 bg-transparent ${
                      isSelected ? "scale-[1.01]" : "opacity-85 hover:opacity-100"
                    }`}
                    style={{
                      borderColor: isSelected ? "rgb(234, 221, 255)" : "rgba(234, 221, 255, 0.22)",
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
                background: "rgba(255, 255, 255, 0.1)",
                borderColor: "rgba(234, 221, 255, 0.25)",
                color: "rgb(255, 255, 255)",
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
              <div className="text-center sm:text-left">
                <span
                  className="inline-block px-3 py-0.5 rounded-full text-[12px] font-bold mb-2"
                  style={{ background: "rgb(234, 221, 255)", color: "rgb(33, 0, 93)" }}
                >
                  {`Screen ${PANO_SLIDES[activeSlide].id} of 06`}
                </span>
                <h3 className="text-[20px] font-extrabold text-white m-0">
                  {PANO_SLIDES[activeSlide].title}
                </h3>
                <p className="mt-1.5 text-[15px] m-0" style={{ color: "rgba(255, 255, 255, 0.9)" }}>
                  {PANO_SLIDES[activeSlide].caption}
                </p>
                <p className="mt-2 text-[13px] m-0" style={{ color: "rgb(234, 221, 255)" }}>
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
                    style={{ background: "rgb(234, 221, 255)", color: "rgb(33, 0, 93)" }}
                    aria-hidden="true"
                  >
                    <Icon className="w-6 h-6" />
                  </span>
                  <h3 className="text-[18px] font-extrabold text-on-surface m-0">
                    {f.title}
                  </h3>
                  <p className="text-[15px] leading-[1.6] text-on-surface-variant m-0">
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
              style={{ background: "rgb(234, 221, 255)", color: "rgb(33, 0, 93)" }}
            >
              Demo steps
            </span>
            <h2 className="text-[26px] sm:text-[34px] font-extrabold text-on-surface leading-[1.25] m-0">
              How the demo works
            </h2>
            <p className="mt-3 text-[16px] text-on-surface-variant m-0">
              Three simple steps to book a Tashil demo tailored to your team&apos;s needs.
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
                  style={{ background: "rgb(103, 80, 164)", color: "rgb(255, 255, 255)" }}
                  aria-hidden="true"
                >
                  {s.num}
                </span>
                <h3 className="text-[18px] font-extrabold text-on-surface m-0">{s.title}</h3>
                <p className="text-[15px] leading-[1.6] text-on-surface-variant m-0">{s.body}</p>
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
              style={{ background: "rgb(234, 221, 255)", color: "rgb(33, 0, 93)" }}
            >
              FAQ
            </span>
            <h2 className="text-[26px] sm:text-[34px] font-extrabold text-on-surface leading-[1.25] m-0">
              Quick answers before you book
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
                <p className="mt-3 mb-0 text-[15px] leading-[1.65] text-on-surface-variant">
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
                  style={{ background: "rgb(234, 221, 255)", color: "rgb(33, 0, 93)" }}
                >
                  Get started
                </span>
                <h2 className="text-[26px] sm:text-[32px] font-extrabold text-on-surface leading-[1.25] m-0">
                  Book a Tashil demo
                </h2>
                <p className="mt-2.5 text-[16px] text-on-surface-variant m-0">
                  Send your details and we will reach out to coordinate your demo session.
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <h3 className="text-[16px] font-extrabold text-on-surface m-0">
                  Or contact us directly by phone or WhatsApp
                </h3>

                {/* Egypt Contact Card */}
                <div className="md-card md-card-outlined p-4 rounded-[16px] flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[12px] font-extrabold"
                      style={{ background: "rgb(234, 221, 255)", color: "rgb(33, 0, 93)" }}
                    >
                      Egypt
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
                      onClick={() => {
                        trackDemoEvent("whatsapp_click", { country: "EG", link_url: WA_EG_URL });
                        trackLead({ leadSource: "whatsapp_demo_eg", contentName: "WhatsApp Egypt demo" });
                      }}
                      className="md-btn min-h-[40px] px-4 rounded-full text-[14px] font-bold"
                      style={{ background: "rgb(234, 221, 255)", color: "rgb(33, 0, 93)" }}
                    >
                      <MessageCircle className="w-4 h-4" aria-hidden="true" />
                      WhatsApp Egypt
                    </a>
                    <a
                      href="tel:+201211857725"
                      aria-label="Call +20 121 185 7725"
                      onClick={() =>
                        trackDemoEvent("call_click", {
                          country: "EG",
                          link_url: "tel:+201211857725",
                        })
                      }
                      className="md-btn md-btn-outlined min-h-[40px] px-4 rounded-full text-[14px] font-bold"
                    >
                      <Phone className="w-4 h-4" aria-hidden="true" />
                      Call
                    </a>
                  </div>
                </div>

                {/* UAE Contact Card */}
                <div className="md-card md-card-outlined p-4 rounded-[16px] flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[12px] font-extrabold"
                      style={{ background: "rgb(234, 221, 255)", color: "rgb(33, 0, 93)" }}
                    >
                      UAE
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
                      onClick={() => {
                        trackDemoEvent("whatsapp_click", { country: "AE", link_url: WA_AE_URL });
                        trackLead({ leadSource: "whatsapp_demo_ae", contentName: "WhatsApp UAE demo" });
                      }}
                      className="md-btn min-h-[40px] px-4 rounded-full text-[14px] font-bold"
                      style={{ background: "rgb(234, 221, 255)", color: "rgb(33, 0, 93)" }}
                    >
                      <MessageCircle className="w-4 h-4" aria-hidden="true" />
                      WhatsApp UAE
                    </a>
                    <a
                      href="tel:+971558715615"
                      aria-label="Call +971 55 871 5615"
                      onClick={() =>
                        trackDemoEvent("call_click", {
                          country: "AE",
                          link_url: "tel:+971558715615",
                        })
                      }
                      className="md-btn md-btn-outlined min-h-[40px] px-4 rounded-full text-[14px] font-bold"
                    >
                      <Phone className="w-4 h-4" aria-hidden="true" />
                      Call
                    </a>
                  </div>
                </div>

                {/* Working Hours & Non-wrapping Support Email */}
                <div className="flex flex-col gap-1.5 pt-1 text-[14px] text-on-surface-variant">
                  <p className="m-0 flex items-center gap-2">
                    <Clock className="w-4 h-4 shrink-0 text-on-surface-variant" aria-hidden="true" />
                    <span>Sun – Thu: 9 AM – 6 PM (GMT+2 / GMT+4)</span>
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
                      style={{ background: "rgb(234, 221, 255)", color: "rgb(33, 0, 93)" }}
                    >
                      <CheckCircle2 className="w-8 h-8" />
                    </span>
                    <h3 className="text-[22px] font-extrabold text-on-surface m-0">
                      Request received!
                    </h3>
                    <p className="text-[16px] text-on-surface-variant max-w-md m-0">
                      Thank you for contacting the Tashil team. We will reach out to schedule your
                      demo.
                    </p>
                    <div className="flex flex-wrap justify-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={resetForm}
                        className="md-btn md-btn-outlined px-5 rounded-full font-bold"
                      >
                        Send another request
                      </button>
                      <a
                        href={WA_EG_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          trackDemoEvent("whatsapp_click", { country: "EG", link_url: WA_EG_URL });
                          trackLead({ leadSource: "whatsapp_demo_eg", contentName: "WhatsApp Egypt demo" });
                        }}
                        className="md-btn px-5 rounded-full font-bold"
                        style={{ background: "rgb(234, 221, 255)", color: "rgb(33, 0, 93)" }}
                      >
                        Chat on WhatsApp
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
                          Full name <span className="text-error" aria-hidden="true">*</span>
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
                          placeholder="e.g., Ahmed Mahmoud"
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
                          Company name <span className="text-error" aria-hidden="true">*</span>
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
                          placeholder="e.g., Al Noor Distribution"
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
                          Country <span className="text-error" aria-hidden="true">*</span>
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
                          <option value="">Select country</option>
                          <option value="EG">Egypt</option>
                          <option value="AE">United Arab Emirates</option>
                        </select>
                        <span id="demo-err-country" role="alert" className="min-h-[18px] text-[13px] font-semibold text-error">
                          {fieldErrors.country || ""}
                        </span>
                      </div>

                      {/* Phone */}
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="demo-phone" className="text-[14px] font-bold text-on-surface">
                          Phone / WhatsApp <span className="text-error" aria-hidden="true">*</span>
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
                          Work email <span className="text-error" aria-hidden="true">*</span>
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
                          Team size <span className="text-error" aria-hidden="true">*</span>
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
                          <option value="">Select team size</option>
                          <option value="1-15">1 – 15 employees</option>
                          <option value="16-50">16 – 50 employees</option>
                          <option value="51-150">51 – 150 employees</option>
                          <option value="151-500">151 – 500 employees</option>
                          <option value="500+">500+ employees</option>
                        </select>
                        <span id="demo-err-team_size" role="alert" className="min-h-[18px] text-[13px] font-semibold text-error">
                          {fieldErrors.team_size || ""}
                        </span>
                      </div>

                      {/* Preferred Time (Optional, defaults to anytime) */}
                      <div className="flex flex-col gap-1.5 sm:col-span-2">
                        <label htmlFor="demo-preferred-time" className="text-[14px] font-bold text-on-surface">
                          Preferred contact time (optional)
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
                          <option value="anytime">Any time</option>
                          <option value="morning">Morning (9:00 AM – 12:00 PM)</option>
                          <option value="afternoon">Afternoon (12:00 PM – 3:00 PM)</option>
                          <option value="evening">Evening (3:00 PM – 6:00 PM)</option>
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
                      style={{ background: "rgb(103, 80, 164)", color: "rgb(255, 255, 255)" }}
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                          Sending your request...
                        </>
                      ) : (
                        "Book a demo"
                      )}
                    </button>

                    <p className="text-[13px] text-on-surface-variant text-center m-0">
                      <span>We use your details only to follow up on your demo request — </span>
                      <Link
                        to="/privacy"
                        className="font-bold underline underline-offset-4 text-primary"
                      >
                        Privacy Policy
                      </Link>
                      <span>.</span>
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
