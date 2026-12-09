/**
 * Demo form submission endpoint configuration.
 *
 * Prefer setting `VITE_DEMO_LEAD_URL` at build time.
 * Otherwise, replace `PROJECT_ID` below with the target Firebase project ID
 * after deploying `firebase/functions` (`demoLead` in `europe-west1`).
 */
export const DEMO_LEAD_FALLBACK_URL =
  "https://europe-west1-PROJECT_ID.cloudfunctions.net/demoLead";

export const DEMO_LEAD_URL: string =
  import.meta.env.VITE_DEMO_LEAD_URL?.trim() || DEMO_LEAD_FALLBACK_URL;
