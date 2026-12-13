# index.html içindeki satır içi <script> bloklarının CSP karmaşalarını yazdırır (meta CSP script-src ile aynı olmalı)
import re,sys,hashlib,base64
s=open(sys.argv[1],encoding='utf-8').read()
for m in re.finditer(r'<script>(.*?)</script>', s, re.S):
    print("'sha256-"+base64.b64encode(hashlib.sha256(m.group(1).encode()).digest()).decode()+"'", m.group(1)[:60].replace('\n',' '))
