import React, { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Check,
  Pause,
  Play,
  Square,
  Headphones,
  ZoomIn,
  ZoomOut,
  FileText,
  Image as Photo,
} from "lucide-react";
import { read } from "./storage";

function Caption({ audio }) {
  const [position, setPosition] = useState(0);
  const words = audio.passage.trim().split(/\s+/);
  useEffect(() => {
    const update = () => {
      if (audio.duration) setPosition(audio.currentTime / audio.duration);
    };
    update();
    audio.addEventListener("timeupdate", update);
    return () => audio.removeEventListener("timeupdate", update);
  }, [audio]);
  const current = Math.min(
    words.length - 1,
    Math.floor(position * words.length),
  );
  const start = Math.floor(current / 6) * 6;
  return (
    <div className="caption" aria-hidden="true">
      <div key={start}>
        {words.slice(start, start + 6).map((word, i) => (
          <span key={i} className={start + i === current ? "spoken" : ""}>
            {word}{" "}
          </span>
        ))}
      </div>
    </div>
  );
}

function Wave({ audio, playing }) {
  const canvas = useRef();
  useEffect(() => {
    const node = canvas.current,
      ctx = node.getContext("2d");
    let closed = false,
      frame,
      pcm;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    function paint() {
      if (closed) return;
      const time = audio?.currentTime || 0;
      const progress = time / (audio?.duration || 1);
      const width = node.width,
        height = node.height;
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = getComputedStyle(node).color;
      const count = 60;
      for (let i = 0; i < count; i++) {
        let amp = 0.004;
        if (pcm) {
          const offset =
            Math.floor(progress * pcm.length) + (i - count / 2) * 60;
          for (let j = 0; j < 60; j++)
            amp = Math.max(amp, Math.abs(pcm[offset + j] || 0));
          amp = Math.min(1, Math.sqrt(amp) * 1.45);
        } else if (!audio) amp = 0.08;
        else if (audio)
          amp =
            0.35 +
            0.23 * Math.sin(i * 1.7 + time * 6) +
            0.1 * Math.sin(i + time * 9);

        ctx.globalAlpha = audio ? (i / count < progress ? 1 : 0.55) : 0.4;
        const h = height * amp;
        ctx.fillRect(
          (i * width) / count,
          (height - h) / 2,
          (width / count) * 0.55,
          h,
        );
      }
      if (playing === "playing" && !reduced)
        frame = requestAnimationFrame(paint);
    }
    paint();
    if (reduced) audio?.addEventListener("timeupdate", paint);
    if (audio && !reduced && window.OfflineAudioContext) {
      audio.samples ??= audio.blob
        .arrayBuffer()
        .then((bytes) =>
          new OfflineAudioContext(1, 1, 24000).decodeAudioData(bytes),
        )
        .then((buffer) => buffer.getChannelData(0));
      audio.samples
        .then((data) => {
          pcm = data;
        })
        .catch(() => {});
    }
    return () => {
      closed = true;
      cancelAnimationFrame(frame);
      audio?.removeEventListener("timeupdate", paint);
    };
  }, [audio, playing]);
  return (
    <canvas
      className="wave"
      width="600"
      height="88"
      ref={canvas}
      aria-hidden="true"
    />
  );
}

export default function ReaderPanel({
  book,
  page,
  index,
  text,
  mode,
  lang,
  busy,
  playing,
  audio,
  onPlay,
  pause,
  stop,
  change,
  jump,
  advance,
  retry,
}) {
  const [image, setImage] = useState(""),
    [failed, fail] = useState(false),
    [zoom, Z] = useState(false),
    [transcript, show] = useState(false);
  const visual = page.pdf || page.photo;
  const sourceView = mode === "Original" || mode === "Translate";
  const picture = visual && !transcript && sourceView && !failed;
  useEffect(() => {
    let live = true;
    if (visual)
      (async () => {
        const src = page.pdf
          ? "data:image/jpeg;base64," +
            (await (await import("./import")).pageImage(book.id, page))
          : await read([book.id, "photo", page.id]);
        if (live) {
          setImage(src);
          fail(!src);
        }
      })().catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
    };
  }, [page.id]);
  return (
    <>
      <div className="readerModes">
        {["Original", "Translate", "Explain", "Summary"].map((m) => (
          <button
            key={m}
            disabled={!page.text || !!busy}
            aria-pressed={mode === m}
            onClick={() => {
              if (!sourceView) show(false);
              change(m);
            }}
          >
            {m}
          </button>
        ))}
      </div>
      <div className="sheetTools">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const n = Number(e.currentTarget.elements.jump.value) - 1;
            if (n !== index) jump(n);
          }}
        >
          <input
            aria-label="Page number"
            name="jump"
            type="number"
            min="1"
            max={book.pages.length}
            required
            defaultValue={index + 1}
          />{" "}
          / {book.pages.length}
          {book.pages.length > 1 && <button>Go</button>}
        </form>
        {visual && sourceView && !failed ? (
          <>
            <button disabled={!page.text} onClick={() => show(!transcript)}>
              {picture ? <FileText /> : <Photo />}
              {picture ? "Text" : "Page"}
            </button>
            {picture && (
              <button
                aria-label={zoom ? "Fit page" : "Zoom in"}
                onClick={() => Z(!zoom)}
              >
                {zoom ? <ZoomOut /> : <ZoomIn />}
              </button>
            )}
          </>
        ) : (
          <small>{sourceView ? "Original" : lang}</small>
        )}
      </div>
      <div className="pageStage">
        <div
          key={(sourceView ? "source" : mode) + picture + zoom}
          className={
            "sheet " + (picture ? "picture " : "") + (zoom ? "zoom" : "")
          }
        >
          {picture && image && (
            <img src={image} alt={book.title + ", page " + (index + 1)} />
          )}
          <article hidden={!!picture}>
            {sourceView && !visual && <h2>{page.name}</h2>}
            {sourceView ? page.text : text}
          </article>
        </div>
        {busy && !page.text && <div className="scanGlow" aria-hidden="true" />}
        {busy && (
          <div className="pageStatus" role="status">
            {!page.text ? "Transcribing page…" : busy}
          </div>
        )}
        {!page.text && !busy && (
          <button className="retry" onClick={retry}>
            Retry transcription
          </button>
        )}
        {mode === "Translate" && text && !playing && !busy && (
          <div className="caption translation" tabIndex={0} aria-live="polite">
            <strong>{lang === "Tamil" ? "Tanglish" : lang}</strong>
            <div>{text}</div>
          </div>
        )}
        {audio && playing && <Caption audio={audio} />}
      </div>
      <div className="soundDock">
        <button
          aria-label="Previous page"
          disabled={!index}
          onClick={() => jump(index - 1)}
        >
          <ChevronLeft />
        </button>
        <button
          className="primary"
          disabled={!text || !!busy}
          onClick={playing ? pause : onPlay}
        >
          {playing === "playing" ? (
            <Pause />
          ) : playing ? (
            <Play />
          ) : (
            <Headphones />
          )}
          {playing === "playing" ? "Pause" : playing ? "Resume" : "Listen"}
        </button>
        <Wave audio={audio} playing={playing} />
        {playing && (
          <button aria-label="Stop" onClick={stop}>
            <Square />
            <span className="visuallyHidden">Stop</span>
          </button>
        )}
        <button
          aria-label={index + 1 === book.pages.length ? "Finish" : "Next page"}
          onClick={advance}
        >
          {index + 1 === book.pages.length ? <Check /> : <ChevronRight />}
          <span className="visuallyHidden">
            {index + 1 === book.pages.length ? "Finish" : "Next page"}
          </span>
        </button>
      </div>
    </>
  );
}
