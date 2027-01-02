# Servidor de mentira para probar las cuentas del juego: imita lo que se usa de Firebase (identitytoolkit, securetoken y Firestore) con las mismas reglas. Todo en memoria.
import json, sys, time, re, base64, threading, urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
ROOT='projects/prueba/databases/(default)/documents/'
U={}; D={}; T={}; R={}; L=threading.Lock(); SEQ=[0]; M={'apagado':False,'correos':[],'vida':3600,'pedidos':[]}
def ahora(): SEQ[0]+=1; return time.strftime('%Y-%m-%dT%H:%M:%S',time.gmtime())+'.%06dZ'%(SEQ[0]%1000000)
def nuevo(u): SEQ[0]+=1; t='tok%d'%SEQ[0]; r='ref%d'%SEQ[0]; T[t]=(u,time.time()+M['vida']); R[r]=u; return t,r
class E(Exception):
    def __init__(s,c,m,st=''): s.c=c; s.m=m; s.st=st
def quien(h):
    a=h.headers.get('Authorization','')
    if not a: return None
    x=T.get(a.replace('Bearer ',''))
    if not x or x[1]<time.time() or not any(v['id']==x[0] for v in U.values()): raise E(401,'Missing or invalid authentication.','UNAUTHENTICATED')
    return x[0]
def nega(): raise E(403,'Missing or insufficient permissions.','PERMISSION_DENIED')
DOCS=['save','backup','prefs','godot','godot-r']
def regla(op,p,f,yo,despues):
    a=p.split('/')
    if a[0]=='usernames' and len(a)==2:
        if op=='get': return
        if yo is None: nega()
        if op=='create':
            if not re.fullmatch('[a-z0-9_]{3,16}',a[1]) or set(f)!={'uid'} or f['uid'].get('stringValue')!=yo or despues('users/'+yo).get('key',{}).get('stringValue')!=a[1]: nega()
        elif op=='delete':
            if p not in D or D[p]['f']['uid']['stringValue']!=yo: nega()
        else: nega()
        return
    if a[0]!='users' or len(a)<2 or yo!=a[1]: nega()
    if len(a)==2:
        if op in('get','delete'): return
        if not set(f)<={'name','key','created'} or not 3<=len(f['name']['stringValue'])<=16 or 'timestampValue' not in f.get('created',{}): nega()
        if op=='create' and despues('usernames/'+f['key']['stringValue']).get('uid',{}).get('stringValue')!=yo: nega()
        return
    if len(a)!=4 or a[2]!='data' or a[3] not in DOCS: nega()
    if op in('get','delete'): return
    if set(f)!={'rec','at','t'} or len(f['rec']['stringValue'])>=900000 or 'integerValue' not in f['at']: nega()
    if p in D and time.time()<=D[p]['w']+1: nega()
class H(BaseHTTPRequestHandler):
    protocol_version='HTTP/1.1'
    def log_message(s,*a): pass
    def sale(s,c,d):
        b=json.dumps(d).encode(); s.send_response(c); s.send_header('Content-Type','application/json'); s.send_header('Content-Length',str(len(b))); s.end_headers(); s.wfile.write(b)
    def do_GET(s): s.todo(None)
    def do_POST(s): s.todo(s.rfile.read(int(s.headers.get('Content-Length') or 0)))
    def todo(s,b):
        u=urllib.parse.urlparse(s.path); p=urllib.parse.unquote(u.path)
        if p.startswith('/admin/'): return s.sale(200,s.admin(p[7:],json.loads(b) if b else {}))
        M['pedidos'].append([s.command,p,bool(s.headers.get('Authorization'))])
        if M['apagado']: s.close_connection=True; s.connection.close(); return
        try:
            with L: r=s.hace(p,urllib.parse.parse_qs(u.query),b)
            s.sale(200,r)
        except E as e: s.sale(e.c,{'error':{'code':e.c,'message':e.m,**({'status':e.st} if e.st else {})}})
    def admin(s,q,d):
        with L:
            if q=='estado': return {'usuarios':{k:{x:v[x] for x in('id','nombre')} for k,v in U.items()},'docs':{k:{'rec':v['f'].get('rec',{}).get('stringValue','')[:300],'n':len(v['f'].get('rec',{}).get('stringValue','')),'f':list(v['f'])} for k,v in D.items()},'correos':M['correos'],'pedidos':M['pedidos'][-40:]}
            if q=='rec': return {'rec':D.get(d['p'],{}).get('f',{}).get('rec',{}).get('stringValue','')}
            if q=='pon': D[d['p']]={'f':{'rec':{'stringValue':d['rec']},'at':{'integerValue':'1'},'t':{'timestampValue':ahora()}},'u':ahora(),'w':0}; return {}
            if q=='modo': M.update(d); return {}
            if q=='caduca': T.clear(); R.clear(); return {}
            if q=='limpia': U.clear(); D.clear(); T.clear(); R.clear(); M.update(apagado=False,correos=[],vida=3600,pedidos=[]); return {}
    def hace(s,p,q,b):
        if p.startswith('/id:'):
            if q.get('key')!=['clave-de-prueba']: raise E(400,'API key not valid. Please pass a valid API key.','INVALID_ARGUMENT')
            d=json.loads(b); k=p[4:]
            def por(t):
                x=T.get(t)
                if not x: raise E(400,'INVALID_ID_TOKEN')
                return next(c for c,v in U.items() if v['id']==x[0])
            if k=='signUp':
                c=d['email'].lower()
                if c in U: raise E(400,'EMAIL_EXISTS')
                if len(d['password'])<6: raise E(400,'WEAK_PASSWORD : Password should be at least 6 characters')
                SEQ[0]+=1; U[c]={'id':'u%d'%SEQ[0],'pase':d['password'],'nombre':''}; t,r=nuevo(U[c]['id']); return {'localId':U[c]['id'],'idToken':t,'refreshToken':r,'expiresIn':str(M['vida'])}
            if k=='signInWithPassword':
                v=U.get(d['email'].lower())
                if not v or v['pase']!=d['password']: raise E(400,'INVALID_LOGIN_CREDENTIALS')
                t,r=nuevo(v['id']); return {'localId':v['id'],'idToken':t,'refreshToken':r,'expiresIn':str(M['vida']),'displayName':v['nombre']}
            if k=='update': U[por(d['idToken'])]['nombre']=d['displayName']; return {}
            if k=='delete': del U[por(d['idToken'])]; return {}
            if k=='sendOobCode':
                if d['requestType']=='PASSWORD_RESET' and d['email'].lower() not in U: raise E(400,'EMAIL_NOT_FOUND')
                M['correos'].append([d['requestType'],s.headers.get('X-Firebase-Locale')]); return {}
        if p=='/tok':
            d=urllib.parse.parse_qs(b.decode()); r=d['refresh_token'][0]
            if r not in R: raise E(400,'TOKEN_EXPIRED')
            t,r2=nuevo(R[r]); return {'id_token':t,'refresh_token':r2,'expires_in':str(M['vida'])}
        yo=quien(s)
        if p=='/v1/'+ROOT[:-1]+':commit':
            W=json.loads(b)['writes']; N={k:v for k,v in D.items()}; res=[]
            def quita(n): assert n.startswith(ROOT),n; return n[len(ROOT):]
            for w in W:
                if 'delete' in w: N.pop(quita(w['delete']),None); continue
                n=quita(w['update']['name']); f=dict(w['update']['fields']); c=w.get('currentDocument',{}); x=D.get(n)
                if c.get('exists') is False and x: raise E(409,'Document already exists: '+n,'ALREADY_EXISTS')
                if 'updateTime' in c and (not x or x['u']!=c['updateTime']): raise E(400,'The stored version does not match the required base version.','FAILED_PRECONDITION')
                for t in w.get('updateTransforms',[]): f[t['fieldPath']]={'timestampValue':ahora()}
                N[n]={'f':f,'u':ahora(),'w':time.time()}; res.append({'updateTime':N[n]['u']})
            for w in W:
                n=quita(w['delete'] if 'delete' in w else w['update']['name']); regla('delete' if 'delete' in w else 'update' if n in D else 'create',n,N.get(n,{}).get('f',{}),yo,lambda z:N.get(z,{}).get('f',{}))
            D.clear(); D.update(N); return {'writeResults':res,'commitTime':ahora()}
        if p.startswith('/v1/'+ROOT):
            n=p[4+len(ROOT):]; regla('get',n,{},yo,None)
            if n not in D: raise E(404,'Document "%s" not found.'%n,'NOT_FOUND')
            return {'name':ROOT+n,'fields':D[n]['f'],'updateTime':D[n]['u']}
        raise E(404,'no existe '+p)
if __name__=='__main__': print('listo',flush=True); ThreadingHTTPServer(('127.0.0.1',int(sys.argv[1])),H).serve_forever()
