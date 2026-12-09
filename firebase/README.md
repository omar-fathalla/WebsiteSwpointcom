# Tashil `/demo` Firebase Backend

Self-contained Firebase Functions v2 (Node 22, `europe-west1`) + Firestore backend for the Tashil `/demo` request-a-demo form.

- **Firebase project ID:** `switch-point-web` (configured as the default project in `firebase/.firebaserc`).
- **Default endpoint:** `https://europe-west1-switch-point-web.cloudfunctions.net/demoLead`

## Collections

- `demo_leads`: Stores validated demo requests (`createdAt` server timestamp, form fields, UTM/referrer attribution, `source`, `user_agent`, `email_sent`, and optional `smtp_message_id`).
- `demo_lead_limits`: Hourly rate-limit counters (`100/hr` global, `5/hr` per hashed IP, `3/hr` per hashed normalized email) with an `expiresAt` timestamp for automatic Firestore TTL cleanup. Raw IPs and emails are never stored in limiter document IDs (SHA-256 hashes are used).

## 1. Install & Verify Locally

```bash
cd firebase/functions
npm install
npm run build
npm test
```

## 2. Configure Secrets & Parameters

From `firebase/`, select your target Firebase project (`firebase use switch-point-web`) and set the Gmail SMTP secrets (Google App Password for `support@sw-point.com`):

```bash
cd firebase
firebase functions:secrets:set GMAIL_SMTP_USER
firebase functions:secrets:set GMAIL_SMTP_PASS
```

- `GMAIL_SMTP_USER`: Gmail/Workspace account address (e.g. `support@sw-point.com`).
- `GMAIL_SMTP_PASS`: 16-character Google App Password for that account.

Optional runtime parameters (defined via `firebase-functions/params`, prompted or passed via `.env.<PROJECT_ID>`):

| Parameter | Type | Default | Notes |
| --- | --- | --- | --- |
| `ALLOW_LOCALHOST_CORS` | boolean | `false` | Set `true` only for local dev testing against `http://localhost:*` or `http://127.0.0.1:*`. |
| `EMAIL_FROM` | string | `Switch Point <support@sw-point.com>` | Sender address for Gmail SMTP. |
| `TURNSTILE_ENABLED` | boolean | `false` | Keep `false` unless Turnstile is wired in the frontend and `TURNSTILE_SECRET_KEY` is configured. |

## 3. Deploy the Function

```bash
cd firebase
firebase deploy --only functions:demoLead
```

After deployment, note the HTTPS endpoint URL (`https://europe-west1-<PROJECT_ID>.cloudfunctions.net/demoLead`) and either:
- Set `VITE_DEMO_LEAD_URL` in your frontend build environment, **or**
- Replace `PROJECT_ID` in `src/app/services/demoEndpoint.ts`.

## 4. Merge Firestore Security Rules (Do NOT Replace)

> **Warning:** `firebase/firestore.rules` is a **snippet** containing only the rules for `demo_leads` and `demo_lead_limits` (intentionally without a catch-all rule). **MERGE** those two `match` blocks into your target Firebase project's existing `firestore.rules` rather than deploying `firebase/firestore.rules` on its own, so you do not overwrite existing rules in that project.

## 5. Enable Firestore TTL on `demo_lead_limits.expiresAt`

Enable a Firestore TTL policy so expired hourly rate-limit buckets are deleted automatically:

```bash
gcloud firestore fields ttls update expiresAt \
  --collection-group=demo_lead_limits \
  --enable-ttl \
  --project=<PROJECT_ID>
```

Or in the Firebase Console: **Firestore Database → Time-to-live → Create policy** on collection group `demo_lead_limits`, field `expiresAt`.
