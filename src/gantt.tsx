import {
  useState,
  useRef,
  useLayoutEffect,
  useEffect,
  type PointerEvent,
} from "react";
import {
  Plus,
  Minus,
  Filter,
  Columns3,
  ChevronDown,
  ChevronRight,
  Scan,
  Search,
} from "lucide-react";
import { day, iso, week, weekday } from "./calendar";
import { link, status, statuses, today, type Plan } from "./model";
import { schedule, type Schedule, type Row } from "./schedule";
const options = [
  "Alla",
  "Idag",
  "Denna vecka",
  "Nästa vecka",
  "Kommande 14 dagar",
  "Kommande 30 dagar",
  "Försenade",
  "Kritiska",
  "Blockerade",
  "Milstolpar",
  "Ej färdiga",
  "Risk",
  ...statuses,
];
export function matches(a: Row, v: string, now: string) {
  const n = day(now),
    m = n - weekday(n) + 1,
    range = (l: number, r: number) => day(a.end) >= l && day(a.start) <= r;
  return (
    [
      true,
      range(n, n),
      range(m, m + 6),
      range(m + 7, m + 13),
      range(n, n + 13),
      range(n, n + 29),
      a.late,
      !a.float,
      !!a.Blockeringsorsak,
      !a.Dagar,
      a.Procent < 100,
      a.risk,
    ][options.indexOf(v)] ?? status(a) === v
  );
}
const columns = [
  "Nr",
  "Aktivitet",
  "Ansvarig",
  "Start",
  "Slut",
  "Dagar",
  "Procent",
  "Status",
  "Föregångare",
  "Efterföljare",
  "Prioritet",
  "Avvikelse",
  "Glapp",
];
const levels = [1, 3, 7, 17, 38],
  names = ["År", "Kvartal", "Månad", "Vecka", "Dag"];
type Props = {
  p: Plan;
  s: Schedule;
  commit: (p: Plan) => void;
  open: (id?: string, phase?: string, start?: string) => void;
  settings: () => void;
  table: boolean;
  filter: string;
  setFilter: (v: string) => void;
  selected: string;
  select: (id: string) => void;
};
export function Gantt({
  p,
  s,
  commit,
  open,
  settings,
  table,
  filter,
  setFilter,
  selected,
  select,
}: Props) {
  const [scroll, scrollTo] = useState(0),
    [menu, context] = useState<{
      x: number;
      y: number;
      a: Row | null;
      f: string;
    }>(),
    [range, extend] = useState("");
  const [q, Q] = useState(""),
    [filters, F] = useState(false),
    [cols, C] = useState(false),
    [by, B] = useState<Record<string, string>>({}),
    [sort, S] = useState(""),
    [rev, R] = useState(false),
    [hidden, H] = useState<string[]>([]),
    [visible, V] = useState(table ? columns : columns.slice(0, 7)),
    [width, W] = useState([
      45, 205, 115, 106, 106, 70, 80, 120, 145, 145, 90, 90, 70,
    ]),
    [split, L] = useState(42),
    [zoom, Z] = useState(17),
    [critical, K] = useState(false),
    [baseline, A] = useState(true),
    [top, T] = useState(0),
    [size, U] = useState([innerWidth, innerHeight]),
    [offset, O] = useState(0),
    [preview, D] = useState<{ s: Schedule; text: string } | null>(null);
  const gesture = useRef({ distance: 0, zoom: 1 });
  const touch = useRef(false);
  const box = useRef<HTMLDivElement>(null),
    focus = useRef<number | null>(null),
    P = p.Projekt[0];
  const start =
    Math.min(
      day(range || P.Projektstart),
      day(P.Projektstart),
      ...p.Basplan.filter((b) => b.Start).map((b) => day(b.Start)),
    ) - 2;
  const end =
    Math.max(
      day(range || s.end),
      day(s.end),
      day(P.Måldatum || s.end),
      ...p.Basplan.filter((b) => b.Slut).map((b) => day(b.Slut)),
    ) + 5;
  const compact = !table && size[0] < 650;
  const fields = columns.filter(
      (c) => visible.includes(c) && (!compact || c === "Aktivitet"),
    ),
    cw = (k: string) =>
      compact
        ? Math.max(112, Math.floor((size[0] * split) / 100))
        : width[columns.indexOf(k)],
    total = fields.reduce((n, k) => n + cw(k), 0);
  const fitWidth = fields.reduce((n, k, i) => {
    const w = fields.slice(0, i + 1).reduce((m, c) => m + cw(c), 0);
    return w <= (size[0] * split) / 100 ? w : n;
  }, 0);
  const left = table
      ? total
      : Math.min(
          total,
          compact ? total : Math.max(Math.min(250, total), fitWidth),
        ),
    view = Math.max(100, size[0] - left),
    wide = table ? 0 : Math.max(view, (end - start) * zoom);
  const x = (date: string) => (day(date) - start) * zoom;
  const center = (d: number) => {
    if (box.current) box.current.scrollLeft = (d - start) * zoom - view / 2;
  };
  function change(z: number) {
    focus.current = start + ((box.current?.scrollLeft || 0) + view / 2) / zoom;
    Z(Math.max(0.02, Math.min(80, z)));
  }
  useLayoutEffect(() => {
    if (focus.current !== null) {
      center(focus.current);
      focus.current = null;
    }
  }, [zoom, range]);
  useEffect(() => {
    const el = box.current!,
      observer = new ResizeObserver(() => U([el.clientWidth, el.clientHeight]));
    observer.observe(el);
    function wheel(e: WheelEvent) {
      if (!table && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        change(zoom * (e.deltaY < 0 ? 1.2 : 0.83));
      }
    }

    function pinch(e: TouchEvent) {
      if (table || e.touches.length !== 2) {
        gesture.current.distance = 0;
        return;
      }
      e.preventDefault();
      const [a, b] = e.touches,
        d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (e.type === "touchstart" || !gesture.current.distance) {
        gesture.current = { distance: d, zoom };
      } else change((gesture.current.zoom * d) / gesture.current.distance);
    }
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("touchstart", pinch, { passive: false });
    el.addEventListener("touchend", pinch);
    el.addEventListener("touchmove", pinch, { passive: false });
    return () => {
      observer.disconnect();
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("touchstart", pinch);
      el.removeEventListener("touchend", pinch);
      el.removeEventListener("touchmove", pinch);
    };
  }, [zoom, view, start, table]);
  const related = new Set<string>();
  for (const forward of [true, false]) {
    const stack = [selected],
      seen = new Set();
    while (stack.length) {
      const a = s.get(stack.pop()!);
      if (!a || seen.has(a.ID)) continue;
      seen.add(a.ID);
      related.add(a.ID);
      stack.push(
        ...(forward
          ? a.outgoing.map((b) => b.Till)
          : a.incoming.map((b) => b.Från)),
      );
    }
  }
  const value = (a: Row, k: string): string | number =>
    (
      ({
        Start: a.start,
        Slut: a.end,
        Status: status(a),
        Glapp: a.float,
        Avvikelse: a.delta,
        Föregångare: a.incoming.map((b) => s.get(b.Från).Aktivitet).join(", "),
        Efterföljare: a.outgoing.map((b) => s.get(b.Till).Aktivitet).join(", "),
      }) as Record<string, string | number>
    )[k] ?? (a as any)[k];
  type Phase = Schedule["phases"][number];
  const rows: (Row | Phase)[] = [];
  for (const f of s.phases) {
    const list = f.list.filter(
      (a) =>
        matches(a, filter, s.now) &&
        a.Aktivitet.toLowerCase().includes(q.toLowerCase()) &&
        Object.entries(by).every(
          ([k, v]) =>
            !v ||
            (k === "Från"
              ? a.end >= v
              : k === "Till"
                ? a.start <= v
                : value(a, k) === v),
        ),
    );
    if (
      !list.length &&
      (filter !== "Alla" || q || Object.values(by).some(Boolean))
    )
      continue;
    rows.push(f);
    if (sort)
      list.sort(
        (a, b) =>
          String(value(a, sort)).localeCompare(String(value(b, sort)), "sv", {
            numeric: true,
          }) * (rev ? -1 : 1),
      );
    if (!hidden.includes(f.ID)) rows.push(...list);
  }
  const pos = new Map(rows.map((a, i) => [a.ID, i])),
    h = 40,
    first = Math.max(0, Math.floor(top / h) - 5),
    last = first + Math.ceil(size[1] / h) + 10;
  function update(a: Row, k: string, v: string) {
    const draft = structuredClone(p),
      t = draft.Aktiviteter.find((t) => t.ID === a.ID)!;
    if ((k === "Dagar" || k === "Procent") && !v.trim()) {
      alert("Ange ett tal");
      return;
    }
    if (k === "Slut") {
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(v) ||
        !Number.isFinite(day(v)) ||
        iso(day(v)) !== v ||
        v < a.start ||
        v >= "2200" ||
        !s.cal.work(day(v))
      ) {
        alert("Ange en giltig arbetsdag från aktivitetens start, ÅÅÅÅ-MM-DD");
        return;
      }
      if (t.Dagar) t.Dagar = s.cal.diff(v, a.start) + 1;
      else t.Start = v;
    } else if (k === "Status") t.Procent = [0, 50, 100][statuses.indexOf(v)];
    else (t as any)[k] = typeof value(a, k) === "number" ? Number(v) : v;
    commit(draft);
  }
  function drag(e: PointerEvent, a: Row) {
    touch.current = e.pointerType === "touch";
    if (touch.current || e.button !== 0) return;
    e.preventDefault();
    const mode = (e.target as HTMLElement).dataset.mode;
    const initialX = e.clientX,
      initialY = e.clientY;
    let draft: Plan | undefined,
      moved = false;
    function move(ev: globalThis.PointerEvent) {
      const dx = ev.clientX - initialX;
      if (Math.hypot(dx, ev.clientY - initialY) < 4 && !moved) return;
      moved = true;
      draft = structuredClone(p);
      const t = draft.Aktiviteter.find((t) => t.ID === a.ID)!,
        shift = Math.round(dx / zoom);
      if (mode === "link") {
        const target = document
          .elementFromPoint(ev.clientX, ev.clientY)
          ?.closest("[data-id]")
          ?.getAttribute("data-id");
        if (!target || target === a.ID) {
          draft = undefined;
          D({ s, text: "Dra till en annan aktivitet" });
          return;
        }
        draft.Beroenden.push({ ...link(), Från: a.ID, Till: target });
      } else if (mode === "percent")
        t.Procent = Math.max(
          0,
          Math.min(
            100,
            a.Procent +
              Math.round(
                (dx * 100) /
                  Math.max(14, (day(a.end) - day(a.start) + 1) * zoom),
              ),
          ),
        );
      else if (mode === "right")
        t.Dagar = Math.max(1, s.cal.diff(iso(day(a.end) + shift), a.start) + 1);
      else {
        t.Start = s.cal.date(s.cal.index(iso(day(a.start) + shift)));
        if (mode === "left") {
          if (t.Start > a.end) t.Start = a.end;
          t.Dagar = Math.max(1, s.cal.diff(a.end, t.Start) + 1);
        }
      }
      try {
        const next = schedule(draft),
          b = next.get(a.ID);
        if (t.Start && b.start > t.Start && (!mode || mode === "left")) {
          draft = undefined;
          D({ s, text: "Start begränsad av " + b.reason });
          return;
        }
        const changed = next.list.filter(
          (r) => r.ID !== a.ID && r.start !== s.get(r.ID).start,
        );
        D({
          s: next,
          text:
            a.start +
            " – " +
            a.end +
            " → " +
            b.start +
            " – " +
            b.end +
            " (" +
            s.cal.diff(b.start, a.start) +
            " d) · " +
            b.Procent +
            "% · Berör " +
            (changed
              .map((r) => r.Aktivitet)
              .slice(0, 5)
              .join(", ") || "inga andra") +
            " · Slut " +
            next.end,
        });
      } catch (err) {
        draft = undefined;
        D({ s, text: String(err) });
      }
    }
    function cancel() {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("keydown", escape);
      window.removeEventListener("pointercancel", cancel);
      D(null);
    }
    function escape(ev: KeyboardEvent) {
      if (ev.key === "Escape") cancel();
    }
    window.addEventListener("keydown", escape);
    window.addEventListener("pointercancel", cancel);
    function up() {
      cancel();
      if (draft) commit(draft);
      else if (!moved) open(a.ID);
    }
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up, { once: true });
  }
  const ticks = [],
    off = [];
  let prev = -1000;
  if (!table)
    for (
      let i = Math.max(0, Math.floor((scroll - 400) / zoom));
      i < Math.ceil(Math.min(wide, scroll + view + 900) / zoom);
      i++
    ) {
      const n = i + start,
        d = iso(n),
        month = +d.slice(5, 7);
      if (zoom >= 6 && !s.cal.work(n))
        off.push(<i key={i} style={{ left: i * zoom, width: zoom }} />);
      const tick =
        zoom >= 12
          ? weekday(n) === 1
          : d.endsWith("01") &&
            (zoom >= 3 || (month - 1) % (zoom >= 2 ? 3 : 12) === 0);
      if (tick && i * zoom - prev >= 77) {
        prev = i * zoom;
        ticks.push(
          <span key={i} style={{ left: i * zoom }}>
            {zoom >= 12
              ? "v." + week(n) + " · "
              : zoom >= 2 && zoom < 4
                ? "K" + (Math.floor((month - 1) / 3) + 1) + " · "
                : ""}
            {new Date(d).toLocaleDateString("sv-SE", {
              month: zoom >= 4 ? "short" : undefined,
              year: "numeric",
              timeZone: "UTC",
            })}
          </span>,
        );
      }
      if (zoom >= 26)
        ticks.push(
          <em key={"d" + i} style={{ left: i * zoom, width: zoom }}>
            {+d.slice(-2)}
          </em>,
        );
    }
  const layout = {
    width: total,
    gridTemplateColumns: fields.map((k) => cw(k) + "px").join(" "),
    marginLeft: table ? 0 : -Math.min(offset, total - left),
  };
  const render = preview?.s || s;
  return (
    <>
      <div className="tools">
        <button className="primary" onClick={() => open()}>
          <Plus /> Ny aktivitet
        </button>
        <button onClick={settings}>Faser</button>
        <label className="search">
          <Search />
          <input
            placeholder="Sök aktivitet"
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
        </label>
        <select
          aria-label="Snabbfilter"
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            box.current!.scrollTop = 0;
          }}
        >
          {options.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <button
          title="Filter"
          className={filters || Object.values(by).some(Boolean) ? "active" : ""}
          onClick={() => F(!filters)}
        >
          <Filter />
        </button>
        <button title="Kolumner" onClick={() => C(!cols)}>
          <Columns3 />
        </button>
        {!table && (
          <>
            <button
              className={critical ? "active" : ""}
              onClick={() => K(!critical)}
            >
              Kritisk linje
            </button>
            {p.Basplan.length > 0 && (
              <button
                className={baseline ? "active" : ""}
                onClick={() => A(!baseline)}
              >
                Basplan
              </button>
            )}
            <button title="Zooma ut" onClick={() => change(zoom / 1.5)}>
              <Minus />
            </button>
            <select
              aria-label="Zoom"
              value={zoom}
              onChange={(e) => change(+e.target.value)}
            >
              {!levels.includes(zoom) && <option value={zoom}>Anpassad</option>}
              {names.map((n, i) => (
                <option key={n} value={levels[i]}>
                  {n}
                </option>
              ))}
            </select>
            <button title="Zooma in" onClick={() => change(zoom * 1.5)}>
              <Plus />
            </button>
            <button
              title="Visa hela projektet"
              onClick={() => change(view / (end - start))}
            >
              <Scan />
            </button>
            <select
              aria-label="Gå till"
              value=""
              onChange={(e) => {
                const d = day(e.target.value);
                if (d < start || d > end) {
                  focus.current = d;
                  extend(e.target.value);
                } else center(d);
              }}
            >
              <option value="" disabled>
                Gå till
              </option>
              {["Idag", "Start", "Slut", "Vald aktivitet"].map((v, i) => (
                <option
                  disabled={i === 3 && !s.get(selected)}
                  key={v}
                  value={
                    [today(), P.Projektstart, s.end, s.get(selected)?.start][i]
                  }
                >
                  {v}
                </option>
              ))}
            </select>
          </>
        )}
      </div>
      {filters && (
        <div className="tools">
          {["Fas", "Ansvarig", "Prioritet", "Status", "Från", "Till"].map(
            (k) => (
              <label key={k}>
                {k}
                {k === "Från" || k === "Till" ? (
                  <input
                    type="date"
                    value={by[k] || ""}
                    onChange={(e) => B({ ...by, [k]: e.target.value })}
                  />
                ) : (
                  <select
                    value={by[k] || ""}
                    onChange={(e) => B({ ...by, [k]: e.target.value })}
                  >
                    <option value="">Alla</option>
                    {[...new Set(s.list.map((a) => String(value(a, k))))]
                      .filter(Boolean)
                      .map((v) => (
                        <option key={v} value={v}>
                          {k === "Fas"
                            ? p.Faser.find((f) => f.ID === v)?.Fasnamn
                            : v}
                        </option>
                      ))}
                  </select>
                )}
              </label>
            ),
          )}
          <button
            onClick={() => {
              B({});
              Q("");
              setFilter("Alla");
            }}
          >
            Rensa
          </button>
        </div>
      )}
      {cols && (
        <div className="tools">
          {columns.map((k) => (
            <label key={k}>
              <input
                type="checkbox"
                disabled={k === "Aktivitet"}
                checked={visible.includes(k)}
                onChange={() =>
                  V(
                    visible.includes(k)
                      ? visible.filter((c) => c !== k)
                      : [...visible, k],
                  )
                }
              />
              {k}
              <input
                aria-label={k + " bredd"}
                type="range"
                min="40"
                max="360"
                value={width[columns.indexOf(k)]}
                onChange={(e) =>
                  W(
                    width.map((v, i) =>
                      columns[i] === k ? +e.target.value : v,
                    ),
                  )
                }
              />
            </label>
          ))}
        </div>
      )}
      <div
        className={"gridbox " + (compact ? "compact" : "")}
        ref={box}
        onScroll={(e) => {
          T(e.currentTarget.scrollTop);
          scrollTo(Math.floor(e.currentTarget.scrollLeft / 400) * 400);
        }}
      >
        <div
          style={{
            width: left + wide,
            position: "relative",
            minHeight: "100%",
          }}
        >
          <div className="gridhead">
            <div className="fixedcells" style={{ width: left }}>
              <div className="cells" style={layout}>
                {fields.map((k) => (
                  <button
                    key={k}
                    onClick={() => {
                      R(sort === k && !rev);
                      S(k);
                    }}
                  >
                    {k}
                    {sort === k ? (rev ? " ↓" : " ↑") : ""}
                  </button>
                ))}
              </div>
            </div>
            <div className="ticks">{ticks}</div>
          </div>
          <div
            style={{
              height: Math.max(size[1] - 50, (rows.length + 1) * h),
              position: "relative",
            }}
          >
            {!table && (
              <div
                className="chart"
                style={{
                  left,
                  width: wide,
                  backgroundSize:
                    (zoom >= 25 ? zoom : zoom >= 10 ? zoom * 7 : zoom * 30) +
                    "px 100%",
                }}
              >
                {off}
                {[P.Projektstart, P.Måldatum, s.end, today()].map(
                  (d, i) =>
                    d &&
                    x(d) >= 0 &&
                    x(d) < wide && (
                      <b
                        key={i}
                        title={
                          ["Projektstart", "Måldatum", "Projektslut", "Idag"][
                            i
                          ] +
                          " " +
                          d
                        }
                        style={{
                          left: x(d) + (i === 2 ? zoom : 0),
                          borderColor: [
                            "#409981",
                            "#dc8b23",
                            "#5774ab",
                            "#ef4659",
                          ][i],
                        }}
                      />
                    ),
                )}
                <svg width={wide} height={rows.length * h} className="arrows">
                  <defs>
                    <marker
                      id="arrow"
                      markerWidth="6"
                      markerHeight="6"
                      refX="5"
                      refY="3"
                      orient="auto"
                    >
                      <path d="M0 0 L6 3 L0 6Z" fill="#7286a4" />
                    </marker>
                  </defs>
                  {p.Beroenden.map((b) => {
                    const i = pos.get(b.Från),
                      j = pos.get(b.Till);
                    if (
                      i == null ||
                      j == null ||
                      Math.max(i, j) < first ||
                      Math.min(i, j) > last
                    )
                      return null;
                    const a = render.get(b.Från),
                      t = render.get(b.Till),
                      u = b.Typ[0] === "F" ? 1 : -1,
                      v = b.Typ[1] === "F" ? 1 : -1;
                    const X =
                        x(u === 1 ? a.end : a.start) + (u === 1 ? zoom : 0),
                      Y = x(v === 1 ? t.end : t.start) + (v === 1 ? zoom : 0);
                    return (
                      <path
                        key={b.ID}
                        style={{ pointerEvents: "stroke", cursor: "pointer" }}
                        onClick={() => open(b.Till)}
                        d={`M${X} ${i * h + 20} h${u * 7} V${i * h + (j > i ? 38 : 2)} H${Y + v * 9} V${j * h + 20} H${Y}`}
                        stroke={
                          related.has(a.ID) && related.has(t.ID)
                            ? "#2463eb"
                            : "#8292ac"
                        }
                        fill="none"
                        strokeWidth="1.5"
                        markerEnd="url(#arrow)"
                      >
                        <title>
                          {a.Aktivitet} → {t.Aktivitet} · {b.Typ}{" "}
                          {b.Förskjutning} · Redigera
                        </title>
                      </path>
                    );
                  })}
                </svg>
              </div>
            )}
            {rows.slice(first, last).map((obj, index) => {
              const i = index + first,
                a = "Aktivitet" in obj ? obj : null,
                f = "list" in obj ? obj : null,
                r = a ? render.get(a.ID) : null;
              const begin = r?.start || obj.start,
                finish = r?.end || obj.end,
                base = s.base.get(obj.ID),
                missing =
                  a &&
                  (a.incoming.some((b) => !pos.has(b.Från)) ||
                    a.outgoing.some((b) => !pos.has(b.Till)));
              const toggle = () =>
                H(
                  hidden.includes(obj.ID)
                    ? hidden.filter((x) => x !== obj.ID)
                    : [...hidden, obj.ID],
                );
              const bounds = (l: string, r: string) => ({
                left: x(l),
                width: Math.max(8, x(r) - x(l) + zoom),
              });
              return (
                <div
                  key={obj.ID}
                  data-id={a?.ID}
                  className={
                    "line " +
                    (f
                      ? "phase "
                      : selected === obj.ID
                        ? "chosen "
                        : related.has(obj.ID)
                          ? "related "
                          : "")
                  }
                  style={{ top: i * h }}
                  onClick={() => a && select(a.ID)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    context({
                      x: Math.min(innerWidth - 220, e.clientX),
                      y: Math.min(innerHeight - 190, e.clientY),
                      a,
                      f: a?.Fas || obj.ID,
                    });
                  }}
                >
                  <div className="fixedcells" style={{ width: left }}>
                    <div className="cells" style={layout}>
                      {fields.map((k) => {
                        const v = a
                          ? value(a, k)
                          : (
                              {
                                Start: begin,
                                Slut: finish,
                                Dagar: f?.days,
                                Procent: f?.percent + "%",
                              } as any
                            )[k];
                        return (
                          <div key={k} title={String(v ?? "")}>
                            {k === "Nr" ? (
                              i + 1
                            ) : k === "Aktivitet" && f ? (
                              <button
                                style={{ borderLeft: "4px solid " + f.Färg }}
                                onClick={toggle}
                              >
                                {hidden.includes(f.ID) ? (
                                  <ChevronRight />
                                ) : (
                                  <ChevronDown />
                                )}
                                {f.Fasnamn} ({f.list.length})
                              </button>
                            ) : a &&
                              [
                                "Aktivitet",
                                "Ansvarig",
                                "Start",
                                "Slut",
                                "Dagar",
                                "Procent",
                              ].includes(k) ? (
                              <>
                                {k === "Aktivitet" && (
                                  <button
                                    className={a.late ? "danger" : ""}
                                    title={
                                      missing
                                        ? "Dold koppling · Öppna aktivitet"
                                        : "Öppna aktivitet"
                                    }
                                    onClick={() => open(a.ID)}
                                  >
                                    {missing ? "↗" : !a.Dagar ? "◆" : "›"}
                                  </button>
                                )}
                                <input
                                  key={String(v)}
                                  aria-label={k + " " + a.Aktivitet}
                                  defaultValue={v}
                                  onFocus={() => select(a.ID)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Escape")
                                      e.currentTarget.value = String(v);
                                    if (["Enter", "Escape"].includes(e.key))
                                      e.currentTarget.blur();
                                  }}
                                  onBlur={(e) => {
                                    const val = e.target.value;
                                    e.target.value = String(v);
                                    if (val !== String(v)) update(a, k, val);
                                  }}
                                />
                              </>
                            ) : a && k === "Status" ? (
                              <select
                                value={v}
                                onChange={(e) => update(a, k, e.target.value)}
                              >
                                {statuses.map((x) => (
                                  <option key={x}>{x}</option>
                                ))}
                              </select>
                            ) : (
                              v
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  {!table && (
                    <div
                      className="track"
                      style={{ width: wide }}
                      onDoubleClick={(e) => {
                        if (e.target === e.currentTarget)
                          open(
                            undefined,
                            a?.Fas || obj.ID,
                            iso(
                              start +
                                Math.floor(
                                  (e.clientX -
                                    e.currentTarget.getBoundingClientRect()
                                      .left) /
                                    zoom,
                                ),
                            ),
                          );
                      }}
                    >
                      {begin && (
                        <button
                          title={
                            (a?.Aktivitet || f?.Fasnamn) +
                            " · " +
                            begin +
                            " → " +
                            finish
                          }
                          className={
                            "bar " +
                            (a ? (!a.Dagar ? "diamond" : "") : "summary")
                          }
                          style={{
                            ...bounds(begin, finish),
                            background:
                              critical && r && !r.float
                                ? "#d94454"
                                : a?.Procent === 100
                                  ? "#16946e"
                                  : obj.Färg,
                          }}
                          onPointerDown={(e) => a && drag(e, a)}
                          onClick={(e) => {
                            if (f) toggle();
                            else if (e.detail === 0 || touch.current)
                              open(obj.ID);
                          }}
                        >
                          {r && r.Dagar > 0 && (
                            <>
                              <i style={{ width: r.Procent + "%" }} />
                              <b data-mode="left" title="Justera start" />
                              <b data-mode="right" title="Ändra längd" />
                              <b
                                data-mode="percent"
                                title="Färdiggrad"
                                style={{ left: r.Procent + "%" }}
                              />
                              <b
                                data-mode="link"
                                title="Dra till efterföljare"
                              />
                            </>
                          )}
                        </button>
                      )}
                      {baseline && base?.Start && (
                        <div
                          className="baseline"
                          style={bounds(base.Start, base.Slut)}
                        />
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            <div
              style={{
                position: "sticky",
                left: 0,
                width: left,
                height: "100%",
                background: "var(--paper)",
                pointerEvents: "none",
                clipPath: "inset(" + rows.length * h + "px 0 0 0)",
                zIndex: 3,
              }}
            />
            <button
              className="newrow"
              style={{ top: rows.length * h }}
              onClick={() => open()}
            >
              + Ny aktivitet
            </button>
          </div>
        </div>
      </div>
      {menu && (
        <div
          className="shade"
          style={{ background: "transparent" }}
          onClick={() => context(undefined)}
        >
          <div className="popup" style={{ left: menu.x, top: menu.y }}>
            <button onClick={() => open(undefined, menu.f)}>
              Ny aktivitet
            </button>
            {menu.a && (
              <button onClick={() => open(menu.a!.ID)}>
                Redigera aktivitet
              </button>
            )}
            <button onClick={settings}>Hantera faser</button>
          </div>
        </div>
      )}
      {preview && <div className="floating">{preview.text}</div>}
      {!table && (
        <div className="tools bottom">
          {total > left && (
            <label>
              Tabell
              <input
                type="range"
                min="0"
                max={total - left}
                value={offset}
                onChange={(e) => O(+e.target.value)}
              />
            </label>
          )}
          <label>
            Delning
            <input
              type="range"
              min="20"
              max="75"
              value={split}
              onChange={(e) => L(+e.target.value)}
            />
          </label>
          <label>
            Zoom
            <input
              type="range"
              min="1"
              max="80"
              value={zoom}
              onChange={(e) => change(+e.target.value)}
            />
          </label>
          <span>
            ◆ Milstolpe　·　<span style={{ color: "#e95160" }}>│ Idag</span>
            　·　Slut {s.end}
          </span>
        </div>
      )}
    </>
  );
}
