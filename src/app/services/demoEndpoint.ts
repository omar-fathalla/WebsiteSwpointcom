/**
 * Demo form submission endpoint configuration.
 *
 * Prefer setting `VITE_DEMO_LEAD_URL` at build time to override the default
 * Firebase Functions v2 endpoint (`switch-point-web` in `europe-west1`).
 */
export const DEMO_LEAD_FALLBACK_URL =
  "https://europe-west1-switch-point-web.cloudfunctions.net/demoLead";

export const DEMO_LEAD_URL: string =
  import.meta.env.VITE_DEMO_LEAD_URL?.trim() || DEMO_LEAD_FALLBACK_URL;
