import { ui, term, locale } from "./locales";
import { type Plan, status, statuses } from "./model";
import { type Row, type Schedule, progress, snapshot } from "./schedule";
import { matches } from "./gantt";
export function Reports({
  p,
  s,
  view,
  commit,
  show,
  open,
  resources,
}: {
  p: Plan;
  s: Schedule;
  view: string;
  commit: (p: Plan) => void;
  show: (x: string) => void;
  open: (x: string) => void;
  resources: () => void;
}) {
  const P = p.Projekt[0],
    { now, list, cal, base } = s,
    ordered = [...list].sort((a, b) => a.start.localeCompare(b.start)),
    ms = ordered.filter((a) => !a.Dagar),
    next = ms.find((a) => a.Procent < 100 && a.start >= now),
    current = s.phases.find((f) => f.days && f.start <= now && f.end >= now);
  const row = (a: Row) => (
    <button key={a.ID} className="reportrow" onClick={() => open(a.ID)}>
      <strong>
        {a.Dagar ? "" : "◆ "}
        {a.Aktivitet}
      </strong>
      <span>{a.Ansvarig}</span>
      <span>
        {a.start} → {a.end}
      </span>
      <span className={a.late ? "danger" : ""}>
        {a.late ? ui.försenad : term(status(a))} · {a.Procent}%
      </span>
      {!a.Dagar && (
        <span>
          {cal.diff(a.end, now)} {ui.dKvar}
        </span>
      )}
      {a.Blockeringsorsak && (
        <span>
          {ui.blockerad} {a.Blockeringsorsak}
        </span>
      )}
      {a.risk && (
        <span className="danger">
          {now > a.Deadline ? ui.deadlinePasserad : ui.riskMotDeadline}
        </span>
      )}
      {base.size > 0 && (
        <span>
          {base.has(a.ID) ? ui.basplansvärde + a.delta + ui.d : ui.tillagd}
        </span>
      )}
    </button>
  );
  if (view === "Resurser")
    return (
      <main>
        <button className="primary" onClick={resources}>
          {ui.hanteraResurser}
        </button>
        <p>{ui.planeradeTimmarDelasLikaMellanTilldeladeResurser}</p>
        {p.Resurser.map((r) => {
          const assigned = p.Resurstilldelning.filter(
              (x) => x.ResursID === r.ID,
            ).map((x) => s.get(x.AktivitetsID)),
            load = new Map<number, { hours: number; n: number }>(),
            cap = (r.Kapacitet * r.Tillgänglighet) / 100;
          for (const a of assigned) {
            const hours =
              a.Timmar /
              Math.max(1, a.Dagar) /
              p.Resurstilldelning.filter((x) => x.AktivitetsID === a.ID).length;
            for (let d = a.es; d <= a.es + a.span; d++) {
              const v = load.get(d) || { hours: 0, n: 0 };
              load.set(d, { hours: v.hours + hours, n: v.n + 1 });
            }
          }
          return (
            <fieldset key={r.ID}>
              <h2>
                {r.Namn} · {r.Roll} · {r.Avdelning}
              </h2>
              <p>
                {cap} {ui.hDag}{" "}
                {[...load.values()].reduce((n, l) => n + l.hours, 0).toFixed(1)}{" "}
                {ui.hPlanerat}
                {r.Timkostnad !== "" && (
                  <>
                    {" "}
                    · {r.Timkostnad.toLocaleString(locale)} {ui.prisEnhet}
                  </>
                )}
              </p>
              <div className="flex overflow-auto gap-2">
                {[...load]
                  .sort(([a], [b]) => a - b)
                  .map(([d, l]) => (
                    <div
                      key={d}
                      className={
                        "shrink-0 p-2 " + (l.hours > cap ? "danger" : "")
                      }
                    >
                      {cal.date(d)}
                      <br />
                      {l.hours.toFixed(1)} {ui.h} {l.n} {ui.st}
                    </div>
                  ))}
              </div>
              {assigned.map(row)}
            </fieldset>
          );
        })}
      </main>
    );
  return (
    <main>
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div>
          <h2>{P.Projektnamn}</h2>
          <p>
            {P.Projektledare} · {term(P.Projektstatus)} ·{" "}
            {current?.Fasnamn || ui.ingenAktivFas}
          </p>
        </div>
        <div>
          <label>
            {ui.uppföljningsdatum}
            <input
              type="date"
              value={now}
              onChange={(e) => {
                const d = structuredClone(p);
                d.Projekt[0].Statusdatum = e.target.value;
                commit(d);
              }}
            />
          </label>
          {P.Statusdatum && (
            <button
              onClick={() => {
                const d = structuredClone(p);
                d.Projekt[0].Statusdatum = "";
                commit(d);
              }}
            >
              {ui.följDagensDatum}
            </button>
          )}
        </div>
        <button
          onClick={() => {
            if (!base.size || confirm(ui.ersättaBasplanen))
              commit({ ...p, Basplan: snapshot(p, s) });
          }}
        >
          {base.size ? ui.ersätt : ui.skapa} {ui.basplanGemener}
        </button>
      </div>
      <p>{ui.statusdatumÄrDagenDuFöljerUppPlanen}</p>
      <fieldset>
        <strong>
          {P.Projektstart} → {s.end} · {cal.diff(s.end, now)}{" "}
          {ui.arbetsdagarKvar}
        </strong>
        <p className={s.delta > 0 ? "danger" : ""}>
          {ui.målRubrik} {P.Måldatum || ui.saknas}{" "}
          {P.Måldatum && " · " + s.delta + ui.dAvvikelse}
        </p>
        {base.size > 0 && (
          <p>
            {ui.basplan} {base.get(P.ID)?.Skapad} {ui.ursprungligtSlut}{" "}
            {base.get(P.ID)?.Slut} ·{" "}
            {cal.diff(s.end, base.get(P.ID)?.Slut || "")} {ui.basplansavvikelse}
          </p>
        )}
        {ui.nästaMilstolpe}{" "}
        {next ? next.Aktivitet + " " + next.end : ui.ingenPlanerad}
      </fieldset>
      {view === "Milstolpar" ? (
        ["Försenade", "Kommande", "Avklarade"].map((title, i) => (
          <fieldset key={title}>
            <h3>{term(title)}</h3>
            {ms
              .filter((a) =>
                i === 0
                  ? a.late
                  : i === 1
                    ? !a.late && a.Procent < 100
                    : a.Procent === 100,
              )
              .map(row)}
          </fieldset>
        ))
      ) : (
        <>
          <h3>{ui.aktiviteterEfterStatus}</h3>
          <div className="flex h-3 rounded overflow-hidden">
            {statuses.map((v, i) => {
              const count = list.filter((a) => status(a) === v).length;
              return (
                <button
                  key={v}
                  title={term(v) + " · " + count}
                  style={{
                    padding: 0,
                    border: 0,
                    borderRadius: 0,
                    width: (count * 100) / Math.max(1, list.length) + "%",
                    background: ["#a4b5cb", "#3478eb", "#16946e"][i],
                  }}
                  disabled={!count}
                  onClick={() => show(v)}
                />
              );
            })}
          </div>
          <h3>
            {ui.totaltFärdigt} {progress(list)}%
          </h3>
          <progress max="100" value={progress(list)} />
          <div className="metrics">
            {[
              "Alla",
              ...statuses,
              "Försenade",
              "Blockerade",
              "Kritiska",
              "Risk",
              "Milstolpar",
            ].map((v) => (
              <button key={v} onClick={() => show(v)}>
                {term(v)}
                <strong>{list.filter((a) => matches(a, v, now)).length}</strong>
              </button>
            ))}
          </div>
          {s.phases.map((f) => (
            <fieldset key={f.ID}>
              <h3>
                {f.Fasnamn} · {f.percent}%
              </h3>
              <p>
                {ui.tidigast} {f.earliest} · {f.start} – {f.end} · {f.days}{" "}
                {ui.fasDagar} {f.list.filter((a) => a.Procent === 100).length}/
                {f.list.length} {ui.klara} {f.list.filter((a) => a.late).length}{" "}
                {ui.försenadeMål}{" "}
                {f.Måldatum && f.end ? cal.diff(f.end, f.Måldatum) + ui.d : "–"}{" "}
                {ui.fasBasplan} {base.has(f.ID) ? f.delta + ui.d : "–"}
              </p>
              {f.days > 0 && (
                <progress
                  style={{
                    marginLeft:
                      (cal.index(f.start) * 100) / (cal.index(s.end) + 1) + "%",
                    width: (f.days * 100) / (cal.index(s.end) + 1) + "%",
                    accentColor: f.Färg,
                  }}
                  value={f.percent}
                  max="100"
                />
              )}
              {view === "Uppföljning" && f.list.map(row)}
            </fieldset>
          ))}
          {base.size > 0 &&
            p.Basplan.filter(
              (b) =>
                ["Milstolpe", "Aktivitet"].includes(b.Objekt) && !s.get(b.ID),
            ).map((b) => (
              <p key={b.ID}>
                {ui.borttagenAktivitet} {b.Namn}
              </p>
            ))}
          <h3>{ui.försenade}</h3>
          {ordered.filter((a) => a.late).map(row)}
          <h3>{ui.kommande14Dagar}</h3>
          {ordered
            .filter(
              (a) => a.Procent < 100 && matches(a, "Kommande 14 dagar", now),
            )
            .map(row)}
        </>
      )}
    </main>
  );
}
