<div align="center">

# JanDrishti
### Your neighbourhood, in focus.

A civic technology prototype for New Delhi — document public infrastructure issues, explore community activity, and understand who maintains civic services.

![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646cff?logo=vite&logoColor=white)
![Phase](https://img.shields.io/badge/Phase-3%20Officer%20Desk-174c4b)

![Illustration of India Gate in New Delhi](public/art/new-delhi.jpg)

</div>

## Explore the experience

| Experience | What you can try |
| --- | --- |
| Welcome | Simulated phone sign-in, OTP, username and local profile photo |
| Overview | Recent civic reports and a neighbourhood map |
| Community | Searchable issue log, map filters, support actions and a demo leaderboard |
| Services | Official-source civic responsibilities, department leadership and elected representation |
| My reports | Follow reports created or supported during your visit |
| Report journey | Automatic local photo-quality checks, sample photo, editable suggestions, location, impact and review |
| Officer portal | Shared intake queue, evidence, Google Maps locations, team assignment and citizen updates |
| Civic assistant | Scripted guidance through reporting and tracking |
| Call agent | Hindi/English Gemini Live calls, demo reports, status lookup and support |

The visual identity combines deep teal, warm ivory and an original India Gate illustration. The interface centres on neighbourhood issues and makes each report easy to inspect.

## Run locally

Requires Node.js 22.13+ or 24+ and npm.

```sh
git clone https://github.com/aranavkumar/JanDrishti.git
cd JanDrishti
npm ci
npm run dev
```

Open the local URL printed by Vite.

| Demo credential | Value |
| --- | --- |
| Phone number | **93168 42753** |
| OTP | **246810** |

The login screens also offer **Fill in** buttons. Choose a username and optionally a picture to enter Overview. Use **Sign out** to restart the demonstration.

## Build and preview

```sh
npm run build
npm run preview
```

The build runs TypeScript checks and writes the static application to `dist/`.

## Deploy to Vercel

The Vercel deployment serves the citizen site at `/` and the officer desk at `/officer/`. Connect a private Vercel Blob store for the report register and photo evidence. Set `JANDRISHTI_OFFICER_KEY` as a production secret to allow officer updates. The hosted register starts from the bundled sample reports. For a separate preview register, connect a dedicated preview Blob store.

Gemini photo drafts are optional on Vercel and require a server-side `GEMINI_API_KEY`. The hosted form supports manual entry when the service is unavailable. Gemini Live calls are available through the local development or preview server.

## Photo quality gate (Phase 2)

Choosing a personal image now triggers a real, free, on-device quality check. Continue is blocked while checking, after rejection, and if decoding fails. A rejected photo stays visible with specific retake advice; replacing it triggers a new check. The sample image is explicitly labelled as a demo and goes through the same five-second evaluation, quality checks and scores as an uploaded image. Selecting the sample again restarts evaluation.

The browser decodes JPG, PNG and WebP files up to 12 MB and analyses a copy with a maximum dimension of 768 pixels. It checks original resolution, grayscale Laplacian variance for sharpness, mean luminance and dark-pixel coverage for poor lighting, clipped highlights for washed-out exposure/possible glare, and mixed bright/dark coverage for uneven illumination. Transparent pixels are composited onto white. Selection changes and closing the dialog invalidate pending results.

These are heuristic checks, not a trained AI agent. Thresholds need calibration with labelled real civic photos across devices, day/night conditions and issue categories. Bright skies or pale walls can trigger exposure rejection; small reflections, noisy blur and a blurred subject against a sharp background can escape detection. Passing does not verify that a civic issue exists. Step 1 runs entirely on the device.

Both accepted and rejected uploads show all five metric scores out of 100, individual pass/fail statuses, raw measurements and expandable evaluation criteria. Higher scores indicate better results, with 60 as each metric's passing boundary. Scores express distance from the existing thresholds; they are not AI confidence or calibrated perceptual ratings. A normalised risk of 1 denotes the rejection boundary: scores decrease linearly from 100 to 60 for risk 0–1 and from 60 to 0 for risk 1–2. Rounded scores are clamped to 60–100 for passing checks and 0–59 for failing checks. All checks must pass; no average can hide a failing metric. Sample images receive scores calculated from their actual pixels.

Run the quality regression tests with `npm test`. The pixel checks live in `src/quality.ts`; browser decoding and normalisation live in `src/imageQuality.ts`.

## Gemini report drafts (Phase 2)

Set `GEMINI_API_KEY` in the server environment or in the ignored project-root `.env.local`, then restart Vite. The default model is `gemini-3.5-flash-lite`. Set `GEMINI_MODEL` to select another image-capable model with structured output available to your project.

After a personal photo passes Step 1, Continue sends a resized JPEG without original file metadata to the same-origin `POST /api/report-draft` endpoint. The server calls Google Gemini and returns an editable title, category and description. An unclear image or service error allows manual entry. The bundled sample uses its existing local example. Check the project's [Gemini pricing and free-tier limits](https://ai.google.dev/gemini-api/docs/pricing).

The endpoint runs with `npm run dev`, `npm run preview`, and the Vercel deployment.

## Officer desk and shared reports

For a two-tab demonstration, open the citizen website at `/` and the officer website at `/officer/` on the same running server. The **Officer portal** link opens the officer website in a new tab and keeps the citizen signed in. Citizen form and confirmed voice reports receive a shared report ID. Both portals refresh the register every three seconds while visible. Officers can filter by stage, search by ID, issue, location or team, and use **Update report** to change the team, stage or message shown to citizens. The five seeded examples are marked **SAMPLE** in the officer desk.

The dev and preview servers store reports and resized evidence in SQLite at `.jandrishti/reports.sqlite`. Both apps must use the same running backend or database. Set `JANDRISHTI_REPORT_DB` to select a persistent database path. Browser refresh and server restarts preserve the register. **My reports** tracks submission IDs in the citizen tab until sign-out or the tab session ends.

Localhost allows demo officer edits. For access from another device, set `JANDRISHTI_OFFICER_KEY` in the server environment or ignored `.env.local`, restart the server and enter that key in the officer portal. Use HTTPS for remote GPS, microphone and credential entry. Citizen sign-in and individual officer identity remain prototype features. Report text, evidence, location and officer updates are shared in the community log.

The GPS option stores the full device position and estimated accuracy. **Open pin in Google Maps** opens that position from capture, review and either portal. **Search address in Google Maps** uses the text entered for a manual location. These links require no Maps API key. [Google Maps URL documentation](https://developers.google.com/maps/documentation/urls/get-started)

The existing neighbourhood map is schematic. Profile pictures and support actions stay in browser memory.

Leaderboard credit is simulated using matching report titles and neighbourhoods. Real originality verification would require later development.

## Civic information and sources

The Services tab links to official NDMC, Delhi government, Delhi Assembly, Parliament and CPWD records. Source checks are dated **14 November 2026**. Department postings and political portfolios can change.

The directory covers NDMC service responsibilities and selected PWD, Delhi Jal Board and CPWD connections. Asset ownership and exact road stretches determine responsibility. Each entry provides relevant source links.

## Project structure

```text
src/
  main.tsx          Citizen navigation and session state
  Landing.tsx       Demo onboarding and profile editing
  Report.tsx        Guided reporting preview
  quality.ts        Pure image-quality checks and retake advice
  imageQuality.ts   Browser image decoding and analysis
  Services.tsx      Searchable civic service directory
  Accountability.tsx  Government roles and official records
  Leaderboard.tsx   Illustrative community standings
  data.ts           Fictional issue records
  ui.tsx            Shared dialogs, issue rows and map
  style.css         Responsive visual system
public/art/         Project illustrations and sample evidence
```

React and TypeScript provide the component structure, Vite handles development and builds, and Lucide supplies icons. React manages interface state, and the report API persists the shared register.

## Validation

The production build has passed. Local Chrome checks have covered responsive widths from 320 to 1440 pixels, onboarding, profile photos, repeat sign-in/sign-out, reporting, map filtering, support, service disclosures and leaderboard credit.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup and change guidance.

---

Independent civic technology prototype. Not an official government service.


## Call agent

Set `GEMINI_CALL_API_KEY` in the ignored project-root `.env.local` file and restart Vite. The localhost dev and preview servers issue single-use Gemini Live credentials at `POST /api/live-token`. The browser streams microphone audio to Google and plays spoken replies. To override the default native-audio model, set `GEMINI_LIVE_MODEL` to a Live model available to the key's project.

After demo sign-in, open Call agent, tap Call and allow microphone access. Speak in Hindi or English to record, track or support a JanDrishti report. The assistant requests spoken confirmation before changes. Ending the call releases the microphone. Calls require an internet connection and a Gemini project with model access and available quota.
