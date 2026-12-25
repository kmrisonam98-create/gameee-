import { registerKernel, setBackend, memory } from "@tensorflow/tfjs-core";
import "@tensorflow/tfjs-backend-cpu/dist/base";
import { batchMatMulConfig } from "@tensorflow/tfjs-backend-cpu/dist/kernels/BatchMatMul";
import { reshapeConfig } from "@tensorflow/tfjs-backend-cpu/dist/kernels/Reshape";
import { infer } from "./tensor";
import type { Query } from "./model";
registerKernel(batchMatMulConfig);
registerKernel(reshapeConfig);
self.onmessage = (e: MessageEvent<Query>) => {
  const start = performance.now();
  const scores = infer(e.data);
  self.postMessage({
    tick: e.data.tick,
    scores,
    ms: performance.now() - start,
    tensors: memory().numTensors,
  });
};
setBackend("cpu").then(() => self.postMessage({ ready: true }));
