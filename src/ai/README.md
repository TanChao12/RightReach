# AI boundary

Only `firebaseSample.ts` imports Firebase. It initializes App Check before AI Logic, checks Chrome before creating a device-only model, and consumes single-use approval for cloud-capable calls. See the [live diagnostic procedure](../../docs/STAGE2.md).
