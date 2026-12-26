# texpacktest.js 가 부른다: ASTC 블록을 다른 해독기(texture2ddecoder)로 풀어 원본과 견준다
import sys,json,base64,numpy as np,texture2ddecoder as D
from PIL import Image
bad=0
for f,W,H,w,h,b,o in json.load(open(sys.argv[1])):
    r=np.frombuffer(D.decode_astc(base64.b64decode(b),W,H,4,4),np.uint8).reshape(H,W,4)[...,[2,1,0,3]]
    o=np.frombuffer(base64.b64decode(o),np.uint8).reshape(h,w,4)
    if (W,H)!=(w,h):print("  ",f,"늘림");continue
    m=o[...,3]>=96;d=(r[...,:3].astype(int)-o[...,:3])[m];p=10*np.log10(65025/((d**2).mean()+1e-9));a=abs(r[...,3].astype(int)-o[...,3]);print("  ",f,f"{w}x{h}","PSNR %.1f"%p,"크게 틀린 점 %.3f%%"%((abs(d)>24).mean()*100),"투명 평균 %.2f"%a.mean())
    bad+=p<34
    if f=="TEXT" or "broad" in f:Image.fromarray(r).save(sys.argv[2]+"/astc-"+f.split("/")[-1].split(".")[0]+".png")
sys.exit(1 if bad else 0)
