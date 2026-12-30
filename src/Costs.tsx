import { useMemo, useState } from "react";
import { Calculator, Clock3, Plus, Search, Users, Timer } from "lucide-react";
import { ui, term, locale } from "./locales";
import { Modal } from "./editor";
import type { Plan } from "./model";
import {
  costs,
  activityCost,
  parseHours,
  reportedHours,
  type Amount,
} from "./costModel";
import "./costs.css";

const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
const signed = new Intl.NumberFormat(locale, {
  maximumFractionDigits: 2,
  signDisplay: "exceptZero",
});
const hours = (n: number) => number.format(n) + " h";
const price = (n: number) => number.format(n) + " " + ui.prisEnhet;
const money = (a: Amount) =>
  a.priced
    ? number.format(a.ore / 100) + " " + ui.kronor + (a.unpriced ? "*" : "")
    : "–";
type Totals = ReturnType<typeof activityCost>;
type Row = ReturnType<typeof costs>["rows"][number];

function resourceText(people: Row["people"]) {
  return (
    people
      .map(
        (r) =>
          r.Namn +
          " · " +
          (r.Timkostnad === "" ? ui.prisSaknas : price(r.Timkostnad)),
      )
      .join(" / ") || ui.resursSaknas
  );
}

function Summary({ data, time }: { data: Totals; time?: boolean }) {
  const { estimate, actual } = data;
  const delta = time
    ? actual.hours - estimate.hours
    : (actual.ore - estimate.ore) / 100;
  const complete =
    time ||
    (estimate.priced &&
      actual.priced &&
      !estimate.unpriced &&
      !actual.unpriced);
  return (
    <section className="costSummary">
      <h3>
        {time ? <Clock3 /> : <Calculator />}
        {time ? ui.arbetstid : ui.arbetskostnad}
      </h3>
      <dl>
        <div>
          <dt>{ui.uppskattat}</dt>
          <dd>{time ? hours(estimate.hours) : money(estimate)}</dd>
        </div>
        <div>
          <dt>{ui.utfall}</dt>
          <dd>{time ? hours(actual.hours) : money(actual)}</dd>
        </div>
        <div>
          <dt>{ui.skillnad}</dt>
          <dd className={complete && delta > 0.000001 ? "danger" : ""}>
            {complete
              ? signed.format(delta) + (time ? " h" : " " + ui.kronor)
              : "–"}
          </dd>
        </div>
      </dl>
    </section>
  );
}

function TimeReport({
  row,
  dayHours,
  apply,
  close,
}: {
  row: Row;
  dayHours: number;
  apply: (estimate: number, total: number) => void;
  close: () => void;
}) {
  const { task, people } = row;
  const input = (n: number) => String(n).replace(".", ",");
  const [estimate, setEstimate] = useState(input(task.Timmar));
  const [entry, setEntry] = useState("");
  const [add, setAdd] = useState(true);
  const estimated = estimate.trim() ? parseHours(estimate) : 0;
  const actual =
    add && !entry.trim()
      ? task.Faktisktimmar
      : reportedHours(task.Faktisktimmar, entry, add);
  const valid = [estimated, actual].every(
    (n) => Number.isFinite(n) && n >= 0 && n <= 100000,
  );
  const changed = estimated !== task.Timmar || actual !== task.Faktisktimmar;
  const preview = valid
    ? activityCost({ Timmar: estimated, Faktisktimmar: actual }, people)
    : null;
  const suggestion = Number((task.Dagar * dayHours).toFixed(10));
  return (
    <Modal title={ui.rapporteraTid} close={close}>
      <article className="timeReport">
        <h3>{task.Aktivitet}</h3>
        <p>{resourceText(people)}</p>
        <label>
          {ui.uppskattadeTimmar}
          <input
            inputMode="decimal"
            value={estimate}
            onChange={(e) => setEstimate(e.target.value)}
          />
        </label>
        {suggestion > 0 && suggestion <= 100000 && (
          <button
            className="estimateDays"
            onClick={() => setEstimate(input(suggestion))}
          >
            {ui.användDagar} · {task.Dagar} × {hours(dayHours)}
          </button>
        )}
        <h3>
          {ui.redanRapporterat} · {hours(task.Faktisktimmar)}
        </h3>
        <div className="timeModes">
          {[true, false].map((flag) => (
            <button
              key={String(flag)}
              aria-pressed={flag === add}
              className={flag === add ? "active" : ""}
              onClick={() => {
                if (flag !== add) {
                  setAdd(flag);
                  setEntry(flag ? "" : input(task.Faktisktimmar));
                }
              }}
            >
              {flag ? ui.läggTillTid : ui.angeTotalt}
            </button>
          ))}
        </div>
        <label>
          {add ? ui.tillkommandeTimmar : ui.timmarTotalt}
          <input
            inputMode="decimal"
            placeholder="0"
            value={entry}
            onChange={(e) => setEntry(e.target.value)}
          />
        </label>
        {preview ? (
          <div className="notice" aria-live="polite">
            {ui.uppskattat} · {hours(estimated)} · {money(preview.estimate)}
            <br />
            <strong>
              {ui.nyttUtfall} · {hours(actual)} · {money(preview.actual)}
            </strong>
            {!!(preview.estimate.unpriced || preview.actual.unpriced) && (
              <div>
                {ui.kostnadFörklaring} {ui.delbelopp}
              </div>
            )}
          </div>
        ) : (
          <div role="alert" className="validation">
            {ui.timmarFel}
          </div>
        )}
        <small>{ui.beräkningTips}</small>
      </article>
      <footer>
        <button onClick={close}>{ui.avbryt}</button>
        <button
          className="primary"
          disabled={!valid || !changed}
          onClick={() => apply(estimated, actual)}
        >
          {ui.sparaRapport}
        </button>
      </footer>
    </Modal>
  );
}

function Amounts({ data }: { data: Totals }) {
  const { estimate, actual } = data;
  return (
    <>
      <td data-label={ui.uppskattat + " (h)"}>{hours(estimate.hours)}</td>
      <td
        data-label={ui.utfall + " (h)"}
        className={actual.hours > estimate.hours ? "danger" : ""}
      >
        {hours(actual.hours)}
      </td>
      <td data-label={ui.uppskattat + " (" + ui.kronor + ")"}>
        {money(estimate)}
      </td>
      <td
        data-label={ui.utfall + " (" + ui.kronor + ")"}
        className={
          actual.ore > estimate.ore && !actual.unpriced && !estimate.unpriced
            ? "danger"
            : ""
        }
      >
        {money(actual)}
      </td>
    </>
  );
}

export function Costs({
  p,
  commit,
  resources,
  open,
  reportId,
  report,
  close,
}: {
  p: Plan;
  commit: (p: Plan) => void;
  resources: () => void;
  open: (id?: string) => void;
  reportId?: string;
  report: (id: string) => void;
  close: () => void;
}) {
  const data = useMemo(() => costs(p), [p]);
  const current = reportId
    ? data.rows.find((r) => r.task.ID === reportId)
    : undefined;
  const [query, search] = useState("");
  const filter = query.trim().toLocaleLowerCase(locale);
  const incomplete = data.estimate.unpriced > 0 || data.actual.unpriced > 0;
  const matches = (row: Row) =>
    !filter ||
    [
      row.task.Aktivitet,
      row.task.Ansvarig,
      ...row.people.map((r) => r.Namn),
    ].some((v) => v.toLocaleLowerCase(locale).includes(filter));
  const groups = data.phases
    .map((group) => ({ ...group, visible: group.items.filter(matches) }))
    .filter((group) => group.visible.length);
  return (
    <>
      <main className="costPage">
        <div className="costToolbar">
          <h3>{p.Projekt[0].Projektnamn}</h3>
          <button onClick={resources}>
            <Users />
            {ui.hanteraResurser}
          </button>
          <button className="primary" onClick={() => open()}>
            <Plus />
            {ui.nyAktivitet}
          </button>
        </div>
        <div className="costOverview">
          <Summary data={data} time />
          <Summary data={data} />
        </div>
        {incomplete && (
          <div className="costWarning">
            <strong>{ui.utanTimpris}</strong> · {ui.uppskattat}{" "}
            {hours(data.estimate.unpriced)} · {ui.utfall}{" "}
            {hours(data.actual.unpriced)}. {ui.delbelopp}
          </div>
        )}
        <details className="costHelp">
          <summary>{ui.omKalkyl}</summary>
          <p>
            {ui.kostnadTips} {ui.beräkningTips}
          </p>
        </details>
        {data.rows.length === 0 ? (
          <div className="costEmpty">
            <h3>{ui.ingaAktiviteterKostnad}</h3>
            <p>{ui.kostnadTips}</p>
          </div>
        ) : (
          <>
            <div className="costToolbar">
              <h3>{ui.kostnadPerAktivitet}</h3>
              <label className="costSearch">
                <Search />
                <input
                  type="search"
                  aria-label={ui.sökKostnad}
                  placeholder={ui.sökKostnad}
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
            </div>
            {!groups.length ? (
              <p>{ui.ingaTräffar}</p>
            ) : (
              <table className="costTable">
                <thead>
                  <tr>
                    <th rowSpan={2}>
                      {term("Aktivitet")} / {ui.resurser}
                    </th>
                    <th colSpan={2}>{ui.arbetstid}</th>
                    <th colSpan={2}>{ui.arbetskostnad}</th>
                    <th rowSpan={2}>{ui.rapporteraTid}</th>
                  </tr>
                  <tr>
                    <th>{ui.uppskattat}</th>
                    <th>{ui.utfall}</th>
                    <th>{ui.uppskattat}</th>
                    <th>{ui.utfall}</th>
                  </tr>
                </thead>
                {groups.map((group) => (
                  <tbody key={group.phase.ID}>
                    <tr className="costPhase">
                      <th
                        scope="row"
                        style={{ borderLeftColor: group.phase.Färg }}
                      >
                        {group.phase.Fasnamn}
                      </th>
                      {!filter ? (
                        <>
                          <Amounts data={group} />
                          <td />
                        </>
                      ) : (
                        <td colSpan={5} />
                      )}
                    </tr>
                    {group.visible.map((row) => (
                      <tr key={row.task.ID} className="costTask">
                        <th scope="row">
                          <button onClick={() => open(row.task.ID)}>
                            {row.task.Aktivitet}
                          </button>
                          <small>{resourceText(row.people)}</small>
                        </th>
                        <Amounts data={row} />
                        <td>
                          <button
                            title={
                              ui.rapporteraTid + " · " + row.task.Aktivitet
                            }
                            onClick={() => report(row.task.ID)}
                          >
                            <Timer />
                            {ui.rapporteraTid}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                ))}
              </table>
            )}
          </>
        )}
      </main>
      {current && (
        <TimeReport
          row={current}
          dayHours={p.Inställningar[0].Arbetstimmar}
          close={close}
          apply={(estimate, total) => {
            const draft = structuredClone(p);
            const task = draft.Aktiviteter.find(
              (a) => a.ID === current.task.ID,
            )!;
            task.Timmar = estimate;
            task.Faktisktimmar = total;
            commit(draft);
            close();
          }}
        />
      )}
    </>
  );
}
