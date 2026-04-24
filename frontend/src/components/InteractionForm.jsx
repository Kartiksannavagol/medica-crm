// ============================================================
// components/InteractionForm.jsx
// Matches the PDF screenshot exactly:
//   HCP Name | Interaction Type | Date | Time | Attendees
//   Topics Discussed | Voice Note Summarize | Materials Shared
//   Samples Distributed | Sentiment | Outcomes | Follow-up Actions
//   AI Suggested Follow-ups (bottom panel)
// Font: Google Inter (as per assignment spec)
// ============================================================

import { useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import {
  updateForm, resetForm,
  setFormSaving, setSaveSuccess, setSaveError,
} from "../redux/crmSlice";
import { logInteraction } from "../services/api";

// ─── CONSTANTS ───────────────────────────────────────────────
const HCP_OPTIONS = [
  "Dr. Anjali Mehta", "Dr. Rajesh Sharma", "Dr. Priya Nair",
  "Dr. Sanjay Kapoor", "Dr. Meera Iyer", "Dr. Vikram Desai",
  "Dr. Sunita Rao", "Dr. Arjun Patel", "Dr. Ramesh Kumar",
  "Dr. Sneha Gupta",
];

const INTERACTION_TYPES = ["Meeting", "Call", "Email", "Conference"];

const MATERIALS_LIST = [
  "Product Brochure", "Clinical Trial Data", "Phase III Summary",
  "Efficacy Report", "Patient Case Studies", "Dosage Guide",
  "Product Monograph", "Adverse Event Report",
];

const SAMPLES_LIST = [
  "Cardova 10mg", "OncoBright 5mg", "NeuroX 20mg",
  "DiaBeta 15mg", "CardioMax 25mg",
];

export default function InteractionForm() {
  const dispatch = useDispatch();
  const { form, formSaving, saveSuccess, saveError } = useSelector((s) => s.crm);

  const [matSearch,  setMatSearch]  = useState("");
  const [sampSearch, setSampSearch] = useState("");
  const [showMatDD,  setShowMatDD]  = useState(false);
  const [showSampDD, setShowSampDD] = useState(false);
  const [sampQty,    setSampQty]    = useState({});

  // Generic field setter
  const set = (field) => (e) =>
    dispatch(updateForm({ field, value: e.target.value }));

  // Toggle interaction type button
  const toggleType = (t) =>
    dispatch(updateForm({ field: "interactionType", value: form.interactionType === t ? "" : t }));

  // Toggle sentiment
  const toggleSent = (s) =>
    dispatch(updateForm({ field: "sentiment", value: s }));

  // Add material
  const addMaterial = (name) => {
    if (!form.materialsShared.find((m) => m.name === name)) {
      dispatch(updateForm({
        field: "materialsShared",
        value: [...form.materialsShared, { id: Date.now(), name }],
      }));
    }
    setMatSearch(""); setShowMatDD(false);
  };

  // Remove material
  const removeMaterial = (id) =>
    dispatch(updateForm({
      field: "materialsShared",
      value: form.materialsShared.filter((m) => m.id !== id),
    }));

  // Add sample
  const addSample = (name) => {
    if (!form.samplesDistributed.find((s) => s.name === name)) {
      dispatch(updateForm({
        field: "samplesDistributed",
        value: [...form.samplesDistributed, { id: Date.now(), name, qty: sampQty[name] || 1 }],
      }));
    }
    setSampSearch(""); setShowSampDD(false);
  };

  // Remove sample
  const removeSample = (id) =>
    dispatch(updateForm({
      field: "samplesDistributed",
      value: form.samplesDistributed.filter((s) => s.id !== id),
    }));

  // Save
  const handleSave = async () => {
    if (!form.hcpName || !form.interactionType || !form.date) {
      dispatch(setSaveError("HCP Name, Interaction Type and Date are required."));
      return;
    }
    dispatch(setFormSaving(true));
    try {
      await logInteraction(form);
      dispatch(setSaveSuccess(true));
      setTimeout(() => dispatch(setSaveSuccess(false)), 3500);
    } catch (err) {
      dispatch(setSaveError(err.message));
    } finally {
      dispatch(setFormSaving(false));
    }
  };

  const filteredMats  = MATERIALS_LIST.filter((m) => m.toLowerCase().includes(matSearch.toLowerCase()));
  const filteredSamps = SAMPLES_LIST.filter((s)  => s.toLowerCase().includes(sampSearch.toLowerCase()));

  return (
    <div style={s.wrap}>
      {/* ── HEADER ── */}
      <div style={s.header}>
        <span style={s.headerIcon}>📋</span>
        <div>
          <div style={s.headerTitle}>Log HCP Interaction</div>
          <div style={s.headerSub}>Interaction Details</div>
        </div>
      </div>

      {/* ── SCROLLABLE BODY ── */}
      <div style={s.body}>

        {/* Row 1: HCP Name + Interaction Type */}
        <div style={s.row2}>
          <div style={s.fg}>
            <label style={s.label}>HCP Name</label>
            <div style={{ position: "relative" }}>
              <input
                style={s.input}
                placeholder="Search or select HCP..."
                value={form.hcpName}
                onChange={set("hcpName")}
                list="hcp-list"
              />
              <datalist id="hcp-list">
                {HCP_OPTIONS.map((h) => <option key={h} value={h} />)}
              </datalist>
            </div>
          </div>

          <div style={s.fg}>
            <label style={s.label}>Interaction Type</label>
            <div style={{ position: "relative" }}>
              <select style={s.select} value={form.interactionType} onChange={set("interactionType")}>
                <option value="">Select type...</option>
                {INTERACTION_TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
              <span style={s.chevron}>▾</span>
            </div>
          </div>
        </div>

        {/* Row 2: Date + Time */}
        <div style={s.row2}>
          <div style={s.fg}>
            <label style={s.label}>Date</label>
            <div style={{ position: "relative" }}>
              <input type="date" style={s.input} value={form.date} onChange={set("date")} />
            </div>
          </div>
          <div style={s.fg}>
            <label style={s.label}>Time</label>
            <input type="time" style={s.input} value={form.time} onChange={set("time")} />
          </div>
        </div>

        {/* Attendees */}
        <div style={s.fg}>
          <label style={s.label}>Attendees</label>
          <input
            style={s.input}
            placeholder="Enter names or search..."
            value={form.attendees}
            onChange={set("attendees")}
          />
        </div>

        {/* Topics Discussed */}
        <div style={s.fg}>
          <label style={s.label}>Topics Discussed</label>
          <textarea
            rows={3}
            style={s.textarea}
            placeholder="Enter key discussion points..."
            value={form.topicsDiscussed}
            onChange={set("topicsDiscussed")}
          />
          {/* Voice Note summarize button (UI element from PDF) */}
          <button style={s.voiceBtn}>
            🎙️ Summarize from Voice Note
            <span style={s.consentTag}>Requires Consent</span>
          </button>
        </div>

        {/* Materials Shared */}
        <div style={s.sectionCard}>
          <div style={s.sectionTitle}>Materials Shared / Samples Distributed</div>

          {/* Materials */}
          <div style={s.fg}>
            <label style={s.labelSm}>Materials Shared</label>
            <div style={{ position: "relative" }}>
              <div style={s.tagInputRow}>
                {form.materialsShared.map((m) => (
                  <span key={m.id} style={s.tag}>
                    {m.name}
                    <button style={s.tagX} onClick={() => removeMaterial(m.id)}>×</button>
                  </span>
                ))}
              </div>
              <div style={s.searchAddRow}>
                <input
                  style={{ ...s.input, flex: 1 }}
                  placeholder="🔍  Search/Add material..."
                  value={matSearch}
                  onChange={(e) => { setMatSearch(e.target.value); setShowMatDD(true); }}
                  onFocus={() => setShowMatDD(true)}
                  onBlur={() => setTimeout(() => setShowMatDD(false), 200)}
                />
              </div>
              {showMatDD && filteredMats.length > 0 && (
                <div style={s.dropdown}>
                  {filteredMats.map((m) => (
                    <div key={m} style={s.ddItem} onMouseDown={() => addMaterial(m)}>{m}</div>
                  ))}
                </div>
              )}
            </div>
            {form.materialsShared.length === 0 && (
              <div style={s.emptyHint}>No materials added</div>
            )}
          </div>

          <div style={{ height: 12 }} />

          {/* Samples */}
          <div style={s.fg}>
            <label style={s.labelSm}>Samples Distributed</label>
            <div style={{ position: "relative" }}>
              <div style={s.tagInputRow}>
                {form.samplesDistributed.map((sm) => (
                  <span key={sm.id} style={{ ...s.tag, background: "#f0fdf4", borderColor: "#86efac", color: "#15803d" }}>
                    {sm.name} ×{sm.qty}
                    <button style={s.tagX} onClick={() => removeSample(sm.id)}>×</button>
                  </span>
                ))}
              </div>
              <input
                style={{ ...s.input, flex: 1 }}
                placeholder="➕  Add sample..."
                value={sampSearch}
                onChange={(e) => { setSampSearch(e.target.value); setShowSampDD(true); }}
                onFocus={() => setShowSampDD(true)}
                onBlur={() => setTimeout(() => setShowSampDD(false), 200)}
              />
              {showSampDD && filteredSamps.length > 0 && (
                <div style={s.dropdown}>
                  {filteredSamps.map((sm) => (
                    <div key={sm} style={s.ddItem} onMouseDown={() => addSample(sm)}>
                      {sm}
                    </div>
                  ))}
                </div>
              )}
            </div>
            {form.samplesDistributed.length === 0 && (
              <div style={s.emptyHint}>No samples added</div>
            )}
          </div>
        </div>

        {/* Sentiment */}
        <div style={s.fg}>
          <label style={s.label}>Observed/Inferred HCP Sentiment</label>
          <div style={s.sentRow}>
            {[
              { key: "Positive", emoji: "😊", active: "#dcfce7", border: "#4ade80", text: "#16a34a" },
              { key: "Neutral",  emoji: "😐", active: "#fef9c3", border: "#fbbf24", text: "#92400e" },
              { key: "Negative", emoji: "😟", active: "#fee2e2", border: "#f87171", text: "#b91c1c" },
            ].map(({ key, emoji, active, border, text }) => {
              const on = form.sentiment === key;
              return (
                <label key={key} style={{ ...s.sentLabel, ...(on ? { background: active, borderColor: border, color: text } : {}) }}>
                  <input type="radio" name="sentiment" value={key}
                    checked={on} onChange={() => toggleSent(key)} style={{ display: "none" }} />
                  {emoji} {key}
                </label>
              );
            })}
          </div>
        </div>

        {/* Outcomes */}
        <div style={s.fg}>
          <label style={s.label}>Outcomes</label>
          <textarea rows={2} style={s.textarea}
            placeholder="Key outcomes or agreements..."
            value={form.outcomes} onChange={set("outcomes")} />
        </div>

        {/* Follow-up Actions */}
        <div style={s.fg}>
          <label style={s.label}>Follow-up Actions</label>
          <textarea rows={2} style={s.textarea}
            placeholder="Enter next steps or tasks..."
            value={form.followUpActions} onChange={set("followUpActions")} />
        </div>

        {/* AI Suggested Follow-ups — matches PDF bottom panel */}
        {form.aiFollowUps && form.aiFollowUps.length > 0 && (
          <div style={s.aiSuggestBox}>
            <div style={s.aiSuggestTitle}>✨ AI Suggested Follow-ups:</div>
            <ul style={{ paddingLeft: 18, margin: 0 }}>
              {form.aiFollowUps.map((item, i) => (
                <li key={i} style={s.aiSuggestItem}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Feedback */}
        {saveError   && <div style={s.errorBox}>⚠️ &nbsp;{saveError}</div>}
        {saveSuccess && <div style={s.successBox}>✅ &nbsp;Interaction saved to database!</div>}

        {/* Action Buttons */}
        <div style={s.btnRow}>
          <button style={s.resetBtn} onClick={() => dispatch(resetForm())}>Reset</button>
          <button
            style={{ ...s.saveBtn, opacity: formSaving ? 0.75 : 1, cursor: formSaving ? "wait" : "pointer" }}
            onClick={handleSave}
            disabled={formSaving}
          >
            {formSaving
              ? <><span style={s.spinner} /> Saving…</>
              : "💾  Log Interaction"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── STYLES — Inter font throughout ──────────────────────────
const f = "'Inter', sans-serif";

const s = {
  wrap:        { height: "100%", display: "flex", flexDirection: "column", background: "#fff", fontFamily: f },
  header:      { display: "flex", alignItems: "center", gap: 10, padding: "16px 24px 12px", borderBottom: "1px solid #e5e7eb", background: "#fafafa", flexShrink: 0 },
  headerIcon:  { fontSize: 20 },
  headerTitle: { fontSize: 15, fontWeight: 700, color: "#111827", fontFamily: f },
  headerSub:   { fontSize: 11.5, color: "#6b7280", marginTop: 1, fontFamily: f },
  body:        { flex: 1, overflowY: "auto", padding: "16px 24px 24px", display: "flex", flexDirection: "column", gap: 14 },
  row2:        { display: "flex", gap: 14 },
  fg:          { display: "flex", flexDirection: "column", gap: 4, flex: 1 },
  label:       { fontSize: 12, fontWeight: 600, color: "#374151", fontFamily: f },
  labelSm:     { fontSize: 11.5, fontWeight: 600, color: "#6b7280", fontFamily: f },
  input:       { padding: "8px 11px", borderRadius: 6, border: "1px solid #d1d5db", fontSize: 13, color: "#111827", background: "#fff", fontFamily: f, width: "100%", boxSizing: "border-box", outline: "none" },
  select:      { padding: "8px 30px 8px 11px", borderRadius: 6, border: "1px solid #d1d5db", fontSize: 13, color: "#111827", background: "#fff", fontFamily: f, width: "100%", appearance: "none", cursor: "pointer", boxSizing: "border-box" },
  chevron:     { position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", color: "#9ca3af", fontSize: 12 },
  textarea:    { padding: "8px 11px", borderRadius: 6, border: "1px solid #d1d5db", fontSize: 13, color: "#111827", background: "#fff", fontFamily: f, resize: "vertical", lineHeight: 1.5, width: "100%", boxSizing: "border-box", outline: "none" },
  voiceBtn:    { display: "flex", alignItems: "center", gap: 8, marginTop: 6, padding: "7px 14px", borderRadius: 6, border: "1.5px dashed #93c5fd", background: "#eff6ff", color: "#2563eb", fontSize: 12, fontFamily: f, cursor: "pointer", width: "fit-content" },
  consentTag:  { marginLeft: 6, padding: "1px 7px", borderRadius: 20, background: "#dbeafe", color: "#1d4ed8", fontSize: 10.5, fontWeight: 600 },
  sectionCard: { background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: 8, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 10 },
  sectionTitle:{ fontSize: 12, fontWeight: 700, color: "#374151", fontFamily: f, marginBottom: 4 },
  tagInputRow: { display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 6, minHeight: form => form.materialsShared?.length > 0 ? "auto" : 0 },
  searchAddRow:{ display: "flex", gap: 8, alignItems: "center" },
  tag:         { display: "flex", alignItems: "center", gap: 4, padding: "3px 8px", borderRadius: 20, background: "#eff6ff", border: "1px solid #bfdbfe", color: "#2563eb", fontSize: 12, fontFamily: f },
  tagX:        { border: "none", background: "none", color: "#93c5fd", fontSize: 14, cursor: "pointer", padding: "0 2px", lineHeight: 1 },
  emptyHint:   { fontSize: 11.5, color: "#9ca3af", fontStyle: "italic", fontFamily: f },
  dropdown:    { position: "absolute", top: "100%", left: 0, right: 0, background: "#fff", border: "1px solid #d1d5db", borderRadius: 6, boxShadow: "0 4px 12px rgba(0,0,0,0.08)", zIndex: 100, maxHeight: 180, overflowY: "auto" },
  ddItem:      { padding: "9px 12px", fontSize: 13, color: "#111827", cursor: "pointer", fontFamily: f },
  sentRow:     { display: "flex", gap: 10, marginTop: 2 },
  sentLabel:   { display: "flex", alignItems: "center", gap: 6, padding: "7px 14px", borderRadius: 20, border: "1.5px solid #e5e7eb", background: "#f9fafb", fontSize: 13, fontFamily: f, cursor: "pointer", fontWeight: 500, transition: "all .15s" },
  aiSuggestBox:{ background: "#f0fdf4", border: "1px solid #86efac", borderRadius: 8, padding: "12px 16px" },
  aiSuggestTitle:{ fontSize: 12.5, fontWeight: 700, color: "#15803d", fontFamily: f, marginBottom: 8 },
  aiSuggestItem: { fontSize: 12.5, color: "#166534", fontFamily: f, marginBottom: 4, lineHeight: 1.5 },
  errorBox:    { padding: "10px 14px", borderRadius: 6, background: "#fef2f2", border: "1px solid #fecaca", color: "#dc2626", fontSize: 12.5, fontFamily: f },
  successBox:  { padding: "10px 14px", borderRadius: 6, background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#15803d", fontSize: 12.5, fontFamily: f },
  btnRow:      { display: "flex", gap: 10, paddingTop: 4 },
  resetBtn:    { padding: "9px 18px", borderRadius: 6, border: "1px solid #d1d5db", background: "#fff", color: "#374151", fontSize: 13, fontFamily: f, cursor: "pointer", fontWeight: 500 },
  saveBtn:     { flex: 1, padding: "9px 20px", borderRadius: 6, border: "none", background: "linear-gradient(135deg,#2563eb,#1d4ed8)", color: "#fff", fontSize: 13, fontFamily: f, fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, boxShadow: "0 2px 8px rgba(37,99,235,.3)", cursor: "pointer" },
  spinner:     { width: 13, height: 13, borderRadius: "50%", border: "2px solid rgba(255,255,255,.35)", borderTopColor: "#fff", display: "inline-block", animation: "spin .7s linear infinite" },
};