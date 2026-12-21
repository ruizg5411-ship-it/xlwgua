import json,os,time
from http.server import BaseHTTPRequestHandler,HTTPServer
F='/var/www/xlwgua-data/wishes.json'
RF='/var/www/xlwgua-data/referrals.json'
os.makedirs(os.path.dirname(F),exist_ok=True)
def load():
    try:return json.load(open(F))
    except:return []
class H(BaseHTTPRequestHandler):
    def sendj(self,o,c=200):
        b=json.dumps(o,ensure_ascii=False).encode()
        self.send_response(c);self.send_header('Content-Type','application/json; charset=utf-8');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
    def do_GET(self):
        if self.path.startswith('/api/wishes'):self.sendj({'wishes':load()[-200:]})
        elif self.path.startswith('/api/referral'):
            from urllib.parse import urlparse,parse_qs
            uid=parse_qs(urlparse(self.path).query).get('uid',[''])[0][:32]
            try:refs=json.load(open(RF))
            except:refs={}
            self.sendj({'count':len(refs.get(uid,[]))})
        else:self.sendj({'error':'not found'},404)
    def do_POST(self):
        if self.path.startswith('/api/referral'):
            try:
                d=json.loads(self.rfile.read(int(self.headers.get('Content-Length',0))))
                ref=str(d.get('ref',''))[:32];vis=str(d.get('visitor',''))[:32]
                if not ref or not vis or ref==vis:return self.sendj({'ok':False},400)
                # HTTPServer processes one request at a time. Keep the first
                # referrer even on a retry via another link or an old client.
                try:
                    with open(RF) as src:refs=json.load(src)
                except FileNotFoundError:
                    refs={}
                if not isinstance(refs,dict) or not all(isinstance(v,list) for v in refs.values()):
                    raise ValueError('invalid referral data')
                if not any(vis in visitors for visitors in refs.values()):
                    refs.setdefault(ref,[]).append(vis)
                    from tempfile import NamedTemporaryFile
                    with NamedTemporaryFile('w',dir=os.path.dirname(RF),delete=False) as dst:
                        try:
                            json.dump(refs,dst)
                            dst.flush()
                            os.fsync(dst.fileno())
                            os.replace(dst.name,RF)
                        finally:
                            if os.path.exists(dst.name):os.unlink(dst.name)
                return self.sendj({'ok':True,'count':len(refs.get(ref,[]))})
            except Exception as e:return self.sendj({'error':str(e)},500)
        if not self.path.startswith('/api/wishes'):return self.sendj({'error':'not found'},404)
        try:
            d=json.loads(self.rfile.read(int(self.headers.get('Content-Length',0))))
            text=str(d.get('text','')).strip()[:40];name=str(d.get('name','')).strip()[:12] or '道友'
            if not text:return self.sendj({'error':'empty'},400)
            w=load();w.append({'text':text,'name':name,'ts':int(time.time())});w=w[-1000:]
            json.dump(w,open(F,'w'),ensure_ascii=False)
            self.sendj({'ok':True})
        except Exception as e:self.sendj({'error':str(e)},500)
    def log_message(self,*a):pass
HTTPServer(('127.0.0.1',8787),H).serve_forever()
