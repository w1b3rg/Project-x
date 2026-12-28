import { useState, type ReactNode, useEffect } from "react";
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
  resource,
  status,
  statuses,
} from "./model";
import { day } from "./calendar";
import { schedule, type Schedule } from "./schedule";
export function Modal({
  title,
  close,
  children,
  side = false,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  side?: boolean;
}) {
  return (
    <div className={"shade " + (side ? "side" : "")}>
      <section role="dialog" aria-label={title}>
        <header>
          <h2>{title}</h2>
          <button title="Stäng" onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
const names: Record<string, string> = {
  Start: "Önskad start",
  Dagar: "Arbetsdagar (0 = milstolpe)",
  Tidigast: "Tidigaste start",
  Väntetid: "Väntetid (arbetsdagar)",
  Kapacitet: "Timmar per dag",
  Tillgänglighet: "Tillgänglighet (%)",
  Arbetstimmar: "Timmar per arbetsdag",
  FaktiskStart: "Faktisk start",
  FaktisktSlut: "Faktiskt slut",
  Timmar: "Planerade timmar",
  Faktisktimmar: "Faktiska timmar",
  Måldatum: "Önskat slut",
  Blockeringsorsak: "Blockerad · ange orsak",
  Förskjutning: "Förskjutning (dagar)",
};
export function Fields({
  obj,
  refresh,
  skip = [],
  only,
}: {
  obj: any;
  refresh: () => void;
  skip?: string[];
  only?: string[];
}) {
  return (
    <div className="fields">
      {(only || Object.keys(obj))
        .filter(
          (k) =>
            !["ID", "Format", "Ordning", "Arbetsdagar", ...skip].includes(k),
        )
        .map((k) => {
          const opts = k === "Typ" && obj.Datum ? exceptions : choices[k],
            num = typeof obj[k] === "number";
          const attrs = {
            value: obj[k],
            onChange: (e: any) => {
              obj[k] = num ? Number(e.target.value) : e.target.value;
              refresh();
            },
          };
          return (
            <label key={k}>
              {names[k] || k}
              {opts ? (
                <select {...attrs}>
                  {opts.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              ) : ["Kommentar", "Beskrivning"].includes(k) ? (
                <textarea {...attrs} />
              ) : (
                <input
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
  const [step, set] = useState(edit.step || 0),
    [, draw] = useState(0),
    refresh = () => draw((n) => n + 1);
  const P = p.Projekt[0],
    C = p.Inställningar[0],
    a = p.Aktiviteter.find((t) => t.ID === key),
    old = key ? s.get(key) : undefined;
  function preview() {
    if (!a) return;
    try {
      return schedule(p).get(a.ID);
    } catch {
      return undefined;
    }
  }
  const computed = preview();
  const isNew = mode === "new",
    wizard = isNew || mode === "settings";
  const renumber = () => {
    p.Faser.forEach((f, i) => (f.Ordning = i + 1));
    refresh();
  };
  const remove = (t: Task) => {
    if (confirm("Ta bort aktiviteten och dess länkar?")) {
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
            ? "Skapa nytt projekt"
            : "Projektinställningar"
          : a
            ? old
              ? "Redigera aktivitet"
              : "Ny aktivitet"
            : "Hantera resurser"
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
              onClick={() => set(i)}
            >
              {i + 1}. {v}
            </button>
          ))}
        </nav>
      )}
      <article>
        {wizard && step === 0 && <Fields obj={P} refresh={refresh} />}
        {wizard && step === 1 && (
          <>
            <h3>Arbetsvecka · {C.Arbetsdagar.length} dagar</h3>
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
                    {d}
                  </button>
                );
              })}
            </div>
            <Fields obj={C} refresh={refresh} />
            <h3>Kalenderundantag</h3>
            <p>Vid överlapp gäller det sista undantaget.</p>
            {p.Kalender.map((r, i) => (
              <fieldset key={i}>
                <Fields obj={r} refresh={refresh} />
                <button
                  onClick={() => {
                    p.Kalender.splice(i, 1);
                    refresh();
                  }}
                >
                  Ta bort
                </button>
              </fieldset>
            ))}
            <button
              onClick={() => {
                p.Kalender.push(rule());
                refresh();
              }}
            >
              + Lägg till undantag
            </button>
          </>
        )}
        {wizard && step === 2 && (
          <>
            <p>
              Faser följer varandra i listans ordning. Aktiviteter i samma fas
              kan pågå parallellt.
            </p>
            {p.Faser.map((f, i) => (
              <fieldset key={f.ID}>
                <div className="flex items-center gap-1">
                  <strong className="mr-auto">Fas {i + 1}</strong>
                  {[-1, 1].map((n) => (
                    <button
                      key={n}
                      title="Flytta fas"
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
                    title="Duplicera fas"
                    onClick={() => {
                      const F = {
                          ...f,
                          ID: id(),
                          Fasnamn: f.Fasnamn + " kopia",
                        },
                        map = new Map();
                      p.Faser.splice(i + 1, 0, F);
                      for (const t of p.Aktiviteter.filter(
                        (x) => x.Fas === f.ID,
                      )) {
                        const ID = id();
                        map.set(t.ID, ID);
                        p.Aktiviteter.push({ ...t, ID, Fas: F.ID });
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
                    title="Ta bort fas"
                    onClick={() => {
                      if (confirm("Radera fas med alla aktiviteter?")) {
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
                <Fields obj={f} refresh={refresh} />
              </fieldset>
            ))}
            <button
              onClick={() => {
                p.Faser.push(phase());
                renumber();
              }}
            >
              <Plus /> Ny fas
            </button>
          </>
        )}
        {wizard && step === 3 && (
          <>
            <h2>{P.Projektnamn || "Ange projektnamn i steg 1"}</h2>
            <p>
              {P.Projektledare} · {P.Projektstart} →{" "}
              {P.Måldatum || "Öppet slut"}
            </p>
            <p>
              {C.Arbetsdagar.length} dagar per vecka · {C.Arbetstimmar} timmar
              per dag · {p.Kalender.length} undantag
            </p>
            <h3>{p.Faser.length} faser</h3>
            {p.Faser.map((f) => (
              <p key={f.ID}>
                {f.Ordning}. {f.Fasnamn} · {f.Ansvarig}
              </p>
            ))}
          </>
        )}
        {mode === "resources" && (
          <>
            {p.Resurser.map((r, i) => (
              <fieldset key={r.ID}>
                <Fields obj={r} refresh={refresh} />
                <button
                  onClick={() => {
                    if (confirm("Ta bort resurs och tilldelningar?")) {
                      p.Resurser.splice(i, 1);
                      p.Resurstilldelning = p.Resurstilldelning.filter(
                        (x) => x.ResursID !== r.ID,
                      );
                      refresh();
                    }
                  }}
                >
                  Ta bort
                </button>
              </fieldset>
            ))}
            <button
              onClick={() => {
                p.Resurser.push({ ...resource(), Kapacitet: C.Arbetstimmar });
                refresh();
              }}
            >
              + Ny resurs
            </button>
          </>
        )}
        {a && (
          <>
            {computed && (
              <div className="notice">
                {computed.start} → {computed.end} · {computed.reason}
                <br />
                Senast {computed.latest} → {computed.latestEnd}
                <br />
                Totalt glapp {computed.float} d · Fritt glapp {computed.free} d
                {a.Start && computed.start > a.Start && (
                  <p>
                    Önskad start ligger före tillåtet datum eller på en ledig
                    dag.
                  </p>
                )}
              </div>
            )}
            <small>ID {a.ID}</small>
            <Fields obj={a} only={["Aktivitet"]} refresh={refresh} />
            <div className="fields">
              <label>
                Fas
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
                Status
                <select
                  value={status(a)}
                  onChange={(e) => {
                    a.Procent = [0, 50, 100][e.target.selectedIndex];
                    refresh();
                  }}
                >
                  {statuses.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            </div>
            <Fields
              obj={a}
              only={[
                "Start",
                "Dagar",
                "Procent",
                "Ansvarig",
                "Tidigast",
                "Deadline",
              ]}
              refresh={refresh}
            />
            {computed && a.Dagar > 0 && (
              <div className="fields">
                <label>
                  Ändra slutdatum
                  <input
                    type="date"
                    value={computed.end}
                    min={computed.start}
                    max="2199-12-31"
                    onChange={(e) => {
                      const end = e.target.value;
                      if (
                        end < computed.start ||
                        end >= "2200" ||
                        !s.cal.work(day(end))
                      ) {
                        alert("Välj en arbetsdag från aktivitetens start");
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
                      "Ny start med bibehållet slut",
                      computed.start,
                    );
                    if (
                      !start ||
                      !/^\d{4}-\d{2}-\d{2}$/.test(start) ||
                      start < P.Projektstart ||
                      start > computed.end ||
                      !Number.isFinite(day(start)) ||
                      !s.cal.work(day(start))
                    )
                      return;
                    const before = { ...a };
                    a.Start = start;
                    a.Dagar = s.cal.diff(computed.end, start) + 1;
                    if (preview()?.end !== computed.end) {
                      Object.assign(a, before);
                      alert(
                        "Starten begränsas av kalender, fas eller beroende.",
                      );
                    }
                    refresh();
                  }}
                >
                  Behåll slut, flytta start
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
              Milstolpe
            </label>
            <h3>Föregångare</h3>
            {p.Beroenden.filter((b) => b.Till === a.ID).map((b) => (
              <fieldset key={b.ID}>
                <select
                  aria-label="Föregångare"
                  value={b.Från}
                  onChange={(e) => {
                    b.Från = e.target.value;
                    refresh();
                  }}
                >
                  <option value="">Välj aktivitet</option>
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
                  Ta bort länk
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
              + Beroende
            </button>
            <p>
              Efterföljare ·{" "}
              {old?.outgoing.map((b) => s.get(b.Till).Aktivitet).join(", ") ||
                "Inga"}
            </p>
            <h3>Detaljer och uppföljning</h3>
            <Fields
              obj={a}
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
            <h3>Resurser</h3>
            {!p.Resurser.length && <p>Lägg till personer i Resurser.</p>}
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
                    const ID = id();
                    p.Aktiviteter.push({
                      ...a,
                      ID,
                      Aktivitet: a.Aktivitet + " kopia",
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
                  <Copy /> Duplicera
                </button>
                <button onClick={() => remove(a)}>
                  <Trash2 /> Ta bort
                </button>
              </div>
            )}
          </>
        )}
      </article>
      <footer>
        <button onClick={close}>Avbryt</button>
        {wizard && step > 0 && (
          <button onClick={() => set(step - 1)}>Tillbaka</button>
        )}
        {wizard && step < 3 && (
          <button className="primary" onClick={() => set(step + 1)}>
            Nästa
          </button>
        )}
        {(!isNew || step === 3) && (
          <button
            className={wizard && step < 3 ? "" : "primary"}
            onClick={() => {
              try {
                schedule(p);
                commit(p, isNew);
              } catch (e) {
                alert(String(e));
              }
            }}
          >
            {isNew ? "Skapa projekt" : "Tillämpa"}
          </button>
        )}
      </footer>
    </Modal>
  );
}
