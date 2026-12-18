/* xlwgua 账号 + 免费一次 + 会员权限地基（本地优先，云端/支付未接）
   定价（2026-12-17）：每功能免费一次；之后 9.9 元解锁一次；
   30 天会员 19.9 / 90 天 49 / 年卡 128，不自动续费。
   注意：本地记录可被清缓存绕过；真正防绕过靠后端账号校验（见 adapter.verifyOnServer 预留点）。 */
(function(){
"use strict";
var LS_KEY="q11-entitlement-v1";
var FEATURES={
  ziwei_detail:"紫微详细解读", bazi_detail:"八字详细解读", match_detail:"合盘详细报告",
  flow_detail:"流年流月流日详细", ai_long:"AI 结合情况长篇解读",
  star_cards_hd:"十四主星高清卡与锁屏", history_sync:"历史跨设备保存", multi_profile:"多人档案"
};
var PLANS=[
  {id:"single",label:"解锁这一次",price:9.9,days:0},
  {id:"month",label:"30 天会员",price:19.9,days:30},
  {id:"quarter",label:"90 天会员",price:49,days:90},
  {id:"year",label:"年卡会员",price:128,days:365}
];
function uid(p){return p+"-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,10);}
function now(){return Date.now();}
function defaultState(){
  return {version:1,
    user:{guestId:uid("guest"),accountId:null,phone:null,email:null,emailVerified:false},
    accounts:{}, /* phone -> {accountId,salt,passHash,email,emailVerified,createdAt} 本地预览，云端接通后迁服务端 */
    entitlement:{plan:null,expiresAt:0},
    freeTrial:{}, /* feature -> {reportKey,usedAt} */
    unlocks:[],   /* {feature,reportKey,orderId,unlockedAt} */
    orders:[]     /* {id,planId,feature,reportKey,amount,status,createdAt} status: payment_not_connected|pending|paid|refunded */
  };
}
var state;
try{ state=JSON.parse(localStorage.getItem(LS_KEY))||defaultState(); }
catch(e){ state=defaultState(); }
if(!state.user||!state.user.guestId) state=defaultState();
function save(){ try{localStorage.setItem(LS_KEY,JSON.stringify(state));}catch(e){} renderStatus(); }
function isMember(){ return state.entitlement.expiresAt>now(); }
function ownerKey(){ return state.user.accountId||state.user.guestId; }

/* 后端适配层：CloudBase 环境开通后在此填配置并实现四方法；未配置一律降级本地，不假装同步/收款 */
var adapter={
  config:null, /* {envId, region} 待用户开腾讯云免费环境后填 */
  isConnected:function(){return !!this.config;},
  syncAccount:function(){return Promise.resolve({ok:false,reason:"backend_not_connected"});},
  verifyOnServer:function(){return Promise.resolve({ok:false,reason:"backend_not_connected"});},
  createPayment:function(){return Promise.resolve({ok:false,reason:"payment_not_connected"});}
};

function hashPass(salt,pass){
  /* 本地预览用 SHA-256(salt+pass)；正式版密码只在服务端 bcrypt/argon2，绝不明文 */
  var s=salt+"|"+pass,h=0,i;
  if(window.crypto&&crypto.subtle&&window.TextEncoder){
    return crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)).then(function(buf){
      return Array.from(new Uint8Array(buf)).map(function(b){return b.toString(16).padStart(2,"0");}).join("");
    });
  }
  for(i=0;i<s.length;i++){h=(h*31+s.charCodeAt(i))>>>0;}
  return Promise.resolve("weak-"+h.toString(16));
}

/* ---- UI ---- */
var css=document.createElement("style");
css.textContent=
"#q11MemberBtn{display:none;position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:80;"+
"padding:8px 14px;border-radius:999px;border:1px solid rgba(243,212,138,.75);cursor:pointer;"+
"background:rgba(46,18,62,.82);color:#ffe9b8;font-size:13px;letter-spacing:.08em}"+
"body[data-state='gate'] #q11MemberBtn,body[data-state='ziwei'] #q11MemberBtn{display:block}"+
"body[data-state='ziwei'] #q11MemberBtn{position:static;margin:0 auto 14px}"+
"#q11Paywall,#q11Account{position:fixed;inset:0;z-index:90;display:none;align-items:center;justify-content:center;"+
"background:rgba(20,4,18,.66);padding:20px;box-sizing:border-box}"+
"#q11Paywall.show,#q11Account.show{display:flex}"+
".q11Card{width:min(360px,100%);max-height:88vh;overflow:auto;border-radius:20px;padding:22px 20px;box-sizing:border-box;"+
"background:linear-gradient(180deg,#5b1230,#2e123e);border:1px solid rgba(243,212,138,.65);color:#f7e8c8;"+
"box-shadow:0 18px 50px rgba(0,0,0,.5);font-family:inherit}"+
".q11Card h3{margin:0 0 6px;font-size:19px;letter-spacing:.14em;color:#ffe9b8;text-align:center}"+
".q11Card p{margin:6px 0;font-size:14px;line-height:1.65}"+
".q11Card .q11Sub{text-align:center;color:rgba(247,232,200,.82);font-size:13px}"+
".q11Plan{display:block;width:100%;margin:10px 0;padding:13px 14px;border-radius:14px;cursor:pointer;text-align:left;"+
"border:1px solid rgba(243,212,138,.55);background:rgba(255,233,184,.08);color:#ffe9b8;font-size:15px}"+
".q11Plan b{font-size:17px}.q11Plan.hot{background:linear-gradient(180deg,#f3d48a,#dfae4e);color:#4a0c2e;border-color:#b9822e}"+
".q11Plan small{display:block;margin-top:3px;font-size:12.5px;opacity:.85}"+
".q11Close{display:block;width:100%;margin-top:12px;padding:10px;border:0;background:none;color:rgba(247,232,200,.85);font-size:14px;cursor:pointer}"+
".q11Field{width:100%;box-sizing:border-box;margin:8px 0;padding:12px;border-radius:12px;font-size:15px;"+
"border:1px solid rgba(243,212,138,.5);background:rgba(0,0,0,.25);color:#fff}"+
"#q11Toast{position:fixed;left:50%;bottom:calc(64px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:95;"+
"display:none;max-width:86vw;padding:10px 16px;border-radius:999px;background:rgba(20,4,18,.88);color:#ffe9b8;"+
"font-size:13.5px;text-align:center;border:1px solid rgba(243,212,138,.5)}";
document.head.appendChild(css);

var btn=document.createElement("button");
btn.id="q11MemberBtn";btn.type="button";
btn.addEventListener("click",openAccount);
document.body.appendChild(btn);

var toastEl=document.createElement("div");toastEl.id="q11Toast";document.body.appendChild(toastEl);
var toastTimer=null;
function toast(msg){
  toastEl.textContent=msg;toastEl.style.display="block";
  clearTimeout(toastTimer);toastTimer=setTimeout(function(){toastEl.style.display="none";},2600);
}

function renderStatus(){
  if(!btn)return;
  if(isMember()){
    var d=new Date(state.entitlement.expiresAt);
    btn.textContent="会员 · 到 "+(d.getMonth()+1)+"月"+d.getDate()+"日";
  }else if(state.user.accountId){
    btn.textContent="已登录 · 非会员";
  }else{
    btn.textContent="登录 / 会员";
  }
}

var paywall=document.createElement("div");paywall.id="q11Paywall";paywall.setAttribute("role","dialog");
paywall.innerHTML='<div class="q11Card"><h3 id="q11PwTitle">详细解读</h3>'+
'<p class="q11Sub">免费体验已用完。再看一次 9.9 元，<br>或开会员全部功能随便用。</p>'+
'<button class="q11Plan" data-plan="single" type="button"><b>9.9 元</b> · 解锁这一次<small>只解这一份，换一份新的再算一次</small></button>'+
'<button class="q11Plan hot" data-plan="month" type="button"><b>19.9 元</b> · 开 30 天会员<small>全部功能随便用，解锁两次就回本 · 不自动续费</small></button>'+
'<button class="q11Plan" data-plan="quarter" type="button"><b>49 元</b> · 90 天会员<small>不自动续费</small></button>'+
'<button class="q11Plan" data-plan="year" type="button"><b>128 元</b> · 年卡会员<small>不自动续费</small></button>'+
'<p class="q11Sub" id="q11PwNote"></p>'+
'<button class="q11Close" type="button">先不看，返回</button></div>';
document.body.appendChild(paywall);
paywall.addEventListener("click",function(e){if(e.target===paywall)paywall.classList.remove("show");});
paywall.querySelector(".q11Close").addEventListener("click",function(){paywall.classList.remove("show");});
var pendingGate=null;
paywall.querySelectorAll(".q11Plan").forEach(function(el){
  el.addEventListener("click",function(){
    var plan=PLANS.filter(function(p){return p.id===el.getAttribute("data-plan");})[0];
    var order={id:uid("order"),planId:plan.id,amount:plan.price,
      feature:pendingGate?pendingGate.feature:null,reportKey:pendingGate?pendingGate.reportKey:null,
      status:"payment_not_connected",createdAt:now(),owner:ownerKey()};
    state.orders.push(order);save();
    adapter.createPayment(order).then(function(){
      document.getElementById("q11PwNote").textContent="支付通道开通后可用，现在还不能付款。你的选择已记下，不会扣费。";
      toast("支付通道开通后可用，现在还不能付款");
    });
  });
});

function openPaywall(feature,reportKey){
  pendingGate={feature:feature,reportKey:reportKey};
  document.getElementById("q11PwTitle").textContent=FEATURES[feature]||"详细解读";
  document.getElementById("q11PwNote").textContent="";
  paywall.classList.add("show");
}

/* 核心闸门：会员放行；同一份已解锁/免费体验过放行；首次免费并记录；否则弹付费墙。
   返回 true 表示放行。onAllow 可选，付费墙关闭后不自动执行。 */
function gate(feature,reportKey){
  reportKey=String(reportKey||"default");
  if(isMember())return true;
  var unlocked=state.unlocks.some(function(u){return u.feature===feature&&u.reportKey===reportKey;});
  if(unlocked)return true;
  var trial=state.freeTrial[feature];
  if(trial&&trial.reportKey===reportKey)return true; /* 同一份反复打开不重复消耗 */
  if(!trial){
    state.freeTrial[feature]={reportKey:reportKey,usedAt:now(),owner:ownerKey()};
    save();toast("本次免费体验 · "+(FEATURES[feature]||"详细解读")+"，下次再看需解锁");
    return true;
  }
  openPaywall(feature,reportKey);
  return false;
}

/* ---- 本地账号（手机号+密码预览版；云端接通后迁服务端校验） ---- */
var account=document.createElement("div");account.id="q11Account";account.setAttribute("role","dialog");
account.innerHTML='<div class="q11Card"><h3>账号与会员</h3>'+
'<p class="q11Sub" id="q11AccStatus"></p>'+
'<input class="q11Field" id="q11Phone" type="tel" inputmode="numeric" maxlength="11" placeholder="手机号（11 位）">'+
'<input class="q11Field" id="q11Pass" type="password" placeholder="密码（至少 8 位）">'+
'<button class="q11Plan hot" id="q11LoginBtn" type="button"><b>登录 / 注册</b><small>没注册过会自动建号；手机号不发短信验证</small></button>'+
'<input class="q11Field" id="q11Email" type="email" placeholder="绑定邮箱（找回密码用，可选）">'+
'<button class="q11Plan" id="q11BindBtn" type="button">绑定邮箱<small>邮箱验证码通道接通后验证生效，现在先记下</small></button>'+
'<p class="q11Sub">会员：30 天 19.9 元 · 90 天 49 元 · 年卡 128 元，不自动续费。<br>每个付费功能先免费体验一次，之后 9.9 元解锁一次。</p>'+
'<button class="q11Close" id="q11LogoutBtn" type="button">退出登录</button>'+
'<button class="q11Close" type="button" id="q11AccClose">关闭</button></div>';
document.body.appendChild(account);
account.addEventListener("click",function(e){if(e.target===account)account.classList.remove("show");});
document.getElementById("q11AccClose").addEventListener("click",function(){account.classList.remove("show");});

function accStatus(){
  var el=document.getElementById("q11AccStatus");
  var who=state.user.accountId?("已登录 "+state.user.phone):"还没登录，现在是游客记录";
  var mem=isMember()?("会员到 "+new Date(state.entitlement.expiresAt).toLocaleDateString()):"非会员";
  el.textContent=who+" · "+mem+(adapter.isConnected()?"":" · 云端未接，记录先存本机");
  document.getElementById("q11LogoutBtn").style.display=state.user.accountId?"block":"none";
}
function openAccount(){accStatus();account.classList.add("show");}

document.getElementById("q11LoginBtn").addEventListener("click",function(){
  var phone=document.getElementById("q11Phone").value.trim();
  var pass=document.getElementById("q11Pass").value;
  if(!/^1\d{10}$/.test(phone)){toast("手机号填 11 位");return;}
  if(pass.length<8){toast("密码至少 8 位");return;}
  var acc=state.accounts[phone];
  if(!acc){
    var salt=uid("salt");
    hashPass(salt,pass).then(function(h){
      state.accounts[phone]={accountId:uid("acct"),salt:salt,passHash:h,email:null,emailVerified:false,createdAt:now()};
      loginAs(phone);toast("已建号并登录。建议绑邮箱，忘密码能找回");
    });
  }else{
    hashPass(acc.salt,pass).then(function(h){
      if(h!==acc.passHash){toast("密码不对");return;}
      loginAs(phone);toast("登录成功，游客的免费记录已合并");
    });
  }
});
function loginAs(phone){
  var acc=state.accounts[phone];
  /* 合并游客记录：freeTrial/unlocks/orders 已在本机同一状态内，归属改为账号 */
  Object.keys(state.freeTrial).forEach(function(k){state.freeTrial[k].owner=acc.accountId;});
  state.user.accountId=acc.accountId;state.user.phone=phone;
  state.user.email=acc.email;state.user.emailVerified=!!acc.emailVerified;
  save();accStatus();
}
document.getElementById("q11BindBtn").addEventListener("click",function(){
  if(!state.user.accountId){toast("先登录再绑邮箱");return;}
  var email=document.getElementById("q11Email").value.trim();
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){toast("邮箱格式不对");return;}
  var taken=Object.keys(state.accounts).some(function(p){
    return p!==state.user.phone&&state.accounts[p].email===email;});
  if(taken){toast("这个邮箱已绑别的账号");return;}
  state.accounts[state.user.phone].email=email;
  state.accounts[state.user.phone].emailVerified=false; /* 验证码通道接通后验证 */
  state.user.email=email;state.user.emailVerified=false;
  save();accStatus();toast("邮箱已记下，验证码通道接通后验证生效");
});
document.getElementById("q11LogoutBtn").addEventListener("click",function(){
  state.user.accountId=null;state.user.phone=null;state.user.email=null;state.user.emailVerified=false;
  save();accStatus();toast("已退出，记录还在本机");
});

/* ---- 接入现有入口（捕获阶段拦截，闸门不放行则阻止原逻辑） ---- */
function reportKeyOf(ids){
  return ids.map(function(id){var el=document.getElementById(id);return el?el.textContent.trim():"";}).join("|").slice(0,120)||"default";
}
document.addEventListener("click",function(e){
  var t=e.target;
  if(t&&t.id==="zwMoreBtn"){
    var more=document.getElementById("zwMore");
    if(more&&more.classList.contains("open"))return; /* 收起不收费 */
    if(!gate("ziwei_detail",reportKeyOf(["zwBirth","zwDTitle"]))){
      e.preventDefault();e.stopImmediatePropagation();
    }
  }
  var tg=t&&t.closest?t.closest("#detailToggle"):null;
  if(tg){
    var wrap=document.getElementById("detailWrap");
    if(wrap&&wrap.classList.contains("open"))return;
    if(!gate("ai_long",reportKeyOf(["resultTitle","question"]))){
      e.preventDefault();e.stopImmediatePropagation();
    }
  }
},true);

/* 页面后段脚本/SW 刷新可能清掉注入节点：自恢复挂载 */
function ensureMounted(){
  [toastEl,paywall,account].forEach(function(el){
    if(el&&el.parentNode!==document.body)document.body.appendChild(el);
  });
  /* 紫微页把会员按钮放进内容流（zwLead 下方），不悬浮压字；选择页悬浮左下 */
  var st=document.body.dataset.state;
  var lead=document.querySelector("#ziwei .zwLead");
  if(st==="ziwei"&&lead){
    if(btn.parentNode!==lead.parentNode||btn.previousElementSibling!==lead)lead.after(btn);
  }else if(btn.parentNode!==document.body){
    document.body.appendChild(btn);
  }
}
ensureMounted();
new MutationObserver(function(){ensureMounted();}).observe(document.body,{childList:true,attributes:true,attributeFilter:["data-state"]});
window.addEventListener("load",ensureMounted);
renderStatus();save();

/* 对外 API：其余付费功能（八字/合盘/流年/AI/高清卡/历史/档案）内容拆分后统一走 gate() */
window.Q11Entitlement={
  gate:gate,isMember:isMember,openPaywall:openPaywall,openAccount:openAccount,
  features:FEATURES,plans:PLANS,adapter:adapter,
  state:function(){return JSON.parse(JSON.stringify(state));},
  /* 支付回调接通后由服务端验签再调用；本地禁止直接开通（防假装收款） */
  grantFromServer:function(){return Promise.resolve({ok:false,reason:"backend_not_connected"});}
};
})();
