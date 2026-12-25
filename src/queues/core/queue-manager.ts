import { Queue, Worker, type ConnectionOptions, type Job, type JobsOptions, type WorkerOptions } from "bullmq";
import { config } from "../../config";
import { logRedisError, redisOptions } from "../../shared/redis/redis";

export interface QueueDefinition<TData = any, TResult = any> {
  name: string;
  description?: string;
  process: (job: Job<TData, TResult>) => Promise<TResult>;
  concurrency?: number;
  autoStart?: boolean;
  jobOptions?: JobsOptions;
  repeat?: { every: number; data?: TData };
  workerOptions?: Omit<WorkerOptions, "connection" | "prefix" | "concurrency" | "autorun">;
}

export type WorkerState = "running" | "stopped";

export interface QueueStatus {
  name: string;
  description: string | null;
  worker: WorkerState;
  paused: boolean | null;
  counts: Record<string, number> | null;
}

interface Entry {
  def: QueueDefinition;
  queue?: Queue;
  worker?: Worker | undefined;
}

const DEFAULT_JOB_OPTIONS: JobsOptions = {
  removeOnComplete: { count: 1000 },
  removeOnFail: { count: 5000 },
};

const STATUS_TIMEOUT_MS = 3_000;

// BullMQ creates and closes its own connections from these settings (never share a client with it).
const bullConnection = (extra: Partial<ConnectionOptions> = {}): ConnectionOptions =>
  ({ ...redisOptions(), ...extra }) as ConnectionOptions;

const withTimeout = <T>(p: Promise<T>, ms: number) =>
  Promise.race([p, new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), ms))]);

class QueueManager {
  private entries = new Map<string, Entry>();

  register(def: QueueDefinition) {
    if (this.entries.has(def.name)) throw new Error(`Queue "${def.name}" is defined twice`);
    this.entries.set(def.name, { def });
  }

  names(): string[] {
    return [...this.entries.keys()];
  }

  has(name: string): boolean {
    return this.entries.has(name);
  }

  private entry(name: string): Entry {
    const e = this.entries.get(name);
    if (!e) throw new Error(`Queue "${name}" not found`);
    return e;
  }

  queue(name: string): Queue {
    const e = this.entry(name);
    if (!e.queue) {
      e.queue = new Queue(name, {
        connection: bullConnection(),
        prefix: config.queue.prefix,
        defaultJobOptions: { ...DEFAULT_JOB_OPTIONS, ...e.def.jobOptions },
      });
      e.queue.on("error", logRedisError(`queue:${name}`));
    }
    return e.queue;
  }

  async add<TData>(name: string, data: TData, opts: JobsOptions & { jobName?: string } = {}): Promise<Job<TData>> {
    const { jobName, ...jobOpts } = opts;
    return this.queue(name).add(jobName ?? name, data, jobOpts);
  }

  async start(name: string): Promise<QueueStatus> {
    const e = this.entry(name);
    if (e.worker) return this.status(name);
    const { def } = e;
    if (def.repeat) {
      // Repeating job lives in Redis: the next run is created after each run, so nothing piles up while stopped.
      await this.queue(name).upsertJobScheduler(`${name}:repeat`, { every: def.repeat.every }, { name, data: def.repeat.data ?? {} });
    }
    // maxRetriesPerRequest: null is required by BullMQ workers.
    e.worker = new Worker(name, def.process, {
      ...def.workerOptions,
      connection: bullConnection({ maxRetriesPerRequest: null }),
      prefix: config.queue.prefix,
      concurrency: def.concurrency ?? 1,
    });
    e.worker.on("failed", (job, err) => {
      const tries = `attempt ${job?.attemptsMade ?? "?"}/${job?.opts.attempts ?? 1}`;
      console.log(`❌ Queue [${name}] job ${job?.id ?? "?"} failed (${tries}): ${err?.message}`);
    });
    e.worker.on("error", logRedisError(`worker:${name}`));
    console.log(`▶️  Queue [${name}] worker started`);
    return this.status(name);
  }

  // Stops this server's worker after its running jobs finish; new jobs keep waiting in the queue.
  async stop(name: string): Promise<QueueStatus> {
    const e = this.entry(name);
    if (e.worker) {
      const worker = e.worker;
      e.worker = undefined;
      await worker.close();
      console.log(`⏹️  Queue [${name}] worker stopped`);
    }
    return this.status(name);
  }

  // Pauses the queue for EVERY server; stored in Redis, so it stays paused after a restart until resume().
  async pause(name: string): Promise<QueueStatus> {
    await this.queue(name).pause();
    console.log(`⏸️  Queue [${name}] paused`);
    return this.status(name);
  }

  async resume(name: string): Promise<QueueStatus> {
    await this.queue(name).resume();
    console.log(`⏯️  Queue [${name}] resumed`);
    return this.status(name);
  }

  async status(name: string): Promise<QueueStatus> {
    const e = this.entry(name);
    const base = { name, description: e.def.description ?? null, worker: (e.worker ? "running" : "stopped") as WorkerState };
    try {
      const queue = this.queue(name);
      const [paused, counts] = await withTimeout(
        Promise.all([queue.isPaused(), queue.getJobCounts("waiting", "active", "delayed", "completed", "failed", "paused")]),
        STATUS_TIMEOUT_MS
      );
      return { ...base, paused, counts };
    } catch {
      return { ...base, paused: null, counts: null };
    }
  }

  async startAll({ autoStartOnly = false } = {}): Promise<QueueStatus[]> {
    const names = this.names().filter((n) => !autoStartOnly || this.entry(n).def.autoStart === true);
    for (const n of names) await this.start(n);
    return this.statusAll();
  }

  async stopAll(): Promise<QueueStatus[]> {
    await Promise.all(this.names().map((n) => this.stop(n)));
    return this.statusAll();
  }

  async pauseAll(): Promise<QueueStatus[]> {
    await Promise.all(this.names().map((n) => this.pause(n)));
    return this.statusAll();
  }

  async resumeAll(): Promise<QueueStatus[]> {
    await Promise.all(this.names().map((n) => this.resume(n)));
    return this.statusAll();
  }

  async statusAll(): Promise<QueueStatus[]> {
    return Promise.all(this.names().map((n) => this.status(n)));
  }

  async closeAll() {
    await Promise.all(this.names().map((n) => this.stop(n)));
    await Promise.all([...this.entries.values()].map((e) => e.queue?.close()));
  }
}

export const queueManager = new QueueManager();
