import { ui } from "./locales";
import {
  GitCompare,
  Plus,
  FolderOpen,
  Download,
  ArrowRight,
  ShieldCheck,
  FileSpreadsheet,
  BookOpen,
} from "lucide-react";
export function Home({
  compare,
  create,
  load,
  browse,
  template,
  help,
}: {
  compare: () => void;
  create: () => void;
  load: () => void;
  browse: () => void;
  template: () => void;
  help: () => void;
}) {
  return (
    <div className="welcome">
      <div className="landing">
        <section className="hero">
          <div className="art" aria-hidden="true">
            <svg viewBox="0 0 480 300" fill="none">
              <defs>
                <pattern
                  id="grid"
                  width="48"
                  height="44"
                  patternUnits="userSpaceOnUse"
                >
                  <path d="M48 0H0V44" stroke="#93baff" strokeOpacity=".27" />
                </pattern>
                <linearGradient id="blue">
                  <stop stopColor="#2565df" />
                  <stop offset="1" stopColor="#61a6ff" />
                </linearGradient>
              </defs>
              <rect width="480" height="300" fill="url(#grid)" />
              <path d="M192 0V300" stroke="#6bdeff" strokeDasharray="5 5" />
              <circle cx="192" cy="28" r="5" fill="#80eaff" />
              <path d="M57 56H400V72L390 63H67L57 72Z" fill="#d2e6ff" />
              <path
                d="M172 110H183V154H204M254 111H275V198H295M348 198H368V242H389"
                stroke="#90b6ee"
                strokeWidth="2"
              />
              <path
                d="M198 149L205 154L198 159M289 193L296 198L289 203M383 237L390 242L383 247"
                fill="#98c5ff"
              />
              {[
                [76, 99, 96],
                [205, 143, 130],
                [123, 187, 115],
                [296, 187, 55],
              ].map(([x, y, w], i) => (
                <g key={x}>
                  <rect
                    x={x}
                    y={y}
                    width={w}
                    height="22"
                    rx="6"
                    fill={i === 2 ? "#2ec7b3" : "url(#blue)"}
                  />
                  <rect
                    x={x}
                    y={y}
                    width={w * 0.45}
                    height="22"
                    rx="6"
                    fill="#ffffff30"
                  />
                </g>
              ))}
              <path d="M400 229L413 242L400 255L387 242Z" fill="#60ead4" />
            </svg>
          </div>
          <div className="intro">
            <div className="eyebrow">{ui.hemsidaRubrik}</div>
            <h1>{ui.välkommenTillProjectX}</h1>
            <p>{ui.planeraAktiviteterKopplaBeroendenOchFöljProjektets}</p>
            <div className="actions">
              <button className="primary" onClick={create}>
                <Plus /> {ui.skapaNyttProjekt}
              </button>
              <button onClick={load}>
                <FolderOpen /> {ui.öppnaExcelFil}
              </button>
            </div>
          </div>
        </section>
        <button className="drop" onClick={browse}>
          <FileSpreadsheet />
          <span>
            <strong>{ui.släppDinExcelFilHär}</strong>
            <small>{ui.ellerVäljEnXlsxFilFrånDin}</small>
          </span>
        </button>
        <div className="links">
          <button onClick={template}>
            <Download /> {ui.laddaNerTomExcelMall}
            <ArrowRight />
          </button>
          <button onClick={compare}>
            <GitCompare /> {ui.jämförProjektfiler}
            <ArrowRight />
          </button>
          <button onClick={help}>
            <BookOpen /> {ui.hjälpOchInstruktioner}
            <ArrowRight />
          </button>
        </div>
        <p className="privacy">
          <ShieldCheck /> {ui.projektdataStannarPåDinEnhetExporteraTill}
        </p>
      </div>
    </div>
  );
}
