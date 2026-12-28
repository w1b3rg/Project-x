import {
  Plus,
  FolderOpen,
  Download,
  ArrowRight,
  ShieldCheck,
  FileSpreadsheet,
  BookOpen,
} from "lucide-react";
export function Home({
  create,
  load,
  template,
  help,
}: {
  create: () => void;
  load: () => void;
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
            <div className="eyebrow">PROJEKTPLANERING</div>
            <h1>Välkommen till Project X</h1>
            <p>
              Planera aktiviteter, koppla beroenden och följ projektets framsteg
              i ett interaktivt Gantt-schema.
            </p>
            <div className="actions">
              <button className="primary" onClick={create}>
                <Plus /> Skapa nytt projekt
              </button>
              <button onClick={load}>
                <FolderOpen /> Öppna Excel-fil
              </button>
            </div>
          </div>
        </section>
        <button className="drop" onClick={load}>
          <FileSpreadsheet />
          <span>
            <strong>Släpp din Excel-fil här</strong>
            <small>eller välj en .xlsx-fil från din enhet</small>
          </span>
        </button>
        <div className="links">
          <button onClick={template}>
            <Download /> Ladda ner tom Excel-mall
            <ArrowRight />
          </button>
          <button onClick={help}>
            <BookOpen /> Hjälp och instruktioner
            <ArrowRight />
          </button>
        </div>
        <p className="privacy">
          <ShieldCheck /> Projektdata stannar på din enhet. Exportera till Excel
          innan du stänger appen.
        </p>
      </div>
    </div>
  );
}
