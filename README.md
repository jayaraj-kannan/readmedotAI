# ReadMe.ai

**Read, listen and remember what you learn.** ReadMe.ai is a mobile-first reading companion that turns PDFs, photos of book pages and pasted text into narrated lessons, quizzes and flashcards.

## The problem and the solution

A reader studying an English textbook may need to switch between a PDF viewer, a translator and a notes app just to understand one paragraph. Even after they understand it, they may struggle to recall it a week later.

ReadMe.ai keeps the original page in view while the reader listens, follows translated captions and asks questions. For example, a Tamil-speaking student can open an English PDF, zoom in on a diagram and tap **Translate**. Conversational Tanglish captions appear over the page in Latin letters. **Listen** plays Tamil narration without losing the diagram or the reader’s place.

After reading, the student can explain the idea in their own words, get feedback and review it later with spaced flashcards.

## Who it’s for

| Reader | How ReadMe.ai helps |
| --- | --- |
| Students and exam candidates | Turn textbook pages into practice questions and revisit difficult concepts. |
| Multilingual readers | Follow a translation while keeping the original text, diagrams and layout visible. |
| Busy professionals and lifelong learners | Listen to a page, get a summary and resume from the last page opened. |
| Readers who prefer audio | Follow highlighted captions, adjust listening speed and answer questions by voice. |

## How it works

1. **Add a book.** Open **Scan**, select a PDF, take a photo or paste text. Review scanned text and choose **Save and read**.
2. **Read at your own pace.** Zoom, switch between the page image and extracted text, use the arrows or enter a page number. PDF pages are processed only when opened.
3. **Choose a language.** In **Profile**, select Tamil, English, Hindi, Malayalam, Kannada, Telugu or Bengali. Tamil translation uses Tanglish captions. **Explain** and **Summary** offer shorter ways to understand the passage.
4. **Ask and practice.** Ask **Coach** about processed pages, take a **Quiz** or try **Teach AI back**. Voice answers can be up to 29 seconds long. Edit the transcript before submitting it.
5. **Review.** Rate flashcards to schedule the next review. Home shows reading goals, streaks and an estimated recall score once you’ve practiced at least three different pages.

## Run locally

Use Node.js 24 and npm. Run all commands from the project root, where `package.json` lives.

### 1. Install dependencies

```sh
npm ci
```

### 2. Configure Sarvam

If you already have a `.env` file, keep it. Otherwise, copy the example.

```sh
cp -n .env.example .env
```

Set your API key in `.env`. Both Tamil and English use the Aditi voice by default.

```dotenv
SARVAM_API_KEY=your_sarvam_api_key
SARVAM_VOICE_TA=aditi_en_stories
SARVAM_VOICE_EN=aditi_en_stories
```

Keep the key on the server. Never give it a `VITE_` prefix or commit it. The sample books can be opened without a key. New AI requests require internet access and a valid key, and may incur Sarvam charges.

### 3. Start the app

```sh
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) or the address printed by Vite. Restart the server after changing `.env`.

**Try it in a minute.** Select Tamil in **Profile**, open *The Art of Focus* from the library, then tap **Translate** and **Listen**. Profile shows whether the server has a key configured. Generating new captions and audio checks live model access.

## Technology stack

| Layer | Technology and purpose |
| --- | --- |
| Interface | React 19, JavaScript, CSS, Lucide icons and DM Sans |
| Web tooling | Vite 7 and Node.js. Local server middleware handles `POST /api/coach` and keeps the Sarvam key out of the client. |
| Mobile | Capacitor 7 packages the web app for iOS and Android. |
| Documents | PDF.js renders individual pages. Sarvam Document AI extracts text from page images and photos. |
| Language and learning | Sarvam Translate (`sarvam-translate:v1`) and `sarvam-105b` power translations, Tanglish captions, explanations, chat, card generation and feedback. |
| Voice and playback | Saaras (`saaras:v4`) transcribes speech. Bulbul (`bulbul:v4-flash`) generates narration. Browser audio APIs and Canvas drive playback and the waveform. Word highlighting uses estimated timing. |
| Storage | IndexedDB stores the library, source files, processed pages, audio, conversations and progress on the device. |
| Tests | Node.js test runner and Puppeteer with Chrome |

## Storage, privacy and API usage

- **PDFs** have no app-defined size or page-count limit. Import one unlocked PDF at a time. Available storage, browser memory and PDF.js capabilities still apply. Photo batches are limited to 10 images and 20 MB in total.
- **Page processing** sends the rendered page image to Sarvam for OCR. Relevant text and recordings are sent for the requested AI tasks. Only import material you have permission to process. Coach can reference processed pages only.
- **Repeat listening** uses saved audio segments keyed by book, page ID, reading mode, language, voice, model and text. Replaying a saved segment at a different speed requires no new synthesis. Changing the voice or content can generate new audio. Translations, summaries and explanations are also cached.
- **Device storage** is specific to the browser and site address. Existing localStorage libraries migrate automatically. Deleting a book removes its saved files and generated content. Clearing site data erases the library. This MVP has no account-based cloud sync.

## Build and run on mobile

Build the web assets and copy them to the native projects after changing the app.

```sh
npm run build
npx cap sync
```

### iOS Simulator

On macOS, install Xcode and CocoaPods. Keep the development server running on port 5173. In a second terminal, run the following after syncing.

```sh
npm run ios:local
npx cap open ios
```

Select a simulator in Xcode and press **Run**. The local script points the simulator at the development server. Run `npx cap copy ios` to restore bundled assets before distributing the app.

### Android and standalone devices

Install Android Studio and Android SDK 35. After syncing, run `npx cap open android`, select an emulator or connected device and press **Run**.

Bundled mobile apps do not include the Vite server. For live AI on standalone devices, set `VITE_API_ORIGIN` to the HTTPS origin of a separately hosted backend before building and syncing. That backend must implement `POST /api/coach`, handle the app’s origin and authenticate requests. The development middleware is unauthenticated. Keep it on localhost.

## Verify the app

Run `npm test` for offline checks and `npm run build` to verify the web build. To preview the build locally, run `npx vite preview`.

The following integration checks expect the development server at `http://localhost:5173`. Browser checks use a temporary Chrome profile and the macOS Chrome installation path.

| Command | Checks | Sarvam usage |
| --- | --- | --- |
| `node pdf-smoke.js` | Large PDF import, page navigation, zoom, captions, cached replay and deletion | Mocked, no charges |
| `LIVE_SARVAM=1 node pdf-smoke.js` | Same PDF workflow with live processing | Billable |
| `node check-sarvam.js` | Speech generation, transcription and chat | Billable |
| `npm run smoke` | Responsive layouts, reading, flashcards, import and persistence | Billable |

See the [original project brief](ReadMe_AI_APP_IDEA.md) for the product vision and proposed future architecture.
