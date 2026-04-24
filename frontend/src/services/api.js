// ============================================================
// services/api.js — All HTTP calls to FastAPI backend
// Base: http://localhost:8000
// ============================================================

const BASE = "http://localhost:8000";

// ── POST /ai-chat ─────────────────────────────────────────────
// Returns: { text, structured, tool_used }
export async function sendChatMessage(message, history = []) {
  const res = await fetch(`${BASE}/ai-chat`, {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify({ message, history }),
  });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(e.detail || `Error ${res.status}`);
  }
  return res.json();
}

// ── POST /log-interaction ─────────────────────────────────────
// Returns: { id, message }
export async function logInteraction(form) {
  const res = await fetch(`${BASE}/log-interaction`, {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      hcp_name:            form.hcpName,
      interaction_type:    form.interactionType,
      date:                form.date,
      time:                form.time,
      attendees:           form.attendees,
      topics_discussed:    form.topicsDiscussed,
      materials_shared:    JSON.stringify(form.materialsShared),
      samples_distributed: JSON.stringify(form.samplesDistributed),
      sentiment:           form.sentiment,
      outcomes:            form.outcomes,
      follow_up:           form.followUpActions,
    }),
  });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(e.detail || `Error ${res.status}`);
  }
  return res.json();
}

// ── PUT /edit-interaction/:id ─────────────────────────────────
export async function editInteraction(id, updates) {
  const res = await fetch(`${BASE}/edit-interaction/${id}`, {
    method:  "PUT",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify(updates),
  });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(e.detail || `Error ${res.status}`);
  }
  return res.json();
}

// ── GET /interactions ─────────────────────────────────────────
export async function fetchInteractions(hcpName = "") {
  const url = hcpName
    ? `${BASE}/interactions?hcp_name=${encodeURIComponent(hcpName)}`
    : `${BASE}/interactions`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Error ${res.status}`);
  return res.json();
}