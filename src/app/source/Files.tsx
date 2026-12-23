import { useState, type KeyboardEvent, type Ref } from "react";
import { CHAPTERS, folderOf, nameOf, type Folder } from "./tree";

interface Props {
  file: string;
  open: ReadonlySet<string>;
  onToggle: (folder: string) => void;
  onChoose: (file: string) => void;
  ref: Ref<HTMLElement>;
}

/** What comes out of a folder low down on the page would otherwise come out where nobody can see it. */
const show = (files: HTMLElement | null) => files?.parentElement?.scrollIntoView({ block: "nearest" });

/** The contents page. Every folder can be seen at once, and holds its files until it is asked for them. */
export function Files({ file, open, onToggle, onChoose, ref }: Props) {
  // Tab stops once in here, wherever you were last; the arrows do the rest. Otherwise the code is fifty tabs away.
  const [at, setAt] = useState(file);

  const walk = (e: KeyboardEvent<HTMLElement>) => {
    const all = [...e.currentTarget.querySelectorAll<HTMLElement>("button")];
    const here = document.activeElement as HTMLElement;
    const isOpen = here.getAttribute("aria-expanded");
    const go = (to: HTMLElement | undefined) => {
      e.preventDefault();
      to?.focus();
    };
    if (e.key === "ArrowDown") go(all[all.indexOf(here) + 1]);
    else if (e.key === "ArrowUp") go(all[all.indexOf(here) - 1]);
    else if (e.key === "Home") go(all[0]);
    else if (e.key === "End") go(all[all.length - 1]);
    else if (e.key === "ArrowRight" && isOpen === "false") here.click();
    else if (e.key === "ArrowLeft" && isOpen === "true") here.click();
    else if (e.key === "ArrowLeft" && isOpen === null)
      go(
        all
          .slice(0, all.indexOf(here))
          .filter((b) => b.matches(".folder"))
          .pop()
      );
  };

  const row = (key: string) => ({ tabIndex: key === at ? 0 : -1, onFocus: () => setAt(key) });

  const folder = ({ path, inside, name, files }: Folder) => {
    const isOpen = open.has(path);
    return (
      <li key={path}>
        <button
          {...row(path)}
          className="folder"
          aria-expanded={isOpen}
          // Where you are, for as long as the file itself is put away.
          aria-current={!isOpen && folderOf(file) === path ? true : undefined}
          onClick={() => {
            setAt(path);
            onToggle(path);
          }}
        >
          <span>
            {inside && <small>{inside}</small>}
            {name}
          </span>
        </button>
        {isOpen && (
          <ul ref={show}>
            {files.map((f) => (
              <li key={f}>
                <button {...row(f)} aria-current={f === file ? "page" : undefined} onClick={() => onChoose(f)}>
                  {nameOf(f)}
                </button>
              </li>
            ))}
          </ul>
        )}
      </li>
    );
  };

  return (
    <nav ref={ref} aria-label="Files" onKeyDown={walk}>
      {CHAPTERS.map((chapter) => (
        <ul key={chapter[0].path}>{chapter.map(folder)}</ul>
      ))}
    </nav>
  );
}
