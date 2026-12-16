# index.html içindeki satır içi <script> bloklarının CSP karmaşalarını yazdırır ve _headers'taki CSP'de olup olmadıklarını denetler.
# (16 Ara 2026'dan beri CSP <meta> değil, _headers'ta / ve /index.html için başlık olarak verilir.)
import re,sys,hashlib,base64,os
p=sys.argv[1] if len(sys.argv)>1 else 'index.html'
s=open(p,encoding='utf-8').read()
hp=os.path.join(os.path.dirname(os.path.abspath(p)),'_headers')
hd=open(hp,encoding='utf-8').read() if os.path.exists(hp) else ''
eksik=0
for m in re.finditer(r'<script>(.*?)</script>', s, re.S):
    h="'sha256-"+base64.b64encode(hashlib.sha256(m.group(1).encode()).digest()).decode()+"'"
    ok=hd.count(h)>=2
    eksik+=not ok
    print(h, 'OK' if ok else 'EKSİK (_headers / ve /index.html satırlarına ekle)', m.group(1)[:50].replace('\n',' '))
sys.exit(1 if eksik else 0)
