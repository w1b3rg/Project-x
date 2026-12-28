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
export function validate(p: Plan) {
  const ids = new Set<string>();
  if (
    p.Projekt.length !== 1 ||
    p.Inställningar.length !== 1 ||
    p.Projekt[0].Format !== "1"
  )
    throw Error(
      "Projekt rad 2, Format: använd version 1 och en inställningsrad",
    );
  for (const k of Object.keys(schema) as (keyof Plan)[])
    p[k].forEach((row, i) => {
      const r = row as Record<string, any>;
      for (const [key, value] of Object.entries(schema[k])) {
        const x = r[key],
          bad = (why: string) => {
            throw Error(k + " rad " + (i + 2) + ", " + key + ": " + why);
          };
        if (typeof x !== typeof value) bad("kontrollera datatyp");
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
          bad("ange ett värde");
        if (key === "ID" && k !== "Basplan") {
          if (ids.has(x)) bad("ange ett unikt ID");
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
          bad("ange ÅÅÅÅ-MM-DD, 1970–2199");
        if (
          typeof x === "number" &&
          (!Number.isFinite(x) ||
            x > 100000 ||
            x < (key === "Förskjutning" ? -10000 : 0) ||
            (!/timmar|Kapacitet/i.test(key) && !Number.isInteger(x)) ||
            (["Procent", "Tillgänglighet"].includes(key) && x > 100) ||
            (["Arbetstimmar", "Kapacitet"].includes(key) && x > 24))
        )
          bad("kontrollera talets intervall");
        if (key === "Arbetstimmar" && x <= 0) bad("ange ett positivt timantal");
        if (key === "Arbetsdagar" && new Set(x).size !== x.length)
          bad("ange varje veckodag en gång");
        if (key === "Arbetsdagar" && !/^[1-7]+$/.test(x))
          bad("välj arbetsdagar 1–7");
        if (key === "Färg" && !/^#[\da-f]{6}$/i.test(x)) bad("ange #RRGGBB");
        if (
          choices[key] &&
          !(k === "Kalender" ? exceptions : choices[key]).includes(x)
        )
          bad("välj giltigt alternativ");
        if (
          (key === "Slutdatum" && x < r.Datum) ||
          (key === "FaktisktSlut" && x && x < r.FaktiskStart)
        )
          bad("slut före start");
      }
    });
  const historical = new Set<string>();
  p.Basplan.forEach((b, i) => {
    if (
      historical.has(b.ID) ||
      !["Projekt", "Fas", "Aktivitet", "Milstolpe"].includes(b.Objekt) ||
      ((!b.Start || !b.Slut) && b.Objekt !== "Fas") ||
      b.Start > b.Slut
    )
      throw Error(
        "Basplan rad " + (i + 2) + ": kontrollera ID, objekt och datum",
      );
    historical.add(b.ID);
  });
  if (
    p.Basplan.length &&
    p.Basplan.filter((b) => b.Objekt === "Projekt" && b.ID === p.Projekt[0].ID)
      .length !== 1
  )
    throw Error("Basplan: ange projektets ID på projektraden");
  const pairs = new Set();
  p.Resurstilldelning.forEach((r, i) => {
    const key = JSON.stringify(r);
    if (
      pairs.has(key) ||
      !p.Resurser.some((a) => a.ID === r.ResursID) ||
      !p.Aktiviteter.some((a) => a.ID === r.AktivitetsID)
    )
      throw Error(
        "Resurstilldelning rad " + (i + 2) + ": kontrollera ID och dubbletter",
      );
    pairs.add(key);
  });
}
export function schedule(p: Plan) {
  validate(p);
  const cal = calendar(p),
    { index, date, diff } = cal,
    P = p.Projekt[0],
    now = P.Statusdatum || today();
  const order = new Map(
    p.Faser.map((f, i) => {
      if (f.Ordning !== i + 1)
        throw Error("Faser rad " + (i + 2) + ": numrera Ordning från 1");
      return [f.ID, i];
    }),
  );
  const tasks = new Map(
    p.Aktiviteter.map((a, i) => {
      if (!order.has(a.Fas))
        throw Error("Aktiviteter rad " + (i + 2) + ": ange giltig Fas");
      return [
        a.ID,
        {
          ...a,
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
          reason: "Startgräns",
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
    if (
      !a ||
      !t ||
      order.get(a.Fas)! > order.get(t.Fas)! ||
      t.incoming.some((x) => x.Från === b.Från)
    )
      throw Error(
        "Beroenden rad " +
          (i + 2) +
          ": kontrollera Från/Till, fasordning och dubbla länkar",
      );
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
  const sorted: Node[] = [],
    path: Node[] = [];
  const phases = p.Faser.map((f) => {
    const list = [...tasks.values()].filter((a) => a.Fas === f.ID);
    const floor = Math.max(last + 1, index(f.Tidigast)) + f.Väntetid;
    function visit(a: Node) {
      if (a.start) return;
      if (path.includes(a))
        throw Error(
          "Beroenden Från/Till: bryt cirkeln " +
            [...path.slice(path.indexOf(a)), a]
              .reverse()
              .map((t) => t.Aktivitet)
              .join(" → "),
        );
      path.push(a);
      if (a.es <= floor) {
        a.es = floor;
        a.reason = "Fasgräns · " + f.Fasnamn;
      }
      for (const b of a.incoming) {
        const t = get(b.Från);
        visit(t);
        const v = t.es + offset(b);
        if (v >= a.es) {
          a.es = v;
          a.reason = t.Aktivitet + " · " + b.Typ + " " + b.Förskjutning;
        }
      }
      path.pop();
      sorted.push(a);
      a.start = date(a.es);
      a.end = date(a.es + a.span);
      a.late = a.Procent < 100 && a.end < now;
      a.risk = !!a.Deadline && (a.FaktisktSlut || a.end) > a.Deadline;
      a.delta = diff(a.end, base.get(a.ID)?.Slut || "");
    }
    list.forEach(visit);
    const first = Math.min(...list.map((a) => a.es));
    if (list.length) last = Math.max(...list.map((a) => a.es + a.span));
    const end = list.length ? date(last) : "";
    return {
      ...f,
      list,
      start: list.length ? date(first) : "",
      end,
      earliest: date(floor),
      days: list.length ? last - first + 1 : 0,
      delta: diff(end, base.get(f.ID)?.Slut || ""),
      percent: progress(list),
    };
  });
  const active = phases.filter((f) => f.list.length);
  let limit = last,
    early = last;
  for (const f of active.reverse()) {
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
    limit = Math.min(...f.list.map((a) => a.ls)) - 1 - f.Väntetid;
    early = Math.min(...f.list.map((a) => a.es)) - 1 - f.Väntetid;
  }
  const end = date(Math.max(0, last));
  if (end >= "2200") throw Error("Planen måste sluta före år 2200");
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
