// 탈퇴. 로그인한 본인 계정만 지운다.
//  - 회원: 본인이 연결된 폴더의 식단·개인운동·인바디·피드백과 사진(자세 사진, 수업 사진·영상 포함)을 지우고 연결을 끊은 뒤 계정을 삭제한다.
//          폴더 자체(이름, 목표, 수업 기록, 자세 측정)는 담당 트레이너의 기록으로 남는다.
//  - 트레이너: 담당 회원 폴더 전체와 사진을 지우고 계정을 삭제한다.
import { createClient } from "npm:@supabase/supabase-js@2";

const SB_URL = Deno.env.get("SUPABASE_URL") ?? "";
const ANON = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const BUCKETS = ["meal-photos", "lesson-media"];
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  try {
    if (!SB_URL || !ANON || !SERVICE) return json({ error: "server not configured" }, 500);
    const user = createClient(SB_URL, ANON, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } }, auth: { persistSession: false } });
    const { data: who } = await user.auth.getUser();
    const uid = who?.user?.id;
    if (!uid) return json({ error: "sign in required" }, 401);
    const body = await req.json().catch(() => ({}));
    if (body.confirm !== "DELETE") return json({ error: "confirm" }, 400);     // 실수로 불리는 것을 막는다
    const admin = createClient(SB_URL, SERVICE, { auth: { persistSession: false } });

    const wipePhotos = async (memberId: string) => {
      for (const bucket of BUCKETS) {
        for (let i = 0; i < 20; i++) {
          const { data: files } = await admin.storage.from(bucket).list(memberId, { limit: 500 });
          if (!files || !files.length) break;
          const { error } = await admin.storage.from(bucket).remove(files.map((f) => `${memberId}/${f.name}`));
          if (error) throw error;
        }
      }
    };
    const must = (r: { error: unknown }) => { if (r.error) throw r.error; };

    // 회원으로 연결된 폴더: 본인 기록만 지우고 연결을 끊는다
    const { data: mine, error: e1 } = await admin.from("members").select("id").eq("user_id", uid);
    if (e1) throw e1;
    for (const m of mine ?? []) {
      await wipePhotos(m.id);
      must(await admin.from("meals").delete().eq("member_id", m.id));
      must(await admin.from("workout_logs").delete().eq("member_id", m.id));
      must(await admin.from("inbody_records").delete().eq("member_id", m.id));
      must(await admin.from("diet_feedback").delete().eq("member_id", m.id));
      must(await admin.from("condition_checks").delete().eq("member_id", m.id));
      must(await admin.from("food_favs").delete().eq("member_id", m.id));
      must(await admin.from("members").update({ user_id: null, invite_code: null, consented_at: null }).eq("id", m.id));
    }
    // 트레이너로 가진 폴더: 사진을 지운다. 폴더와 기록은 계정 삭제와 함께 지워진다.
    const { data: owned, error: e2 } = await admin.from("members").select("id").eq("trainer_id", uid);
    if (e2) throw e2;
    for (const m of owned ?? []) await wipePhotos(m.id);

    const { error: e3 } = await admin.auth.admin.deleteUser(uid);
    if (e3) throw e3;
    return json({ ok: true });
  } catch (e) {
    console.error("account-delete error", (e as Error).message ?? e);
    return json({ error: "failed" }, 500);
  }
});
