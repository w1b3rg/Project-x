import { ui, term } from "./locales";
import { useState, useRef, type ReactNode, useEffect } from "react";
import { X, Plus, Trash2, ArrowUp, ArrowDown, Copy } from "lucide-react";
import {
  type Plan,
  type Task,
  id,
  choices,
  dates,
  exceptions,
  phase,
  rule,
  link,
  clean,
  copyTaskPlan,
  resource,
  status,
  statuses,
} from "./model";
import { day } from "./calendar";
import { parseRate } from "./costModel";
import {
  projectDates,
  taskDates,
  dateHint,
  within,
  checkTaskDates,
  type DateRange,
} from "./dateLimits";
import { schedule, type Schedule } from "./schedule";
export function Modal({
  title,
  subtitle,
  close,
  children,
  side = false,
}: {
  title: string;
  subtitle?: string;
  close: () => void;
  children: ReactNode;
  side?: boolean;
}) {
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    const previous = document.activeElement;
    panel.current?.focus({ preventScroll: true });
    return () => {
      if (previous instanceof HTMLElement)
        previous.focus({ preventScroll: true });
    };
  }, []);
  return (
    <div className={"shade " + (side ? "side" : "")}>
      <section
        ref={panel}
        tabIndex={-1}
        aria-modal="true"
        role="dialog"
        aria-label={title}
        onKeyDown={(e) => {
          if (e.key !== "Tab") return;
          const nodes = Array.from(
            e.currentTarget.querySelectorAll<HTMLElement>(
              "button:enabled,input:enabled,textarea:enabled,select:enabled,video[controls],summary",
            ),
          ).filter((el) => el.getClientRects().length);
          const first = nodes[0],
            last = nodes[nodes.length - 1];
          if (
            e.shiftKey &&
            (e.target === first || e.target === panel.current)
          ) {
            e.preventDefault();
            last?.focus();
          }
          if (!e.shiftKey && e.target === last) {
            e.preventDefault();
            first?.focus();
          }
        }}
      >
        <header>
          <div>
            <h2>{title}</h2>
            {subtitle && <small>{subtitle}</small>}
          </div>
          <button title={ui.stäng} onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
const names: Record<string, string> = {
  Start: ui.önskadStart,
  Plandagar: ui.planeradLängdArbetsdagar,
  Fasbyte: ui.startFörNästaFas,
  Dagar: ui.arbetsdagar0Milstolpe,
  Tidigast: ui.tidigasteStart,
  Väntetid: ui.väntetidArbetsdagar,
  Kapacitet: ui.timmarPerDag,
  Tillgänglighet: ui.tillgänglighet,
  Arbetstimmar: ui.timmarPerArbetsdag,
  FaktiskStart: ui.faktiskStart,
  FaktisktSlut: ui.faktisktSlut,
  Timmar: ui.planeradeTimmar,
  Faktisktimmar: ui.faktiskaTimmar,
  Måldatum: ui.önskatSlut,
  Blockeringsorsak: ui.blockeradAngeOrsak,
  Förskjutning: ui.förskjutningDagar,
};
type DateLimit = DateRange & { accepts: (date: string) => boolean };

export function Fields({
  obj,
  refresh,
  skip = [],
  only,
  dateLimit,
}: {
  obj: any;
  refresh: () => void;
  skip?: string[];
  only?: string[];
  dateLimit?: DateLimit;
}) {
  return (
    <div className="fields">
      {(only || Object.keys(obj))
        .filter(
          (k) =>
            !["ID", "Format", "Ordning", "Arbetsdagar", ...skip].includes(k),
        )
        .map((k) => {
          if (k === "Timkostnad")
            return (
              <label key={k}>
                {ui.timkostnad}
                <input
                  inputMode="decimal"
                  placeholder={ui.valfritt}
                  defaultValue={String(obj[k]).replace(".", ",")}
                  onChange={(e) => {
                    obj[k] = parseRate(e.target.value);
                    refresh();
                  }}
                />
              </label>
            );
          const opts = k === "Typ" && obj.Datum ? exceptions : choices[k],
            num = typeof obj[k] === "number";
          const limit = dates.includes(k) ? dateLimit : undefined;
          const attrs = {
            value: obj[k],
            onChange: (e: any) => {
              if (limit && !limit.accepts(e.target.value)) return;
              if (k === "Datum" && obj.Slutdatum === obj.Datum)
                obj.Slutdatum = e.target.value;
              obj[k] = num ? Number(e.target.value) : e.target.value;
              refresh();
            },
          };
          return (
            <label key={k}>
              {names[k] || term(k)}
              {opts ? (
                <select {...attrs}>
                  {opts.map((v) => (
                    <option key={v} value={v}>
                      {term(v)}
                    </option>
                  ))}
                </select>
              ) : ["Kommentar", "Beskrivning"].includes(k) ? (
                <textarea {...attrs} />
              ) : (
                <input
                  step={
                    k === "Timmar" || k === "Faktisktimmar" ? "any" : undefined
                  }
                  min={limit?.min}
                  max={limit?.max}
                  type={
                    dates.includes(k)
                      ? "date"
                      : k === "Färg"
                        ? "color"
                        : num
                          ? "number"
                          : "text"
                  }
                  {...attrs}
                />
              )}
            </label>
          );
        })}
    </div>
  );
}
export type Edit = {
  draft: Plan;
  mode: "new" | "settings" | "task" | "resources";
  id?: string;
  step?: number;
};
export function Editor({
  edit,
  close,
  commit,
  s,
}: {
  edit: Edit;
  close: () => void;
  commit: (p: Plan, newPlan?: boolean) => void;
  s: Schedule;
}) {
  const { draft: p, mode, id: key } = edit;
  const article = useRef<HTMLElement>(null);
  const [warning, warn] = useState("");

  const [step, set] = useState(edit.step || 0),
    [, draw] = useState(0),
    refresh = () => {
      warn("");
      draw((n) => n + 1);
    };
  const P = p.Projekt[0],
    C = p.Inställningar[0],
    a = p.Aktiviteter.find((t) => t.ID === key),
    old = key ? s.get(key) : undefined;
  const isNew = mode === "new",
    wizard = isNew || mode === "settings";
  // A new name may still be blank while a user is choosing dates.
  function draftSchedule() {
    return schedule({
      ...p,
      Projekt: [{ ...P, Projektnamn: P.Projektnamn.trim() || "–" }],
      Faser: p.Faser.map((f) => ({ ...f, Fasnamn: f.Fasnamn.trim() || "–" })),
      Aktiviteter: p.Aktiviteter.map((t) =>
        t === a ? { ...t, Aktivitet: t.Aktivitet.trim() || "–" } : t,
      ),
    });
  }
  let live: Schedule | undefined,
    problem = "";
  if (a || wizard)
    try {
      live = draftSchedule();
    } catch (err) {
      problem = (err as Error).message;
    }
  const computed = a ? live?.get(a.ID) : undefined;
  function go(to: number) {
    if (to > step) {
      if (!P.Projektnamn.trim() || !P.Projektstart) {
        warn(ui.angeProjektnamnOchProjektstart);
        set(0);
        return;
      }
      if (!C.Arbetsdagar) {
        warn(ui.väljMinstEnArbetsdag);
        set(1);
        return;
      }
      if (to === 3 && p.Faser.some((f) => !f.Fasnamn.trim())) {
        warn(ui.namngeVarjeFas);
        set(2);
        return;
      }
    }
    warn("");
    set(to);
    article.current?.scrollTo(0, 0);
  }
  function dateLimit(range: DateRange): DateLimit {
    return {
      ...range,
      accepts(date) {
        if (within(range, date)) return true;
        warn(dateHint(range));
        return false;
      },
    };
  }
  const phaseLimit = dateLimit(projectDates(p));
  const activityLimit = a ? dateLimit(taskDates(p, s, a.Fas)) : undefined;
  function autoDate(
    obj: { Start?: string; Tidigast: string },
    field: "Start" | "Tidigast",
    value: string,
    label: string,
    limit?: DateLimit,
  ) {
    return (
      <label className="autoDate">
        {label}
        <input
          type="date"
          min={limit?.min}
          max={limit?.max}
          value={obj[field] || value}
          onChange={(e) => {
            if (limit && !limit.accepts(e.target.value)) return;
            obj[field] = e.target.value;
            refresh();
          }}
        />
        {obj[field] && obj[field] !== value && value && (
          <small>
            {ui.beräknadStart} {value}
          </small>
        )}
        {obj[field] ? (
          <button
            type="button"
            onClick={() => {
              obj[field] = "";
              refresh();
            }}
          >
            {ui.återställAutomatiskt}
          </button>
        ) : (
          <small>{ui.automatisk}</small>
        )}
      </label>
    );
  }
  const renumber = () => {
    p.Faser.forEach((f, i) => (f.Ordning = i + 1));
    refresh();
  };
  const remove = (t: Task) => {
    if (confirm(ui.taBortAktivitetenOchDessLänkar)) {
      clean(p, [t.ID]);
      commit(p);
    }
  };
  useEffect(() => {
    function handle(e: KeyboardEvent) {
      if (e.key === "Escape") close();
      if (e.key === "Delete" && a && old && e.target === document.body)
        remove(a);
    }
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  });
  const labels = ["Grundinformation", "Kalender", "Faser", "Summering"];
  const assignment = (r: string) =>
    p.Resurstilldelning.some((x) => x.ResursID === r && x.AktivitetsID === key);
  return (
    <Modal
      title={
        wizard
          ? isNew
            ? ui.skapaNyttProjekt
            : ui.projektinställningar
          : a
            ? old
              ? ui.redigeraAktivitet
              : ui.nyAktivitet
            : ui.hanteraResurser
      }
      side={!!a}
      close={close}
    >
      {wizard && (
        <nav>
          {labels.map((v, i) => (
            <button
              key={v}
              className={i === step ? "active" : ""}
              onClick={() => go(i)}
            >
              {i + 1}. {term(v)}
            </button>
          ))}
        </nav>
      )}
      <article ref={article}>
        {wizard && step === 0 && (
          <>
            <Fields
              obj={P}
              only={[
                "Projektnamn",
                "Projektnummer",
                "Projektstart",
                "Måldatum",
                "Projektledare",
                "Projektstatus",
                "Beskrivning",
                "Version",
              ]}
              refresh={refresh}
            />
            <p>{ui.projektstartStyrDenFörstaFasenÖnskatSlut}</p>
            {!isNew && (
              <Fields obj={P} only={["Statusdatum"]} refresh={refresh} />
            )}
          </>
        )}
        {wizard && step === 1 && (
          <>
            <h3>
              {ui.arbetsvecka} {C.Arbetsdagar.length} {ui.dagar}
            </h3>
            <div className="flex flex-wrap gap-1">
              {["Mån", "Tis", "Ons", "Tor", "Fre", "Lör", "Sön"].map((d, i) => {
                const n = String(i + 1),
                  on = C.Arbetsdagar.includes(n);
                return (
                  <button
                    key={d}
                    className={on ? "active" : ""}
                    onClick={() => {
                      C.Arbetsdagar = on
                        ? C.Arbetsdagar.replace(n, "")
                        : C.Arbetsdagar + n;
                      refresh();
                    }}
                  >
                    {term(d)}
                  </button>
                );
              })}
            </div>
            <Fields obj={C} skip={["Fasbyte"]} refresh={refresh} />
            <h3>{ui.kalenderundantag}</h3>
            <p>{ui.vidÖverlappGällerDetSistaUndantaget}</p>
            {p.Kalender.map((r, i) => (
              <fieldset key={i}>
                <Fields obj={r} refresh={refresh} />
                <button
                  onClick={() => {
                    p.Kalender.splice(i, 1);
                    refresh();
                  }}
                >
                  {ui.taBort}
                </button>
              </fieldset>
            ))}
            <button
              onClick={() => {
                p.Kalender.push({
                  ...rule(),
                  Datum: P.Projektstart,
                  Slutdatum: P.Projektstart,
                });
                refresh();
              }}
            >
              {ui.läggTillUndantag}
            </button>
          </>
        )}
        {wizard && step === 2 && (
          <>
            <div className="phaseRule">
              <Fields obj={C} only={["Fasbyte"]} refresh={refresh} />
              <p>
                {C.Fasbyte === "Samma dag"
                  ? ui.nästaFasBörjarPåFöregåendeFasSlutdag
                  : ui.nästaFasBörjarFörstaArbetsdagenEfterFöregående}{" "}
                {ui.ledigaDagarHoppasÖver}
                {P.Måldatum && (
                  <strong className="block">{dateHint(phaseLimit)}</strong>
                )}
              </p>
            </div>
            {!p.Faser.length && <p>{ui.duKanLäggaTillFaserNuEller}</p>}
            {p.Faser.map((f, i) => {
              const plan = live?.phases[i],
                hasTasks = p.Aktiviteter.some((t) => t.Fas === f.ID);
              return (
                <fieldset
                  key={f.ID}
                  className="phaseForm"
                  style={{ borderLeftColor: f.Färg }}
                >
                  <div className="flex items-center gap-1">
                    <strong className="mr-auto">
                      {ui.fas} {i + 1}
                    </strong>
                    {[-1, 1].map((n) => (
                      <button
                        key={n}
                        title={ui.flyttaFas}
                        disabled={!p.Faser[i + n]}
                        onClick={() => {
                          p.Faser.splice(i, 1);
                          p.Faser.splice(i + n, 0, f);
                          renumber();
                        }}
                      >
                        {n < 0 ? <ArrowUp /> : <ArrowDown />}
                      </button>
                    ))}
                    <button
                      title={ui.dupliceraFas}
                      onClick={() => {
                        const F = {
                            ...f,
                            ID: id(),
                            Fasnamn: f.Fasnamn + ui.kopia,
                          },
                          map = new Map();
                        p.Faser.splice(i + 1, 0, F);
                        for (const t of p.Aktiviteter.filter(
                          (x) => x.Fas === f.ID,
                        )) {
                          const copy = copyTaskPlan(t);
                          map.set(t.ID, copy.ID);
                          p.Aktiviteter.push({ ...copy, Fas: F.ID });
                        }
                        for (const b of [...p.Beroenden])
                          if (map.has(b.Till))
                            p.Beroenden.push({
                              ...b,
                              ID: id(),
                              Till: map.get(b.Till),
                              Från: map.get(b.Från) || b.Från,
                            });
                        for (const r of [...p.Resurstilldelning])
                          if (map.has(r.AktivitetsID))
                            p.Resurstilldelning.push({
                              ...r,
                              AktivitetsID: map.get(r.AktivitetsID),
                            });
                        renumber();
                      }}
                    >
                      <Copy />
                    </button>
                    <button
                      title={ui.taBortFas}
                      onClick={() => {
                        if (confirm(ui.raderaFasMedAllaAktiviteter)) {
                          clean(
                            p,
                            p.Aktiviteter.filter((t) => t.Fas === f.ID).map(
                              (t) => t.ID,
                            ),
                          );
                          p.Faser.splice(i, 1);
                          renumber();
                        }
                      }}
                    >
                      <Trash2 />
                    </button>
                  </div>
                  <Fields
                    obj={f}
                    only={["Fasnamn", "Ansvarig"]}
                    refresh={refresh}
                  />
                  <div className="fields">
                    {autoDate(
                      f,
                      "Tidigast",
                      plan?.start || "",
                      ui.startdatum,
                      phaseLimit,
                    )}
                    <label>
                      {ui.slutdatum}
                      <input
                        type="date"
                        readOnly={hasTasks}
                        value={plan?.end || ""}
                        min={plan?.start || phaseLimit.min}
                        max={phaseLimit.max}
                        onChange={(e) => {
                          if (!plan || !live || hasTasks) return;
                          const end = e.target.value;
                          if (!phaseLimit.accepts(end)) return;
                          if (!end) f.Plandagar = 0;
                          else if (
                            end < plan.start ||
                            !live.cal.work(day(end))
                          ) {
                            warn(ui.väljEnArbetsdagFrånFasensStart);
                            return;
                          } else
                            f.Plandagar = live.cal.diff(end, plan.start) + 1;
                          refresh();
                        }}
                      />
                      <small>
                        {hasTasks
                          ? ui.styrsAvAktiviteter
                          : f.Plandagar
                            ? ui.preliminärt
                            : ui.ingenLängdAngiven}
                      </small>
                    </label>
                  </div>
                  {P.Måldatum &&
                    ((plan && plan.end > P.Måldatum) ||
                      f.Tidigast > P.Måldatum ||
                      f.Måldatum > P.Måldatum) && (
                      <div className="validation">
                        {ui.fasEfterProjektmål} {P.Måldatum}.
                      </div>
                    )}
                  {hasTasks ? (
                    <div className="notice">
                      {ui.planeradFas} {plan?.start} → {plan?.end} ·{" "}
                      {plan?.days} {ui.arbetsdagar}
                    </div>
                  ) : (
                    <>
                      <Fields
                        obj={f}
                        only={["Plandagar", "Väntetid"]}
                        refresh={refresh}
                      />
                      <small>
                        {ui.aktiviteternaTarÖverLängdenNärDenFörsta}
                      </small>
                    </>
                  )}
                  <details>
                    <summary>{ui.flerInställningar}</summary>
                    {hasTasks && <small>{ui.aktivitetsgränser}</small>}
                    <Fields
                      obj={f}
                      dateLimit={phaseLimit}
                      only={[
                        "Beskrivning",
                        "Färg",
                        "Måldatum",
                        "Kommentar",
                        ...(hasTasks ? ["Plandagar", "Väntetid"] : []),
                      ]}
                      refresh={refresh}
                    />
                  </details>
                </fieldset>
              );
            })}
            <button
              onClick={() => {
                p.Faser.push({
                  ...phase(),
                  Fasnamn: ui.nyttFasnamn + (p.Faser.length + 1),
                });
                requestAnimationFrame(() =>
                  article.current
                    ?.querySelector(".phaseForm:last-of-type")
                    ?.scrollIntoView({ block: "nearest" }),
                );
                renumber();
              }}
            >
              <Plus /> {ui.nyFas}
            </button>
          </>
        )}
        {wizard && step === 3 && (
          <>
            <h2>{P.Projektnamn || ui.angeProjektnamnISteg1}</h2>
            <p>
              {P.Projektledare} · {P.Projektstart} →{" "}
              {P.Måldatum || ui.öppetSlut}
            </p>
            <p>
              {C.Arbetsdagar.length} {ui.dagarPerVecka} {C.Arbetstimmar}{" "}
              {ui.kalendertimmar} {p.Kalender.length} {ui.undantag}
            </p>
            <h3>
              {p.Faser.length || 1} {ui.faser} {term(C.Fasbyte)}
            </h3>
            {!p.Faser.length && (
              <p>
                {ui.förstaFasenSammanfattning} {live?.cal.date(0)}
              </p>
            )}
            {live?.phases.map((f) => (
              <div className="summaryItem" key={f.ID}>
                <strong>{f.Fasnamn}</strong> {f.start} → {f.end} · {f.days}{" "}
                {ui.dagKort}
              </div>
            ))}
            <p>
              {ui.beräknatProjektslut} {live?.end}
            </p>
            <p>{ui.duKanÄndraAllaUppgifterSenareUnder}</p>
          </>
        )}
        {mode === "resources" && (
          <>
            <p>{ui.timprisTips}</p>
            {p.Resurser.map((r, i) => (
              <fieldset key={r.ID}>
                <Fields obj={r} refresh={refresh} />
                <button
                  onClick={() => {
                    if (confirm(ui.taBortResursOchTilldelningar)) {
                      p.Resurser.splice(i, 1);
                      p.Resurstilldelning = p.Resurstilldelning.filter(
                        (x) => x.ResursID !== r.ID,
                      );
                      refresh();
                    }
                  }}
                >
                  {ui.taBort}
                </button>
              </fieldset>
            ))}
            <button
              onClick={() => {
                p.Resurser.push({ ...resource(), Kapacitet: C.Arbetstimmar });
                refresh();
              }}
            >
              {ui.nyResurs}
            </button>
          </>
        )}
        {a && activityLimit && (
          <>
            {computed && (
              <div className="notice">
                {computed.start} → {computed.end} · {computed.reason}
                <br />
                {ui.senast} {computed.latest} → {computed.latestEnd}
                <br />
                {ui.totaltGlapp} {computed.float} {ui.dFrittGlapp}{" "}
                {computed.free} {ui.dagKort}
                {a.Start && computed.start > a.Start && (
                  <p>{ui.önskadStartLiggerFöreTillåtetDatumEller}</p>
                )}
              </div>
            )}
            <Fields obj={a} only={["Aktivitet"]} refresh={refresh} />
            <div className="fields">
              <label>
                {ui.fas}
                <select
                  value={a.Fas}
                  onChange={(e) => {
                    a.Fas = e.target.value;
                    refresh();
                  }}
                >
                  {p.Faser.map((f) => (
                    <option key={f.ID} value={f.ID}>
                      {f.Fasnamn}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {ui.status}
                <select
                  value={status(a)}
                  onChange={(e) => {
                    a.Procent = [0, 50, 100][e.target.selectedIndex];
                    refresh();
                  }}
                >
                  {statuses.map((x) => (
                    <option key={x} value={x}>
                      {term(x)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <p className="dateHint">{dateHint(activityLimit)}</p>
            <div className="fields">
              {autoDate(
                a,
                "Start",
                computed?.start || "",
                ui.startdatum,
                activityLimit,
              )}
            </div>
            <Fields
              obj={a}
              dateLimit={activityLimit}
              only={["Dagar", "Procent", "Ansvarig", "Tidigast", "Deadline"]}
              refresh={refresh}
            />
            {computed && a.Dagar > 0 && (
              <div className="fields">
                <label>
                  {ui.ändraSlutdatum}
                  <input
                    type="date"
                    value={computed.end}
                    min={
                      computed.start > activityLimit.min
                        ? computed.start
                        : activityLimit.min
                    }
                    max={activityLimit.max}
                    onChange={(e) => {
                      const end = e.target.value;
                      if (!activityLimit.accepts(end)) return;
                      if (
                        end < computed.start ||
                        end >= "2200" ||
                        !s.cal.work(day(end))
                      ) {
                        alert(ui.väljEnArbetsdagFrånAktivitetensStart);
                        return;
                      }
                      a.Dagar = s.cal.diff(end, computed.start) + 1;
                      refresh();
                    }}
                  />
                </label>
                <button
                  onClick={() => {
                    const start = prompt(
                      ui.nyStartMedBibehålletSlut,
                      computed.start,
                    );
                    if (
                      !start ||
                      !/^\d{4}-\d{2}-\d{2}$/.test(start) ||
                      !activityLimit.accepts(start) ||
                      start > computed.end ||
                      !Number.isFinite(day(start)) ||
                      !s.cal.work(day(start))
                    )
                      return;
                    const before = { ...a };
                    a.Start = start;
                    a.Dagar = s.cal.diff(computed.end, start) + 1;
                    if (draftSchedule().get(a.ID)?.end !== computed.end) {
                      Object.assign(a, before);
                      alert(ui.startenBegränsasAvKalenderFasEllerBeroende);
                    }
                    refresh();
                  }}
                >
                  {ui.behållSlutFlyttaStart}
                </button>
              </div>
            )}
            <label className="inline">
              <input
                type="checkbox"
                checked={!a.Dagar}
                onChange={() => {
                  a.Dagar = a.Dagar ? 0 : 1;
                  refresh();
                }}
              />{" "}
              {ui.milstolpe}
            </label>
            <h3>{ui.föregångare}</h3>
            {p.Beroenden.filter((b) => b.Till === a.ID).map((b) => (
              <fieldset key={b.ID}>
                <select
                  aria-label={ui.föregångare}
                  value={b.Från}
                  onChange={(e) => {
                    b.Från = e.target.value;
                    refresh();
                  }}
                >
                  <option value="">{ui.väljAktivitet}</option>
                  {p.Aktiviteter.filter((t) => t !== a).map((t) => (
                    <option value={t.ID} key={t.ID}>
                      {t.Aktivitet}
                    </option>
                  ))}
                </select>
                <Fields
                  obj={b}
                  only={["Typ", "Förskjutning"]}
                  refresh={refresh}
                />
                <button
                  onClick={() => {
                    p.Beroenden = p.Beroenden.filter((x) => x !== b);
                    refresh();
                  }}
                >
                  {ui.taBortLänk}
                </button>
              </fieldset>
            ))}
            <button
              disabled={p.Aktiviteter.length < 2}
              onClick={() => {
                p.Beroenden.push({ ...link(), Till: a.ID });
                refresh();
              }}
            >
              {ui.beroende}
            </button>
            <p>
              {ui.efterföljare}{" "}
              {old?.outgoing.map((b) => s.get(b.Till).Aktivitet).join(", ") ||
                ui.inga}
            </p>
            <h3>{ui.detaljerOchUppföljning}</h3>
            <small>
              {ui.id} {a.ID}
            </small>
            <Fields
              obj={a}
              dateLimit={activityLimit}
              only={[
                "Beskrivning",
                "Prioritet",
                "Timmar",
                "Faktisktimmar",
                "FaktiskStart",
                "FaktisktSlut",
                "Blockeringsorsak",
                "Kommentar",
                "Färg",
              ]}
              refresh={refresh}
            />
            <h3>{ui.resurser}</h3>
            {!p.Resurser.length && <p>{ui.läggTillPersonerIResurser}</p>}
            {p.Resurser.map((r) => (
              <label className="inline" key={r.ID}>
                <input
                  type="checkbox"
                  checked={assignment(r.ID)}
                  onChange={() => {
                    if (assignment(r.ID))
                      p.Resurstilldelning = p.Resurstilldelning.filter(
                        (x) => x.ResursID !== r.ID || x.AktivitetsID !== a.ID,
                      );
                    else
                      p.Resurstilldelning.push({
                        ResursID: r.ID,
                        AktivitetsID: a.ID,
                      });
                    refresh();
                  }}
                />
                {r.Namn}
              </label>
            ))}
            {old && (
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    try {
                      checkTaskDates(p, s, a);
                    } catch (e) {
                      warn((e as Error).message);
                      return;
                    }
                    const copy = copyTaskPlan(a);
                    const ID = copy.ID;
                    p.Aktiviteter.push({
                      ...copy,
                      Aktivitet: a.Aktivitet + ui.kopia,
                    });
                    p.Beroenden.push(
                      ...p.Beroenden.filter((x) => x.Till === a.ID).map(
                        (x) => ({ ...x, ID: id(), Till: ID }),
                      ),
                    );
                    p.Resurstilldelning.push(
                      ...p.Resurstilldelning.filter(
                        (x) => x.AktivitetsID === a.ID,
                      ).map((x) => ({ ...x, AktivitetsID: ID })),
                    );
                    commit(p);
                  }}
                >
                  <Copy /> {ui.duplicera}
                </button>
                <button onClick={() => remove(a)}>
                  <Trash2 /> {ui.taBort}
                </button>
              </div>
            )}
          </>
        )}
      </article>
      {(warning || problem) && (
        <div className="validation" role="alert">
          {warning || problem}
        </div>
      )}
      <footer>
        <button onClick={close}>{ui.avbryt}</button>
        {wizard && step > 0 && (
          <button onClick={() => go(step - 1)}>{ui.tillbaka}</button>
        )}
        {wizard && step < 3 && (
          <button className="primary" onClick={() => go(step + 1)}>
            {ui.nästa}
          </button>
        )}
        {(!isNew || step === 3) && (
          <button
            className={wizard && step < 3 ? "" : "primary"}
            onClick={() => {
              try {
                if (isNew && !p.Faser.length)
                  p.Faser.push({ ...phase(), Fasnamn: ui.förstaFasnamn });
                if (a && !a.Aktivitet.trim()) {
                  warn(ui.angeAktivitetensNamn);
                  return;
                }
                if (a) checkTaskDates(p, s, a);
                schedule(p);
                commit(p, isNew);
              } catch (e) {
                warn((e as Error).message);
              }
            }}
          >
            {isNew ? ui.skapaProjekt : ui.tillämpa}
          </button>
        )}
      </footer>
    </Modal>
  );
}
