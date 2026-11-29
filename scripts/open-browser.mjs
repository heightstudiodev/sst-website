// Opens the site and the API in the default browser once each one answers.
// Started by `npm run dev` next to the two servers. Set BROWSER=none to skip.
import { spawn } from 'node:child_process';

const targets = [
  { name: 'web', url: 'http://localhost:3000' },
  { name: 'api', url: 'http://localhost:3001/health' },
];
const GIVE_UP_AFTER_MS = 120_000;
const RETRY_EVERY_MS = 1_000;

// Any HTTP response means the server is listening, even an error page.
async function answers(url) {
  try {
    await fetch(url, { signal: AbortSignal.timeout(10_000) });
    return true;
  } catch {
    return false;
  }
}

async function waitFor(url) {
  const deadline = Date.now() + GIVE_UP_AFTER_MS;
  while (Date.now() < deadline) {
    if (await answers(url)) return true;
    await new Promise((resolve) => setTimeout(resolve, RETRY_EVERY_MS));
  }
  return false;
}

function openInBrowser(url) {
  const [command, args] =
    process.platform === 'win32'
      ? ['cmd', ['/c', 'start', '', url]] // '' is the window title `start` expects
      : process.platform === 'darwin'
        ? ['open', [url]]
        : ['xdg-open', [url]];
  spawn(command, args, { stdio: 'ignore', detached: true, windowsHide: true }).unref();
}

if (process.env.BROWSER === 'none') {
  console.log('BROWSER=none : ouverture du navigateur désactivée.');
} else {
  await Promise.all(
    targets.map(async ({ name, url }) => {
      if (await waitFor(url)) {
        console.log(`${name} prêt, ouverture de ${url}`);
        openInBrowser(url);
      } else {
        console.log(`${name} ne répond pas après ${GIVE_UP_AFTER_MS / 1000} s, pas d'ouverture.`);
      }
    }),
  );
}
