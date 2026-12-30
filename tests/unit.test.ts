import { taskDates, within, intersect } from "../src/dateLimits";
import { test, expect } from "vitest";
import { fresh, phase, task, link, resource, rule } from "../src/model";
import { schedule, snapshot } from "../src/schedule";
import { read, write } from "../src/excel";
import { week, day } from "../src/calendar";
import { writeFileSync } from "node:fs";
import Excel from "exceljs";
function fixture() {
  const p = fresh();
  p.Inställningar[0].Fasbyte = "Nästa arbetsdag";
  Object.assign(p.Projekt[0], {
    Projektstart: "2027-01-04",
    Måldatum: "2027-01-12",
    Projektnamn: "Övning",
  });
  p.Faser = ["I", "II"].map((ID, i) => ({
    ...phase(),
    ID,
    Fasnamn: ID,
    Ordning: i + 1,
  }));
  p.Aktiviteter = ["A", "B", "C", "D"].map((ID, i) => ({
    ...task(),
    ID,
    Aktivitet: ID,
    Fas: i === 3 ? "II" : "I",
    Dagar: i ? 2 : 3,
  }));
  p.Beroenden = [{ ...link(), Från: "A", Till: "C" }];
  return p;
}
test("grund, försening, basplan, undantag", () => {
  const p = fixture(),
    s = schedule(p);
  expect(
    s.list.map((a) => [a.start.slice(-2), a.end.slice(-2), a.float]),
  ).toEqual([
    ["04", "06", 0],
    ["04", "05", 3],
    ["07", "08", 0],
    ["11", "12", 0],
  ]);
  p.Basplan = snapshot(p, s);
  p.Aktiviteter[0].Dagar = 5;
  expect(schedule(p).delta).toBe(2);
  expect(schedule(p).end).toBe("2027-01-14");
  expect(p.Basplan[0].Slut).toBe("2027-01-12");
  p.Aktiviteter[0].Dagar = 3;
  p.Kalender = [{ ...rule(), Datum: "2027-01-06", Slutdatum: "2027-01-06" }];
  expect(schedule(p).list.map((a) => a.end.slice(-2))).toEqual([
    "07",
    "05",
    "11",
    "13",
  ]);
  expect(week(day("2027-01-01"))).toBe(53);
});
test("graf", () => {
  const p = fixture(),
    b = p.Beroenden[0];
  for (const [t, i] of Object.entries({ FS: 3, SS: 0, FF: 1, SF: -1 })) {
    b.Typ = t;
    for (const lag of [-2, 0, 3]) {
      b.Förskjutning = lag;
      expect(schedule(p).get("C").es).toBe(Math.max(0, i + lag));
    }
  }
  p.Beroenden.push(
    { ...link(), Från: "B", Till: "C", Förskjutning: 2 },
    { ...link(), Från: "C", Till: "D" },
  );
  p.Aktiviteter[3].Dagar = 0;
  expect(schedule(p).get("C").es).toBe(4);
  p.Beroenden = [];
  expect(schedule(p).get("C").es).toBe(0);
  p.Beroenden = ["AB", "BC", "CA"].map((pair) => ({
    ...link(),
    Från: pair[0],
    Till: pair[1],
  }));
  expect(() => schedule(p)).toThrow(/cirkeln/);
});
test("xlsx", async () => {
  const p = fixture();
  p.Resurser = [{ ...resource(), ID: "001", Namn: "Åsa" }];
  p.Resurstilldelning = [{ AktivitetsID: "A", ResursID: "001" }];
  p.Aktiviteter[1].Kommentar = "=text\nöäå";
  p.Aktiviteter[1].Dagar = 0;
  p.Basplan = snapshot(p, schedule(p));
  const buf = await write(p);
  writeFileSync("/tmp/check.xlsx", new Uint8Array(buf));
  expect(await read(buf)).toEqual(p);
  for (const [sheet, cell, v] of [
    ["Projekt", "B2", "99"],
    ["Aktiviteter", "A1", "Fel"],
    ["Aktiviteter", "A2", "B"],
    ["Aktiviteter", "A2", ""],
    ["Projekt", "G2", "fel"],
    ["Beroenden", "B2", "Z"],
    ["Faser", "", ""],
  ]) {
    const w = new Excel.Workbook();
    await w.xlsx.load(buf);
    if (cell) w.getWorksheet(sheet)!.getCell(cell).value = v;
    else w.removeWorksheet(sheet);
    await expect(read(await w.xlsx.writeBuffer())).rejects.toThrow();
  }
  await expect(read(new ArrayBuffer(4))).rejects.toThrow();
});
test("last", async () => {
  const p = fixture();
  p.Faser = Array.from({ length: 20 }, (_, i) => ({
    ...phase(),
    Ordning: i + 1,
    Fasnamn: "F" + i,
  }));
  p.Aktiviteter = Array.from({ length: 1000 }, (_, i) => ({
    ...task(),
    ID: String(i),
    Aktivitet: "T" + i,
    Fas: p.Faser[Math.floor(i / 50)].ID,
  }));
  p.Beroenden = [1, 2]
    .flatMap((d) =>
      p.Aktiviteter.slice(d).map((a) => ({
        ...link(),
        Till: a.ID,
        Från: String(+a.ID - d),
      })),
    )
    .slice(0, 1500);
  console.time("CPM");
  schedule(p);
  console.timeEnd("CPM");
  console.time("export");
  const bytes = await write(p);
  console.timeEnd("export");
  writeFileSync("/tmp/load.xlsx", new Uint8Array(bytes));
  console.time("import");
  expect((await read(bytes)).Aktiviteter.length).toBe(1000);
  console.timeEnd("import");
}, 30000);
test("datumgränser, undantag, glapp och tidigareläggning", () => {
  const p = fixture();
  p.Projekt[0].Projektstart = "2024-02-29";
  const s = schedule(p);
  expect(s.get("A").end).toBe("2024-03-04");
  expect(s.cal.date(s.cal.index("2024-04-01"))).toBe("2024-04-01");
  expect(s.cal.date(s.cal.index("2023-12-31"))).toBe("2024-01-01");
  p.Kalender = [
    {
      ...rule(),
      Datum: "2024-03-02",
      Slutdatum: "2024-03-02",
      Typ: "Arbetsdag",
    },
  ];
  expect(schedule(p).get("A").end).toBe("2024-03-02");
  p.Faser.splice(1, 0, {
    ...phase(),
    Fasnamn: "Tom",
    Ordning: 2,
    Väntetid: 30,
  });
  p.Faser[2].Ordning = 3;
  expect(schedule(p).get("D").es).toBe(5);
  p.Faser[2].Väntetid = 2;
  expect(schedule(p).get("D").es).toBe(7);
  p.Aktiviteter[1].Dagar = 5;
  expect(schedule(p).get("B").float).toBe(0);
  p.Aktiviteter[2].FaktiskStart = "2024-03-12";
  p.Beroenden = [];
  expect(schedule(p).get("C").start).toBe("2024-02-29");
  expect(schedule(p).get("C").FaktiskStart).toBe("2024-03-12");
});
test("ogiltiga länkar, procent och datum", () => {
  const p = fixture();
  p.Aktiviteter[0].Procent = 101;
  expect(() => schedule(p)).toThrow(/Procent/);
  p.Aktiviteter[0].Procent = 0;
  p.Aktiviteter[0].Dagar = -1;
  expect(() => schedule(p)).toThrow(/Dagar/);
  p.Aktiviteter[0].Dagar = 3;
  p.Beroenden.push({ ...link(), Från: "A", Till: "C" });
  expect(() => schedule(p)).toThrow(/dubbla/);
  p.Beroenden.pop();
  p.Beroenden[0].Från = "D";
  expect(() => schedule(p)).toThrow(/fasordning/);
  p.Beroenden[0].Från = "C";
  expect(() => schedule(p)).toThrow(/cirkeln/);
  p.Projekt[0].Projektstart = "2027-02-29";
  expect(() => schedule(p)).toThrow(/Projektstart/);
});
test("automatisk fasstart, preliminär längd, kalender och byte av regel", async () => {
  const p = fresh();
  Object.assign(p.Projekt[0], {
    Projektnamn: "Test",
    Projektstart: "2027-01-01",
  });
  p.Faser = ["A", "B", "C"].map((Fasnamn, i) => ({
    ...phase(),
    Fasnamn,
    Ordning: i + 1,
  }));
  expect(schedule(p).phases.map((f) => f.start)).toEqual(
    Array(3).fill("2027-01-01"),
  );
  p.Faser[0].Plandagar = 3;
  p.Faser[1].Plandagar = 2;
  expect(schedule(p).phases.map((f) => f.start)).toEqual([
    "2027-01-01",
    "2027-01-05",
    "2027-01-06",
  ]);
  p.Projekt[0].Projektstart = "2027-01-04";
  expect(schedule(p).end).toBe("2027-01-07");
  p.Aktiviteter = p.Faser.map((f, i) => ({
    ...task(),
    Aktivitet: f.Fasnamn,
    Fas: f.ID,
    Dagar: i + 1,
  }));
  const s = schedule(p);
  expect(s.phases.map((f) => f.start)).toEqual([
    "2027-01-04",
    "2027-01-04",
    "2027-01-05",
  ]);
  expect(s.list.map((a) => a.float)).toEqual([0, 0, 0]);
  p.Aktiviteter[0].Dagar = 4;
  expect(schedule(p).phases[1].start).toBe("2027-01-07");
  expect(schedule(p).end).toBe("2027-01-12");
  p.Inställningar[0].Fasbyte = "Nästa arbetsdag";
  expect(schedule(p).end).toBe("2027-01-14");
  expect(await read(await write(p))).toEqual(p);
});
test("gamla filer och feladresser efter sortering", async () => {
  const p = fixture(),
    w = new Excel.Workbook();
  await w.xlsx.load(await write(p));
  const f = w.getWorksheet("Faser")!;
  w.getWorksheet("Projekt")!.getCell("B2").value = "1";
  f.getCell("J1").value = null;
  w.getWorksheet("Inställningar")!.getCell("C1").value = null;
  expect(await read(await w.xlsx.writeBuffer())).toEqual(p);
  f.getCell("C2").value = 2;
  f.getCell("C3").value = 1;
  f.getCell("F3").value = "gul";
  await expect(read(await w.xlsx.writeBuffer())).rejects.toThrow("Faser · F3");
  f.getCell("F3").value = "#765432";
  w.getWorksheet("Beroenden")!.getCell("C2").value = "X";
  await expect(read(await w.xlsx.writeBuffer())).rejects.toThrow(
    "Beroenden · C2",
  );
});
import { compare, batch } from "../src/changes";
import { barText, defaults } from "../src/bars";
import { makePdf } from "../src/pdf";
import { readFileSync } from "node:fs";
import { PDFDocument } from "pdf-lib";
test("massredigera, resurs, text och jämföra utan att påverka gamla planen", () => {
  const original = fixture(),
    copy = structuredClone(original);
  original.Resurser = [{ ...resource(), Namn: "Åsa" }];
  const ids = new Set(["A", "B"]);
  const { next, result } = batch(
    original,
    ids,
    { Procent: 30, Dagar: 4 },
    original.Resurser[0].ID,
  );
  expect(result.end).toBe("2027-01-13");
  expect(original.Aktiviteter).toEqual(copy.Aktiviteter);
  expect(barText(next, result, defaults)(result.get("A"))).toBe("A · Åsa");
  const d = compare(original, next);
  expect(d.same).toBe(true);
  expect(d.changes.filter((x) => x.sheet === "Aktiviteter")).toHaveLength(4);
  expect(d.changes.filter((x) => x.sheet === "Resurstilldelning")).toHaveLength(
    2,
  );
  next.Aktiviteter.reverse();
  expect(
    compare(next, { ...next, Aktiviteter: [...next.Aktiviteter].reverse() })
      .changes,
  ).toEqual([]);
  expect(() => batch(original, ids, { Procent: 150 })).toThrow();
  expect(() => batch(original, ids, { Fas: "II" })).toThrow();
  expect(compare(original, structuredClone(original)).changes).toEqual([]);
});
test("PDF flera sidor", async () => {
  const p = fixture();
  p.Aktiviteter.push(
    ...Array.from({ length: 22 }, (_, i) => ({
      ...task(),
      Fas: "II",
      Aktivitet: "Färdigställ ritning " + (i + 1),
      Procent: 42,
    })),
  );
  const buf = await makePdf(
    p,
    schedule(p),
    defaults,
    readFileSync("public/NotoSans-Regular.ttf"),
  );
  const doc = await PDFDocument.load(buf);
  expect(doc.getPageCount()).toBe(3);
  expect(doc.getTitle()).toBe("Övning");
  writeFileSync("/tmp/px-proof.pdf", buf);
}, 15000);
import { sv } from "../src/locales/sv";
import { schema, statuses, choices, exceptions } from "../src/model";
import { labelFields } from "../src/bars";
test("språkpaket har alla kolumner och val", () => {
  for (const key of [
    ...Object.keys(schema),
    ...Object.values(schema).flatMap(Object.keys),
    ...statuses,
    ...Object.values(choices).flat(),
    ...exceptions,
    ...labelFields,
  ]) {
    expect(Object.hasOwn(sv.terms, key), key).toBe(true);
  }
  for (const v of Object.values(sv.ui)) expect(v.trim()).not.toBe("");
});
test("celladresser vid ogiltiga värden, länkar, formler och datum utanför planen", async () => {
  const buf = await write(fixture());
  for (const [sheet, cell, v] of [
    ["Projekt", "G2", "2027-02-29"],
    ["Aktiviteter", "B2", { formula: "1+2", result: 3 }],
    ["Aktiviteter", "I2", 100000],
    ["Aktiviteter", "L2", 130],
    ["Aktiviteter", "C3", "saknas"],
    ["Faser", "C3", 4],
    ["Beroenden", "B2", "C"],
    ["Inställningar", "C2", "fel"],
  ] as const) {
    const book = new Excel.Workbook();
    await book.xlsx.load(buf);
    book.getWorksheet(sheet)!.getCell(cell).value = v;
    await expect(read(await book.xlsx.writeBuffer())).rejects.toThrow(
      sheet + " · " + cell,
    );
  }
});

import { chapters, guide, duration } from "../src/locales/guide.sv";
test("Alla kapitel har en fråga och varje steg börjar vid rätt undertext", () => {
  const vtt = readFileSync("public/guide-sv.vtt", "utf8");
  const starts = Array.from(
    vtt.matchAll(/^00:(\d\d):(\d\d\.\d{3}) -->/gm),
    (match) => 60 * Number(match[1]) + Number(match[2]),
  );
  expect(guide.questions).toHaveLength(chapters.length);
  let last = -1;
  for (const [i, chapter] of chapters.entries()) {
    const q = guide.questions[i];
    expect(q.options[q.correct]).toBeTruthy();
    expect(chapter.steps[0].at).toBe(chapter.at);
    for (const step of chapter.steps) {
      expect(step.at).toBeGreaterThan(last);
      expect(step.at).toBeLessThan(duration);
      expect(starts.some((t) => Math.abs(t - step.at) < 0.002)).toBe(true);
      last = step.at;
    }
  }
});
test("Valbara datum följer kalender, faslängd, mål och projektgränser", () => {
  const p = fixture();
  const phase = p.Faser[0];
  expect(taskDates(p, schedule(p), "I")).toEqual({
    min: "2027-01-04",
    max: "2027-01-08",
  });
  expect(taskDates(p, schedule(p), "II")).toEqual({
    min: "2027-01-11",
    max: "2027-01-12",
  });
  phase.Plandagar = 5;
  p.Kalender = [{ ...rule(), Datum: "2027-01-06", Slutdatum: "2027-01-06" }];
  expect(taskDates(p, schedule(p), "I").max).toBe("2027-01-11");
  phase.Måldatum = "2027-01-08";
  expect(taskDates(p, schedule(p), "I").max).toBe("2027-01-08");
  p.Projekt[0].Måldatum = "2027-01-07";
  const s = schedule(p);
  const bounds = taskDates(p, s, "I");
  expect(bounds.max).toBe("2027-01-07");
  expect(s.end).toBe("2027-01-13");
  expect(within(bounds, "2027-01-04")).toBe(true);
  expect(within(bounds, "2027-01-07")).toBe(true);
  expect(within(bounds, "2027-01-08")).toBe(false);
  expect(within(bounds, "2027-01-03")).toBe(false);
  expect(within(bounds, "")).toBe(true);
  expect(within(taskDates(p, s, "II"), "2027-01-12")).toBe(false);
});
test("Tom fas utan slut kan planeras och gemensamma datum kontrolleras vid massändring", () => {
  const p = fixture();
  const ids = new Set(["A", "D"]);
  const s = schedule(p);
  const range = intersect(taskDates(p, s, "I"), taskDates(p, s, "II"));
  expect(range.min > range.max).toBe(true);
  expect(() => batch(p, ids, { Start: "2027-01-06" })).toThrow(/Valbara datum/);
  expect(() => batch(p, ids, { Deadline: "2027-01-12" })).toThrow(
    /Valbara datum/,
  );
  expect(batch(p, ids, { Start: "" }).result.end).toBe(s.end);
  p.Aktiviteter = [];
  p.Beroenden = [];
  p.Projekt[0].Måldatum = "";
  p.Faser[0].Tidigast = "2027-01-08";
  p.Faser[0].Väntetid = 1;
  expect(taskDates(p, schedule(p), "I")).toEqual({
    min: "2027-01-11",
    max: "2199-12-31",
  });
});

import { costs, reportedHours, parseRate } from "../src/costModel";
function costFixture() {
  const p = fixture();
  p.Resurser = [
    { ...resource(), ID: "R1", Namn: "Kim", Timkostnad: 600.5 },
    { ...resource(), ID: "R2", Namn: "Alex", Timkostnad: 399.5 },
  ];
  p.Resurstilldelning = [
    { AktivitetsID: "A", ResursID: "R1" },
    { AktivitetsID: "A", ResursID: "R2" },
    { AktivitetsID: "D", ResursID: "R1" },
  ];
  Object.assign(p.Aktiviteter[0], { Timmar: 8, Faktisktimmar: 9 });
  Object.assign(p.Aktiviteter[3], { Timmar: 1.5, Faktisktimmar: 0.25 });
  return p;
}
test("Tid och kostnad delar timmar exakt en gång, summerar per fas och avrundar ören per aktivitet", () => {
  const p = costFixture();
  const data = costs(p);
  expect(data.estimate.hours).toBe(9.5);
  expect(data.actual.hours).toBe(9.25);
  expect(data.phases[0].estimate.ore).toBe(400000);
  expect(data.phases[0].actual.ore).toBe(450000);
  expect(data.estimate.ore).toBe(490075);
  expect(data.actual.ore).toBe(465013);
  expect(data.actual.unpriced).toBe(0);
  expect(reportedHours(0.1, "0,2", true)).toBe(0.3);
  expect(reportedHours(25, "0", false)).toBe(0);
  expect(parseRate("0,00")).toBe(0);
  for (const bad of ["-1", "1.234", "abc", "=A1"])
    expect(parseRate(bad)).toBeNaN();
});
test("Saknat timpris, gratis resurs och otilldelat arbete hålls isär", () => {
  const p = costFixture();
  p.Resurser[1].Timkostnad = "";
  p.Aktiviteter[1].Timmar = 3;
  const data = costs(p);
  expect(data.rows[0].estimate.ore).toBe(240200);
  expect(data.estimate.unpriced).toBe(7);
  expect(data.actual.unpriced).toBe(4.5);
  expect(data.rows[1].estimate.priced).toBe(false);
  p.Resurser[0].Timkostnad = 0;
  const free = costs(p).rows[3];
  expect(free.actual).toEqual({
    hours: 0.25,
    ore: 0,
    priced: true,
    unpriced: 0,
  });
  expect(schedule(p).end).toBe("2027-01-12");
});
test("Timkostnad återläses från XLSX och felaktigt timpris pekas ut", async () => {
  const p = costFixture();
  p.Resurser.push(
    { ...resource(), Namn: "Obestämt" },
    { ...resource(), Namn: "Utan kostnad", Timkostnad: 0 },
  );
  const buf = await write(p);
  writeFileSync("/tmp/px-kostnad.xlsx", new Uint8Array(buf));
  expect(await read(buf)).toEqual(p);
  const w = new Excel.Workbook();
  await w.xlsx.load(buf);
  const a = w.getWorksheet("Aktiviteter")!;
  const col = (a.getRow(1).values as string[]).indexOf("Kostnadsutfall");
  expect(a.getCell(2, col).value).toBe(4500);
  a.getCell(2, col).value = 123;
  const r = w.getWorksheet("Resurser")!;
  r.getCell("G2").value = "500,25";
  a.getCell("J2").value = null;
  const changed = await read(await w.xlsx.writeBuffer());
  expect(changed.Resurser[0].Timkostnad).toBe(500.25);
  expect(changed.Aktiviteter[0].Timmar).toBe(0);
  expect(costs(changed).rows[0].actual.ore).toBe(404888);
  for (const bad of [-1, 1.005, 100001, { formula: "2+2" }]) {
    r.getCell("G2").value = bad;
    await expect(read(await w.xlsx.writeBuffer())).rejects.toThrow(
      "Resurser · G2",
    );
  }
});
test("XLSX 2 utan timpris bevarar timmar", async () => {
  const p = costFixture();
  const w = new Excel.Workbook();
  await w.xlsx.load(await write(p));
  w.getWorksheet("Projekt")!.getCell("B2").value = "2";
  w.getWorksheet("Resurser")!.spliceColumns(7, 1);
  const migrated = await read(await w.xlsx.writeBuffer());
  p.Resurser.forEach((r) => (r.Timkostnad = ""));
  expect(migrated).toEqual(p);
  expect(costs(migrated).actual.unpriced).toBe(9.25);
});
