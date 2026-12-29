import { ui } from "./locales";
import type { Plan } from "./model";
export const day = (s: string) => Date.parse(s + "T00:00:00Z") / 86400000;
export const iso = (n: number) =>
  new Date(n * 86400000).toISOString().slice(0, 10);
export const weekday = (n: number) => ((n + 3) % 7) + 1;
export function week(n: number) {
  const th = n + 4 - weekday(n);
  return Math.floor((th - day(iso(th).slice(0, 4) + "-01-01")) / 7) + 1;
}
export function calendar(p: Plan) {
  const days = p.Inställningar[0].Arbetsdagar;
  const rules = p.Kalender.map((r) => [
    day(r.Datum),
    day(r.Slutdatum),
    +(r.Typ === "Arbetsdag"),
  ]).reverse();
  const work = (n: number) =>
    !!(
      rules.find(([a, b]) => n >= a && n <= b)?.[2] ??
      days.includes(String(weekday(n)))
    );
  const arr: number[] = [],
    map = new Map<number, number>();
  let cursor = day(p.Projekt[0].Projektstart),
    left = cursor,
    low = 0;
  function extend(n: number) {
    if (!Number.isFinite(n) || Math.abs(n) > 150000)
      throw Error(ui.kontrolleraKalenderOchDatumPlanenÄrFör);
    if (work(n)) {
      map.set(n, arr.length);
      arr.push(n);
    }
  }
  function date(i: number, ceiling?: string) {
    const limit = ceiling ? day(ceiling) : Infinity;
    while (i >= arr.length && cursor <= limit) extend(cursor++);
    if (ceiling && (i >= arr.length || arr[i] > limit)) return ceiling;
    while (i < low) {
      if (--left < -25000) throw Error(ui.kontrolleraNegativaFörskjutningar);
      if (work(left)) {
        arr[--low] = left;
        map.set(left, low);
      }
    }
    return iso(arr[i]);
  }
  function index(s: string) {
    if (!s) return 0;
    let n = day(s);
    if (!Number.isFinite(n)) throw Error(ui.ogiltigtDatum);
    while (cursor <= n) extend(cursor++);
    while (n < left) date(low - 1);
    while (!map.has(n)) {
      if (n >= cursor) extend(cursor++);
      if (!map.has(n)) n++;
    }
    return map.get(n)!;
  }
  const diff = (a: string, b: string) => (a && b ? index(a) - index(b) : 0);
  return { work, index, date, diff };
}
