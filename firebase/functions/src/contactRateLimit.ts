import { FieldValue, Firestore, Timestamp } from "firebase-admin/firestore";
import {
  GLOBAL_HOURLY_CAP,
  PER_EMAIL_HOURLY_CAP,
  PER_IP_HOURLY_CAP,
  buildRateLimitKeys,
} from "./validation";

export const CONTACT_LIMITS_COLLECTION = "contact_form_limits";

export type ContactRateLimitResult =
  | { status: "ok" }
  | { status: "global_rate_limited"; shouldAlert: boolean }
  | { status: "ip_rate_limited" }
  | { status: "email_rate_limited" };

/**
 * Atomically enforces hourly rate limits (global, per-IP, per-email) in `contact_form_limits`
 * within a single Firestore transaction.
 */
export async function checkAndIncrementContactRateLimit(
  db: Firestore,
  meta: {
    clientIp: string | null;
    normalizedEmail: string;
  },
): Promise<ContactRateLimitResult> {
  const keys = buildRateLimitKeys(meta.clientIp, meta.normalizedEmail);
  const expiresAtTs = Timestamp.fromDate(keys.expiresAt);

  const globalRef = db.collection(CONTACT_LIMITS_COLLECTION).doc(keys.globalDocId);
  const emailRef = db.collection(CONTACT_LIMITS_COLLECTION).doc(keys.emailDocId);
  const ipRef = keys.ipDocId ? db.collection(CONTACT_LIMITS_COLLECTION).doc(keys.ipDocId) : null;

  return db.runTransaction(async (tx): Promise<ContactRateLimitResult> => {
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

    return { status: "ok" };
  });
}
