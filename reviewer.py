"""Code review logic: send code to a local model and get back STRUCTURED findings.

Uses Ollama's structured-output feature (`format=<json schema>`) so the model
is forced to return valid JSON matching our review schema — no brittle parsing.
"""

import json
import os

from ollama import Client

MODEL = os.getenv("REVIEW_MODEL", "llama3.2")  # 3B reasons about code better than 1B
OLLAMA_HOST = os.getenv("OLLAMA_HOST", "http://localhost:11434")

_client = Client(host=OLLAMA_HOST)

SEVERITIES = ["critical", "high", "medium", "low", "nit"]
CATEGORIES = ["bug", "security", "performance", "style", "maintainability", "best-practice"]

# JSON schema the model must fill in.
REVIEW_SCHEMA = {
    "type": "object",
    "properties": {
        "verdict": {"type": "string", "enum": ["approve", "approve_with_comments", "request_changes"]},
        "summary": {"type": "string"},
        "findings": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "severity": {"type": "string", "enum": SEVERITIES},
                    "category": {"type": "string", "enum": CATEGORIES},
                    "line": {"type": "string"},
                    "title": {"type": "string"},
                    "description": {"type": "string"},
                    "suggestion": {"type": "string"},
                },
                "required": ["severity", "category", "line", "title", "description", "suggestion"],
            },
        },
    },
    "required": ["verdict", "summary", "findings"],
}

SYSTEM_PROMPT = """You are a meticulous senior software engineer doing a code review.

Analyze the code for, in priority order:
1. Bugs & correctness (crashes, wrong logic, unhandled errors, edge cases, None/null).
2. Security vulnerabilities (injection, hardcoded secrets, unsafe eval, path traversal).
3. Performance problems.
4. Style & maintainability (naming, duplication, missing checks, readability).

Rules:
- Be THOROUGH: scan the whole file and report EVERY distinct issue you find, not just the first or most obvious one.
- Report ONLY real, concrete issues you can point to. Do NOT invent problems.
- For each finding give the exact line number (as a string), a short title, a clear
  description of the problem AND why it matters, and a specific suggested fix.
- Assign severity honestly: critical/high for bugs & security, lower for style.
- If the code is genuinely clean, return an empty findings list and verdict "approve".
- Set verdict: "request_changes" if any critical/high issue, "approve_with_comments"
  if only medium/low/nit, else "approve"."""


def _number_lines(code: str) -> str:
    return "\n".join(f"{i:>4}  {line}" for i, line in enumerate(code.splitlines(), 1))


def review_code(code: str, language: str = "auto", model: str | None = None) -> dict:
    if not code.strip():
        return {"verdict": "approve", "summary": "No code provided.", "findings": []}

    lang = "" if language in ("auto", "", None) else f" ({language})"
    user_msg = (
        f"Review this code{lang}. Line numbers are shown on the left.\n\n"
        f"```\n{_number_lines(code)}\n```"
    )
    resp = _client.chat(
        model=model or MODEL,
        messages=[{"role": "system", "content": SYSTEM_PROMPT},
                  {"role": "user", "content": user_msg}],
        format=REVIEW_SCHEMA,
        options={"temperature": 0.2},
        keep_alive="30m",
    )
    try:
        data = json.loads(resp["message"]["content"])
    except json.JSONDecodeError:
        return {"verdict": "approve_with_comments",
                "summary": "The model returned malformed output; please try again.",
                "findings": []}

    # sort findings by severity for display
    order = {s: i for i, s in enumerate(SEVERITIES)}
    data.setdefault("findings", [])
    data["findings"].sort(key=lambda f: order.get(f.get("severity"), 99))
    return data
