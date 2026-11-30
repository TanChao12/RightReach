# RightReach release test report

30 November 2026, MYT. All test documents were synthetic.

## Release checks

| Check                                  | Result                  | Evidence                                                                                                                                                                                                                                                                                                                                                                   |
| -------------------------------------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Production build and strict TypeScript | PASS                    | `npm run build` emitted two HTML entry points, one JS/CSS bundle pair and a static service worker into `dist/`.                                                                                                                                                                                                                                                            |
| ESLint                                 | PASS                    | `npm run lint` exited 0 with zero allowed warnings.                                                                                                                                                                                                                                                                                                                        |
| Unit and intercepted SDK tests         | PASS, 19/19             | `npm test`. The pinned SDK's serialized request was compared to the exact approved preview, including selected fields, with intercepted transport. Tests also cover source validation, bounded extraction, approval cancellation and replay, absent device capability and rejected attestation.                                                                            |
| Chrome browser tests                   | PASS, 18/18             | `$env:PLAYWRIGHT_CHANNEL='chrome'` in PowerShell, then `npm exec -- playwright test --workers=3` against the production build. Tests cover keyboard access, diagnostics, exact review reset, private failure, synthetic model response review, and offline manual checklist persistence, editing and deletion at 1440, 768 and 390 px. These are Chrome desktop viewports. |
| Privacy regression                     | PASS in automated scope | A synthetic private canary did not appear in requests. The simulated device error produced zero cloud generations. The browser review test supplies its model result in the test harness.                                                                                                                                                                                  |
| Production artifacts                   | PASS                    | The generated application includes neither the local debug activation nor its control. There are no source maps or environment files in `dist/`.                                                                                                                                                                                                                           |
| Production dependencies                | PASS                    | `npm audit --omit=dev --audit-level=high` reported zero vulnerabilities after a scoped override to `@grpc/grpc-js@1.14.7` in Firebase's Firestore transitive dependency. The web app imports Firebase App, AI Logic and App Check.                                                                                                                                         |

The first elevated Chrome run passed 17 of 18 tests. Playwright checked checkbox state before the IndexedDB transaction committed. Both task toggle assertions now wait for the committed UI state. The complete rerun passed.

## Live verification

| Path                                      | Result                  | Observation                                                                                                                                                                                           |
| ----------------------------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| On-device Gemini Nano                     | BLOCKED                 | English text readiness was `unavailable` in a fresh Chrome 158 profile. Readiness in the owner's ordinary profile is pending.                                                                         |
| Offline Gemini Nano                       | BLOCKED                 | Model preparation needs to pass first. Shell caching and checklist editing were verified offline.                                                                                                     |
| Cloud Gemini and approved public fallback | BLOCKED                 | The unregistered local App Check test returned HTTP 403. No live cloud generation completed.                                                                                                          |
| Private inference failure                 | PASS in automated scope | Local failure and absent API tests observed no cloud generation. A live private generation remains pending.                                                                                           |
| Inference source and latency              | BLOCKED live            | The UI and response adapter were exercised with synthetic responses. No source or latency from a successful live generation was observed.                                                             |
| Firebase App Check                        | BLOCKED live            | A successful exchange and enforcement metrics remain pending. Hosted Enterprise attestation requires a deployed, authorized domain.                                                                   |
| Firebase Hosting                          | BLOCKED                 | `firebase deploy --only hosting --project rightreach-ff731 --non-interactive` exited 1 with `Failed to authenticate, have you run firebase login?` No release or working production URL was verified. |

The owner can sign in privately with `npx --yes firebase-tools login` and use the normal Chrome profile for the localhost App Check and model checks. The runbook lists individual procedures and the evidence to record. [Stage 2 runbook](STAGE2.md)

## Independent release audit · 30 November 2026

| Command or method                                                                 | Actual result                                                                                                                                                                                                                              |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm test`                                                                        | 22 passed, 0 failed across 5 files. Includes the three source-backed parser checks below.                                                                                                                                                  |
| `npm run build`                                                                   | Passed both TypeScript projects, Vite production bundle and service worker generation.                                                                                                                                                     |
| `npm run lint`, `npm run format:check`                                            | Passed.                                                                                                                                                                                                                                    |
| `$env:PLAYWRIGHT_CHANNEL='chrome'` then `npm exec -- playwright test --workers=3` | 18 passed, 0 failed against the production bundle in Chrome at three viewport sizes.                                                                                                                                                       |
| `npm exec -- playwright test tests/e2e/review.spec.ts --workers=3`                | 3 passed after adding an assertion that SDK metadata stays visible when a test model returns an invalid draft.                                                                                                                             |
| `npm audit --omit=dev --audit-level=high`                                         | Zero vulnerabilities reported.                                                                                                                                                                                                             |
| Production artifact and source scans                                              | No debug activation control, source map or environment file in `dist/`. Shareable text scan found no matches for common credentials, literal App Check debug tokens or live email patterns. Git metadata was unavailable.                  |
| Browser recording with the built app                                              | Saved task completion survived reload. The fresh Chrome profile reported the English model unavailable. The approved cloud diagnostic reached Enterprise reCAPTCHA resources and stopped at App Check. No live source or latency returned. |
| Private-page request observation                                                  | On a synthetic notice, model preparation failed closed. Zero off-origin page requests and zero occurrences of the synthetic marker in observed URLs, headers or bodies.                                                                    |
| HTTPS Hosting probe and CLI account check                                         | HTTP 404 with Firebase “Site Not Found.” CLI reported no authorized account. No verified production deployment.                                                                                                                            |

### Labelled document evaluation

These cases used prepared synthetic model responses. They exercise downstream validation and review. Real extraction accuracy has no measured numerator or denominator.

| Fictional document           | Expected evidence and observed result                                                                                                                |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Financial assistance renewal | Preserved the exact action quote and 15 March 2027 deadline. Preserved the proof-of-address wording and address-change condition.                    |
| Scholarship application      | Preserved the form and enrolment evidence with the 20 April 2027 deadline. Preserved the course timetable wording and part-time condition.           |
| Missing supporting document  | Preserved the enrolment-letter action and condition about alternatives. Removed the proposed relative deadline and surfaced the missing review date. |

The parser dropped an injected obligation with no matching source quote in all three cases. Quote checks still require users to validate the meaning of annotations and summaries.

## Production recheck · 1 December 2026 MYT

The authenticated command `firebase deploy --only hosting --project rightreach-ff731 --non-interactive` released the tested five-file bundle. The app, private route and service worker returned HTTPS 200. A signed-out Chrome context at 390 × 844 exercised manual save, offline reload, deletion, structured analysis and confirmation. The private route shipped its restrictive CSP. No page script errors were observed. The latest build passed with the same application bundle as the audited release. [Production app](https://rightreach-ff731.web.app/)

| Live check                             | Actual result                                                                                                                                                                       |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App Check                              | The console showed the web app registered with the Enterprise provider and AI Logic enforcement enabled. The hosted app displayed **Token obtained** in a fresh signed-out browser. |
| Explicit cloud, fictional renewal      | `in_cloud`, 2,779 ms. Two source-quoted items were shown, and one was confirmed into the checklist.                                                                                 |
| Approved preferred-mode fallback       | Fresh Chrome reported `unavailable` and returned `in_cloud`, 1,326 ms. A separate recording reproduced `in_cloud` in 2,206 ms.                                                      |
| Local diagnostic                       | Prepared normal Chrome returned `on_device`, 11,817 ms.                                                                                                                             |
| Local diagnostic with DevTools Offline | The same prepared Chrome tab returned `on_device`, 1,652 ms. Normal network settings were restored afterward.                                                                       |
| Private structured renewal draft       | The hosted private workspace returned `on_device`, 4,618 ms. It rendered an evidence-backed action for review.                                                                      |
| Scholarship spot check                 | `in_cloud`, 9,671 ms, three source-quoted items. Correct 20 April 2027 deadline, enrolment evidence and part-time contingency.                                                      |
| Missing-document spot check            | `in_cloud`, 19,884 ms, one source-quoted item. Correct enrolment requirement and no invented date. The optional advice to ask about alternatives was omitted.                       |

These timings are individual observed SDK runs. See the earlier automated audit for the privacy canary and regression test counts. The live sample is too small to quantify extraction quality.

## Camera scanner recheck · 1 December 2026 MYT

- `npm test` passed 22/22. `npm run build`, `npm run lint`, formatting and the production dependency audit passed. The full Playwright Chrome suite passed 27/27.
- The camera tests used synthetic browser video and test hardware, and the OCR engine was real. The photo path recognized a synthetic PNG and the camera path recognized a date from a generated frame. Tests confirmed camera release and observed only same-origin GET requests with no photo or notice text in the request data.
- Hosted scan tests passed 3/3 in a clean mobile-sized Chrome session. This did not exercise a physical phone. Production confirmed the scanner worker’s restrictive policy and the public pages’ existing App Check configuration. A separate live judge workflow verified checklist persistence and both approved cloud modes after the release.
