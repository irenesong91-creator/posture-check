// 오늘의 스몰토크: 주제별 오늘 기사 제목을 가져온다. 제목 · 언론사 · 링크 · 시각만 돌려주고 본문은 다루지 않는다.
// NAVER_CLIENT_ID / NAVER_CLIENT_SECRET (NAVER API HUB에서 발급) 이 있으면 네이버 뉴스 검색(언론사 기사로 바로 가는 링크)을 쓰고, 없으면 Google 뉴스 RSS를 쓴다.
import { createClient } from "npm:@supabase/supabase-js@2";

const SB_URL = Deno.env.get("SUPABASE_URL") ?? "";
const ANON = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const NID = Deno.env.get("NAVER_CLIENT_ID") ?? "";
const NSEC = Deno.env.get("NAVER_CLIENT_SECRET") ?? "";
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

const PRESS: Record<string, string> = {
  "yna.co.kr": "연합뉴스", "chosun.com": "조선일보", "joongang.co.kr": "중앙일보", "donga.com": "동아일보", "hani.co.kr": "한겨레", "khan.co.kr": "경향신문",
  "mk.co.kr": "매일경제", "hankyung.com": "한국경제", "sedaily.com": "서울경제", "mt.co.kr": "머니투데이", "edaily.co.kr": "이데일리", "newsis.com": "뉴시스",
  "news1.kr": "뉴스1", "sbs.co.kr": "SBS", "kbs.co.kr": "KBS", "imbc.com": "MBC", "jtbc.co.kr": "JTBC", "ytn.co.kr": "YTN", "nocutnews.co.kr": "노컷뉴스",
  "hankookilbo.com": "한국일보", "seoul.co.kr": "서울신문", "segye.com": "세계일보", "kmib.co.kr": "국민일보", "heraldcorp.com": "헤럴드경제", "asiae.co.kr": "아시아경제",
  "fnnews.com": "파이낸셜뉴스", "etnews.com": "전자신문", "zdnet.co.kr": "지디넷코리아", "osen.co.kr": "OSEN", "xportsnews.com": "엑스포츠뉴스", "starnewskorea.com": "스타뉴스",
};
function press(link: string): string {
  try {
    const h = new URL(link).hostname.replace(/^(www|news|m|biz|sports|star|view|n)\./, "");
    for (const k in PRESS) if (h === k || h.endsWith("." + k)) return PRESS[k];
    return h.slice(0, 30);
  } catch (_e) { return ""; }
}
const norm = (t: string) => t.replace(/[^0-9A-Za-z가-힣]/g, "");

// 네이버 뉴스 검색: 관련도순으로 받아 최근 이틀 기사만 남긴다. 링크는 언론사 원문 주소.
async function naver(q: string, n: number): Promise<Item[]> {
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 5000);
  try {
    const r = await fetch("https://naverapihub.apigw.ntruss.com/search/v1/news?display=" + n + "&sort=sim&query=" + encodeURIComponent(q),
      { signal: ctl.signal, headers: { "X-NCP-APIGW-API-KEY-ID": NID, "X-NCP-APIGW-API-KEY": NSEC } });
    if (!r.ok) { console.error("naver status", r.status, (await r.text()).slice(0, 200)); return []; }
    const body = await r.json();
    const out: Item[] = [];
    for (const x of Array.isArray(body.items) ? body.items : []) {
      const link = String(x.originallink || x.link || "");
      const title = decode(String(x.title ?? "").replace(/<\/?b>/g, "")), t = Date.parse(String(x.pubDate ?? ""));
      if (!title || !/^https?:\/\/[^\s"'<>]+$/.test(link) || !isFinite(t)) continue;
      out.push({ title: title.slice(0, 120), source: press(link), link, at: new Date(t).toISOString() });
    }
    return out;
  } catch (_e) { return []; } finally { clearTimeout(timer); }
}

// 주요 뉴스는 Google 뉴스 순서를 쓰되, 같은 기사를 네이버에서 찾으면 바로 열리는 원문 링크로 바꾼다.
async function direct(x: Item): Promise<Item> {
  const hits = await naver(x.title, 3), key = norm(x.title).slice(0, 10);
  const hit = hits.find((h) => key.length >= 6 && norm(h.title).includes(key));
  return hit ? { ...x, link: hit.link, source: x.source || hit.source } : x;
}

async function topic(admin: ReturnType<typeof createClient>, name: string): Promise<{ topic: string; items: Item[] }> {
  const key = (NID ? "v2n:" : "v2g:") + name.toLowerCase();
  const { data: hit } = await admin.from("news_cache").select("items,fetched_at").eq("key", key).maybeSingle();
  if (hit && Date.now() - Date.parse(hit.fetched_at) < TTL_MS) return { topic: name, items: hit.items as Item[] };
  let items: Item[] = [];
  if (name === TOP) {
    items = (await feed(null, "")).slice(0, 6);                               // Google 뉴스가 정한 주요 기사 순서 그대로
    if (NID) items = await Promise.all(items.map(direct));
  } else if (NID) {
    const all = await naver(name, 30), recent = all.filter((x) => Date.now() - Date.parse(x.at) < 48 * 3600 * 1000);
    items = recent.length >= 3 ? recent : all;                                 // 관련도순 그대로, 최근 기사가 적으면 넓힌다
  }
  if (name !== TOP && !items.length) {
    items = await feed(name, "1d");                                            // 검색 결과 순서(관련도) 그대로 둔다
    if (items.length < 3) items = await feed(name, "7d");
  }
  const seen = new Set<string>();
  items = items.filter((x) => !seen.has(x.title) && !!seen.add(x.title)).slice(0, 6);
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
    return json({ topics, direct: !!NID });
  } catch (e) {
    console.error("smalltalk error", (e as Error).message);
    return json({ error: "failed" }, 500);
  }
});
