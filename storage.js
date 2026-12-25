// Composite keys group each book's files and generated content for deletion.
const database = new Promise((resolve, reject) => {
  const request = indexedDB.open("readme-library", 1);
  request.onupgradeneeded = () => request.result.createObjectStore("library");
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});
async function transaction(mode, action) {
  const db = await database;
  return new Promise((resolve, reject) => {
    const tx = db.transaction("library", mode);
    const result = action(tx.objectStore("library"));
    tx.oncomplete = () => resolve(result?.result);
    tx.onabort = () =>
      reject(
        tx.error || Error("Could not save changes. Check available storage."),
      );
  });
}
export const read = (key) => transaction("readonly", (s) => s.get(key));
export const write = (key, value) =>
  transaction("readwrite", (s) => s.put(value, key));
export const saveLibrary = (data) => write("state", data);
export async function loadLibrary() {
  const state = await read("state");
  if (state) return state;
  const old = localStorage.getItem("reader");
  if (old) {
    const data = JSON.parse(old);
    await saveLibrary(data);
    localStorage.removeItem("reader");
    return data;
  }
}
const inFlight = new Map();
const removed = new Set();
export function forget(id) {
  removed.add(id);
  return transaction("readwrite", (s) =>
    s.delete(IDBKeyRange.bound([id], [id, []])),
  );
}
export function cached(key, load) {
  const k = JSON.stringify(key);
  if (inFlight.has(k)) return inFlight.get(k);
  const pending = (async () => {
    const value = await read(key);
    if (value !== undefined) return value;
    const data = await load();
    if (!removed.has(key[0])) await write(key, data);
    return data;
  })().finally(() => inFlight.delete(k));
  inFlight.set(k, pending);
  return pending;
}
