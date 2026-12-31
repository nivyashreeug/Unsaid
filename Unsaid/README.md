# Unsaid. — Clarity Before Commitment

**Tech Four • Working hackathon prototype**  
Nivya Shree · Nithien Raj · Rithiya Sri · Pawan Kumar

Unsaid turns vague client requests into evidence-backed project briefs. It separates what was explicitly requested, what needs clarification, and what was never specified. Its restaurant-focused **Honest Preview** exposes operational dependencies before the developer commits to a price or build.

## Quick start (Windows / Antigravity)

1. Extract the ZIP. Open the extracted **Unsaid** folder in Antigravity (or VS Code).
2. Install Python 3.10+ if it is not already installed.
3. Open the terminal in that folder and run:

```powershell
py -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn backend.main:app --reload --port 8000
```

If PowerShell prevents activation, run without activating:

```powershell
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe -m uvicorn backend.main:app --reload --port 8000
```

4. Open **http://127.0.0.1:8000**. Select **Use demo request**, then **Create honest brief**.
5. To stop the server, press Ctrl+C in the terminal.

On macOS/Linux: use `python3 -m venv .venv`, `source .venv/bin/activate` and the same remaining commands.

No paid API key is required. The evidence rules, editing, preview, questions, reviews, database and export work offline on the running server. The Python dependencies require a one-time installation.

## What works

- Paste from a client chat/email; generate a structured brief with exact source quotes.
- Confirmed, Unclear, Missing and explicit Excluded statuses; original message highlighting for vague words.
- Conservative rules, evidence verification, manually added quote-backed decisions, and editable brief wording/notes.
- Scope-readiness indicator, priority-ranked clarification questions, copy-ready questions.
- Honest Preview with solid green confirmed, dashed amber unclear and grey missing components. Text labels accompany every status.
- Interactive sold-out scenario: kitchen stock changes but the guest menu stays unchanged until an update source is confirmed. Restaurant booking, online payment and daily specials also create linked workflow questions.
- Clear/unsure/conflicting reply paths, preserved evidence history, explicit conflict resolution, and linked acceptance tests.
- Builder approval gates final checklist items; open, excluded and pending items are kept separate.
- Private, selectable client review links; answers are stored in SQLite and sync into the builder workspace. A link can be revoked and expires after seven days. Only selected fields and evidence are stored, not the complete original request.
- Copy final approved brief, pending items, explicit exclusions, questions and proposed tests.
- Responsive, accessible keyboard-friendly UI.

## Architecture

```mermaid
flowchart LR
    A[Builder browser] -->|Paste request| B[FastAPI]
    B --> C[Conservative extraction rules]
    B -. Optional opt-in .-> D[Gemini Flash suggestions]
    C --> E[Exact quote verification]
    D --> E
    E --> F[Editable brief and honest preview]
    F -->|Selected fields only| G[SQLite review session]
    H[Client browser] -->|Private token and reply| G
    G --> I[Linked decision checks]
    I -->|Sync affected decisions| F
    F --> J[Builder approval and copied final brief]
```

**Implementation choices:** Python/FastAPI backend, native JavaScript and CSS frontend, SQLite persistence, optional Gemini Flash suggestions. This intentionally avoids a frontend build dependency and makes the prototype easy to run in Antigravity. The pitch described React/TypeScript and Supabase/PostgreSQL as planned production technologies; those migrations are not required for this MVP. The optional Gemini integration never promotes AI output directly to confirmed scope: only exact-quote-backed suggestions enter as Unclear. The default rules work without Gemini.

### Source layout

```
Unsaid/
├── backend/
│   ├── main.py          # API, private review sessions, SQLite, optional Gemini
│   └── engine.py        # extraction, evidence checks, linked tasks and scenarios
├── static/
│   ├── index.html       # entry point
│   ├── app.js           # browser UI and interactive workflow
│   ├── style.css        # original responsive design system
│   └── favicon.svg
├── tests/               # engine/API tests and optional browser flow
├── docs/                # demo and technical notes
├── requirements.txt
├── render.yaml         # one-service deployment configuration
├── Dockerfile
├── .env.example
└── README.md
```

## Optional Gemini setup

Copy `.env.example` to `.env`. Set `GEMINI_API_KEY` using a key you own. Leave the default model or change `GEMINI_MODEL` to a Gemini model supported by your account. Run:

```powershell
python -m uvicorn backend.main:app --reload --port 8000 --env-file .env
```

The browser enables the **Gemini suggestions** checkbox when a key is configured. Opt in only after removing sensitive client information. The server sends the pasted text directly to Google's Gemini API only when the builder selects that option. Use an appropriate paid/approved account and applicable data-processing terms for real customer data. No API key is embedded in the browser or this ZIP. If the API is unavailable, the deterministic engine continues immediately with verified rules.

## Deploy to get a submission link

This is a full-stack Python app. The front end and API run on the same domain; do **not** deploy only the static folder, because client links and saved replies require the backend.

**Recommended: Render Web Service**
1. Create a GitHub repository and push the extracted folder (do not commit your .env or data directory).
2. In Render, create a **Web Service** from that repo. Use its Python runtime.
3. Set build command: `pip install -r requirements.txt`
4. Set start command: `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`
5. Set health check path: `/api/health`. Optional: configure GEMINI_API_KEY.
6. Deploy; open the HTTPS URL Render gives you. Submit that URL after running the demo on it.
7. For durable review links across service restarts/redeploys, use a persistent disk and set UNSAID_DB to the disk-backed file path. A temporary filesystem is sufficient for a short live demonstration, but it can lose review data on restart. See your host's current storage plans.

The included render.yaml encodes the same build/start/health configuration. The Dockerfile is another portable hosting option. Any host that can run a Python web service and persist SQLite will work with no frontend changes.

**Client review:** if testing locally, the review link works on the same running machine. For another person's device, use the deployed HTTPS URL. The token is in the URL fragment and sent in a request header; the original full message is not stored in a shared session.

## Tests

```powershell
python -m unittest discover -s tests -p "test_*.py" -v
```

Optional browser test:

```powershell
python -m pip install playwright
python -m playwright install chromium
# Keep the app running on port 8000 in another terminal.
python tests/browser_flow.py
```

Set BASE_URL for testing a deployed instance. The actual prototype passed the 12 automated engine/API tests, a desktop Chromium end-to-end share/conflict sync test, and a mobile layout/manual-add smoke test. These checks do not establish the 30-request accuracy targets or validate commercial production readiness.

## Known limits and next steps

- Rule-based extraction focuses on website briefs and restaurant workflows. It is conservative rather than general-purpose natural-language understanding. Complex requirements may need manual classification or clarification.
- Gemini is optional; its live service requires a user-provided API key and was not exercised with real credentials.
- Client links use anonymous capability tokens instead of Supabase account authentication. A production version should add authenticated builder accounts, per-user authorization, rate limiting, access logs, robust data deletion and production database management.
- Seven-day expiry is enforced at access; expired SQLite rows are cleaned when the database is next accessed. Production should also schedule cleanup.
- Browser-local workspace persists on the builder's device until starting a new brief or clearing browser storage. It is not an encrypted data vault.
- Honest Preview is a transparent concept mock, not a real restaurant POS, payment, booking or inventory integration.
- Links are persistent while the service's database persists; hosting must configure persistent storage for reliability.
- The team should validate with real interviews and a pilot before claiming accuracy, scope-creep reduction or pricing benefits. Voice input is future work.

