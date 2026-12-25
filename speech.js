export function segments(text, limit = 1800) {
  const parts = [];
  let rest = text.trim();
  while (rest.length > limit) {
    const slice = rest.slice(0, limit);
    let end = Math.max(
      ...[". ", "! ", "? ", "\n", "। "].map((s) => slice.lastIndexOf(s) + 1),
    );
    if (end < limit / 2) end = slice.lastIndexOf(" ");
    if (end < 1) end = limit;
    if (/[\uD800-\uDBFF]/.test(rest[end - 1])) end--;
    parts.push(rest.slice(0, end).trim());
    rest = rest.slice(end).trimStart();
  }
  if (rest) parts.push(rest);
  return parts;
}
