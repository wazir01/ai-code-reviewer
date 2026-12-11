const $ = (id) => document.getElementById(id);
const code = $("code"), gutter = $("gutter"), results = $("results");
let state = { model: null, busy: false };

const SAMPLE = `import sqlite3

PASSWORD = "admin123"  # hardcoded credential

def divide(a, b):
    return a / b

def get_user(users, name):
    for u in users:
        if u["name"] == name:
            return u

def run_query(db, user_input):
    query = "SELECT * FROM users WHERE name = '" + user_input + "'"
    return db.execute(query)

def read_config(path):
    f = open(path)
    return f.read()

def average(numbers):
    total = 0
    for n in numbers:
        total += n
    return total / len(numbers)
`;

const PLACEHOLDER = `<div class="placeholder"><div class="ph-icon">🔍</div><h3>No review yet</h3><p>Paste some code (or <b>Load sample</b>) and hit <b>Review code</b>.</p></div>`;
const SEV_ICON = { critical: "🛑", high: "⚠️", medium: "🔸", low: "🔹", nit: "💬" };
const VERDICT = {
  request_changes: { ic: "🚫", t: "Request changes" },
  approve_with_comments: { ic: "💬", t: "Approve with comments" },
  approve: { ic: "✅", t: "Approved" },
};

function escapeHtml(s) { return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function inlineCode(s) { return escapeHtml(s).replace(/`([^`]+)`/g, "<code>$1</code>"); }

// ───── line-number gutter ─────
function updateGutter() {
  const n = code.value.split("\n").length || 1;
  let s = "";
  for (let i = 1; i <= n; i++) s += i + "\n";
  gutter.textContent = s;
}
code.addEventListener("input", updateGutter);
code.addEventListener("scroll", () => { gutter.scrollTop = code.scrollTop; });

// ───── status ─────
async function refreshStatus() {
  try {
    const s = await (await fetch("/api/status")).json();
    $("sdot").className = "sdot " + (s.ollama ? "online" : "offline");
    $("stext").textContent = s.ollama ? "Ollama online" : "Ollama offline";
    const sel = $("modelSelect");
    if (sel.options.length === 0 && s.models.length) {
      s.models.forEach((m) => { const o = document.createElement("option"); o.value = m; o.textContent = m; sel.appendChild(o); });
      const pref = s.models.find((m) => m === s.default_model) || s.models[0];
      sel.value = pref; state.model = pref;
    }
  } catch (e) { $("sdot").className = "sdot offline"; $("stext").textContent = "Server unreachable"; }
}

// ───── review ─────
function showSkeleton() {
  results.innerHTML = `<div class="skeleton"><div class="sk-line" style="width:40%"></div><div class="sk-line" style="width:90%"></div><div class="sk-line" style="width:75%"></div></div>`.repeat(3);
}
function render(data) {
  const v = VERDICT[data.verdict] || VERDICT.approve_with_comments;
  const findings = data.findings || [];
  const counts = data.counts || {};
  const sevs = ["critical", "high", "medium", "low", "nit"];

  let html = `<div class="verdict ${data.verdict}">
      <span class="v-ic">${v.ic}</span>
      <div><div class="v-title">${v.t}</div><div class="v-sum">${escapeHtml(data.summary || "")}</div></div>
    </div>`;

  html += `<div class="summary">` + sevs.map((s) =>
    `<span class="sev-chip ${s} ${(counts[s] || 0) === 0 ? "zero" : ""}">${SEV_ICON[s]} <span class="n">${counts[s] || 0}</span> ${s}</span>`
  ).join("") + `</div>`;

  if (!findings.length) {
    html += `<div class="clean"><div class="c-ic">🎉</div><b>No issues found.</b><br>The model didn't flag anything.</div>`;
  } else {
    html += findings.map((f) => `
      <div class="finding ${f.severity}">
        <div class="f-head">
          <span class="f-sev ${f.severity}">${f.severity}</span>
          <span class="f-cat">${escapeHtml(f.category || "")}</span>
          ${f.line && f.line !== "null" ? `<span class="f-line">line ${escapeHtml(f.line)}</span>` : ""}
        </div>
        <div class="f-title">${escapeHtml(f.title || "")}</div>
        <div class="f-desc">${inlineCode(f.description || "")}</div>
        ${f.suggestion ? `<div class="f-fix"><b>💡 Fix:</b> ${inlineCode(f.suggestion)}</div>` : ""}
      </div>`).join("");
  }
  results.innerHTML = html;
}

async function review() {
  if (state.busy) return;
  if (!code.value.trim()) { results.innerHTML = `<div class="placeholder"><div class="ph-icon">✍️</div><h3>No code to review</h3><p>Paste some code first.</p></div>`; return; }
  state.busy = true;
  $("reviewBtn").disabled = true;
  $("reviewBtn").querySelector(".rb-idle").hidden = true;
  $("reviewBtn").querySelector(".rb-busy").hidden = false;
  showSkeleton();
  try {
    const res = await fetch("/api/review", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: code.value, language: $("langSelect").value, model: state.model }),
    });
    render(await res.json());
  } catch (e) {
    results.innerHTML = `<div class="placeholder"><div class="ph-icon">⚠️</div><h3>Review failed</h3><p>Is Ollama running? Check the server.</p></div>`;
  } finally {
    state.busy = false;
    $("reviewBtn").disabled = false;
    $("reviewBtn").querySelector(".rb-idle").hidden = false;
    $("reviewBtn").querySelector(".rb-busy").hidden = true;
  }
}

// ───── wire up ─────
window.addEventListener("DOMContentLoaded", () => {
  refreshStatus();
  setInterval(refreshStatus, 15000);
  updateGutter();
  $("reviewBtn").onclick = review;
  $("loadSample").onclick = () => { code.value = SAMPLE; $("langSelect").value = "python"; updateGutter(); };
  $("clearCode").onclick = () => { code.value = ""; updateGutter(); results.innerHTML = PLACEHOLDER; };
  // Ctrl/Cmd+Enter to review
  code.addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); review(); } });
});
