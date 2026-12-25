import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { read } from "./storage.js";
export const isPDF = (f) =>
  f.type === "application/pdf" || /\.pdf$/i.test(f.name);
async function openPDF(blob) {
  const pdf = await import("pdfjs-dist");
  pdf.GlobalWorkerOptions.workerSrc = worker;
  // Let PDF.js request byte ranges instead of materializing the whole PDF.
  const size = 256 * 1024;
  const bytes = async (start, end) =>
    new Uint8Array(await blob.slice(start, end).arrayBuffer());
  const range = new pdf.PDFDataRangeTransport(blob.size, await bytes(0, size));
  let fail;
  const failed = new Promise((_, reject) => {
    fail = reject;
  });
  range.requestDataRange = (start, end) =>
    bytes(start, end)
      .then((data) => range.onDataRange(start, data))
      .catch(fail);
  const task = pdf.getDocument({
    range,
    rangeChunkSize: size,
    disableAutoFetch: true,
    disableStream: true,
    isEvalSupported: false,
  });
  try {
    const doc = await Promise.race([task.promise, failed]);
    return { doc, failed };
  } catch (error) {
    await task.destroy();
    throw Error(
      error.name === "PasswordException"
        ? "Unlock this PDF before importing."
        : "Could not read this PDF. Check the file and try again.",
    );
  }
}
export async function inspectPDF(file) {
  const { doc } = await openPDF(file);
  try {
    return { file, count: doc.numPages, id: crypto.randomUUID() };
  } finally {
    await doc.destroy();
  }
}
// Share a single PDF render between the page preview and OCR.
let last;
export function pageImage(bookId, page) {
  if (last?.id === page.id) return last.promise;
  const promise = renderPage(bookId, page);
  last = { id: page.id, promise };
  promise.catch(() => {
    if (last?.promise === promise) last = null;
  });
  return promise;
}
async function renderPage(bookId, page) {
  const blob = await read([bookId, "pdf", page.pdf]);
  if (!blob) throw Error("PDF is missing from device storage.");
  const { doc, failed } = await openPDF(blob);
  try {
    const source = await Promise.race([doc.getPage(page.number), failed]);
    const v = source.getViewport({ scale: 1 });
    const viewport = source.getViewport({
      scale: 1800 / Math.max(v.width, v.height),
    });
    const canvas = Object.assign(document.createElement("canvas"), {
      width: viewport.width,
      height: viewport.height,
    });
    await Promise.race([
      source.render({ canvasContext: canvas.getContext("2d"), viewport })
        .promise,
      failed,
    ]);
    return canvas.toDataURL("image/jpeg", 0.85).split(",")[1];
  } finally {
    await doc.destroy();
  }
}
export async function extract(files, status, api) {
  if (files.length > 10 || files.reduce((s, f) => s + f.size, 0) > 20971520)
    throw Error("Choose up to 10 photos totaling 20 MB.");
  const rows = [];
  for (const f of files) {
    status("Scanning photo " + (rows.length + 1));
    const im = await createImageBitmap(f),
      scale = Math.min(1, 2000 / Math.max(im.width, im.height));
    const canvas = Object.assign(document.createElement("canvas"), {
      width: im.width * scale,
      height: im.height * scale,
    });
    canvas.getContext("2d").drawImage(im, 0, 0, canvas.width, canvas.height);
    im.close();
    const image = canvas.toDataURL("image/jpeg", 0.85);
    const { ocr } = await api({ image: image.split(",")[1] });
    rows.push({ image, text: ocr, original: ocr });
  }
  return rows;
}
