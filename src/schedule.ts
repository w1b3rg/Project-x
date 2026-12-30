import { ui, term } from "./locales";
import { calendar, day, iso } from "./calendar";
import {
  dates,
  choices,
  exceptions,
  schema,
  today,
  type Plan,
  type Task,
} from "./model";
export const progress = (list: Task[]) =>
  Math.round(
    list.reduce((n, a) => n + a.Dagar * a.Procent, 0) /
      (list.reduce((n, a) => n + a.Dagar, 0) || 1),
  );
export type Location = (
  sheet: keyof Plan,
  index: number,
  field: string,
  message: string,
) => Error;
const defaultLocation: Location = (sheet, i, field, message) =>
  Error(term(sheet) + ui.rad + (i + 2) + ", " + term(field) + " · " + message);
export function validate(p: Plan, cell: Location = defaultLocation) {
  const ids = new Set<string>();
  for (const k of ["Projekt", "Inställningar"] as const)
    if (p[k].length !== 1)
      throw cell(
        k,
        p[k].length > 1 ? 1 : 0,
        Object.keys(schema[k])[0],
        ui.angeExaktEnDatarad,
      );
  if (p.Projekt[0].Format !== "3")
    throw cell("Projekt", 0, "Format", ui.ogiltigtFilformat);
  for (const k of Object.keys(schema) as (keyof Plan)[])
    p[k].forEach((row, i) => {
      const r = row as Record<string, any>;
      for (const [key, value] of Object.entries(schema[k])) {
        const x = r[key],
          bad = (why: string) => {
            throw cell(k, i, key, why);
          };
        if (key === "Timkostnad") {
          if (
            x !== "" &&
            (typeof x !== "number" ||
              !Number.isFinite(x) ||
              x < 0 ||
              x > 100000 ||
              Math.round(x * 100) / 100 !== x)
          )
            bad(ui.ogiltigTimkostnad);
          continue;
        }
        if (typeof x !== typeof value) bad(ui.kontrolleraDatatyp);
        if (
          [
            "ID",
            "Projektnamn",
            "Projektstart",
            "Fasnamn",
            "Aktivitet",
            "Namn",
            "Datum",
            "Slutdatum",
            "Skapad",
          ].includes(key) &&
          !x.trim()
        )
          bad(ui.angeEttVärde);
        if (key === "ID" && k !== "Basplan") {
          if (ids.has(x)) bad(ui.angeEttUniktID);
          ids.add(x);
        }
        if (
          dates.includes(key) &&
          x &&
          (!Number.isFinite(day(x)) ||
            iso(day(x)) !== x ||
            x < "1970" ||
            x > "2200")
        )
          bad(ui.angeÅÅÅÅMMDD19702199);
        if (
          typeof x === "number" &&
          (!Number.isFinite(x) ||
            x > 100000 ||
            x < (key === "Förskjutning" ? -10000 : 0) ||
            (!/timmar|Kapacitet/i.test(key) && !Number.isInteger(x)) ||
            (["Procent", "Tillgänglighet"].includes(key) && x > 100) ||
            (["Arbetstimmar", "Kapacitet"].includes(key) && x > 24))
        )
          bad(ui.kontrolleraTaletsIntervall);
        if (key === "Arbetstimmar" && x <= 0) bad(ui.angeEttPositivtTimantal);
        if (key === "Arbetsdagar" && new Set(x).size !== x.length)
          bad(ui.angeVarjeVeckodagEnGång);
        if (key === "Arbetsdagar" && !/^[1-7]+$/.test(x))
          bad(ui.väljArbetsdagar17);
        if (key === "Färg" && !/^#[\da-f]{6}$/i.test(x)) bad(ui.angeRRGGBB);
        if (
          choices[key] &&
          !(k === "Kalender" ? exceptions : choices[key]).includes(x)
        )
          bad(ui.väljGiltigtAlternativ);
        if (
          (key === "Slutdatum" && x < r.Datum) ||
          (key === "FaktisktSlut" && x && x < r.FaktiskStart)
        )
          bad(ui.slutFöreStart);
      }
    });
  const historical = new Set<string>();
  p.Basplan.forEach((b, i) => {
    if (historical.has(b.ID)) throw cell("Basplan", i, "ID", ui.uniktBasplanID);
    if (!["Projekt", "Fas", "Aktivitet", "Milstolpe"].includes(b.Objekt))
      throw cell(
        "Basplan",
        i,
        "Objekt",
        ui.angeProjektFasAktivitetEllerMilstolpe,
      );
    if (b.Objekt === "Projekt" && b.ID !== p.Projekt[0].ID)
      throw cell("Basplan", i, "ID", ui.angeProjektetsID);
    if (!b.Start && (b.Slut || b.Objekt !== "Fas"))
      throw cell("Basplan", i, "Start", ui.angeStartdatum);
    if (b.Start > b.Slut || (!b.Slut && b.Objekt !== "Fas"))
      throw cell("Basplan", i, "Slut", ui.kontrolleraSlutdatum);
    historical.add(b.ID);
  });
  if (p.Basplan.length && !p.Basplan.some((b) => b.Objekt === "Projekt"))
    throw cell("Basplan", 0, "Objekt", ui.återställRadenFörProjektet);
  const pairs = new Set();
  const resources = new Set(p.Resurser.map((r) => r.ID)),
    tasks = new Set(p.Aktiviteter.map((t) => t.ID));
  p.Resurstilldelning.forEach((r, i) => {
    const key = JSON.stringify([r.AktivitetsID, r.ResursID]);
    if (!tasks.has(r.AktivitetsID))
      throw cell(
        "Resurstilldelning",
        i,
        "AktivitetsID",
        ui.väljEnBefintligAktivitet,
      );
    if (!resources.has(r.ResursID))
      throw cell("Resurstilldelning", i, "ResursID", ui.väljEnBefintligResurs);
    if (pairs.has(key))
      throw cell("Resurstilldelning", i, "ResursID", ui.taBortDubbletten);
    pairs.add(key);
  });
}
export function schedule(p: Plan, cell: Location = defaultLocation) {
  validate(p, cell);
  const cal = calendar(p),
    { index, date, diff } = cal,
    P = p.Projekt[0],
    now = P.Statusdatum || today();
  function checkedDate(
    i: number,
    sheet: "Aktiviteter" | "Faser",
    row: object,
    field: string,
  ) {
    try {
      const value = date(i);
      if (value < "2200") return value;
    } catch {
      // Include the source cell when the calendar cannot reach the requested day.
    }
    throw cell(
      sheet,
      (p[sheet] as object[]).indexOf(row),
      field,
      ui.planenMåsteSlutaFöreÅr2200,
    );
  }
  const order = new Map(
    p.Faser.map((f, i) => {
      if (f.Ordning !== i + 1)
        throw cell(
          "Faser",
          i,
          "Ordning",
          ui.numreraFrån1UtanLuckorEllerDubbletter,
        );
      return [f.ID, i];
    }),
  );
  const tasks = new Map(
    p.Aktiviteter.map((a, i) => {
      if (!order.has(a.Fas))
        throw cell("Aktiviteter", i, "Fas", ui.angeEttIDFrånFaser);
      return [
        a.ID,
        {
          ...a,
          sourceRow: i,
          start: "",
          end: "",
          es: Math.max(0, index(a.Start), index(a.Tidigast)),
          span: Math.max(0, a.Dagar - 1),
          ls: 0,
          float: 0,
          free: 0,
          latest: "",
          latestEnd: "",
          late: false,
          risk: false,
          delta: 0,
          reason: ui.startgräns,
          incoming: [] as Plan["Beroenden"],
          outgoing: [] as Plan["Beroenden"],
        },
      ];
    }),
  );
  type Node = NonNullable<ReturnType<typeof tasks.get>>;
  const get = (id: string) => tasks.get(id)!;
  p.Beroenden.forEach((b, i) => {
    const a = get(b.Från),
      t = get(b.Till);
    if (!a || !t)
      throw cell(
        "Beroenden",
        i,
        a ? "Till" : "Från",
        ui.angeEttIDFrånAktiviteter,
      );
    if (order.get(a.Fas)! > order.get(t.Fas)!)
      throw cell(
        "Beroenden",
        i,
        "Till",
        ui.kontrolleraFasordningenLänkenGårBakåt,
      );
    if (t.incoming.some((x) => x.Från === b.Från))
      throw cell("Beroenden", i, "Till", ui.taBortDubblaLänkar);
    t.incoming.push(b);
    a.outgoing.push(b);
  });
  const offset = (b: Plan["Beroenden"][number]) =>
    b.Förskjutning +
    {
      FS: get(b.Från).span + 1,
      SS: 0,
      FF: get(b.Från).span - get(b.Till).span,
      SF: -get(b.Till).span,
    }[b.Typ]!;
  const base = new Map(p.Basplan.map((a) => [a.ID, a]));
  let last = -1;
  // A shared handover changes only the boundary between phases, never explicit FS links.
  const gap = p.Inställningar[0].Fasbyte === "Samma dag" ? 0 : 1;
  const sorted: Node[] = [],
    path: Node[] = [];
  const phases = p.Faser.map((f) => {
    const list = [...tasks.values()].filter((a) => a.Fas === f.ID);
    const floor = Math.max(0, last + gap, index(f.Tidigast)) + f.Väntetid;
    function visit(a: Node, via?: Plan["Beroenden"][number]) {
      if (a.start) return;
      if (path.includes(a))
        throw cell(
          "Beroenden",
          p.Beroenden.indexOf(via!),
          "Från",
          ui.brytCirkeln +
            [...path.slice(path.indexOf(a)), a]
              .reverse()
              .map((t) => t.Aktivitet)
              .join(" → "),
        );
      path.push(a);
      if (a.es <= floor) {
        a.es = floor;
        a.reason = ui.fasgräns + f.Fasnamn;
      }
      for (const b of a.incoming) {
        const t = get(b.Från);
        visit(t, b);
        const v = t.es + offset(b);
        if (v >= a.es) {
          a.es = v;
          a.reason = t.Aktivitet + " · " + b.Typ + " " + b.Förskjutning;
        }
      }
      path.pop();
      sorted.push(a);
      a.end = checkedDate(
        a.es + a.span,
        "Aktiviteter",
        p.Aktiviteter[a.sourceRow],
        "Dagar",
      );
      a.start = date(a.es);
      a.late = a.Procent < 100 && a.end < now;
      a.risk = !!a.Deadline && (a.FaktisktSlut || a.end) > a.Deadline;
      a.delta = diff(a.end, base.get(a.ID)?.Slut || "");
    }
    list.forEach((a) => visit(a));
    const first = list.length ? Math.min(...list.map((a) => a.es)) : floor;
    if (list.length) last = Math.max(...list.map((a) => a.es + a.span));
    else if (f.Plandagar) last = floor + f.Plandagar - 1;
    const days = list.length ? last - first + 1 : f.Plandagar;
    const end = checkedDate(
      days ? last : floor,
      "Faser",
      f,
      f.Plandagar ? "Plandagar" : "Väntetid",
    );
    return {
      ...f,
      list,
      start: date(first),
      end,
      earliest: date(floor),
      days,
      delta: diff(end, base.get(f.ID)?.Slut || ""),
      percent: progress(list),
    };
  });
  const active = phases.filter((f) => f.days);
  let limit = last,
    early = last;
  for (const f of active.reverse()) {
    // A provisional duration is a single phase until activities replace it.
    if (!f.list.length) {
      limit -= f.days - 1 + gap + f.Väntetid;
      early = index(f.start) - gap - f.Väntetid;
      continue;
    }
    for (const a of sorted.filter((t) => t.Fas === f.ID).reverse()) {
      a.ls = Math.min(
        limit - a.span,
        ...a.outgoing.map((b) => get(b.Till).ls - offset(b)),
      );
      a.free = Math.min(
        early - a.es - a.span,
        ...a.outgoing.map((b) => get(b.Till).es - offset(b) - a.es),
      );
      a.float = a.ls - a.es;
      a.latest = date(a.ls);
      a.latestEnd = date(a.ls + a.span);
    }
    limit = Math.min(...f.list.map((a) => a.ls)) - gap - f.Väntetid;
    early = Math.min(...f.list.map((a) => a.es)) - gap - f.Väntetid;
  }
  const end = date(Math.max(0, last));
  if (end >= "2200") throw Error(ui.planenMåsteSlutaFöreÅr2200);
  return {
    cal,
    phases,
    now,
    end,
    get,
    list: [...tasks.values()],
    base,
    delta: diff(end, P.Måldatum),
  };
}
export type Schedule = ReturnType<typeof schedule>;
export type Row = Schedule["list"][number];
export function snapshot(p: Plan, s: Schedule) {
  const Skapad = today();
  return [
    {
      ID: p.Projekt[0].ID,
      Objekt: "Projekt",
      Namn: p.Projekt[0].Projektnamn,
      Start: p.Projekt[0].Projektstart,
      Slut: s.end,
      Dagar: s.cal.index(s.end) + 1,
      Skapad,
    },
    ...s.phases.map((f) => ({
      ID: f.ID,
      Objekt: "Fas",
      Namn: f.Fasnamn,
      Start: f.start,
      Slut: f.end,
      Dagar: f.days,
      Skapad,
    })),
    ...s.list.map((a) => ({
      ID: a.ID,
      Objekt: a.Dagar ? "Aktivitet" : "Milstolpe",
      Namn: a.Aktivitet,
      Start: a.start,
      Slut: a.end,
      Dagar: a.Dagar,
      Skapad,
    })),
  ];
}
