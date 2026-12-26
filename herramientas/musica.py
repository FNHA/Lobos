#!/usr/bin/env python3
"""Compone recursos/m_*.mp3 (música en bucle) y s_*.mp3 (remates). Música propia con muestras CC0 de VSCO 2 Community Edition (Versilian Studios).
Uso: python3 herramientas/musica.py <carpeta VSCO-2-CE>   (pip install numpy scipy, ffmpeg)"""
import sys,os,re,glob,subprocess,tempfile,random
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfilt,fftconvolve
VS=sys.argv[1];OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../recursos')
R=44100;random.seed(5);np.random.seed(5);cache={}
def load(p):
    if p in cache:return cache[p]
    raw=subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','2','-ar',str(R),'-'],capture_output=True,check=True).stdout
    a=np.frombuffer(raw,np.float32).reshape(-1,2).copy();m=np.abs(a).max(1);i=int(np.argmax(m>m.max()*.03));a=a[max(0,i-60):];cache[p]=a;return a
PC={'C':0,'C#':1,'D':2,'D#':3,'E':4,'F':5,'F#':6,'G':7,'G#':8,'A':9,'A#':10,'B':11}
def bank(d,tag,off=24):
    B={}
    for f in glob.glob(os.path.join(VS,d,'*.wav')):
        m=re.search(r'_([A-G]#?)(-?\d)_(v\d|mf|f|p)[_.]',os.path.basename(f))
        if m and (tag is None or m[3]==tag):B.setdefault(12*int(m[2])+off+PC[m[1]],[]).append(f)
    assert B,d;return {k:sorted(x) for k,x in B.items()}
def pitch(a,r):
    if abs(r-1)<1e-4:return a
    i=np.arange(0,len(a)-1,r);j=i.astype(int);f=(i-j)[:,None].astype(np.float32);return a[j]*(1-f)+a[j+1]*f
def note(B,m,dur,g,att=.01,rel=.25,pan=0,ring=False):
    k=min(B,key=lambda x:abs(x-m));a=pitch(load(random.choice(B[k])),2**((m-k)/12))
    if not ring:
        n=int((dur+rel)*R)
        while len(a)<n:  # alarga la nota fundiendo su parte estable consigo misma
            s,e=int(len(a)*.35),int(len(a)*.75);x=min(9000,(e-s)//3);w=np.linspace(0,1,x)[:,None];h=a[:e].copy();h[-x:]=h[-x:]*(1-w)+a[s:s+x]*w;a=np.concatenate([h,a[s+x:]])
        a=a[:n].copy();rn=min(int(rel*R),n);a[-rn:]*=np.linspace(1,0,rn)[:,None]**1.5
    else:a=a[:int(5*R)].copy();q=int(.5*R);a[-q:]*=np.linspace(1,0,min(q,len(a)))[:,None]
    an=int(att*R);a[:an]*=np.linspace(0,1,an)[:,None];rms=np.sqrt((a[:int(max(.2,min(dur,1.5))*R)]**2).mean())+1e-6
    return a*(g*.1/rms)*np.array([min(1,1-pan),min(1,1+pan)],np.float32)
P=os.path.join(VS,'Percussion')
def hit(n,g):a=load(os.path.join(P,n));return a/np.abs(a).max()*g
def timp(m,v,g):
    v=1 if v<2 else 3
    best=None
    for i in range(1,6):
        f=os.path.join(P,'Timpani',f'Timpani{i}_Hit_v{v}_rr1_Sum.wav')
        if not os.path.exists(f):continue
        a=load(f)[int(.05*R):int(1.2*R)].mean(1);S=np.abs(np.fft.rfft(a*np.hanning(len(a)),R*4));fr=np.arange(len(S))/4;ok=(fr>60)&(fr<240);p=69+12*np.log2(fr[ok][np.argmax(S[ok])]/440)
        if best is None or abs(p-m)<abs(best[0]-m):best=(p,f)
    a=pitch(load(best[1]),2**((m-best[0])/12));return a/np.abs(a).max()*g
def reverb(b,wet,t=.55,cut=3400):
    n=int(3*R);ir=(np.random.randn(n,2)*np.exp(-np.arange(n)/(R*t))[:,None]).astype(np.float32);ir=sosfilt(butter(2,cut,output='sos',fs=R),ir,axis=0);ir/=np.sqrt((ir**2).sum(0));return np.stack([fftconvolve(b[:,c],ir[:,c]) for c in (0,1)],1)*wet
class Mix:
    def __init__(s,sec):s.L=round(sec*R);s.b=np.zeros((s.L+9*R,2),np.float32)
    def add(s,t,a,g=1):
        i=int(t*R)%s.L;a=a[:len(s.b)-i];s.b[i:i+len(a)]+=a*g
    def loop(s,wet,t=.7):  # la cola se dobla sobre el principio: bucle sin corte
        y=np.concatenate([s.b,np.zeros((4*R,2))]);w=reverb(s.b,wet,t);y[:len(w)]+=w[:len(y)];o=np.zeros((s.L,2))
        for i in range(0,len(y),s.L):q=y[i:i+s.L];o[:len(q)]+=q
        return o
    def one(s,wet,t=.7):y=np.concatenate([s.b,np.zeros((4*R,2))]);w=reverb(s.b,wet,t);y[:len(w)]+=w[:len(y)];return y
def save(n,a,br,peak,loop):
    a=np.asarray(a,np.float32)
    if loop:a=np.concatenate([a,a[:int(1.6*R)]])  # audio.js funde este trozo repetido con el principio
    else:
        e=np.abs(a).max(1);k=len(e)-int(np.argmax(e[::-1]>e.max()*.03));a=a[:min(k,int(9*R))];q=int(1.2*R);a[-q:]*=np.linspace(1,0,q)[:,None]
    a=np.tanh(a/np.abs(a).max()*1.25)/np.tanh(1.25)*peak;f=tempfile.mktemp('.wav');wavfile.write(f,R,(a*32767).astype(np.int16));o=os.path.join(OUT,n+'.mp3')
    subprocess.run(['ffmpeg','-v','error','-y','-i',f,'-c:a','libmp3lame','-b:a',br,'-ar','44100','-map_metadata','-1',o],check=True);os.remove(f);print(n,round(len(a)/R,1),'s',os.path.getsize(o)//1024,'KB')
S='Strings/'
harp=bank(S+'Harp',None,12);vln=bank(S+'Solo Violin/Arco Vib','p',12);va=bank(S+'Viola Section/susvib','v1');vc=bank(S+'Cello Section/susvib','v1');cb=bank(S+'Solo Contrabass/SusVib','v1')
vcp=bank(S+'Cello Section/pizzT','v1');vap=bank(S+'Viola Section/pizz','v1');vnp=bank(S+'Violin Section/Pizz','v1');cbp=bank(S+'Solo Contrabass/Pizz','v1')
vnt=bank(S+'Violin Section/Trem','v1');vat=bank(S+'Viola Section/trem','v1');cbt=bank(S+'Solo Contrabass/Trem','v1');vct=bank(S+'Cello Section/trem','v1');hn=bank('Brass/F Horn/sus','v2');tb=bank('Brass/Tenor Trombone/sus','v2')
glock=lambda n,g:hit(n,g)
ROOT={'Dm':38,'Bb':34,'Gm':43,'A':33,'F':41,'Eb':39,'C':36,'D':38}
CH={'Dm':[50,57,62,65,69],'Bb':[46,53,58,62,65],'Gm':[43,50,58,62,67],'A':[45,52,57,61,67],'F':[41,53,57,60,65],'Eb':[51,58,63,67,70],'C':[48,55,60,64,67],'D':[50,57,62,66,69]}
# ---- noche: arpa suelta, colchón grave y un violín lejano ----
B=60/63;PR=['Dm','Dm','Bb','Gm','Dm','F','Eb','A','Dm','Bb','Gm','A'];M=Mix(len(PR)*4*B)
for b,h in enumerate(PR):
    t=b*4*B;c=CH[h];M.add(t,note(cb,ROOT[h],4*B,.62,.5,1.2));M.add(t,note(vc,c[1],4*B,.42,.6,1.2,-.25));M.add(t,note(va,c[2],4*B,.3,.7,1.3,.25))
    if b%4==3:M.add(t,note(vnt,c[3]+12,4*B,.12,1.2,1.2,.35))
    for q,i in ([(0,0),(.5,1),(1,2),(1.5,4),(2.5,3)] if b%2==0 else [(0,1),(1,3),(1.5,4),(3,2)]):M.add(t+q*B,note(harp,c[i]+(12 if i>1 else 0),1,.55 if q else .75,.002,.3,.15-.3*(i%2),True))
for b,q,m,d in [(1,1,81,3),(2,0,77,2),(2,2,74,2),(3,0,70,4),(5,1,72,1.5),(5,2.5,76,1.5),(6,0,75,3),(7,0,73,4),(9,1,74,3),(10,0,79,2),(10,2,77,2),(11,0,76,2),(11,2,73,2)]:M.add((b*4+q)*B,note(vln,m,d*B*.97,.34,.18,.5,-.1))
save('m_noche',M.loop(.7,.9),'96k',.8,True)
# ---- debate: pizzicatos de puntillas, algo pícaros ----
B=60/104;PR=['Dm','Dm','Gm','A','Dm','F','Eb','A','Bb','F','Gm','Dm','Eb','A','Dm','A'];M=Mix(len(PR)*4*B)
for b,h in enumerate(PR):
    t=b*4*B;c=CH[h];r=ROOT[h]
    for q,m in [(0,r),(2,r+7 if r+7<48 else r-5)]+([(3.5,r+1)] if b%4==3 else []):M.add(t+q*B,note(cbp,m,.6,.5,.002,.3,-.1,True));M.add(t+q*B,note(vcp,m+12,.5,.6,.002,.3,-.2,True))
    for q in (1,3,3.5) if b%2 else (1,2.5,3):
        for k,i in enumerate((2,3)):M.add(t+q*B,note(vap,c[i],.3,.5,.002,.2,.2+.1*k,True))
    if b>=8:M.add(t,note(va,c[2],4*B,.2,.4,.6,.3));M.add(t,note(vc,c[1],4*B,.22,.4,.6,-.3))
    M.add(t+1*B,hit('Claves1_Hit_v1_rr1_Sum.wav',.035));
    if b%2:M.add(t+3.5*B,hit('LogDrumHi_MedM_v1_rr1_Sum.wav',.07) if os.path.exists(os.path.join(P,'LogDrumHi_MedM_v1_rr1_Sum.wav')) else hit('Claves1_Hit_v1_rr2_Sum.wav',.03))
MEL=[(0,0,74,.5),(0,.5,77,.5),(0,1,81,1),(0,2.5,80,.5),(0,3,81,1),(2,0,79,.5),(2,.5,82,.5),(2,1,86,1),(3,0,85,.5),(3,1,81,.5),(3,2,76,1),(4,0,74,.5),(4,.5,77,.5),(4,1,81,1),(4,2.5,80,.5),(4,3,81,1),(6,0,79,.5),(6,1,82,.5),(6,2,87,1),(7,0,85,1),(7,2,81,1),(11,0,74,.5),(11,1,69,.5),(11,2,74,1),(14,0,74,.5),(14,.5,77,.5),(14,1,81,1),(14,2.5,80,.5),(14,3,81,1),(15,0,85,.5),(15,1,88,.5)]
for b,q,m,d in MEL:M.add((b*4+q)*B,note(vnp,m,.4,.95,.002,.25,-.05,True))
for b,q,m,d in [(8,0,74,3),(8,3,72,1),(9,0,69,4),(10,0,70,2),(10,2,74,2),(12,0,75,2),(12,2,79,2),(13,0,76,2),(13,2,73,2)]:M.add((b*4+q)*B,note(vln,m,d*B*.96,.3,.1,.3,.1))
save('m_dia',M.loop(.32,.45),'96k',.75,True)
# ---- votación: un latido que aprieta ----
B=60/76;PR=['Dm','Dm','Eb','Eb','Dm','Dm','Gm','A','Bb','Bb','Eb','A'];M=Mix(len(PR)*4*B)
for b,h in enumerate(PR):
    t=b*4*B;c=CH[h];r=ROOT[h]
    for q in (0,2):M.add(t+q*B,timp(38 if h!='A' else 45,3,.3 if b<8 else .42));M.add(t+(q+.33)*B,timp(38 if h!='A' else 45,1,.26))
    M.add(t,note(cbt,r if r<44 else r-12,4*B,.4,.3,.8));M.add(t,note(vat,c[2],4*B,.2+.012*b,.4,.7,.25));M.add(t,note(vnt,c[3]+(12 if b>=6 else 0),4*B,.14+.012*b,.4,.7,-.25))
    if b>=4:M.add(t,note(hn,c[1],4*B,.3,.6,.9,.1))
    for q in range(8):M.add(t+q*B/2,note(vcp,r+12 if r<40 else r,.2,.34 if q%2 else .5,.002,.1,-.15,True))
save('m_voto',M.loop(.45,.7),'96k',.82,True)
# ---- remates ----
def st(n,sec,parts,wet=.5,t=.8,peak=.85):
    M=Mix(sec)
    for x,a in parts:M.add(x,a)
    save(n,M.one(wet,t),'96k',peak,False)
arp=lambda t0,ms,dt,g=.8:[(t0+i*dt,note(harp,m,1,g,.002,.3,-.3+.6*i/len(ms),True)) for i,m in enumerate(ms)]
st('s_pueblo',8,arp(0,[50,57,62,66,69,74,78,81,86],.09)+[(.8,note(hn,m,1.4,.6,.03,.3)) for m in (50,57,62)]+[(2.3,note(hn,m,.7,.6,.03,.2)) for m in (55,59,62)]+[(3.1,note(hn,m,3.2,.75,.03,1)) for m in (50,57,66)]+[(3.1,note(va,m,3.2,.4,.1,1)) for m in (62,66,69)]+[(.8,note(vln,78,1.4,.5,.05,.3)),(2.3,note(vln,79,.7,.5,.05,.2)),(3.1,note(vln,81,3.2,.6,.05,1)),(.8,timp(38,3,.4)),(3.1,timp(38,3,.6))]+arp(3.2,[74,78,81,86,90],.12,.6))
st('s_lobos',8,[(0,hit('gongHit_f.wav',.5)),(0,note(cbt,26+12,5,.8,.1,1.5))]+[(.2,note(tb,m,2.2,.7,.2,.5)) for m in (38,45,50)]+[(2.6,note(tb,m,3.4,.85,.2,1.5)) for m in (38,44,51)]+[(.2,note(vnt,m,6,.22,1.5,1.2)) for m in (74,75)]+[(0,timp(38,3,.6)),(2.6,timp(38,4,.7))],.5,1)
st('s_amor',7,arp(0,[46,53,58,62,65,70,74],.16,.7)+arp(3,[50,57,62,66,69,74,78],.16,.7)+[(.3,note(vln,77,1.6,.5,.15,.3)),(1.9,note(vln,74,1.1,.5,.1,.3)),(3,note(vln,78,3,.55,.15,1.2)),(.0,note(vc,46,3,.4,.3,.5)),(3,note(vc,50,3.3,.4,.3,1.2))],.6,1)
st('s_bufon',5,[(i*.19,note(vnp,m,.3,.9,.002,.2,-.1,True)) for i,m in enumerate([74,73,74,77,76,77,81,80,81])]+[(i*.38,note(cbp,m,.4,.42,.002,.2,.1,True)) for i,m in enumerate([38,45,38,45,38])]+[(1.9,note(vnp,86,.3,1.1,.002,.2,0,True)),(1.9,note(cbp,38,.4,.5,.002,.2,0,True)),(1.95,hit('Tamb1-Shake_v1_rr1_Sum.wav',.25) if os.path.exists(os.path.join(P,'Tamb1-Shake_v1_rr1_Sum.wav')) else note(vnp,81,.3,.6))],.35,.5)
st('s_muerte',6,[(0,hit('gongHit_p.wav',.35)),(0,note(cb,38,3.5,.7,.05,1.5)),(0,note(vc,45,3.5,.5,.1,1.5)),(0,note(vc,51,3.5,.4,.1,1.5)),(0,timp(38,3,.55)),(.45,timp(38,2,.3)),(1.2,note(vln,75,1.2,.4,.2,.4)),(2.4,note(vln,74,2,.4,.15,1.2))],.6,1)
st('s_suceso',4.5,[(0,hit('BellTree_Stroke1_v1_Sum.wav',.35)),(.2,hit('susCymb1-hit-bell_pp.wav',.15))]+arp(.3,[62,65,68,71,74,77,80,83],.07,.6)+[(1,note(vat,56,2,.3,.4,1)),(1,note(vat,62,2,.3,.4,1))],.6,.9,.7)
st('s_alivio',4,arp(0,[57,62,66,69,74],.13,.7)+[(.2,note(va,m,2,.35,.3,.9)) for m in (54,57,62)],.5,.8,.65)
