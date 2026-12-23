import { loadKb } from "@/lib/kb";

export const metadata = { title: "Sources · ankommen" };

export default function Sources() {
  const docs = loadKb();
  return (
    <main className="wrap">
      <div className="top">
        <a href="/" className="brand" style={{ textDecoration: "none", color: "inherit" }}>
          ankommen<span>.</span>
        </a>
        <nav className="nav">
          <a href="/">Ask a question</a>
        </nav>
      </div>
      <h2 style={{ fontFamily: "var(--serif)", margin: "18px 0 6px" }}>Official sources</h2>
      <p className="lede">
        ankommen answers only from these pages. A scheduled job re-reads every page and flags any that changed, so answers are re-checked when the official text changes.
      </p>
      <div className="card">
        {docs.map((d) => (
          <div key={d.id} className="src">
            <a href={d.url} target="_blank" rel="noreferrer">
              {d.title}
            </a>{" "}
            <span className="meta">
              · {d.publisher} · content from {d.fetched}, checked {d.checked}
            </span>
          </div>
        ))}
      </div>
    </main>
  );
}
