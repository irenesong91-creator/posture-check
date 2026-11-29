// 식약처 식품영양성분DB(공공데이터포털)에서 음식을 검색해 앱이 쓰기 쉬운 모양으로 돌려준다.
// 인증키는 서버 비밀값(DATA_GO_KR_KEY)으로만 보관하고 브라우저에는 내보내지 않는다.
// 공공데이터 응답이 4초쯤 걸려서, 한 번 찾은 검색어는 food_cache에 보관했다가 다음부터 바로 돌려준다.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const ENDPOINTS = [
  "https://apis.data.go.kr/1471000/FoodNtrCpntDbInfo03/getFoodNtrCpntDbInq03",
  "https://apis.data.go.kr/1471000/FoodNtrCpntDbInfo02/getFoodNtrCpntDbInq02",
];
const SB_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const admin = SB_URL && SERVICE ? createClient(SB_URL, SERVICE, { auth: { persistSession: false } }) : null;
const DAY = 86400000, KEEP_HIT = 30 * DAY, KEEP_EMPTY = 1 * DAY;

function num(v: unknown): number {
  const n = parseFloat(String(v ?? "").replace(/,/g, ""));
  return isFinite(n) ? n : 0;
}
// "250mL", "100 g" 같은 표기에서 숫자와 단위를 꺼낸다
function amount(v: unknown): { n: number; unit: string } | null {
  const m = /([\d.,]+)\s*(g|ml|mL|ML|㎖|㎎)?/.exec(String(v ?? ""));
  if (!m) return null;
  const n = num(m[1]);
  if (!n) return null;
  const u = (m[2] || "g").toLowerCase().replace("㎖", "ml").replace("㎎", "g");
  return { n, unit: u === "ml" ? "mL" : "g" };
}
const r1 = (n: number) => Math.round(n * 10) / 10;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  // 로그인한 사용자만 (서명은 플랫폼이 이미 검증했고, 여기서는 역할만 확인)
  try {
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    if (payload.role !== "authenticated") return json({ error: "login_required" }, 401);
  } catch (_e) {
    return json({ error: "login_required" }, 401);
  }

  const key = (Deno.env.get("DATA_GO_KR_KEY") || "").trim();
  if (!key) return json({ error: "no_key", items: [] });

  let q = "";
  try { q = String((await req.json()).q || "").trim().slice(0, 40); } catch (_e) { /* 빈 요청 */ }
  if (q.length < 2) return json({ items: [] });

  // 보관해 둔 결과가 있으면 바로 돌려준다
  const ck = q.toLowerCase().replace(/\s+/g, " ");
  if (admin) {
    try {
      const { data: hit } = await admin.from("food_cache").select("items,fetched_at").eq("q", ck).maybeSingle();
      if (hit && Array.isArray(hit.items)) {
        const age = Date.now() - new Date(hit.fetched_at).getTime();
        if (age < (hit.items.length ? KEEP_HIT : KEEP_EMPTY)) return json({ items: hit.items, cached: true });
      }
    } catch (_e) { /* 보관함을 못 읽어도 검색은 계속한다 */ }
  }

  const serviceKey = key.includes("%") ? key : encodeURIComponent(key);
  let lastError = "";
  for (const base of ENDPOINTS) {
    const url = `${base}?serviceKey=${serviceKey}&type=json&pageNo=1&numOfRows=40&FOOD_NM_KR=${encodeURIComponent(q)}`;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      const text = await res.text();
      let data: any;
      try { data = JSON.parse(text); } catch (_e) { lastError = `not_json:${res.status}:${text.slice(0, 120)}`; continue; }
      const root = data.response ?? data;
      const code = String(root?.header?.resultCode ?? "");
      if (code && code !== "00") { lastError = `api:${code}:${root?.header?.resultMsg ?? ""}`; continue; }
      let rows: any = root?.body?.items ?? [];
      if (rows && !Array.isArray(rows)) rows = rows.item ?? [];
      if (!Array.isArray(rows)) rows = [rows];

      const items = rows.map((r: any) => {
        // 영양성분 값은 기준량(보통 100g/100mL)당. 제품 총중량이 있으면 제품 1개 기준으로 환산한다.
        const base = amount(r.SERVING_SIZE) ?? { n: 100, unit: "g" };
        const whole = amount(r.Z10500);
        const scaled = !!whole && whole.n > 0 && whole.n <= 2000 && whole.n !== base.n;
        const factor = scaled ? whole!.n / base.n : 1;
        return {
          name: String(r.FOOD_NM_KR ?? "").trim(),
          maker: String(r.MAKER_NM ?? "").trim(),
          unit: scaled ? `1개(${whole!.n}${whole!.unit})` : `${base.n}${base.unit}`,
          // 아래 영양성분이 몇 g(mL) 기준인지. 앱에서 g 단위로 양을 고를 때 쓴다.
          baseAmt: scaled ? whole!.n : base.n,
          baseUnit: scaled ? whole!.unit : base.unit,
          whole: scaled,
          kcal: Math.round(num(r.AMT_NUM1) * factor),
          prot: r1(num(r.AMT_NUM3) * factor),
          fat: r1(num(r.AMT_NUM4) * factor),
          carb: r1(num(r.AMT_NUM6) * factor),
        };
      }).filter((x: any) => x.name && (x.kcal > 0 || x.carb > 0 || x.prot > 0 || x.fat > 0));
      if (admin) {
        try { await admin.from("food_cache").upsert({ q: ck, items, fetched_at: new Date().toISOString() }, { onConflict: "q" }); } catch (_e) { /* 보관 실패는 무시 */ }
      }
      return json({ items, total: num(root?.body?.totalCount) });
    } catch (e) {
      lastError = `fetch:${(e as Error).message}`;
    }
  }
  console.log("food-search failed", lastError);
  return json({ error: "upstream", detail: lastError.slice(0, 200), items: [] });
});
