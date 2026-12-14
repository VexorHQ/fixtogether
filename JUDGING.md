# Judging map — IRIS 5 (Impact 30 · Technical 25 · Innovation 20 · Accessibility/UX 15 · Demo 10)

- Impact: Deaf tenants report repairs in ASL instead of voice portals; structured case + written landlord message creates a paper trail; unknowns stay explicit ("not stated — please ask me") instead of invented detail.
- Technical: real server-side proxy to `recognize-sign` (4 IRIS 5 models, housing hint, region timing/confidence, low-confidence flagged) and `produce-sign` (avatar + original text); key server-only; contract tested against a mock upstream (`test/proxy-mock.js`) before key activation; honest 503/demo labelling without a key.
- Innovation: not captions — a confirm-before-send repair case with timeline, grounded landlord message, signed reply, clarification loop, export/print record.
- Accessibility/UX: ASL-first flow, consent before recognition, video not stored by FixTogether, large text, contrast, keyboard focus, skip link, aria-live, reduced motion, mobile layout, emergency guidance.
- Demo: labelled demo transcript runs the full loop in under a minute; live API demo after 16 Dec activation.

Honest limits: recognition can err (names/numbers), no Deaf user testing yet, cases are localStorage on one device, landlord sending is copy-and-send through the tenant's usual channel, not a replacement for interpreters or emergency services.

- v0.3.0: per-field provenance + low-confidence count saved on the case, sharing-packet opt-ins, urgency reply targets/overdue follow-up — JarvisAI ranking applied (evidence/uncertainty + sharing control).

- v0.4.0: provenance in saved case, due/overdue, validated backup import, persisted display prefs, judge checklist, transition guards — JarvisAI review applied (schema-validated atomic import, auditable transitions, observable acceptance criteria).

- v0.5.0: per-clip consent + discard, on-device draft recovery/clear, visit datetime, honest status transitions.

- v0.6.0: communication preferences, quick-pick chips, visual step tracker, visit-day card + .ics, one-tap replies, reply key-details — JarvisAI user-friendly ranking applied.
- v1.2.0: ASL/Deaf-first access — show-card, arrival plan, flash+vibrate alerts, calm motion, easy tap, photo evidence, plain summary/read aloud (JarvisAI ranking: report without typing, tenant-controlled access plan).
- v1.3.0: mobile app shell — bottom tabs, safe-area, compact phone hero, install prompt.
- v1.4.0: full visual audit fixes across all views and access modes.
