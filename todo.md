# Project TODO

- [x] Establish Eroute Ghana visual system: elegant safety-focused palette, responsive layout, typography, interaction states, and accessible contrast.
- [x] Build interactive Ghana route intelligence map with congestion, danger-area, route-report, confidence, common travel-time, and safer-route presentation.
- [x] Add authenticated, location-aware route and incident reporting with categories, consent, corroboration counts, review states, and controlled visibility.
- [x] Restrict suspected checkpoint reports until verification and avoid exposing real-time enforcement locations publicly.
- [ ] Add secure photo/video evidence submission flow with privacy notice, consent, reporter-controlled visibility, and storage metadata.
- [ ] Add member profiles with contribution level, verification status, route history, and privacy-aware public fields.
- [ ] Add internal Cedicoin points ledger for approved route mapping, corroborated reports, and completed rides.
- [ ] Add recurring-route ride-share matching with driver offers, passenger requests, profiles, verification indicators, trip status, and rewards.
- [ ] Add transport-operator view for discovering passenger requests by route and ETA within the main MVP.
- [x] Add database schema, queries, and tRPC procedures for the core workflows.
- [x] Add Vitest coverage for core reward, visibility, and safety-review rules.
- [ ] Verify responsive UI, browser flows, build, typecheck, and tests.
- [ ] Prepare a checkpoint and document the GitHub synchronization/publishing next step.
- [ ] Replace the static SVG/map mockup with a real interactive Ghana map using the existing map integration, with clickable typed overlays for congestion, danger areas, route reports, confidence, and travel time layers.
- [ ] Implement loading, empty, and error states for route intelligence and safer-route suggestions rather than relying only on hardcoded demo data.
- [ ] Build the actual authenticated route and incident reporting UI with review-queue states, corroboration actions, and loading/error feedback.
- [ ] Add database helpers and tRPC procedures for evidence metadata, member profiles, ride-share matching, transport-operator discovery, and reward issuance.
- [ ] Expand Vitest coverage for checkpoint restriction, corroboration updates, evidence visibility, and reward-crediting flows across router/database boundaries.
