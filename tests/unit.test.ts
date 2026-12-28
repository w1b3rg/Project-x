import { test, expect } from "vitest";
import { fresh, phase, task, link, resource, rule } from "../src/model";
import { schedule, snapshot } from "../src/schedule";
import { read, write } from "../src/excel";
import { week, day } from "../src/calendar";
import { writeFileSync } from "node:fs";
import Excel from "exceljs";
function fixture() {
  const p = fresh();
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
    ["Projekt", "B2", "2"],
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
