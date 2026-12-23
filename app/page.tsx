"use client";

import { useEffect, useRef, useState } from "react";
import type { Answer, Footnote } from "@/lib/answer";
import { Markdown } from "./Markdown";

type Item = { id: number; question: string; answer?: Answer & { truncated?: boolean }; error?: string };

const TOPICS: [string, string][] = [
  ["Register my address", "I just moved into a flat in Marburg. How do I register my address (Anmeldung), and what do I need to bring?"],
  ["Residence permit", "I'm a non-EU student in Marburg. How do I apply for my student residence permit, and what documents do I need?"],
  ["Extend my permit", "My student residence permit expires soon. How do I extend it in Marburg?"],
  ["How much can I work?", "How many days or hours can I work per year as a non-EU student, and what counts towards the limit?"],
  ["Health insurance", "Which health insurance do I need as an international student, and does it matter if I'm over 30?"],
  ["Rundfunkbeitrag", "Do I have to pay the Rundfunkbeitrag as a student living in a shared flat, and can I be exempted?"],
  ["Tax ID", "How do I get my tax ID (Steuer-ID) after I move to Germany?"],
  ["Wohngeld", "Can I get housing benefit (Wohngeld) as a student?"],
  ["Blocked account", "How much money do I need to prove for my student residence permit?"],
];

function plain(a: Answer): string {
  return a.markdown.replace(/⟦\d+⟧/g, "");
}

export default function Home() {
  const [items, setItems] = useState<Item[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [items]);

  async function ask(question: string) {
    const q = question.trim();
    if (!q || busy) return;
    const id = Date.now();
    const history = items
      .filter((it) => it.answer)
      .slice(-3)
      .flatMap((it) => [
        { role: "user", content: it.question },
        { role: "assistant", content: plain(it.answer!) },
      ]);
    setItems((xs) => [...xs, { id, question: q }]);
    setText("");
    setBusy(true);
    try {
      const r = await fetch("/api/ask", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: q, history }) });
      const data = await r.json();
      setItems((xs) => xs.map((it) => (it.id === id ? (r.ok ? { ...it, answer: data } : { ...it, error: data.error ?? "Something went wrong." }) : it)));
    } catch {
      setItems((xs) => xs.map((it) => (it.id === id ? { ...it, error: "Connection failed. Please try again." } : it)));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <main className="wrap">
        <div className="top">
          <h1 className="brand">
            ankommen<span>.</span>
          </h1>
          <nav className="nav">
            <a href="/forms/wohnungsgeber">Fill a form</a>
            <a href="/sources">Sources</a>
            <a href="https://github.com/vibhorrrrr/ankommen">GitHub</a>
          </nav>
        </div>
        <p className="lede">
          German paperwork for international students in Marburg, explained in English. Every answer links to the sentence on the official page it comes from.
        </p>

        {items.length === 0 && (
          <div className="topics">
            {TOPICS.map(([label, q]) => (
              <button key={label} className="chip" type="button" onClick={() => ask(q)}>
                {label}
              </button>
            ))}
          </div>
        )}

        <div className="thread" aria-live="polite">
          {items.map((it) => (
            <div key={it.id} className="thread">
              <div className="q">{it.question}</div>
              <div className="a">
                {it.answer ? <AnswerView id={it.id} answer={it.answer} /> : it.error ? <p className="err">{it.error}</p> : <p className="thinking">Reading the official sources</p>}
              </div>
            </div>
          ))}
        </div>
        <div ref={endRef} />
      </main>

      <div className="composer">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(text);
          }}
        >
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                ask(text);
              }
            }}
            placeholder="Ask about Anmeldung, your residence permit, insurance, work…"
            rows={1}
            maxLength={1500}
            aria-label="Your question"
          />
          <button className="send" type="submit" disabled={busy || !text.trim()}>
            Ask
          </button>
        </form>
        <p className="fine">Legal information from official sources, not legal advice. For your individual case, ask the office or a counselling service.</p>
      </div>
    </>
  );
}

function AnswerView({ id, answer }: { id: number; answer: Answer & { truncated?: boolean } }) {
  const jump = (n: number) => {
    const el = document.getElementById(`src-${id}-${n}`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    (el.querySelector("details") as HTMLDetailsElement | null)?.setAttribute("open", "");
    el.classList.remove("flash");
    void el.offsetWidth;
    el.classList.add("flash");
  };
  return (
    <>
      <Markdown text={answer.markdown} onMark={jump} />
      {answer.truncated && <p className="notice">This answer was cut short. Ask a narrower question for the rest.</p>}
      {answer.footnotes.length === 0 ? (
        <p className="notice">No official source was cited for this answer. Treat it with care and check with the office.</p>
      ) : (
        <div className="sources">
          <h4>Official sources</h4>
          {answer.footnotes.map((f: Footnote) => (
            <div key={f.n} id={`src-${id}-${f.n}`} className="src">
              <span className="n">{f.n}</span>
              <a href={f.url} target="_blank" rel="noreferrer">
                {f.title}
              </a>{" "}
              <span className="meta">
                · {f.publisher} · checked {f.fetched}
              </span>
              <details>
                <summary>
                  Quoted from the page ({f.quotes.length} {f.quotes.length === 1 ? "passage" : "passages"})
                </summary>
                {f.quotes.map((q, i) => (
                  <blockquote key={i} lang="de">
                    {q}
                  </blockquote>
                ))}
              </details>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
