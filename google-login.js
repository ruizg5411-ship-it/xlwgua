/* xlwgua Google 登录前端 2027-01-01（用户反馈版）
   敢问道友姓名弹窗保持原版书法标题不变，占位改「输入姓名」，仅在「马上开启」下方加同样按钮框白色底、框内只放谷歌 G logo。
   Client ID 为公开值。用法：线上 index.html（金波v2 886ccaf为底）</body> 前加
   <script src="/google-login.js" defer></script> */
(function () {
  var GOOGLE_CLIENT_ID = "597538565197-qbojbvmlkapimksljilh2ak035k8ij41.apps.googleusercontent.com";
  function inject() {
    var go = document.getElementById("acctGo");
    if (!go || document.getElementById("q11GoogleBtn")) return;
    var modal = document.getElementById("acctModal");
    if (modal) { var inp = modal.querySelector("input"); if (inp) inp.placeholder = "输入姓名"; }
    var wrap = document.createElement("div");
    wrap.style.cssText = "width:100%;box-sizing:border-box;padding:7px 14px;margin-top:14px;min-height:54px;border:0;border-radius:999px;background:#fff;display:flex;justify-content:center;align-items:center";
    wrap.innerHTML = '<span style="font-size:14px;color:#444;margin-right:8px">使用 Google 登录</span><div id="q11GoogleBtn" title="使用 Google 登录" aria-label="使用 Google 登录"></div>';
    go.parentNode.insertBefore(wrap, go.nextSibling);
    var s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client"; s.async = true;
    s.onload = function () {
      google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: onCredential });
      google.accounts.id.renderButton(document.getElementById("q11GoogleBtn"),
        { type: "icon", theme: "outline", size: "large", shape: "circle" });
    };
    document.head.appendChild(s);
  }
  function onCredential(resp) {
    var legacy = "";
    try { legacy = localStorage.getItem("q11_account") || ""; } catch (e) {}
    fetch("/api/auth/google", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ credential: resp.credential, legacy_name: legacy })
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d.ok) { alert("Google 登录没成功，请再试或用姓名进入"); return; }
      try {
        localStorage.setItem("q11_account", d.display_name);
        localStorage.setItem("q11_google_sub", d.sub);
        localStorage.setItem("q11_session", d.session);
        if (d.email) localStorage.setItem("q11_email", d.email);
        if (d.member_until) localStorage.setItem("q11_member_until", String(d.member_until));
      } catch (e) {}
      var m = document.getElementById("acctModal"); if (m) m.style.display = "none";
      if (window.__acctGate) window.__acctGate.remove();
      location.reload();
    }).catch(function () { alert("网络不稳，请再试或用姓名进入"); });
  }
  function injectMember(){
    var sheet=document.querySelector('#memberModal .coinSheet');
    if(!sheet||document.getElementById('q11GoogleBtn2'))return;
    var w=document.createElement('div');
    w.style.cssText='width:100%;box-sizing:border-box;padding:7px 14px;min-height:54px;border-radius:999px;background:#fff;display:flex;justify-content:center;align-items:center';
    w.innerHTML='<span style="font-size:14px;color:#444;margin-right:8px">使用 Google 登录</span><div id="q11GoogleBtn2"></div>';
    sheet.appendChild(w);
    var render=function(){try{google.accounts.id.renderButton(document.getElementById('q11GoogleBtn2'),{type:'icon',theme:'outline',size:'large',shape:'circle'});}catch(e){}};
    if(window.google&&google.accounts)render(); else setTimeout(render,1500);
  }
  setInterval(injectMember,1200);
  if (document.readyState !== "loading") inject();
  else document.addEventListener("DOMContentLoaded", inject);
})();
