import { matMul, tensor2d, tidy } from "@tensorflow/tfjs-core";
import { encode, type Query } from "./model";
export function infer(query: Query) {
  const { input, history, targets } = encode(query);
  return tidy(() => {
    const kernel = matMul(tensor2d([input]), tensor2d(history), false, true);
    return Array.from(matMul(kernel, tensor2d(targets)).dataSync());
  });
}
