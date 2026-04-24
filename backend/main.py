# ============================================================
# backend/main.py — FastAPI Application
#
# Endpoints:
#   GET  /                       — Health check
#   POST /ai-chat                — LangGraph agent chat
#   POST /log-interaction        — Save to PostgreSQL
#   PUT  /edit-interaction/{id}  — Update existing record
#   GET  /interactions           — Fetch all / filter by HCP
# ============================================================

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
import uvicorn

from db import engine, Base, SessionLocal, Interaction
from langgraph_agent import run_agent

# ─── App Init ────────────────────────────────────────────────
app = FastAPI(
    title="Medica CRM — HCP Interaction API",
    description="AI-First CRM backend using LangGraph + Groq (gemma2-9b-it) + PostgreSQL",
    version="1.0.0",
)

# ─── CORS ────────────────────────────────────────────────────
# Allow React dev server (localhost:3000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Create DB Tables ─────────────────────────────────────────
Base.metadata.create_all(bind=engine)


# ─── Request Schemas ─────────────────────────────────────────
class HistoryMsg(BaseModel):
    role:    str       # "user" | "assistant"
    content: str

class AIChatRequest(BaseModel):
    message: str
    history: Optional[List[HistoryMsg]] = []

class LogRequest(BaseModel):
    hcp_name:            str
    interaction_type:    str
    date:                Optional[str] = None
    time:                Optional[str] = None
    attendees:           Optional[str] = None
    topics_discussed:    Optional[str] = None
    materials_shared:    Optional[str] = None     # JSON string
    samples_distributed: Optional[str] = None     # JSON string
    sentiment:           Optional[str] = None
    outcomes:            Optional[str] = None
    follow_up:           Optional[str] = None

class EditRequest(BaseModel):
    hcp_name:            Optional[str] = None
    interaction_type:    Optional[str] = None
    date:                Optional[str] = None
    time:                Optional[str] = None
    attendees:           Optional[str] = None
    topics_discussed:    Optional[str] = None
    materials_shared:    Optional[str] = None
    samples_distributed: Optional[str] = None
    sentiment:           Optional[str] = None
    outcomes:            Optional[str] = None
    follow_up:           Optional[str] = None


# ─── Routes ──────────────────────────────────────────────────

@app.get("/", tags=["Health"])
def health_check():
    """Health check — confirms API is running."""
    return {
        "status":  "ok",
        "service": "Medica CRM API",
        "model":   "gemma2-9b-it (Groq)",
        "agent":   "LangGraph",
    }


@app.post("/ai-chat", tags=["AI Agent"])
async def ai_chat(req: AIChatRequest):
    """
    Sends user message through the LangGraph agent.

    Agent flow:
      decide_tool → execute_tool → format_output

    5 tools available:
      log_interaction | edit_interaction | summarize |
      suggest_followup | fetch_hcp_history

    Returns:
      { text: str, structured: dict, tool_used: str }
    """
    try:
        history = [{"role": m.role, "content": m.content} for m in req.history]
        result  = await run_agent(req.message, history)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Agent error: {str(e)}")


@app.post("/log-interaction", tags=["Interactions"])
def log_interaction(data: LogRequest):
    """
    Save a new HCP interaction to PostgreSQL.

    Called by frontend Save button after form fill
    (manual or AI auto-fill).

    Returns: { id, message }
    """
    db = SessionLocal()
    try:
        row = Interaction(
            hcp_name            = data.hcp_name,
            interaction_type    = data.interaction_type,
            date                = data.date,
            time                = data.time,
            attendees           = data.attendees,
            topics_discussed    = data.topics_discussed,
            materials_shared    = data.materials_shared,
            samples_distributed = data.samples_distributed,
            sentiment           = data.sentiment,
            outcomes            = data.outcomes,
            follow_up           = data.follow_up,
        )
        db.add(row)
        db.commit()
        db.refresh(row)
        return {"id": row.id, "message": "Interaction logged successfully"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        db.close()


@app.put("/edit-interaction/{interaction_id}", tags=["Interactions"])
def edit_interaction(interaction_id: int, data: EditRequest):
    """
    Update specific fields of an existing interaction.
    Used by EditInteractionTool and manual edits.
    """
    db = SessionLocal()
    try:
        row = db.query(Interaction).filter(Interaction.id == interaction_id).first()
        if not row:
            raise HTTPException(status_code=404, detail="Interaction not found")

        updates = data.dict(exclude_unset=True)
        for field, value in updates.items():
            setattr(row, field, value)

        db.commit()
        db.refresh(row)
        return {"id": row.id, "message": "Interaction updated successfully", "data": row.to_dict()}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    finally:
        db.close()


@app.get("/interactions", tags=["Interactions"])
def get_interactions(hcp_name: Optional[str] = None, limit: int = 50):
    """
    Fetch all interactions, newest first.
    Optional filter: ?hcp_name=Dr.+Sharma
    """
    db = SessionLocal()
    try:
        q = db.query(Interaction)
        if hcp_name:
            q = q.filter(Interaction.hcp_name.ilike(f"%{hcp_name}%"))
        rows = q.order_by(Interaction.id.desc()).limit(limit).all()
        return [r.to_dict() for r in rows]
    finally:
        db.close()


# ─── Entry Point ─────────────────────────────────────────────
if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)