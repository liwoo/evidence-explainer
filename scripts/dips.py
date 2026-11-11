# python3 dips.py a b : list energy dips (5ms hop, 30ms smoothing) inside [a,b]
import numpy as np, wave, sys
w=wave.open('audio16k.wav'); sr=w.getframerate(); x=np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).astype(np.float32)/32768
a,b=float(sys.argv[1]),float(sys.argv[2]); hop=80
seg=x[int(a*sr):int(b*sr)]; n=len(seg)//hop
e=np.array([np.sqrt(np.mean(seg[i*hop:(i+1)*hop]**2)+1e-10) for i in range(n)]); db=20*np.log10(e)
k=6; s=np.convolve(db,np.ones(k)/k,mode='same')
out=[]
for i in range(k,n-k):
    if s[i]==s[i-k:i+k+1].min() and s[i]<np.median(s)-8: out.append((a+i*hop/sr, s[i]))
print(' '.join(f'{t:.2f}({d:.0f})' for t,d in out), '| median', round(float(np.median(s)),1))
