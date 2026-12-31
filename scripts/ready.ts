// Part of "npm run dev": waits until every server answers, then says where to look.
import { setTimeout as sleep } from 'node:timers/promises';

const servers = {
  'Landing page': 'http://localhost:3000',
  'Shopper app': 'http://localhost:8081',
  'Pharmacy portal': 'http://localhost:3000/portal/sign-in',
  API: 'http://localhost:4000/api/cities',
};

async function answers(url: string): Promise<boolean> {
  try {
    return (await fetch(url)).ok;
  } catch {
    return false;
  }
}

await Promise.all(
  Object.values(servers).map(async (url) => {
    while (!(await answers(url))) await sleep(500);
  }),
);

console.log('\nEverything is running. Press Ctrl+C to stop.\n');
for (const [name, url] of Object.entries(servers)) console.log(`  ${name.padEnd(16)} ${url}`);
console.log('\nThe shopper app takes up to a minute to build the first time you open it.\n');
