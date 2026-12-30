import { ui } from "./locales";
import { costs, parseRate, parseHours } from "./costModel";
import Excel from "exceljs";
import { Unzip, UnzipInflate } from "fflate";
import { schema, dates, choices, exceptions, type Plan } from "./model";
import { schedule, type Location } from "./schedule";
const keys = Object.keys(schema) as (keyof Plan)[];
function check(data: ArrayBuffer) {
  let size = 0,
    count = 0;
  const zip = new Unzip((file) => {
    if (++count > 300 || /vbaProject|\.bin$|\.\.\//i.test(file.name))
      throw Error(ui.otillåtetInnehållIXLSX);
    file.ondata = (err, bytes) => {
      if (err) throw Error(ui.skadatArkiv);
      if ((size += bytes.length) > 32000000) throw Error(ui.över32MBUppackat);
    };
    file.start();
  });
  zip.register(UnzipInflate);
  const bytes = new Uint8Array(data);
  if (bytes.length > 8000000 || bytes[0] !== 80 || bytes[1] !== 75)
    throw Error(ui.väljXLSXUppTill8MB);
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
      throw Error(ui.återställBladet + name + ui.frånMallen);
  // Retain original cell addresses even after sorting phases or skipping blank rows.
  const source = new WeakMap<object, number>();
  const cell: Location = (sheet, i, key, message) => {
    const ws = book.getWorksheet(sheet)!;
    const headers = ws.getRow(1).values as string[];
    const column = Math.max(1, headers.indexOf(key));
    const row = source.get(p[sheet]?.[i] as object) ?? i + 2;
    return Error(
      sheet +
        " · " +
        ws.getCell(row, column).address +
        " (" +
        key +
        ") · " +
        message,
    );
  };
  let format = "3";
  for (const k of keys) {
    const ws = book.getWorksheet(k)!;
    if (ws.rowCount > 12001 || ws.columnCount > 60)
      throw Error(k + ui.högst12000RaderOch60Kolumner);
    const headers = ws.getRow(1).values as string[];
    const cols = Object.entries(schema[k])
      .filter(
        ([key]) =>
          !(format === "1" && ["Fasbyte", "Plandagar"].includes(key)) &&
          !(format !== "3" && key === "Timkostnad"),
      )
      .map(([key, v], idx) => {
        const col = headers.indexOf(key);
        if (col < 1 || headers.lastIndexOf(key) !== col)
          throw Error(
            k +
              " · " +
              ws.getCell(1, col < 1 ? idx + 1 : headers.lastIndexOf(key))
                .address +
              " · " +
              (col < 1 ? ui.återställRubrik : ui.taBortDubbelRubrik) +
              key,
          );
        return { key, v, col };
      });
    const rows: any[] = [];
    ws.eachRow((row, i) => {
      if (i === 1) return;
      const obj: Record<string, unknown> = {};
      source.set(obj, i);
      if (format === "1" && k === "Faser") obj.Plandagar = 0;
      if (format === "1" && k === "Inställningar")
        obj.Fasbyte = "Nästa arbetsdag";
      if (format !== "3" && k === "Resurser") obj.Timkostnad = "";
      for (const { key, v, col } of cols) {
        const cell = row.getCell(col),
          raw = cell.value;
        const fail = () => {
          throw Error(
            k +
              " · " +
              cell.address +
              " (" +
              key +
              ui.angeEttFast +
              (typeof v === "number" ? ui.tal : ui.värde),
          );
        };
        if (raw instanceof Date && dates.includes(key))
          obj[key] = raw.toISOString().slice(0, 10);
        else if (
          (raw !== null && typeof raw === "object") ||
          typeof raw === "boolean"
        )
          fail();
        else if (key === "Timkostnad") obj[key] = parseRate(String(raw ?? ""));
        else if (key === "Timmar" || key === "Faktisktimmar") {
          obj[key] =
            raw === null || raw === ""
              ? 0
              : typeof raw === "number"
                ? raw
                : parseHours(String(raw));
        } else if (typeof v === "number") {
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
    if (k === "Projekt" && rows.length === 1) {
      format = rows[0].Format;
      if (!["1", "2", "3"].includes(format))
        throw cell(k, 0, "Format", ui.ogiltigtFilformat);
      rows[0].Format = "3";
    }
  }
  p.Faser.sort((a, b) => a.Ordning - b.Ordning);
  schedule(p, cell);
  return p;
}
export async function write(p: Plan) {
  const book = new Excel.Workbook(),
    s = schedule(p);
  const amounts = p.Resurser.some((r) => r.Timkostnad !== "")
    ? costs(p).rows
    : undefined;
  const money = ["Uppskattad kostnad", "Kostnadsutfall"];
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
      if (key === "Timkostnad" || money.includes(key))
        col.numFmt = '#,##0.00 "kr"';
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
          if (key === "Timkostnad")
            cell.dataValidation = {
              type: "decimal",
              operator: "between",
              formulae: [0, 100000],
              allowBlank: true,
              showErrorMessage: true,
              error: ui.ogiltigTimkostnad,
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
    ["Project X · Format 3"],
    [
      ui.blåRubrikIndataGråÖversiktRäknasOm,
      ui.behållIDSomTextOchAllaRubriker,
      ui.fasFrånOchTillAngesMedID,
      ui.dagar0MilstolpeStartÄrEttÖnskemål,
      ui.arbetsdagar17FrånMåndagSenasteUndantag,
      ui.fasbyteSammaDagEllerNästaArbetsdag,
      ui.plandagarAnvändsBaraNärFasenSaknarAktiviteter,
      ui.kostnadExcel,
      ui.ändraInteBasplanAnvändIngaFormler,
    ].map((x) => ({ "Project X · Format 3": x })),
  );
  for (const k of keys) {
    const cols = Object.keys(schema[k]);
    if (k === "Faser")
      sheet(
        k,
        [...cols, "BeräknadStart", "BeräknatSlut"],
        p.Faser.map((f, i) => ({
          ...f,
          BeräknadStart: s.phases[i].start,
          BeräknatSlut: s.phases[i].end,
        })),
        2,
      );
    else if (k === "Aktiviteter")
      sheet(
        k,
        [...cols, "BeräknadStart", "BeräknatSlut", ...(amounts ? money : [])],
        p.Aktiviteter.map((a, i) => {
          const row = amounts?.[i];
          return {
            ...a,
            BeräknadStart: s.get(a.ID).start,
            BeräknatSlut: s.get(a.ID).end,
            [money[0]]:
              row?.estimate.priced && !row.estimate.unpriced
                ? row.estimate.ore / 100
                : null,
            [money[1]]:
              row?.actual.priced && !row.actual.unpriced
                ? row.actual.ore / 100
                : null,
          };
        }),
        amounts ? 4 : 2,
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
          throw Error(ui.återläsningMisslyckades + k + " " + key);
  return bytes;
}
