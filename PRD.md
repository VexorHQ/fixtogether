# FixTogether — PRD (short)
ASL-first housing repair case builder for Deaf tenants and hearing landlords/maintenance teams.
Problem: repair requests need detail, urgency, access windows and a paper trail; phone/voice portals and free-text forms lose nuance and force typing.
Flow: sign (camera/upload) → IRIS 5 recognize-sign → editable structured case (issue, location, since, urgency, access, action) with confidence regions → tenant confirms → case timeline → landlord English reply → produce-sign avatar + original text → tenant confirms appointment / asks clarification.
Must: consent + retention choice, demo mode clearly labelled, real API proxy (key server-side only), cases search/filter/status, export/print, large text/high contrast/reduced motion/keyboard/aria-live.
Won't: claim recognition is perfect, auto-send unconfirmed text, store video by default, replace interpreters/emergency services.
Judging map: Impact 30 repair access+record; Technical 25 recognize+produce, model choice, errors; Innovation 20 structured case not captions; A11y 15 ASL-first confirm-before-send; Demo 10 full loop leak→appointment.
Note: API access opens 16 Dec 2026 08:00 ET; integration code ready, live verification after activation. New-parts declaration must state dates honestly.
