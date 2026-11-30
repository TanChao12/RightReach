# RightReach · Web submission draft

## Inspiration

An assistance renewal can require several actions in one paragraph. A reader may need to distinguish a deadline from a condition that applies only if their situation changed. RightReach starts with the letter a person already has.

## What it does

Choose a fictional renewal, inspect the request or paste a notice for device-only processing. Each proposed task has a source passage to check. People can build and save a checklist manually even when the device has no available local model.

## How we built it

React and TypeScript handle intake and review. Firebase AI Logic provides the device, cloud and preferred-device modes. App Check guards cloud access. A bounded catalog and one-use approval restrict cloud-capable input. Zod validates structured model results. IndexedDB and a static service worker support local task review after the first online visit.

## Challenges and accomplishments

The Firebase SDK can select cloud when a Chrome adapter is absent. RightReach checks capability before constructing the private model and isolates private intake in its own page. The browser tests cover local failure, changing consent, manual task editing, offline reopening and deletion. The [test report](TEST_REPORT.md) identifies which AI routes have live evidence.

## What we learned and what comes next

Reliable assistance requires preserving conditional wording and distinguishing a matching quote from a correct interpretation. Next steps include testing real extraction against labelled notices and measuring comprehension with intended users. Outcome improvements remain proposals.

## Before submitting

Confirm entrant eligibility, disclose pre-existing work and summarize what was built during the submission period. Supply free judge access through judging, a public GitHub or GitLab repository with its open-source license, English instructions and a public YouTube demo of up to three minutes. The repository, video, live URLs and successful inference claims must be supplied only once verified. Official deadline is 1 December 2026 at 06:00 MYT. [Official rules](https://firebasehybridaihackathon.devpost.com/rules)
