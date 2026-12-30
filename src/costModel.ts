import type { Plan, Task } from "./model";

type Resource = Plan["Resurser"][number];
export type Amount = {
  hours: number;
  ore: number;
  unpriced: number;
  priced: boolean;
};

export function parseRate(input: string): Resource["Timkostnad"] {
  const value = input.trim();
  if (!value) return "";
  return /^\d+([.,]\d{1,2})?$/.test(value)
    ? Number(value.replace(",", "."))
    : NaN;
}

export function parseHours(input: string) {
  const text = input.trim().replace(",", ".");
  return /^(\d+([.]\d*)?|[.]\d+)$/.test(text) ? Number(text) : NaN;
}

export function reportedHours(current: number, entry: string, add: boolean) {
  const value = parseHours(entry);
  return add ? Number((current + value).toFixed(10)) : value;
}

// Hours are the effort of the whole task. Split them even when a price
// is missing. Round once per activity, then sum whole öre.
function amount(hours: number, people: Resource[]): Amount {
  let totalRate = 0,
    count = 0;
  for (const person of people) {
    if (person.Timkostnad === "") continue;
    totalRate += Math.round(person.Timkostnad * 100);
    count++;
  }
  const n = people.length || 1;
  const raw = (hours * totalRate) / n;
  return {
    hours,
    ore: Math.round(raw + raw * Number.EPSILON),
    unpriced: (hours * (n - count)) / n,
    priced: count > 0 && (hours > 0 || count === n),
  };
}

export function activityCost(
  task: Pick<Task, "Timmar" | "Faktisktimmar">,
  people: Resource[],
) {
  return {
    estimate: amount(task.Timmar, people),
    actual: amount(task.Faktisktimmar, people),
  };
}

function sum(rows: ReturnType<typeof activityCost>[]) {
  function total(key: "estimate" | "actual") {
    const result: Amount = { hours: 0, ore: 0, unpriced: 0, priced: false };
    for (const row of rows) {
      const item = row[key];
      result.hours += item.hours;
      result.ore += item.ore;
      result.unpriced += item.unpriced;
      if (item.priced && item.hours > 0) result.priced = true;
    }
    if (!result.hours) result.priced = rows.some((row) => row[key].priced);
    return result;
  }
  return { estimate: total("estimate"), actual: total("actual") };
}

export function costs(p: Plan) {
  const resources = new Map(p.Resurser.map((r) => [r.ID, r]));
  const assigned = new Map<string, Resource[]>();
  for (const link of p.Resurstilldelning) {
    const people = assigned.get(link.AktivitetsID) ?? [];
    people.push(resources.get(link.ResursID)!);
    assigned.set(link.AktivitetsID, people);
  }
  const rows = p.Aktiviteter.map((task) => {
    const people = assigned.get(task.ID) ?? [];
    return { task, people, ...activityCost(task, people) };
  });
  const groups = new Map<string, typeof rows>();
  for (const row of rows) {
    const group = groups.get(row.task.Fas) ?? [];
    group.push(row);
    groups.set(row.task.Fas, group);
  }
  const phases = p.Faser.map((phase) => {
    const items = groups.get(phase.ID) ?? [];
    return { phase, items, ...sum(items) };
  });
  return { rows, phases, ...sum(rows) };
}
