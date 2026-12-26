import { isStory, type StoryState } from "./state";

export const storyKey = "antcarts:story1";
export class StaleTape extends Error {}
const damaged = "This tape is unreadable or from a newer version. Your save has been left intact.";
const blocked = "Can't read this tape. Allow site storage and try again.";

export function readStory(): StoryState | undefined {
  let raw;
  try {
    raw = localStorage.getItem(storyKey);
  } catch {
    throw new Error(blocked);
  }
  if (raw === null) return;
  try {
    const data: unknown = JSON.parse(raw);
    if (isStory(data)) return data;
  } catch {
    // Distinguish a damaged tape from an empty slot. Never silently reset it.
  }
  throw new Error(damaged);
}

export function peekStory() {
  try { return readStory(); } catch { return undefined; }
}

// One revision per user action, committed before a reveal or navigation.
// Without Web Locks a re-read still rejects stale tabs, but simultaneous
// writers in different browser processes aren't guaranteed serialization.
export async function commitStory(expected: StoryState, change: (s: StoryState) => StoryState) {
  const save = () => {
    const current = readStory();
    if (current ? JSON.stringify(current) !== JSON.stringify(expected) : expected.revision !== 0)
      throw new StaleTape("Tape advanced in another tab. Return to the menu and continue from the latest save.");
    const before = current ?? expected;
    const after = change(before);
    if (after === before) return before;
    if (after.revision !== before.revision + 1 || !isStory(after))
      throw new Error("Couldn't validate that change. Tape left intact.");
    try {
      localStorage.setItem(storyKey, JSON.stringify(after));
    } catch {
      throw new Error("Not saved. Free some site storage, then try again.");
    }
    return after;
  };
  const locks = globalThis.navigator?.locks;
  return locks ? locks.request(storyKey, save) : save();
}
