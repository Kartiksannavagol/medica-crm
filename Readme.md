# ⚕️ Medica CRM — AI-First HCP Interaction Logger
### Round 1 Assignment Submission — Task 1

---

## 📁 Project Structure

```
medica-crm/
│
├── frontend/                              ← React + Redux
│   ├── package.json                       ← @reduxjs/toolkit, react-redux
│   └── src/
│       ├── App.js                         ← Redux <Provider> root
│       ├── Pages/
│       │   └── HomePage.jsx               ← Log Interaction Screen layout
│       ├── components/
│       │   ├── InteractionForm.jsx        ← LEFT panel: structured form
│       │   │                                All fields from PDF spec:
│       │   │                                HCP Name, Interaction Type, Date,
│       │   │                                Time, Attendees, Topics Discussed,
│       │   │                                Voice Note, Materials Shared,
│       │   │                                Samples, Sentiment, Outcomes,
│       │   │                                Follow-up Actions, AI Follow-ups
│       │   └── ChatBox.jsx                ← RIGHT panel: AI Assistant chat
│       ├── redux/
│       │   ├── store.js                   ← configureStore
│       │   └── crmSlice.js                ← All actions & reducers
│       └── services/
│           └── api.js                     ← All HTTP calls to FastAPI
│
└── backend/
    ├── .env.example                       ← Copy → .env, add credentials
    ├── requirements.txt
    ├── main.py                            ← FastAPI (4 endpoints)
    ├── db.py                              ← PostgreSQL + SQLAlchemy ORM
    └── langgraph_agent.py                 ← LangGraph agent + 5 tools
```

---

## 🧱 Tech Stack (as per assignment spec)

| Layer       | Technology                              |
|-------------|------------------------------------------|
| Frontend    | React 18 + Redux Toolkit                |
| Backend     | Python FastAPI                           |
| AI Agent    | LangGraph (3-node workflow)              |
| LLM         | Groq API — **gemma2-9b-it**             |
| Alt LLM     | llama-3.3-70b-versatile (summarization) |
| Database    | PostgreSQL via SQLAlchemy                |
| Font        | **Google Inter** (as specified)          |

---

## 🔗 Complete Data Flow

```
┌────────────────────────────────────────────────────────────────┐
│                        FRONTEND                                │
│                                                                │
│  App.js → <Provider store>                                     │
│    └── HomePage.jsx (split layout)                             │
│        ├── InteractionForm.jsx                                 │
│        │   ├── useSelector(s.crm.form)  ← reads Redux state   │
│        │   ├── dispatch(updateForm)     ← writes on input      │
│        │   └── api.logInteraction()  ──────────────────────►  │
│        │                                POST /log-interaction  │
│        └── ChatBox.jsx                                         │
│            ├── useSelector(s.crm.chatMessages)                 │
│            ├── api.sendChatMessage() ─────────────────────►   │
│            │                           POST /ai-chat           │
│            └── dispatch(setAIResponse) ← auto-fills form ✨   │
└───────────────────────────┬────────────────────────────────────┘
                            │ HTTP localhost:8000
┌───────────────────────────▼────────────────────────────────────┐
│                       BACKEND (FastAPI)                        │
│                                                                │
│  POST /ai-chat  ──────► run_agent(message, history)           │
│  POST /log-interaction ─► INSERT → PostgreSQL                  │
│  PUT  /edit-interaction/{id} ─► UPDATE row                    │
│  GET  /interactions ──────► SELECT rows                        │
│                                                                │
│  ── LangGraph Agent ──────────────────────────────────────     │
│                                                                │
│  decide_tool (Groq LLM picks tool)                            │
│      ↓                                                         │
│  execute_tool (runs chosen tool)                               │
│      ↓                                                         │
│  format_output (shapes API response)                           │
│      ↓                                                         │
│  { text, structured, tool_used }                               │
│                                                                │
│  ── 5 Tools ─────────────────────────────────────────────      │
│  1. log_interaction   → entity extraction from free text       │
│  2. edit_interaction  → identify fields to update              │
│  3. summarize         → condense long notes (LLM)              │
│  4. suggest_followup  → smart next-action recommendations      │
│  5. fetch_hcp_history → past interactions for an HCP           │
│                                                                │
│  ── PostgreSQL ───────────────────────────────────────────     │
│  Table: interactions                                           │
│  id | hcp_name | interaction_type | date | time |             │
│  attendees | topics_discussed | materials_shared |            │
│  samples_distributed | sentiment | outcomes | follow_up       │
└────────────────────────────────────────────────────────────────┘
```

---

## ⚙️ Setup & Run

### Prerequisites
- Node.js 18+
- Python 3.10+
- PostgreSQL running locally

### 1. Database
```bash
psql -U postgres
CREATE DATABASE medica_crm;
\q
```

### 2. Backend
```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure credentials
cp .env.example .env
# Edit .env: add GROQ_API_KEY and DATABASE_URL

# Load env and start server
export $(cat .env | xargs)
python main.py
```

> ✅ API runs at **http://localhost:8000**  
> ✅ Interactive docs at **http://localhost:8000/docs**

> 🔑 Get free Groq API key at **https://console.groq.com**

### 3. Frontend
```bash
cd frontend
npm install
npm start
```

> ✅ App runs at **http://localhost:3000**

---

## 🤖 LangGraph Agent — 5 Tools Explained

### Tool 1: `log_interaction`
**Trigger**: User describes a new HCP interaction in natural language  
**What it does**: Uses `gemma2-9b-it` to perform entity extraction — identifies HCP name, interaction type, topics discussed, sentiment, and outcomes. Also auto-generates AI suggested follow-ups.  
**Example**: *"Met Dr. Smith, discussed Product X efficacy, she was positive, shared brochure"* → fills all form fields

### Tool 2: `edit_interaction`
**Trigger**: User wants to modify an existing logged interaction  
**What it does**: Extracts which specific fields to change and their new values. Returns edit instructions that can be passed to `PUT /edit-interaction/{id}`.  
**Example**: *"Change the sentiment for Dr. Patel's meeting to Positive"*

### Tool 3: `summarize`
**Trigger**: User asks for a summary or pastes long notes  
**What it does**: Uses LLM to condense verbose descriptions into 2-3 clear sentences, extracting key points for the Topics Discussed and Outcomes fields. Uses `llama-3.3-70b-versatile` for longer texts.  
**Example**: *"Summarize: [500 word meeting notes]"*

### Tool 4: `suggest_followup`
**Trigger**: User asks for next steps or follow-up recommendations  
**What it does**: Generates 3-4 specific, pharma-context-aware follow-up actions. Considers HCP specialty, discussed products, and meeting sentiment.  
**Example**: *"What should I do after a positive meeting about OncoBright?"*

### Tool 5: `fetch_hcp_history`
**Trigger**: User asks about past interactions with a doctor  
**What it does**: Extracts doctor name from the query, then retrieves last 5 interactions from PostgreSQL. Returns formatted history summary.  
**Example**: *"Show me history for Dr. Rajesh Sharma"*

---

## 🧪 API Testing

```bash
# Health check
curl http://localhost:8000/

# Test AI chat — log_interaction tool
curl -X POST http://localhost:8000/ai-chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Met Dr. Smith today, discussed Cardova 10mg efficacy, she was very positive, shared the Phase III brochure", "history": []}'

# Test AI chat — suggest_followup tool
curl -X POST http://localhost:8000/ai-chat \
  -H "Content-Type: application/json" \
  -d '{"message": "What follow-ups should I do after a positive meeting about OncoBright?", "history": []}'

# Test AI chat — fetch_hcp_history tool
curl -X POST http://localhost:8000/ai-chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Show me past interactions with Dr. Rajesh Sharma", "history": []}'

# Save interaction
curl -X POST http://localhost:8000/log-interaction \
  -H "Content-Type: application/json" \
  -d '{"hcp_name": "Dr. Anjali Mehta", "interaction_type": "Meeting", "date": "2024-04-22", "sentiment": "Positive", "topics_discussed": "Discussed Cardova 10mg"}'

# Fetch all interactions
curl http://localhost:8000/interactions
```

---

## 📋 Redux State Shape

```javascript
{
  crm: {
    form: {
      hcpName, interactionType, date, time,
      attendees, topicsDiscussed,
      materialsShared: [],      // array of { id, name }
      samplesDistributed: [],   // array of { id, name, qty }
      sentiment,                // Positive | Neutral | Negative
      outcomes, followUpActions,
      aiFollowUps: []           // AI-generated suggestions
    },
    chatMessages: [],           // [{ role, text, filledFields, toolUsed }]
    chatLoading:  false,
    formSaving:   false,
    saveSuccess:  false,
    saveError:    null,
  }
}
```

---

## 🎯 Assignment Checklist

- [x] React frontend with Redux state management
- [x] FastAPI Python backend
- [x] LangGraph AI agent
- [x] Groq API with **gemma2-9b-it** model
- [x] PostgreSQL database
- [x] **Google Inter** font
- [x] Log Interaction screen with split layout (form + chat)
- [x] 5 LangGraph tools (log, edit, summarize, suggest_followup, fetch_history)
- [x] AI auto-fills form from chat description
- [x] All PDF form fields implemented
- [x] Clean README with setup instructions