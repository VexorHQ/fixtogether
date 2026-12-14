# FixTogether
ASL-first housing repair case builder. Sign a repair, check the structured draft, track the landlord reply in signed form beside the original text.

## Run
`node server.js` → http://localhost:4173
Real API: `SIGN_SPEAK_API_KEY=... node server.js` (key stays server-side; never commit it).
Without a key, labelled demo mode works and API calls return a clear 503.

## Sign-Speak integration
- `POST /api/recognize` → `https://api.sign-speak.com/recognize-sign`, base64 video, IRIS 5 model selectable (`iris.5.glimpse/glance/view/gaze`), housing hint, sentence regions with timing/confidence.
- `POST /api/produce` → `https://api.sign-speak.com/produce-sign`, English reply, avatar selectable (`v2_subj1/2/3`), mp4 returned to the browser.
- Consent required before recognition; video not stored by FixTogether; unconfirmed drafts are never sent.

## Test
`npm test`

## Honest status
Built as a hackathon prototype. API access opens 16 Dec 2026 08:00 ET; live recognition/production must be verified with the entrant key after activation, and the submission must declare which parts are new in the submission period. Demo transcript is labelled and is not recognition.

## Hosting
- Static demo (labelled demo mode): GitHub Pages from `public/` via the repo `docs/` mirror is not used; Pages serves the `gh-pages` branch containing `public/` contents.
- Live API: deploy the repo root to Vercel (functions in `api/`, static in `public/`) or run `node server.js` anywhere; set `SIGN_SPEAK_API_KEY` in env only. See `API-DEC16.md`.
- Judging map: `JUDGING.md` · Demo script: `DEMO.md`

## v0.3.0
Field provenance panel (signed / edited by you / not stated), sharing packet controls (access/notes/transcript opt-in; copy never sends), reply target by urgency with overdue badge and grounded follow-up draft. Manual edits are never overwritten by re-structuring.

## v0.4.0
Trust & continuity: per-field provenance inside the saved case, reply due date with overdue hours, validated whole-file backup export/import (duplicates skipped, invalid files rejected whole), persisted large-text/contrast, focus-managed navigation, judge checklist. Bug fixes: record-again after camera stop, stale confirmation after re-structuring, default-urgency provenance, stored-ID validation/escaping, quota-safe updates, guarded status transitions with reopen.

## v0.5.0
Consent is per-clip (new recording/upload resets it), discard-video stops camera and revokes the clip, unconfirmed draft autosaves/restores on-device with explicit clear, visit date/time recorded on confirmation, clarification no longer fakes a landlord reply, signed replies never reopen a Done case, search covers notes/transcript/action.

## v0.6.0
User-friendly for Deaf tenants (JarvisAI ranking applied): communication preferences saved once ("contact me by text / do not voice-call me / writing during visit / ASL interpreter") and carried into the landlord message with per-case opt-out; quick-pick chips for common problems and rooms (tap, no typing); visual 4-step case tracker; visit-day card with countdown, checklist, calendar (.ics) download and reschedule message; one-tap tenant replies; landlord-reply key details (day/time/phone) and action-needed flag extracted, never summarised by invention. Audit fixes: sentence regions are keyboard buttons, recording timer no longer spams screen readers, confirming a visit now requires a date/time.

## v1.2.0
Show-card full-screen “I am Deaf — please write or text” with arrival plan (text on arrival, flash lights/visual doorbell, meet outside, service animal, step-free, extra time), flash+vibrate visual alerts, calm motion, easy-tap targets, photo evidence (device-only, file names saved), plain-language summary + read aloud.

## v1.3.0
Mobile app shell: bottom tab bar (New / My cases / Show card / How) with icons, safe-area padding, compact hero on phones, installable PWA prompt, view transitions.

## v1.4.0
Full visual audit (20 screenshots, mobile+desktop, all views/modes): opaque header/tab bar (no text bleed), sticky save removed (was covering fields), panel top-bar clipped, heading focus ring fixed, badges/file inputs/search/how-list/easy-tap tab bar/contrast hero fixed, hero hidden on Cases/How.

## v1.5.0
Visual-bug audit round (JarvisAI ranking + 14 screenshots mobile/desktop, all views): hero now has Start signing / Show my card CTAs on the first screen, accessibility toolbar fully visible (no cut-off pills), steps fit without sideways scroll, quick-pick chips in an even 2-column grid, highlight no longer clips the descender, decorative blob no longer overlaps the API status, case detail scrolls into view when opened, stepper is an even 2×2 grid on phones, scroll margins clear the sticky header.

## v1.6.0
Compact app screens: mobile hero shortened with CTAs first, accessibility toolbar folded behind an Access button, Sign and Check are separate step screens (tapping Build case draft moves to Check), sign panel before contact preferences, attached bottom tab bar, navbar right on desktop and brand centred on mobile.

## v1.7.0
App screens, minimal scroll (JarvisAI ranking): New is a 3-step flow — 1 Sign, 2 Contact, 3 Check & save — one step per phone screen with Back/Continue, answers kept between steps; compact hero without example card on phones; footer hidden on phones; backup/import and judge checklist folded into expandable panels; check-form fields in two columns and quick-pick chips in swipe rows. Scrolling still allowed with large text/zoom.

## v1.9.0
Visual audit fixes (mobile screenshots, all views, before upload): step pills fit without clipping, quick-pick chips in a visible 2-column grid (all SVG icons, no emoji), bottom tab bar attached full-width instead of floating, compact hero, camera guide behind the message, SVG icons on every Access tool. Urgent/Emergency now shows clear next steps (JarvisAI ranking: hazard escalation).

## v2.0.0
Submission loop closed (JarvisAI ranking): saving shows a confirmation card with case reference, status, urgency-based next step and chosen reply method, plus View/Copy actions. Every step has a Watch this step in ASL button (signed instructions via produce-sign beside written text; honest demo fallback). How view gains a 2-minute judge demo path. Icons remain SVG only, no emoji. Visual audit found and fixed: mobile Contact step was blank (stale CSS hid commPrefs on step 2), ASL step buttons duplicated across steps and floated above the step pills.

## v2.1.0
Show card redesigned modern: glass card, logo header, ear-off SVG badge (no emoji), gradient headline, preference rows as pills, full-width close. Contact step blank bug fixed in v2.0 verified live.

## v2.2.0
Camera controls below the frame are two equal full-width columns matching the frame width; camera frame size unchanged.

## v2.4.0
 device share sheet for the sharing packet (copy fallback) and Clear saved information (cases + draft + preferences) in My cases backup.

## v2.5.0
 hierarchy proportions — primary actions larger, secondary slim, columns not equalised.

## v2.6.0
Hierarchy continued (JarvisAI ranking): camera workspace large vs transcript rail slim, form columns 1.5/1, Continue/Save/Share dominant with Back/Clear/Copy slim, search wide vs filter slim — columns are not equalised (same-type tap targets stay even). Case detail gains an actionable next-step strip (who acts, what, by when; reopen if unresolved) and saving now states plainly: saved on this device is not delivered — send the sharing packet.

## v2.7.0
Slim button hierarchy (Junes: buttons were still all large): base 40px, primary 46-50px dominant by width+colour, secondary/ghost/chips/tools 34-40px; Easy tap restores large targets. Tenant entry permission (JarvisAI ranking): enter only while home / contact first / may enter if no reply, optional trusted person — rides in packet, show card and visit card as the tenant's instruction to confirm, never landlord-confirmed.

## v2.8.0
Camera/head frame restored large (340px desktop, 320px mobile — never slimmed); the three step pills (1 Sign / 2 Contact / 3 Check & save) slimmed to 34px with 22px number badges. Easy tap enlarges pills again.

## v2.9.0
Measured mobile proportion audit (390px, every element): step-pill container 52→33px, tab bar 75→~54px, header 66→~48px, checkbox 42→20px, file inputs 58-62→44px, chips 40→36px, inputs 44→40px, panel padding 16→14px, base font 16.5→15px on phones. One scale: camera frame large 320-340px, primary 44-48px, base button 38-40px, secondary/chip 36px, pill/tool 32-34px. Easy tap restores large targets.

## v3.0.0
JarvisAI proportion scale applied: camera frame stays large (330px mobile / 340px desktop, never slimmed), step pills visually slim (28px, 20px number badges), chips 34px, primary 46px dominant over secondary 38px, hero/status/heading sizes reduced. Visual REC badge inside the frame while recording (calm-motion respected) and Retake / discard labelling (JarvisAI Deaf UX: review and retake before sending, visual recording state). Inputs use 16px text to prevent iOS focus zoom. Easy tap restores large targets. Icons SVG only, no emoji.

## v3.0.1
Full E2E audit (50 checks, fake camera): fixed CSP blocking photo-evidence blob previews on the local server, explicit "low confidence" wording on flagged lines, review/retake + consent hint after recording, visible message when a non-video or oversized file is rejected.

## v3.1.0
Full E2E audit 32/32 (Access toggles, demo transcript, draft/provenance, chips SVG, Contact, Show card, save reference, search, detail, camera record, desktop/mobile overflow 0). Fixes: hero spacing, Show card slimmer badge/full-height overlay, calmer tab hierarchy, server health version, cache-bust v3.1.0. Camera frame stays large (334x352 mobile); step pills slim (28-29px).

- v3.3.0: tenant resolution check (Fixed closes, Partly/Not fixed reopens with ready message), sanitized on import.

- v3.4.0: evidence log — tenant adds dated updates (quick tap or own words), saved in timeline, optionally included in sharing packet; sanitized on import.
