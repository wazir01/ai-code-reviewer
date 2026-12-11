# 🔍 AI Code Reviewer

Paste code, get an instant **structured review** — bugs, security holes,
performance issues, and style problems — each with a **severity**, the **line
number**, and a **suggested fix**. Runs 100% locally on
[Ollama](https://ollama.com), no API keys.

This is Project #3 of 4 in the LLM / RAG / agent track. It has a deliberately
**different UI** from Projects #1–2: a clean, light **IDE / GitHub-style**
layout — a code-editor pane on the left, a review report on the right.

## How it works

The code is sent to a local model with a strict **JSON schema** (Ollama's
structured-output feature), so the model is *forced* to return valid, parseable
findings instead of free text:

```
code ─▶ reviewer.py ─▶ Ollama (format = JSON schema) ─▶ { verdict, summary, findings[] }
```

Each finding has: `severity` (critical → nit), `category` (bug / security /
performance / style / …), `line`, `title`, `description`, and `suggestion`.

## Architecture

| File | Role |
|------|------|
| `reviewer.py` | Builds the prompt + JSON schema, calls Ollama, sorts findings |
| `api.py` | FastAPI backend (`/api/review`, `/api/status`), serves the UI |
| `web/` | Light IDE-style frontend (`index.html`, `style.css`, `app.js`) |
| `examples/` | A buggy sample file to try it on |

## Setup & run

Needs **Ollama** running with a model pulled (`ollama pull llama3.2`).

```powershell
cd c:\Users\sohai\Desktop\projects\03-ai-code-reviewer
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn api:app --port 8002
```

Open **<http://localhost:8002>** — or double-click **`run.bat`**.

> Use `.\.venv\Scripts\python.exe` (not bare `python`) — Store stub + blocked
> `.exe` shims on this machine.

## Try it
1. Click **Load sample** (loads buggy Python).
2. Click **▶ Review code** (or press `Ctrl+Enter`).
3. See the verdict, a severity summary, and a card per finding with its fix.

On the sample it typically flags: SQL injection, a hardcoded password, a
file left open, a divide-by-zero, and a function that can return `None`.

## Notes on this machine
- Default model **llama3.2 (3B)** reviews code far better than 1B. One review is
  one model call (~10–30s on CPU; faster once the model is warm).

## Extending toward a real "PR bot"
This is the review *engine*. To make it a GitHub bot you'd add a webhook endpoint
that, on a pull request, fetches the diff via the GitHub API, calls
`review_code()` on it, and posts the findings back as PR comments — plus a
deployed public URL and a GitHub App token. The hard part (producing good,
structured reviews) already lives in `reviewer.py`.
