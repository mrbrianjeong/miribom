// One-off: fetch KASI getLunCalInfo (data.go.kr 15012679) month by month and
// compress it into a lunar-month table. Run:
//   bun --env-file=.env.local scripts/kasi/fetch-lunar.ts <cacheDir>
// Raw monthly responses are cached in <cacheDir> so the run can resume.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const key = process.env.KASI_SERVICE_KEY;
if (!key) throw new Error("KASI_SERVICE_KEY missing");
const cacheDir = process.argv[2];
if (!cacheDir) throw new Error("usage: fetch-lunar.ts <cacheDir>");
mkdirSync(cacheDir, { recursive: true });

const START = { y: 1919, m: 12 };
const END = { y: 2030, m: 12 };

type Item = {
  lunYear: number; lunMonth: number; lunDay: number; lunLeapmonth: string; lunNday: number;
  lunIljin: string; solYear: number | string; solMonth: number | string; solDay: number | string; solJd: number;
};

async function fetchMonth(y: number, m: number): Promise<Item[]> {
  const file = join(cacheDir, `${y}-${String(m).padStart(2, "0")}.json`);
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  const url = `http://apis.data.go.kr/B090041/openapi/service/LrsrCldInfoService/getLunCalInfo?solYear=${y}&solMonth=${String(m).padStart(2, "0")}&numOfRows=40&_type=json&serviceKey=${key}`;
  for (let attempt = 0; attempt < 8; attempt++) {
    try {
      const res = await fetch(url);
      const body = await res.json();
      if (body?.response?.header?.resultCode !== "00") throw new Error(JSON.stringify(body).slice(0, 200));
      const raw = body.response.body.items.item;
      const items: Item[] = Array.isArray(raw) ? raw : [raw];
      writeFileSync(file, JSON.stringify(items));
      return items;
    } catch (e) {
      console.error(`retry ${y}-${m}:`, String(e).slice(0, 200));
      await new Promise((r) => setTimeout(r, 3000 * (attempt + 1)));
    }
  }
  throw new Error(`failed ${y}-${m}`);
}

const months: { y: number; m: number }[] = [];
for (let y = START.y, m = START.m; y < END.y || (y === END.y && m <= END.m); m === 12 ? ((y += 1), (m = 1)) : (m += 1)) {
  months.push({ y, m });
}
const results: Item[][] = new Array(months.length);
let next = 0;
await Promise.all(
  Array.from({ length: 1 }, async () => {
    while (next < months.length) {
      const i = next++;
      results[i] = await fetchMonth(months[i].y, months[i].m);
      await new Promise((r) => setTimeout(r, 150));
      if (i % 100 === 0) console.log(`fetched ${months[i].y}-${months[i].m}`);
    }
  }),
);
const days = results.flat().sort((a, b) => a.solJd - b.solJd);
console.log(`days: ${days.length}, jd ${days[0].solJd}..${days[days.length - 1].solJd}`);
writeFileSync(join(cacheDir, "all-days.json"), JSON.stringify(days));
