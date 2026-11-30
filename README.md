# RightReach

**Understand. Act. Access.** RightReach helps people who already have an assistance or renewal notice work out what to do next. Applicants can compare each proposed action with a quoted passage, confirm the wording, and keep a checklist on their device. The issuing office decides eligibility.

![RightReach with the fictional community support renewal notice](docs/images/notice-workspace.png)

## Try the workflow

1. Open the fictional community support renewal notice. It includes a date and a conditional requirement. Scholarship and missing-document examples are also available.
2. Choose a processing mode. **Review AI request** opens the exact generation body and model. **Approve and analyze once** authorizes that run. Two fixed requirement selections are available for users who want guidance without sending a notice.
3. Open **Scan or paste a private notice** to take a photo, choose a JPG or PNG, or paste text. The English scanner runs on your device. Review the extracted wording before analysis. If Gemini Nano is unavailable, add tasks manually from the scanned or pasted text.
4. Compare suggested actions and documents with their source passages. Confirm items individually. Edit task wording, tick or undo completion, and choose **Save confirmed tasks** to keep that workspace in this browser. **Clear checklist** removes its records. Public and private workspaces have separate lists.

## Run locally

Use Node 24.22 or later in the 24.x line. Run `npm ci --ignore-scripts`, then `npm run dev` and open [localhost:5173](http://localhost:5173). Manual tasks work without a Firebase account. For inference, copy the blank `.env.example` to ignored `.env.local` and fill the five public web app settings. The private registration steps for localhost and the real-device tests are in [the Firebase runbook](docs/STAGE2.md).

React and TypeScript provide the UI, Vite builds two entry pages, Firebase AI Logic selects the model, Firebase App Check protects cloud access, Zod checks model output, and IndexedDB stores confirmed tasks. The production service worker caches static HTML and built assets. [Architecture](docs/ARCHITECTURE.md) · [Privacy](docs/PRIVACY.md)

## Verify and release

Run `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build`. For browser checks, install Chromium with `npx playwright install chromium`, or set `$env:PLAYWRIGHT_CHANNEL = "chrome"` in PowerShell to use installed Chrome. Run `npm run test:e2e`. Use `npm run preview` to test offline reopening after the service worker has installed.

Hosting configuration targets the named site in project `rightreach-ff731` and publishes only `dist`. An authenticated project operator can run `npx firebase-tools deploy --only hosting --project rightreach-ff731` after the release gates pass. Production uses reCAPTCHA Enterprise and requires the deployed domain to be authorized.

Live inference depends on browser model availability, Firebase configuration, App Check and service quota. Source matching requires human judgment. Extraction accuracy and social impact remain unmeasured. Current deployment and verification status are in [the test report](docs/TEST_REPORT.md). [Scope](docs/MVP_SCOPE.md) · [Submission draft](docs/DEVPOST_SUBMISSION.md) · [Demo script](docs/DEMO_SCRIPT.md) · [Apache-2.0 license](LICENSE)

## Release audit and demo

The public release is available without a RightReach account. Try the fictional renewal with **Cloud only** or **Prefer device** and approve the exact request. To try Gemini Nano, use supported desktop Chrome, open **Inference diagnostics**, and prepare the model. The successful Firebase runs and their scope are documented in the release report. [Live app](https://rightreach-ff731.web.app/) · [Release report](submission/FINAL_RELEASE_REPORT.md) · [Demo video](submission/RightReach_Devpost_Final.mp4) · [Submission checklist](submission/SUBMISSION_CHECKLIST.md)
