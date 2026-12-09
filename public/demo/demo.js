(function () {
  "use strict";

  var STORAGE_KEY = "tashil_demo_attribution_v1";
  var UTM_KEYS = [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
  ];

  var VALID_TEAM_SIZES = ["1-15", "16-50", "51-150", "151-500", "500+"];
  var VALID_COUNTRIES = ["EG", "AE"];
  var VALID_TIMES = ["morning", "afternoon", "evening", "anytime"];
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var EGYPT_PHONE_RE = /^(?:\+?20|0)?1[0125]\d{8}$/;
  var UAE_PHONE_RE = /^(?:\+?971|0)?5[024568]\d{7}$/;

  /**
   * Capture UTM params, referrer, and landing URL from the query string
   * and persist first-touch values in sessionStorage.
   */
  function captureAttribution() {
    var existing = {};
    try {
      var raw = window.sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        existing = JSON.parse(raw) || {};
      }
    } catch (_) {
      existing = {};
    }

    var params = new URLSearchParams(window.location.search);
    var updated = Object.assign({}, existing);

    UTM_KEYS.forEach(function (key) {
      var val = params.get(key);
      if (val && val.trim()) {
        updated[key] = val.trim().slice(0, 150);
      } else if (!updated[key]) {
        updated[key] = "";
      }
    });

    if (!updated.referrer && document.referrer) {
      updated.referrer = document.referrer.slice(0, 500);
    }
    if (!updated.landing_url) {
      updated.landing_url = window.location.href.slice(0, 500);
    }

    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (_) {
      // sessionStorage may be unavailable in restricted contexts
    }

    return updated;
  }

  /**
   * Analytics hook only (no GA4, Meta Pixel, or LinkedIn tags loaded).
   * Pushes structured events to window.dataLayer and dispatches a CustomEvent.
   */
  function trackDemoEvent(eventName, detail) {
    var payload = Object.assign(
      {
        event: eventName,
        product: "tashil",
        page: "/demo/",
      },
      detail || {}
    );

    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(payload);

    try {
      window.dispatchEvent(new CustomEvent("tashil:demo_event", { detail: payload }));
    } catch (_) {
      // Ignore if CustomEvent is unsupported
    }
  }

  // Track WhatsApp & Call link clicks
  document.addEventListener("click", function (e) {
    var target = e.target && e.target.closest ? e.target.closest("[data-track-click]") : null;
    if (!target) return;
    var kind = target.getAttribute("data-track-click");
    var country = target.getAttribute("data-country") || "";
    var href = target.getAttribute("href") || "";
    if (kind === "whatsapp") {
      trackDemoEvent("whatsapp_click", { country: country, link_url: href });
    } else if (kind === "call") {
      trackDemoEvent("call_click", { country: country, link_url: href });
    }
  });

  var attribution = captureAttribution();

  var form = document.getElementById("tashil-demo-form");
  if (!form) return;

  var errorBanner = document.getElementById("form-error-banner");
  var successBox = document.getElementById("form-success");
  var submitBtn = document.getElementById("submit-btn");
  var btnLabel = submitBtn ? submitBtn.querySelector(".btn-label") : null;
  var btnSpinner = submitBtn ? submitBtn.querySelector(".btn-spinner") : null;
  var resetBtn = document.getElementById("reset-form-btn");

  var fields = {
    name: document.getElementById("demo-name"),
    company: document.getElementById("demo-company"),
    country: document.getElementById("demo-country"),
    phone: document.getElementById("demo-phone"),
    email: document.getElementById("demo-email"),
    team_size: document.getElementById("demo-team-size"),
    preferred_time: document.getElementById("demo-preferred-time"),
    website: document.getElementById("demo-website"),
  };

  function setFieldError(fieldName, message) {
    var input = fields[fieldName];
    var errorEl = document.getElementById("error-" + fieldName);
    if (input) {
      if (message) {
        input.setAttribute("aria-invalid", "true");
      } else {
        input.removeAttribute("aria-invalid");
      }
    }
    if (errorEl) {
      errorEl.textContent = message || "";
    }
  }

  function showErrorBanner(message) {
    if (!errorBanner) return;
    if (message) {
      errorBanner.textContent = message;
      errorBanner.hidden = false;
    } else {
      errorBanner.textContent = "";
      errorBanner.hidden = true;
    }
  }

  function isValidPhoneForCountry(phone, country) {
    var compact = phone.replace(/[\s\-()]/g, "");
    if (country === "EG") {
      return EGYPT_PHONE_RE.test(compact);
    }
    if (country === "AE") {
      return UAE_PHONE_RE.test(compact);
    }
    return EGYPT_PHONE_RE.test(compact) || UAE_PHONE_RE.test(compact);
  }

  function validateField(fieldName) {
    var input = fields[fieldName];
    if (!input) return "";
    var val = (input.value || "").trim();

    if (fieldName === "name") {
      if (!val) return "يرجى إدخال الاسم الكامل.";
      if (val.length < 2) return "يجب أن يحتوي الاسم على حرفين على الأقل.";
      if (val.length > 120) return "الاسم طويل جداً (الحد الأقصى 120 حرفاً).";
      return "";
    }

    if (fieldName === "company") {
      if (!val) return "يرجى إدخال اسم الشركة.";
      if (val.length < 2) return "يجب أن يحتوي اسم الشركة على حرفين على الأقل.";
      if (val.length > 120) return "اسم الشركة طويل جداً (الحد الأقصى 120 حرفاً).";
      return "";
    }

    if (fieldName === "country") {
      if (VALID_COUNTRIES.indexOf(val) === -1) {
        return "يرجى اختيار الدولة (مصر أو الإمارات).";
      }
      return "";
    }

    if (fieldName === "phone") {
      if (!val) return "يرجى إدخال رقم الهاتف أو واتساب.";
      var selectedCountry = fields.country ? (fields.country.value || "").trim() : "";
      if (val.length > 30 || !isValidPhoneForCountry(val, selectedCountry)) {
        if (selectedCountry === "EG") {
          return "يرجى إدخال رقم موبايل مصري صحيح (مثال: \u206601211857725\u2069 أو \u2066+201211857725\u2069).";
        }
        if (selectedCountry === "AE") {
          return "يرجى إدخال رقم موبايل إماراتي صحيح (مثال: \u20660558715615\u2069 أو \u2066+971558715615\u2069).";
        }
        return "يرجى إدخال رقم هاتف مصري أو إماراتي صحيح.";
      }
      return "";
    }

    if (fieldName === "email") {
      if (!val) return "يرجى إدخال البريد الإلكتروني للعمل.";
      if (val.length > 254 || !EMAIL_RE.test(val)) {
        return "يرجى إدخال بريد إلكتروني صحيح.";
      }
      return "";
    }

    if (fieldName === "team_size") {
      if (VALID_TEAM_SIZES.indexOf(val) === -1) {
        return "يرجى اختيار حجم الفريق.";
      }
      return "";
    }

    if (fieldName === "preferred_time") {
      if (val && VALID_TIMES.indexOf(val) === -1) {
        return "يرجى اختيار وقت تواصل صحيح.";
      }
      return "";
    }

    return "";
  }

  function validateAll() {
    var order = [
      "name",
      "company",
      "country",
      "phone",
      "email",
      "team_size",
      "preferred_time",
    ];
    var firstInvalid = null;
    var hasErrors = false;

    order.forEach(function (fieldName) {
      var msg = validateField(fieldName);
      setFieldError(fieldName, msg);
      if (msg && !firstInvalid) {
        firstInvalid = fields[fieldName];
        hasErrors = true;
      } else if (msg) {
        hasErrors = true;
      }
    });

    if (hasErrors) {
      showErrorBanner("يرجى مراجعة الحقول المطلوبة وتصحيح البيانات قبل الإرسال.");
      if (firstInvalid) {
        firstInvalid.focus();
      }
      return false;
    }

    showErrorBanner("");
    return true;
  }

  function setLoading(isLoading) {
    if (!submitBtn) return;
    submitBtn.disabled = isLoading;
    if (btnLabel) {
      btnLabel.textContent = isLoading ? "جارٍ إرسال طلبك..." : "احجز ديمو";
    }
    if (btnSpinner) {
      btnSpinner.hidden = !isLoading;
    }
  }

  // Update phone placeholder & re-validate phone when country changes
  if (fields.country) {
    fields.country.addEventListener("change", function () {
      if (fields.phone) {
        if (fields.country.value === "AE") {
          fields.phone.placeholder = "0558715615 / +971...";
        } else {
          fields.phone.placeholder = "01211857725 / +20...";
        }
        if (fields.phone.getAttribute("aria-invalid") === "true") {
          setFieldError("phone", validateField("phone"));
        }
      }
    });
  }

  // Clear field errors on input/change after they appear
  Object.keys(fields).forEach(function (fieldName) {
    if (fieldName === "website") return;
    var el = fields[fieldName];
    if (!el) return;
    var evt = el.tagName === "SELECT" ? "change" : "input";
    el.addEventListener(evt, function () {
      if (el.getAttribute("aria-invalid") === "true") {
        var msg = validateField(fieldName);
        setFieldError(fieldName, msg);
      }
    });
  });

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    showErrorBanner("");

    if (!validateAll()) {
      trackDemoEvent("demo_form_validation_error");
      return;
    }

    var endpoint = form.getAttribute("data-endpoint");
    var payload = {
      name: fields.name.value.trim(),
      company: fields.company.value.trim(),
      country: fields.country.value.trim(),
      phone: fields.phone.value.trim(),
      email: fields.email.value.trim().toLowerCase(),
      team_size: fields.team_size.value.trim(),
      preferred_time: (fields.preferred_time.value || "anytime").trim(),
      website: fields.website ? fields.website.value : "",
      utm_source: attribution.utm_source || "",
      utm_medium: attribution.utm_medium || "",
      utm_campaign: attribution.utm_campaign || "",
      utm_term: attribution.utm_term || "",
      utm_content: attribution.utm_content || "",
      referrer: attribution.referrer || "",
      landing_url: attribution.landing_url || window.location.href.slice(0, 500),
    };

    trackDemoEvent("demo_form_submit_attempt", {
      country: payload.country,
      team_size: payload.team_size,
    });

    setLoading(true);

    try {
      var res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      var data = {};
      try {
        data = await res.json();
      } catch (_) {
        data = {};
      }

      if (!res.ok) {
        if (res.status === 429) {
          showErrorBanner(
            (data && typeof data.error === "string" && data.error) ||
              "تم استلام عدة طلبات مؤخراً. يرجى المحاولة لاحقاً أو التواصل معنا عبر واتساب."
          );
        } else if (data && data.fields && typeof data.fields === "object") {
          var firstServerInvalid = null;
          Object.keys(data.fields).forEach(function (key) {
            var serverMsg =
              typeof data.fields[key] === "string"
                ? data.fields[key]
                : "يرجى التحقق من صحة هذا الحقل.";
            setFieldError(key, serverMsg);
            if (!firstServerInvalid && fields[key]) {
              firstServerInvalid = fields[key];
            }
          });
          showErrorBanner(
            (typeof data.error === "string" && data.error) ||
              "يرجى مراجعة البيانات المدخلة والمحاولة مرة أخرى."
          );
          if (firstServerInvalid) {
            firstServerInvalid.focus();
          }
        } else {
          showErrorBanner(
            (data && typeof data.error === "string" && data.error) ||
              "تعذّر إرسال الطلب حالياً. يرجى المحاولة مرة أخرى أو التواصل معنا عبر واتساب."
          );
        }
        trackDemoEvent("demo_form_submit_error", { status: res.status });
        return;
      }

      form.hidden = true;
      if (successBox) {
        successBox.hidden = false;
        successBox.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      trackDemoEvent("generate_lead", {
        country: payload.country,
        team_size: payload.team_size,
      });
    } catch (_) {
      showErrorBanner(
        "حدث خطأ في الاتصال بالشبكة. يرجى التحقق من اتصالك بالإنترنت والمحاولة مرة أخرى، أو التواصل معنا عبر واتساب."
      );
      trackDemoEvent("demo_form_submit_error", { status: 0 });
    } finally {
      setLoading(false);
    }
  });

  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      form.reset();
      if (fields.preferred_time) fields.preferred_time.value = "anytime";
      showErrorBanner("");
      Object.keys(fields).forEach(function (fieldName) {
        if (fieldName !== "website") setFieldError(fieldName, "");
      });
      if (successBox) successBox.hidden = true;
      form.hidden = false;
      if (fields.name) fields.name.focus();
    });
  }
})();
