import { FieldValue, Firestore, Timestamp } from "firebase-admin/firestore";
import {
  GLOBAL_HOURLY_CAP,
  PER_EMAIL_HOURLY_CAP,
  PER_IP_HOURLY_CAP,
  ValidatedDemoLead,
  buildRateLimitKeys,
} from "./validation";

export const LEADS_COLLECTION = "demo_leads";
export const LIMITS_COLLECTION = "demo_lead_limits";

export type RateLimitSubmitResult =
  | { status: "ok"; leadId: string }
  | { status: "global_rate_limited"; shouldAlert: boolean }
  | { status: "ip_rate_limited" }
  | { status: "email_rate_limited" };

/**
 * Atomically enforces hourly rate limits (global, per-IP, per-email) in `demo_lead_limits`
 * and creates the lead document in `demo_leads` within a single Firestore transaction.
 */
export async function submitDemoLeadWithRateLimit(
  db: Firestore,
  lead: ValidatedDemoLead,
  meta: {
    clientIp: string | null;
    userAgent: string | null;
    source: string;
  },
): Promise<RateLimitSubmitResult> {
  const keys = buildRateLimitKeys(meta.clientIp, lead.normalizedEmail);
  const expiresAtTs = Timestamp.fromDate(keys.expiresAt);

  const globalRef = db.collection(LIMITS_COLLECTION).doc(keys.globalDocId);
  const emailRef = db.collection(LIMITS_COLLECTION).doc(keys.emailDocId);
  const ipRef = keys.ipDocId ? db.collection(LIMITS_COLLECTION).doc(keys.ipDocId) : null;
  const leadRef = db.collection(LEADS_COLLECTION).doc();

  return db.runTransaction(async (tx): Promise<RateLimitSubmitResult> => {
    const [globalSnap, emailSnap, ipSnap] = await Promise.all([
      tx.get(globalRef),
      tx.get(emailRef),
      ipRef ? tx.get(ipRef) : Promise.resolve(null),
    ]);

    const globalCount = Number(globalSnap.data()?.count ?? 0);
    const emailCount = Number(emailSnap.data()?.count ?? 0);
    const ipCount = ipSnap ? Number(ipSnap.data()?.count ?? 0) : 0;

    if (globalCount >= GLOBAL_HOURLY_CAP) {
      const alreadyAlerted = Boolean(globalSnap.data()?.alertSent);
      if (!alreadyAlerted) {
        tx.set(
          globalRef,
          {
            alertSent: true,
            expiresAt: expiresAtTs,
          },
          { merge: true },
        );
      }
      return { status: "global_rate_limited", shouldAlert: !alreadyAlerted };
    }

    if (ipRef && ipCount >= PER_IP_HOURLY_CAP) {
      return { status: "ip_rate_limited" };
    }

    if (emailCount >= PER_EMAIL_HOURLY_CAP) {
      return { status: "email_rate_limited" };
    }

    tx.set(
      globalRef,
      {
        scope: "global",
        bucket: keys.bucket,
        count: globalCount + 1,
        expiresAt: expiresAtTs,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    tx.set(
      emailRef,
      {
        scope: "email",
        bucket: keys.bucket,
        count: emailCount + 1,
        expiresAt: expiresAtTs,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    if (ipRef) {
      tx.set(
        ipRef,
        {
          scope: "ip",
          bucket: keys.bucket,
          count: ipCount + 1,
          expiresAt: expiresAtTs,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true },
      );
    }

    tx.set(leadRef, {
      createdAt: FieldValue.serverTimestamp(),
      name: lead.name,
      company: lead.company,
      country: lead.country,
      phone: lead.phone,
      email: lead.email,
      normalized_email: lead.normalizedEmail,
      team_size: lead.team_size,
      preferred_time: lead.preferred_time,
      utm_source: lead.utm_source,
      utm_medium: lead.utm_medium,
      utm_campaign: lead.utm_campaign,
      utm_term: lead.utm_term,
      utm_content: lead.utm_content,
      referrer: lead.referrer,
      landing_url: lead.landing_url,
      source: meta.source,
      user_agent: meta.userAgent,
      email_sent: false,
    });

    return { status: "ok", leadId: leadRef.id };
  });
}
