import { ui } from "./locales";
import { PDFDocument, rgb, degrees } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { barText, type LabelOptions } from "./bars";
import { progress, type Schedule, type Row } from "./schedule";
import { day, iso } from "./calendar";
import type { Plan } from "./model";

function color(hex: string) {
  const n = Number.parseInt(hex.slice(1), 16);
  return rgb((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}
export async function makePdf(
  p: Plan,
  s: Schedule,
  labels: LabelOptions,
  fontBytes: Uint8Array,
) {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const font = await doc.embedFont(fontBytes, { subset: true });
  const extra = (fields: LabelOptions["Projekt"]) =>
    fields.filter(
      (k) => ![ui.namn, ui.startdatum, ui.slutdatum, ui.färdiggrad].includes(k),
    );
  const info = p.Projekt[0],
    label = barText(p, s, {
      Projekt: extra(labels.Projekt).filter(
        (k) => ![ui.ansvarig, ui.deadline].includes(k),
      ),
      Faser: extra(labels.Faser),
      Aktiviteter: extra(labels.Aktiviteter),
    });
  doc.setTitle(info.Projektnamn);
  const navy = color("#11294c"),
    blue = color("#2765cc"),
    muted = color("#526884"),
    white = rgb(1, 1, 1);
  const top = day(info.Projektstart),
    last = Math.max(top, day(s.end), ...s.phases.map((f) => day(f.end))),
    span = last - top + 1;
  const x = (date: string) => 458 + ((day(date) - top) * 352) / span;
  const groups: (Row | Schedule["phases"][number])[][] = [[]];
  let current = groups[0];
  for (const f of s.phases) {
    if (current.length + (f.list.length ? 2 : 1) > 14) {
      current = [];
      groups.push(current);
    }
    current.push(f);
    for (const r of f.list) {
      if (current.length >= 14) {
        current = [f];
        groups.push(current);
      }
      current.push(r);
    }
  }
  for (const [index, rows] of groups.entries()) {
    const page = doc.addPage([842, 595]);
    function rect(
      x: number,
      y: number,
      width: number,
      height: number,
      fill = white,
    ) {
      page.drawRectangle({ x, y, width, height, color: fill });
    }
    function text(
      value: string,
      x: number,
      y: number,
      maxWidth: number,
      size = 9,
      fill = navy,
    ) {
      let str = value.replace(/\s+/g, " ").trim().slice(0, 500);
      if (!str) return;
      if (font.widthOfTextAtSize(str, size) > maxWidth) {
        let low = 0,
          high = str.length;
        while (low + 1 < high) {
          const mid = Math.floor((high + low) / 2);
          if (font.widthOfTextAtSize(str.slice(0, mid) + "…", size) < maxWidth)
            low = mid;
          else high = mid;
        }
        str = str.slice(0, low) + "…";
      }
      page.drawText(str, { x, y, size, font, color: fill });
    }
    rect(0, 515, 842, 80, navy);
    text(ui.rapportRubrik, 30, 573, 256, 9, color("#a3cdfc"));
    text(info.Projektnamn, 30, 537, 540, 21, white);
    text(ui.statusdatum + s.now, 640, 568, 170, 10, white);
    text(ui.färdigt + progress(s.list) + " %", 640, 544, 170, 12, white);
    text(
      ui.start +
        info.Projektstart +
        ui.rapportSlut +
        s.end +
        ui.mål +
        (info.Måldatum || "–") +
        ui.projektledare +
        (info.Projektledare || "–"),
      30,
      493,
      780,
      10,
    );
    text(label(), 30, 476, 780, 9, muted);
    rect(24, 438, 794, 26, color("#edf3fa"));
    text(ui.fasAktivitet, 32, 448, 205, 10);
    text(ui.startKolumn, 269, 448, 60);
    text(ui.slutKolumn, 338, 448, 60);
    text(ui.klart, 405, 448, 50);
    const divisions = Math.min(5, span);
    const ticks: number[] = [];
    for (let n = 0; n < divisions; n++) {
      const d = iso(
        top + Math.floor((n * (span - 1)) / Math.max(1, divisions - 1)),
      );
      const point = x(d) + 176 / span;
      ticks.push(point);
      text(d, Math.min(762, Math.max(457, point - 21)), 448, 56, 8, muted);
    }
    rows.forEach((r, i) => {
      const y = 408 - i * 29,
        isTask = "Aktivitet" in r;
      const percent = isTask ? r.Procent : r.percent;
      const title = isTask ? r.Aktivitet : r.Fasnamn;
      rect(24, y, 794, 29, isTask ? white : color("#e6f0ff"));
      rect(24, y, 794, 0.55, color("#dee6f2"));
      text(title, isTask ? 45 : 32, y + 16, 212, 9.5);
      text(label(r), isTask ? 45 : 32, y + 4, 380, 7.5, muted);
      text(r.start, 269, y + 16, 62, 8);
      text(r.end, 338, y + 16, 62, 8);
      text(percent + " %", 405, y + 16, 46, 8);
      for (const tick of ticks) rect(tick, y, 0.35, 29, color("#d8e1ee"));
      const start = x(r.start),
        width = Math.max(1, x(r.end) - start + 352 / span);
      const ink = percent === 100 ? color("#128363") : color(r.Färg);
      if (isTask && !r.Dagar)
        page.drawRectangle({
          x: start + 176 / span,
          y: y + 9,
          width: 8,
          height: 8,
          rotate: degrees(45),
          color: ink,
        });
      else if (isTask || r.days) {
        rect(start, y + 11, width, isTask ? 9 : 5, ink);
        if (isTask && percent > 0 && percent < 100)
          rect(start, y + 11, (width * percent) / 100, 9, navy);
      } else rect(start, y + 10, 1, 10, blue);
    });
    if (!rows.length) text(ui.ingaFaserEllerAktiviteterÄnnu, 32, 400, 700);
    rect(24, 27, 794, 1, color("#d8e1ee"));
    text(
      ui.rapportSidfot +
        (info.Version || info.Projektnummer || info.Projektnamn),
      30,
      12,
      540,
      8,
      muted,
    );
    text(ui.sida + (index + 1) + " / " + groups.length, 723, 12, 90, 8, blue);
  }
  return doc.save();
}
export async function downloadPdf(p: Plan, s: Schedule, labels: LabelOptions) {
  const response = await fetch("./NotoSans-Regular.ttf");
  if (!response.ok) throw Error(ui.pdfTypsnittSaknas);
  const bytes = await makePdf(
    p,
    s,
    labels,
    new Uint8Array(await response.arrayBuffer()),
  );
  const a = document.createElement("a");
  a.download =
    "ProjectX_" +
    p.Projekt[0].Projektnamn.replace(/[^\p{L}\d_-]/gu, "_") +
    "_" +
    s.now +
    ".pdf";
  a.href = URL.createObjectURL(
    new Blob([new Uint8Array(bytes)], { type: "application/pdf" }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
