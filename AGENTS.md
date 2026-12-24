# UniLiba — Project Requirements & Design Rules

## Scope
- Responsive digital library web app for a university project defence.
- NO authentication, admin dashboard, database, payments, or advertisements.
- No external API integration and no reading engine yet (future phases).
- Architecture: simple, modular, maintainable. Reusable components, plain CSS with design tokens.
- No additional dependencies without approval.

## Stack
- React 19 + Vite, Zustand (state), React Router (routing), Lucide React (icons), plain CSS.

## Design System (approved)
Light theme:
- Background `#F8F7F4`, Surface `#FFFFFF`, Primary `#4338CA`, Text `#172033`, Accent `#B48A50`

Dark theme:
- Background `#0D111C`, Surface `#171E2E`, Primary `#818CF8`, Text `#F1F5F9`, Accent `#D4AF76`

Typography:
- Headings: Playfair Display
- Interface: Inter
- Reader: Lora

Style: premium modern academic library — minimal gradients, solid backgrounds, subtle borders, consistent spacing, elegant typography, responsive layouts.

## Theming
- Light / dark / system modes, switched in Settings, persisted in `localStorage`.

## Data
- Clearly identified sample data only (`src/services/sampleData.js`). Replace with real sources in later phases.

## Routing
Routes: `/`, `/explore`, `/search`, `/categories`, `/book/:id`, `/read/:id`, `/library`, `/downloads`, `/settings`, `/about`.

## Workflow Rules
- Track progress in `PROGRESS.md`.
- Run `npm run lint` and `npm run build` before finishing a phase.
- Do not commit, push or deploy without user approval.
