// ============================================================
// redux/crmSlice.js  — All CRM state, actions & reducers
// Redux Toolkit (as required by assignment spec)
// ============================================================

import { createSlice } from "@reduxjs/toolkit";

const initialFormState = {
  hcpName:            "",   // HCP Name (search/select)
  interactionType:    "",   // Meeting | Call | Email | Conference
  date:               "",   // Date
  time:               "",   // Time
  attendees:          "",   // Attendees
  topicsDiscussed:    "",   // Topics Discussed
  materialsShared:    [],   // Materials Shared (array of { id, name })
  samplesDistributed: [],   // Samples Distributed (array of { id, name, qty })
  sentiment:          "Neutral",  // Positive | Neutral | Negative
  outcomes:           "",   // Outcomes / agreements
  followUpActions:    "",   // Follow-up Actions
  aiFollowUps:        [],   // AI Suggested Follow-ups (read-only, from AI)
};

const crmSlice = createSlice({
  name: "crm",
  initialState: {
    form:          initialFormState,
    chatMessages:  [],        // [{ role, text, filledFields, toolUsed }]
    chatLoading:   false,
    formSaving:    false,
    saveSuccess:   false,
    saveError:     null,
    interactions:  [],        // fetched list from backend
  },
  reducers: {
    // ── Form field updates ────────────────────────────────────
    updateForm(state, { payload: { field, value } }) {
      state.form[field] = value;
      state.saveSuccess = false;
      state.saveError   = null;
    },

    // ── Merge AI-extracted structured data into form ──────────
    setAIResponse(state, { payload }) {
      // payload is the `structured` object from /ai-chat
      const map = {
        hcpName:            payload.hcpName,
        interactionType:    payload.interactionType,
        attendees:          payload.attendees,
        topicsDiscussed:    payload.topicsDiscussed,
        sentiment:          payload.sentiment,
        outcomes:           payload.outcomes,
        followUpActions:    payload.followUpActions,
        aiFollowUps:        payload.aiFollowUps,
      };
      Object.keys(map).forEach((k) => {
        if (map[k] !== undefined && map[k] !== null) {
          state.form[k] = map[k];
        }
      });
    },

    // ── Reset form ────────────────────────────────────────────
    resetForm(state) {
      state.form        = initialFormState;
      state.saveSuccess = false;
      state.saveError   = null;
    },

    // ── Chat ─────────────────────────────────────────────────
    addMessage(state, { payload }) {
      state.chatMessages.push(payload);
    },
    setChatLoading(state, { payload }) {
      state.chatLoading = payload;
    },

    // ── Form save status ──────────────────────────────────────
    setFormSaving(state, { payload }) {
      state.formSaving = payload;
    },
    setSaveSuccess(state, { payload }) {
      state.saveSuccess = payload;
      state.saveError   = null;
    },
    setSaveError(state, { payload }) {
      state.saveError   = payload;
      state.saveSuccess = false;
    },

    // ── Fetched interactions list ─────────────────────────────
    setInteractions(state, { payload }) {
      state.interactions = payload;
    },
  },
});

export const {
  updateForm, setAIResponse, resetForm,
  addMessage, setChatLoading,
  setFormSaving, setSaveSuccess, setSaveError,
  setInteractions,
} = crmSlice.actions;

export default crmSlice.reducer;