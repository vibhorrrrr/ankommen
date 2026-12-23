import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { PDFDocument } from "pdf-lib";
import { fillWgb, germanDate, validate, type WgbInput } from "../lib/wgb.ts";

const base: WgbInput = {
  people: ["Ana Lima", "Ravi Shah", "", "Mei Chen", "Omar Haddad"],
  moveIn: "2026-10-01",
  address: "35037 Marburg, Biegenstraße 12",
  location: "2. OG links",
  landlordName: "Muster Immobilien GmbH",
  landlordAddress: "35039 Marburg, Am Grün 3",
  agent: "",
  landlordIsOwner: false,
  ownerName: "Petra Muster",
  ownerAddress: "35039 Marburg, Am Grün 3",
};

test("validation", () => {
  assert.deepEqual(validate(base), []);
  assert.equal(validate({ ...base, people: [""], address: "Marburg" }).length, 2);
  assert.match(validate({ ...base, ownerName: "" })[0], /owner/);
  assert.equal(germanDate("2026-10-01"), "01.10.2026");
});

test("fills the official Marburg form and leaves the signature to the landlord", async () => {
  const bytes = await fillWgb(readFileSync("public/forms/wohnungsgeberbestaetigung-marburg.pdf"), base);
  const form = (await PDFDocument.load(bytes)).getForm();
  assert.equal(form.getTextField("1").getText(), "Ana Lima");
  assert.equal(form.getTextField("3").getText(), "Mei Chen"); // empty lines are skipped
  assert.equal(form.getTextField("4").getText(), "Omar Haddad");
  assert.equal(form.getCheckBox("weitere Personen siehe Rückseite").isChecked(), false);
  assert.equal(form.getTextField("Datum").getText(), "01.10.2026");
  assert.equal(form.getRadioGroup("Group1").getSelected(), "Auswahl2");
  assert.equal(form.getTextField("Name Eigentümer").getText(), "Petra Muster");
  assert.equal(form.getTextField("Ort").getText(), undefined);
  assert.equal(form.getTextField("Datum2").getText(), undefined);
});

test("more than four people ticks 'see back page'", async () => {
  const people = ["A", "B", "C", "D", "E", "F"];
  const form = (await PDFDocument.load(await fillWgb(readFileSync("public/forms/wohnungsgeberbestaetigung-marburg.pdf"), { ...base, people }))).getForm();
  assert.equal(form.getCheckBox("weitere Personen siehe Rückseite").isChecked(), true);
  assert.equal(form.getTextField("6").getText(), "F");
});
