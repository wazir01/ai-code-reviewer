# 🔍 AI Code Reviewer

> Paste code, get an instant **structured review** — bugs, security holes, performance issues and style nits, each with a severity, line number and suggested fix. 100% local, no API keys.

![Python](https://img.shields.io/badge/Python-3.10+-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama-structured%20output-000000?logo=ollama&logoColor=white)
![Status](https://img.shields.io/badge/status-complete-success)

The code is sent to a local model constrained by a strict **JSON schema** (Ollama's
structured-output feature), so it *must* return valid, parseable findings instead of
free text. The result renders in a clean **IDE / GitHub-style** UI — a code-editor
pane on the left, the review report on the right (a deliberately different look from
the other projects in the series).

## 🖼️ Demo

> 📸 *Add a screenshot or GIF of the review UI here (e.g. `docs/demo.png`).*

## ✨ Features

- **Schema-constrained output** — guaranteed valid JSON findings, never free text.
- **Rich findings** — `severity` (critical → nit), `category` (bug / security / performance / style / …), `line`, `title`, `description`, `suggestion`.
- **Catches real issues** — SQL injection, hardcoded secrets, resource leaks, divide-by-zero, functions that can return `None`, and more.
- **IDE-style UI** — editor pane with line-number gutter + severity-sorted finding cards.
- **100% local** — your code never leaves your machine.

## 🧠 How it works

```
code ─▶ reviewer.py ─▶ Ollama (format = JSON schema) ─▶ { verdict, summary, findings[] }
```

Because the model is forced to match the schema, the backend can parse and sort the
findings by severity and the frontend can render them reliably.

## 🛠️ Tech stack

**Python** · **FastAPI** · **Ollama** structured output (`llama3.2`) · vanilla **HTML/CSS/JS** (JetBrains Mono)

## 🚀 Quick start

**Prerequisites:** [Python 3.10+](https://www.python.org/downloads/) and [Ollama](https://ollama.com/download).

```bash
# 1. pull the model
ollama pull llama3.2

# 2. install
git clone https://github.com/wazir01/ai-code-reviewer.git
cd ai-code-reviewer
python -m venv .venv
.venv\Scripts\activate          # Windows  (macOS/Linux: source .venv/bin/activate)
pip install -r requirements.txt

# 3. run
python -m uvicorn api:app --port 8002
```

Open **http://localhost:8002** (or double-click **`run.bat`** on Windows).

**Try it:** click **Load sample** → **▶ Review code** (or `Ctrl+Enter`). On the bundled
buggy sample it typically flags SQL injection, a hardcoded password, an unclosed file,
a divide-by-zero, and a function that can return `None`.

## 📁 Project structure

| File | Role |
|------|------|
| `reviewer.py` | Builds the prompt + JSON schema, calls Ollama, sorts findings |
| `api.py` | FastAPI backend (`/api/review`, `/api/status`), serves the UI |
| `web/` | Light IDE-style frontend (`index.html`, `style.css`, `app.js`) |
| `examples/` | A buggy sample file to try it on |

## 📚 Concepts demonstrated

Structured / schema-constrained LLM output · prompt engineering for consistency ·
severity & category taxonomies · static-analysis-style UX · FastAPI backend design.

## 🔮 Roadmap — toward a real "PR bot"

This is the review *engine*. To make it a GitHub bot, add a webhook that fetches a
pull request's diff via the GitHub API, calls `review_code()` on it, and posts the
findings back as PR comments. The hard part — producing good, structured reviews —
already lives in `reviewer.py`.

## 🧩 Part of a 4-project local-LLM series

| # | Project | Focus |
|---|---------|-------|
| 1 | [Chat With Your Docs](https://github.com/wazir01/chat-with-your-docs) | RAG over your documents |
| 2 | [Multi-Tool AI Agent](https://github.com/wazir01/multi-tool-ai-agent) | Tool-calling agent |
| **3** | **AI Code Reviewer** (this repo) | **Structured LLM output** |
| 4 | [Evaluated RAG Pipeline](https://github.com/wazir01/evaluated-rag-pipeline) | RAG evaluation |

All four run **100% locally** via Ollama — no API keys, no cloud.
