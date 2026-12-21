// 인바디 다시 재기 알림. 하루 한 번 예약 작업이 부른다 (x-cron-secret 으로만 들어올 수 있다).
// 마지막 인바디 측정이 한 달 지난 관리 회원을 담당 트레이너에게 알린다. 같은 측정일로는 한 번만 보낸다 (DB가 기억).
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const SB_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const SITE = "https://irenesong91-creator.github.io/posture-check/";
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);
  try {
    if (!SB_URL || !SERVICE) return json({ error: "server not configured" }, 500);
    const secret = req.headers.get("x-cron-secret") ?? "";
    if (!secret) return json({ error: "forbidden" }, 403);
    const admin = createClient(SB_URL, SERVICE, { auth: { persistSession: false } });
    const { data: due, error } = await admin.rpc("inbody_remind_take", { secret });
    if (error) return json({ error: "forbidden" }, 403);
    const rows = (due ?? []) as { trainer_id: string; member_id: string; name: string; measured_on: string }[];
    if (!rows.length) return json({ due: 0, sent: 0 });
    const { data: keys } = await admin.from("push_config").select("public_key,private_key").eq("id", 1).maybeSingle();
    if (!keys) return json({ due: rows.length, sent: 0, note: "no push key" });
    webpush.setVapidDetails(SITE, keys.public_key, keys.private_key);

    const by = new Map<string, typeof rows>();
    for (const r of rows) { if (!by.has(r.trainer_id)) by.set(r.trainer_id, []); by.get(r.trainer_id)!.push(r); }
    let sent = 0;
    for (const [trainer, list] of by) {
      const names = list.map((r) => String(r.name).replace(/\s*님$/, "").trim());
      const text = list.length === 1
        ? `${names[0]} 님이 인바디를 잰 지 한 달이 됐어요. 다시 측정해 주세요.`
        : `인바디를 잰 지 한 달 된 회원이 ${list.length}명 있어요: ${names.slice(0, 4).join(", ")}${list.length > 4 ? ` 외 ${list.length - 4}명` : ""}`;
      const url = SITE + (list.length === 1 ? `diet.html?m=${list[0].member_id}&tab=inbody` : "members.html");
      const payload = JSON.stringify({ title: "HH 트레이너", body: text, url, tag: "inbody-due" });
      const { data: subs } = await admin.from("push_subs").select("id,endpoint,p256dh,auth").eq("user_id", trainer);
      for (const s of subs ?? []) {
        try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 86400 }); sent++; }
        catch (e) { const code = (e as { statusCode?: number }).statusCode; if (code === 404 || code === 410) await admin.from("push_subs").delete().eq("id", s.id); else console.error("push failed", code); }
      }
    }
    return json({ due: rows.length, sent });
  } catch (e) {
    console.error("inbody-remind error", (e as Error).message);
    return json({ error: "failed" }, 500);
  }
});
