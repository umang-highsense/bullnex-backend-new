import { config } from "../../config";

const TIMEOUT_MS = 15_000;
let timer: NodeJS.Timeout | null = null;

// Calls our own public /health route on a fixed interval, so a free Render instance never goes idle and sleeps.
// Runs only when a public URL is known (HEALTH_PING_URL, or RENDER_EXTERNAL_URL that Render sets itself).
export function startHealthPing() {
    const base = config.healthPing.url;
    if (!base || timer) return;
    const url = `${base.replace(/\/+$/, "")}/health`;
    console.log(`💓 [health-ping] calling ${url} every ${config.healthPing.intervalSeconds}s`);

    const ping = async () => {
        const started = Date.now();
        try {
            const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
            console.log(`💓 [health-ping] ${res.status} ${url} (${Date.now() - started} ms)`);
        } catch (err: any) {
            console.log(`⚠️  [health-ping] failed ${url}: ${err?.name === "TimeoutError" ? "timed out" : err?.message}`);
        }
    };

    timer = setInterval(ping, config.healthPing.intervalSeconds * 1000);
    timer.unref(); // never keeps the process alive on shutdown
}

export function stopHealthPing() {
    if (timer) clearInterval(timer);
    timer = null;
}
