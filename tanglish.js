import { segments } from "./speech.js";

export async function tanglish(source, api) {
  const parts = [];
  for (const passage of segments(source, 850)) {
    const { answer } = await api({
      source: passage,
      language:
        "Tanglish (spoken Tamil in Latin letters mixed with everyday English)",
      task: 'Translate the complete passage faithfully, sentence by sentence, for a Tamil reader. Use informal conversational Tamil grammar and familiar English words naturally. Keep names, numbers, facts and technical terms. Do not summarize, answer questions or add explanations. Return only a JSON object with two string fields: "caption" in easy-to-read Tanglish using Latin letters only, and "speech" with the exact same wording but Tamil words in Tamil script and English words in English for Tamil narration. Example: {"caption":"Daily konjam practice panninaa, focus improve aagum.","speech":"Daily கொஞ்சம் practice பண்ணினா, focus improve ஆகும்."}',
    });
    let pair;
    try {
      pair = JSON.parse(
        answer.slice(answer.indexOf("{"), answer.lastIndexOf("}") + 1),
      );
    } catch {}
    if (
      typeof pair?.caption !== "string" ||
      !pair.caption.trim() ||
      /[\u0B80-\u0BFF]/u.test(pair.caption) ||
      typeof pair.speech !== "string" ||
      !pair.speech.trim() ||
      pair.speech.length > 2400
    )
      throw Error(
        "Sarvam could not prepare Tanglish captions. Tap Translate to retry.",
      );
    parts.push({ caption: pair.caption.trim(), speech: pair.speech.trim() });
  }
  return parts;
}
