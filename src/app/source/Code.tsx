import { useMemo, type CSSProperties, type ReactNode, type Ref } from "react";
import { sourceCodeManifest } from "../sourceCodeManifest";
import { find } from "./tree";

const TOKEN =
  /(\/\*[\s\S]*?\*\/|\/\/[^\n]*|#!.*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\b(const|let|function|return|if|else|for|while|class|export|import|from|new|this|yield|type|interface|readonly|private|extends|null|true|false|of|in|as|break|continue|default|void)\b/g;

/** Comments, strings and keywords are all the colour that code needs, and an import goes where it says. */
function paint(file: string, onFollow: (file: string) => void): ReactNode[][] {
  const code = (sourceCodeManifest[file] ?? "").trimEnd();
  const lines: ReactNode[][] = [[]];
  // Each line is on its own, so that a long one can be folded under itself. A comment is cut up to fit.
  const put = (text: string, dress: (piece: string, i: number) => ReactNode) =>
    text.split("\n").forEach((piece, i) => {
      if (i) lines.push([]);
      if (piece) lines[lines.length - 1].push(dress(piece, i));
    });
  const plain = (piece: string) => piece;
  if (file.endsWith(".md")) {
    put(code, plain);
    return lines;
  }
  let at = 0;
  for (const m of code.matchAll(TOKEN)) {
    put(code.slice(at, m.index), plain);
    const kind = m[1] ? "c" : m[2] ? "s" : "k";
    const goes = m[2] && /\b(from|import) ?\(?$/.test(code.slice(Math.max(0, m.index - 9), m.index));
    const to = goes ? find(file, m[2].slice(1, -1)) : undefined;
    put(m[0], (piece, i) =>
      to ? (
        <a
          key={m.index}
          className={kind}
          href={`#${to}`}
          onClick={(e) => {
            e.preventDefault();
            onFollow(to);
          }}
        >
          {piece}
        </a>
      ) : (
        <span key={`${m.index}.${i}`} className={kind}>
          {piece}
        </span>
      )
    );
    at = m.index + m[0].length;
  }
  put(code.slice(at), plain);
  return lines;
}

/** How far in a line starts, so that what is folded over can start a little further in than that. */
const indent = (line: ReactNode[]) => {
  const first = line[0];
  return typeof first === "string" ? first.length - first.trimStart().length : 0;
};

export function Code({ file, onFollow, ref }: { file: string; onFollow: (file: string) => void; ref: Ref<HTMLPreElement> }) {
  const lines = useMemo(() => paint(file, onFollow), [file, onFollow]);
  return (
    <pre key={file} ref={ref} tabIndex={0} role="region" aria-label={file}>
      {lines.map((line, i) => (
        <code key={i} style={{ "--in": indent(line) } as CSSProperties}>
          {line}
          {"\n"}
        </code>
      ))}
    </pre>
  );
}
