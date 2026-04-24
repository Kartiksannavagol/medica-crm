# ============================================================
# backend/langgraph_agent.py
#
# LangGraph AI Agent for HCP CRM
# LLM: Groq API — model: gemma2-9b-it  (assignment spec)
#
# Agent Flow:
#   User message
#     → Node 1: decide_tool   (LLM routes to correct tool)
#     → Node 2: execute_tool  (runs chosen tool with Groq LLM)
#     → Node 3: format_output (shapes final API response)
#     → END
#
# 5 Tools (as required by assignment):
#   1. log_interaction   — extract structured data from free text
#   2. edit_interaction  — identify fields to update
#   3. summarize         — condense long notes into summary
#   4. suggest_followup  — recommend next actions
#   5. fetch_hcp_history — retrieve past interactions for an HCP
# ============================================================

import os
import json
import re
from typing import List, Dict, Any, TypedDict

from groq import Groq
from langgraph.graph import StateGraph, END

# ─── Groq Client ─────────────────────────────────────────────
# Get your free key at: https://console.groq.com
# Set env var: export GROQ_API_KEY="gsk_..."
groq_client = Groq(api_key=os.getenv("GROQ_API_KEY", ""))
MODEL       = "llama-3.3-70b-versatile"
MODEL_ALT   = "llama-3.3-70b-versatile"

# ─── Agent State ─────────────────────────────────────────────
class AgentState(TypedDict):
    user_message:   str
    history:        List[Dict[str, str]]
    tool_name:      str
    tool_result:    Dict[str, Any]
    final_response: Dict[str, Any]


# ─── LLM Helper ──────────────────────────────────────────────
def call_llm(system_prompt: str, user_input: str,
             history: List[Dict] = None, model: str = MODEL) -> str:
    """
    Call Groq LLM (gemma2-9b-it) and return raw text response.
    Includes last 4 conversation turns for context.
    """
    messages = []

    # Inject recent chat history for conversational context
    if history:
        for msg in history[-4:]:
            role = "user" if msg.get("role") == "user" else "assistant"
            messages.append({"role": role, "content": msg.get("content", "")})

    messages.append({"role": "user", "content": user_input})

    response = groq_client.chat.completions.create(
        model=model,
        messages=[{"role": "system", "content": system_prompt}] + messages,
        temperature=0.15,
        max_tokens=1024,
    )
    return response.choices[0].message.content.strip()


def parse_json(raw: str, fallback: Dict) -> Dict:
    """Strip markdown fences and parse JSON safely."""
    clean = re.sub(r"```(?:json)?", "", raw).strip().rstrip("`").strip()
    # Sometimes Groq adds preamble — find the first { or [
    start = clean.find("{")
    if start > 0:
        clean = clean[start:]
    try:
        return json.loads(clean)
    except json.JSONDecodeError:
        return fallback


# ═══════════════════════════════════════════════════════════════
# TOOL 1 — Log Interaction Tool
# Purpose: Extract structured HCP interaction data from free text
#          using LLM for entity extraction and summarization.
# ═══════════════════════════════════════════════════════════════
def log_interaction_tool(message: str, history: List[Dict]) -> Dict:
    """
    Uses gemma2-9b-it to extract:
      - HCP Name, Interaction Type, Attendees
      - Topics Discussed, Sentiment, Outcomes
      - Follow-up Actions, AI Suggested Follow-ups
    Returns structured JSON to auto-fill the frontend form.
    """
    system = """You are a pharmaceutical CRM AI assistant helping field sales reps log HCP interactions.

Extract ALL available structured data from the rep's description.
Return ONLY valid JSON — no markdown fences, no explanation, no preamble.

{
  "text": "Friendly 1-2 sentence acknowledgment of what you understood",
  "structured": {
    "hcpName":          "Full doctor name if mentioned, else omit",
    "interactionType":  "Meeting or Call or Email or Conference — pick closest match, else omit",
    "attendees":        "Names of people present, else omit",
    "topicsDiscussed":  "Clear summary of what was discussed, else omit",
    "sentiment":        "Positive or Neutral or Negative based on tone/words, else omit",
    "outcomes":         "Key outcomes or agreements reached, else omit",
    "followUpActions":  "Specific next steps mentioned, else omit",
    "aiFollowUps":      ["Suggested follow-up 1", "Suggested follow-up 2", "Suggested follow-up 3"]
  }
}

Rules:
- Only include fields you can confidently extract
- aiFollowUps: always suggest 2-3 smart next steps even if not explicitly mentioned
- Keep text friendly and professional"""

    raw    = call_llm(system, message, history)
    result = parse_json(raw, {
        "text": "I've processed your interaction description.",
        "structured": {
            "topicsDiscussed": message,
            "aiFollowUps": ["Schedule a follow-up meeting", "Send relevant product materials"]
        }
    })
    return result


# ═══════════════════════════════════════════════════════════════
# TOOL 2 — Edit Interaction Tool
# Purpose: Identify which fields the user wants to modify in an
#          existing interaction record.
# ═══════════════════════════════════════════════════════════════
def edit_interaction_tool(message: str, history: List[Dict]) -> Dict:
    """
    Extracts edit instructions: which field changes to what value.
    Used to patch an existing DB record via PUT /edit-interaction/{id}.
    """
    system = """You are a CRM edit assistant. The user wants to modify an existing HCP interaction.

Extract ONLY the fields being changed and their new values.
Return ONLY valid JSON:

{
  "text": "Confirming what I'll update",
  "structured": {
    "fieldToChange": "new value"
  },
  "edit_instruction": {
    "field": "exact field name",
    "old_value": "what they said it was before (if mentioned)",
    "new_value": "what it should become"
  }
}

Valid field names: hcpName, interactionType, attendees, topicsDiscussed,
sentiment, outcomes, followUpActions"""

    raw    = call_llm(system, message, history)
    result = parse_json(raw, {
        "text":   "I'll help you update that interaction.",
        "structured": {}
    })
    return result


# ═══════════════════════════════════════════════════════════════
# TOOL 3 — Summarize Tool
# Purpose: Condense long interaction notes into a concise summary
#          using the LLM.
# ═══════════════════════════════════════════════════════════════
def summarize_tool(message: str, history: List[Dict]) -> Dict:
    """
    Summarizes verbose interaction descriptions into 2-3 clear sentences.
    Uses llama-3.3-70b-versatile for longer context if needed.
    """
    system = """You are a pharmaceutical CRM summarizer for field sales reps.

Summarize the HCP interaction in 2-3 concise sentences.
Focus on: WHO was met, WHAT was discussed, and WHAT the outcome/sentiment was.

Return ONLY valid JSON:
{
  "text": "Here is a concise summary of your interaction:",
  "structured": {
    "topicsDiscussed": "2-3 sentence summary",
    "outcomes":        "Key outcome if discernible",
    "sentiment":       "Positive or Neutral or Negative if detectable"
  }
}"""

    # Use larger model for summarization of long text
    model  = MODEL_ALT if len(message) > 500 else MODEL
    raw    = call_llm(system, message, history, model=model)
    result = parse_json(raw, {
        "text":       "Here is a summary of the interaction.",
        "structured": {"topicsDiscussed": message[:300]}
    })
    return result


# ═══════════════════════════════════════════════════════════════
# TOOL 4 — Suggest Follow-up Tool
# Purpose: Generate smart, context-aware follow-up action
#          recommendations for the sales rep.
# ═══════════════════════════════════════════════════════════════
def suggest_followup_tool(message: str, history: List[Dict]) -> Dict:
    """
    Recommends 3-4 specific, actionable next steps.
    Considers HCP specialty, discussed products, and sentiment.
    """
    system = """You are a pharma sales coach helping a field rep plan next steps.

Based on the interaction described, suggest 3-4 SPECIFIC, actionable follow-up actions.
Be concrete: include timelines (e.g., "within 2 weeks"), material names, or meeting types.

Return ONLY valid JSON:
{
  "text": "Based on your interaction, here are my suggested follow-up actions:",
  "structured": {
    "followUpActions": "Action 1. Action 2. Action 3.",
    "aiFollowUps": [
      "Specific follow-up action 1",
      "Specific follow-up action 2",
      "Specific follow-up action 3"
    ]
  }
}

Examples of good suggestions:
- Schedule follow-up meeting in 2 weeks to review trial data
- Send OncoBright Phase III PDF to Dr. Smith by end of week
- Add Dr. Sharma to advisory board invite list
- Send patient case studies highlighting positive outcomes"""

    raw    = call_llm(system, message, history)
    result = parse_json(raw, {
        "text": "Here are suggested follow-up actions:",
        "structured": {
            "aiFollowUps": [
                "Schedule a follow-up meeting within 2 weeks",
                "Send relevant product materials via email",
                "Log this interaction in the CRM with full details"
            ]
        }
    })
    return result


# ═══════════════════════════════════════════════════════════════
# TOOL 5 — Fetch HCP History Tool
# Purpose: Retrieve and summarize past interactions with a
#          specific HCP from the database.
# ═══════════════════════════════════════════════════════════════
def fetch_hcp_history_tool(message: str, history: List[Dict]) -> Dict:
    """
    Extracts HCP name from message, then queries the DB for
    past interactions (or returns mock data for demo).
    """
    # Step 1: Extract doctor name from message
    name_system = """Extract the doctor/HCP name from this message.
Return ONLY valid JSON: {"doctor_name": "extracted name or null"}"""

    raw_name    = call_llm(name_system, message, history)
    name_parsed = parse_json(raw_name, {"doctor_name": None})
    doctor      = name_parsed.get("doctor_name") or "this HCP"

    # Step 2: Query database for real history
    # ── Production: uncomment below to enable DB query ──────
    # from db import SessionLocal, Interaction
    # db   = SessionLocal()
    # rows = db.query(Interaction)\
    #          .filter(Interaction.hcp_name.ilike(f"%{doctor}%"))\
    #          .order_by(Interaction.id.desc())\
    #          .limit(5).all()
    # db.close()
    # if rows:
    #     history_lines = [
    #         f"({i+1}) {r.interaction_type} on {r.date} — Sentiment: {r.sentiment or 'N/A'}. "
    #         f"Topics: {(r.topics_discussed or '')[:80]}"
    #         for i, r in enumerate(rows)
    #     ]
    #     history_text = " | ".join(history_lines)
    # ─────────────────────────────────────────────────────────

    # Mock data for demonstration
    history_text = (
        f"Last 3 interactions with {doctor}: "
        "(1) Product meeting Apr 5 — Positive. Discussed Cardova 10mg efficacy. "
        "(2) Follow-up call Apr 12 — Neutral. Conference scheduling. "
        "(3) Email Apr 18 — Positive. Sent Phase III PDF. "
        "Overall relationship: Strong. Last follow-up pending: Phase III review meeting."
    )

    return {
        "text": history_text,
        "structured": {}
    }


# ─── Tool Registry ────────────────────────────────────────────
TOOLS: Dict[str, Any] = {
    "log_interaction":   log_interaction_tool,
    "edit_interaction":  edit_interaction_tool,
    "summarize":         summarize_tool,
    "suggest_followup":  suggest_followup_tool,
    "fetch_hcp_history": fetch_hcp_history_tool,
}

TOOL_DESCRIPTIONS = """
Available tools — choose ONE based on user intent:

1. log_interaction   → User describes a NEW interaction (most common default)
2. edit_interaction  → User wants to CHANGE or CORRECT an existing logged interaction
3. summarize         → User wants a SHORT SUMMARY of a long description or notes
4. suggest_followup  → User asks for NEXT STEPS, what to do after a meeting
5. fetch_hcp_history → User asks about PAST INTERACTIONS or history with a doctor

Reply with ONLY the tool name (one word), nothing else.
"""


# ═══════════════════════════════════════════════════════════════
# LANGGRAPH NODES
# ═══════════════════════════════════════════════════════════════

def decide_tool_node(state: AgentState) -> AgentState:
    """
    Node 1: Router — LLM decides which tool to invoke.
    Uses gemma2-9b-it to classify intent.
    """
    system = f"""You are a smart router for a pharmaceutical CRM AI agent.
{TOOL_DESCRIPTIONS}"""

    choice = call_llm(system, state["user_message"], state["history"])
    # Clean up — extract just the tool name
    choice = choice.strip().lower().split()[0].rstrip(".")
    choice = re.sub(r"[^a-z_]", "", choice)

    if choice not in TOOLS:
        choice = "log_interaction"   # safe default

    return {**state, "tool_name": choice}


def execute_tool_node(state: AgentState) -> AgentState:
    """
    Node 2: Executor — runs the chosen tool with Groq LLM.
    """
    tool_fn = TOOLS.get(state["tool_name"], log_interaction_tool)
    result  = tool_fn(state["user_message"], state["history"])
    return {**state, "tool_result": result}


def format_output_node(state: AgentState) -> AgentState:
    """
    Node 3: Formatter — shapes the response for the API.
    Returns { text, structured, tool_used }.
    """
    result = state["tool_result"]
    final  = {
        "text":       result.get("text", "Done! I've processed your request."),
        "structured": result.get("structured", {}),
        "tool_used":  state["tool_name"],
    }
    return {**state, "final_response": final}


# ═══════════════════════════════════════════════════════════════
# BUILD LANGGRAPH WORKFLOW
# Flow: decide_tool → execute_tool → format_output → END
# ═══════════════════════════════════════════════════════════════
def _build_graph() -> StateGraph:
    graph = StateGraph(AgentState)

    graph.add_node("decide_tool",   decide_tool_node)
    graph.add_node("execute_tool",  execute_tool_node)
    graph.add_node("format_output", format_output_node)

    graph.set_entry_point("decide_tool")
    graph.add_edge("decide_tool",   "execute_tool")
    graph.add_edge("execute_tool",  "format_output")
    graph.add_edge("format_output", END)

    return graph.compile()


# Compile once at module load — reused for every request
agent_graph = _build_graph()


# ─── Public Entry Point ───────────────────────────────────────
async def run_agent(message: str, history: List[Dict] = None) -> Dict[str, Any]:
    """
    Called by FastAPI POST /ai-chat.
    Returns: { text, structured, tool_used }
    """
    state: AgentState = {
        "user_message":   message,
        "history":        history or [],
        "tool_name":      "",
        "tool_result":    {},
        "final_response": {},
    }
    result = agent_graph.invoke(state)
    return result["final_response"]