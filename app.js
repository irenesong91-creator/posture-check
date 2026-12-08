// 서버(Supabase) 연결과 회원 폴더 데이터 함수. 모든 페이지가 함께 쓴다.
// 아래 키는 브라우저에 공개되도록 만들어진 키다. 데이터는 로그인한 트레이너 본인 것만 읽고 쓸 수 있게 서버 권한으로 잠겨 있다.
(function(){
  "use strict";
  var SB_URL = "https://rsesegimbqwluqhvygys.supabase.co";
  var SB_KEY = "sb_publishable_bw9sb1cZB6OrcLFMKwWu7Q_odFDBk6l";
  var sb = null;
  try{ sb = window.supabase.createClient(SB_URL, SB_KEY); }catch(e){ sb = null; }

  function need(){ if (!sb) throw new Error("서버에 연결할 수 없어요."); return sb; }
  function ok(res){ if (res.error) throw new Error(res.error.message || "요청을 처리하지 못했어요."); return res.data; }
  var CUR = "pc-current-member";

  function b64(s){
    var p = "=".repeat((4 - s.length % 4) % 4), raw = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")), out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }
  var App = {
    ready: !!sb,
    session: function(){
      if (!sb) return Promise.resolve(null);
      return sb.auth.getSession().then(function(r){ return r.data ? r.data.session : null; }, function(){ return null; });
    },
    signIn: function(email, password){ return need().auth.signInWithPassword({email:email, password:password}).then(ok); },
    signUp: function(email, password){
      var back = location.origin + location.pathname.replace(/[^/]*$/, "") + "welcome.html";
      return need().auth.signUp({email:email, password:password, options:{emailRedirectTo: back}}).then(ok);
    },
    signOut: function(){ App.setCurrent(null); return App.disablePush().then(function(){ return need().auth.signOut(); }); },

    // 지금 작업 중인 회원 (페이지를 옮겨 다녀도 유지)
    current: function(){ try{ return JSON.parse(localStorage.getItem(CUR)); }catch(e){ return null; } },
    setCurrent: function(m){ try{ if (m) localStorage.setItem(CUR, JSON.stringify({id:m.id, name:m.name})); else localStorage.removeItem(CUR); }catch(e){} },

    // 트레이너로서 담당하는 회원만 (카카오로 들어온 회원 본인 폴더는 제외)
    listMembers: function(){
      return App.session().then(function(s){
        if (!s) return [];
        return need().from("members").select("id,name,goal,lesson_per_week,self_per_week,user_id,trainer_id,ended_at,sort_order,created_at").eq("trainer_id", s.user.id).order("name").then(ok);
      });
    },
    addMember: function(name){ return need().from("members").insert({name:name}).select("id,name").single().then(ok); },
    // 회원 폴더 순서 저장: ids 순서대로 번호를 매긴다 (바뀐 것만 보낸다)
    saveMemberOrder: function(pairs){
      return Promise.all(pairs.map(function(x){ return need().from("members").update({sort_order:x.order}).eq("id", x.id).then(ok); }));
    },
    getMember: function(id){ return need().from("members").select("*").eq("id", id).single().then(ok); },
    updateMember: function(id, f){ return need().from("members").update(f).eq("id", id).then(ok); },
    deleteMember: function(id){ return need().from("members").delete().eq("id", id).then(ok); },

    listPosture: function(memberId, limit){
      return need().from("posture_records").select("id,measured_at,scores,metrics,photos").eq("member_id", memberId)
        .order("measured_at", {ascending:false}).limit(limit || 30).then(ok);
    },
    addPosture: function(memberId, scores, metrics, photos){
      return need().from("posture_records").insert({member_id:memberId, scores:scores, metrics:metrics, photos:photos || null}).then(ok);
    },
    deletePosture: function(rec){
      var del = function(){ return need().from("posture_records").delete().eq("id", rec.id).then(ok); };
      var paths = Object.keys(rec.photos || {}).map(function(k){ return rec.photos[k]; }).filter(Boolean);
      if (!paths.length) return del();
      return need().storage.from("meal-photos").remove(paths).then(del, del);
    },

    listPrograms: function(memberId){
      return need().from("programs").select("id,workout_date,data,updated_at").eq("member_id", memberId)
        .order("workout_date", {ascending:false}).order("updated_at", {ascending:false}).limit(60).then(ok);
    },
    // ---------- 계단 게임 ----------
    // 실시간 채널 (게임 대결): 서버에 저장하지 않고 접속한 사람끼리만 주고받는다
    rtChannel: function(name, key){ return need().channel(name, {config:{broadcast:{self:false}, presence:{key:String(key)}}}); },
    rtRemove: function(ch){ try { need().removeChannel(ch); } catch(e){} },
    gameState: function(){ return need().rpc("game_state").then(ok); },
    gameJoin: function(nick, gender, tier){ return need().rpc("game_join", {p_nick:nick, p_gender:gender, p_tier:tier}).then(ok); },
    gameWeightDone: function(){ return need().rpc("game_weight_done").then(ok); },
    gameAsk: function(kind){ return need().rpc("game_ask", {p_kind:kind}).then(ok); },
    gameDecide: function(id, pass){ return need().rpc("game_decide", {p_id:id, p_ok:!!pass}).then(ok); },
    gameRestart: function(){ return need().rpc("game_restart").then(ok); },
    // 사진 인증: {ok, note, why} 또는 {error}. 사진은 서버에 저장하지 않는다.
    gameVerify: function(kind, blob){
      return new Promise(function(res, rej){ var fr = new FileReader(); fr.onload = function(){ res(String(fr.result).split(",")[1] || ""); }; fr.onerror = rej; fr.readAsDataURL(blob); })
        .then(function(b64img){ return need().functions.invoke("game-verify", {body:{kind:kind, image:b64img}}); })
        .then(function(r){ if (!r || r.error || !r.data) throw new Error("사진을 확인하지 못했어요. 잠시 뒤 다시 시도해 주세요."); return r.data; });
    },

    // 수업 모드: 트레이너의 센터 종목 목록 [{name, part, m}] (없으면 null → 화면의 기본 목록)
    getExerciseList: function(){ return need().from("exercise_lists").select("items").limit(1).then(ok).then(function(r){ return r[0] && Array.isArray(r[0].items) ? r[0].items : null; }); },
    saveExerciseList: function(items){
      return App.session().then(function(s){ return need().from("exercise_lists").upsert({user_id:s.user.id, items:items, updated_at:new Date().toISOString()}, {onConflict:"user_id"}).then(ok); });
    },
    // 주차별 계획 {start, weeks:[{ex, goal}]} — 관리자와 관리자의 회원만 (그 밖에는 서버가 내주지 않는다)
    getWeekPlan: function(memberId){ return need().from("week_plans").select("data").eq("member_id", memberId).limit(1).then(ok).then(function(r){ return r[0] ? r[0].data || {} : null; }); },
    saveWeekPlan: function(memberId, data){ return need().from("week_plans").upsert({member_id:memberId, data:data, updated_at:new Date().toISOString()}, {onConflict:"member_id"}).then(ok); },
    // 「내 몸의 변화」 카드: 선생님이 골라 보낸 자세 · 궤적 비교
    listChangeCards: function(memberId){ return need().from("change_cards").select("id,data,created_at").eq("member_id", memberId).order("created_at", {ascending:false}).limit(30).then(ok); },
    addChangeCard: function(memberId, data){ return need().from("change_cards").insert({member_id:memberId, data:data}).then(ok); },
    deleteChangeCard: function(id){ return need().from("change_cards").delete().eq("id", id).then(ok); },
    // 수업 루틴 따라하기: 회원이 세트마다 적은 무게 · 횟수 · 체크 (수업 기록 하나에 하루 한 줄)
    listRoutineLogs: function(memberId, sinceYmd){ return need().from("routine_logs").select("program_id,done_on,data,updated_at").eq("member_id", memberId).gte("done_on", sinceYmd).order("done_on", {ascending:false}).limit(200).then(ok); },
    saveRoutineLog: function(memberId, programId, ymd, data){
      if (!data || !Object.keys(data).length) return need().from("routine_logs").delete().eq("member_id", memberId).eq("program_id", programId).eq("done_on", ymd).then(ok);
      return need().from("routine_logs").upsert({member_id:memberId, program_id:programId, done_on:ymd, data:data, updated_at:new Date().toISOString()}, {onConflict:"member_id,program_id,done_on"}).then(ok);
    },
    // 수업 후 추가 운동 체크: {programId:{itemId:1}}
    listExtraChecks: function(memberId){
      return need().from("extra_checks").select("program_id,item").eq("member_id", memberId).limit(2000).then(ok).then(function(rows){
        var by = {}; rows.forEach(function(r){ (by[r.program_id] = by[r.program_id] || {})[r.item] = 1; }); return by;
      });
    },
    setExtraCheck: function(programId, memberId, item, on){
      if (on) return need().from("extra_checks").upsert({program_id:programId, member_id:memberId, item:item}, {onConflict:"program_id,item"}).then(ok);
      return need().from("extra_checks").delete().eq("program_id", programId).eq("item", item).then(ok);
    },
    getProgram: function(id){ return need().from("programs").select("id,member_id,workout_date,data").eq("id", id).single().then(ok); },
    saveProgram: function(id, memberId, date, data){
      var row = {member_id:memberId, workout_date:date, data:data, updated_at:new Date().toISOString()};
      if (id) return need().from("programs").update(row).eq("id", id).select("id").single().then(ok);
      return need().from("programs").insert(row).select("id").single().then(ok);
    },
    deleteProgram: function(id){
      var del = function(){ return need().from("programs").delete().eq("id", id).then(ok); };
      return App.getProgram(id).then(function(p){
        var paths = (((p && p.data) || {}).media || []).map(function(x){ return x && x.p; }).filter(Boolean);
        return paths.length ? App.removeMedia(paths) : null;
      }).then(del, del);
    },
    // ---------- 수업 사진 · 영상 (lesson-media 저장소) ----------
    uploadMedia: function(path, blob, type){
      return need().storage.from("lesson-media").upload(path, blob, {contentType:type, upsert:false}).then(ok);
    },
    removeMedia: function(paths){ return need().storage.from("lesson-media").remove(paths).then(function(){}, function(){}); },
    signMedia: function(paths){
      if (!paths.length) return Promise.resolve({});
      return need().storage.from("lesson-media").createSignedUrls(paths, 3600).then(ok).then(function(list){
        var m = {}; (list || []).forEach(function(x){ if (x && x.signedUrl) m[x.path] = x.signedUrl; }); return m;
      });
    },

    // ---------- 회원 본인 계정 ----------
    signInKakao: function(backTo){ return need().auth.signInWithOAuth({provider:"kakao", options:{redirectTo: backTo}}).then(ok); },
    myFolder: function(){
      return App.session().then(function(s){
        if (!s) return null;
        return need().from("members").select("*").eq("user_id", s.user.id).limit(1).then(ok).then(function(r){ return r[0] || null; });
      });
    },
    createInvite: function(memberId){ return need().rpc("create_invite", {p_member: memberId}).then(ok); },
    claimInvite: function(code){ return need().rpc("claim_invite", {p_code: code}).then(ok); },
    unlinkMember: function(memberId){ return need().rpc("unlink_member", {p_member: memberId}).then(ok); },

    // ---------- 식단 ----------
    listMeals: function(memberId, day){
      return need().from("meals").select("id,eaten_on,meal_type,photo_path,memo,items,created_at").eq("member_id", memberId).eq("eaten_on", day)
        .order("created_at").then(ok);
    },
    addMeal: function(row){ return need().from("meals").insert(row).select("id").single().then(ok); },
    // AI 크레딧: 남은 금액(추정)과 사용 횟수. 알림을 보낼 때가 됐는지는 서버가 판단한다.
    aiStatus: function(){ return need().rpc("get_ai_status").then(ok); },
    setAiBudget: function(usd){ return need().rpc("set_ai_budget", {p_credit:usd}).then(ok); },
    aiCheck: function(){ try{ return need().functions.invoke("push", {body:{action:"ai_check"}}).then(function(){}, function(){}); }catch(e){ return Promise.resolve(); } },
    updateMeal: function(id, patch){ return need().from("meals").update(patch).eq("id", id).then(ok); },
    removePhotos: function(paths){ return need().storage.from("meal-photos").remove(paths).then(function(){}, function(){}); },
    // 식사 사진에서 음식과 탄단지를 추정한다 (서버에 AI 키가 등록되어 있을 때만 동작)
    readMeal: function(blob, note, memberId){
      return new Promise(function(res, rej){ var fr = new FileReader(); fr.onload = function(){ res(String(fr.result).split(",")[1] || ""); }; fr.onerror = rej; fr.readAsDataURL(blob); })
        .then(function(b64img){ return need().functions.invoke("meal-read", {body:{image:b64img, note:note || "", member_id:memberId || undefined}}); })
        .then(function(r){
          var d = r && r.data;
          if (!d || r.error) throw new Error("사진을 분석하지 못했어요. 잠시 뒤 다시 시도하거나 음식을 직접 담아주세요.");
          App.aiCheck();
          if (d.error) throw new Error({limit:App.AI_LIMIT_MSG + " 음식은 검색하거나 직접 입력해 주세요.", ended:"사진 분석을 쓸 수 없어요. 음식은 검색하거나 직접 입력해 주세요.", need_member:"화면을 새로고침한 뒤 다시 시도해 주세요.", not_configured:"사진 분석이 아직 설정되지 않았어요. 음식을 직접 담아주세요.", bad_key:"사진 분석 키가 올바르지 않아요. 트레이너에게 알려주세요.",
            billing_or_request:"사진 분석을 쓸 수 없는 상태예요(크레딧 또는 설정 확인 필요). 음식을 직접 담아주세요.", not_food:"음식 사진으로 보이지 않아요.",
            unreadable:"사진에서 음식을 알아보지 못했어요. 음식을 직접 담아주세요."}[d.error] || "사진을 분석하지 못했어요. 음식을 직접 담아주세요.");
          return d.items || [];
        });
    },
    // 사진을 화면 가득 크게 본다. 아무 곳이나 누르면 닫힌다.
    // HEIC(삼성 「고효율 사진」, 아이폰 기본 형식)는 크롬이 열지 못해서 JPG로 바꿔 준다. 다른 형식은 그대로 돌려준다.
    unheic: function(f){
      var byName = /hei[cf]/i.test(f.type || "") || /\.(heic|heif)$/i.test(f.name || "");
      var sniff = byName ? Promise.resolve(true) : new Promise(function(res){
        try {
          var fr = new FileReader();
          fr.onload = function(){ var b = new Uint8Array(fr.result), t = ""; for (var i = 4; i < 12 && i < b.length; i++) t += String.fromCharCode(b[i]); res(/^ftyp(heic|heix|hevc|hevx|heim|heis|mif1|msf1)/.test(t)); };
          fr.onerror = function(){ res(false); };
          fr.readAsArrayBuffer(f.slice(0, 16));
        } catch(e){ res(false); }
      });
      return sniff.then(function(isHeic){
        if (!isHeic) return f;
        if (!App._heic) App._heic = new Promise(function(res, rej){
          if (window.HeicTo) return res(window.HeicTo);
          var sc = document.createElement("script"); sc.src = "vendor/heic-to.js";
          sc.onload = function(){ window.HeicTo ? res(window.HeicTo) : rej(new Error("heic")); };
          sc.onerror = function(){ App._heic = null; rej(new Error("heic")); };
          document.head.appendChild(sc);
        });
        return App._heic.then(function(H){ return H({blob:f, type:"image/jpeg", quality:0.92}); });
      });
    },
    zoom: function(url, alt){
      var back = document.createElement("div"); back.setAttribute("role", "dialog"); back.setAttribute("aria-modal", "true"); back.setAttribute("aria-label", (alt || "사진") + " 크게 보기");
      back.style.cssText = "position:fixed;inset:0;z-index:90;background:rgba(0,0,0,.92);display:flex;align-items:center;justify-content:center;padding:12px;touch-action:pinch-zoom";
      var im = document.createElement("img"); im.src = url; im.alt = alt || ""; im.style.cssText = "max-width:100%;max-height:100%;object-fit:contain;border-radius:8px";
      var x = document.createElement("button"); x.type = "button"; x.textContent = "✕"; x.setAttribute("aria-label", "닫기");
      x.style.cssText = "position:absolute;top:14px;right:14px;width:40px;height:40px;border-radius:50%;border:0;background:rgba(255,255,255,.16);color:#fff;font-size:18px;padding:0";
      function close(){ document.removeEventListener("keydown", key); back.remove(); }
      function key(e){ if (e.key === "Escape") close(); }
      back.addEventListener("click", close); document.addEventListener("keydown", key);
      back.appendChild(im); back.appendChild(x); document.body.appendChild(back); x.focus();
    },
    deleteMeal: function(meal){
      var del = function(){ return need().from("meals").delete().eq("id", meal.id).then(ok); };
      if (!meal.photo_path) return del();
      return need().storage.from("meal-photos").remove([meal.photo_path]).then(del, del);
    },
    uploadPhoto: function(path, blob){
      return need().storage.from("meal-photos").upload(path, blob, {contentType:"image/jpeg", upsert:false}).then(ok);
    },
    signPhotos: function(paths){
      if (!paths.length) return Promise.resolve({});
      return need().storage.from("meal-photos").createSignedUrls(paths, 3600).then(ok).then(function(list){
        var m = {}; (list || []).forEach(function(x){ if (x && x.signedUrl) m[x.path] = x.signedUrl; }); return m;
      });
    },
    // ---------- 개인운동 인증 ----------
    listWorkoutLogs: function(memberId, sinceIso){
      return need().from("workout_logs").select("id,done_at,photo_path,note,items").eq("member_id", memberId).gte("done_at", sinceIso)
        .order("done_at", {ascending:false}).limit(120).then(ok);
    },
    // 기간 안의 수업 날짜와 인증 시각만 가볍게 가져온다 (주간 목표 계산용)
    listProgramDays: function(memberId, fromYmd, toYmd){
      return need().from("programs").select("workout_date").eq("member_id", memberId).gte("workout_date", fromYmd).lte("workout_date", toYmd).limit(400).then(ok);
    },
    listWorkoutTimes: function(memberId, fromIso, toIso){
      return need().from("workout_logs").select("done_at").eq("member_id", memberId).gte("done_at", fromIso).lt("done_at", toIso).limit(400).then(ok);
    },
    addWorkoutLog: function(row){ return need().from("workout_logs").insert(row).select("id").single().then(ok); },
    deleteWorkoutLog: function(log){
      var del = function(){ return need().from("workout_logs").delete().eq("id", log.id).then(ok); };
      if (!log.photo_path) return del();
      return need().storage.from("meal-photos").remove([log.photo_path]).then(del, del);
    },

    // ---------- 인바디 ----------
    listInbody: function(memberId){
      return need().from("inbody_records").select("id,measured_on,weight,smm,fat_mass,fat_pct,bmi,bmr,score,photo_path,created_by,created_at")
        .eq("member_id", memberId).order("measured_on").order("created_at").limit(200).then(ok);
    },
    addInbody: function(row){ return need().from("inbody_records").insert(row).select("id").single().then(ok); },
    deleteInbody: function(rec){
      var del = function(){ return need().from("inbody_records").delete().eq("id", rec.id).then(ok); };
      if (!rec.photo_path) return del();
      return need().storage.from("meal-photos").remove([rec.photo_path]).then(del, del);
    },

    // 인바디 결과지 사진에서 수치를 읽는다 (서버에 AI 키가 등록되어 있을 때만 동작)
    readInbody: function(blob, memberId){
      return new Promise(function(res, rej){ var fr = new FileReader(); fr.onload = function(){ res(String(fr.result).split(",")[1] || ""); }; fr.onerror = rej; fr.readAsDataURL(blob); })
        .then(function(b64img){ return need().functions.invoke("inbody-read", {body:{image:b64img, member_id:memberId || undefined}}); })
        .then(function(r){
          var d = r && r.data;
          if (!d || r.error) throw new Error("사진을 읽지 못했어요. 잠시 뒤 다시 시도하거나 직접 적어주세요.");
          App.aiCheck();
          if (d.error) throw new Error({limit:App.AI_LIMIT_MSG + " 수치는 직접 적어주세요.", ended:"자동 읽기를 쓸 수 없어요. 수치를 직접 적어주세요.", need_member:"화면을 새로고침한 뒤 다시 시도해 주세요.", not_configured:"자동 읽기가 아직 설정되지 않았어요. 수치를 직접 적어주세요.", bad_key:"자동 읽기 키가 올바르지 않아요. 트레이너에게 알려주세요.",
            billing_or_request:"자동 읽기를 쓸 수 없는 상태예요(크레딧 또는 설정 확인 필요). 수치를 직접 적어주세요.", not_inbody:"인바디 결과지로 보이지 않아요. 용지 전체가 나오게 다시 찍어주세요.",
            unreadable:"수치를 읽지 못했어요. 밝은 곳에서 용지 전체가 나오게 다시 찍어주세요."}[d.error] || "사진을 읽지 못했어요. 직접 적어주세요.");
          return d.values || {};
        });
    },

    mealItemsRange: function(memberId, fromYmd, toYmd){      // 날짜별 섭취 칼로리를 셀 때
      return need().from("meals").select("eaten_on,items").eq("member_id", memberId).gte("eaten_on", fromYmd).lte("eaten_on", toYmd).limit(1000).then(ok);
    },
    mealDays: function(memberId, fromYmd, toYmd){
      return need().from("meals").select("eaten_on").eq("member_id", memberId).gte("eaten_on", fromYmd).lte("eaten_on", toYmd).limit(1000).then(ok);
    },

    // ---------- 즐겨찾기 음식 (회원당 20개, 서버에 저장되어 기기를 바꿔도 남는다) ----------
    listFavs: function(memberId){ return need().from("food_favs").select("key,item,created_at").eq("member_id", memberId).order("created_at").limit(40).then(ok); },
    addFav: function(memberId, key, item){ return need().from("food_favs").insert({member_id:memberId, key:key, item:item}).then(ok); },
    // 내 음식: 사진 추정이나 직접 입력으로 담았던 음식을 기억해 두었다가 다음부터 검색에 보여준다
    listMyFoods: function(memberId){ return need().from("my_foods").select("key,item,created_at").eq("member_id", memberId).order("created_at", {ascending:false}).limit(300).then(ok); },
    saveMyFood: function(memberId, key, item){ return need().from("my_foods").upsert({member_id:memberId, key:key, item:item, created_at:new Date().toISOString()}, {onConflict:"member_id,key"}).then(ok); },
    removeMyFood: function(memberId, key){ return need().from("my_foods").delete().eq("member_id", memberId).eq("key", key).then(ok); },
    removeFav: function(memberId, key){ return need().from("food_favs").delete().eq("member_id", memberId).eq("key", key).then(ok); },

    // ---------- HH: 관리자가 고른 용품·보조제·식품·운동복 목록 (관리자만 넣고 고친다. 다른 트레이너는 보기만, 회원은 못 본다) ----------
    listHH: function(){ return need().from("hh_items").select("id,cat,name,url,note,created_at").order("created_at").limit(400).then(ok); },
    // ---------- 오늘은 스몰토크: 트레이너가 고른 주제의 오늘 기사 제목 ----------
    getSmalltalkTopics: function(){ return need().from("smalltalk_prefs").select("topics").limit(1).then(ok).then(function(r){ return r[0] && Array.isArray(r[0].topics) ? r[0].topics : null; }); },
    saveSmalltalkTopics: function(list){
      return App.session().then(function(s){ return need().from("smalltalk_prefs").upsert({user_id:s.user.id, topics:list, updated_at:new Date().toISOString()}, {onConflict:"user_id"}).then(ok); });
    },
    // DB가 미리 받아 둔 목록을 바로 읽는다. pending 인 주제는 새 기사를 받아오는 중이라 잠시 뒤 다시 부르면 채워진다.
    smalltalk: function(topics){
      return need().rpc("smalltalk_get", {p_topics:topics}).then(function(r){
        if (!r || r.error || !Array.isArray(r.data)) throw new Error("기사를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.");
        return r.data;
      });
    },

    // ---------- 트레이너 초대 코드: 관리자가 만든 일회용 코드가 있어야 트레이너로 쓸 수 있다 ----------
    trainerStatus: function(){ return need().rpc("trainer_status").then(ok).then(function(v){ return v || "none"; }); },      // "owner" | "ok" | "none"
    redeemInvite: function(code){ return need().rpc("redeem_trainer_invite", {p_code:code}).then(ok); },                       // "ok" | "invalid"
    createTrainerInvite: function(note){ return need().rpc("create_trainer_invite", {p_note:note || ""}).then(ok); },
    listTrainerInvites: function(){ return need().rpc("list_trainer_invites").then(ok).then(function(v){ return v || []; }); },
    deleteTrainerInvite: function(code){ return need().rpc("delete_trainer_invite", {p_code:code}).then(ok); },

    // AI 사진 분석: 회원 한 명당 한 달 10회 (관리자의 회원은 제한 없음 → null)
    AI_LIMIT_MSG: "이번 달 AI 사진 분석 10회를 모두 썼어요. 다음 달 1일부터 다시 쓸 수 있어요.",
    aiQuota: function(memberId){ return need().rpc("ai_quota", {p_member:memberId}).then(ok).then(function(v){ return v && typeof v.left === "number" ? v : null; }, function(){ return null; }); },
    isOwner: function(){ return need().rpc("is_app_owner").then(ok).then(function(v){ return v === true; }, function(){ return false; }); },   // 목록을 넣고 고칠 수 있는 관리자인지
    addHH: function(row){ return need().from("hh_items").insert(row).select("id").single().then(ok); },
    updateHH: function(id, patch){ return need().from("hh_items").update(patch).eq("id", id).then(ok); },
    removeHH: function(id){ return need().from("hh_items").delete().eq("id", id).then(ok); },

    // ---------- 오늘 컨디션 체크 ----------
    listCond: function(memberId, fromYmd){
      return need().from("condition_checks").select("day,cond,pain,ate,slept").eq("member_id", memberId).gte("day", fromYmd).order("day", {ascending:false}).limit(400).then(ok);
    },
    saveCond: function(memberId, day, c){
      return need().from("condition_checks").upsert({member_id:memberId, day:day, cond:c.cond || null, pain:c.cond === "bad" ? (c.pain || []) : [],
        ate:c.ate == null ? null : !!c.ate, slept:c.slept == null ? null : !!c.slept, updated_at:new Date().toISOString()}, {onConflict:"member_id,day"}).then(ok);
    },
    // 한 줄 요약 조각: [{t:"나쁨(허리)", bad:true}, ...]
    condBits: function(c){
      var out = [];
      if (!c) return out;
      if (c.cond) out.push({t:{good:"좋음", normal:"보통", bad:"나쁨"}[c.cond] + (c.cond === "bad" && c.pain && c.pain.length ? "(" + c.pain.join("·") + ")" : ""), bad:c.cond === "bad"});
      if (c.ate != null) out.push({t:c.ate ? "먹었음" : "안먹었음", bad:!c.ate});
      if (c.slept != null) out.push({t:c.slept ? "잘잤음" : "못잤음", bad:!c.slept});
      return out;
    },

    // ---------- 자주 먹는 음식 ----------
    recentItems: function(memberId, fromYmd){
      return need().from("meals").select("items,eaten_on").eq("member_id", memberId).gte("eaten_on", fromYmd).order("eaten_on").limit(300).then(ok);
    },

    // ---------- 트레이너 첫 화면: 오늘 볼 것 ----------
    board: function(fromYmd, weekYmd, sinceIso, todayYmd){
      var s = need();
      return Promise.all([
        s.from("meals").select("member_id,eaten_on,meal_type,created_by,created_at").gte("eaten_on", fromYmd).limit(1000).then(ok),
        s.from("diet_feedback").select("member_id,day").gte("day", fromYmd).limit(1000).then(ok),
        s.from("programs").select("id,member_id,workout_date,data").gte("workout_date", weekYmd).limit(1000).then(ok),
        s.from("workout_logs").select("member_id,done_at,created_by").gte("done_at", sinceIso).limit(1000).then(ok),
        s.from("inbody_records").select("member_id,created_at,created_by").gte("created_at", sinceIso).limit(300).then(ok),
        s.from("condition_checks").select("member_id,day,cond,pain,ate,slept").eq("day", todayYmd).limit(500).then(ok, function(){ return []; }),
        s.from("inbody_records").select("member_id,measured_on,smm,fat_pct,created_at").order("measured_on").order("created_at").limit(2000).then(ok, function(){ return []; }),
        s.from("extra_checks").select("program_id,item").gte("created_at", weekYmd + "T00:00:00+09:00").limit(2000).then(ok, function(){ return []; })
      ]).then(function(r){ return {meals:r[0], fb:r[1], programs:r[2], logs:r[3], inbody:r[4], conds:r[5], trend:r[6], xchecks:r[7]}; });
    },

    // ---------- 동의, 탈퇴 ----------
    acceptTerms: function(){ return need().rpc("accept_terms").then(ok); },
    deleteAccount: function(){
      return App.disablePush().then(function(){ return need().functions.invoke("account-delete", {body:{confirm:"DELETE"}}); }).then(function(r){
        if (!r || r.error || !r.data || !r.data.ok) throw new Error("탈퇴를 처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.");
        App.setCurrent(null);
        return need().auth.signOut({scope:"local"}).then(function(){}, function(){});
      });
    },

    // ---------- 알림 ----------
    pushState: function(){
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return Promise.resolve("unsupported");
      if (Notification.permission === "denied") return Promise.resolve("denied");
      return navigator.serviceWorker.getRegistration().then(function(reg){ return reg && reg.pushManager ? reg.pushManager.getSubscription() : null; })
        .then(function(sub){ return sub && Notification.permission === "granted" ? "on" : "off"; }, function(){ return "off"; });
    },
    enablePush: function(){
      var perm = Notification.requestPermission();            // 누른 직후에 바로 물어야 아이폰에서 허용 창이 뜬다
      return Promise.resolve(perm).then(function(p){
        if (p !== "granted") throw new Error("알림 권한이 꺼져 있어요. 휴대폰 설정에서 이 앱의 알림을 허용해 주세요.");
        return navigator.serviceWorker.register("sw.js");
      }).then(function(){ return navigator.serviceWorker.ready; }).then(function(reg){
        return need().functions.invoke("push", {body:{action:"key"}}).then(function(r){
          if (!r || r.error || !r.data || !r.data.key) throw new Error("알림 서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.");
          return reg.pushManager.getSubscription().then(function(old){
            return old || reg.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:b64(r.data.key)});
          });
        });
      }).then(function(sub){
        var j = sub.toJSON();
        return need().rpc("save_push_sub", {p_endpoint:j.endpoint, p_p256dh:j.keys.p256dh, p_auth:j.keys.auth}).then(ok);
      });
    },
    disablePush: function(){
      if (!sb || !("serviceWorker" in navigator)) return Promise.resolve();
      return navigator.serviceWorker.getRegistration().then(function(reg){ return reg && reg.pushManager ? reg.pushManager.getSubscription() : null; }).then(function(sub){
        if (!sub) return;
        var off = function(){ return sub.unsubscribe(); };
        return sb.from("push_subs").delete().eq("endpoint", sub.endpoint).then(off, off);
      }).then(function(){}, function(){});
    },
    // 기록을 저장한 뒤 상대방(회원 ↔ 담당 트레이너)에게 알린다. 실패해도 저장에는 영향이 없다.
    notify: function(memberId, kind, day){
      try{ return need().functions.invoke("push", {body:{action:"send", member_id:memberId, kind:kind, day:day || null}}).then(function(){}, function(){}); }
      catch(e){ return Promise.resolve(); }
    },
    // 탈퇴처럼 되돌릴 수 없는 일을 한 번 더 묻는 안내창. [탈퇴]를 누르면 true.
    confirmQuit: function(detail){
      return new Promise(function(res){
        var back = document.createElement("div");
        back.style.cssText = "position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.62);display:flex;align-items:center;justify-content:center;padding:24px";
        var box = document.createElement("div"); box.setAttribute("role", "alertdialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-labelledby", "qTitle");
        box.style.cssText = "width:100%;max-width:340px;background:#1d2127;border:1px solid #2f3540;border-radius:16px;padding:20px;color:#eef1f4;box-shadow:0 12px 40px rgba(0,0,0,.6)";
        var h = document.createElement("div"); h.id = "qTitle"; h.textContent = "정말로 탈퇴하시겠습니까?"; h.style.cssText = "font-size:17px;font-weight:800;margin-bottom:8px";
        var p = document.createElement("div"); p.textContent = detail; p.style.cssText = "font-size:14px;line-height:1.6;color:#b9c0ca;margin-bottom:18px";
        var row = document.createElement("div"); row.style.cssText = "display:flex;gap:8px";
        var no = document.createElement("button"); no.type = "button"; no.textContent = "취소"; no.style.cssText = "flex:1;background:#2a2f38;color:#eef1f4;border:0;border-radius:12px;padding:12px;font-weight:700;font-size:15px";
        var yes = document.createElement("button"); yes.type = "button"; yes.textContent = "탈퇴"; yes.style.cssText = "flex:1;background:#e5484d;color:#fff;border:0;border-radius:12px;padding:12px;font-weight:700;font-size:15px";
        function close(v){ document.removeEventListener("keydown", key); back.remove(); res(v); }
        function key(e){ if (e.key === "Escape") close(false); }
        no.addEventListener("click", function(){ close(false); }); yes.addEventListener("click", function(){ close(true); });
        back.addEventListener("click", function(e){ if (e.target === back) close(false); }); document.addEventListener("keydown", key);
        row.appendChild(no); row.appendChild(yes); box.appendChild(h); box.appendChild(p); box.appendChild(row); back.appendChild(box); document.body.appendChild(back);
        no.focus();                                           // 기본 선택은 취소
      });
    },
    wirePush: function(btn, msg, labels){
      function paint(st){
        btn.dataset.st = st; btn.textContent = st === "on" ? ((labels && labels.on) || "알림 켜짐 · 끄기") : ((labels && labels.off) || "알림 켜기");
        btn.setAttribute("aria-pressed", st === "on");
        if (st === "unsupported") msg.textContent = /iPhone|iPad|iPod/.test(navigator.userAgent) ? "아이폰은 홈 화면에 추가한 앱에서 열어야 알림을 켤 수 있어요." : "이 브라우저에서는 알림을 켤 수 없어요. Chrome에서 열어주세요.";
        else if (st === "denied") msg.textContent = "알림이 차단되어 있어요. 휴대폰 설정에서 이 앱의 알림을 허용해 주세요.";
      }
      App.pushState().then(paint);
      btn.addEventListener("click", function(){
        var st = btn.dataset.st; if (!st || st === "unsupported" || st === "denied" || btn.disabled) return;
        btn.disabled = true; msg.textContent = "";
        (st === "on" ? App.disablePush().then(function(){ return "off"; }) : App.enablePush().then(function(){ return "on"; }))
          .then(function(s){ paint(s); msg.textContent = s === "on" ? "알림을 켰어요." : "알림을 껐어요."; },
                function(e){ App.pushState().then(paint); msg.textContent = (e && e.message) || "알림을 켜지 못했어요."; })
          .then(function(){ btn.disabled = false; });
      });
    },

    // 식약처 식품영양성분DB 검색 (서버 함수 경유). 실패하면 빈 목록을 돌려준다.
    // 먼저 우리 DB에 복사해 둔 목록에서 바로 찾고(빠름), 복사가 덜 끝났는데 결과가 적을 때만 공공 API에 물어본다(느림)
    searchFoods: function(q){
      var live = function(){
        return need().functions.invoke("food-search", {body:{q:q}}).then(function(r){
          return (r && r.data && Array.isArray(r.data.items)) ? r.data.items : [];
        }, function(){ return []; });
      };
      return need().rpc("search_foods", {p_q:q}).then(function(r){
        var d = (r && r.data) || {}, items = Array.isArray(d.items) ? d.items : [];
        if (r.error) return live();
        if (d.complete || items.length >= 3) return items;
        return live().then(function(more){
          var seen = {}; items.forEach(function(x){ seen[x.name + "|" + x.maker + "|" + x.unit] = 1; });
          return items.concat(more.filter(function(x){ return !seen[x.name + "|" + x.maker + "|" + x.unit]; }));
        });
      }, live);
    },
    getFeedback: function(memberId, day){
      return need().from("diet_feedback").select("body,skipped,updated_at").eq("member_id", memberId).eq("day", day).limit(1).then(ok)
        .then(function(r){ return r[0] || null; });
    },
    saveFeedback: function(memberId, day, body){
      return need().from("diet_feedback").upsert({member_id:memberId, day:day, body:body, skipped:false, updated_at:new Date().toISOString()}, {onConflict:"member_id,day"}).then(ok);
    },
    // 피드백 건너뛰기: 글 없이 "확인함"만 남겨서, 회원 폴더 목록의 피드백 대기 표시가 사라지게 한다
    skipFeedback: function(memberId, day){
      return need().from("diet_feedback").upsert({member_id:memberId, day:day, body:"", skipped:true, updated_at:new Date().toISOString()}, {onConflict:"member_id,day"}).then(ok);
    },
    deleteFeedback: function(memberId, day){ return need().from("diet_feedback").delete().eq("member_id", memberId).eq("day", day).then(ok); },

    // <select>를 회원 목록으로 채운다. 로그인 전이면 null을 돌려준다.
    fillMemberSelect: function(sel){
      return App.session().then(function(s){
        if (!s) return null;
        return App.listMembers().then(function(list){
          var cur = App.current();
          sel.textContent = "";
          var o0 = document.createElement("option"); o0.value = ""; o0.textContent = list.length ? "회원 선택" : "등록된 회원 없음"; sel.appendChild(o0);
          list.forEach(function(m){ var o = document.createElement("option"); o.value = m.id; o.textContent = m.name; sel.appendChild(o); });
          if (cur && list.some(function(m){ return m.id === cur.id; })) sel.value = cur.id;
          return list;
        });
      });
    },
    fmtDate: function(iso){
      var d = new Date(iso); if (isNaN(d)) return "";
      return d.getFullYear() + "." + ("0"+(d.getMonth()+1)).slice(-2) + "." + ("0"+d.getDate()).slice(-2) + " " + ("0"+d.getHours()).slice(-2) + ":" + ("0"+d.getMinutes()).slice(-2);
    }
  };
  window.App = App;
  // 큰 부품을 기기에 저장해 두는 서비스워커를 항상 켠다 (알림을 켜지 않아도)
  if ("serviceWorker" in navigator && location.protocol === "https:") window.addEventListener("load", function(){ navigator.serviceWorker.register("sw.js").then(null, function(){}); });
})();
