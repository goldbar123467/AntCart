// Heavy model decoding and static scene assembly can otherwise share one
// uninterrupted task. Let pending paint and input run between major stages.
// Never called by the racing loop.
export function yieldAtBoot() {
  const scheduler = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
  return scheduler?.yield?.() ?? new Promise<void>((done) => setTimeout(done, 0));
}
