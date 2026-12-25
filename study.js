export const sample = [
  [
    "The Art of Focus",
    "Attention",
    [
      [
        "A quieter start",
        "Attention is easier to protect before a distraction arrives. Put your phone in another room and choose one small task before you sit down. Each decision you make in advance leaves more room for the work itself.",
        "Why move your phone before starting?",
        "It removes a distraction before it interrupts your attention.",
        "கவனச்சிதறல் ஏற்படும் முன்பே அதைத் தடுப்பது எளிது. அமர்வதற்கு முன் உங்கள் கைப்பேசியை வேறு அறையில் வைத்துவிட்டு ஒரு சிறிய வேலையைத் தேர்ந்தெடுங்கள். முன்கூட்டியே எடுக்கும் ஒவ்வொரு முடிவும் வேலையில் கவனம் செலுத்த உதவும்.",
        "படிக்கத் தொடங்கும் முன் கைப்பேசியைத் தள்ளி வையுங்கள். அப்போது படிப்பில் மட்டும் கவனம் செலுத்தலாம்.",
      ],
      [
        "The return",
        "When your mind wanders, write down the stray thought and return to the last sentence you understood. A short note gives the idea a place to wait without pulling you away from the page.",
        "What helps you return to reading?",
        "Write down the thought and return to the last sentence you understood.",
        "மனம் அலைபாயும்போது அந்த எண்ணத்தை எழுதிவிட்டு கடைசியாகப் புரிந்த வாக்கியத்திற்குத் திரும்புங்கள். சிறு குறிப்பு அந்த எண்ணத்தைப் பிறகு கவனிக்க உதவும்.",
        "வேறு எண்ணம் வந்தால் அதைக் குறித்துவிட்டு மீண்டும் படியுங்கள்.",
      ],
      [
        "A clear finish",
        "End a session by naming the next action. A specific instruction like “compare the two diagrams” makes tomorrow’s start easier than a vague reminder to study.",
        "How can you make tomorrow’s start easier?",
        "Name a specific next action at the end of the session.",
        "அடுத்த செயலைக் குறிப்பிட்டு அமர்வை முடியுங்கள். படிக்க வேண்டும் என்ற பொதுவான நினைவூட்டலை விட இரண்டு வரைபடங்களையும் ஒப்பிடு என்ற தெளிவான குறிப்பு நாளைய தொடக்கத்தை எளிதாக்கும்.",
        "நாளை என்ன செய்ய வேண்டும் என்பதை இன்றே தெளிவாக எழுதுங்கள்.",
      ],
    ],
  ],
  [
    "Small Habits",
    "Daily routines",
    [
      [
        "A familiar cue",
        "Link a new habit to a routine you already follow. Reading a paragraph after breakfast works because finishing breakfast becomes a reminder to open the book.",
        "How can breakfast help build a reading habit?",
        "Finishing breakfast becomes a reminder to read.",
        "புதிய பழக்கத்தை ஏற்கெனவே பின்பற்றும் வழக்கத்துடன் இணைக்கவும். காலை உணவுக்குப் பின் ஒரு பத்தி படித்தால் உணவை முடிப்பதே புத்தகத்தைத் திறக்க நினைவூட்டும்.",
        "தினமும் காலை உணவுக்குப் பின் படித்துப் பழகுங்கள்.",
      ],
    ],
  ],
  [
    "The Memory Garden",
    "Learning",
    [
      [
        "Active recall",
        "Close the book and describe one idea from memory. Trying to retrieve the idea reveals gaps that rereading can hide. Open the book again to check your answer.",
        "Why try to recall an idea before rereading?",
        "Retrieving an idea reveals gaps in memory.",
        "புத்தகத்தை மூடிவிட்டு ஒரு கருத்தை நினைவிலிருந்து விளக்குங்கள். மீண்டும் படிப்பதால் தெரியாத இடைவெளிகள் நினைவுகூர முயலும்போது தெரியும். பதிலைச் சரிபார்க்கப் புத்தகத்தைத் திறக்கவும்.",
        "பார்க்காமல் சொல்லிப் பார்த்தால் எது மறந்தது என்று தெரியும்.",
      ],
    ],
  ],
].map(([title, topic, rows], i) => ({
  id: String(i),
  title,
  author: "ReadMe.ai samples",
  topic,
  theme: i,
  pages: rows.map(([name, text, q, a, ta, simple]) => ({
    name,
    text,
    q,
    a,
    ta,
    simple,
  })),
}));
export function grade(p, r, now = Date.now()) {
  const level = r === 0 ? 0 : r === 1 ? 1 : Math.min(5, (p.level || 0) + r - 1);
  return {
    ...p,
    level,
    due: now + (level ? [1, 3, 7, 14, 30][level - 1] * 86400000 : 600000),
    rating: r,
    reviews: (p.reviews || 0) + 1,
  };
}
export function recall(events) {
  if (new Set(events.map((e) => e.id)).size < 3) return "—";
  let sum = 0,
    w = 0;
  for (const [kind, n] of Object.entries({
    Quiz: 35,
    Review: 25,
    Teach: 25,
    Delayed: 15,
  })) {
    let rows = events.filter((e) => e.kind === kind);
    if (rows.length) {
      sum += (n * rows.reduce((s, e) => s + e.score, 0)) / rows.length;
      w += n;
    }
  }
  return Math.round(sum / w) + "%";
}
