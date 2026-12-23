"use client";

import { useState } from "react";
import { fillWgb, validate, type WgbInput } from "@/lib/wgb";

const EMPTY: WgbInput = {
  people: [""],
  moveIn: "",
  address: "",
  location: "",
  landlordName: "",
  landlordAddress: "",
  agent: "",
  landlordIsOwner: true,
  ownerName: "",
  ownerAddress: "",
};

function Field(props: { label: string; de: string; hint?: string; children: React.ReactNode; id: string }) {
  return (
    <div className="field">
      <label htmlFor={props.id}>
        {props.label} <span className="de">({props.de})</span>
      </label>
      {props.children}
      {props.hint && <small>{props.hint}</small>}
    </div>
  );
}

export default function WohnungsgeberForm() {
  const [v, setV] = useState<WgbInput>(EMPTY);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof WgbInput>(k: K, val: WgbInput[K]) => setV((x) => ({ ...x, [k]: val }));

  async function download() {
    const errs = validate(v);
    setErrors(errs);
    if (errs.length) return;
    setBusy(true);
    try {
      const template = await (await fetch("/forms/wohnungsgeberbestaetigung-marburg.pdf")).arrayBuffer();
      const bytes = await fillWgb(template, v);
      const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = "Wohnungsgeberbestaetigung-ausgefuellt.pdf";
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setErrors(["The PDF could not be created. Please try again."]);
    } finally {
      setBusy(false);
    }
  }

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
      <h2 style={{ fontFamily: "var(--serif)", margin: "18px 0 6px" }}>Landlord confirmation (Wohnungsgeberbestätigung)</h2>
      <p className="lede">
        To register your address in Marburg you need this form, filled in and <strong>signed by your landlord</strong>. Answer in English below and we fill in the German
        form for you. Your landlord checks it, adds place, date and signature, and you bring it to the Stadtbüro. Nothing you type leaves your browser.
      </p>

      <div className="card">
        <Field id="p0" label="Who is moving in?" de="Personen" hint="Full names as in your passport, one per line. Up to 10 people.">
          {v.people.map((p, k) => (
            <input
              key={k}
              id={`p${k}`}
              value={p}
              placeholder={k === 0 ? "e.g. Ana Lima" : "Another person"}
              onChange={(e) => set("people", v.people.map((x, j) => (j === k ? e.target.value : x)))}
            />
          ))}
          {v.people.length < 10 && (
            <button type="button" className="chip" style={{ justifySelf: "start" }} onClick={() => set("people", [...v.people, ""])}>
              + Add a person
            </button>
          )}
        </Field>
        <div className="row">
          <Field id="movein" label="Move-in date" de="am … eingezogen">
            <input id="movein" type="date" value={v.moveIn} onChange={(e) => set("moveIn", e.target.value)} />
          </Field>
          <Field id="loc" label="Floor / flat" de="Stockwerk, Wohnungsnummer" hint='e.g. "2. OG links, Whg. 4" (OG = floor)'>
            <input id="loc" value={v.location} onChange={(e) => set("location", e.target.value)} />
          </Field>
        </div>
        <Field id="addr" label="Address of the flat" de="PLZ, Ort, Straße, Hausnummer" hint="e.g. 35037 Marburg, Biegenstraße 12">
          <input id="addr" value={v.address} onChange={(e) => set("address", e.target.value)} />
        </Field>
      </div>

      <div className="card">
        <Field id="ll" label="Landlord's name" de="Name des Wohnungsgebers" hint="The person or company you rent from (on your rental contract).">
          <input id="ll" value={v.landlordName} onChange={(e) => set("landlordName", e.target.value)} />
        </Field>
        <Field id="lla" label="Landlord's address" de="Anschrift des Wohnungsgebers">
          <input id="lla" value={v.landlordAddress} onChange={(e) => set("landlordAddress", e.target.value)} />
        </Field>
        <Field id="agent" label="Someone acting for the landlord (optional)" de="Beauftragte Person" hint="e.g. a property management company.">
          <input id="agent" value={v.agent} onChange={(e) => set("agent", e.target.value)} />
        </Field>
        <Field id="own" label="Does the landlord own the flat?" de="Eigentümer">
          <select id="own" value={v.landlordIsOwner ? "yes" : "no"} onChange={(e) => set("landlordIsOwner", e.target.value === "yes")}>
            <option value="yes">Yes, the landlord is the owner</option>
            <option value="no">No (e.g. you sublet from a tenant)</option>
          </select>
        </Field>
        {!v.landlordIsOwner && (
          <div className="row">
            <Field id="on" label="Owner's name" de="Name des Eigentümers">
              <input id="on" value={v.ownerName} onChange={(e) => set("ownerName", e.target.value)} />
            </Field>
            <Field id="oa" label="Owner's address" de="Anschrift des Eigentümers">
              <input id="oa" value={v.ownerAddress} onChange={(e) => set("ownerAddress", e.target.value)} />
            </Field>
          </div>
        )}
      </div>

      {errors.length > 0 && (
        <ul className="err" role="alert">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
      <button className="btn" type="button" onClick={download} disabled={busy}>
        {busy ? "Creating PDF…" : "Download the filled form (PDF)"}
      </button>

      <div className="card" style={{ marginTop: 22 }}>
        <strong>Next steps</strong>
        <ol className="steps">
          <li>Give the PDF to your landlord to check and sign. Only the landlord (or their representative) may sign it; confirming a move-in that did not happen is an offence (§ 19, § 54 BMG).</li>
          <li>Register at the Stadtbüro within two weeks of moving in. Ask ankommen what to bring.</li>
        </ol>
        <small>
          Form: <a href="https://www.marburg.de/buergerservice/dienstleistungen/wohnungsgeberbestaetigung-900000512-0.html?myMedium=1">Universitätsstadt Marburg</a>. ankommen fills in the official form; it does not change it.
        </small>
      </div>
    </main>
  );
}
