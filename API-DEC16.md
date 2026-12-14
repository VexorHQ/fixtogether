# API activation checklist — 16 Dec 2026, 08:00 ET (20:00 WIB)

Entrant-only steps (Junes): open the email link to client.sign-speak.com, accept API terms, create the key, enter it via secure entry / hosting env. Never paste the key in chat or commit it.

Then, in order:
1. Set `SIGN_SPEAK_API_KEY` in the server/Vercel env (see `.env.example`). Redeploy/restart.
2. `GET /api/health` must show `apiConfigured: true`.
3. Record a short ASL clip (head, torso, both hands, landscape), consent, recognize with Glance first (saves the 100 free minutes), check regions/timing/confidence shape against `public/app.js` parsing (`prediction` array of regions). Fix parsing if the live shape differs; keep the demo fixture labelled.
4. Produce-sign one short landlord reply; confirm mp4 plays beside the original text.
5. Re-run `npm test`, redo desktop/mobile screenshots, record the ≤3-minute demo video (leak → confirm → landlord message → signed reply → confirm visit).
6. Update README honest-status with the verified date and declare which parts were built in the submission period (16–31 Dec) vs before.
7. Submit only after Junes ACC. Entry is final once submitted; judge access must stay free through 5 Jan 2027.

Budget guard: 100 free API minutes. Use Glance/Glimpse for rehearsals, View/Gaze once for the final demo take.
