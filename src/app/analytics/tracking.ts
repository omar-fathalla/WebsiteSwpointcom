export const GA_MEASUREMENT_ID = "G-RKHN4FYTSR";
export const META_PIXEL_ID = "1525888726117454";

export interface LeadEventParams {
  leadSource: string;
  contentName?: string;
}

/** Fire Meta Pixel PageView + GA4 page_view for a client-side route change. */
export function trackSpaPageView(path: string): void {
  window.fbq?.("track", "PageView");
  window.gtag?.("event", "page_view", {
    page_path: path,
    page_location: window.location.href,
    page_title: document.title,
    send_to: GA_MEASUREMENT_ID,
  });
}

/** Fire Meta Pixel Lead + GA4 generate_lead after a successful conversion. */
export function trackLead(params: LeadEventParams): void {
  const contentName = params.contentName ?? params.leadSource;
  window.fbq?.("track", "Lead", {
    content_name: contentName,
  });
  window.gtag?.("event", "generate_lead", {
    lead_source: params.leadSource,
    send_to: GA_MEASUREMENT_ID,
  });
}
