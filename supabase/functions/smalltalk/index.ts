// 오늘은 스몰토크: 주제별 오늘 기사 제목을 Google 뉴스 RSS에서 가져온다. 제목 · 언론사 · 링크 · 시각만 돌려주고 본문은 다루지 않는다.
import { createClient } from "npm:@supabase/supabase-js@2";

const SB_URL = Deno.env.get("SUPABASE_URL") ?? "";
const ANON = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const TTL_MS = 30 * 60 * 1000;                 // 같은 주제는 30분 동안 다시 가져오지 않는다
const TOP = "주요 뉴스";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

type Item = { title: string; source: string; link: string; at: string };
const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s: string) => s.replace(/<!\[CDATA\[|\]\]>/g, "")
  .replace(/&#(\d+);/g, (_m, n) => String.fromCodePoint(Number(n)))
  .replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (_m, k) => ENT[k]).trim();
const pickTag = (block: string, tag: string) => {
  const a = block.indexOf("<" + tag), b = block.indexOf("</" + tag + ">");
  if (a < 0 || b < 0) return "";
  return decode(block.slice(block.indexOf(">", a) + 1, b));
};

function parse(xml: string): Item[] {
  const out: Item[] = [];
  for (const part of xml.split("<item>").slice(1)) {
    const block = part.split("</item>")[0];
    const source = pickTag(block, "source").slice(0, 30);
    let title = pickTag(block, "title");
    if (source && title.endsWith(" - " + source)) title = title.slice(0, -(source.length + 3));
    const link = pickTag(block, "link");
    const t = Date.parse(pickTag(block, "pubDate"));
    if (!title || !link.startsWith("https://news.google.com/") || !isFinite(t)) continue;
    out.push({ title: title.slice(0, 120), source, link, at: new Date(t).toISOString() });
  }
  return out;
}

async function feed(q: string | null, when: string): Promise<Item[]> {
  const url = q === null ? "https://news.google.com/rss?hl=ko&gl=KR&ceid=KR:ko"
    : "https://news.google.com/rss/search?q=" + encodeURIComponent(q + " when:" + when) + "&hl=ko&gl=KR&ceid=KR:ko";
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 7000);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { "User-Agent": "Mozilla/5.0 (compatible; HH-smalltalk/1.0)" } });
    if (!r.ok) return [];
    return parse(await r.text());
  } catch (_e) { return []; } finally { clearTimeout(timer); }
}

async function topic(admin: ReturnType<typeof createClient>, name: string): Promise<{ topic: string; items: Item[] }> {
  const key = "v1:" + name.toLowerCase();
  const { data: hit } = await admin.from("news_cache").select("items,fetched_at").eq("key", key).maybeSingle();
  if (hit && Date.now() - Date.parse(hit.fetched_at) < TTL_MS) return { topic: name, items: hit.items as Item[] };
  let items = name === TOP ? await feed(null, "") : await feed(name, "1d");
  if (name !== TOP && items.length < 3) items = await feed(name, "7d");       // 오늘 기사가 적으면 이번 주로 넓힌다
  const seen = new Set<string>();
  items = items.sort((a, b) => (name === TOP ? 0 : b.at.localeCompare(a.at)))
    .filter((x) => !seen.has(x.title) && !!seen.add(x.title)).slice(0, 6);
  if (items.length) await admin.from("news_cache").upsert({ key, items, fetched_at: new Date().toISOString() }, { onConflict: "key" });
  else if (hit) return { topic: name, items: hit.items as Item[] };            // 가져오지 못하면 지난 것을 보여준다
  return { topic: name, items };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  try {
    if (!SB_URL || !ANON || !SERVICE) return json({ error: "server not configured" }, 500);
    const user = createClient(SB_URL, ANON, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } }, auth: { persistSession: false } });
    const { data: who } = await user.auth.getUser();
    if (!who?.user?.id) return json({ error: "sign in required" }, 401);
    const { data: allowed } = await user.rpc("trainer_allowed");                 // 관리자와 초대받은 트레이너만
    if (allowed !== true) return json({ error: "no access" }, 403);

    const body = await req.json().catch(() => ({}));
    const names: string[] = [];
    for (const raw of Array.isArray(body.topics) ? body.topics.slice(0, 8) : []) {
      const n = String(raw ?? "").replace(/[\u0000-\u001f<>"'&]/g, " ").replace(/\s+/g, " ").trim().slice(0, 20);
      if (n && !names.includes(n)) names.push(n);
    }
    if (!names.length) return json({ topics: [] });
    const admin = createClient(SB_URL, SERVICE, { auth: { persistSession: false } });
    const topics = await Promise.all(names.map((n) => topic(admin, n)));
    return json({ topics });
  } catch (e) {
    console.error("smalltalk error", (e as Error).message);
    return json({ error: "failed" }, 500);
  }
});
