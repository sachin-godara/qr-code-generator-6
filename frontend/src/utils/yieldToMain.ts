/**
 * Cooperative scheduler yield checkpoint to keep UI input responsive (INP <= 200ms).
 * Prefers Prioritized Task Scheduling `scheduler.yield()` with a macro-task fallback.
 */
export async function yieldToMain(): Promise<void> {
  const sched = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
  if (typeof sched?.yield === "function") {
    await sched.yield();
    return;
  }
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
}
