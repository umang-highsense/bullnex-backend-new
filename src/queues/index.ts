import { exampleQueue } from "./jobs/example.queue";

// Add each queue file here; being in this list is what registers it. Queues only run when started (autoStart defaults to false).
export const queues = [exampleQueue];

export { queueManager } from "./core/queue-manager";
export { defineQueue } from "./core/define-queue";
