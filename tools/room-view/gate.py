#!/usr/bin/env python3
"""문밖 그림: python3 tools/room-view/gate.py <조각 폴더>
본관 정면 두 자리(gate0, gate1)에서 광장 쪽을 찍은 조각의 가운데 띠를 잘라 낮하늘을 채운다. tex/view/gate1.webp(1번 출입구 밖), gate5.webp(5번 출입구 밖. 문 앞이 아니라 60m 옆에서 같은 쪽을 찍은 것, 문 앞 조각 five0 이 있으면 그것을 쓴다). 둘 다 1100 x 550, 지평선이 가운데"""
import sys,math
from pathlib import Path
import numpy as np,cv2
from PIL import Image
src=Path(sys.argv[1]);OUT=Path(__file__).resolve().parent.parent.parent/'tex'/'view'
for name,to in (('gate0','gate1'),('five0' if (src/'day-five0-b.png').exists() else 'gate1','gate5')):
    b,w=(cv2.imread(str(src/f'day-{name}-{k}.png')) for k in 'bw')
    if b is None:print('없음',name);continue
    b=b.astype(np.float32);d=(w.astype(np.float32)-b).max(2);bg=np.percentile(d[d>d.max()*.8],50) if d.max()>60 else 255;a=1-np.clip(d/bg,0,1);n=b.shape[0]
    y=int((1-math.tan(math.radians(-2))/math.tan(math.radians(37)))/2*n);y0=y-n//4;t=np.clip((np.arange(n//2)/(n/4))[:,None,None],0,1)
    sky=np.array([222,176,130],np.float32)*(1-t)+np.array([246,236,224],np.float32)*t;a=a[y0:y0+n//2,:,None];c=np.clip(b[y0:y0+n//2]+sky*(1-a),0,255)
    im=Image.fromarray(c[...,::-1].astype(np.uint8));f=OUT/(to+'.webp');im.save(f,quality=82,method=6);print(f.name,im.size,f.stat().st_size//1024,'KB')
