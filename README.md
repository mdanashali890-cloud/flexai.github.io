# FLEX AI

Next.js 16 AI assistant using Firebase Authentication, Cloud Firestore, and
server-side AI providers.

## Local setup

1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Add Firebase Web App values and AI provider keys.
5. Add Firebase Admin credentials for server-side Firestore writes.
6. Enable the Anonymous provider in Firebase Authentication to allow guest chat.
7. Run `npm run dev`.
8. Open `http://localhost:3000`.

## Firebase Admin credentials

For local development, point to the downloaded service-account JSON file:

```env
FIREBASE_SERVICE_ACCOUNT_PATH=C:\Users\you\Downloads\flex-ai12-firebase-adminsdk-xxxxx.json
```

The file should remain outside the repository. The application reads it only
on the server.

Alternatively, set these three server-only variables:

```env
FIREBASE_PROJECT_ID=flex-ai12
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@flex-ai12.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

Get the file or these values from Firebase Console:

1. Open Firebase Console and select `flex-ai12`.
2. Open Project settings → Service accounts.
3. Choose Generate new private key.
4. Download the JSON.
5. Copy `project_id` to `FIREBASE_PROJECT_ID`.
6. Copy `client_email` to `FIREBASE_CLIENT_EMAIL`.
7. Copy `private_key` to `FIREBASE_PRIVATE_KEY`.

The private key must retain `\n` escape sequences. The application converts
those sequences to real newline characters.

Never add `NEXT_PUBLIC_` to Admin credential variables. Never commit
`.env.local` or downloaded service-account JSON files.

## Deployment checklist

Before deploying, complete these checks:

1. Copy `.env.example` to `.env.local` for local development.
2. Configure all Firebase Web App variables.
3. Configure at least one AI provider key.
4. Configure Firebase Storage and publish `storage.rules`.
5. Deploy Firestore rules and indexes.
6. Set `FREE_DAILY_MESSAGE_LIMIT` and `PREMIUM_DAILY_MESSAGE_LIMIT`.
7. Configure Java before running Firestore emulator tests.
8. Configure Tavily or Brave Search only if live search is required.
9. Add provider privacy and retention terms before production use.
10. Configure a real payment provider before enabling subscriptions.

Run local validation:

```powershell
npm run check
```

## Standalone HTML

Open `index.html` directly in a browser to view the FLEX AI landing page
without Node.js or any build step. The full application still requires
`npm run dev` or the Next.js/App Hosting deployment.

Deploy Firebase rules and indexes:

```powershell
npm run firebase:deploy:rules
firebase deploy --only firestore:indexes --project flex-ai12
```

Deploy App Hosting:

```powershell
firebase apphosting:backends:list --project flex-ai12
firebase apphosting:backends:deploy <backend-id> --project flex-ai12
```

For a custom domain, configure it in Firebase App Hosting and update
authentication-authorized domains in Firebase Authentication settings.

## Firebase App Hosting

Firebase App Hosting supplies Application Default Credentials. Do not set
`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, or `FIREBASE_PRIVATE_KEY`
there.

The App Hosting runtime service account must have permission to use
Firestore. App Hosting's default Firebase service account normally includes
the required Firebase Admin access.

Create the `flex-ai-groq-api-key` Cloud Secret Manager secret and grant the
App Hosting service account access to it before deploying.

## Phase 3–5 features

- PDF, TXT, DOCX, PNG, JPEG, and WebP attachment validation
- Firebase Storage uploads with owner-only storage rules
- Browser document text extraction
- Image attachment preview metadata and vision-model unavailable state
- Browser speech-to-text and text-to-speech controls
- Dark, light, and system theme preferences
- Preferred language, default provider/model, voice, display name, and photo URL settings
- Server-side daily usage limits with usage status
- Configured model selection through the `/api/models` endpoint
- Dedicated text-to-image generation through the Pollinations image endpoint
- Fifteen adaptive chat modes with server-side instructions, four personalized starters per mode, per-conversation mode history, and saved user defaults
- Context-aware recommended next steps streamed with relevant answers, stored with assistant history, and selectable to continue the same chat
- Anonymous guest chat with email or Google account linking to preserve guest conversations
- Shopkeeper inventory, atomic stock/sales recording, and private expense records in owner-scoped Firestore collections

Adaptive modes use the existing authenticated chat and provider integrations.
Shopkeeper records are stored under `users/{uid}/shop_inventory`,
`users/{uid}/shop_sales`, and `users/{uid}/shop_expenses`. The authenticated
server API derives the owner UID from the Firebase token; client-side Firestore
access remains denied by the existing rules.

For image understanding, set a vision-capable model through one of:

```env
GROQ_VISION_MODEL=
NVIDIA_VISION_MODEL=
```

The UI clearly reports when no vision model is configured.

Image generation uses the public Pollinations endpoint and does not require
an additional API key.

Firebase Storage must be enabled for `flex-ai12`, and `storage.rules` must be
published before attachment uploads can succeed.

## Firestore rules

The rules are in project-root `firestore.rules`.

Run:

```powershell
firebase deploy --only firestore:rules --project flex-ai12
```

Run emulator tests:

```powershell
npm run test:firestore
```

## AI providers

The dashboard supports Groq and NVIDIA. NVIDIA is the default provider for
new accounts; existing saved provider preferences are preserved. Provider keys
are server-only variables in `.env.local`.
