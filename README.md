# SkillSight

SkillSight is a React and FastAPI application for interview practice and career planning.

## Mock interview flow

The Mock Interview page asks adaptive questions, captures spoken answers with the browser's
speech recognition support, and sends answers to the FastAPI interview evaluator. At the end,
the report analyzer can score the transcript and audit evidence quotes against the actual answers.
The app does not write microphone audio to disk; it stores interview text and reports only.

If AI scoring is not configured, the app clearly labels the existing heuristic report and shows
that the analyzer was unavailable. To enable live scoring, copy `backend/.env.example` to
`backend/.env`, set `MOCK_MODE=false`, and provide `LLM_API_KEY` or `OPENAI_API_KEY`. Keep the
secret in the ignored `.env` file; never commit it.

## Run locally

From the project root, install the web dependencies with `npm ci` and start the UI with
`npm run dev`. In another terminal, change to `backend`, install `requirements.txt` in a virtual
environment, and run `uvicorn app.main:app --reload`. The local API uses SQLite by default; its
database files are ignored by Git.
