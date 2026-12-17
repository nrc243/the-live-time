// @ts-expect-error Generated during opennextjs-cloudflare build
import openNextWorker from './.open-next/worker.js';

interface Env {
  CRON_SECRET?: string;
  NEXT_PUBLIC_SITE_URL?: string;
  [key: string]: unknown;
}

interface WorkerScheduledController {
  cron: string;
  scheduledTime: number;
  noRetry(): void;
}

interface WorkerExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

export default {
  fetch: openNextWorker.fetch,
  async scheduled(
    _controller: WorkerScheduledController,
    env: Env,
    ctx: WorkerExecutionContext
  ) {
    const baseUrl = env.NEXT_PUBLIC_SITE_URL || 'https://thelivetime.com';
    const request = new Request(`${baseUrl}/api/cron/sync-deals?mode=fast`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${env.CRON_SECRET ?? ''}`,
      },
    });
    ctx.waitUntil(openNextWorker.fetch(request, env, ctx));
  },
};
