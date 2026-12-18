import re,os,sys
d=sys.argv[1]; p=os.path.join(d,'index.html'); s=open(p,encoding='utf-8').read()
tot=0
def f(m):
    global tot
    n=os.path.getsize(os.path.join(d,m.group(1))); tot+=n
    return f'<script src="{m.group(1)}" data-oji-boot="{n}">'
s=re.sub(r'<script src="([^"]+)" data-oji-boot="\d+">',f,s)
s=re.sub(r'data-boot-total="\d+"',f'data-boot-total="{tot}"',s)
open(p,'w',encoding='utf-8').write(s); print('total',tot)
