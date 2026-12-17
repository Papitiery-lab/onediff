/**
 * Writes the server's memory use to the log every minute ("[mem] ..."), so a slow site can be explained afterwards:
 * `sudo docker compose logs --tail 200 app | grep "\[mem\]"`. Dec 2026: the site stalled with the container at 2 GB of 2.4 GB.
 * Nothing changes for visitors.
 */
export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const mb = (n: number) => Math.round(n / 1048576);
  const timer = setInterval(() => {
    const m = process.memoryUsage();
    console.log(`[mem] rss=${mb(m.rss)}MB heapUsed=${mb(m.heapUsed)}MB heapTotal=${mb(m.heapTotal)}MB external=${mb(m.external)}MB buffers=${mb(m.arrayBuffers)}MB up=${Math.round(process.uptime() / 60)}min`);
  }, 60_000);
  timer.unref();
}
