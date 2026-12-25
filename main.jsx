import { tanglish } from "./tanglish";
import ReaderPanel from "./ReaderPanel";
import { cached, write, forget, loadLibrary, saveLibrary } from "./storage.js";
import { segments } from "./speech";
import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/dm-sans";
import {
  BookOpen,
  House,
  Library,
  ScanLine,
  MessagesSquare,
  UserRound,
  Plus,
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  Flame,
  Target,
  Brain,
  Layers,
  Headphones,
  Mic,
  Send,
  Camera,
  FileUp,
  PenLine,
  Sun,
  Moon,
  Check,
  Trash2,
  Volume2,
  Square,
  ArrowUp,
  ArrowDown,
  Search,
  Sparkles,
  GraduationCap,
  Pause,
  Play,
} from "lucide-react";
import { sample, grade, recall } from "./study";
import { Hills, Cover } from "./Art";
import "./style.css";
const tabs = {
  Home: House,
  Library,
  Scan: ScanLine,
  Coach: MessagesSquare,
  Profile: UserRound,
};
const init = {
  books: sample,
  lang: "Tamil",
  goal: 10,
  events: [],
  activity: {},
  index: {},
  selected: "0",
};
const date = (n = 0) => {
  let d = new Date();
  d.setDate(d.getDate() - n);
  return d.toLocaleDateString("sv-SE");
};
const languages = {
  Tamil: "ta-IN",
  English: "en-IN",
  Hindi: "hi-IN",
  Malayalam: "ml-IN",
  Kannada: "kn-IN",
  Telugu: "te-IN",
  Bengali: "bn-IN",
};
const words = (s) =>
  s
    .toLowerCase()
    .match(/[\p{L}\p{M}]{4,}/gu)
    ?.filter(
      (x) =>
        ![
          "what",
          "when",
          "does",
          "this",
          "that",
          "from",
          "with",
          "your",
          "have",
          "about",
          "page",
        ].includes(x),
    ) || [];
function App({ initial }) {
  const [connected, connect] = useState(false);
  useEffect(() => {
    api({ enabled: true })
      .then((x) => connect(!!x.enabled))
      .catch(() => {});
  }, []);
  const [d, set] = useState(initial || init);
  const [retry, refresh] = useState(0);
  const [view, V] = useState("Home"),
    [mode, M] = useState("Original"),
    [input, I] = useState(""),
    [result, R] = useState(""),
    [busy, B] = useState(""),
    [error, E] = useState(""),
    [draft, D] = useState(null),
    [flip, F] = useState(false),
    [playing, P] = useState(""),
    [recording, Rec] = useState(false),
    [tick, T] = useState(0);
  const voice = useRef(),
    mic = useRef(),
    version = useRef(0);
  const { books, events, activity, goal, lang } = d;
  const book = books.find((x) => x.id === d.selected) || books[0],
    index = d.index[book?.id] || 0,
    page = book?.pages[index];
  const due = books
    .flatMap((b) => b.pages.map((p, i) => ({ b, p, i })))
    .filter(({ p }) => p.text && (!p.due || p.due <= Date.now()))
    .sort((a, b) => (a.p.due || 0) - (b.p.due || 0));
  const card = due[0],
    minutes = Math.floor((activity[date()] || 0) / 60);
  let streak = 0;
  for (let i = activity[date()] ? 0 : 1; activity[date(-i)]; i++) streak++;
  function save(patch) {
    set((prev) => ({
      ...prev,
      ...(typeof patch === "function" ? patch(prev) : patch),
    }));
  }
  useEffect(() => {
    saveLibrary(d).catch(() =>
      E("Storage full. Your latest changes are unsaved."),
    );
  }, [d]);
  useEffect(() => {
    document.documentElement.dataset.theme = d.light ? "light" : "dark";
  }, [d.light]);
  useEffect(() => {
    let t = setInterval(() => {
      if (document.hidden) return;
      T((x) => x + 1);
      if (view === "Reader" && !busy)
        save((s) => ({
          activity: { ...s.activity, [date()]: (s.activity[date()] || 0) + 5 },
        }));
    }, 5000);
    return () => clearInterval(t);
  }, [view, busy]);
  function stop() {
    if (voice.current) {
      voice.current.onended = null;
      voice.current.pause();
      URL.revokeObjectURL(voice.current.src);
      voice.current = null;
    }
    P("");
  }
  function go(v, b, i) {
    version.current++;
    stop();
    mic.current?.abort?.();
    Rec(false);
    V(v);
    I("");
    R("");
    E("");
    B("");
    F(false);
    M("Original");
    D(null);
    window.scrollTo(0, 0);
    document.querySelector("main")?.scrollTo(0, 0);
    if (b)
      save({
        selected: b.id,
        ...(i != null ? { index: { ...d.index, [b.id]: i } } : {}),
      });
  }
  function replace(b) {
    return books.map((x) => (x.id === b.id ? b : x));
  }
  function update(b, i, patch) {
    return replace({
      ...b,
      pages: b.pages.map((p, k) => (k === i ? { ...p, ...patch } : p)),
    });
  }
  function assess(b, i, kind, score, patch = {}) {
    const id = b.id + "-" + i,
      now = Date.now();
    if (events.some((e) => e.id === id && now - e.time >= 86400000))
      kind = "Delayed";
    save({
      books: update(b, i, patch),
      events: [...events, { id, kind, score, time: now }],
      activity: { ...activity, [date()]: activity[date()] || 1 },
    });
  }
  async function task(label, fn) {
    const n = version.current;
    B(label);
    E("");
    try {
      const done = await fn();
      if (version.current === n) done?.();
    } catch (e) {
      if (version.current === n) E(e.message);
    } finally {
      if (version.current === n) B("");
    }
  }
  async function api(data) {
    const endpoint = import.meta.env.VITE_API_ORIGIN || "";
    const res = await fetch(endpoint + "/api/coach", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language: lang, ...data }),
    });
    if (!res.headers.get("content-type")?.includes("application/json"))
      throw Error("Connect to the ReadMe server to use Sarvam.");
    const json = await res.json();
    if (!res.ok || json.error)
      throw Error(json.error || "Sarvam is unavailable. Try again.");
    if (
      !data.enabled &&
      !json.answer &&
      !json.audio &&
      !json.transcript &&
      !json.ocr
    )
      throw Error("Sarvam returned no result. Try again.");
    return json;
  }
  const pageId = page?.id || book?.id + "-" + index;
  const pageKey = [book?.id, pageId];
  useEffect(() => {
    if (
      !page?.pdf ||
      page.text ||
      !["Reader", "Coach", "Quiz", "Teach"].includes(view)
    )
      return;
    task("Reading PDF page " + page.number + " with Sarvam…", async () => {
      const text = await cached([...pageKey, "ocr"], async () => {
        const { pageImage } = await import("./import");
        const image = await pageImage(book.id, page);
        const { ocr } = await api({ image });
        return ocr;
      });
      let card = {};
      try {
        card = await cached([...pageKey, "practice", lang], () =>
          createCard(text),
        );
      } catch {
        // OCR remains readable even if study-card generation is unavailable.
      }
      return () => save({ books: update(book, index, { text, ...card }) });
    });
  }, [view, pageId, retry]);
  const text =
    mode === "Original"
      ? page?.text
      : Array.isArray(result)
        ? result.map((p) => p.caption).join(" ")
        : result;
  function change(m) {
    stop();
    M(m);
    R("");
    E("");
    if (m === "Original") return;
    task("Preparing " + m.toLowerCase() + "…", async () => {
      if (m === "Translate" && lang === "Tamil") {
        const parts = await cached(
          [...pageKey, "reading", "Tanglish-v1", lang, page.text],
          () => tanglish(page.text, api),
        );
        return () => R(parts);
      }
      const { answer } = await cached(
        [...pageKey, "reading", m, lang, page.text],
        () =>
          api({
            source: page.text,
            translate:
              m === "Translate" && lang !== "English"
                ? languages[lang]
                : undefined,
            task: {
              Translate: "Translate faithfully",
              Explain: "Explain in simple words with an example",
              Summary: "Summarize in one sentence",
            }[m],
          }),
      );
      return () => R(answer);
    });
  }
  function listen(str, language = "English", sourceId = pageId) {
    if (playing) {
      stop();
      return;
    }
    const queue = Array.isArray(str)
      ? [...str]
      : segments(str).map((s) => ({ caption: s, speech: s }));
    const next = () => {
      if (!queue.length) {
        stop();
        return;
      }
      task("Loading audio…", async () => {
        const { speech: speak, caption } = queue.shift();
        const code = languages[language];
        const speaker = __VOICES__[code.slice(0, 2).toUpperCase()] || "default";
        const key = [
          book.id,
          sourceId,
          "audio",
          view === "Coach" ? "Coach" : mode,
          code,
          "bulbul:v4-flash",
          speaker,
          speak,
        ];
        const blob = await cached(key, async () => {
          const { audio } = await api({ speak, code });
          return new Blob(
            [Uint8Array.from(atob(audio), (c) => c.charCodeAt(0))],
            { type: "audio/wav" },
          );
        });
        return () => {
          const a = (voice.current = new Audio(URL.createObjectURL(blob)));
          a.blob = blob;
          a.passage = caption;
          a.playbackRate = d.speed || 1;
          a.onended = () => {
            if (voice.current === a) {
              stop();
              next();
            }
          };
          P("playing");
          a.play().catch(() => {
            if (voice.current === a) {
              stop();
              E("Could not play Sarvam audio. Try again.");
            }
          });
        };
      });
    };
    next();
  }
  function pause() {
    const a = voice.current;
    if (!a) return;
    if (playing === "playing") {
      a.pause();
      P("paused");
    } else {
      a.play()
        .then(() => {
          if (voice.current === a) P("playing");
        })
        .catch(() => E("Could not resume playback."));
    }
  }
  function record() {
    if (recording) {
      mic.current.stop();
      return;
    }
    stop();
    if (
      connected &&
      window.MediaRecorder &&
      navigator.mediaDevices?.getUserMedia
    ) {
      const n = version.current;
      navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((stream) => {
          const close = () => stream.getTracks().forEach((t) => t.stop());
          if (version.current !== n) {
            close();
            return;
          }
          try {
            const rec = (mic.current = new MediaRecorder(stream));
            let chunks = [];
            rec.ondataavailable = (e) => chunks.push(e.data);
            rec.abort = () => {
              rec.onstop = close;
              if (rec.state !== "inactive") rec.stop();
              close();
            };
            rec.onstop = () => {
              close();
              Rec(false);
              task("Transcribing…", async () => {
                const clip = await new Promise((resolve) => {
                  const f = new FileReader();
                  f.onload = () => resolve(f.result.split(",")[1]);
                  f.readAsDataURL(new Blob(chunks));
                });
                const { transcript } = await api({ clip, mime: rec.mimeType });
                if (!transcript)
                  throw Error("No transcript. Try again or type your answer.");
                return () => I(transcript);
              });
            };
            rec.start();
            Rec(true);
            setTimeout(() => {
              if (rec.state === "recording") rec.stop();
            }, 29000);
          } catch {
            close();
            E("Recording unavailable. Type your answer instead.");
          }
        })
        .catch(() => E("Allow microphone access or type your answer."));
      return;
    }
    E(
      connected
        ? "Microphone recording is unavailable. Type your answer instead."
        : "Connect to the Sarvam server before recording.",
    );
  }
  function ask(q) {
    if (!q.trim()) return;
    task("Checking the book…", async () => {
      let ranked = book.pages
        .map((p, i) => ({
          i,
          text: p.text,
          n: words(q).filter((w) => p.text?.toLowerCase().includes(w)).length,
        }))
        .filter((x) => x.text)
        .sort((a, b) => b.n - a.n);
      let top = ranked[0].n ? ranked[0] : ranked.find((x) => x.i === index);
      const { answer } = await api({
        source: [top, ...ranked.filter((x) => x !== top)]
          .slice(0, 4)
          .map((x) => ({ page: x.i + 1, text: x.text.slice(0, 4000) })),
        task: q,
      });
      return () => {
        save({
          books: replace({
            ...book,
            chat: [
              ...(book.chat || []),
              { q, a: answer, i: top.i, language: lang },
            ],
          }),
        });
        I("");
      };
    });
  }
  function mark() {
    task("Checking your answer…", async () => {
      const { answer } = await api({
        task:
          "Assess this " +
          view +
          " response against the source. Question: " +
          (view === "Quiz"
            ? page.q || "State the main idea"
            : "Explain this passage") +
          ". Start with 0, 50 or 100 for incorrect, partial or correct, then give one improvement. Response: " +
          input,
        source: page.text,
      });
      const score = answer.match(/^\s*\**(100|50|0)\b/)?.[1];
      if (score === undefined)
        throw Error(
          "Sarvam did not return a valid score. Retry the assessment.",
        );
      return () => {
        assess(book, index, view, Number(score), { due: 0 });
        R(answer);
      };
    });
  }
  const edit = (patch) => D({ ...draft, ...patch });
  async function files(e) {
    const list = [...e.target.files];
    e.target.value = "";
    if (!list.length) return;
    task("Opening files…", async () => {
      const { extract, isPDF, inspectPDF } = await import("./import");
      if (list.some(isPDF)) {
        if (list.length !== 1) throw Error("Select one PDF at a time.");
        const pdf = await inspectPDF(list[0]);
        return () =>
          edit({
            pdf,
            title: draft?.title || list[0].name.replace(/\.pdf$/i, ""),
            pages: draft?.pages || [],
          });
      }
      const rows = await extract(list, B, api);
      if (
        rows.length +
          (draft?.pages || []).filter((x) => x.text || x.image).length >
        10
      )
        throw Error("Maximum 10 pages per import.");
      return () =>
        edit({
          pages: [
            ...(draft?.pages || []).filter((x) => x.text || x.image),
            ...rows,
          ],
        });
    });
  }
  async function createCard(text) {
    const { answer } = await api({
      source: text,
      task: 'Create one short study question and its answer based only on the passage. Return only a JSON object with string fields "q" and "a".',
    });
    let card;
    try {
      card = JSON.parse(
        answer.slice(answer.indexOf("{"), answer.lastIndexOf("}") + 1),
      );
    } catch {}
    if (
      typeof card?.q !== "string" ||
      typeof card.a !== "string" ||
      !card.q.trim() ||
      !card.a.trim()
    )
      throw Error("Sarvam could not create a card. Retry saving.");
    return { q: card.q, a: card.a };
  }
  function approve() {
    const old = books.find((b) => b.id === draft.id);
    const { pdf, ...metadata } = draft;
    const id = old?.id || crypto.randomUUID();
    task(
      pdf
        ? "Saving PDF on this device…"
        : "Creating practice cards with Sarvam…",
      async () => {
        const pages = [];
        for (const { text, original, image } of draft.pages) {
          const card = await createCard(text);
          const pageId = crypto.randomUUID();
          if (image) await write([id, "photo", pageId], image);
          pages.push({
            id: pageId,
            photo: !!image,
            q: card.q,
            a: card.a,
            text: text.trim(),
            original,
            name: "Page " + ((old?.pages.length || 0) + pages.length + 1),
          });
        }
        if (pdf) {
          await write(
            [id, "pdf", pdf.id],
            new Blob([pdf.file], { type: "application/pdf" }),
          );
          for (let number = 1; number <= pdf.count; number++) {
            pages.push({
              id: pdf.id + ":" + number,
              pdf: pdf.id,
              number,
              name: "Page " + ((old?.pages.length || 0) + pages.length + 1),
            });
          }
        }
        return () => {
          const b = old
            ? { ...old, pages: [...old.pages, ...pages] }
            : {
                ...metadata,
                title: draft.title.trim(),
                id,
                pages,
                theme: books.length % 3,
              };
          save({ books: old ? replace(b) : [b, ...books] });
          go("Reader", b, old?.pages.length || 0);
        };
      },
    );
  }
  const button = (v, Icon, label = v, cls = "") => (
    <button className={cls} onClick={() => go(v)}>
      <Icon />
      {label}
    </button>
  );
  const row = (b) => (
    <button key={b.id} className="row" onClick={() => go("Reader", b)}>
      <Cover book={b} />
      <span>
        <b>{b.title}</b>
        <small>{b.author || "Personal book"}</small>
        <small>
          {b.pages.filter((p) => p.read).length} of {b.pages.length} pages read
        </small>
      </span>
      <ChevronRight />
    </button>
  );
  const picker = (
    <select
      aria-label="Choose book"
      value={book?.id}
      onChange={(e) =>
        go(
          view,
          books.find((x) => x.id === e.target.value),
        )
      }
    >
      {books.map((b) => (
        <option value={b.id} key={b.id}>
          {b.title}
        </option>
      ))}
    </select>
  );
  const compose = (submit) => (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(input);
      }}
    >
      <textarea
        placeholder={view === "Coach" ? "Ask about this book…" : "Your answer…"}
        value={input}
        onChange={(e) => I(e.target.value)}
      />
      <div className="line">
        <button type="button" onClick={record}>
          <Mic />
          {recording ? "Stop" : "Speak"}
        </button>
        <button className="primary" disabled={!input.trim() || recording}>
          <Send />
          {view === "Coach" ? "Send" : "Check answer"}
        </button>
      </div>
    </form>
  );
  const empty = (
    <section>
      <h2>Add your first book</h2>
      {button("Scan", Plus, "Add book", "primary")}
    </section>
  );
  const active = view in tabs ? view : view === "Reader" ? "Library" : "Home";
  return (
    <>
      <header>
        <div>
          <button className="brand" onClick={() => go("Home")}>
            <BookOpen />
            ReadMe<span>.ai</span>
          </button>
          <nav>
            {Object.entries(tabs).map(([v, Icon]) => (
              <button
                key={v}
                className={active === v ? "active" : ""}
                onClick={() => go(v)}
              >
                <Icon />
                {v}
              </button>
            ))}
          </nav>
          <button
            aria-label="Switch theme"
            onClick={() => save({ light: !d.light })}
          >
            {d.light ? <Moon /> : <Sun />}
          </button>
        </div>
      </header>
      <main>
        {view === "Home" ? (
          <>
            <div className="line intro">
              <div>
                <h1>
                  Good{" "}
                  {new Date().getHours() < 12
                    ? "morning"
                    : new Date().getHours() < 18
                      ? "afternoon"
                      : "evening"}
                  {d.name ? ", " + d.name : ""}
                </h1>
                <p>
                  {new Date().toLocaleDateString("en-US", {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
              </div>
              {button("Scan", Plus, "Add book", "primary")}
            </div>
            <div className="grid">
              {book ? (
                <section className="hero">
                  <Hills />
                  <div className="feature">
                    <Cover book={book} />
                    <div>
                      <label>Continue reading</label>
                      <h2>{book.title}</h2>
                      <p>{book.author}</p>
                      <small>
                        Page {index + 1} of {book.pages.length}
                      </small>
                      <button className="primary" onClick={() => go("Reader")}>
                        <BookOpen />
                        Read now
                      </button>
                    </div>
                  </div>
                </section>
              ) : (
                empty
              )}
              <section className="stats">
                <h2>Today’s goal</h2>
                <div className="line">
                  <div
                    className="ring"
                    style={{
                      "--percent": Math.min(100, (minutes / goal) * 100) + "%",
                    }}
                  >
                    <Target />
                  </div>
                  <span>
                    <strong>
                      {minutes} / {goal}
                    </strong>
                    <small>Minutes read</small>
                  </span>
                </div>
                <div className="line">
                  <Flame />
                  Reading streak
                  <b>
                    {streak} {streak === 1 ? "day" : "days"}
                  </b>
                </div>
                <div className="line">
                  <Brain />
                  Estimated recall<b>{recall(events)}</b>
                </div>
              </section>
              <div>
                <div className="line">
                  <h2>My library</h2>
                  <button className="link" onClick={() => go("Library")}>
                    View all
                    <ArrowRight />
                  </button>
                </div>
                <section className="list">
                  {books.slice(0, 3).map(row)}
                  {!books.length && "No books yet"}
                </section>
              </div>
              <div>
                <div className="line">
                  <h2>Practice</h2>
                </div>
                <section className="list">
                  {[
                    ["Flashcards", Layers, due.length + " cards due"],
                    ["Quiz", GraduationCap, "Test your understanding"],
                    ["Teach", MessagesSquare, "Explain an idea in your words"],
                  ].map(([v, Icon, l]) => (
                    <button key={v} className="row" onClick={() => go(v)}>
                      <i>
                        <Icon />
                      </i>
                      <span>
                        <b>{v === "Teach" ? "Teach AI back" : v}</b>
                        <small>{l}</small>
                      </span>
                      <ChevronRight />
                    </button>
                  ))}
                </section>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="line">
              <button aria-label="Back home" onClick={() => go("Home")}>
                <ChevronLeft />
              </button>
              <h1>
                {view === "Reader"
                  ? book.title
                  : view === "Scan"
                    ? "Add pages"
                    : view === "Teach"
                      ? "Teach AI back"
                      : view}
              </h1>
              {view === "Library" &&
                button("Scan", Plus, "Add book", "primary")}
            </div>
            {busy && view !== "Reader" && <p role="status">{busy}</p>}
            {error && <p role="alert">{error}</p>}
            <fieldset disabled={!!busy && view !== "Reader"}>
              {view === "Library" ? (
                <>
                  <input
                    type="search"
                    placeholder="Search by title or author"
                    value={input}
                    onChange={(e) => I(e.target.value)}
                  />
                  <section className="list">
                    {books
                      .filter((b) =>
                        (b.title + " " + b.author)
                          .toLowerCase()
                          .includes(input.toLowerCase()),
                      )
                      .map(row)}
                    {!books.some((b) =>
                      (b.title + " " + b.author)
                        .toLowerCase()
                        .includes(input.toLowerCase()),
                    ) && "No matching books"}
                  </section>
                </>
              ) : view === "Profile" ? (
                <section>
                  <h2>Reading preferences</h2>
                  <small>
                    {connected
                      ? "Sarvam key configured"
                      : "Sarvam unavailable · Check server and API key"}
                  </small>
                  Name
                  <input
                    value={d.name || ""}
                    placeholder="Optional"
                    onChange={(e) => save({ name: e.target.value })}
                  />
                  Learning language
                  <select
                    value={lang}
                    onChange={(e) => save({ lang: e.target.value })}
                  >
                    {Object.keys(languages).map((l) => (
                      <option key={l}>{l}</option>
                    ))}
                  </select>
                  Daily goal
                  <select
                    value={goal}
                    onChange={(e) => save({ goal: +e.target.value })}
                  >
                    {[5, 10, 15, 20, 30, 45, 60].map((n) => (
                      <option key={n} value={n}>
                        {n} minutes
                      </option>
                    ))}
                  </select>
                  Listening speed
                  <select
                    value={d.speed || 1}
                    onChange={(e) => save({ speed: +e.target.value })}
                  >
                    {[0.75, 1, 1.25, 1.5, 2].map((n) => (
                      <option key={n} value={n}>
                        {n}×
                      </option>
                    ))}
                  </select>
                  <p>
                    {events.length} assessments ·{" "}
                    {recall(events) === "—"
                      ? "Practice three different pages for a recall estimate."
                      : recall(events) + " estimated recall"}
                  </p>
                  <small>
                    Your library is saved on this device. Sarvam processes page
                    images, text, questions and voice recordings online.
                  </small>
                  <button
                    onClick={() => {
                      if (
                        confirm("Delete all books and progress on this device?")
                      ) {
                        books.forEach((b) =>
                          forget(b.id).catch(() =>
                            E("Could not clear saved files."),
                          ),
                        );
                        set({ ...init, books: [] });
                        go("Home");
                      }
                    }}
                  >
                    <Trash2 />
                    Clear local data
                  </button>
                </section>
              ) : view === "Scan" ? (
                <section>
                  <h2>Choose a book</h2>
                  <select
                    value={draft?.id || ""}
                    onChange={(e) =>
                      D({
                        ...draft,
                        id: e.target.value,
                        title: draft?.title || "",
                        pages: draft?.pages || [],
                      })
                    }
                  >
                    <option value="">New book</option>
                    {books.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title}
                      </option>
                    ))}
                  </select>
                  {!draft?.id && (
                    <>
                      <input
                        placeholder="Book title"
                        value={draft?.title || ""}
                        onChange={(e) =>
                          D({ pages: [], ...draft, title: e.target.value })
                        }
                      />
                      <input
                        placeholder="Author (optional)"
                        value={draft?.author || ""}
                        onChange={(e) =>
                          D({ pages: [], ...draft, author: e.target.value })
                        }
                      />
                    </>
                  )}
                  <small>
                    Only add material you have permission to use. PDFs are saved
                    on this device. Sarvam processes each page when you open it.
                  </small>
                  {draft?.pdf && (
                    <div className="line">
                      <span>
                        {draft.pdf.file.name}
                        <small>
                          {draft.pdf.count} pages ·{" "}
                          {(draft.pdf.file.size / 1048576).toFixed(1)} MB
                        </small>
                      </span>
                      <button
                        aria-label="Remove PDF"
                        onClick={() => edit({ pdf: null })}
                      >
                        <Trash2 />
                      </button>
                    </div>
                  )}
                  <div className="line">
                    <label className="btn">
                      <Camera />
                      Camera
                      <input
                        hidden
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={files}
                      />
                    </label>
                    <label className="btn">
                      <FileUp />
                      PDF or photos
                      <input
                        hidden
                        type="file"
                        multiple
                        accept="application/pdf,image/*"
                        onChange={files}
                      />
                    </label>
                    <button
                      disabled={draft?.pages.length >= 10}
                      onClick={() =>
                        edit({ pages: [...(draft?.pages || []), { text: "" }] })
                      }
                    >
                      <PenLine />
                      Paste text
                    </button>
                  </div>
                  {draft?.pages.map((p, i, arr) => (
                    <div key={i}>
                      <div className="line">
                        Page {i + 1}
                        {[-1, 1].map((n) => (
                          <button
                            key={n}
                            aria-label={n === 1 ? "Down" : "Up"}
                            disabled={!arr[i + n]}
                            onClick={() => {
                              let pages = arr.slice();
                              pages.splice(i + n, 0, ...pages.splice(i, 1));
                              edit({ pages });
                            }}
                          >
                            {n === 1 ? <ArrowDown /> : <ArrowUp />}
                          </button>
                        ))}
                        <button
                          aria-label="Remove page"
                          onClick={() =>
                            edit({ pages: arr.filter((x) => x !== p) })
                          }
                        >
                          <Trash2 />
                        </button>
                      </div>
                      {p.image && <img src={p.image} alt="Original page" />}
                      <textarea
                        placeholder="Paste or correct the page text"
                        value={p.text}
                        onChange={(e) =>
                          edit({
                            pages: arr.map((x) =>
                              x === p ? { ...p, text: e.target.value } : x,
                            ),
                          })
                        }
                      />
                    </div>
                  ))}
                  <button
                    className="primary"
                    disabled={
                      !(draft?.id || draft?.title?.trim()) ||
                      (!draft?.pdf && !draft?.pages.length) ||
                      draft.pages.some((p) => !p.text.trim())
                    }
                    onClick={approve}
                  >
                    <Check />
                    Save and read
                  </button>
                </section>
              ) : !page ? (
                empty
              ) : !page.text && view !== "Reader" && view !== "Flashcards" ? (
                <section>
                  {picker}
                  <button onClick={() => go("Reader")}>Open page</button>
                </section>
              ) : view === "Reader" ? (
                <section className="readerPanel">
                  <ReaderPanel
                    key={pageId}
                    {...{
                      book,
                      page,
                      index,
                      text,
                      mode,
                      lang,
                      busy,
                      playing,
                      pause,
                      stop,
                      change,
                    }}
                    audio={voice.current}
                    onPlay={() =>
                      listen(
                        Array.isArray(result) ? result : text,
                        mode === "Original" ? "English" : lang,
                      )
                    }
                    retry={() => refresh((x) => x + 1)}
                    jump={(n) => go(view, book, n)}
                    advance={() => {
                      save({
                        books: update(book, index, { read: !!page.text }),
                        activity: {
                          ...activity,
                          [date()]: activity[date()] || 1,
                        },
                      });
                      index + 1 < book.pages.length
                        ? go(view, book, index + 1)
                        : go("Home");
                    }}
                  />
                  <div className="readerLinks">
                    {button("Coach", MessagesSquare)}
                    {button("Quiz", GraduationCap)}
                  </div>
                  <details>
                    <summary>Manage book</summary>
                    <button
                      onClick={() => {
                        go("Scan");
                        D({ id: book.id, pages: [] });
                      }}
                    >
                      Add pages
                    </button>
                    <button
                      onClick={() => {
                        if (
                          confirm("Delete this book and its practice history?")
                        ) {
                          forget(book.id).catch(() =>
                            E("Could not clear saved files."),
                          );
                          save({
                            books: books.filter((x) => x !== book),
                            events: events.filter(
                              (e) => !e.id.startsWith(book.id + "-"),
                            ),
                          });
                          go("Library");
                        }
                      }}
                    >
                      Delete book
                    </button>
                  </details>
                </section>
              ) : view === "Coach" ? (
                <section>
                  {picker}
                  {book.chat?.map(({ q, a, i, local, language }, k) => (
                    <div key={k}>
                      <b>{q}</b>
                      <article>{a}</article>
                      <div className="line">
                        <button onClick={() => go("Reader", book, i)}>
                          {local ? "Local match · " : ""}Page {i + 1}
                        </button>
                        <button
                          onClick={() =>
                            listen(
                              a,
                              language || (local ? "English" : lang),
                              book.pages[i]?.id || book.id + "-" + i,
                            )
                          }
                        >
                          <Volume2 />
                          {playing ? "Stop" : "Listen"}
                        </button>
                      </div>
                    </div>
                  ))}
                  <button onClick={() => ask("Summarize this page")}>
                    <Sparkles />
                    Summarize this page
                  </button>
                  {compose(ask)}
                </section>
              ) : view === "Flashcards" ? (
                <section>
                  {card ? (
                    <>
                      <small>
                        {card.b.title} · Page {card.i + 1} · {due.length} due
                      </small>
                      <button className="card" onClick={() => F(!flip)}>
                        {flip
                          ? card.p.a || card.p.text
                          : card.p.q ||
                            "What do you remember about " + card.p.name + "?"}
                        <small>
                          Tap to {flip ? "see question" : "reveal answer"}
                        </small>
                      </button>
                      {flip && (
                        <div className="line">
                          {["Again", "Hard", "Good", "Easy"].map((r, i) => (
                            <button
                              key={r}
                              onClick={() => {
                                assess(
                                  card.b,
                                  card.i,
                                  "Review",
                                  i >= 2 ? 100 : 0,
                                  grade(card.p, i),
                                );
                                F(false);
                              }}
                            >
                              {r}
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <h2>All caught up</h2>
                      <p>Check back when your next card is due.</p>
                      {button("Home", House)}
                    </>
                  )}
                </section>
              ) : (
                <section>
                  {picker}
                  <small>
                    Page {index + 1} of {book.pages.length}
                  </small>
                  <h2>
                    {view === "Quiz"
                      ? page.q || "What is the main point of this page?"
                      : "Explain “" + page.name + "” in your own words."}
                  </h2>
                  {result ? (
                    <>
                      <article>{result}</article>
                      <div className="line">
                        <button onClick={() => go("Reader")}>Read again</button>
                        {button("Flashcards", Layers)}
                      </div>
                    </>
                  ) : (
                    compose(mark)
                  )}
                </section>
              )}
            </fieldset>
          </>
        )}
      </main>
    </>
  );
}
const root = createRoot(document.getElementById("root"));
loadLibrary()
  .then((initial) => root.render(<App initial={initial} />))
  .catch(() =>
    root.render(
      <main>Allow site storage and reload to open your library.</main>,
    ),
  );
