/**
 * Tone.js builds a live AudioContext as an import side effect (its index evaluates `getContext()`),
 * which makes browsers log "AudioContext was not allowed to start" on page load. Park Tone on a tiny
 * silent offline context until the first user gesture; AudioContextManager.init() swaps in the real one.
 *
 * Must be imported before anything that imports "tone".
 */
import { setContext } from "tone/build/esm/core/Global.js";
import { OfflineContext } from "tone/build/esm/core/context/OfflineContext.js";

setContext(new OfflineContext(1, 0.1, 44100));
