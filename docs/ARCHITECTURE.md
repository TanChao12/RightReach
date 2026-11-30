# RightReach architecture

## MVP runtime

The public entry resolves a bundled notice or a fixed requirement ID. The gateway constructs a JSON preview, issues an immutable one-use approval, then dispatches the identical content through Firebase AI Logic with App Check. The private entry has a restrictive content security policy. Its text reaches only the prepared `ONLY_ON_DEVICE` adapter. Both paths parse a bounded structured response, compare item evidence with the source and require explicit review.

| Module                    | Responsibility                                                                                 |
| ------------------------- | ---------------------------------------------------------------------------------------------- |
| `src/domain`              | Immutable source catalog, extraction instructions, schema and calendar/evidence validation     |
| `src/privacy`             | Review identity, exact payload, cancellation and consumption                                   |
| `src/ai`                  | Firebase initialization, production/development attestation, readiness and measured generation |
| `src/features`            | Document selection, private text, consent, review, editable actions and diagnostics            |
| `src/storage`             | Validated minimal confirmed tasks in workspace-specific IndexedDB databases                    |
| `tools/build-offline.mjs` | Build-specific service worker caching static assets for offline reopen                         |

The app serves no backend database. See [privacy boundaries](PRIVACY.md), [live verification](STAGE2.md), and [release tests](TEST_REPORT.md).

## Planned trust boundaries

- **Private input.** Keep original text, images and derived private output in memory. The local adapter must select `ONLY_ON_DEVICE`. Initialization or generation failure returns control to the user for manual work. There is no transition from that failure to a cloud request.
- **Cloud-capable input.** Resolve an immutable bundled public/synthetic source by known ID, or build a payload from bounded, manually selected fields. Reject unknown keys, free text and private outputs. Show the exact serialized request including instructions. Bind explicit approval to those immutable contents. An edit requires a new preview and approval. Only the gateway may dispatch an approved request. Preferred mode is reserved for approved bundled samples. A TypeScript type, a source label or a redaction pass cannot grant approval.
- **Adapter and service boundary.** Restrict SDK access to the adapter when introduced. Keep transport behind the gateway for every cloud-capable path, including diagnostics. Use App Check for service abuse protection. SDK setup and attestation can create network traffic. Keep document contents out of URLs, errors, telemetry and logs.
- **Output and storage.** Treat all model output and notice instructions as untrusted data. Validate the schema and evidence before display. Use plain text, curate links, and require human review of critical dates and obligations. Persist only user-confirmed minimal tasks/evidence in IndexedDB with opt-in, a shared-device warning and workspace deletion. Never persist raw documents through the service worker. Only static shell assets are candidates for offline caching.
