# Darzi Diary: Build Spec for Antigravity

## 1. Purpose of this document

This file gives Antigravity the full context needed to continue work on **Darzi Diary**, an existing React app. Do not start from scratch. Inspect the existing project first, then make targeted changes only.

## 2. What Darzi Diary is

A multilingual order and customer record app for tailors (darzi). Core features already present in the codebase:

- Customer records (names, details)
- Order creation, with an order description field
- Measurements
- Delivery labels / delivery tracking
- A quick voice note box on the home screen
- A language switcher supporting 11 languages

Stack: React project run with Vite (`npm install`, `npm run dev`). Main logic currently lives in `main.jsx`. A central translation engine and 11 translation dictionaries were added in a previous pass.

## 3. Working rules (strict)

1. **Do not rewrite or repackage the whole codebase.** Make minimal, targeted changes.
2. **Never break customer records, orders, measurements or delivery functionality.** Typing and pasting into every text field must keep working exactly as today.
3. **Do not alter original customer names or dictated transcripts** when translating UI.
4. After each change, list the exact file names and locations changed, and show what was replaced versus kept.
5. Do not invent APIs. Wispr Flow has no JavaScript API or SDK (see section 5).
6. Keep output clean and professional. No emojis in UI copy or docs unless already used by the app.

## 4. Current state and known problems

### 4.1 Voice input (priority 1)

- The user has Wispr Flow installed and will test on **both Android (Chrome) and Windows (Chrome)**.
- Two textareas exist: `darzi-dictation` (home screen quick voice note) and `darzi-order-dictation` (order description). Both are React controlled inputs using `onChange`.
- **Reported bug:** voice does not work. Typing works, dictation does not produce text in the app.
- Earlier work only added labels and instructions about Wispr Flow. There is **no actual in-app voice or microphone functionality**, so nothing in the app itself triggers voice entry.

### 4.2 Translations (priority 2, after voice)

- All 11 languages have dictionaries and a language switcher.
- Coverage is partial. Core navigation, order creation, measurements, customer screens and delivery labels are translated, but some strings still fall back to English or Hindi.
- The user reported "a few mistakes" and wants the gaps closed later, after voice is fixed.
- Languages confirmed in discussion: English, Hindi, Odia, Tamil, Bengali. The other six are defined in the existing dictionaries. Read them from the code and do not assume.

## 5. Facts about Wispr Flow (do not get this wrong)

- Wispr Flow is a **system-level dictation tool**. It inserts text into whichever text field has focus. It is not integrated through the web app.
- Windows: hold the Wispr hotkey (Ctrl + Win by default) and speak. Android: use the Wispr keyboard bubble while a field is focused.
- Therefore, "integration" means making the app's text fields **Wispr-friendly**, and separately providing an **in-app voice fallback** that works without Wispr.

## 6. Tasks

### Task A: Diagnose why Wispr Flow does not insert text

1. Add a temporary plain `<textarea>` (uncontrolled, no handlers) on a test route or at the bottom of the home screen. Ask the user to dictate into it on Windows and Android.
   - If it works there, the problem is in the app's text fields. Continue to step 2.
   - If it fails there too, the issue is Wispr setup or permissions on the device, not the code. Report this clearly and move to Task B.
2. Audit `darzi-dictation` and `darzi-order-dictation` for anything that blocks externally inserted text:
   - `readOnly`, `disabled`, or `inputMode="none"`
   - `onKeyDown` / `onBeforeInput` / `onPaste` handlers that call `preventDefault()`
   - `onChange` logic that transforms, trims, debounces or resets the value, causing dictated text to be overwritten by stale state
   - Re-mounting of the textarea on every render (unstable `key`, component defined inside another component)
   - Wrong `autoComplete`, `autoCorrect`, `spellCheck` settings that interfere on Android
   - Missing handling of IME composition events (`onCompositionStart` / `onCompositionEnd`) for Indic scripts
3. Fix only what the audit finds. Keep the fields as standard controlled textareas with a simple `value` + `onChange`.
4. Remove the temporary test textarea when done.

### Task B: Add an in-app voice input button (works without Wispr)

Add a small reusable `VoiceInputButton` component placed beside both textareas.

Requirements:

- Use the browser Web Speech API (`window.SpeechRecognition || window.webkitSpeechRecognition`).
- Set `recognition.lang` from the currently selected app language. Suggested mapping, to be verified against Chrome support:
  - English `en-IN`, Hindi `hi-IN`, Bengali `bn-IN`, Tamil `ta-IN`, Odia `or-IN`, and the matching BCP-47 `-IN` codes for the other languages.
- Behavior:
  - Tap to start, tap again to stop. Show a clear listening state.
  - Use interim results for live preview, and append the final transcript at the cursor position. **Never overwrite existing text.**
  - Call the existing `onChange` path (or the state setter) so the value stays consistent with typing.
- Graceful degradation:
  - If the API is unavailable or the selected language is unsupported (Odia support in Chrome is uncertain), hide or disable the button and show a short hint: "Voice not available for this language here. Use your keyboard's microphone or Wispr Flow."
  - Handle permission denied, no-speech and network errors with a short, translated message.
- Requires HTTPS or `localhost`. Mention this in the final notes.
- Keep a small help line near the field explaining that Wispr Flow also works when the field is focused. Make the text translatable through the existing translation engine.

### Task C: Finish translations

1. Scan every user-facing string in the codebase, including buttons, placeholders, error messages, toasts, empty states, labels, delivery statuses and the new voice messages.
2. Produce a list of strings missing from each of the 11 dictionaries, then fill them in.
3. Remove silent fallback to English or Hindi where a proper translation is possible. If a key is missing, log a development-only console warning with the key and language.
4. Do not translate customer names, dictated transcripts or user-entered data.
5. Ensure the document `lang` attribute and the speech recognition language update when the language changes.
6. Check rendering of Odia, Tamil and Bengali scripts (font availability, line height, no text overflow in buttons and cards).

## 7. Acceptance criteria

- [ ] Typing and pasting still work in every field. Customer, order and measurement data unchanged.
- [ ] Wispr Flow dictation inserts text into both textareas on Windows Chrome and Android Chrome, or the diagnosis clearly shows a device-level cause.
- [ ] In-app mic button works on Chrome (Android and Windows) for at least English and Hindi, and fails gracefully elsewhere.
- [ ] Dictated text is appended, never overwriting existing text.
- [ ] All 11 languages have complete UI coverage with no leftover English or Hindi fallback in normal flows.
- [ ] `npm run dev` and `npm run build` both succeed.

## 8. Testing checklist for the user

Windows (Chrome):
1. Open the app, click the order description box.
2. Hold Ctrl + Win, speak, release. Confirm text appears.
3. Tap the in-app mic, speak, confirm text is appended.

Android (Chrome):
1. Open the app, tap the order description box.
2. Use the Wispr Flow bubble, speak, confirm text appears.
3. Tap the in-app mic, grant microphone permission, speak, confirm text is appended.

Then switch to Odia, Tamil and Bengali and note any screen still showing English or Hindi.

## 9. Deliverable format

For every change, report:
- File name and location
- Code to replace and code to keep
- A one-line reason

Do not return the full project unless explicitly asked.

## 10. Open questions to confirm with the user

- The exact list of the 11 languages (read from the dictionaries; confirm if anything is unclear).
- Whether the app is deployed on HTTPS (needed for the microphone on phones).
- Whether the Wispr Flow Android keyboard is set as active and has microphone and accessibility permissions.
