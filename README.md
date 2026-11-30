# Darzi Diary

**A voice-first measurement and alteration notebook for tailors,
boutique owners, and clothing-store fitting staff across India.**

Darzi Diary is a mobile-first React prototype designed to make customer
measurements, tailoring orders, and delivery tracking easier to manage.
The interface is designed for Chrome on basic Android phones as well as
desktop browsers.

Deployed at: https://darzidiary-phi.vercel.app/

## Project status

This is an actively developed prototype. Customer creation and typed
order entry are working. Multilingual UI translation and voice dictation
are being improved incrementally.

> **Wispr Flow note:** Darzi Diary does not currently contain a direct
> Wispr Flow API/SDK integration. Wispr Flow is intended to dictate into
> the focused text field using its own desktop or Android app/keyboard
> workflow. If dictation does not insert text, troubleshoot Wispr Flow
> permissions, shortcuts, keyboard/focus behaviour, and browser
> compatibility before adding application-side code. No separate
> speech-recognition engine is included.

## Features

-   Create and manage customer profiles.
-   Add multiple orders to each customer.
-   Capture garment details, measurements, units, fitting preferences,
    and delivery dates.
-   Review and edit extracted measurement fields before saving.
-   Preserve the original dictated/typed transcript for reference.
-   Store a separate measurement snapshot on every order.
-   View previous customer measurements and order history.
-   Track order statuses: Pending, In Progress, Ready, and Delivered.
-   View today's and upcoming deliveries.
-   Prepare a WhatsApp delivery update for review before opening
    WhatsApp.
-   Select from 11 language options: Hindi, Odia, Bengali, Tamil,
    Telugu, Marathi, Gujarati, Punjabi, Kannada, Malayalam, and English.
-   Use browser text-to-speech where supported by the device and
    installed voices.
-   Persist customer and order records in browser `localStorage`.

## Technology

-   React
-   Vite
-   JavaScript
-   CSS
-   `lucide-react` icons
-   Browser `localStorage`
-   Browser Speech Synthesis API for read-aloud support

## Getting started

### Requirements

-   Node.js 18 or later
-   npm
-   Chrome or another modern browser

### Install and run

1.  Clone or download the project.

2.  Open a terminal in the project directory.

3.  Install dependencies:

    ``` bash
    npm install
    ```

4.  Start the development server:

    ``` bash
    npm run dev
    ```

5.  Open the local URL printed by Vite, usually `http://localhost:5173`.

### Production build

``` bash
npm run build
```

To preview the production build locally:

``` bash
npm run preview
```

## Using Wispr Flow with Darzi Diary

Wispr Flow operates at the device level. It inserts dictated text into
the currently focused input; Darzi Diary receives that text through the
normal textarea `onChange` handler.

### Windows

1.  Open Darzi Diary in Chrome.
2.  Click inside the order description text area.
3.  Start Wispr Flow using the shortcut configured in Wispr Flow.
4.  Dictate the order and finish dictation.
5.  Check that the text has appeared in the field before selecting
    **Extract details**.

### Android

1.  Open Darzi Diary in Chrome.
2.  Tap the order description field to focus it and open the keyboard.
3.  Activate Wispr Flow using its supported Android keyboard or
    floating-bubble workflow.
4.  Dictate the order.
5.  Check that the text appears in the field before continuing.

### If dictation does not appear

-   Confirm Wispr Flow works in another text field, such as Notes or a
    messaging app.
-   Confirm the Darzi Diary textarea is focused before starting
    dictation.
-   Check Wispr Flow microphone, keyboard, overlay, and accessibility
    permissions as applicable to the device.
-   Check the shortcut and input method configured in Wispr Flow.
-   Try the other order-entry textarea in Darzi Diary.
-   Reload the page and try again.
-   Use typing or paste as a fallback.

**Important:** A microphone icon, textarea ID, or label in the interface
does not itself launch Wispr Flow. The app currently relies on Wispr
Flow's own device-level interaction. Direct app-to-app activation should
only be added if Wispr Flow provides a supported integration mechanism
for the target platform.

## Project structure

``` text
darzi-diary/
├── index.html
├── package.json
├── README.md
└── src/
    ├── main.jsx       # Main React application and screens
    ├── config.js      # Language options, prompts, tailoring terms and defaults
    ├── i18n.jsx       # UI phrase translations and translation wrapper
    └── styles.css     # Responsive mobile-first styling
```

## Configuration and localization

-   Language options and tailoring vocabulary are configured in
    `src/config.js`.
-   UI translation phrases are maintained in `src/i18n.jsx`.
-   The current translation dictionary is a first-pass phrasebook. Any
    phrase without a matching translation may fall back to its source
    text.
-   Customer names, original transcripts, and fitting notes should
    remain unchanged when the interface language changes.
-   Text-to-speech availability and voice quality depend on the browser,
    operating system, and installed language voices.

When adding another language: 1. Add its language option and locale code
to `src/config.js`. 2. Add the corresponding translation column/entries
in `src/i18n.jsx`. 3. Test every screen and form in that language. 4.
Check native script rendering and text-to-speech on Android and desktop.

## Data storage

Customer and order data is stored in the browser's `localStorage` under
the key:

``` text
darzi-diary-v1
```

This means: - Data remains available after refreshing the page in the
same browser profile. - Data is local to the device and browser
profile. - Clearing browser storage can delete the records. - Data is
not automatically synchronized between Android and desktop. - The
prototype does not currently provide cloud backup, authentication,
encryption-at-rest, or multi-user synchronization.

Do not use real customer personal information for production work until
appropriate security, privacy, backup, and access controls are
implemented.

## Current limitations / work in progress

-   Wispr Flow voice dictation has not yet been verified end-to-end in
    Darzi Diary on both Windows and Android.
-   There is no direct Wispr Flow API integration.
-   The current order parser is a lightweight prototype and does not
    reliably understand every Indian language or mixed-language
    utterance.
-   The language selector exists, but complete translation coverage and
    native-speaker review are still needed.
-   Spoken date parsing and number normalization need broader
    multilingual testing.
-   Cloud sync, export/backup, user accounts, and multi-staff access are
    not implemented.
-   Browser text-to-speech may not have a voice for every supported
    language.

## Suggested testing journey

1.  Add a new customer.
2.  Create an order for that customer using typed text.
3.  Enter garment, measurements, unit, alteration notes, and delivery
    date.
4.  Review and correct an individual measurement.
5.  Confirm and save the order.
6.  Open the customer profile and check the saved measurement snapshot.
7.  Create another order with a changed measurement and verify the older
    order remains unchanged.
8.  Update the order status and delivery date.
9.  Open the delivery dashboard.
10. Test Wispr Flow dictation in both order-entry fields on Windows and
    Android.
11. Refresh the browser and confirm customer/order data remains
    available.

## Contribution and development approach

Make focused changes to the relevant files rather than rewriting the
whole application. Preserve working customer creation, order snapshots,
and local persistence when modifying voice input or localization.

------------------------------------------------------------------------

**Darzi Diary --- Making tailoring records as easy as a conversation.**
