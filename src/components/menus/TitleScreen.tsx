import { Gamepad2, Sliders, Award, Code2 } from "lucide-react";
import { MenuContainer, MenuHeader, MenuButton } from "./MenuPrimitives";

interface TitleScreenProps {
  menuIndex: number;
  onPlay: () => void;
  onSettings: () => void;
  onCredits: () => void;
  onSource: () => void;
  playHoverTick: () => void;
  setMenuIndex: (index: number) => void;
}

export function TitleScreen({
  menuIndex,
  onPlay,
  onSettings,
  onCredits,
  onSource,
  playHoverTick,
  setMenuIndex,
}: TitleScreenProps) {
  return (
    <MenuContainer hasGridOverlay>
      <div className="system-tag">
        <span className="system-tag-led" />
        THE SOVEREIGN CRUCIBLE · CABINET 01
      </div>
      <MenuHeader
        title="BOX BATTLE"
        subtitle="A PRECISION BOSS GAUNTLET"
        tagline={
          <>
            <span className="title-tagline-square" aria-hidden />
            YOU ARE THE ONLY PERFECT SQUARE. KEEP YOUR EDGES TRUE.
          </>
        }
      />

      <div className="title-screen-center">
        <div className="btn-container-overhauled">
          <MenuButton
            isFocused={menuIndex === 0}
            onFocused={() => setMenuIndex(0)}
            playHoverTick={playHoverTick}
            onClick={onPlay}
            leftIcon={<Gamepad2 size={18} strokeWidth={2} />}
            mainLabel="PLAY GAME"
            subLabel="CHOOSE A SAVE SLOT · ENTER THE CRUCIBLE"
          />

          <MenuButton
            isFocused={menuIndex === 1}
            onFocused={() => setMenuIndex(1)}
            playHoverTick={playHoverTick}
            onClick={onSettings}
            leftIcon={<Sliders size={18} strokeWidth={2} />}
            mainLabel="SETTINGS"
            subLabel="TUNE AUDIO MIX AND REBIND CONTROLS"
          />

          <MenuButton
            isFocused={menuIndex === 2}
            onFocused={() => setMenuIndex(2)}
            playHoverTick={playHoverTick}
            onClick={onCredits}
            leftIcon={<Award size={18} strokeWidth={2} />}
            mainLabel="CREDITS"
            subLabel="THE MAKERS BEHIND THE CABINET"
          />

          <MenuButton
            isFocused={menuIndex === 3}
            onFocused={() => setMenuIndex(3)}
            playHoverTick={playHoverTick}
            onClick={onSource}
            leftIcon={<Code2 size={18} strokeWidth={2} />}
            mainLabel="SOURCE CODE"
            subLabel="BROWSE CABINET ENGINE FILE TREE"
          />
        </div>
      </div>
    </MenuContainer>
  );
}
