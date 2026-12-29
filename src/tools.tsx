import { ui, term } from "./locales";
import { useState, useMemo, type ReactNode } from "react";
import { Modal } from "./editor";
import { type Plan, choices, dates } from "./model";
import { type Schedule } from "./schedule";
import {
  projectDates,
  taskDates,
  intersect,
  dateHint,
  within,
} from "./dateLimits";
import { batch, compare, type Patch } from "./changes";
import { defaults, labelFields, type LabelOptions } from "./bars";
import { loadWorkbook } from "./files";
type Close = { close: () => void };
export function LabelEditor({
  options,
  apply,
  close,
  pdf,
}: Close & {
  pdf: boolean;
  options: LabelOptions;
  apply: (v: LabelOptions) => void;
}) {
  const [settings, set] = useState(options);
  return (
    <Modal title={ui.textVidStaplar} close={close}>
      <article>
        <p>{ui.väljVadSomSkaVisasFörVarje}</p>
        {(["Projekt", "Faser", "Aktiviteter"] as const).map((group) => (
          <fieldset key={group}>
            <h3>{term(group)}</h3>
            <div className="checkGrid">
              {labelFields
                .filter((f) => group !== "Projekt" || f !== "Kommentar")
                .map((field) => (
                  <label key={field} className="inline">
                    <input
                      type="checkbox"
                      aria-label={term(group) + " " + term(field)}
                      checked={settings[group].includes(field)}
                      onChange={(e) =>
                        set({
                          ...settings,
                          [group]: e.target.checked
                            ? [...settings[group], field]
                            : settings[group].filter((k) => k !== field),
                        })
                      }
                    />
                    {term(field)}
                  </label>
                ))}
            </div>
          </fieldset>
        ))}
      </article>
      <footer>
        <button onClick={() => set(defaults)}>{ui.standard}</button>
        <button onClick={close}>{ui.avbryt}</button>
        <button
          className="primary"
          onClick={() => {
            apply(settings);
            close();
          }}
        >
          {pdf ? ui.tillbakaTillPDF : ui.visaIGantt}
        </button>
      </footer>
    </Modal>
  );
}
export function Bulk({
  p,
  s,
  ids,
  close,
  apply,
}: Close & { p: Plan; s: Schedule; ids: string[]; apply: (p: Plan) => void }) {
  const [chosen, set] = useState(new Set<string>()),
    [patch, edit] = useState<Patch>({}),
    [resource, assign] = useState<string>(),
    [error, warn] = useState(""),
    [query, search] = useState("");
  const [review, check] = useState<ReturnType<typeof batch>>();
  const rows = ids
    .map(s.get)
    .filter((a) => a.Aktivitet.toLowerCase().includes(query.toLowerCase()));
  const selection = (id: string) => {
    const next = new Set(chosen);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    set(next);
  };
  const range = useMemo(() => {
    const groups = patch.Fas
      ? new Set([patch.Fas])
      : new Set([...chosen].map((id) => s.get(id).Fas));
    let common = projectDates(p);
    for (const id of groups) common = intersect(common, taskDates(p, s, id));
    return common;
  }, [p, s, chosen, patch.Fas]);
  const initial = {
    Ansvarig: "",
    Prioritet: "Normal",
    Procent: 100,
    Fas: p.Faser[0]?.ID,
    Start: "",
    Dagar: 1,
    Deadline: "",
    Färg: "#3478eb",
    Blockeringsorsak: "",
  };
  const controls: ReactNode[] = [];
  for (const k of Object.keys(initial) as (keyof Patch)[]) {
    const title =
      (
        { Start: ui.önskadStart, Dagar: ui.dagar0Milstolpe } as Record<
          string,
          string
        >
      )[k] || term(k);
    const value = patch[k],
      active = value !== undefined;
    const options =
      k === "Fas"
        ? p.Faser.map((f) => [f.ID, f.Fasnamn])
        : choices[k]?.map((v) => [v, term(v)]);
    controls.push(
      <div key={k} className="batchField">
        <label className="inline">
          <input
            type="checkbox"
            checked={active}
            onChange={() => {
              const next = { ...patch };
              if (active) delete next[k];
              else Object.assign(next, { [k]: initial[k] });
              edit(next);
            }}
          />
          {title}
        </label>
        {active &&
          (options ? (
            <select
              aria-label={ui.nyttVärde + title.toLowerCase()}
              value={value}
              onChange={(e) => edit({ ...patch, [k]: e.target.value })}
            >
              {options.map(([id, text]) => (
                <option key={id} value={id}>
                  {text}
                </option>
              ))}
            </select>
          ) : (
            <input
              aria-label={ui.nyttVärde + title.toLowerCase()}
              type={
                dates.includes(k)
                  ? "date"
                  : k === "Färg"
                    ? "color"
                    : typeof initial[k] === "number"
                      ? "number"
                      : "text"
              }
              required={typeof initial[k] === "number"}
              min={dates.includes(k) ? range.min : "0"}
              max={
                dates.includes(k)
                  ? range.max
                  : k === "Procent"
                    ? 100
                    : undefined
              }
              value={value}
              onChange={(e) => {
                if (dates.includes(k) && !within(range, e.target.value)) {
                  warn(dateHint(range));
                  return;
                }
                warn("");
                edit({
                  ...patch,
                  [k]:
                    typeof initial[k] === "number" && e.target.value !== ""
                      ? Number(e.target.value)
                      : e.target.value,
                });
              }}
            />
          ))}
      </div>,
    );
  }
  return (
    <Modal title={ui.massredigera} close={close}>
      <article>
        {review ? (
          <>
            <h3>{ui.kontrolleraÄndringarna}</h3>
            <p>
              {chosen.size} {ui.valdaProjektslut} {s.end} → {review.result.end}
            </p>
            {Object.entries(patch).map(([k, v]) => (
              <p key={k}>
                {term(k)} →{" "}
                {k === "Fas"
                  ? p.Faser.find((f) => f.ID === v)?.Fasnamn
                  : v === ""
                    ? ui.rensa
                    : v}
              </p>
            ))}
            {resource !== undefined && (
              <p>
                {ui.nyaResurser}{" "}
                {p.Resurser.find((r) => r.ID === resource)?.Namn ||
                  ui.rensaAlla}
              </p>
            )}
            {review.result.list
              .filter((t) => chosen.has(t.ID) || s.get(t.ID).start !== t.start)
              .map((t) => (
                <div key={t.ID} className="summaryItem">
                  <strong>{t.Aktivitet}</strong> {t.start} – {t.end} ·{" "}
                  {t.Procent} %
                </div>
              ))}
          </>
        ) : (
          <>
            <p>{ui.markeraAktiviteterIDenFiltreradeVynEndast}</p>
            <div className="batchTop">
              <input
                placeholder={ui.sökBlandAktiviteter}
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              <button
                onClick={() =>
                  set(new Set([...chosen, ...rows.map((a) => a.ID)]))
                }
              >
                {ui.markeraAlla}
                {rows.length})
              </button>
              <button onClick={() => set(new Set())}>{ui.avmarkera}</button>
            </div>
            <div className="batchList">
              {rows.map((t) => (
                <label key={t.ID} className="inline">
                  <input
                    type="checkbox"
                    checked={chosen.has(t.ID)}
                    onChange={() => selection(t.ID)}
                  />
                  {t.Aktivitet}
                  <small>
                    {p.Faser.find((f) => f.ID === t.Fas)?.Fasnamn} · {t.start}
                  </small>
                </label>
              ))}
            </div>
            <h3>
              {ui.ändraFör} {chosen.size} {ui.valdaAktiviteter}
            </h3>
            {(patch.Start !== undefined || patch.Deadline !== undefined) && (
              <p className="dateHint">{dateHint(range)}</p>
            )}
            <div className="checkGrid">
              {controls}
              <div className="batchField">
                <label className="inline">
                  <input
                    type="checkbox"
                    checked={resource !== undefined}
                    onChange={(e) => assign(e.target.checked ? "" : undefined)}
                  />
                  {ui.ersättAllaResurser}
                </label>
                {resource !== undefined && (
                  <select
                    value={resource}
                    aria-label={ui.nyTilldelning}
                    onChange={(e) => assign(e.target.value)}
                  >
                    <option value="">{ui.rensaAlla}</option>
                    {p.Resurser.map((r) => (
                      <option key={r.ID} value={r.ID}>
                        {r.Namn}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          </>
        )}
      </article>
      {error && (
        <div role="alert" className="validation">
          {error}
        </div>
      )}
      <footer>
        <button onClick={close}>{ui.avbryt}</button>
        {review ? (
          <>
            <button onClick={() => check(undefined)}>{ui.tillbaka}</button>
            <button
              className="primary"
              onClick={() => {
                apply(review.next);
                close();
              }}
            >
              {ui.tillämpaPå} {chosen.size}
            </button>
          </>
        ) : (
          <button
            className="primary"
            onClick={() => {
              try {
                if (
                  (patch.Start && !within(range, patch.Start)) ||
                  (patch.Deadline && !within(range, patch.Deadline))
                )
                  throw Error(dateHint(range));
                check(batch(p, chosen, patch, resource));
                warn("");
              } catch (e) {
                warn((e as Error).message);
              }
            }}
          >
            {ui.granskaÄndringar}
          </button>
        )}
      </footer>
    </Modal>
  );
}
export function Compare({ active, close }: Close & { active?: Plan }) {
  const [files, choose] = useState<(Plan | undefined)[]>([active, undefined]),
    [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [filter, set] = useState(""),
    [limit, more] = useState(60);
  const diff = useMemo(
    () => (files[0] && files[1] ? compare(files[0], files[1]) : undefined),
    [files],
  );
  const changes =
    diff?.changes.filter((c) => !filter || c.sheet === filter) || [];
  async function pick(file: File, i: number) {
    wait(true);
    warn("");
    set("");
    more(60);
    const next = [...files];
    next[i] = undefined;
    try {
      if (!/\.xlsx$/i.test(file.name) || file.size > 8000000)
        throw Error(ui.väljEnXLSXFilUppTill8);
      next[i] = await loadWorkbook(await file.arrayBuffer());
    } catch (e) {
      warn(String(e));
    } finally {
      choose(next);
      wait(false);
    }
  }
  return (
    <Modal title={ui.jämförProjektfiler} close={close}>
      <article>
        <p>{ui.väljTvåExcelFilerEllerAnvändDet}</p>
        <div className="fields">
          {[0, 1].map((i) => (
            <fieldset key={i}>
              <label>
                {i ? ui.efter : ui.före}
                <input
                  type="file"
                  accept=".xlsx"
                  disabled={busy}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) pick(f, i);
                    e.target.value = "";
                  }}
                />
              </label>
              <strong>
                {files[i]?.Projekt[0].Projektnamn}{" "}
                {files[i]?.Projekt[0].Version}
              </strong>
              {files[i] && files[i] === active && (
                <small> {ui.öppetProjekt}</small>
              )}
            </fieldset>
          ))}
        </div>
        {busy && <p>{ui.kontrollerarFilen}</p>}
        {error && <p className="danger">{error}</p>}
        {diff && (
          <>
            {!diff.same && (
              <div className="validation">
                {ui.olikaProjektIDEndastObjektMedSamma}
              </div>
            )}
            <div className="notice">
              {ui.projektstart} {diff.start.join(" → ")}
              <br />
              {ui.projektslut} {diff.end.join(" → ")}
            </div>
            <h3>
              {diff.changes.length} {ui.skillnader}
            </h3>
            <div className="batchTop">
              <select
                aria-label={ui.filtreraSkillnader}
                value={filter}
                onChange={(e) => set(e.target.value)}
              >
                <option value="">{ui.allaBlad}</option>
                {[...new Set(diff.changes.map((c) => c.sheet))].map((k) => (
                  <option key={k} value={k}>
                    {term(k)}
                  </option>
                ))}
              </select>
              <button
                disabled={busy}
                onClick={() => choose([...files].reverse())}
              >
                {ui.bytPlats}
              </button>
            </div>
            {changes.slice(0, limit).map((c, i) => (
              <details className="difference" key={i}>
                <summary>
                  {c.type} · {term(c.sheet)} · {c.name}
                </summary>
                {c.fields.map((f) => (
                  <div key={term(f.key)}>
                    <b>{term(f.key)}</b>
                    <span>{f.before || "–"}</span>
                    <span>→ {f.after || "–"}</span>
                  </div>
                ))}
              </details>
            ))}
            {changes.length > limit && (
              <button onClick={() => more(limit + 60)}>{ui.visaFler}</button>
            )}
          </>
        )}
      </article>
      <footer>
        <button className="primary" onClick={close}>
          {ui.klar}
        </button>
      </footer>
    </Modal>
  );
}
