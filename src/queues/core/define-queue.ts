import type { JobsOptions } from "bullmq";
import { queueManager, type QueueDefinition } from "./queue-manager";

type AddOptions = JobsOptions & { jobName?: string };
export function defineQueue<TData = unknown, TResult = unknown>(def: QueueDefinition<TData, TResult>) {
  queueManager.register(def);
  const { name } = def;
  return {
    name,
    add: (data: TData, opts?: AddOptions) => queueManager.add<TData>(name, data, opts),
    start: () => queueManager.start(name),
    stop: () => queueManager.stop(name),
    pause: () => queueManager.pause(name),
    resume: () => queueManager.resume(name),
    status: () => queueManager.status(name),
    queue: () => queueManager.queue(name),
  };
}