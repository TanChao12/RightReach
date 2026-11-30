# Privacy boundary

`sampleApproval.ts` owns the Stage 2 fixed sample, serialized request preview and single-use approval identity. The gateway checks object identity, mode, model and exact body before either cloud-capable SDK call. Structured fields and private imports are outside Stage 2.
