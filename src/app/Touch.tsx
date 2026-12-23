import type { Input } from "@/game/player/input";
import { Buttons } from "./touch/Buttons";
import { Stick } from "./touch/Stick";

export { PauseButton } from "./touch/PauseButton";

/** What is under your thumbs, for playing without keys. */
export function Touch({ input }: { input: Input }) {
  return (
    <div className="pad">
      <Stick input={input} />
      <Buttons input={input} />
    </div>
  );
}
