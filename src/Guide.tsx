import { useEffect, useRef, useState } from "react";
import {
  Captions,
  ListVideo,
  Play,
  RotateCcw,
  BookOpen,
  ChevronRight,
  Check,
  GraduationCap,
} from "lucide-react";
import { chapters, guide as copy, duration } from "./locales/guide.sv";
import "./guide.css";

function time(seconds: number) {
  const n = Math.floor(seconds);
  return Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
}

const movie = "./guide-sv.mp4";

// A stream opened before the service worker takes control can keep using
// the network for every seek. Use a self-contained source on first visit.
function useMovie() {
  const [controlled] = useState(() => !!navigator.serviceWorker?.controller);
  const [src, setSrc] = useState(controlled ? movie : undefined);
  useEffect(() => {
    if (controlled) return;
    const controller = new AbortController();
    let local: string | undefined;
    fetch(movie, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.blob();
      })
      .then((blob) => {
        if (controller.signal.aborted) return;
        local = URL.createObjectURL(blob);
        setSrc(local);
      })
      .catch(() => {
        if (!controller.signal.aborted) setSrc(movie);
      });
    return () => {
      controller.abort();
      if (local) URL.revokeObjectURL(local);
    };
  }, [controlled]);
  return src;
}

export function Guide() {
  const src = useMovie();
  const player = useRef<HTMLVideoElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const pending = useRef<number | undefined>(undefined);
  const [second, at] = useState(0);
  const [started, start] = useState(false);
  const [finished, end] = useState(false);
  const [failed, fail] = useState(false);
  const [question, ask] = useState<number>();
  const [answer, choose] = useState<number>();
  const [speed, rate] = useState(1);
  const [captions, setCaptions] = useState(false);
  useEffect(() => {
    const video = player.current!;
    const tracks = video.textTracks;
    const sync = () => setCaptions(tracks[0]?.mode === "showing");
    sync();
    tracks.addEventListener("change", sync);
    return () => {
      tracks.removeEventListener("change", sync);
      video.pause();
    };
  }, []);
  const index = Math.max(
    0,
    chapters.findLastIndex((c) => second + 0.002 >= c.at),
  );
  const chapter = chapters[index];
  const current = chapter.steps.findLastIndex(
    (step) => step.at <= second + 0.002,
  );
  const quiz = question === undefined ? undefined : copy.questions[question];
  function seek(seconds: number) {
    const video = player.current!;
    ask(undefined);
    choose(undefined);
    at(seconds);
    end(false);
    if (failed) return;
    start(true);
    if (video.readyState) video.currentTime = seconds;
    else pending.current = seconds;
    video.playbackRate = speed;
    video.play().catch((err) => {
      if (err.name !== "AbortError") fail(true);
    });
    stage.current?.scrollIntoView({ block: "nearest" });
  }
  function practice() {
    const video = player.current!;
    video.pause();
    choose(undefined);
    ask(index);
    stage.current?.scrollIntoView({ block: "nearest" });
  }
  return (
    <div className="tutorial">
      <div className="lesson">
        <div className="screen" ref={stage}>
          <video
            ref={player}
            src={src}
            controls
            playsInline
            preload="metadata"
            aria-label={copy.title}
            hidden={!started || !!quiz || failed}
            onLoadedMetadata={(e) => {
              if (pending.current !== undefined) {
                e.currentTarget.currentTime = pending.current;
                pending.current = undefined;
              }
            }}
            onTimeUpdate={(e) => {
              if (pending.current === undefined)
                at(e.currentTarget.currentTime);
            }}
            onRateChange={(e) => rate(e.currentTarget.playbackRate)}
            onEnded={() => end(true)}
            onPlay={() => end(false)}
            onError={() => fail(true)}
          >
            <track
              kind="captions"
              src="./guide-sv.vtt"
              srcLang="sv"
              label={copy.captions}
            />
          </video>
          {failed ? (
            <div className="lessonError" role="alert">
              {copy.error}
              <button
                onClick={() => {
                  fail(false);
                  start(false);
                  at(0);
                  pending.current = undefined;
                  player.current?.load();
                }}
              >
                {copy.retry}
              </button>
            </div>
          ) : quiz ? (
            <div className="practice">
              <small>
                {copy.quiz} · {chapter.title}
              </small>
              <h3>{quiz.q}</h3>
              <div>
                {quiz.options.map((choice, i) => (
                  <button
                    key={i}
                    aria-pressed={i === answer}
                    onClick={() => choose(i)}
                  >
                    {choice}
                  </button>
                ))}
              </div>
              <p role="status">
                {answer !== undefined && (
                  <>
                    <b>{answer === quiz.correct ? copy.right : copy.wrong}</b>{" "}
                    {quiz.explanation}
                  </>
                )}
              </p>
              <button
                className="primary"
                onClick={() => seek(finished ? 0 : second)}
              >
                <Play />
                {finished ? copy.restart : copy.resume}
              </button>
            </div>
          ) : (
            !started && (
              <div className="cover">
                <svg viewBox="0 0 360 320" aria-hidden="true">
                  {Array.from({ length: 8 }, (_, i) => (
                    <path
                      key={i}
                      d={`M${18 + 48 * i} 0v320`}
                      stroke="#ffffff19"
                      strokeDasharray="4 5"
                    />
                  ))}
                  <path d="M25 51h279l-7 9v-4H32v4z" fill="#b9cff1" />
                  <path
                    d="M93 100h28v58h48m27 0h19v58h40m18 0h22v53h17"
                    fill="none"
                    stroke="#99b8ed"
                    strokeWidth="3"
                  />
                  {[
                    [24, 87, 87],
                    [132, 145, 74],
                    [224, 203, 62],
                  ].map(([x, y, width], i) => (
                    <g key={x}>
                      <rect
                        x={x}
                        y={y}
                        width={width}
                        height="26"
                        rx="6"
                        fill={i === 2 ? "#29c3b4" : "#477fe8"}
                      />
                      <rect
                        x={x}
                        y={y}
                        width={width * 0.53}
                        height="26"
                        rx="6"
                        fill="#ffffff38"
                      />
                    </g>
                  ))}
                  <path d="M319 254l15 15-15 15-15-15Z" fill="#59dfcb" />
                </svg>
                <div>
                  <small>{copy.eyebrow}</small>
                  <h3>{copy.title}</h3>
                  <p>{copy.intro}</p>
                  <button disabled={!src} onClick={() => seek(0)}>
                    <Play fill="currentColor" />
                    {src ? copy.play : copy.loading} ·{" "}
                    {time(Math.round(duration))}
                  </button>
                </div>
              </div>
            )
          )}
        </div>
        <div className="lessonTools">
          <button
            disabled={failed || !src}

            onClick={() => (quiz ? ask(undefined) : practice())}
          >
            <GraduationCap />
            {quiz ? copy.closeQuiz : copy.quiz}
          </button>
          {started && !quiz && !failed && (
            <>
              <button
                title={copy.toggleCaptions}
                aria-pressed={captions}
                onClick={() => {
                  const track = player.current!.textTracks[0];
                  if (track) track.mode = captions ? "disabled" : "showing";
                }}
              >
                <Captions />
              </button>
              <button title={copy.replay} onClick={() => seek(chapter.at)}>
                <RotateCcw />
              </button>
              <select
                aria-label={copy.speed}
                value={speed}
                onChange={(e) => {
                  player.current!.playbackRate = Number(e.target.value);
                }}
              >
                {[...new Set([0.75, 1, 1.25, 1.5, 2, speed])].map((v) => (
                  <option key={v} value={v}>
                    {String(v).replace(".", ",")}×
                  </option>
                ))}
              </select>
              <button
                title={index === chapters.length - 1 ? copy.restart : copy.next}
                onClick={() => seek(chapters[index + 1]?.at ?? 0)}
              >
                {index === chapters.length - 1 ? <Play /> : <ChevronRight />}
              </button>
            </>
          )}
          {!started && !quiz && !failed && <small>{copy.narration}</small>}
        </div>
      </div>
      <div className="chapters">
        <h3>
          <ListVideo />
          {copy.chapterList}
        </h3>
        {chapters.map((c, i) => (
          <button
            key={c.at}
            disabled={!src}
            className={i === index ? "active" : ""}
            aria-current={i === index ? "step" : undefined}
            onClick={() => seek(c.at)}
          >
            <span>
              {i === index && started ? <Play fill="currentColor" /> : i + 1}
            </span>
            {c.title}
            <time>{time(c.at)}</time>
          </button>
        ))}
      </div>
      <details className="steps" open={failed || undefined}>
        <summary>
          <BookOpen /> {copy.steps} · {chapter.title}
        </summary>
        <p>{copy.help}</p>
        {chapter.steps.map((step, i) => (
          <button
            key={step.at}
            disabled={!src}
            className={i === current ? "active" : ""}
            onClick={() => seek(step.at)}
          >
            <time>{time(step.at)}</time>
            {step.text}
            {i === current && <Check />}
          </button>
        ))}
      </details>
    </div>
  );
}
