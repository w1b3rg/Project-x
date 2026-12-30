import { version as appVersion } from "../package.json";
import { Costs } from "./Costs";
import { Guide } from "./Guide";
import { guide } from "./locales/guide.sv";
import { ui, term } from "./locales";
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
  Calculator,
  Settings,
  FileSpreadsheet,
  CircleHelp,
  Maximize,
  Plus,
} from "lucide-react";
import { fresh, task, phase, today, clean, type Plan } from "./model";
import { schedule } from "./schedule";
import { taskDates, within, dateHint } from "./dateLimits";
import { Editor, Modal, type Edit } from "./editor";
import { defaults } from "./bars";
import { Bulk, Compare, LabelEditor } from "./tools";
import { Home } from "./home";
import { Gantt } from "./gantt";
import { Reports } from "./reports";
import "./styles.css";
import { loadWorkbook, exportWorkbook } from "./files";
const versionLabel = ui.appversion + " " + appVersion;
const views = [
  "Start",
  "Översikt",
  "Gantt-schema",
  "Aktiviteter",
  "Milstolpar",
  "Uppföljning",
  "Resurser",
  "Tid och kostnad",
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
  Calculator,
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
  const [labels, setLabels] = useState(defaults);
  const [caption, setCaption] = useState("");
  const [tool, showTool] = useState<
    "compare" | "labels" | "bulk" | "pdf" | "pdfLabels" | "caption" | "time"
  >();
  const [bulkIDs, chooseIDs] = useState<string[]>([]);
  const [printing, printState] = useState(false);
  const closeTool = () => {
    setCaption("");
    showTool(tool === "pdfLabels" ? "pdf" : undefined);
  };
  async function pdf() {
    if (printing) return;
    printState(true);
    try {
      await (await import("./pdf")).downloadPdf(p, s, labels);
      closeTool();
    } catch (error) {
      alert(ui.pdfExportMisslyckades + String(error));
    } finally {
      printState(false);
    }
  }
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
        .catch(() => msg(ui.offlineSaknas));
  }, []);
  useEffect(() => {
    if (!dirty && !edit && !impact && tool !== "bulk" && tool !== "time")
      return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, edit, impact, tool]);
  useEffect(() => {
    if (remind && dirty) {
      const n = setInterval(
        () => alert(ui.komIhågAttExporteraProjektetTillExcel),
        900000,
      );
      return () => clearInterval(n);
    }
  }, [remind, dirty]);
  function replace(d: Plan, created: boolean) {
    if (
      active &&
      dirty &&
      !confirm(ui.ersättaProjektetOsparadeÄndringarGårFörlorade)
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
    msg(created ? ui.nyttProjektOsparat : ui.excelFilÖppnad);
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
            ui.ändringArbetsdagar,
          ui.aktiviteter +
            changed.length +
            ui.ändradeFaser +
            affected.length +
            ui.milstolpar +
            changed.filter((a) => !a.Dagar).length,
          ui.motMål +
            next.delta +
            ui.dÄndradKritikalitet +
            next.list.filter((a) => !!a.float !== !!s.get(a.ID)?.float).length,
          ui.nyaMålöverskridanden +
            ([
              ...(next.delta > 0 && s.delta <= 0 ? [ui.projekt] : []),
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
            ].join(", ") || "–"),
        ];
        review({
          draft: d,
          summary,
          details: [
            ...removed.map((a) => ui.tarBort + a.Aktivitet),
            ...changed.map((a) =>
              [
                a.Dagar ? "" : "◆",
                a.Aktivitet,
                s.get(a.ID)?.start || ui.ny,
                "→",
                a.start,
                "–",
                a.end,
                a.float ? "" : ui.kritisk,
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
      msg(ui.osparadeÄndringar);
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
      msg(ui.osparadeÄndringar);
      select("");
    }
  }
  function open(key?: string, group?: string, date?: string) {
    const d = clone(p);
    if (!key) {
      if (!d.Faser.length)
        d.Faser.push({ ...phase(), Fasnamn: ui.förstaFasnamn });
      const a = {
        ...task(),
        Fas: group || s.get(selected)?.Fas || d.Faser[0].ID,
        Start: date || "",
      };
      const range = taskDates(p, s, a.Fas);
      if (!within(range, a.Start)) {
        alert(dateHint(range));
        return;
      }
      key = a.ID;
      d.Aktiviteter.push(a);
    }
    select(key);
    E({ mode: "task", draft: d, id: key });
  }
  const create = () => {
    if (!dirty || confirm(ui.startaNyttProjektExporteraFörstOmDu))
      E({ mode: "new", draft: fresh() });
  };
  const settings = (step = 0) => E({ draft: clone(p), mode: "settings", step });
  async function load(file?: File, h?: any) {
    if (!file || busy || tool || help || impact || search !== undefined) return;
    wait(true);
    try {
      if (!/\.xlsx$/i.test(file.name) || file.size > 8000000)
        throw Error(ui.väljEnXLSXFilUppTill8);
      const d = await loadWorkbook(await file.arrayBuffer());
      pending.current = h;
      I(d);
    } catch (err) {
      alert(ui.importMisslyckades + String(err));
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
    if (template) pr.Projektnamn = ui.projektmall;
    if (mode === "version") {
      const v = prompt(ui.nyVersionsbeteckning, pr.Version);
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
        !confirm(ui.skrivaÖver + h.name + ui.andraÄndringarIFilenErsätts)
      )
        return;
      if (mode === "choose")
        h = await (window as any).showSaveFilePicker({
          ...picker,
          suggestedName: name,
        });
      if (h && (await h.requestPermission({ mode: "readwrite" })) !== "granted")
        throw Error(ui.skrivbehörighetSaknasVäljExporteraExcel);
      const bytes = await exportWorkbook(d);
      if (h) {
        const stream = await h.createWritable();
        try {
          await stream.write(bytes);
          await stream.close();
        } catch (err) {
          await stream.abort().catch(() => {});
          throw err;
        }
        const stored = new Uint8Array(await (await h.getFile()).arrayBuffer()),
          expected = new Uint8Array(bytes);
        if (
          stored.length !== expected.length ||
          !stored.every((v, i) => v === expected[i])
        )
          throw Error(ui.filenPåDiskenAvvikerFrånExportenLadda);
        handle.current = h;
        mark(false);
        msg(ui.sparadIValdFil);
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
            ui.nedladdningStartad +
              (dirty || mode === "version" ? ui.kontrolleraFilen : ""),
          );
      }
    } catch (e: any) {
      if (e.name !== "AbortError") {
        msg(ui.exportMisslyckades);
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
      if (busy || printing) return;
      if (tool) {
        if (e.key === "Escape") closeTool();
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s")
          e.preventDefault();
        return;
      }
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
        confirm(ui.radera + s.get(selected).Aktivitet + "?")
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
    if (views[i] === "Hjälp") H(true);
    else if (views[i] === "Inställningar") settings();
    else {
      V(i);
      F("Alla");
    }
    if (innerWidth < 850) M(true);
  };
  return (
    <div
      spellCheck={false}
      className={"app " + (dark ? "dark" : "")}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        if (!document.querySelector("[role=dialog]") && !busy)
          load(e.dataTransfer.files[0]);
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
      <header className={view ? "top editing" : "top"}>
        {view !== 0 && (
          <button title={ui.meny} onClick={() => M(!mini)}>
            <Menu />
          </button>
        )}
        <button className="logo" onClick={() => go(0)}>
          <img src="./192.png" />
          {ui.projectX}
        </button>
        <small className="appVersion" title={versionLabel}>
          v{appVersion}
        </small>
        {active && (
          <>
            <strong className="truncate">{P.Projektnamn}</strong>
            <small>{fileStatus}</small>
          </>
        )}
        <div className="grow" />
        {update && <small>{ui.uppdateringVäntarStängEfterExport}</small>}
        {active &&
          (view === 0 ? (
            <button onClick={() => go(2)}>{ui.tillProjektet}</button>
          ) : (
            <>
              <button title={ui.sökIProjektetCtrlK} onClick={() => find("")}>
                <Search />
              </button>
              <button
                title={ui.ångra}
                disabled={!undo.current.length}
                onClick={() => history(true)}
              >
                <Undo2 />
              </button>
              <button
                title={ui.görOm}
                disabled={!redo.current.length}
                onClick={() => history(false)}
              >
                <Redo2 />
              </button>
              <button onClick={() => save()} title={ui.exporteraExcel}>
                <Download />
                <span>{ui.exportera}</span>
              </button>
              {document.fullscreenEnabled && (
                <button
                  title={ui.helskärm}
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
        <button title={ui.bytTema} onClick={() => theme(!dark)}>
          {dark ? <Sun /> : <Moon />}
        </button>
        <button title={ui.hjälp} onClick={() => H(true)}>
          <CircleHelp />
          <span>{ui.hjälp}</span>
        </button>
      </header>
      {!view ? (
        <Home
          compare={() => showTool("compare")}
          create={create}
          load={pick}
          browse={() => input.current?.click()}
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
                  title={term(v)}
                  className={i === view ? "active" : ""}
                  onClick={() => go(i)}
                >
                  <Icon />
                  {!mini && term(v)}
                </button>
              );
            })}
          </aside>
          <div className="content">
            <div className="title">
              <h2>{term(views[view])}</h2>
              <small>
                {p.Aktiviteter.length}{" "}
                {p.Aktiviteter.length === 1
                  ? ui.enAktivitet
                  : ui.antalAktiviteter}{" "}
                {s.end}
              </small>
              {s.delta > 0 && (
                <span className="danger">
                  +{s.delta} {ui.dMotMål}
                </span>
              )}
              {[2, 3].includes(view) && (
                <button onClick={() => V(view === 2 ? 3 : 2)}>
                  {view === 2 ? ui.lista : ui.gantt}
                </button>
              )}
            </div>
            {[2, 3].includes(view) ? (
              <Gantt
                labels={labels}
                readCaption={(text) => {
                  setCaption(text);
                  showTool("caption");
                }}
                configure={() => showTool("labels")}
                bulk={(ids) => {
                  chooseIDs(ids);
                  showTool("bulk");
                }}
                pdf={() => showTool("pdf")}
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
            ) : views[view] === "Tid och kostnad" ? (
              <Costs
                p={p}
                commit={commit}
                resources={() => E({ mode: "resources", draft: clone(p) })}
                open={open}
                reportId={tool === "time" ? selected : undefined}
                report={(id) => {
                  select(id);
                  showTool("time");
                }}
                close={closeTool}
              />
            ) : views[view] === "Import och export" ? (
              <main>
                <h2>{fileStatus}</h2>
                <p>
                  {ui.projektetFinnsIArbetsminnetKontrolleraAttNedladdningen}
                </p>
                <div className="flex flex-wrap gap-3">
                  <button onClick={() => showTool("compare")}>
                    {ui.jämförProjektfiler}
                  </button>
                  <button onClick={() => showTool("pdf")}>
                    {ui.exporteraPDF}
                  </button>
                  <button onClick={pick}>{ui.öppnaExcelFil}</button>
                  <button onClick={() => input.current?.click()}>
                    {ui.vanligFilväljare}
                  </button>
                  <button className="primary" onClick={() => save()}>
                    {ui.exporteraExcel}
                  </button>
                  <button onClick={() => save("version")}>
                    {ui.sparaNyVersion}
                  </button>
                  {"showSaveFilePicker" in window && (
                    <button onClick={() => save("choose")}>
                      {ui.sparaSom}
                    </button>
                  )}
                  {handle.current && (
                    <button onClick={() => save("overwrite")}>
                      {ui.sparaIBefintligFil}
                    </button>
                  )}
                  <button onClick={() => save("template")}>
                    {ui.laddaNerMall}
                  </button>
                  <button onClick={create}>
                    <Plus /> {ui.nyttProjekt}
                  </button>
                </div>
                <label className="inline">
                  <input
                    type="checkbox"
                    checked={remind}
                    onChange={() => reminder(!remind)}
                  />{" "}
                  {ui.påminnVar15EMinutVidOsparade}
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
      {tool === "caption" && (
        <Modal title={ui.textVidStaplar} close={closeTool}>
          <article className="fullCaption">{caption}</article>
          <footer>
            <button
              onClick={() => {
                setCaption("");
                showTool("labels");
              }}
            >
              {ui.ändraFält}
            </button>
            <button className="primary" onClick={closeTool}>
              {ui.klar}
            </button>
          </footer>
        </Modal>
      )}
      {tool === "compare" && (
        <Compare active={active ? p : undefined} close={closeTool} />
      )}
      {tool === "bulk" && (
        <Bulk ids={bulkIDs} p={p} s={s} apply={commit} close={closeTool} />
      )}
      {(tool === "labels" || tool === "pdfLabels") && (
        <LabelEditor
          pdf={tool === "pdfLabels"}
          options={labels}
          apply={setLabels}
          close={closeTool}
        />
      )}
      {tool === "pdf" && (
        <Modal title={ui.exporteraPDF} close={closeTool}>
          <article>
            <h3>{P.Projektnamn}</h3>
            <p>{ui.helaProjektetExporterasILiggandeA4Även}</p>
            <div className="notice">
              {p.Faser.length} {ui.faser} {s.list.length} {ui.antalAktiviteter}{" "}
              {P.Projektstart} → {s.end}
            </div>
            <p>{ui.rapportenInnehållerNamnDatumFärdiggradOchFöljande}</p>
            {Object.entries(labels).map(([k, v]) => (
              <p key={k}>
                {term(k)} · {v.map(term).join(", ") || ui.ingaExtraFält}
              </p>
            ))}
            <p>{ui.sparaDessutomEnExcelFilFörAtt}</p>
          </article>
          <footer>
            <button disabled={printing} onClick={closeTool}>
              {ui.avbryt}
            </button>
            <button disabled={printing} onClick={() => showTool("pdfLabels")}>
              {ui.ändraFält}
            </button>
            <button className="primary" disabled={printing} onClick={pdf}>
              {printing ? ui.skaparPDF : ui.laddaNerPDF}
            </button>
          </footer>
        </Modal>
      )}
      {edit && !impact && (
        <Editor edit={edit} close={() => E(undefined)} commit={commit} s={s} />
      )}
      {help && (
        <Modal
          title={ui.hjälpOchInstruktioner}
          subtitle={versionLabel}
          close={() => H(false)}
        >
          <article className="guideBody">
            <Guide />
            <details className="quickHelp">
              <summary>{guide.quick}</summary>
              <h3>{ui.text1SkapaOchPlanera}</h3>
              <p>{ui.angeNamnArbetsveckaOchFaserUtanEgna}</p>
              <h3>{ui.text2ArbetaIGantt}</h3>
              <p>{ui.dubbelklickaITidslinjenFörAttSkapaKlicka}</p>
              <p>{ui.hjälpBeroenden}</p>
              <h3>{ui.text3FöljUpp}</h3>
              <p>{ui.sparaBasplanIÖversiktAngeStatusdatumOch}</p>
              <p>
                <b>{ui.tidKostnad}</b> · {ui.timrapportTips}
              </p>
              <h3>{ui.text4SparaLokalt}</h3>
              <p>{ui.jämförProjektfilerIImportOchExportPDF}</p>
            </details>
          </article>
        </Modal>
      )}
      {incoming && (
        <Modal title={ui.förhandsgranskaImport} close={() => I(undefined)}>
          <article>
            <h2>{incoming.Projekt[0].Projektnamn}</h2>
            <p>
              {incoming.Faser.length} {ui.faser} {incoming.Aktiviteter.length}{" "}
              {ui.antalAktiviteter} {incoming.Beroenden.length} {ui.beroenden}{" "}
              {incoming.Resurser.length} {ui.antalResurser}{" "}
              {incoming.Aktiviteter.filter((a) => !a.Dagar).length}{" "}
              {ui.antalMilstolpar}
            </p>
            <p>
              {ui.startFörNästaFas} · {term(incoming.Inställningar[0].Fasbyte)}
              <br />
              {ui.ingaValideringsfel}{" "}
              {schedule(incoming).delta > 0 ? ui.varningMåldatumÖverskrids : ""}
            </p>
          </article>
          <footer>
            <button onClick={() => I(undefined)}>{ui.avbryt}</button>
            <button
              className="primary"
              onClick={() => replace(incoming, false)}
            >
              {ui.importera}
            </button>
          </footer>
        </Modal>
      )}
      {search !== undefined && (
        <Modal title={ui.sökIProjektet} close={() => find(undefined)}>
          <article>
            <input
              autoFocus
              className="w-full"
              placeholder={ui.aktivitetIDFasAnsvarigResursEllerKommentar}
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
        <Modal title={ui.konsekvensanalys} close={() => review(undefined)}>
          <article>
            {impact.summary.map((x) => (
              <p key={x}>{x}</p>
            ))}
            <details>
              <summary>{ui.visaDetaljer}</summary>
              {impact.details.map((x, i) => (
                <div key={i}>{x}</div>
              ))}
            </details>
          </article>
          <footer>
            <button onClick={() => review(undefined)}>{ui.avbryt}</button>
            <button
              className="primary"
              onClick={() => commit(impact.draft, false, true)}
            >
              {ui.bekräftaÄndring}
            </button>
          </footer>
        </Modal>
      )}
      {busy && (
        <div className="shade">
          <div className="notice">{ui.kontrollerarExcelFil}</div>
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
