"""xlwgua Google 登录独立验签服务 2027-01-01（标准库，无第三方依赖）
不改现有 wishes 服务：本服务监听 127.0.0.1:8788，nginx 把 /api/auth/ 反代到这里。
POST /api/auth/google {credential, legacy_name} -> {ok, sub, display_name, session}
Client ID 为公开值，可用环境变量 GOOGLE_CLIENT_ID 覆盖；不需要 Client Secret。
账号落盘 JSON（铜钱/会员服务端化时迁数据库；爱发电认证未过前不接会员开通）。"""
import hashlib, json, os, secrets, time, urllib.parse, urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer

CLIENT_ID = os.environ.get(
    "GOOGLE_CLIENT_ID",
    "597538565197-qbojbvmlkapimksljilh2ak035k8ij41.apps.googleusercontent.com")
ACCOUNTS_PATH = os.environ.get("Q11_ACCOUNTS", "/var/www/xlwgua-data/accounts.json")

def verify_id_token(credential):
    url = "https://oauth2.googleapis.com/tokeninfo?" + urllib.parse.urlencode({"id_token": credential})
    with urllib.request.urlopen(url, timeout=5) as r:
        info = json.loads(r.read().decode())
    assert info.get("aud") == CLIENT_ID, "aud mismatch"
    assert info.get("iss") in ("accounts.google.com", "https://accounts.google.com"), "iss mismatch"
    assert int(info.get("exp", 0)) > time.time(), "expired"
    assert info.get("email_verified") in ("true", True), "email not verified"
    return info

def load_accounts():
    try:
        with open(ACCOUNTS_PATH, encoding="utf-8") as f: return json.load(f)
    except Exception:
        return {}

def save_accounts(data):
    os.makedirs(os.path.dirname(ACCOUNTS_PATH), exist_ok=True)
    tmp = ACCOUNTS_PATH + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f: json.dump(data, f, ensure_ascii=False)
    os.replace(tmp, ACCOUNTS_PATH)

def handle_google_login(payload):
    info = verify_id_token(payload.get("credential", ""))
    sub, email = info["sub"], info.get("email", "")
    accounts = load_accounts()
    acct = accounts.get(sub) or {"sub": sub, "email": email, "created": int(time.time()), "coins": 0, "member_until": 0}
    legacy = (payload.get("legacy_name") or "").strip()[:12]
    if legacy and not acct.get("legacy_name"):
        acct["legacy_name"] = legacy
    acct["email"] = email
    acct["last_login"] = int(time.time())
    session = secrets.token_urlsafe(32)
    acct["session_hash"] = hashlib.sha256(session.encode()).hexdigest()
    accounts[sub] = acct
    save_accounts(accounts)
    return {"ok": True, "sub": sub, "email": email,
            "member_until": int(acct.get("member_until", 0)) * 1000,
            "display_name": acct.get("legacy_name") or info.get("name") or email.split("@")[0],
            "session": session}

MEMBERS_PATH = os.environ.get("Q11_MEMBERS", "/var/www/xlwgua-data/members.json")
GUMROAD_SELLER_ID = os.environ.get("GUMROAD_SELLER_ID", "uq9GIZzoOUGo26WqpI1pFA==")
GUMROAD_PERMALINK = os.environ.get("GUMROAD_PERMALINK", "yswuek")

def load_members():
    try:
        with open(MEMBERS_PATH, encoding="utf-8") as f: return json.load(f)
    except Exception:
        return {}

def save_members(data):
    os.makedirs(os.path.dirname(MEMBERS_PATH), exist_ok=True)
    tmp = MEMBERS_PATH + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f: json.dump(data, f, ensure_ascii=False)
    os.replace(tmp, MEMBERS_PATH)

def grant_member(email, days=35, source="gumroad"):
    email = (email or "").strip().lower()
    if not email: return False
    members = load_members()
    now = int(time.time())
    cur = int(members.get(email, {}).get("member_until", 0))
    members[email] = {"member_until": max(cur, now) + days * 86400, "source": source, "updated": now}
    save_members(members)
    return True

def handle_gumroad_ping(form):
    # Gumroad Ping: sale / subscription_restarted 开通，subscription_ended/cancelled 到期停
    if form.get("seller_id") != GUMROAD_SELLER_ID: raise ValueError("seller")
    if form.get("product_permalink") not in (GUMROAD_PERMALINK, None, ""): raise ValueError("product")
    email = form.get("email", "")
    kind = form.get("resource_name") or ("sale" if form.get("sale_id") else "")
    if kind in ("sale", "subscription_restarted", ""):
        grant_member(email, 35, "gumroad")
    elif kind == "subscription_cancelled":
        pass  # 取消后用到期再停，不立即停
    elif kind in ("subscription_ended", "refund", "dispute", "chargeback", "subscription_refunded"):
        members = load_members(); e = email.strip().lower()
        if e in members:
            members[e]["member_until"] = int(time.time()); save_members(members)
    return {"ok": True}

class H(BaseHTTPRequestHandler):
    def sendj(self, o, c=200):
        b = json.dumps(o, ensure_ascii=False).encode()
        self.send_response(c)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(b))); self.end_headers()
        self.wfile.write(b)
    def do_GET(self):
        if self.path.startswith('/api/member/status'):
            q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            email = ((q.get('email') or q.get('code') or [''])[0]).strip().lower()
            m = load_members().get(email, {})
            return self.sendj({'ok': True, 'member_until': int(m.get('member_until', 0)) * 1000})
        return self.sendj({'ok': False, 'error': 'not found'}, 404)
    def do_POST(self):
        raw = self.rfile.read(int(self.headers.get('Content-Length', 0)))
        try:
            if self.path.startswith('/api/member/gumroad-ping'):
                form = {k: v[0] for k, v in urllib.parse.parse_qs(raw.decode()).items()}
                return self.sendj(handle_gumroad_ping(form))
            if self.path.startswith('/api/member/afdian'):
                # 爱发电 webhook：需环境变量 AFDIAN_TOKEN 校验，订单含用户邮箱/备注时开通
                d = json.loads(raw or b'{}')
                token = os.environ.get('AFDIAN_TOKEN', '')
                if not token or d.get('token') != token:
                    return self.sendj({'ok': False, 'error': 'token'}, 401)
                remark=str(d.get('remark') or d.get('message') or d.get('custom') or '')
                import re as _re
                m=_re.search(r'XL-[A-Z0-9]{6}',remark.upper())
                grant_member(m.group(0).lower() if m else d.get('email',''),35,'afdian')
                return self.sendj({'ok': True})
            if not self.path.startswith('/api/auth/google'):
                return self.sendj({'ok': False, 'error': 'not found'}, 404)
            d = json.loads(raw or b'{}')
            self.sendj(handle_google_login(d))
        except Exception:
            self.sendj({'ok': False, 'error': 'request failed'}, 401)
    def log_message(self, *a): pass

if __name__ == '__main__':
    HTTPServer(('127.0.0.1', 8788), H).serve_forever()
