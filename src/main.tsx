import { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Search,
  Moon,
  Sun,
  ChartGantt,
  House,
  Undo2,
  Redo2,
  Download,
  Menu,
  LayoutDashboard,
  ListChecks,
  Milestone,
  ChartNoAxesCombined,
  Users,
  Settings,
  FileSpreadsheet,
  CircleHelp,
  Maximize,
  Plus,
} from "lucide-react";
import { fresh, task, phase, today, clean, type Plan } from "./model";
import { schedule } from "./schedule";
import { Editor, Modal, type Edit } from "./editor";
import { Home } from "./home";
import { Gantt } from "./gantt";
import { Reports } from "./reports";
import "./styles.css";
import { loadWorkbook, exportWorkbook } from "./files";
const views = [
  "Start",
  "Översikt",
  "Gantt-schema",
  "Aktiviteter",
  "Milstolpar",
  "Uppföljning",
  "Resurser",
  "Inställningar",
  "Import och export",
  "Hjälp",
];
const icons = [
  House,
  LayoutDashboard,
  ChartGantt,
  ListChecks,
  Milestone,
  ChartNoAxesCombined,
  Users,
  Settings,
  FileSpreadsheet,
  CircleHelp,
];
const clone = structuredClone;
const picker = {
  types: [
    {
      description: "Excel",
      accept: {
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [
          ".xlsx",
        ],
      },
    },
  ],
};
function App() {
  const [search, find] = useState<string>();
  const [impact, review] = useState<{
    draft: Plan;
    summary: string[];
    details: string[];
  }>();
  const [p, set] = useState(fresh),
    [active, activate] = useState(false),
    [view, V] = useState(0),
    [dark, theme] = useState(false),
    [mini, M] = useState(innerWidth < 1150),
    [edit, E] = useState<Edit>(),
    [help, H] = useState(false),
    [incoming, I] = useState<Plan>(),
    [fileStatus, msg] = useState(""),
    [dirty, mark] = useState(false),
    [busy, wait] = useState(false),
    [remind, reminder] = useState(false),
    [filter, F] = useState("Alla"),
    [selected, select] = useState(""),
    [update, notify] = useState(false);
  const afterBlur = useRef(false);
  const undo = useRef<Plan[]>([]),
    redo = useRef<Plan[]>([]),
    handle = useRef<any>(null),
    pending = useRef<any>(null),
    input = useRef<HTMLInputElement>(null);
  const P = p.Projekt[0],
    s = useMemo(
      () =>
        schedule(active ? p : { ...p, Projekt: [{ ...P, Projektnamn: "–" }] }),
      [p, active],
    );
  useEffect(() => {
    if (import.meta.env.PROD && "serviceWorker" in navigator)
      navigator.serviceWorker
        .register("./sw.js")
        .then((r) => {
          if (r.waiting) notify(true);
          r.addEventListener("updatefound", () => {
            r.installing?.addEventListener("statechange", () => {
              if (r.waiting && navigator.serviceWorker.controller) notify(true);
            });
          });
        })
        .catch(() => msg("Offline saknas"));
  }, []);
  useEffect(() => {
    if (!dirty && !edit && !impact) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, edit, impact]);
  useEffect(() => {
    if (remind && dirty) {
      const n = setInterval(
        () => alert("Kom ihåg att exportera projektet till Excel."),
        900000,
      );
      return () => clearInterval(n);
    }
  }, [remind, dirty]);
  function replace(d: Plan, created: boolean) {
    if (
      active &&
      dirty &&
      !confirm("Ersätta projektet? Osparade ändringar går förlorade.")
    )
      return;
    undo.current = [];
    redo.current = [];
    handle.current = created ? null : pending.current;
    select("");
    set(d);
    activate(true);
    V(2);
    F("Alla");
    mark(created);
    msg(created ? "Nytt projekt · osparat" : "Excel-fil öppnad");
    I(undefined);
    E(undefined);
  }
  function commit(d: Plan, created = false, approved = false) {
    try {
      const next = schedule(d);
      if (created) return replace(d, true);
      const changed = next.list.filter((a) => {
        const b = s.get(a.ID);
        return !b || a.start !== b.start || a.end !== b.end;
      });
      const affected = next.phases.filter((f) => {
        const b = s.phases.find((x) => x.ID === f.ID);
        return b?.start !== f.start || b.end !== f.end;
      });
      if (
        !approved &&
        (changed.length > 1 ||
          (s.end !== next.end && s.list.length) ||
          p.Aktiviteter.length > d.Aktiviteter.length)
      ) {
        const removed = s.list.filter((a) => !next.get(a.ID));
        const summary = [
          s.end +
            " → " +
            next.end +
            " (" +
            next.cal.diff(next.end, s.end) +
            " arbetsdagar)",
          "Aktiviteter " +
            changed.length +
            " · Faser " +
            affected.length +
            " · Milstolpar " +
            changed.filter((a) => !a.Dagar).length,
          "Mot mål " +
            next.delta +
            " d · Ändrad kritikalitet " +
            next.list.filter((a) => !!a.float !== !!s.get(a.ID)?.float).length,
          "Nya målöverskridanden: " +
            [
              ...(next.delta > 0 && s.delta <= 0 ? ["Projekt"] : []),
              ...next.phases
                .filter(
                  (f) =>
                    f.Måldatum &&
                    f.end > f.Måldatum &&
                    !s.phases.some(
                      (old) =>
                        old.ID === f.ID &&
                        old.Måldatum &&
                        old.end > old.Måldatum,
                    ),
                )
                .map((f) => f.Fasnamn),
              ...next.list
                .filter((a) => a.risk && !s.get(a.ID)?.risk)
                .map((a) => a.Aktivitet),
            ].join(", "),
        ];
        review({
          draft: d,
          summary,
          details: [
            ...removed.map((a) => "Tar bort " + a.Aktivitet),
            ...changed.map((a) =>
              [
                a.Dagar ? "" : "◆",
                a.Aktivitet,
                s.get(a.ID)?.start || "Ny",
                "→",
                a.start,
                "–",
                a.end,
                a.float ? "" : "· Kritisk",
              ].join(" "),
            ),
          ],
        });
        return;
      }
      review(undefined);
      undo.current.push(p);
      if (undo.current.length > 80) undo.current.shift();
      redo.current = [];
      set(d);
      mark(true);
      msg("Osparade ändringar");
      E(undefined);
    } catch (e) {
      afterBlur.current = false;
      alert(String(e));
    }
  }
  function history(back: boolean) {
    const d = (back ? undo : redo).current.pop();
    if (d) {
      (back ? redo : undo).current.push(p);
      set(d);
      mark(true);
      msg("Osparade ändringar");
      select("");
    }
  }
  function open(key?: string, group?: string, date?: string) {
    const d = clone(p);
    if (!key) {
      if (!d.Faser.length) d.Faser.push({ ...phase(), Fasnamn: "Fas 1" });
      const a = {
        ...task(),
        Fas: group || s.get(selected)?.Fas || d.Faser[0].ID,
        Start: date || "",
      };
      key = a.ID;
      d.Aktiviteter.push(a);
    }
    select(key);
    E({ mode: "task", draft: d, id: key });
  }
  const create = () => {
    if (
      !dirty ||
      confirm(
        "Starta nytt projekt? Exportera först om du vill behålla det öppna projektet.",
      )
    )
      E({ mode: "new", draft: fresh() });
  };
  const settings = (step = 0) => E({ draft: clone(p), mode: "settings", step });
  async function load(file?: File, h?: any) {
    if (!file || busy || help || impact || search !== undefined) return;
    wait(true);
    try {
      if (!/\.xlsx$/i.test(file.name) || file.size > 8000000)
        throw Error("Välj en XLSX-fil upp till 8 MB");
      const d = await loadWorkbook(await file.arrayBuffer());
      pending.current = h;
      I(d);
    } catch (err) {
      alert("Import misslyckades. " + String(err));
    } finally {
      wait(false);
    }
  }
  async function pick() {
    if (!(window as any).showOpenFilePicker) return input.current?.click();
    try {
      const [h] = await (window as any).showOpenFilePicker(picker);
      await load(await h.getFile(), h);
    } catch (e: any) {
      if (e.name !== "AbortError") input.current?.click();
    }
  }
  async function save(mode = "download") {
    if (busy) return;
    const template = mode === "template",
      d = template ? fresh() : clone(p),
      pr = d.Projekt[0];
    if (template) pr.Projektnamn = "Projektmall";
    if (mode === "version") {
      const v = prompt("Ny versionsbeteckning", pr.Version);
      if (!v) return;
      pr.Version = v;
    }
    const name =
      "ProjectX_" +
      pr.Projektnamn.replace(/[^\p{L}\d_-]/gu, "_") +
      (mode === "version"
        ? "_" + pr.Version.replace(/[^a-zA-Z0-9_-]/g, "_")
        : "") +
      "_" +
      today() +
      "_" +
      new Date().toTimeString().slice(0, 5).replace(":", "") +
      ".xlsx";
    wait(true);
    try {
      let h = mode === "overwrite" ? handle.current : null;
      if (
        h &&
        !confirm("Skriva över " + h.name + "? Andra ändringar i filen ersätts.")
      )
        return;
      if (mode === "choose")
        h = await (window as any).showSaveFilePicker({
          ...picker,
          suggestedName: name,
        });
      const bytes = await exportWorkbook(d);
      if (h) {
        const stream = await h.createWritable();
        await stream.write(bytes);
        await stream.close();
        handle.current = h;
        mark(false);
        msg("Sparad i vald fil");
      } else {
        const a = document.createElement("a");
        a.download = name;
        a.href = URL.createObjectURL(
          new Blob([new Uint8Array(bytes)], {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          }),
        );
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 60000);
        if (mode === "version") {
          commit(d);
          handle.current = null;
        }
        if (!template)
          msg(
            "Nedladdning startad" +
              (dirty || mode === "version" ? " · kontrollera filen" : ""),
          );
      }
    } catch (e: any) {
      if (e.name !== "AbortError") {
        msg("Export misslyckades");
        alert(String(e));
      }
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (afterBlur.current) {
      afterBlur.current = false;
      if (!impact && !edit) save(handle.current ? "overwrite" : "download");
    }
    function keys(e: KeyboardEvent) {
      if (busy) return;
      if (impact) {
        if (e.key === "Escape") review(undefined);
        return;
      }
      if (e.key === "Escape") {
        find(undefined);
        H(false);
        I(undefined);
        E(undefined);
      }
      if (edit || help || incoming || !active || search !== undefined) {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s")
          e.preventDefault();
        return;
      }
      const key = e.key.toLowerCase(),
        mod = e.ctrlKey || e.metaKey;
      if (mod && key === "k") {
        e.preventDefault();
        find("");
        return;
      }
      if (mod && key === "s") {
        e.preventDefault();
        if (
          e.target instanceof HTMLInputElement &&
          e.target.defaultValue !== e.target.value &&
          e.target.closest(".cells")
        ) {
          afterBlur.current = true;
          e.target.blur();
          return;
        }
        save(handle.current ? "overwrite" : "download");
        return;
      }
      if (
        ["INPUT", "TEXTAREA", "SELECT"].includes(
          (e.target as HTMLElement).tagName,
        )
      )
        return;
      if (mod && ["z", "y"].includes(key)) {
        e.preventDefault();
        history(key === "z" && !e.shiftKey);
      }
      if (
        key === "delete" &&
        [2, 3].includes(view) &&
        s.get(selected) &&
        confirm("Radera " + s.get(selected).Aktivitet + "?")
      ) {
        const d = clone(p);
        clean(d, [selected]);
        commit(d);
        select("");
      }
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  });
  const go = (i: number) => {
    if (i === 9) H(true);
    else if (i === 7) settings();
    else {
      V(i);
      F("Alla");
    }
    if (innerWidth < 850) M(true);
  };
  return (
    <div
      className={"app " + (dark ? "dark" : "")}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        if (!edit && !incoming) load(e.dataTransfer.files[0]);
      }}
    >
      <input
        hidden
        ref={input}
        type="file"
        accept=".xlsx"
        onChange={(e) => {
          load(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <header className="top">
        {view !== 0 && (
          <button title="Meny" onClick={() => M(!mini)}>
            <Menu />
          </button>
        )}
        <button className="logo" onClick={() => go(0)}>
          <img src="./192.png" />
          Project X
        </button>
        {active && (
          <>
            <strong className="truncate">{P.Projektnamn}</strong>
            <small>{fileStatus}</small>
          </>
        )}
        <div className="grow" />
        {update && <small>Uppdatering väntar · stäng efter export</small>}
        {active &&
          (view === 0 ? (
            <button onClick={() => go(2)}>Till projektet</button>
          ) : (
            <>
              <button title="Sök i projektet (Ctrl K)" onClick={() => find("")}>
                <Search />
              </button>
              <button
                title="Ångra"
                disabled={!undo.current.length}
                onClick={() => history(true)}
              >
                <Undo2 />
              </button>
              <button
                title="Gör om"
                disabled={!redo.current.length}
                onClick={() => history(false)}
              >
                <Redo2 />
              </button>
              <button onClick={() => save()} title="Exportera Excel">
                <Download />
                <span>Exportera</span>
              </button>
              {document.fullscreenEnabled && (
                <button
                  title="Helskärm"
                  onClick={() =>
                    document.fullscreenElement
                      ? document.exitFullscreen()
                      : document.documentElement.requestFullscreen()
                  }
                >
                  <Maximize />
                </button>
              )}
            </>
          ))}
        <button title="Byt tema" onClick={() => theme(!dark)}>
          {dark ? <Sun /> : <Moon />}
        </button>
        <button title="Hjälp" onClick={() => H(true)}>
          <CircleHelp />
          <span>Hjälp</span>
        </button>
      </header>
      {!view ? (
        <Home
          create={create}
          load={pick}
          template={() => save("template")}
          help={() => H(true)}
        />
      ) : (
        <div className="workspace">
          <aside className={mini ? "mini" : ""}>
            {views.map((v, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={i}
                  title={v}
                  className={i === view ? "active" : ""}
                  onClick={() => go(i)}
                >
                  <Icon />
                  {!mini && v}
                </button>
              );
            })}
          </aside>
          <div className="content">
            <div className="title">
              <h2>{views[view]}</h2>
              <small>
                {p.Aktiviteter.length} aktiviteter · {s.end}
              </small>
              {s.delta > 0 && (
                <span className="danger">+{s.delta} d mot mål</span>
              )}
              {[2, 3].includes(view) && (
                <button onClick={() => V(view === 2 ? 3 : 2)}>
                  {view === 2 ? "Lista" : "Gantt"}
                </button>
              )}
            </div>
            {[2, 3].includes(view) ? (
              <Gantt
                key={view}
                p={p}
                s={s}
                commit={commit}
                open={open}
                settings={() => settings(2)}
                table={view === 3}
                filter={filter}
                setFilter={F}
                selected={selected}
                select={select}
              />
            ) : view === 8 ? (
              <main>
                <h2>{fileStatus}</h2>
                <p>
                  Projektet finns i arbetsminnet. Kontrollera att nedladdningen
                  är klar innan du lämnar sidan.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button onClick={pick}>Öppna Excel-fil</button>
                  <button onClick={() => input.current?.click()}>
                    Vanlig filväljare
                  </button>
                  <button className="primary" onClick={() => save()}>
                    Exportera Excel
                  </button>
                  <button onClick={() => save("version")}>
                    Spara ny version
                  </button>
                  {"showSaveFilePicker" in window && (
                    <button onClick={() => save("choose")}>Spara som…</button>
                  )}
                  {handle.current && (
                    <button onClick={() => save("overwrite")}>
                      Spara i befintlig fil
                    </button>
                  )}
                  <button onClick={() => save("template")}>
                    Ladda ner mall
                  </button>
                  <button onClick={create}>
                    <Plus /> Nytt projekt
                  </button>
                </div>
                <label className="inline">
                  <input
                    type="checkbox"
                    checked={remind}
                    onChange={() => reminder(!remind)}
                  />{" "}
                  Påminn var 15:e minut vid osparade ändringar
                </label>
              </main>
            ) : (
              <Reports
                view={views[view]}
                p={p}
                s={s}
                commit={commit}
                open={open}
                resources={() => E({ mode: "resources", draft: clone(p) })}
                show={(v) => {
                  F(v);
                  V(3);
                }}
              />
            )}
          </div>
        </div>
      )}
      {edit && !impact && (
        <Editor edit={edit} close={() => E(undefined)} commit={commit} s={s} />
      )}
      {help && (
        <Modal title="Hjälp och instruktioner" close={() => H(false)}>
          <article>
            <h3>1 · Skapa och planera</h3>
            <p>
              Ange namn, arbetsvecka och faser. Utan faser skapas Fas 1 vid
              första aktiviteten. Tomma faser tar ingen tid.
            </p>
            <h3>2 · Arbeta i Gantt</h3>
            <p>
              Dubbelklicka i tidslinjen för att skapa. Klicka på en stapel eller
              pilen vid namnet för detaljer. Dra mitten för att flytta, kanterna
              för datum, nedre punkten för procent och högra punkten för länkar.
              På mobil används formuläret. Ändra text direkt i tabellen med
              Enter. ↗ betyder dold koppling.
            </p>
            <p>
              FS startar efter slut, SS vid start, FF kopplar slut till slut och
              SF start till slut. Förskjutning anges i arbetsdagar. Noll dagar
              ger en milstolpe. Röd kritisk linje innebär noll totalt glapp.
            </p>
            <h3>3 · Följ upp</h3>
            <p>
              Spara basplan i Översikt. Ange statusdatum och jämför i
              Uppföljning. Skapa personer i Resurser och tilldela i
              aktivitetspanelen.
            </p>
            <h3>4 · Spara lokalt</h3>
            <p>
              Ctrl/⌘ S exporterar eller sparar. Ctrl/⌘ Z ångrar, Skift + Ctrl/⌘
              Z gör om. Projektet försvinner vid omladdning. Öppna din
              exporterade XLSX nästa gång. Installera via webbläsarens meny
              eller Dela → Lägg till på hemskärmen.
            </p>
          </article>
        </Modal>
      )}
      {incoming && (
        <Modal title="Förhandsgranska import" close={() => I(undefined)}>
          <article>
            <h2>{incoming.Projekt[0].Projektnamn}</h2>
            <p>
              {incoming.Faser.length} faser · {incoming.Aktiviteter.length}{" "}
              aktiviteter · {incoming.Beroenden.length} beroenden ·{" "}
              {incoming.Resurser.length} resurser ·{" "}
              {incoming.Aktiviteter.filter((a) => !a.Dagar).length} milstolpar
            </p>
            <p>
              Inga valideringsfel.{" "}
              {schedule(incoming).delta > 0
                ? "Varning: måldatum överskrids."
                : ""}
            </p>
          </article>
          <footer>
            <button onClick={() => I(undefined)}>Avbryt</button>
            <button
              className="primary"
              onClick={() => replace(incoming, false)}
            >
              Importera
            </button>
          </footer>
        </Modal>
      )}
      {search !== undefined && (
        <Modal title="Sök i projektet" close={() => find(undefined)}>
          <article>
            <input
              autoFocus
              className="w-full"
              placeholder="Aktivitet, ID, fas, ansvarig, resurs eller kommentar"
              value={search}
              onChange={(e) => find(e.target.value)}
            />
            {s.list
              .filter((a) =>
                [
                  a.ID,
                  a.Aktivitet,
                  a.Ansvarig,
                  a.Beskrivning,
                  a.Kommentar,
                  a.Blockeringsorsak,
                  s.phases.find((f) => f.ID === a.Fas)?.Fasnamn,
                  ...p.Resurstilldelning.filter(
                    (r) => r.AktivitetsID === a.ID,
                  ).map(
                    (r) => p.Resurser.find((x) => x.ID === r.ResursID)?.Namn,
                  ),
                ]
                  .join(" ")
                  .toLowerCase()
                  .includes(search.toLowerCase()),
              )
              .map((a) => (
                <button
                  key={a.ID}
                  className="reportrow"
                  onClick={() => {
                    find(undefined);
                    open(a.ID);
                  }}
                >
                  {a.Aktivitet}
                  <small>
                    {a.Ansvarig} · {a.start}
                  </small>
                </button>
              ))}
          </article>
        </Modal>
      )}
      {impact && (
        <Modal title="Konsekvensanalys" close={() => review(undefined)}>
          <article>
            {impact.summary.map((x) => (
              <p key={x}>{x}</p>
            ))}
            <details>
              <summary>Visa detaljer</summary>
              {impact.details.map((x, i) => (
                <div key={i}>{x}</div>
              ))}
            </details>
          </article>
          <footer>
            <button onClick={() => review(undefined)}>Avbryt</button>
            <button
              className="primary"
              onClick={() => commit(impact.draft, false, true)}
            >
              Bekräfta ändring
            </button>
          </footer>
        </Modal>
      )}
      {busy && (
        <div className="shade">
          <div className="notice">Kontrollerar Excel-fil…</div>
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
