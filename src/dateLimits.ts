import { ui, term } from "./locales";
import type { Plan, Task } from "./model";
import type { Schedule } from "./schedule";

export type DateRange = { min: string; max: string };
const lastDay = "2199-12-31";

export function projectDates(p: Plan): DateRange {
  const project = p.Projekt[0];
  return { min: project.Projektstart, max: project.Måldatum || lastDay };
}

export function intersect(a: DateRange, b: DateRange): DateRange {
  return {
    min: a.min > b.min ? a.min : b.min,
    max: a.max < b.max ? a.max : b.max,
  };
}

// Use the saved schedule. A date being edited must not move its own limits.
// A one-day task must not consume the rest of an explicitly planned phase.
export function taskDates(p: Plan, s: Schedule, phaseId: string): DateRange {
  const project = projectDates(p);
  const phase = s.phases.find((f) => f.ID === phaseId);
  if (!phase) return project;
  const planned = phase.Plandagar || phase.Måldatum;
  const min = planned ? phase.earliest : phase.start;
  let max = phase.Måldatum || lastDay;
  if (phase.Plandagar) {
    const start = s.cal.index(phase.earliest);
    max = s.cal.date(start + phase.Plandagar - 1, max);
  } else if (!planned && phase.days) max = phase.end;
  return intersect(project, { min, max });
}

export function within(range: DateRange, value: string) {
  return (
    !value || (value.length === 10 && value >= range.min && value <= range.max)
  );
}

export function dateHint(range: DateRange) {
  if (range.min > range.max) return ui.ingaGemensammaDatum;
  return range.max === lastDay
    ? ui.datumFrån + range.min
    : ui.valbaraDatum + range.min + " – " + range.max;
}

// Never block unrelated changes to an imported or delayed project.
export function checkTaskDates(p: Plan, s: Schedule, task: Task) {
  const old = s.get(task.ID);
  const range = taskDates(p, s, task.Fas);
  for (const key of ["Start", "Tidigast", "Deadline"] as const) {
    if (
      (old?.Fas !== task.Fas || task[key] !== old?.[key]) &&
      !within(range, task[key])
    )
      throw Error(
        [task.Aktivitet, term(key) + " " + task[key], dateHint(range)].join(
          " · ",
        ),
      );
  }
}
