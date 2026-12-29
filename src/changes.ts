import { ui } from "./locales";
import type { Plan, Task } from "./model";
import { schedule } from "./schedule";
import { checkTaskDates } from "./dateLimits";
export type Patch = Partial<
  Pick<
    Task,
    | "Fas"
    | "Prioritet"
    | "Ansvarig"
    | "Start"
    | "Dagar"
    | "Procent"
    | "Deadline"
    | "Färg"
    | "Blockeringsorsak"
  >
>;
export function batch(
  plan: Plan,
  ids: Set<string>,
  patch: Patch,
  resource?: string,
) {
  if (
    (patch.Dagar !== undefined && typeof patch.Dagar !== "number") ||
    (patch.Procent !== undefined && typeof patch.Procent !== "number")
  )
    throw Error(ui.angeEttTal);
  if (!ids.size) throw Error(ui.väljMinstEnAktivitet);
  if (!Object.keys(patch).length && resource === undefined)
    throw Error(ui.väljVilkaFältSomSkaÄndras);
  const next = structuredClone(plan);
  const previous =
    patch.Fas || patch.Start || patch.Deadline ? schedule(plan) : undefined;
  for (const a of next.Aktiviteter)
    if (ids.has(a.ID)) {
      Object.assign(a, patch);
      if (previous) checkTaskDates(plan, previous, a);
    }
  if (resource !== undefined) {
    next.Resurstilldelning = next.Resurstilldelning.filter(
      (r) => !ids.has(r.AktivitetsID),
    );
    if (resource)
      for (const id of ids)
        next.Resurstilldelning.push({ AktivitetsID: id, ResursID: resource });
  }
  const result = schedule(next);
  return { next, result };
}
type Change = {
  sheet: string;
  name: string;
  type: string;
  fields: { key: string; before: string; after: string }[];
};
function comparable(plan: Plan) {
  const s = schedule(plan),
    rows = new Map<
      string,
      { name: string; sheet: string; data: Record<string, string | number> }
    >();
  const tasks = new Map(plan.Aktiviteter.map((t) => [t.ID, t.Aktivitet])),
    resources = new Map(plan.Resurser.map((r) => [r.ID, r.Namn]));
  const phases = new Map(s.phases.map((f) => [f.ID, f]));
  for (const sheet of Object.keys(plan) as (keyof Plan)[]) {
    plan[sheet].forEach((value, i) => {
      const data: Record<string, string | number> = { ...value };
      const id = String(
        data.ID ??
          (sheet === "Resurstilldelning"
            ? JSON.stringify([data.AktivitetsID, data.ResursID])
            : i),
      );
      let name = String(
        data.Projektnamn ||
          data.Aktivitet ||
          data.Fasnamn ||
          data.Namn ||
          data.Datum ||
          sheet,
      );
      if (sheet === "Beroenden")
        name =
          tasks.get(String(data.Från)) + " → " + tasks.get(String(data.Till));
      if (sheet === "Resurstilldelning")
        name =
          tasks.get(String(data.AktivitetsID)) +
          " · " +
          resources.get(String(data.ResursID));
      if (sheet === "Aktiviteter" || sheet === "Faser") {
        const r = sheet === "Aktiviteter" ? s.get(id) : phases.get(id)!;
        data["Beräknad start"] = r.start;
        data["Beräknat slut"] = r.end;
        if ("float" in r) data["Glapp"] = r.float;
      }
      rows.set(JSON.stringify([sheet, id]), { sheet, name, data });
    });
  }
  return { rows, end: s.end, start: plan.Projekt[0].Projektstart };
}
export function compare(before: Plan, after: Plan) {
  const a = comparable(before),
    b = comparable(after),
    changes: Change[] = [];
  for (const id of new Set([...a.rows.keys(), ...b.rows.keys()])) {
    const x = a.rows.get(id),
      y = b.rows.get(id),
      r = y || x!;
    const fields = Object.keys(r.data)
      .filter((k) => x?.data[k] !== y?.data[k])
      .map((key) => ({
        key,
        before: String(x?.data[key] ?? ""),
        after: String(y?.data[key] ?? ""),
      }));
    if (fields.length)
      changes.push({
        sheet: r.sheet,
        name: r.name,
        type: !x ? ui.tillagd : !y ? ui.borttagen : ui.ändrad,
        fields,
      });
  }
  return {
    changes,
    start: [a.start, b.start],
    end: [a.end, b.end],
    same: before.Projekt[0].ID === after.Projekt[0].ID,
  };
}
