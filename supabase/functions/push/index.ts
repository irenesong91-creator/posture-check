// 알림 보내기. 기록을 저장한 사람이 부르면, 그 회원 폴더의 상대방(회원 ↔ 담당 트레이너) 기기로 알림을 보낸다.
// 문구는 서버에서 정한 것만 쓰므로 임의의 내용을 보낼 수 없다.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const SB_URL = Deno.env.get("SUPABASE_URL") ?? "";
const ANON = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const SITE = "https://irenesong91-creator.github.io/posture-check/";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

// kind → [회원이 올렸을 때 트레이너에게, 트레이너가 올렸을 때 회원에게, 열 탭]
const KINDS: Record<string, [((n: string) => string) | null, string | null, string]> = {
  meal: [(n) => `${n} 님이 식사를 기록했어요.`, "트레이너가 식사를 대신 기록했어요.", "diet"],
  self: [(n) => `${n} 님이 개인운동을 인증했어요.`, "트레이너가 개인운동을 대신 기록했어요.", "self"],
  inbody: [(n) => `${n} 님이 인바디를 기록했어요.`, "트레이너가 인바디 기록을 올렸어요.", "inbody"],
  feedback: [null, "트레이너가 식단 피드백을 남겼어요.", "diet"],
  program: [null, "오늘 수업 기록이 올라왔어요.", "class"],
};

async function vapid(admin: ReturnType<typeof createClient>) {
  let { data } = await admin.from("push_config").select("public_key,private_key").eq("id", 1).maybeSingle();
  if (!data) {
    const k = webpush.generateVAPIDKeys();
    await admin.from("push_config").upsert({ id: 1, public_key: k.publicKey, private_key: k.privateKey }, { onConflict: "id", ignoreDuplicates: true });
    ({ data } = await admin.from("push_config").select("public_key,private_key").eq("id", 1).maybeSingle());
  }
  if (!data) throw new Error("push key unavailable");
  return data as { public_key: string; private_key: string };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  try {
    if (!SB_URL || !ANON || !SERVICE) return json({ error: "server not configured" }, 500);
    const authz = req.headers.get("Authorization") ?? "";
    const user = createClient(SB_URL, ANON, { global: { headers: { Authorization: authz } }, auth: { persistSession: false } });
    const { data: who } = await user.auth.getUser();
    const uid = who?.user?.id;
    if (!uid) return json({ error: "sign in required" }, 401);
    const admin = createClient(SB_URL, SERVICE, { auth: { persistSession: false } });
    const body = await req.json().catch(() => ({}));
    const keys = await vapid(admin);

    if (body.action === "key") return json({ key: keys.public_key });
    // AI 크레딧 알림: 보낼 때가 됐는지는 DB가 판단하고(한 번만 돌려줌), 여기서는 정해진 문구로 보내기만 한다
    if (body.action === "ai_check") {
      const { data: due } = await admin.rpc("ai_alert_due");
      const d = Array.isArray(due) ? due[0] : due;
      if (!d || !d.kind) return json({ sent: 0 });
      const left = "$" + Number(d.remain ?? 0).toFixed(2);
      const text = d.kind === "empty" ? "AI 크레딧이 모두 떨어져 사진 분석이 멈추었어요. Claude Console에서 충전해 주세요."
        : d.kind === "verylow" ? `AI 사진 분석 크레딧이 거의 다 떨어졌어요. (약 ${left} 남음) 앱을 열어 바로 결제할 수 있어요.`
        : `AI 사진 분석 크레딧이 10달러 아래로 내려갔어요. (약 ${left} 남음) 앱을 열어 바로 결제할 수 있어요.`;
      const ids = (d.recipients ?? []).slice(0, 5);
      if (!ids.length) return json({ sent: 0 });
      const { data: subs } = await admin.from("push_subs").select("id,endpoint,p256dh,auth").in("user_id", ids);
      webpush.setVapidDetails(SITE, keys.public_key, keys.private_key);
      const payload = JSON.stringify({ title: "HH 트레이너", body: text, url: SITE + "members.html", tag: "ai-credit" });
      let n = 0;
      for (const s of subs ?? []) {
        try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 86400 }); n++; }
        catch (e) { const code = (e as { statusCode?: number }).statusCode; if (code === 404 || code === 410) await admin.from("push_subs").delete().eq("id", s.id); }
      }
      return json({ sent: n, kind: d.kind });
    }
    if (body.action !== "send") return json({ error: "action" }, 400);

    const kind = KINDS[String(body.kind)];
    if (!kind) return json({ error: "kind" }, 400);
    // 본인 권한으로 읽으므로, 이 폴더의 회원이나 담당 트레이너가 아니면 여기서 걸러진다
    const { data: m } = await user.from("members").select("id,name,trainer_id,user_id,ended_at").eq("id", String(body.member_id)).maybeSingle();
    if (!m) return json({ error: "no access" }, 403);
    const fromTrainer = m.trainer_id === uid;
    if (!fromTrainer && m.user_id !== uid) return json({ error: "no access" }, 403);
    const to = fromTrainer ? m.user_id : m.trainer_id;
    const text = fromTrainer ? kind[1] : (kind[0] ? kind[0](m.name) : null);
    if (!to || to === uid || !text) return json({ sent: 0 });
    if (!fromTrainer && m.ended_at) return json({ sent: 0 });                 // 만료 회원의 기록은 트레이너에게 알리지 않는다

    const day = /^\d{4}-\d{2}-\d{2}$/.test(String(body.day ?? "")) ? `&d=${body.day}` : "";
    const url = SITE + (fromTrainer ? `diet.html?tab=${kind[2]}${day}` : `diet.html?m=${m.id}&tab=${kind[2]}${day}`);
    const { data: subs } = await admin.from("push_subs").select("id,endpoint,p256dh,auth").eq("user_id", to);
    webpush.setVapidDetails(SITE, keys.public_key, keys.private_key);
    const payload = JSON.stringify({ title: "HH", body: text, url, tag: `${String(body.kind)}-${m.id}` });
    let sent = 0;
    for (const s of subs ?? []) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 86400 });
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await admin.from("push_subs").delete().eq("id", s.id);   // 꺼지거나 지워진 기기
        else console.error("push failed", code, (e as Error).message);
      }
    }
    return json({ sent });
  } catch (e) {
    console.error("push error", (e as Error).message);
    return json({ error: "failed" }, 500);
  }
});
