import { ui, term } from "./locales";
import { status, type Plan } from "./model";
import { progress, type Schedule, type Row } from "./schedule";
export const labelFields = [
  "Namn",
  "Startdatum",
  "Slutdatum",
  "Beskrivning",
  "Ansvarig",
  "Resurser",
  "Färdiggrad",
  "Varaktighet",
  "Status",
  "Deadline",
  "Kommentar",
] as const;
export type Label = (typeof labelFields)[number];
export type LabelOptions = Record<"Projekt" | "Faser" | "Aktiviteter", Label[]>;
export const defaults: LabelOptions = {
  Projekt: ["Startdatum", "Slutdatum", "Färdiggrad"],
  Faser: ["Slutdatum", "Färdiggrad"],
  Aktiviteter: ["Namn", "Resurser"],
};
export function barText(p: Plan, s: Schedule, options: LabelOptions) {
  const resources = new Map(p.Resurser.map((r) => [r.ID, r.Namn]));
  const assignments = new Map<string, string[]>();
  for (const a of p.Resurstilldelning) {
    const names = assignments.get(a.AktivitetsID) || [];
    names.push(resources.get(a.ResursID)!);
    assignments.set(a.AktivitetsID, names);
  }
  return (row?: Row | Schedule["phases"][number]) => {
    const phase = row && "Fasnamn" in row ? row : undefined;
    const task = row && "Aktivitet" in row ? row : undefined;
    const info = p.Projekt[0],
      fields = options[task ? "Aktiviteter" : phase ? "Faser" : "Projekt"];
    const list = task ? [task] : phase?.list || s.list;
    const percent = task?.Procent ?? phase?.percent ?? progress(list);
    const obj: Record<Label, string> = {
      Namn: task?.Aktivitet ?? phase?.Fasnamn ?? info.Projektnamn,
      Startdatum: row?.start || info.Projektstart,
      Slutdatum: row?.end || s.end,
      Beskrivning: row?.Beskrivning ?? info.Beskrivning,
      Ansvarig: row?.Ansvarig ?? info.Projektledare,
      Resurser: fields.includes("Resurser")
        ? [...new Set(list.flatMap((a) => assignments.get(a.ID) || []))].join(
            ", ",
          )
        : "",
      Färdiggrad: percent + " %",
      Varaktighet:
        (task?.Dagar ?? phase?.days ?? s.cal.index(s.end) + 1) + ui.d,
      Status: term(
        task
          ? status(task)
          : phase
            ? status({ Procent: percent })
            : info.Projektstatus,
      ),
      Deadline: task?.Deadline ?? phase?.Måldatum ?? info.Måldatum,
      Kommentar: row?.Kommentar || "",
    };
    return fields
      .map((k) => obj[k])
      .filter(Boolean)
      .join(" · ");
  };
}
