import numpy as np, wave, sys, json
w=wave.open('audio16k.wav'); sr=w.getframerate(); x=np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).astype(np.float32)/32768
hop=160; n=len(x)//hop; e=np.array([np.sqrt(np.mean(x[i*hop:(i+1)*hop]**2)+1e-10) for i in range(n)])
db=20*np.log10(e); floor=np.percentile(db,10); thr=floor+float(sys.argv[1]) if len(sys.argv)>1 else floor+14
sp=db>thr
# close tiny gaps < 80ms, drop islands < 60ms
isl=[];i=0
while i<n:
    if sp[i]:
        j=i
        while j<n and sp[j]: j+=1
        isl.append([i*hop/sr,j*hop/sr]); i=j
    else: i+=1
m=[]
for a,b in isl:
    if m and a-m[-1][1]<0.08: m[-1][1]=b
    else: m.append([a,b])
m=[[round(a,2),round(b,2)] for a,b in m if b-a>=0.06]
json.dump(m,open('islands.json','w'))
print('floor',round(floor,1),'thr',round(thr,1),'islands',len(m),'speech',round(sum(b-a for a,b in m),1))
