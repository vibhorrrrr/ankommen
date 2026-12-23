import assert from "node:assert/strict";
import { test } from "node:test";
import { buildAnswer } from "../lib/answer.ts";

const S = [
  { id: "a", title: "A", publisher: "City", url: "https://a", fetched: "2026-12-23" },
  { id: "b", title: "B", publisher: "Uni", url: "https://b", fetched: "2026-12-23" },
];

test("numbers sources by first use and keeps quotes", () => {
  const a = buildAnswer(
    [
      { type: "text", text: "You must register within two weeks.", citations: [{ type: "char_location", cited_text: "innerhalb von zwei Wochen ", document_index: 1 }] },
      { type: "text", text: "\n\n## Where\nAt the Stadtbüro.", citations: [{ type: "char_location", cited_text: "Stadtbüro", document_index: 0 }, { type: "char_location", cited_text: "Stadtbüro", document_index: 0 }] },
      { type: "text", text: " Bring your passport.", citations: [{ type: "char_location", cited_text: "Pass", document_index: 1 }] },
    ],
    S,
  );
  assert.equal(a.markdown, "You must register within two weeks.⟦1⟧\n\n## Where\nAt the Stadtbüro.⟦2⟧ Bring your passport.⟦1⟧");
  assert.deepEqual(a.footnotes.map((f) => [f.n, f.sourceId, f.quotes]), [[1, "b", ["innerhalb von zwei Wochen", "Pass"]], [2, "a", ["Stadtbüro"]]]);
});

test("ignores unknown documents and non-text blocks", () => {
  const a = buildAnswer([{ type: "thinking" }, { type: "text", text: "Hi", citations: [{ type: "char_location", cited_text: "x", document_index: 9 }] }], S);
  assert.equal(a.markdown, "Hi");
  assert.equal(a.footnotes.length, 0);
});
