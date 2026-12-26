import { commitStory, peekStory, readStory, storyKey } from "../game/campaign/save";
import {
  newStory, settleStory, startStoryRace, storyAction, storyProgress, storyURL,
  type StoryFinish, type StoryState,
} from "../game/campaign/state";
import { parcelRoll } from "../game/campaign/workshop";
import type { Build } from "../game/simulation/roster";
import type { ScreenManager } from "./screens/screenManager";
import { setStoryProgress } from "./screens/startScreen";

type Deck = ReturnType<typeof import("./campaign").createCampaign>;
const message = (e: unknown) => e instanceof Error ? e.message : "Tape unavailable. Please retry.";

// Keep the campaign UI and models off the normal race startup path. Race
// documents always leave through a clean URL, never a tuned quick restart.
export function storySession(
  screens: ScreenManager, start: HTMLElement, build: Build, onReturn: () => void,
  kit: import("three").Group,
) {
  let state: StoryState;
  let deck: Deck | undefined;
  let pending: StoryFinish | undefined;
  let busy = false;

  function refreshLabel() {
    const saved = peekStory();
    setStoryProgress(start, saved && storyProgress(saved));
  }
  addEventListener("storage", e => {
    if (e.key === storyKey || e.key === null) refreshLabel();
  });

  async function saveFinish() {
    const finish = pending!;
    state = await commitStory(state, s => settleStory(s, finish));
    if (!state.last) throw new Error("No result recorded. Retry this race.");
    pending = undefined;
    history.replaceState(null, "", storyURL(location.href, state));
  }

  async function mount() {
    if (deck) return deck;
    const { createCampaign } = await import("./campaign");
    deck = createCampaign({
      onReturn, kit,
      async onRace() {
        if (pending) {
          await saveFinish();
          deck!.update(state, "result");
          return;
        }
        state = await commitStory(state, startStoryRace);
        if (!state.active) throw new Error("Select the next race first.");
        location.replace(storyURL(location.href, state));
      },
      async onAction(action) {
        const next = await commitStory(state, s => storyAction(s,
          action.type === "open" ? { ...action, roll: parcelRoll() } : action));
        if (next.revision === state.revision) throw new Error("That change is unavailable.");
        pending = undefined;
        return state = next;
      },
    });
    document.body.appendChild(deck.el);
    screens.register("story", deck.el);
    return deck;
  }

  async function show(racing?: StoryState, finish?: StoryFinish) {
    if (busy) return;
    busy = true;
    try {
      let error: string | undefined;
      state = racing ?? readStory() ?? newStory(build);
      pending = undefined;
      if (finish?.time) {
        pending = finish;
        try {
          await saveFinish();
        } catch (e) {
          error = message(e);
        }
      } else if (finish) {
        error = "Time's up. No prize this time. Your grid and parts are ready for a retry.";
      }
      const ui = await mount();
      screens.goto("story");
      ui.update(state, state.last ? "result" : "brief", error);
    } catch (e) {
      // This path also works when the lazy UI bundle cannot be fetched.
      window.alert(message(e));
      onReturn();
    } finally {
      busy = false;
    }
  }

  return {
    show, refreshLabel,
    release: () => deck?.release(),
    back: () => deck?.back(),
  };
}
