# ReadMe.ai

Mobile-first MVP based on [the project brief](ReadMe_AI_APP_IDEA.md). Built with React, Vite and Capacitor.

## Start the app

Use Node 24 and run `npm ci` on a new checkout. Copy .env.example to .env if needed. Set SARVAM_API_KEY on the server. Keep SARVAM_VOICE_TA and SARVAM_VOICE_EN set to aditi_en_stories for the selected voice. Restart `npm run dev` after changing settings. Open http://localhost:5173. Profile indicates whether the key is configured. A successful request verifies model access.

Use Read now → Translate → Listen to hear Tamil audio from a sample. Choose your learning language under Profile. Speak records up to 29 seconds. Review the Sarvam transcript before submitting it.

## Data and API usage

- In Scan, select one unlocked PDF and choose Save and read. The app sets no PDF size or page-count cap. Available device storage and PDF.js/browser capabilities apply. Photos retain their separate 10-image and 20 MB batch limits.
- The original PDF is stored as a Blob in this device’s IndexedDB. PDF.js reads byte ranges to render just the page you open. Sarvam receives that page image for OCR and extracted text for practice. Use Go to jump directly to a page. Coach can reference processed pages only.
- Listen generates and saves audio segments as you play them. Cache keys include the book ID, stable page ID, reading mode, language, voice, model and segment text. Replaying saved audio, including at a different speed, avoids new synthesis charges. Changing the language, voice or text may require new audio. Translations, summaries and explanations are also cached.
- Sarvam handles translation, explanations, summaries, coach replies, grading, transcription and synthesis. No on-device speech or OCR fallback is used. Requests require Internet access and can incur charges. Missing credentials or API errors stop the affected action. Existing books and scheduled cards remain available.
- The library, approved text, OCR originals, conversations and progress are stored in IndexedDB. Existing localStorage libraries migrate automatically. Delete book removes its PDF, processed content and audio. Data is specific to this browser and origin. The three starter books contain original sample material. Clearing site data erases the library.
- The key stays in Vite's server middleware for local development and preview. Never prefix a secret with VITE_. Keep this unauthenticated server on localhost. For standalone devices set VITE_API_ORIGIN at build time to the HTTPS origin of a separately hosted authenticated backend implementing POST /api/coach with appropriate origin handling. Do not publish the development proxy.

## Checks and native builds

- `npm test` runs offline checks. With the dev server running, use `node pdf-smoke.js` for a mocked large-file and deletion check, or `LIVE_SARVAM=1 node pdf-smoke.js` for billable live requests. With the development server running, `node check-sarvam.js` and `npm run smoke` make live, billable requests using synthetic inputs. The latter uses macOS Chrome in a temporary profile.
- `npm run build` produces dist. Run `npx cap sync` to update native assets. Open ios/App/App.xcworkspace with Xcode or android with Android Studio and SDK 35.
- For the iOS Simulator, keep the dev server running on port 5173, run `npm run ios:local`, then build and run from Xcode. Use `npx cap copy ios` to restore bundled assets before distribution.
