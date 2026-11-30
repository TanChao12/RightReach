# Privacy boundaries

| Input                                 | Processing boundary                                                                                                                                                                                                            | Failure behavior                                                                                                                |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Pasted notice                         | Private HTML entry, memory only, named Firebase app and explicit `ONLY_ON_DEVICE`. The production private page restricts scripts and connections to its own origin and disallows frames and forms submitting data.             | Missing Prompt API, unready model, initialization failure or generation failure stops the request. Manual tasks stay available. |
| Public sample or selected requirement | The adapter accepts a one-use approval for one of three bundled notices or two fixed field values. A runtime lookup constructs the prompt. The same instructions, contents and generation settings appear in the JSON preview. | A changed source/mode, copied review, replay, cancelled approval or failed attestation prevents dispatch.                       |
| Model response                        | Bounded JSON schema, exact source ID and quote matching, explicit calendar-date validation, human confirmation, React plain text.                                                                                              | Unreadable responses are rejected. Unsupported items are omitted with an uncertainty note. Ambiguous dates remain unresolved.   |
| Confirmed task                        | In-memory until Save. IndexedDB contains task wording, provenance, condition, confirmed date and completion state. Raw source and response stay in memory.                                                                     | The UI displays write errors. Clear checklist removes the selected workspace's records.                                         |

## Private photo scanning

The private workspace asks for camera permission only from **Open camera**. It requests video without audio and releases the camera track when the user takes a photo, closes the camera or leaves the workspace. JPG and PNG photos are decoded and resized in browser memory. RightReach discards the captured image after scanning and keeps candidate text in the private workspace until the user accepts or discards it.

English recognition runs in a dedicated Web Worker using bundled Tesseract code, WebAssembly and language data. The worker downloads its static files from RightReach’s origin. Its content security policy permits only same-origin fetches. Accepted text goes into the existing private notice field and follows its device-only analysis policy. The operating system and camera app can retain photos taken outside RightReach.

## Outbound paths

Firebase AI Logic issues approved cloud generation. App Check uses Firebase token exchange and (in production) reCAPTCHA Enterprise. Server-side enforcement is a separate project setting. The local-only model uses Firebase's browser adapter with Chrome's English text Prompt API. The SDK's missing-browser-adapter fallback is guarded before constructing a device-only model. Chrome can download model components. The static service worker only serves a build-time allowlist of same-origin GET paths and ignores requests with query strings.

There are no analytics, model-generated links, document uploads, Firebase Auth or database synchronization. The debug-provider switch requires Vite's development server at the exact loopback origin. Browser console forwarding is disabled. A debug token should remain in its owner's browser and Firebase Console.

## Limits

A real quote can support the wrong interpretation. The user reviews conditions and dates before adding each task. Browser extensions, a compromised origin or dependencies, and people using an unlocked shared profile remain risks. Browser storage is unencrypted and deletion is logical. Public and private task stores share the web origin's trust boundary. Use only fictional data for demonstrations. Coverage and outstanding live checks are in [the test report](TEST_REPORT.md).
