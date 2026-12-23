/** Turn Claude's text blocks and char_location citations into an answer with numbered footnotes. */

export type RawCitation = { type: string; cited_text: string; document_index: number };
export type RawBlock = { type: string; text?: string; citations?: RawCitation[] | null };

export type Footnote = { n: number; sourceId: string; title: string; publisher: string; url: string; fetched: string; quotes: string[] };
export type Answer = { markdown: string; footnotes: Footnote[] };

type SourceLike = { id: string; title: string; publisher: string; url: string; fetched: string };

/**
 * Citations attach to text blocks; we append a marker ⟦n⟧ after each cited block, numbering
 * sources by first use, and keep the exact sentences quoted from each source.
 */
export function buildAnswer(blocks: RawBlock[], sources: SourceLike[]): Answer {
  const notes = new Map<number, Footnote>();
  let md = "";
  for (const b of blocks) {
    if (b.type !== "text" || !b.text) continue;
    md += b.text;
    const marks: number[] = [];
    for (const c of b.citations ?? []) {
      if (c.type !== "char_location") continue;
      const src = sources[c.document_index];
      if (!src) continue;
      let note = notes.get(c.document_index);
      if (!note) {
        note = { n: notes.size + 1, sourceId: src.id, title: src.title, publisher: src.publisher, url: src.url, fetched: src.fetched, quotes: [] };
        notes.set(c.document_index, note);
      }
      const q = c.cited_text.trim().replace(/\s+/g, " ");
      if (q && !note.quotes.includes(q)) note.quotes.push(q);
      if (!marks.includes(note.n)) marks.push(note.n);
    }
    if (marks.length) {
      // keep trailing whitespace/newlines after the marker so markdown structure survives
      const m = md.match(/(\s*)$/);
      const tail = m ? m[1] : "";
      md = md.slice(0, md.length - tail.length) + marks.map((n) => `⟦${n}⟧`).join("") + tail;
    }
  }
  return { markdown: md.trim(), footnotes: [...notes.values()].sort((a, b) => a.n - b.n) };
}
