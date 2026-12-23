import { readFileSync } from "node:fs";
import path from "node:path";

export type Source = {
  id: string;
  title: string;
  publisher: string;
  url: string;
  topics: string[];
  sha256: string;
  chars: number;
  fetched: string;
  checked: string;
};

export type Doc = Source & { text: string };

let cache: Doc[] | null = null;

/** The official-source snapshots in kb/, in manifest order (document_index follows this order). */
export function loadKb(root = process.cwd()): Doc[] {
  if (cache) return cache;
  const dir = path.join(root, "kb");
  const manifest: Source[] = JSON.parse(readFileSync(path.join(dir, "manifest.json"), "utf8"));
  cache = manifest.map((s) => ({ ...s, text: readFileSync(path.join(dir, `${s.id}.txt`), "utf8") }));
  return cache;
}
