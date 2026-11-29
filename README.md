# ClinicFlow – Stage 1 (frontend prototype)

Voice-first OPD queue prototype for Indian clinics. React + Vite + plain CSS. Fictional data only. No backend.

## Run
```
npm install
npm run dev     # open the printed URL (usually http://localhost:5173)
npm run build   # optional production build check
```

## Structure
- `src/context/ClinicContext.jsx` – shared state, all actions, localStorage persistence, cross-tab sync
- `src/data/seed.js` – fictional doctors and patients
- `src/utils.js` – token generation, waiting time, doctor status, review-keyword list
- `src/pages/` – Reception, Doctor, Admin dashboards
- `src/components/` – Sidebar, shared UI pieces

## Test checklist
1. Reception: submit empty form → validation errors. Fill it in, press **Confirm and generate token** → new token (CF-011) shows and appears in the queue.
2. Search "CF-011", a name, or "fever"; use status/doctor filters; **Clear filters**.
3. Reception: assign a Waiting patient to a doctor from the queue dropdown.
4. Doctor: open that doctor's tab → patient appears. **Accept** → In consultation (doctor becomes Busy). **Mark completed**.
5. Doctor: **Decline** returns patient to Waiting/unassigned. **Request reassignment** shows a note on Reception; reassigning there clears it.
6. Doctor: flagged text (e.g. CF-004) shows "Requires medical staff review." → **Mark reviewed** hides it.
7. Doctor: set availability to Off duty → Accept disabled, Admin counts update.
8. Admin: totals, doctor workload and queue overview update live. Refresh the page – data persists. **Reset sample data** restores the seed.

## Design notes / limits
- No diagnosis or prioritization: queue is ordered by arrival only. The keyword list in `utils.js` only highlights text for human review.
- Symptom field is an ordinary textarea; dictation tools that type into text fields (e.g. Wispr Flow) work. No Wispr API integration.
- State is per-browser (localStorage); other tabs sync via the `storage` event.

## Data safety notes
- Patient IDs use `crypto.randomUUID()`. Tokens (CF-001, CF-002...) are computed from the latest stored patient list at write time, never from stale React state.
- All writes re-read localStorage first and, where the browser supports the Web Locks API (https or localhost), run inside one shared lock so registrations from several tabs are serialised. Registration also verifies that its patient was stored and retries up to 3 times.
- **Limitation:** localStorage itself offers no transactions. Where Web Locks is unavailable (for example plain http on a LAN address), two tabs writing at the exact same instant could still collide; the verify-and-retry step reduces but does not eliminate that risk. A backend (a later stage) is the real fix.
- Registration only reports success (and shows a token) after the write is confirmed in localStorage; if storage is full or blocked it shows an error and issues no token. All user-triggered changes are applied only after the localStorage write succeeds. If browser storage is unavailable, the action is rejected with an error instead of showing a false success.
- State actions enforce their own rules (accept, decline, assign, complete, reassignment and availability), not just the buttons. Rejected actions show feedback.
- State validation checks patient/doctor relationships, timestamps, reassignment metadata, unique IDs/tokens and at most one active consultation per doctor.
- Data from localStorage and other tabs is validated (`src/validate.js`); invalid data is ignored. Unreadable stored data is copied to `clinicflow.v1.invalid-backup` before sample data loads.
- Warning detection is an English-only keyword highlight and is disclosed as such in the UI.
