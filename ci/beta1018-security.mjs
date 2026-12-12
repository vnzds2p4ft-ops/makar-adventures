// BETA 10.1.8 — strict gateway validation and end-to-end isolation checks.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='puzzling-potions/';
for(const [a,b] of [['beta1018-guard.py.txt','server/cloud_guard.py'],['beta1018-test.py.txt','server/test_cloud_integration.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
const p=root+'server/cloud_beta.py';let s=fs.readFileSync(p,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Gateway patch mismatch: '+a);s=s.replace(a,b);}
edit('from social import Social, SocialError','from social import Social, SocialError\nfrom cloud_guard import validate_origin, validate_headers, strict_body');
edit("    if len(invite) < 24 or not origin.startswith('https://') or urlsplit(origin).path:","    validate_origin(origin)\n    if len(invite) < 24:");
edit('from urllib.parse import urlsplit\n','');
edit("                prefix='/social-api'","                validate_headers(self.headers,self.path)\n                prefix='/social-api'");
edit("                    if self.headers.get('Content-Type','').split(';')[0].strip().lower()!='application/json': raise SocialError(415,'json required')\n                    length=int(self.headers.get('Content-Length','-1'))\n                    if not 0<=length<=(65536 if path=='/progress/backup' else 4096): raise SocialError(413,'body too large')\n                    data=json.loads(self.rfile.read(length))\n                    if not isinstance(data,dict): raise SocialError(400,'invalid body')","                    data=strict_body(self.headers,self.rfile,65536 if path=='/progress/backup' else 4096)");
edit("            raw=json.dumps(data,ensure_ascii=False).encode()","            self.close_connection=True\n            raw=json.dumps(data,ensure_ascii=False,allow_nan=False).encode()");
edit("self.send_header('Cache-Control','no-store');","self.send_header('Cache-Control','no-store');self.send_header('Connection','close');");
fs.writeFileSync(p,s);
console.log('BETA 10.1.8 strict JSON and headers, exact HTTPS origin, HTTP integration tests installed');
