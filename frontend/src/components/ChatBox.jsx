// ============================================================
// components/ChatBox.jsx
// AI Assistant panel — right side of the PDF screenshot
// "Log interaction via chat" with tool badge display
// Font: Inter (as per assignment spec)
// ============================================================

import { useState, useEffect, useRef } from "react";
import { useSelector, useDispatch } from "react-redux";
import { addMessage, setChatLoading, setAIResponse } from "../redux/crmSlice";
import { sendChatMessage } from "../services/api";

const FIELD_LABELS = {
  hcpName: "HCP Name", interactionType: "Type", attendees: "Attendees",
  topicsDiscussed: "Topics", sentiment: "Sentiment", outcomes: "Outcomes",
  followUpActions: "Follow-up", aiFollowUps: "AI Follow-ups",
};

// Suggestion chips shown in empty state (from PDF screenshot style)
const SUGGESTIONS = [
  "Met Dr. Smith, discussed Product X efficacy, positive sentiment, shared brochure",
  "Call with Dr. Patel about OncoBright dosage — he seemed neutral",
  "What follow-ups should I do after a positive meeting?",
  "Summarize: long meeting with Dr. Nair re: clinical trial outcomes",
  "Show history for Dr. Rajesh Sharma",
];

const TOOL_LABELS = {
  log_interaction:   "🔧 Log Interaction Tool",
  edit_interaction:  "✏️ Edit Interaction Tool",
  summarize:         "📝 Summarize Tool",
  suggest_followup:  "💡 Suggest Follow-up Tool",
  fetch_hcp_history: "📂 HCP History Tool",
};

function TypingDots() {
  return (
    <div style={s.typingBubble}>
      {[0, 0.2, 0.4].map((d, i) => (
        <span key={i} style={{ ...s.dot, animationDelay: `${d}s` }} />
      ))}
    </div>
  );
}

export default function ChatBox() {
  const dispatch = useDispatch();
  const { chatMessages, chatLoading } = useSelector((st) => st.crm);
  const [input, setInput] = useState("");
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, chatLoading]);

  const send = async (text) => {
    const msg = (text || input).trim();
    if (!msg || chatLoading) return;
    setInput("");

    dispatch(addMessage({ role: "user", text: msg }));
    dispatch(setChatLoading(true));

    try {
      const history = chatMessages.map((m) => ({
        role:    m.role === "ai" ? "assistant" : "user",
        content: m.text,
      }));
      const result = await sendChatMessage(msg, history);

      dispatch(addMessage({
        role:        "ai",
        text:        result.text,
        filledFields: result.structured ? Object.keys(result.structured).filter(k => result.structured[k]) : [],
        toolUsed:    result.tool_used,
      }));

      if (result.structured && Object.keys(result.structured).length > 0) {
        dispatch(setAIResponse(result.structured));
      }
    } catch (err) {
      dispatch(addMessage({
        role: "ai",
        text: `⚠️ Could not reach backend: ${err.message}. Ensure FastAPI is running on localhost:8000.`,
        filledFields: [],
      }));
    } finally {
      dispatch(setChatLoading(false));
    }
  };

  const onKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  };

  return (
    <div style={s.wrap}>
      {/* Header — matches "AI Assistant / Log interaction via chat" from PDF */}
      <div style={s.header}>
        <div style={s.aiDot} />
        <div>
          <div style={s.title}>🤖 AI Assistant</div>
          <div style={s.sub}>Log interaction via chat</div>
        </div>
        <div style={s.online} title="Connected">●</div>
      </div>

      {/* Messages */}
      <div style={s.messages}>
        {chatMessages.length === 0 ? (
          <div style={s.empty}>
            <div style={s.emptyIconWrap}>🧠</div>
            <p style={s.emptyTitle}>Describe an interaction</p>
            <p style={s.emptySub}>
              e.g. "Met Dr. Smith, discussed Product X efficacy,
              positive sentiment, shared brochure" or ask for help.
            </p>
            <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 7 }}>
              {SUGGESTIONS.map((sg, i) => (
                <button key={i} style={s.chip} onClick={() => send(sg)}>
                  💬 {sg}
                </button>
              ))}
            </div>
          </div>
        ) : (
          chatMessages.map((msg, i) => (
            <div key={i} style={{ ...s.msgRow, justifyContent: msg.role === "user" ? "flex-end" : "flex-start" }}>
              {msg.role === "ai" && <div style={s.aiAvatar}>🤖</div>}
              <div style={{ ...s.bubble, ...(msg.role === "ai" ? s.aiBubble : s.userBubble) }}>
                <div style={{ ...s.bubbleText, color: msg.role === "ai" ? "#111827" : "#fff" }}>
                  {msg.text}
                </div>
                {/* Tool badge */}
                {msg.role === "ai" && msg.toolUsed && (
                  <div style={s.toolBadge}>
                    {TOOL_LABELS[msg.toolUsed] || msg.toolUsed}
                  </div>
                )}
                {/* Auto-filled fields */}
                {msg.role === "ai" && msg.filledFields?.length > 0 && (
                  <div style={s.filledRow}>
                    <span style={s.filledLabel}>Form updated:</span>
                    {msg.filledFields.map((f) => (
                      <span key={f} style={s.fieldTag}>{FIELD_LABELS[f] || f}</span>
                    ))}
                  </div>
                )}
              </div>
              {msg.role === "user" && <div style={s.userAvatar}>👤</div>}
            </div>
          ))
        )}

        {chatLoading && (
          <div style={{ ...s.msgRow, justifyContent: "flex-start" }}>
            <div style={s.aiAvatar}>🤖</div>
            <TypingDots />
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Input — "Describe interaction..." + Log button from PDF */}
      <div style={s.inputArea}>
        <div style={s.inputRow}>
          <textarea
            rows={2}
            style={s.chatInput}
            placeholder="Describe interaction..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKey}
          />
          <button
            style={{ ...s.logBtn, cursor: chatLoading ? "wait" : "pointer" }}
            onClick={() => send()}
            disabled={chatLoading}
          >
            {chatLoading ? "…" : "⚡ Log"}
          </button>
        </div>
        <div style={s.hint}>Press Enter to send · Shift+Enter for new line</div>
      </div>
    </div>
  );
}

// ─── STYLES — Inter font ──────────────────────────────────────
const f = "'Inter', sans-serif";
const s = {
  wrap:       { height: "100%", display: "flex", flexDirection: "column", background: "#f8fafc", fontFamily: f },
  header:     { display: "flex", alignItems: "center", gap: 10, padding: "14px 20px 12px", borderBottom: "1px solid #e5e7eb", background: "#fff", flexShrink: 0 },
  aiDot:      { width: 36, height: 36, borderRadius: 10, background: "linear-gradient(135deg,#dbeafe,#bfdbfe)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  title:      { fontSize: 14, fontWeight: 700, color: "#111827", fontFamily: f },
  sub:        { fontSize: 11.5, color: "#6b7280", fontFamily: f },
  online:     { marginLeft: "auto", color: "#22c55e", fontSize: 14, fontWeight: 700 },
  messages:   { flex: 1, overflowY: "auto", padding: "16px 16px 8px", display: "flex", flexDirection: "column", gap: 12 },
  empty:      { display: "flex", flexDirection: "column", alignItems: "center", padding: "20px 4px", flex: 1 },
  emptyIconWrap: { width: 56, height: 56, borderRadius: 16, background: "linear-gradient(135deg,#eff6ff,#dbeafe)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, marginBottom: 12 },
  emptyTitle: { fontSize: 13.5, fontWeight: 700, color: "#374151", margin: "0 0 6px", fontFamily: f },
  emptySub:   { fontSize: 12, color: "#9ca3af", margin: "0 0 16px", textAlign: "center", lineHeight: 1.5, fontFamily: f, fontStyle: "italic" },
  chip:       { padding: "8px 12px", borderRadius: 7, border: "1px solid #e5e7eb", background: "#fff", color: "#374151", fontSize: 12, fontFamily: f, cursor: "pointer", textAlign: "left", lineHeight: 1.4 },
  msgRow:     { display: "flex", alignItems: "flex-end", gap: 8 },
  aiAvatar:   { width: 28, height: 28, borderRadius: "50%", background: "linear-gradient(135deg,#dbeafe,#bfdbfe)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, flexShrink: 0 },
  userAvatar: { width: 28, height: 28, borderRadius: "50%", background: "#2563eb", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, flexShrink: 0 },
  bubble:     { maxWidth: "78%", padding: "9px 13px", borderRadius: 12, display: "flex", flexDirection: "column", gap: 5 },
  aiBubble:   { background: "#fff", border: "1px solid #e5e7eb", borderBottomLeftRadius: 3, boxShadow: "0 1px 3px rgba(0,0,0,.06)" },
  userBubble: { background: "linear-gradient(135deg,#2563eb,#1d4ed8)", borderBottomRightRadius: 3, boxShadow: "0 2px 8px rgba(37,99,235,.25)" },
  bubbleText: { fontSize: 13, lineHeight: 1.55, fontFamily: f },
  toolBadge:  { fontSize: 10.5, color: "#6b7280", fontFamily: f, paddingTop: 3, borderTop: "1px solid #f3f4f6", marginTop: 3 },
  filledRow:  { display: "flex", flexWrap: "wrap", gap: 4, paddingTop: 5, borderTop: "1px solid #f3f4f6", marginTop: 3, alignItems: "center" },
  filledLabel:{ fontSize: 10, color: "#9ca3af", fontFamily: f },
  fieldTag:   { padding: "1px 7px", borderRadius: 20, background: "#eff6ff", border: "1px solid #bfdbfe", color: "#2563eb", fontSize: 10.5, fontFamily: f, fontWeight: 500 },
  typingBubble:{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px 12px 12px 3px", padding: "11px 15px", boxShadow: "0 1px 3px rgba(0,0,0,.06)", display: "flex", gap: 4, alignItems: "center" },
  dot:        { width: 6, height: 6, borderRadius: "50%", background: "#93c5fd", display: "inline-block", animation: "bounce .9s ease-in-out infinite" },
  inputArea:  { padding: "10px 16px 14px", borderTop: "1px solid #e5e7eb", background: "#fff" },
  inputRow:   { display: "flex", gap: 8, alignItems: "flex-end" },
  chatInput:  { flex: 1, padding: "9px 12px", borderRadius: 8, border: "1px solid #d1d5db", fontSize: 13, fontFamily: f, resize: "none", outline: "none", color: "#111827", lineHeight: 1.5 },
  logBtn:     { padding: "9px 16px", borderRadius: 8, border: "none", background: "linear-gradient(135deg,#2563eb,#1d4ed8)", color: "#fff", fontSize: 13, fontFamily: f, fontWeight: 600, whiteSpace: "nowrap", boxShadow: "0 2px 6px rgba(37,99,235,.3)" },
  hint:       { fontSize: 10.5, color: "#9ca3af", fontFamily: f, marginTop: 6, textAlign: "center" },
};