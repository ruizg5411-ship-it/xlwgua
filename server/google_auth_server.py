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
    return {"ok": True, "sub": sub,
            "display_name": acct.get("legacy_name") or info.get("name") or email.split("@")[0],
            "session": session}

class H(BaseHTTPRequestHandler):
    def sendj(self, o, c=200):
        b = json.dumps(o, ensure_ascii=False).encode()
        self.send_response(c)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(b))); self.end_headers()
        self.wfile.write(b)
    def do_POST(self):
        if not self.path.startswith('/api/auth/google'):
            return self.sendj({'ok': False, 'error': 'not found'}, 404)
        try:
            d = json.loads(self.rfile.read(int(self.headers.get('Content-Length', 0))) or b'{}')
            self.sendj(handle_google_login(d))
        except Exception:
            self.sendj({'ok': False, 'error': 'google login failed'}, 401)
    def log_message(self, *a): pass

if __name__ == '__main__':
    HTTPServer(('127.0.0.1', 8788), H).serve_forever()
