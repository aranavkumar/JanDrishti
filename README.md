<div align="center">

# JanDrishti
### Your neighbourhood, in focus.

A civic technology prototype for New Delhi — document public infrastructure issues, explore community activity, and understand who maintains civic services.

![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646cff?logo=vite&logoColor=white)
![Phase](https://img.shields.io/badge/Phase-1%20Frontend-174c4b)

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
| Report journey | Sample or local photo, editable suggestions, location, impact and review |
| Civic assistant | Scripted guidance through reporting and tracking |

The visual identity combines deep teal, warm ivory and an original India Gate illustration. The interface centres on neighbourhood issues and makes each report easy to inspect.

## Run locally

Requires Node.js 20.19+ or 22.12+ and npm.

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

## Phase 1 scope

This is a frontend demonstration. Reports, users, map positions and leaderboard contributors are illustrative. Profile photos stay in browser memory. Session data resets on refresh or sign-out.

AI suggestions and assistant conversations are prewritten. Authentication and OTP are simulated. Complaint submission, government routing, live maps, voice assistance and backend integrations remain future work.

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
  Services.tsx      Searchable civic service directory
  Accountability.tsx  Government roles and official records
  Leaderboard.tsx   Illustrative community standings
  data.ts           Fictional issue records
  ui.tsx            Shared dialogs, issue rows and map
  style.css         Responsive visual system
public/art/         Project illustrations and sample evidence
```

React and TypeScript provide the component structure, Vite handles development and builds, and Lucide supplies icons. State is held locally with React hooks.

## Validation

The production build has passed. Local Chrome checks have covered responsive widths from 320 to 1440 pixels, onboarding, profile photos, repeat sign-in/sign-out, reporting, map filtering, support, service disclosures and leaderboard credit.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup and change guidance.

---

Independent civic technology prototype. Not an official government service.
