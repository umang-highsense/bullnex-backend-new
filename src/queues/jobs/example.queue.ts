import { defineQueue } from "../core/define-queue";
import { now } from "../../shared/utils/timezone";

// TEST queue: a job goes through Redis every second and logs the time. Copy this file for each new queue.
export const exampleQueue = defineQueue<{}, string>({
  name: "example",
  description: "Test ticker: logs the time every second",
  autoStart: false,
  // repeat: { every: 1000 },
  process: async () => {
    const time = now().format("HH:mm:ss");
    console.log(`🕒 [example] ${time}`);
    return time;
  },
});
