import Excel from "exceljs";
import { Unzip, UnzipInflate } from "fflate";
import { schema, dates, choices, exceptions, type Plan } from "./model";
import { schedule } from "./schedule";
const keys = Object.keys(schema) as (keyof Plan)[];
function check(data: ArrayBuffer) {
  let size = 0,
    count = 0;
  const zip = new Unzip((file) => {
    if (++count > 300 || /vbaProject|\.bin$|\.\.\//i.test(file.name))
      throw Error("Otillåtet innehåll i XLSX");
    file.ondata = (err, bytes) => {
      if (err) throw Error("Skadat arkiv");
      if ((size += bytes.length) > 32000000) throw Error("Över 32 MB uppackat");
    };
    file.start();
  });
  zip.register(UnzipInflate);
  const bytes = new Uint8Array(data);
  if (bytes.length > 8000000 || bytes[0] !== 80 || bytes[1] !== 75)
    throw Error("Välj XLSX upp till 8 MB");
  for (let i = 0; i < bytes.length; i += 4096)
    zip.push(bytes.subarray(i, i + 4096), i + 4096 >= bytes.length);
}
export async function read(data: ArrayBuffer) {
  check(data);
  const book = new Excel.Workbook();
  await book.xlsx.load(data);
  const p = {} as Plan;
  for (const name of ["Instruktioner", "Milstolpar", ...keys])
    if (!book.getWorksheet(name))
      throw Error("Återställ bladet " + name + " från mallen");
  for (const k of keys) {
    const ws = book.getWorksheet(k)!;
    if (ws.rowCount > 12001 || ws.columnCount > 60)
      throw Error(k + ": högst 12000 rader och 60 kolumner");
    const headers = ws.getRow(1).values as string[];
    const cols = Object.entries(schema[k]).map(([key, v]) => {
      const col = headers.indexOf(key);
      if (col < 1 || headers.lastIndexOf(key) !== col)
        throw Error(k + " rad 1: återställ rubrik " + key);
      return { key, v, col };
    });
    const rows: any[] = [];
    ws.eachRow((row, i) => {
      if (i === 1) return;
      const obj: Record<string, unknown> = {};
      for (const { key, v, col } of cols) {
        const cell = row.getCell(col),
          raw = cell.value;
        const fail = () => {
          throw Error(
            k +
              " rad " +
              i +
              ", " +
              key +
              ": ange ett fast " +
              (typeof v === "number" ? "tal" : "värde"),
          );
        };
        if (raw instanceof Date && dates.includes(key))
          obj[key] = raw.toISOString().slice(0, 10);
        else if (raw !== null && typeof raw === "object") fail();
        else if (typeof v === "number") {
          if (
            raw === null ||
            !String(raw).trim() ||
            !Number.isFinite(Number(raw))
          )
            fail();
          obj[key] = Number(raw);
        } else obj[key] = String(raw ?? "");
      }
      rows.push(obj);
    });
    Object.assign(p, { [k]: rows });
  }
  p.Faser.sort((a, b) => a.Ordning - b.Ordning);
  schedule(p);
  return p;
}
export async function write(p: Plan) {
  const book = new Excel.Workbook(),
    s = schedule(p);
  function sheet(
    name: string,
    fields: string[],
    rows: Record<string, any>[],
    computed = 0,
  ) {
    const ws = book.addWorksheet(name, {
      views: [{ state: "frozen", ySplit: 1 }],
    });
    ws.columns = fields.map((key) => ({
      header: key,
      key,
      width: Math.min(
        50,
        Math.max(
          16,
          key.length + 5,
          ...rows.map((r) => String(r[key]).length + 3),
        ),
      ),
    }));
    ws.addRows(rows);
    ws.autoFilter = {
      from: "A1",
      to: { row: Math.max(1, rows.length + 1), column: fields.length },
    };
    ws.getRow(1).height = 24;
    fields.forEach((key, i) => {
      const col = ws.getColumn(i + 1);
      const date = dates.includes(key) || key.startsWith("Beräkn");
      if (
        key.includes("ID") ||
        [
          "Fas",
          "Från",
          "Till",
          "Projektnummer",
          "Arbetsdagar",
          "Version",
          "Format",
        ].includes(key)
      )
        col.numFmt = "@";
      const opts =
        name === "Kalender" && key === "Typ" ? exceptions : choices[key];
      col.eachCell((cell, n) => {
        if (n === 1) {
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: {
              argb: i >= fields.length - computed ? "FF657184" : "FF183761",
            },
          };
          cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
        } else {
          if (date && cell.value) {
            cell.value = new Date(String(cell.value) + "T00:00:00Z");
            cell.numFmt = "yyyy-mm-dd";
          }
          if (opts)
            cell.dataValidation = {
              type: "list",
              formulae: ['"' + opts.join(",") + '"'],
              showErrorMessage: true,
            };
          if (key === "Procent")
            cell.dataValidation = {
              type: "whole",
              operator: "between",
              formulae: [0, 100],
              showErrorMessage: true,
            };
        }
      });
    });
  }
  sheet(
    "Instruktioner",
    ["Project X · Format 1"],
    [
      "Blå rubrik = indata. Grå = översikt, räknas om.",
      "Behåll ID som text och alla rubriker.",
      "Fas, Från och Till anges med ID.",
      "Dagar 0 = milstolpe. Start är ett önskemål.",
      "Arbetsdagar 1–7 från måndag. Senaste undantag gäller.",
      "Ändra inte Basplan. Använd inga formler.",
    ].map((x) => ({ "Project X · Format 1": x })),
  );
  for (const k of keys) {
    const cols = Object.keys(schema[k]);
    if (k === "Aktiviteter")
      sheet(
        k,
        [...cols, "BeräknadStart", "BeräknatSlut"],
        p.Aktiviteter.map((a) => ({
          ...a,
          BeräknadStart: s.get(a.ID).start,
          BeräknatSlut: s.get(a.ID).end,
        })),
        2,
      );
    else sheet(k, cols, p[k], k === "Basplan" ? cols.length : 0);
  }
  sheet(
    "Milstolpar",
    ["Översikt", "Datum"],
    s.list
      .filter((a) => !a.Dagar)
      .map((a) => ({ Översikt: a.Aktivitet, Datum: a.end })),
    2,
  );
  const bytes = await book.xlsx.writeBuffer();
  const copy = await read(bytes);
  for (const k of keys)
    for (const [i, row] of p[k].entries())
      for (const [key, v] of Object.entries(row))
        if ((copy[k][i] as any)?.[key] !== v)
          throw Error("Återläsning misslyckades: " + k + " " + key);
  return bytes;
}
