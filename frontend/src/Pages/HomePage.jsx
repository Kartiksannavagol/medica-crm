// ============================================================
// Pages/HomePage.jsx — Log Interaction Screen
// Split layout: InteractionForm (left) + ChatBox (right)
// Font: Inter (as per assignment spec)
// ============================================================

import { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import InteractionForm from "../components/InteractionForm";
import ChatBox from "../components/ChatBox";

const f = "'Inter', sans-serif";

export default function HomePage() {
  const form         = useSelector((s) => s.crm.form);
  const chatMessages = useSelector((s) => s.crm.chatMessages);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 860);
  const [tab,      setTab]      = useState("form");

  useEffect(() => {
    const h = () => setIsMobile(window.innerWidth < 860);
    window.addEventListener("resize", h);
    return () => window.removeEventListener("resize", h);
  }, []);

  const filledCount = Object.values(form).filter((v) =>
    Array.isArray(v) ? v.length > 0 : Boolean(v)
  ).length;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');
        @keyframes spin   { to { transform: rotate(360deg); } }
        @keyframes bounce { 0%,80%,100%{transform:translateY(0)} 40%{transform:translateY(-5px)} }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Inter', sans-serif; background: #f3f4f6; }
        ::-webkit-scrollbar { width: 5px; }
        ::-webkit-scrollbar-thumb { background: #d1d5db; border-radius: 4px; }
        select:focus, input:focus, textarea:focus { border-color: #2563eb !important; box-shadow: 0 0 0 3px rgba(37,99,235,.12); }
      `}</style>

      <div style={s.root}>

        {/* ── TOP NAV ── */}
        <nav style={s.nav}>
          <div style={s.navLeft}>
            <div style={s.logo}>⚕️</div>
            <div>
              <div style={s.appName}>Medica CRM</div>
              <div style={s.appSub}>HCP Interaction Management</div>
            </div>
          </div>

          <div style={s.navRight}>
            {/* Progress pill */}
            {filledCount > 0 && (
              <div style={s.progressWrap}>
                <div style={{ ...s.progressBar, width: `${(filledCount / 9) * 100}%` }} />
                <span style={s.progressTxt}>{filledCount}/9 fields</span>
              </div>
            )}
            <div style={s.techBadge}>LangGraph · Groq gemma2-9b-it · FastAPI</div>
          </div>
        </nav>

        {/* ── MOBILE TABS ── */}
        {isMobile && (
          <div style={s.tabs}>
            <button style={{ ...s.tab, ...(tab === "form" ? s.tabOn : {}) }} onClick={() => setTab("form")}>
              📋 Log Interaction
            </button>
            <button style={{ ...s.tab, ...(tab === "chat" ? s.tabOn : {}) }} onClick={() => setTab("chat")}>
              🤖 AI Assistant {chatMessages.length > 0 && `(${chatMessages.length})`}
            </button>
          </div>
        )}

        {/* ── MAIN SPLIT LAYOUT ── */}
        <div style={s.main}>
          {(!isMobile || tab === "form") && (
            <div style={{ ...s.panel, flex: isMobile ? 1 : "0 0 58%" }}>
              <InteractionForm />
            </div>
          )}
          {(!isMobile || tab === "chat") && (
            <div style={{ ...s.panel, flex: 1 }}>
              <ChatBox />
            </div>
          )}
        </div>

      </div>
    </>
  );
}

const s = {
  root:        { height: "100vh", display: "flex", flexDirection: "column", background: "#f3f4f6", fontFamily: f, overflow: "hidden" },
  nav:         { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 24px", background: "#fff", borderBottom: "1px solid #e5e7eb", boxShadow: "0 1px 4px rgba(0,0,0,.04)", flexShrink: 0 },
  navLeft:     { display: "flex", alignItems: "center", gap: 10 },
  logo:        { width: 38, height: 38, borderRadius: 10, background: "linear-gradient(135deg,#2563eb,#1d4ed8)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 },
  appName:     { fontSize: 16, fontWeight: 700, color: "#111827", fontFamily: f },
  appSub:      { fontSize: 11, color: "#9ca3af", fontFamily: f },
  navRight:    { display: "flex", alignItems: "center", gap: 12 },
  progressWrap:{ width: 110, height: 20, borderRadius: 20, background: "#dbeafe", position: "relative", overflow: "hidden", display: "flex", alignItems: "center" },
  progressBar: { position: "absolute", left: 0, top: 0, height: "100%", background: "linear-gradient(90deg,#3b82f6,#1d4ed8)", borderRadius: 20, transition: "width .3s" },
  progressTxt: { position: "relative", zIndex: 1, fontSize: 10.5, fontWeight: 600, color: "#1d4ed8", width: "100%", textAlign: "center", fontFamily: f },
  techBadge:   { padding: "4px 12px", borderRadius: 20, background: "#eff6ff", border: "1px solid #bfdbfe", color: "#2563eb", fontSize: 10.5, fontWeight: 600, fontFamily: f },
  tabs:        { display: "flex", padding: "8px 16px", gap: 8, background: "#fff", borderBottom: "1px solid #e5e7eb" },
  tab:         { flex: 1, padding: "8px", borderRadius: 6, border: "1px solid #e5e7eb", background: "#f9fafb", color: "#6b7280", fontSize: 13, fontFamily: f, cursor: "pointer", fontWeight: 500 },
  tabOn:       { background: "#eff6ff", borderColor: "#93c5fd", color: "#1d4ed8", fontWeight: 600 },
  main:        { flex: 1, display: "flex", padding: "16px 20px", gap: 16, minHeight: 0, overflow: "hidden" },
  panel:       { display: "flex", flexDirection: "column", borderRadius: 10, overflow: "hidden", boxShadow: "0 1px 8px rgba(0,0,0,.06),0 0 0 1px rgba(0,0,0,.03)", minWidth: 0 },
};