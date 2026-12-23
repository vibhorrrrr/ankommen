import { PDFDocument } from "pdf-lib";

/** What the student fills in (in English); the landlord checks it and signs. */
export type WgbInput = {
  people: string[]; // full names of everyone moving in, up to 10
  moveIn: string; // YYYY-MM-DD
  address: string; // "35037 Marburg, Biegenstraße 1"
  location: string; // floor / flat number, e.g. "2. OG links, Whg. 4"
  landlordName: string;
  landlordAddress: string;
  agent: string; // person acting for the landlord, if any
  landlordIsOwner: boolean;
  ownerName: string;
  ownerAddress: string;
};

export function germanDate(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : iso;
}

export function validate(i: WgbInput): string[] {
  const errs: string[] = [];
  const people = i.people.map((p) => p.trim()).filter(Boolean);
  if (people.length === 0) errs.push("Add at least one person who is moving in.");
  if (people.length > 10) errs.push("The form has room for 10 people.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(i.moveIn)) errs.push("Add the move-in date.");
  if (!/\b\d{5}\b/.test(i.address)) errs.push("The flat's address needs a 5-digit postcode.");
  if (!i.landlordName.trim() || !i.landlordAddress.trim()) errs.push("The landlord's name and address are required (§ 19 (3) BMG).");
  if (!i.landlordIsOwner && (!i.ownerName.trim() || !i.ownerAddress.trim())) errs.push("If the landlord is not the owner, the owner's name and address are required too.");
  return errs;
}

/** Fill Marburg's Wohnungsgeberbestätigung. Place, date and signature are left for the landlord. */
export async function fillWgb(template: ArrayBuffer | Uint8Array, i: WgbInput): Promise<Uint8Array> {
  const doc = await PDFDocument.load(template);
  const form = doc.getForm();
  const people = i.people.map((p) => p.trim()).filter(Boolean).slice(0, 10);
  people.forEach((name, k) => form.getTextField(String(k + 1)).setText(name));
  if (people.length > 4) form.getCheckBox("weitere Personen siehe Rückseite").check();
  form.getTextField("Datum").setText(germanDate(i.moveIn));
  form.getTextField("PLZ Ort Straße").setText(i.address.trim());
  form.getTextField("Lagebeschreibung").setText(i.location.trim());
  form.getTextField("Name Wohnungsinhaber").setText(i.landlordName.trim());
  form.getTextField("Anschrift Wohnungsinhaber").setText(i.landlordAddress.trim());
  form.getTextField("Beauftragte Person").setText(i.agent.trim());
  form.getRadioGroup("Group1").select(i.landlordIsOwner ? "Auswahl1" : "Auswahl2");
  if (!i.landlordIsOwner) {
    form.getTextField("Name Eigentümer").setText(i.ownerName.trim());
    form.getTextField("Anschrift Eigentümer").setText(i.ownerAddress.trim());
  }
  return doc.save();
}
