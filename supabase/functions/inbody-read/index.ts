// 인바디 결과지 사진에서 수치를 읽는다. 읽은 값은 화면의 입력칸을 채우는 데만 쓰고, 저장은 사람이 확인한 뒤에 한다.
import { createClient } from "npm:@supabase/supabase-js@2";

const SB_URL = Deno.env.get("SUPABASE_URL") ?? "";
const ANON = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const KEY = Deno.env.get("ANTHROPIC_API_KEY") ?? "";
const MODEL = Deno.env.get("INBODY_MODEL") ?? "claude-haiku-5-5";
// 사용량 기록: 부를 때마다 토큰 수와 어림 비용을 남겨, 남은 크레딧이 줄면 트레이너에게 알릴 수 있게 한다.
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const admin = SB_URL && SERVICE ? createClient(SB_URL, SERVICE, { auth: { persistSession: false } }) : null;
const PRICE: Record<string, [number, number]> = { "claude-haiku-5-5": [0.10, 0.50], "claude-sonnet-5-5": [2, 10] };   // 100만 토큰당 달러 [입력, 출력]
async function record(fn: string, model: string, usage: { input_tokens?: number; output_tokens?: number } | undefined, uid: string) {
  if (!admin) return;
  const i = usage?.input_tokens ?? 0, o = usage?.output_tokens ?? 0, p = PRICE[model] ?? [2, 10];
  try { await admin.rpc("ai_record", { p_fn: fn, p_model: model, p_in: i, p_out: o, p_cost: (i * p[0] + o * p[1]) / 1e6, p_user: uid }); } catch (_e) { /* 기록 실패는 무시 */ }
}
async function markEmpty(status: number, text: string) {
  if (!admin || !(status === 400 || status === 402 || status === 403) || !/credit|billing|balance/i.test(text)) return;
  try { await admin.rpc("ai_mark_empty"); } catch (_e) { /* 무시 */ }
}
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const num = { type: ["number", "null"] };
const tool = {
  name: "record_inbody",
  description: "Record the values printed on an InBody body-composition result sheet.",
  input_schema: {
    type: "object",
    properties: {
      is_inbody_sheet: { type: "boolean", description: "true only if the photo shows a body-composition result sheet" },
      measured_on: { type: ["string", "null"], description: "test date printed on the sheet as YYYY-MM-DD" },
      weight: { ...num, description: "체중 Weight, kg" },
      smm: { ...num, description: "골격근량 Skeletal Muscle Mass (SMM), kg" },
      fat_mass: { ...num, description: "체지방량 Body Fat Mass, kg" },
      fat_pct: { ...num, description: "체지방률 Percent Body Fat (PBF), %" },
      bmi: { ...num, description: "BMI, kg/m2" },
      bmr: { ...num, description: "기초대사량 Basal Metabolic Rate, kcal" },
      score: { ...num, description: "인바디 점수 InBody Score, points out of 100" },
    },
    required: ["is_inbody_sheet", "measured_on", "weight", "smm", "fat_mass", "fat_pct", "bmi", "bmr", "score"],
  },
};
const PROMPT = "This is a photo of an InBody (body composition analyzer) result sheet, usually in Korean. " +
  "Read the measured values of this test and record them with the tool. Use the measured value of each item, not the normal range, " +
  "the target or control values, and not values from the history section of earlier tests. " +
  "If a value is missing, cut off or not clearly legible, record null for it. Never guess.";

// 터무니없는 값은 버린다
const RANGE: Record<string, [number, number]> = {
  weight: [20, 300], smm: [5, 100], fat_mass: [1, 200], fat_pct: [2, 75], bmi: [8, 80], bmr: [500, 4000], score: [10, 100],
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  try {
    if (!KEY) return json({ error: "not_configured" });
    const user = createClient(SB_URL, ANON, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } }, auth: { persistSession: false } });
    const { data: who } = await user.auth.getUser();
    if (!who?.user?.id) return json({ error: "sign in required" }, 401);
    const uid = who.user.id;
    // 회원 폴더가 있는 사람(회원 본인 또는 담당 트레이너)만 쓸 수 있다
    const { data: mine } = await user.from("members").select("id,user_id,ended_at").limit(50);
    if (!mine || !mine.length) return json({ error: "no access" }, 403);
    // 만료 회원 본인은 쓸 수 없다 (담당 트레이너가 대신 입력할 때는 쓸 수 있다)
    if (mine.every((m) => m.user_id === uid && m.ended_at)) return json({ error: "ended" }, 403);

    const body = await req.json().catch(() => ({}));
    const image = String(body.image ?? "");
    if (!/^[A-Za-z0-9+/=]+$/.test(image) || image.length < 2000 || image.length > 4_000_000) return json({ error: "image" }, 400);

    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: MODEL, max_tokens: 500, tools: [tool], tool_choice: { type: "tool", name: "record_inbody" },
        messages: [{ role: "user", content: [
          { type: "image", source: { type: "base64", media_type: "image/jpeg", data: image } },
          { type: "text", text: PROMPT },
        ] }],
      }),
    });
    if (!r.ok) {
      const text = (await r.text()).slice(0, 300);
      console.error("anthropic", r.status, text);
      await markEmpty(r.status, text);
      return json({ error: r.status === 401 ? "bad_key" : r.status === 400 || r.status === 402 || r.status === 403 ? "billing_or_request" : "upstream" });
    }
    const out = await r.json();
    await record("inbody-read", MODEL, out.usage, uid);
    const v = (out.content ?? []).find((c: { type: string }) => c.type === "tool_use")?.input ?? null;
    if (!v) return json({ error: "unreadable" });
    if (v.is_inbody_sheet === false) return json({ error: "not_inbody" });
    const values: Record<string, number | string | null> = {};
    for (const k of Object.keys(RANGE)) {
      const n = typeof v[k] === "number" && isFinite(v[k]) ? v[k] : null;
      values[k] = n !== null && n >= RANGE[k][0] && n <= RANGE[k][1] ? n : null;
    }
    values.measured_on = typeof v.measured_on === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v.measured_on) ? v.measured_on : null;
    return json({ values });
  } catch (e) {
    console.error("inbody-read error", (e as Error).message);
    return json({ error: "failed" }, 500);
  }
});
