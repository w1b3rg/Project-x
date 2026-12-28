import { read, write } from "./excel";
self.onmessage = async (e) => {
  try {
    const value =
      e.data instanceof ArrayBuffer ? await read(e.data) : await write(e.data);
    self.postMessage({ value });
  } catch (err) {
    self.postMessage({ error: String(err) });
  }
};
