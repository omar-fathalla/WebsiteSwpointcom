/**
 * Homepage contact form submission endpoint configuration.
 *
 * Prefer setting `VITE_CONTACT_FORM_URL` at build time to override the default
 * Firebase Functions v2 endpoint (`switch-point-web` in `europe-west1`).
 */
export const CONTACT_FORM_FALLBACK_URL =
  "https://europe-west1-switch-point-web.cloudfunctions.net/contactForm";

export const CONTACT_FORM_URL: string =
  import.meta.env.VITE_CONTACT_FORM_URL?.trim() || CONTACT_FORM_FALLBACK_URL;
