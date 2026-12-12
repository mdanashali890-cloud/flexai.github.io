# FLEX AI

Next.js 16 AI assistant using Firebase Authentication, Cloud Firestore, and
server-side AI providers.

## Local setup

1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Add Firebase Web App values and AI provider keys.
5. Add Firebase Admin credentials for server-side Firestore writes.
6. Run `npm run dev`.
7. Open `http://localhost:3000`.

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

For image understanding, set a vision-capable model through one of:

```env
GROQ_VISION_MODEL=
OPENROUTER_VISION_MODEL=
NVIDIA_VISION_MODEL=
OLLAMA_VISION_MODEL=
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

The dashboard supports Groq, OpenRouter, NVIDIA, and local Ollama. Provider
keys are server-only variables in `.env.local`.
