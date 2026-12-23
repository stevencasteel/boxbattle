import { useEffect, useMemo, useState } from "react";
import { sourceCodeManifest } from "./sourceCodeManifest";

const TOKEN =
  /(\/\*[\s\S]*?\*\/|\/\/[^\n]*|#!.*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\b(const|let|function|return|if|else|for|while|class|export|import|from|new|this|yield|type|interface|readonly|private|extends|null|true|false|of|in|as|break|continue|default|void)\b/g;

/** Comments, strings and keywords are all the colour that code needs. */
function paint(code: string) {
  const out: React.ReactNode[] = [];
  let at = 0;
  for (const m of code.matchAll(TOKEN)) {
    out.push(code.slice(at, m.index));
    const kind = m[1] ? "c" : m[2] ? "s" : "k";
    out.push(
      <span key={m.index} className={kind}>
        {m[0]}
      </span>
    );
    at = m.index + m[0].length;
  }
  out.push(code.slice(at));
  return out;
}

/** The whole game, readable inside itself. */
export default function Source({ onClose }: { onClose: () => void }) {
  const files = useMemo(
    () =>
      Object.keys(sourceCodeManifest).sort(
        (a, b) => Number(b.startsWith("src/game")) - Number(a.startsWith("src/game")) || a.localeCompare(b)
      ),
    []
  );
  const [file, setFile] = useState(files.includes("src/game/king/king.ts") ? "src/game/king/king.ts" : files[0]);
  const code = sourceCodeManifest[file] ?? "";
  const body = useMemo(() => paint(code), [code]);

  useEffect(() => {
    document.querySelector<HTMLElement>(".source .on")?.focus();
  }, []);

  return (
    <section className="source">
      <header>
        <h2>Source</h2>
        <a href="https://github.com/stevencasteel/boxbattle" target="_blank" rel="noopener noreferrer">
          GitHub
        </a>
        <a href="./boxbattle_source_code.txt" download>
          Download as one file
        </a>
        <button onClick={onClose}>Close</button>
      </header>
      <nav>
        {files.map((f) => (
          <button key={f} className={f === file ? "on" : ""} onClick={() => setFile(f)}>
            {f}
          </button>
        ))}
      </nav>
      <pre key={file} tabIndex={0}>
        {body}
      </pre>
    </section>
  );
}
