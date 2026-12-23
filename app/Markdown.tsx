import { Fragment, type ReactNode } from "react";

/** A small, safe markdown subset: headings, lists, paragraphs, **bold**, `code`, and ⟦n⟧ footnote markers. No HTML. */
export function Markdown({ text, onMark }: { text: string; onMark: (n: number) => void }) {
  const inline = (s: string, key: string): ReactNode[] =>
    s.split(/(⟦\d+⟧|\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) => {
      const k = `${key}-${i}`;
      const m = part.match(/^⟦(\d+)⟧$/);
      if (m) {
        const n = Number(m[1]);
        return (
          <button key={k} type="button" className="mark" aria-label={`Source ${n}`} onClick={() => onMark(n)}>
            {n}
          </button>
        );
      }
      if (part.startsWith("**") && part.endsWith("**") && part.length > 4) return <strong key={k}>{part.slice(2, -2)}</strong>;
      if (part.startsWith("`") && part.endsWith("`") && part.length > 2) return <code key={k}>{part.slice(1, -1)}</code>;
      return <Fragment key={k}>{part}</Fragment>;
    });

  const out: ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  let para: string[] = [];
  const flushPara = () => {
    if (para.length) out.push(<p key={`p${out.length}`}>{inline(para.join(" "), `p${out.length}`)}</p>);
    para = [];
  };
  const flushList = () => {
    if (!list) return;
    const items = list.items.map((it, i) => <li key={i}>{inline(it, `l${out.length}-${i}`)}</li>);
    out.push(list.ordered ? <ol key={`o${out.length}`}>{items}</ol> : <ul key={`u${out.length}`}>{items}</ul>);
    list = null;
  };
  for (const raw of text.split("\n")) {
    const line = raw.trimEnd();
    const h = line.match(/^(#{1,4})\s+(.*)$/);
    const ul = line.match(/^\s*[-*•]\s+(.*)$/);
    const ol = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if (!line.trim()) {
      flushPara();
      flushList();
    } else if (h) {
      flushPara();
      flushList();
      const Tag = h[1].length <= 2 ? "h3" : "h4";
      out.push(<Tag key={`h${out.length}`}>{inline(h[2], `h${out.length}`)}</Tag>);
    } else if (ul || ol) {
      flushPara();
      const ordered = Boolean(ol);
      if (!list || list.ordered !== ordered) {
        flushList();
        list = { ordered, items: [] };
      }
      list.items.push((ul ?? ol)![1]);
    } else if (list && /^\s{2,}\S/.test(raw)) {
      list.items[list.items.length - 1] += " " + line.trim();
    } else {
      flushList();
      para.push(line.trim());
    }
  }
  flushPara();
  flushList();
  return <>{out}</>;
}
