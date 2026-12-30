export const id = () => crypto.randomUUID() as string;
export const today = () => new Date().toLocaleDateString("sv-SE");
export const project = () => ({
  ID: id(),
  Format: "3",
  Projektnamn: "",
  Projektnummer: "",
  Projektledare: "",
  Beskrivning: "",
  Projektstart: today(),
  Måldatum: "",
  Projektstatus: "Planering",
  Version: "",
  Statusdatum: "",
});
export const phase = () => ({
  ID: id(),
  Fasnamn: "",
  Ordning: 1,
  Beskrivning: "",
  Ansvarig: "",
  Färg: "#2755ad",
  Tidigast: "",
  Måldatum: "",
  Väntetid: 0,
  Plandagar: 0,
  Kommentar: "",
});
export const task = () => ({
  ID: id(),
  Aktivitet: "",
  Fas: "",
  Beskrivning: "",
  Ansvarig: "",
  Prioritet: "Normal",
  Start: "",
  Tidigast: "",
  Dagar: 1,
  Timmar: 0,
  Faktisktimmar: 0,
  Procent: 0,
  Deadline: "",
  FaktiskStart: "",
  FaktisktSlut: "",
  Kommentar: "",
  Blockeringsorsak: "",
  Färg: "#3478eb",
});
export const link = () => ({
  ID: id(),
  Från: "",
  Till: "",
  Typ: "FS",
  Förskjutning: 0,
});
export const resource = () => ({
  ID: id(),
  Namn: "",
  Roll: "",
  Avdelning: "",
  Kapacitet: 8,
  Tillgänglighet: 100,
  Timkostnad: "" as number | "",
  Kommentar: "",
});
export const rule = () => ({
  Datum: today(),
  Slutdatum: today(),
  Typ: "Ledig",
  Kommentar: "",
});
export const schema = {
  Projekt: project(),
  Faser: phase(),
  Aktiviteter: task(),
  Beroenden: link(),
  Resurser: resource(),
  Resurstilldelning: { AktivitetsID: "", ResursID: "" },
  Kalender: rule(),
  Basplan: {
    ID: "",
    Objekt: "",
    Namn: "",
    Start: "",
    Slut: "",
    Dagar: 0,
    Skapad: "",
  },
  Inställningar: {
    Arbetsdagar: "12345",
    Arbetstimmar: 8,
    Fasbyte: "Samma dag",
  },
};
export type Plan = { [K in keyof typeof schema]: (typeof schema)[K][] };
export type Task = Plan["Aktiviteter"][number];

// A copy represents new work. Keep the estimate and leave the actuals on the original.
export function copyTaskPlan(source: Task): Task {
  return {
    ...source,
    ID: id(),
    Faktisktimmar: 0,
    FaktiskStart: "",
    FaktisktSlut: "",
    Procent: 0,
  };
}

export const fresh = (): Plan => ({
  Projekt: [project()],
  Faser: [],
  Aktiviteter: [],
  Beroenden: [],
  Resurser: [],
  Resurstilldelning: [],
  Kalender: [],
  Basplan: [],
  Inställningar: [{ ...schema.Inställningar }],
});
export const dates =
  "Projektstart Måldatum Statusdatum Tidigast Start Deadline FaktiskStart FaktisktSlut Datum Slutdatum Slut Skapad".split(
    " ",
  );
export const statuses = ["Ej påbörjad", "Pågående", "Slutförd"];
export const status = (a: Pick<Task, "Procent">) =>
  statuses[a.Procent === 100 ? 2 : a.Procent ? 1 : 0];
export const choices: Record<string, string[]> = {
  Fasbyte: ["Samma dag", "Nästa arbetsdag"],
  Typ: ["FS", "SS", "FF", "SF"],
  Prioritet: ["Låg", "Normal", "Hög"],
  Projektstatus: ["Planering", "Pågående", "Pausat", "Avslutat"],
};
export const exceptions = ["Ledig", "Helgdag", "Semester", "Arbetsdag"];
export function clean(p: Plan, ids: string[]) {
  p.Aktiviteter = p.Aktiviteter.filter((a) => !ids.includes(a.ID));
  p.Beroenden = p.Beroenden.filter(
    (b) => !ids.includes(b.Från) && !ids.includes(b.Till),
  );
  p.Resurstilldelning = p.Resurstilldelning.filter(
    (r) => !ids.includes(r.AktivitetsID),
  );
}
