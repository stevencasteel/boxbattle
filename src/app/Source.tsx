import { useCallback, useEffect, useRef, useState } from "react";
import { Code } from "./source/Code";
import { Files } from "./source/Files";
import { folderOf, nameOf } from "./source/tree";
import "./styles/source.css";

const FIRST = "src/game/king/king.ts";

/**
 * The whole game, readable inside itself: a list, and what is in it. Side by side where there is room for both,
 * and one at a time where there isn't, which the style sheet decides. Both are always here, so each is where you left it.
 */
export default function Source({ onClose }: { onClose: () => void }) {
  const [file, setFile] = useState(FIRST);
  const [reading, setReading] = useState(false);
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const list = useRef<HTMLElement>(null);
  const code = useRef<HTMLPreElement>(null);

  const toggle = (folder: string) =>
    setOpen((was) => {
      const now = new Set(was);
      if (!now.delete(folder)) now.add(folder);
      return now;
    });
  const read = useCallback((f: string) => {
    setFile(f);
    setReading(true);
    setOpen((was) => new Set(was).add(folderOf(f)));
  }, []);

  // Whoever is using the keys is never left holding something that has just been put away.
  useEffect(() => {
    const row = list.current!.querySelector<HTMLElement>("[aria-current]");
    row?.scrollIntoView({ block: "nearest" });
    const away = getComputedStyle(list.current!).visibility === "hidden";
    if (!reading) row?.focus({ preventScroll: true });
    else if (away || !list.current!.contains(document.activeElement)) code.current?.focus();
  }, [file, reading]);

  return (
    <section className={`source ${reading ? "reading" : ""}`} aria-label="Source">
      <div className="spread">
        <header>
          <h2>Source</h2>
          <button className="back" onClick={() => setReading(false)}>
            Files
          </button>
          <p className="where">
            {nameOf(file)}
            <small>{folderOf(file) || "boxbattle"}</small>
          </p>
          <a href="https://github.com/stevencasteel/boxbattle" target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
          <a href="./boxbattle_source_code.txt" download title="All of it, as one file">
            Download
          </a>
          <button className="close" onClick={onClose}>
            Close
          </button>
        </header>
        <Files ref={list} file={file} open={open} onToggle={toggle} onChoose={read} />
        <Code ref={code} file={file} onFollow={read} />
      </div>
    </section>
  );
}
