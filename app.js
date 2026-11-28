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

  var App = {
    ready: !!sb,
    session: function(){
      if (!sb) return Promise.resolve(null);
      return sb.auth.getSession().then(function(r){ return r.data ? r.data.session : null; }, function(){ return null; });
    },
    signIn: function(email, password){ return need().auth.signInWithPassword({email:email, password:password}).then(ok); },
    signUp: function(email, password){
      var back = location.origin + location.pathname.replace(/[^/]*$/, "") + "members.html";
      return need().auth.signUp({email:email, password:password, options:{emailRedirectTo: back}}).then(ok);
    },
    signOut: function(){ App.setCurrent(null); return need().auth.signOut(); },

    // 지금 작업 중인 회원 (페이지를 옮겨 다녀도 유지)
    current: function(){ try{ return JSON.parse(localStorage.getItem(CUR)); }catch(e){ return null; } },
    setCurrent: function(m){ try{ if (m) localStorage.setItem(CUR, JSON.stringify({id:m.id, name:m.name})); else localStorage.removeItem(CUR); }catch(e){} },

    listMembers: function(){ return need().from("members").select("id,name,goal,created_at").order("name").then(ok); },
    addMember: function(name){ return need().from("members").insert({name:name}).select("id,name").single().then(ok); },
    getMember: function(id){ return need().from("members").select("*").eq("id", id).single().then(ok); },
    updateMember: function(id, f){ return need().from("members").update(f).eq("id", id).then(ok); },
    deleteMember: function(id){ return need().from("members").delete().eq("id", id).then(ok); },

    listPosture: function(memberId, limit){
      return need().from("posture_records").select("id,measured_at,scores,metrics").eq("member_id", memberId)
        .order("measured_at", {ascending:false}).limit(limit || 30).then(ok);
    },
    addPosture: function(memberId, scores, metrics){
      return need().from("posture_records").insert({member_id:memberId, scores:scores, metrics:metrics}).then(ok);
    },
    deletePosture: function(id){ return need().from("posture_records").delete().eq("id", id).then(ok); },

    listPrograms: function(memberId){
      return need().from("programs").select("id,workout_date,data,updated_at").eq("member_id", memberId)
        .order("workout_date", {ascending:false}).order("updated_at", {ascending:false}).limit(60).then(ok);
    },
    getProgram: function(id){ return need().from("programs").select("id,member_id,workout_date,data").eq("id", id).single().then(ok); },
    saveProgram: function(id, memberId, date, data){
      var row = {member_id:memberId, workout_date:date, data:data, updated_at:new Date().toISOString()};
      if (id) return need().from("programs").update(row).eq("id", id).select("id").single().then(ok);
      return need().from("programs").insert(row).select("id").single().then(ok);
    },
    deleteProgram: function(id){ return need().from("programs").delete().eq("id", id).then(ok); },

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
})();
