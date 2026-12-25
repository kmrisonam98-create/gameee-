import type { Engine } from "./model";
export function opponentWorker(): (Engine & { close: () => void }) | undefined {
  try {
    const worker = new Worker(new URL("./brain.worker.ts", import.meta.url), {
      type: "module",
      name: "KhelPopRivals",
    });
    let ready = false,
      busy = false,
      closed = false;
    let result: { tick: number; scores: number[] } | undefined;
    const close = () => {
      closed = true;
      worker.terminate();
    };
    worker.onerror = close;
    worker.onmessageerror = close;
    worker.onmessage = ({ data }) => {
      if (data.ready) {
        ready = true;
        return;
      }
      busy = false;
      result = data;
    };
    return {
      close,
      send(q) {
        if (!ready || busy || closed) return;
        try {
          busy = true;
          worker.postMessage(q);
        } catch {
          close();
        }
      },
      read(tick) {
        return result?.tick === tick ? result.scores : undefined;
      },
    };
  } catch {
    return undefined;
  }
}
