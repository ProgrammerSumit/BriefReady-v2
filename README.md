# BriefReady

Paste any messy project request and receive a grounded, editable draft brief—powered by Gemini's **Goldfish + Elephant** dual-prompt pipeline.

## How it works

1. **Goldfish (Zero-Assumption Auditor):** Reads the pasted request strictly as written, separating explicit facts (with exact verbatim quotes) from ambiguous wording and missing decisions.
2. **Elephant (Preference-Keeping Architect):** Applies your saved brief rules and tone preferences (`Elephant Memory`), preserves every verbatim quote, and generates an actionable deliverables checklist and prioritized questions for the client.
3. **Edit & Copy Everything:** Edit any section, requirement, quote, deliverable, or client question inline, toggle deliverable completion or `Confirmed` / `TBD` status, and copy the full brief as Markdown (or copy client questions ready to email).

## Quick Setup

1. Install dependencies (if not already installed):
   ```bash
   npm install
   ```
2. Add your Google AI Studio API key to `.env.local`:
   ```env
   GEMINI_API_KEY=your_google_ai_studio_key_here
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```
3. Start the app:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000).
