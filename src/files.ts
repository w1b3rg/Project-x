import { ui } from "./locales";
import type { Plan } from "./model";
function processFile<T>(data: Plan | ArrayBuffer) {
  return new Promise<T>((resolve, reject) => {
    const worker = new Worker(new URL("./worker.ts", import.meta.url), {
      type: "module",
    });
    const timeout = setTimeout(
      () => finish(ui.tidsgränsenFörExcelÖverskreds),
      60000,
    );
    function finish(error?: string, value?: T) {
      clearTimeout(timeout);
      worker.terminate();
      if (error) reject(new Error(error));
      else resolve(value!);
    }
    worker.onmessage = (e) => finish(e.data.error, e.data.value);
    worker.onerror = () => finish(ui.kundeInteBehandlaExcelFilen);
    worker.postMessage(data);
  });
}
export const loadWorkbook = (data: ArrayBuffer) => processFile<Plan>(data);
export const exportWorkbook = (data: Plan) => processFile<ArrayBuffer>(data);
