/** The files, put back into the folders they came out of, in the order somebody would want to read them. */
import { sourceCodeManifest } from "../sourceCodeManifest";

export interface Folder {
  path: string;
  /** What it is inside of, if that is worth saying, and what it is called. */
  inside: string;
  name: string;
  files: string[];
}

/** A chapter is a folder, and then every folder in it. The game is what you came to see. */
const ORDER = ["src/game", "src/engine", "src/audio", "src/art", "src/app"];

export const folderOf = (file: string) => file.slice(0, Math.max(0, file.lastIndexOf("/")));
export const nameOf = (file: string) => file.slice(file.lastIndexOf("/") + 1);

const folders = new Map<string, string[]>();
for (const file of Object.keys(sourceCodeManifest).sort((a, b) => a.localeCompare(b)))
  folders.set(folderOf(file), [...(folders.get(folderOf(file)) ?? []), file]);

function folder(path: string, chapter: string): Folder {
  const within = path.slice(chapter.length + 1);
  const name = nameOf(path) || "boxbattle";
  return { path, inside: within.slice(0, within.length - name.length), name, files: folders.get(path) ?? [] };
}

const paths = [...folders.keys()].sort((a, b) => a.localeCompare(b));
const chapter = (top: string) => paths.filter((p) => p === top || p.startsWith(`${top}/`)).map((p) => folder(p, top));
const known = ORDER.map(chapter);
const placed = new Set(known.flat().map((f) => f.path));

/** Whatever isn't in a chapter goes in a last one, so that nothing can be lost by adding a folder. */
export const CHAPTERS: Folder[][] = [...known, paths.filter((p) => !placed.has(p)).map((p) => folder(p, ""))].filter((c) => c.length);

/** Which file an import means, if it is one of ours. */
export function find(from: string, name: string): string | undefined {
  if (!/^(@|\.\.?)\//.test(name)) return;
  const steps = name.startsWith("@/") ? ["src"] : folderOf(from).split("/");
  for (const step of name.replace("@/", "").split("/")) {
    if (step === "..") steps.pop();
    else if (step !== ".") steps.push(step);
  }
  const path = steps.join("/");
  return ["", ".ts", ".tsx"].map((end) => path + end).find((file) => file in sourceCodeManifest);
}
