import { transferables } from "./world/arrays";
import { buildWorld } from "./world/build";

/** Builds the world off the main thread and hands the arrays back without copying them. */
self.onmessage = (event: MessageEvent<{ low: boolean }>) => {
  const data = buildWorld(event.data.low);
  (self as unknown as Worker).postMessage(data, transferables(data));
};
