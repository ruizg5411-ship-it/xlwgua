import json,os,time
from http.server import BaseHTTPRequestHandler,HTTPServer
F='/var/www/xlwgua-data/wishes.json'
RF='/var/www/xlwgua-data/referrals.json'
os.makedirs(os.path.dirname(F),exist_ok=True)
def load():
    try:
        with open(F,encoding='utf-8') as src:rows=json.load(src)
    except FileNotFoundError:
        return []
    if not isinstance(rows,list):raise ValueError('invalid wish store')
    return rows
class H(BaseHTTPRequestHandler):
    def sendj(self,o,c=200):
        b=json.dumps(o,ensure_ascii=False).encode()
        self.send_response(c);self.send_header('Content-Type','application/json; charset=utf-8');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
    def do_GET(self):
        if self.path.startswith('/api/region'):
            # Country comes only from nginx (GeoIP) via X-Country-Code;
            # nginx must overwrite this header, never pass the client's.
            cc=(self.headers.get('X-Country-Code') or '').strip().upper()
            if len(cc)!=2 or not cc.isalpha() or cc in ('XX','ZZ','EU','AP','T1'):
                cc=''
            b=json.dumps({'country':cc}).encode()
            self.send_response(200);self.send_header('Content-Type','application/json')
            self.send_header('Cache-Control','private, no-store')
            self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
        elif self.path.startswith('/api/wishes'):
            try:rows=load()[-200:]
            except (OSError,ValueError,RecursionError):return self.sendj({'error':'storage'},500)
            self.sendj({'wishes':rows,'inkVersion':1})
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
            size=int(self.headers.get('Content-Length',0))
            if size<1 or size>16384:return self.sendj({'error':'size'},413)
            data=json.loads(self.rfile.read(size))
            if not isinstance(data,dict):raise ValueError()
            text=data.get('text','')
            name=data.get('name','')
            if not isinstance(text,str) or not isinstance(name,str):raise ValueError()
            item={'text':text.strip()[:40],'name':name.strip()[:12] or '道友','ts':int(time.time())}
            (item['text']+item['name']).encode('utf-8')
            if 'ink' in data:
                # Compact 384 by 256 drawing. Each stroke is [palette, x, y, ...].
                ink=data['ink']
                if not isinstance(ink,list) or not 1<=len(ink)<=48:raise ValueError()
                points=0
                for row in ink:
                    if not isinstance(row,list) or len(row)<3 or len(row)%2!=1:raise ValueError()
                    points+=len(row)//2
                    if points>1024 or type(row[0]) is not int or not 0<=row[0]<=3:raise ValueError()
                    for i,v in enumerate(row[1:]):
                        if type(v) is not int or not 0<=v<=(384 if i%2==0 else 256):raise ValueError()
                item['ink']=ink
            elif not item['text']:
                return self.sendj({'error':'empty'},400)
        except (ValueError,TypeError,RecursionError):
            return self.sendj({'error':'format'},400)
        try:
            from tempfile import NamedTemporaryFile
            wishes=load()[-999:]+[item]
            tmp=None
            try:
                with NamedTemporaryFile('w',encoding='utf-8',dir=os.path.dirname(F),delete=False) as dest:
                    tmp=dest.name
                    json.dump(wishes,dest,ensure_ascii=False,separators=(',',':'))
                    dest.flush()
                    os.fsync(dest.fileno())
                os.replace(tmp,F)
                tmp=None
            finally:
                if tmp and os.path.exists(tmp):os.unlink(tmp)
        except (OSError,ValueError,RecursionError):
            return self.sendj({'error':'storage'},500)
        self.sendj({'ok':True,'inkVersion':1} if 'ink' in item else {'ok':True})
    def log_message(self,*a):pass
HTTPServer(('127.0.0.1',8787),H).serve_forever()
