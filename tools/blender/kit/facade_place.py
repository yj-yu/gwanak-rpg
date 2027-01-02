#!/usr/bin/env python3
"""외벽 부품 자리잡기 3단계: 훑은 벽(facade_scan.py)에 규칙대로 부품을 붙여 kit/facade-place.gz 를 만든다.

    node tools/blender/kit/facade_dump.cjs /tmp/fac/dump          # 게임을 띄워 벽 메시 받기(약 5분)
    python3 tools/blender/kit/facade_place.py /tmp/fac/dump       # 벽 훑기와 자리 고르기(약 3분). 뒤에 동 번호를 적으면 그 동만(시험용. FACADE_OUT 에 적은 파일로만 쓴다)
    python3 tools/blender/kit/facade_place.py /tmp/fac/dump --patch 71 52   # 있던 자료에서 그 동만 새로(벽을 고친 동이 몇 개뿐일 때. 받기도 facade_dump.cjs <폴더> 71 52 로 줄일 수 있다)

규칙(실제 관악캠퍼스에서 흔한 모습. 동별 기록이 있으면 RECORD 가 우선, 나머지는 추정):
- 실외기는 뒤와 옆 벽, 창 아래 받침대나 땅에 줄지어. 정면에는 거의 없다. 오래된 동에 많고 유리 건물에는 없다
- 홈통은 모서리와 12~18m 간격. 창이 없는 세로 띠를 찾아 지붕 아래부터 땅까지
- 뒷문, 기계실 두 짝 문, 루버, 배전함은 1층 뒤쪽 평평한 바닥에
- 창과 유리, 이미 있는 부속(다른 모듈이 만든 홈통, 간판, 난간)과 겹치면 놓지 않는다
난수는 동 번호로 정해 다시 돌려도 같다."""
import gzip, json, math, os, random, sys, time
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from facade_scan import *

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../.."))
S = lambda t: set(t.split())
# 지은 때(추정 포함). 오래된 동일수록 실외기와 배관이 많다
OLD = S("1 2 3 5 6 7 8 9 10 11 13 14 15 16 18 19 21 22 23 24 25 26 27 29 30 31 33 34 35 36 37 40 41 42 44 45 46 47 48 48-1 49 50 51 52 52-1 53 54 55 56 60 62 65 66 71 80 81 100 102 104 105 109 111 121 122 123 124 125 127 130 131 132 133 134 135 136 137 142 220 900 901 902 903 904 905 906 918 919 920 921 922 923 924 925 926 931 932 933 934 935")
NEW = S("12 17 20 28 32-1 38 39 43 43-1 43-2 58 59 59-1 62-1 64 67 70 72 73 74 75 75-1 83 84 86 101 103 113 126 129 137-1 137-2 138 140-2 143 150 151 152 152-1 153 221 222 223 301 302 303 310 316 915 916 917 940 941 942 943 944 945 946 950")
DORM = S("900 901 902 903 904 905 906 915 916 917 918 919 920 921 922 923 924 925 926 931 932 933 934 935 122")
FOOD = S("63 75-1 76 101 109 113 220 301 302 310 38 39 65 74 137 153 200 500 901 919 921 30-2 140")
WORK = S("33 40 41 42 44 45 46 47 48 48-1 49 51 52 52-1 52-2 207 105-1 105-2 128 139 330 331 PP2 75 203")
WET = S("18 19 22 23 24 25 26 27 21 29 30 31 33 34 35 36 37 41 42 45 56 104 105 131 133 135 142 143 200 203 220 500 501 502 503 504 80 81 85")  # 실험실: 배기구와 배관이 많다
# 거리뷰, 로드뷰 기록에 있는 것(/tmp/ctx/observations.md 와 project/reviews/campus-realism). 값은 규칙 세기에 더한다
RECORD = {"9": {"ac": .4}, "29": {"guard": 1, "pipe": 1, "ac": .5}, "47": {"ac": .6}, "52": {"copper": 1, "box": 1, "duct": 1}, "52-1": {"copper": 1, "box": 1}, "75-1": {"row": 1}, "906": {"dp": 1}, "921": {"row": 1, "ac": .3}, "924": {"row": 1, "ac": .3},
          "931": {"rack": 1}, "932": {"rack": 1}, "933": {"rack": 1}, "934": {"rack": 1}, "935": {"rack": 1}, "35": {"noac": 1}, "221": {"dp": 1}, "14": {"dp": 1}, "18": {"dp": 1}, "904": {"dp": 1, "brown": 1}, "905": {"dp": 1, "brown": 1}}  # 904, 905: 모서리마다 갈색 홈통(zone-south.js 가 이미 그림). 가운데 것만 같은 색으로 더한다
# 2026년 로드뷰와 맞춰 벽을 다시 지은 동(project/reviews 의 카카오 로드뷰 대조). 기록에 없는 큰 것(비상계단, 차양, 셔터)은 더하지 않고 길 쪽 실외기도 줄인다
SEEN = S("71 80-1 86 137-1 52-1 49 53 55 50 222 82 70 140-1 140-2 221 151 60 73 102 62-1 103 302 301 300 312 316 331 34 36 39 44 44-1 38 133 131 105 43-1 30-2 35 13 12 3 4 5 10 16 16-1 15-1 17 83 57 57-1 58 223 24 22 23 25 27 28 500 129 200 75 21 20 143 18 19 142 29 138 139 900 901 902 903 904 905 918 915 916 946 919 922 924 921 925 931 935 940 941")
SKIP = S("62 62-1 151 70 103 129 73 149 150 32 100 20-21")  # 실물에 부속이 거의 없거나 벽과 창을 셰이더로 그려 훑을 수 없는 동(도서관 둘, 미술관, 박물관, 규장각, 상산, 문화관, 본부석, 공사 중인 32동, 유리 셸 100동)
# 로드뷰에서 부품이 없다고 본 벽: 동 -> [(바깥 법선 x, z, 뺄 부품(None 이면 모두), 이 높이 위만)]. 21동 서쪽과 20동 북서쪽은 창과 상자 발코니로 새로 지은 면(1212805260, 1212805284),
# 13동 남동쪽은 위층 창 밑에 받침대 실외기가 없다(1212805189)
ABSENT = {"21": [(-.92, -.38, None, 0)], "20": [(-.68, -.73, None, 0)], "13": [(.41, .91, S("ac-1fan ac-tail ac-bracket"), 80)]}
NODOOR = S("43-2 100")  # 모듈이 문을 따로 만든 동
# 늘어나는 부품의 방식: 1 가로, 2 가로 세로, 3 셋 다
MODE = {"ac-bracket": 1, "gutter": 1, "sill": 1, "drip": 1, "shade": 1, "mat": 1, "ramp-rail": 1, "coping": 1, "canopy-glass": 3, "canopy-steel": 3, "canopy-conc": 3, "duct-rise": 3}
for k in "ac-line ac-trunk ac-drain dp-round dp-rect pipe louver guard screen win-shutter blind door-auto door-glass shutter sign-base conduit joint-cover stair-legs ac-base".split(): MODE[k] = 2
LOW = S("ac-base ac-1fan ac-2fan ac-vrf dp-foot door-auto door-glass door-steel door-steel2 shutter gas-meter stair-fire ladder mat ramp-rail box-elec")  # 밑동에 흙때


def hexc(s): return int(s, 16)


class Site:
    """동 하나"""
    def __init__(self, dump, b, kind):
        self.dump, self.b = dump, b; self.dong = b["dong"] or ""; self.R = random.Random(f"facade{b['dong'] or b['name'] or b['i']}"); mesh = dump.load(b); self.out = []; self.log = {}
        self.walls = [Wall(dump, b, mesh, i, a, c, kind) for i, (a, c) in enumerate(edges(b["p"])) if math.dist(a, c) > 1.6]
        self.old = 1. if self.dong in OLD else .08 if self.dong in NEW else .45; self.rec = RECORD.get(self.dong, {}); self.dorm = self.dong in DORM or b["k"] == "dorm"
        fl = max(1, b["fl"] or 1); self.fh = min(4.6, max(2.9, (b["h"]-1.1)/fl)) if fl > 1 else 3.6
        tot = sum((w.C > 0).sum() for w in self.walls) or 1; self.glassy = sum((w.C == 2).sum() for w in self.walls)/tot
        rgb = np.concatenate([w.rgb[w.C[2::4, 2::4] == 1][::7] for w in self.walls]+[np.full((1, 3), .4)]); self.color = np.median(rgb, 0); r, g, bl = self.color; self.brick = r > bl*1.55 and r > .06
        self.roles()

    def roles(self):
        """앞, 옆, 뒤: 문과 길을 보고 정한다"""
        b = self.b; door = b["walk"] or b["door"] or b["propDoor"]
        for w in self.walls:
            mx, _, mz = w.world(w.L/2, 0, 0); n = w.n; w.street = min((d for d in (self.road(mx, mz, n)) if d), default=99); w.doorDist = 99
            if door:
                q = ((door[0]-w.o[0])*w.t[0]+(door[1]-w.o[1])*w.t[1], (door[0]-w.o[0])*n[0]+(door[1]-w.o[1])*n[1]); u = min(max(q[0], 0), w.L); w.doorDist = math.hypot(q[0]-u, q[1]) if q[1] > -2 else 99; w.doorU = u
        m = min((w.doorDist for w in self.walls), default=99)
        for w in self.walls:
            w.main = w.doorDist < min(35, m+.5) and w.L > 3
            w.role = "front" if w.main or (w.street < 26 and w.L > 14) else "side" if w.street < 48 else "back"
        if not any(w.role == "back" for w in self.walls) and len(self.walls) > 2:
            far = max((w for w in self.walls if not w.main and w.L > 5), key=lambda w: (w.street, w.doorDist if w.doorDist < 99 else 60), default=None)
            if far: far.role = "back"

    def road(self, x, z, n):
        for r in self.dump.ROADS:
            for (ax, az), (bx, bz) in zip(r, r[1:]):
                if min(abs(ax-x), abs(bx-x)) > 90 or min(abs(az-z), abs(bz-z)) > 90: continue
                dx, dz = bx-ax, bz-az; L = dx*dx+dz*dz or 1
                for k in (min(1, max(0, ((x-ax)*dx+(z-az)*dz)/L)),):
                    px, pz = ax+dx*k-x, az+dz*k-z; d = math.hypot(px, pz)
                    if d < 70 and (px*n[0]+pz*n[1]) > d*.45: yield d

    # ── 놓기 ─────────────────────────
    def put(self, w, part, u, v, d, size=None, c=None, y=0, r=0, far=0, k=0):
        """v 는 w.y0 에서 잰 높이(m)"""
        self.out.append(dict(w=w.i, p=part, u=u, v=v, d=d, s=size, c=c, y=y, r=r, f=far, k=k)); self.log[part] = self.log.get(part, 0)+1

    def ground(self, w, u0, u1, d0=0, d1=.6):
        a, b = w.floor(max(0, u0), min(w.L, u1), d0, d1); return a-w.y0, b-w.y0

    def top(self, w, u0, u1):
        """세로 띠의 벽 꼭대기 높이"""
        a = min(max(0, int(u0/RES)), w.W-1); s = w.C[:, a:max(a+1, int(u1/RES))] > 0; r = np.nonzero(s.mean(1) > .6)[0]; return (r[-1]+1)*RES if len(r) else 0

    def strip(self, w, u, half, v0, v1, over=.06, share=.93):
        """세로 관을 붙일 띠. (벽 깊이, 가장 튀어나온 깊이) 또는 None. 층 띠처럼 조금 튀어나온 것은 넘어간다"""
        if u-half < .02 or u+half > w.L-.02 or v1-v0 < 1.2: return None
        s = w.rect(u-half, u+half, v0, v1); C, D = np.where(w.glass[s], 2, w.C[s]), w.D[s]
        if C.size == 0 or w.occ[s].any() or (C == 2).any() or (C == 0).any() or (w.gap[s] < .30).mean() > .03: return None
        m = float(np.median(D)); hi = float(D.max())
        if hi-m > over or ((np.abs(D-m) < .03) & (C == 1)).mean() < share or m-D.min() > .12: return None
        return m, hi

    def run(self):
        w = self.walls
        if not w: return
        self.punched(); self.entrance(); self.stairs(); self.gutters(); self.pipes(); self.service(); self.ac(); self.windows(); self.vents(); self.small(); self.tops()
        for nx, nz, parts, low in ABSENT.get(self.dong, []):
            bare = {q.i for q in w if q.n[0]*nx+q.n[1]*nz > .95}; self.out = [o for o in self.out if not (o["w"] in bare and o["v"] > low-w[0].y0 and (parts is None or o["p"] in parts))]

    def free(self):
        """훑은 배열을 놓아 준다(동마다 수십 MB)"""
        for w in self.walls:
            for k in ("C", "D", "rgb", "occ", "front", "gap", "glass", "fl", "base", "step", "win", "pw", "ent"): w.__dict__.pop(k, None)

    def punched(self):
        """벽마다 층별 창 목록과 층 바닥"""
        for w in self.walls:
            w.pw = [q for q in w.win if .5 < q["u1"]-q["u0"] < 14 and .45 < q["v1"]-q["v0"] < 3.3 and q["fill"] > .72]
            w.ent = [(q["u0"]-1.8, q["u1"]+1.8) for q in w.win if q["v1"]-q["v0"] > 1.9 and q["u1"]-q["u0"] > 1.1 and q["v0"] < self.ground(w, q["u0"], q["u1"], 0, .5)[1]+.4]  # 바닥까지 내려온 유리문 둘레: 설비를 두지 않는다
            if w.doorDist < 12: w.ent.append((w.doorU-2.4, w.doorU+2.4))
            for q in w.pw:
                q["f"] = self.ground(w, q["u0"], q["u1"], 0, .5)[1]; q["wall"] = None; u0, u1, v0, v1 = q["u0"], q["u1"], q["v0"], q["v1"]; q["glass"] = (u0, u1, v0, v1)
                near = []
                for box in ((u0-.12, u1+.12, v0-.65, v0-.30), (u0-.12, u1+.12, v0-.35, v0-.12), (u0-.55, u0-.25, v0, v1), (u1+.25, u1+.55, v0, v1)):
                    s = w.rect(*box); c = w.C[s] == 1
                    if c.size and c.mean() > .7: near.append(float(np.median(w.D[s][c])))
                near = [z for z in near if -.03 < z-q["d"] < .6]  # 유리에서 60cm 넘게 나온 것은 이 창의 벽이 아니다(아래층 지붕, 앞 기둥)
                if not near: continue
                q["wall"] = min(near)
                if q["d"] > q["wall"]-.05: continue
                # 들어간 창: 창틀까지 넓혀 진짜 뚫린 자리를 찾는다(창대석과 방범창이 틀 위에 걸치지 않게). 옆 창의 유리 앞에서 멈춘다
                def deep(*box): s = w.rect(*box); return w.D[s].size > 0 and float(np.median(w.D[s])) < q["wall"]-.035 and (w.C[s] == 2).mean() < .3 and (w.C[s] == 0).mean() < .3
                for _ in range(7):
                    if deep(u0+.1, u1-.1, v0-.05, v0): v0 -= .05
                    if deep(u0+.1, u1-.1, v1, v1+.05): v1 += .05
                    if deep(u0-.05, u0, v0+.1, v1-.1): u0 -= .05
                    if deep(u1, u1+.05, v0+.1, v1-.1): u1 += .05
                q.update(u0=u0, u1=u1, v0=v0, v1=v1)

    def busy(self, w, u0, u1): return any(a < u1 and u0 < b for a, b in w.ent)

    # ── 입구 ─────────────────────────
    def digits(self, w, u, v, d):
        """동 번호 판과 숫자. 네다섯 글자는 판 안에 들게 줄인다"""
        t = self.dong; n = len(t); k = {4: .88, 5: .76}.get(n, 1); st = .115*k; self.put(w, "num-plate", u, v, d)
        for i, ch in enumerate(t): self.put(w, "dash" if ch == "-" else "d"+ch, u+(i-(n-1)/2)*st, v+.065+.085*(1-k), d+.0186, k=0 if k == 1 else k)

    def busy(self, w, u0, u1): return any(a < u1 and u0 < b for a, b in w.ent)

    # ── 입구 ─────────────────────────
    def entrance(self):
        R = self.R; ws = sorted((w for w in self.walls if w.main), key=lambda w: w.doorDist)
        self.door = None
        for w in ws[:2]:
            # 문 자리: 바닥까지 내려온 유리 가운데 입구 점에 가까운 것
            best = None
            for q in w.win:
                if q["v1"]-q["v0"] < 1.9 or q["u1"]-q["u0"] < 1.7: continue
                uc = min(max(w.doorU, q["u0"]+1.0), q["u1"]-1.0); lo, hi = self.ground(w, uc-1, uc+1, max(0, -.0), .8)
                if q["v0"] > hi+.45 or q["v1"] < hi+2.05 or hi-lo > .25: continue
                e = abs(uc-w.doorU)
                if e < 9 and (best is None or e < best[0]): best = (e, q, uc, hi)
            if best: self.door = (w, best[2], best[3], best[1]); break
        if self.door:
            w, uc, f, q = self.door; s = w.rect(uc-1.2, uc+1.2, f+.3, f+2.0); D = w.D[s]; C = w.C[s]
            plain = self.dong not in NODOOR and w.front[s].mean() < .01 and (w.gap[s] < 1.5).mean() < .02 and (C == 2).mean() > .86 and float(np.percentile(D, 98)-np.percentile(D, 2)) < .05 and q["u1"]-q["u0"] > 2.0 and q["d"] > -3.2  # 문짝이 따로 없는 통유리
            if plain:
                wide = min(3.2, q["u1"]-q["u0"]-.1); h = min(2.6, q["v1"]-f-.02); d = float(np.percentile(D, 98))+.012; uc = min(max(uc, q["u0"]+wide/2), q["u1"]-wide/2)
                if wide > 2.5 and (self.dong in NEW or R.random() < .6): self.put(w, "door-auto", uc, f+.01, d, (wide, h, 1)); self.put(w, "notice-auto", uc+wide*.125, f+1.42, d+.096)
                else:
                    wide = min(2.0, wide); self.put(w, "door-glass", uc, f+.01, d, (wide, min(h, 2.4), 1))
                    for s_ in (-1, 1): self.put(w, "notice-pull", uc+s_*.32, f+1.30, d+.057)
                w.mark(uc-wide/2, uc+wide/2, f, f+h); self.put(w, "mat", uc, f+.004, d, (min(1.8, wide), 1, 1)); self.canopy(w, uc, f+h+.18, wide+.8, d)
        w, uc, f = (self.door[0], self.door[1], self.door[2]) if self.door else (ws[0], ws[0].doorU, self.ground(ws[0], ws[0].doorU-.5, ws[0].doorU+.5)[1]) if ws else (None, 0, 0)
        if not w: return
        # 번호 판, 벽부등, 연결송수구, 감시 카메라: 입구 양옆 빈 벽
        def near(wd, v0, v1, lo=1.3, hi=9, pad=.04):
            for r in np.arange(lo, hi, .15):
                for s_ in (1, -1):
                    u = uc+s_*r; d = w.blank(u-wd/2-pad, u+wd/2+pad, v0, v1)
                    if d is not None: return u, d
        if self.dong and len(self.dong) < 6:
            p = near(.52, f+2.2, f+2.6) or near(.52, f+1.6, f+2.0)
            if p: self.digits(w, p[0], f+2.25 if w.blank(p[0]-.3, p[0]+.3, f+2.2, f+2.6) is not None else f+1.65, p[1]); w.mark(p[0]-.3, p[0]+.3, f+1.6, f+2.65)
        if (self.b["fl"] or 1) >= 3:
            p = near(.50, f+.62, f+1.12, 2.2, 16)
            if p: self.put(w, "fire-inlet", p[0], f+.80, p[1]); w.mark(p[0]-.3, p[0]+.3, f+.6, f+1.15)
        for s_ in (1, -1):
            for r in np.arange(1.5, 4, .15):
                u = uc+s_*r; d = w.blank(u-.09, u+.09, f+2.1, f+2.45)
                if d is not None: self.put(w, "lamp-wall", u, f+2.15, d); w.mark(u-.12, u+.12, f+2.05, f+2.5); break
        p = near(.16, f+2.9, f+3.25, .6, 6)
        if p: self.put(w, "cctv-dome", p[0], f+3.10, p[1]); w.mark(p[0]-.1, p[0]+.1, f+2.9, f+3.3)
        p = near(.24, f+1.35, f+1.7, 1.2, 5)
        if p and R.random() < .7: self.put(w, "notice-smoke", p[0], f+1.38, p[1]); w.mark(p[0]-.14, p[0]+.14, f+1.3, f+1.75)
        p = near(.20, f+1.05, f+1.35, 1.1, 3)
        if p and R.random() < .6: self.put(w, "card-reader", p[0], f+1.10, p[1]); w.mark(p[0]-.1, p[0]+.22, f+1.0, f+1.4)

    def canopy(self, w, u, v, wide, d0, deep=1.4, kind=None):
        """문 위에 내민 것이 없고 벽이 비면 캐노피"""
        if u-wide/2 < .05 or u+wide/2 > w.L-.05: wide = 2*min(u-.05, w.L-.05-u)
        if wide < 1.2: return False
        s = w.rect(u-wide/2, u+wide/2, v-.1, v+1.0); wall = w.D[s]; m = float(np.median(wall)) if wall.size else -99
        if m < -5 or float(wall.max())-m > .35 or w.occ[s].any() or w.front[s].any() or (w.gap[s] < deep+.3).mean() > .02: return False
        if kind:  # 옆 창을 가리면 좁게, 그래도 가리면 두지 않는다
            band = lambda x: w.rect(u-x/2-.05, u+x/2+.05, v-.22, v+.32); glass = lambda x: ((w.C[band(x)] == 2) | w.glass[band(x)]).any()
            if glass(wide):
                if wide > 1.35 and not glass(1.3): wide = 1.3
                else: return False
        k = kind or ("canopy-glass" if self.glassy > .45 or self.dong in NEW else self.R.choice(("canopy-steel", "canopy-conc", "canopy-steel"))); rod = 1.0 if k != "canopy-conc" else 1
        self.put(w, k, u, v+(.12 if k == "canopy-glass" else 0), m+deep/2, (wide, rod, deep), c=None if k == "canopy-glass" else self.R.choice((None, 0xe8e6e0, 0xd2d4d3))); w.mark(u-wide/2, u+wide/2, v-.15, v+(1.15 if k != "canopy-conc" else .3)); return True

    # ── 비상계단, 사다리 ─────────────────────────
    def stairs(self):
        R = self.R; fl = self.b["fl"] or 1
        if self.glassy < .5 and 3 <= fl <= 6 and self.old >= 1 and R.random() < .55 and self.dong != "926" and self.dong not in SEEN:  # 926동은 이미 있다
            for w in sorted((w for w in self.walls if w.role != "front" and w.L > 5.2), key=lambda w: (w.role != "back", w.L)):
                for u in np.arange(2.5, w.L-2.5, .5):
                    e0, e1 = self.ground(w, u+1.1, u+2.25, 1.3, 2.4); f0, f1 = self.ground(w, u-2.3, u+2.3, .1, 2.4); n = fl-1; H = self.fh
                    if e1-e0 > .16 or f1 > e1+.12 or e1-f0 > 1.7 or e1+n*H+1 > self.top(w, u-2, u+2): continue
                    d = w.blank(u-2.2, u+2.2, e1+.3, e1+n*H+.9, tol=.06, share=.90)
                    if d is None: continue
                    q = w.rect(u-2.3, u+2.3, e1+.3, e1+n*H+1)
                    if (w.D[q] > d+.10).mean() > .004 or (w.gap[q] < 3.4).mean() > .004: continue
                    if any(w.blank(u+1.68-.52, u+1.68+.52, e1+H*(i+1), e1+H*(i+1)+2.2, tol=.03, share=.93) is None for i in range(n)): continue
                    if e1-f0 > .05: self.put(w, "stair-legs", u, f0-.1, d+.03, (.2, e1-f0+.1, 1))
                    for i in range(n):
                        self.put(w, "stair-fire", u, e1+H*i, d+.03, k=0, size=(1, H/3.6, 1)); self.put(w, "door-steel", u+1.68, e1+H*(i+1)+.01, d, c=0xd8d2c4); self.put(w, "lamp-porch", u+1.68, e1+H*(i+1)+2.25, d)
                    w.mark(u-2.35, u+2.35, f0-1, e1+n*H+2.4); self.stair = (w.i, u); return
        if self.old >= .4 and self.glassy < .5 and R.random() < .34:
            for w in sorted((w for w in self.walls if w.role == "back" and w.L > 5), key=lambda w: -w.L):
                for u in list(np.arange(.7, w.L-.7, .4)):
                    f0, f1 = self.ground(w, u-.4, u+.4, 0, .8); t = self.top(w, u-.35, u+.35); h = t-f1
                    if h < 3 or h > 17: continue
                    s = self.strip(w, u, .42, f1+.05, t-.02, over=.10, share=.9)
                    if not s: continue
                    n = max(1, round(h/2.4)); k = h/(n*2.4)
                    for i in range(n): self.put(w, "ladder" if i == 0 and n > 1 else "ladder-cage" if h > 4.5 else "ladder", u, f1+i*2.4*k, s[1], size=(1, k, 1))
                    w.mark(u-.5, u+.5, f1, t); return

    # ── 처마 물받이 ─────────────────────────
    def gutters(self):
        """낮은 옛 건물 뒤와 옆: 지붕 끝이 곧은 구간에 물받이. 홈통은 pipes 가 그 밑까지 올린다"""
        b = self.b; self.gut = set()
        if (b["fl"] or 1) > 2 or b["h"] > 9.5 or self.old < .4 or self.glassy > .5 or self.R.random() > .8: return
        c = self.R.choice((None, 0xe9e8e2, 0x8f8578, 0xb9bcbb))
        for w in self.walls:
            if w.L < 3 or w.main: continue
            n = int(w.L/.25); q = []
            for i in range(n):
                t = self.top(w, i*.25, (i+1)*.25); s = w.rect(i*.25, (i+1)*.25, t-.16, t-.02); C, D = w.C[s], w.D[s]
                q.append((t, float(np.median(D))) if t > 1.8 and C.size and (C > 0).mean() > .97 and (C == 2).mean() < .05 and float(D.max()-D.min()) < .05 and not w.occ[s].any() and (w.gap[s] < .5).mean() < .02 else None)
            i = 0
            while i < n:
                j = i+1
                while q[i] and j < n and q[j] and abs(q[j][0]-q[i][0]) < .06 and abs(q[j][1]-q[i][1]) < .02 and j-i < 24: j += 1
                if q[i] and j-i >= 8: a, e = i*.25, j*.25 if j < n else w.L; self.put(w, "gutter", (a+e)/2, q[i][0]-.15, q[i][1], (e-a, 1, 1), c); self.gut.add((w.i, i//4)); w.mark(a, e, q[i][0]-.17, q[i][0])
                i = max(j, i+1)

    # ── 홈통, 노출 배관, 줄눈 ─────────────────────────
    def pipes(self):
        R = self.R; b = self.b; full = 1 if self.rec.get("dp") else .95 if self.old >= 1 else .55 if self.old > .2 else .25
        rect_ = R.random() < (.35 if self.old >= 1 else .6); cols = ((0xb9a48e, 0x9a9c9b, 0xe8e2d4, 0x7d5a48) if self.brick else (0xd6d5cf, 0xb9bcbb, 0xe6e4dc)); col = R.choice(cols) if not self.rec.get("brown") else 0x7d5a48
        if self.glassy > .6: return
        every = []
        for w in self.walls:
            if w.L < 3.2 or (w.role == "front" and R.random() > .75*full) or (w.role != "front" and R.random() > full): continue
            gap = R.uniform(12, 18); want = [.38, w.L-.38] if w.L > 9 else [R.choice((.38, w.L-.38))]
            if self.rec.get("brown"): want = []
            if w.L > 26: want += [w.L*i/(k+1) for k in (int(w.L/gap),) for i in range(1, k+1)]
            if w.role == "front": want = want[:2] if R.random() < .6 else want[:1]
            used = []
            for q in want:
                for e in sorted(np.arange(-2.4, 2.45, .08), key=abs):
                    u = q+e
                    if any(abs(u-x) < 5 for x in used): break
                    p = w.world(u, 0, 0)
                    if any(math.hypot(p[0]-x, p[2]-z) < 5 for x, z in every): continue  # 꺾인 모서리에 두 벽의 홈통이 나란히 서지 않게
                    f0, f1 = self.ground(w, u-.12, u+.12, 0, .25); t = self.top(w, u-.15, u+.15); s = self.eave(w, u, f1, t, .17 if any(k[0] == w.i for k in self.gut) else 1.25)
                    if s is None or s[2]-f1 < 2.6: continue
                    m, hi, t, capped = s; h = t-f1+.06; n = max(1, round(h/self.fh)); part = "dp-rect" if rect_ else "dp-round"; foot = f1-f0 < .12 and R.random() < .45 and self.soft(w, u, f1); z = f1-.06+(.42+.06 if foot else 0); L = (t-z)/n
                    for i in range(n): self.put(w, part, u, z+L*i, hi, (.2, L, 1), col)
                    if foot: self.put(w, "dp-foot", u, f1-.01, hi, c=col); w.mark(u-.24, u+.24, f0-.1, f1+.25)
                    if not capped: self.put(w, "dp-head", u, t, hi, c=col); t += .5
                    w.mark(u-.14, u+.14, f0-.5, t); used.append(u); every.append((p[0], p[2])); break
        # 노출 배관 묶음(오래된 실험동, 기록이 있는 동)
        n = (2 if self.rec.get("pipe") or self.rec.get("copper") else R.choice((0, 1, 1, 2)) if self.dong in WET and self.old >= 1 else 0)
        for w in R.sample([w for w in self.walls if w.role != "front" and w.L > 7], k=min(n, len([w for w in self.walls if w.role != "front" and w.L > 7]))):
            k = R.choice((2, 3, 4)); half = .07*k+.03
            for _ in range(60):
                u = R.uniform(.8, w.L-.8); f0, f1 = self.ground(w, u-half, u+half, 0, .3); t = self.top(w, u-half, u+half); s = self.strip(w, u, half, f1+.05, t-.05)
                if not s: continue
                c = [0xb0704a]*k if self.rec.get("copper") else R.sample([0xb8bbba, 0x9da1a1, 0xc9c7bd, 0x8e9a86, 0xb8bbba], k); hh = [t-.5-R.choice((0, 0, self.fh)) for _ in range(k)]
                for i in range(k):
                    x = u+(i-(k-1)/2)*.13; m = max(1, round((hh[i]-f1)/3)); L = (hh[i]-f1-.09+.05)/m
                    for j in range(m): self.put(w, "pipe", x, f1-.05+L*j, s[1], (.2, L, 1), c[i])
                    self.put(w, "pipe-elbow", x, hh[i], s[1], c=c[i])
                w.mark(u-half-.03, u+half+.03, f0, t); break
        # 신축 줄눈 커버: 긴 벽 가운데쯤
        for w in self.walls:
            if w.L < 44 or self.old < .4: continue
            for e in sorted(np.arange(-7, 7, .1), key=abs):
                u = w.L/2+e; f0, f1 = self.ground(w, u-.1, u+.1, 0, .2); t = self.top(w, u-.1, u+.1); s = self.strip(w, u, .12, f1+.05, t-.03, over=.03, share=.96)
                if s: self.put(w, "joint-cover", u, f1-.05, s[1], (.2, t-f1+.04, 1), None if not self.brick else 0xd8c8b8); w.mark(u-.13, u+.13, f0, t); break

    def eave(self, w, u, f, t, below=1.25):
        """선홈통 자리: 처마가 있으면 그 밑까지, 없으면 난간 아래 물받이통까지. (벽, 튀어나온 깊이, 위 끝, 처마에 닿음)"""
        s = w.rect(u-.1, u+.1, f, t)
        if s[0].stop-s[0].start < 40 or s[1].stop <= s[1].start: return None
        D = np.median(w.D[s], 1); m = float(np.median(D)); over = np.nonzero(D > m+.12)[0]; top = t-below; cap = below < 1
        if len(over) and over[0]*RES > (t-f)*.55: top = f+over[0]*RES; cap = True
        r = self.strip(w, u, .13, f+.05, top-.02)
        return (*r, top, cap) if r else None

    def soft(self, w, u, f):
        """물받이 돌을 둘 땅: 앞 0.7m 가 평평"""
        a, b = self.ground(w, u-.25, u+.25, .05, .75); return b-a < .07

    # ── 뒷문, 기계실, 배전함, 가스, 덕트 ─────────────────────────
    def spot(self, w, wd, h, z=0, flat=.07, deep=1.0, ends=False, tries=80, near=None, keep=(), sep=9):
        """바닥에 붙는 것의 자리: (u, 바닥, 벽)"""
        R = self.R; us = [R.uniform(wd/2+.15, max(wd/2+.16, w.L-wd/2-.15)) for _ in range(tries)]
        if ends: us = sorted(us, key=lambda u: min(abs(u-3), abs(w.L-3-u)))
        if near is not None: us = sorted(us, key=lambda u: abs(u-near))
        for u in us:
            if any(abs(u-x) < sep for x in keep) or self.busy(w, u-wd/2, u+wd/2): continue
            f0, f1 = self.ground(w, u-wd/2, u+wd/2, .05, deep)
            if f1-f0 > flat: continue
            d = w.blank(u-wd/2-.05, u+wd/2+.05, f1+z+.04, f1+z+h); q = w.rect(u-wd/2, u+wd/2, f1+.1, f1+1.6)
            if d is not None and not w.front[q].any() and (w.gap[q] < deep+.35).mean() < .02: return u, f1, d

    def service(self):
        R = self.R; back = sorted((w for w in self.walls if w.role != "front" and w.L > 4), key=lambda w: (w.role != "back", -w.L)); size = abs(area(self.b["p"])); big = size > 500
        if not back or size < 60: return
        # 철제 비상구 문
        n = min(3, 1+int(sum(w.L for w in back)/70)) if self.glassy < .75 else 1; dc = R.choice((None, 0xcfd6d0, 0xb7c0c4, 0xd8ccb4, 0x9fb0b0)); done = 0; doors = []
        for w in back*2:
            if done >= n: break
            if sum(i == w.i for i, x in doors) >= 1+int(w.L/40): continue
            p = self.spot(w, 1.06, 2.3, ends=True, keep=[x for i, x in doors if i == w.i])
            if not p: continue
            u, f, d = p; doors.append((w.i, u)); self.put(w, "door-steel", u, f+.01, d, c=dc); w.mark(u-.56, u+.56, f-.2, f+2.2); done += 1
            ok = self.canopy(w, u, f+2.42, 1.7, d, .9, "canopy-conc" if self.old >= 1 else "canopy-steel") if R.random() < .55 else False
            if not ok:
                q = w.blank(u-.16, u+.16, f+2.27, f+2.46)
                if q is not None: self.put(w, "lamp-porch", u, f+2.28, q); w.mark(u-.2, u+.2, f+2.2, f+2.5)
            if R.random() < .7: self.put(w, "notice-staff", u-.05, f+1.40, d+.040)
            q = w.blank(u+.58, u+.90, f+1.05, f+1.35)
            if q is not None and R.random() < .6: self.put(w, "card-reader", u+.66, f+1.12, q); w.mark(u+.58, u+.92, f+1.0, f+1.4)
            q = w.blank(u-1.0, u-.6, f+2.6, f+2.9)
            if q is not None and R.random() < .5: self.put(w, "cctv-bullet", u-.8, f+2.78, q); w.mark(u-.95, u-.65, f+2.6, f+3.0)
            q = w.blank(u-.85, u-.62, f+1.3, f+1.7)
            if q is not None and R.random() < .4: self.put(w, R.choice(("notice-smoke", "notice-cctv")), u-.74, f+1.36, q); w.mark(u-.9, u-.6, f+1.3, f+1.75)
        # 기계실: 두 짝 문 옆에 루버와 배전함
        if big and self.glassy < .8 and R.random() < (.9 if self.old >= .4 else .5):
            for w in back:
                if w.L < 7 or sum(i == w.i for i, x in doors) > int(w.L/22): continue
                p = self.spot(w, 1.98, 2.3, keep=[x for i, x in doors if i == w.i], sep=5)
                if not p: continue
                u, f, d = p; self.put(w, "door-steel2", u, f+.01, d, c=dc); w.mark(u-1.02, u+1.02, f-.2, f+2.2); q = w.blank(u-.16, u+.16, f+2.27, f+2.46)
                if q is not None: self.put(w, "lamp-porch", u, f+2.28, q)
                for s_ in R.sample((1, -1), 2):
                    for lw, lh, z in ((1.8, 1.2, .7), (1.2, 1.2, .7), (1.2, .7, 1.4), (.8, .6, 1.6)):
                        x = u+s_*(1.25+lw/2); q = w.blank(x-lw/2-.05, x+lw/2+.05, f+z-.05, f+z+lh+.05)
                        if q is not None: self.put(w, "louver", x, f+z, q, (lw, lh, 1)); w.mark(x-lw/2-.1, x+lw/2+.1, f+z-.1, f+z+lh+.1); break
                p = self.spot(w, .75, 1.95, near=u)
                if p and abs(p[0]-u) < 9: self.electric(w, *p)
                break
        elif R.random() < .6:
            w = back[0]; p = self.spot(w, .75, 1.95)
            if p: self.electric(w, *p)
        # 루버 더: 1층 뒤
        for w in back:
            for _ in range(R.choice((0, 1, 1, 2)) if self.dong in WET or big else 0):
                lw, lh = R.choice(((.9, .6), (1.2, .9), (.6, .6), (1.6, .8))); u = R.uniform(lw/2+.2, w.L-lw/2-.2); f = self.ground(w, u-.3, u+.3)[1]; z = f+R.choice((.35, 2.3, 2.5)); q = w.blank(u-lw/2-.08, u+lw/2+.08, z-.06, z+lh+.06)
                if q is not None: self.put(w, "louver", u, z, q, (lw, lh, 1), c=0xe6e3da if self.brick else None); w.mark(u-lw/2-.1, u+lw/2+.1, z-.1, z+lh+.1)
        # 셔터: 공방, 실험동, 창고
        if self.dong in WORK and self.dong not in SEEN:
            put_ = 0
            for w in back[:5]:
                if put_ >= 2: break
                for ww, hh in ((3.0, 2.8), (2.6, 2.5), (2.2, 2.3)):
                    p = self.spot(w, ww+.1, hh+.42, deep=1.6, flat=.14)
                    if p: put_ += 1; self.put(w, "shutter", p[0], p[1]+.005, p[2], (ww, hh, 1), c=R.choice((None, 0xcfd8dc, 0xb8c4b4))); w.mark(p[0]-ww/2-.1, p[0]+ww/2+.1, p[1]-.2, p[1]+hh+.45); break
        # 가스 계량기와 위로 가는 노란 배관
        if self.dong in FOOD or self.dorm or (self.dong in WET and R.random() < .4):
            for w in back:
                p = self.spot(w, .62, 2.4)
                if not p: continue
                u, f, d = p; self.put(w, "gas-meter", u, f, d); w.mark(u-.34, u+.34, f-.2, f+2.4); x = u+.24; t = self.top(w, x-.06, x+.06); s = self.strip(w, x, .07, f+2.36, t-.4)
                if s and self.old >= .4:
                    m = max(1, round((t-.6-f-2.35)/3)); L = (t-.6-f-2.35)/m
                    for j in range(m): self.put(w, "pipe", x, f+2.35+L*j, s[1]-d+d+.068, (.2, L, 1), 0xe9b71c)
                    self.put(w, "pipe-elbow", x, t-.6+.09, s[1]+.068, c=0xe9b71c); w.mark(x-.08, x+.08, f+2.3, t)
                else: self.put(w, "pipe-elbow", x, f+2.35+.09, d+.068, c=0xe9b71c)
                break
        # 주방 배기 덕트
        if self.dong in FOOD or self.rec.get("duct"):
            for w in back:
                hit = False
                for _ in range(90):
                    u = R.uniform(.7, max(.71, w.L-.7)); f0, f1 = self.ground(w, u-.4, u+.4, 0, 1); t = self.top(w, u-.3, u+.3); s = self.strip(w, u, .34, f1+2.3, t-.02, over=.12, share=.85)
                    z = f1+2.35
                    if not s or t-f1 < 4.2 or w.blank(u-.44, u+.44, z-.48, z+.64, tol=.10, share=.9, need=1.2) is None or w.glass[w.rect(u-.46, u+.46, z-.5, z+.66)].any(): continue
                    m, hi = s; self.put(w, "duct-fan", u, z, hi); L0 = z+.695; n = max(1, round((t+.7-L0)/1.8)); L = (t+.7-L0)/n
                    for j in range(n): self.put(w, "duct-rise", u, L0+L*j, hi+.30, (.45, L, .40))
                    self.put(w, "duct-bend", u, L0+L*n+.75, hi+.60, y=0, r=3141); w.mark(u-.45, u+.45, f1+1.8, t+.5); hit = True; break
                if hit: break

    def electric(self, w, u, f, d):
        """배전함과 위로 올라가는 전선관, 옆에 통신함"""
        R = self.R; self.put(w, "box-elec", u, f+.95, d, c=R.choice((None, 0xe4dcc8, 0xcdd4cf))); w.mark(u-.36, u+.36, f+.85, f+1.9); t = self.top(w, u-.1, u+.1); h = min(t-.6, f+1.8+R.choice((1.2, self.fh, self.fh*2)))
        s = self.strip(w, u, .10, f+1.86, h)
        if s: self.put(w, "conduit", u, f+1.80, s[1], (.2, h-f-1.80, 1)); w.mark(u-.1, u+.1, f+1.8, h)
        for s_ in (1, -1):
            x = u+s_*.75; q = w.blank(x-.24, x+.24, f+1.1, f+1.7)
            if q is not None and R.random() < .7: self.put(w, "box-tel", x, f+1.14, q); w.mark(x-.25, x+.25, f+1.05, f+1.75); break

    # ── 실외기 ─────────────────────────
    def unit(self, w, u, v, d, two=False, wall=False, line=0):
        R = self.R; self.put(w, "ac-2fan" if two else "ac-1fan", u, v, d+.28, y=R.choice((0, 0, 14, -12, 8)), c=R.choice((None, None, 0xf4eee0, 0xeceae6, 0xe6dfcc)))
        if wall: self.put(w, "ac-bracket", u, v, d, (.54 if not two else .59, 1, 1))
        if w.blank(u+.50, u+.64, v+.45, v+.66, occ=False) is not None: self.put(w, "ac-tail", u, v, d)

    def ac(self):
        R = self.R; k = min(1.3, self.old+self.rec.get("ac", 0))
        if self.glassy > .7 and not self.rec: k *= .3
        style = R.random()
        for w in self.walls:
            if w.L < 3 or w.main or self.rec.get("noac"): continue
            role = {"front": .12, "side": .33 if self.dong in SEEN else .55, "back": 1}[w.role]*k
            # 땅에 줄지어
            m = 0
            row = self.rec.get("row") and w.role != "front"; done = 0
            for _ in range(24 if row else int(w.L/16+1.5)):
                if (done >= 2 if row else R.random() > .75*role): continue
                n = R.choice((1, 2, 2, 3, 3, 4, 5, 6)); two = R.random() < .4; pitch = R.uniform(1.18, 1.32); u = R.uniform(.7, max(.71, w.L-pitch*n)); lined = R.random() < .5; pad = R.random() < .3
                for j in range(n):
                    x = u+pitch*j; t2 = two if R.random() < .8 else not two; h = 1.42 if t2 else .70; f0, f1 = self.ground(w, x-.45, x+.45, .1, .62)
                    if x+.7 > w.L or f1-f0 > .32 or self.busy(w, x-.5, x+.6): continue
                    f2, f1 = f0, f1+(.04 if f1-f0 > .05 else .12 if pad else 0)  # 비탈이면 콘크리트 받침으로 수평을 잡는다
                    d = w.blank(x-.50, x+.52, f1+.06, f1+h, need=1.1)
                    if d is None and t2: t2 = False; h = .70; d = w.blank(x-.50, x+.52, f1+.06, f1+h, need=1.1)
                    if d is None or w.front[w.rect(x-.5, x+.5, f1+.1, f1+h)].any(): continue
                    self.unit(w, x, f1, d, t2); m += 1
                    if f1-f2 > .05: self.put(w, "ac-base", x, f2-.06, d+.28, (.98, f1-f2+.06, 1))
                    if lined:  # 위층으로 올라가는 배관
                        g = f1+.62; top = f1+.62+R.choice((1.5, self.fh, self.fh, 2*self.fh)); s = self.strip(w, x+.567, .075, g, min(top, self.top(w, x+.5, x+.63)-.4))
                        if s: hh = min(top, self.top(w, x+.5, x+.63)-.4)-g+.1; self.put(w, "ac-trunk" if style < .35 else "ac-line", x+.567, g-.1, s[1], (.2, hh, 1)); self.put(w, "hole-cap", x+.567, g-.1+hh+.02, s[0]); w.mark(x+.48, x+.66, g, g+hh+.1)
                    w.mark(x-.52, x+.64, f2-.1, f1+h+.05); done += j == 0
            # 창 아래 벽 받침
            share = min(.5, .24*role*(1.9 if self.rec.get("rack") or self.rec.get("ac") else 1)); cols = {}
            for q in w.pw:
                if q["wall"] is None or q["u1"]-q["u0"] > 6 or q["v0"]-q["f"] < 2.4: continue
                key = round((q["u0"]+q["u1"])/2/.8); cols.setdefault(key, R.random() < share)
                if not cols[key] or R.random() > .62 or self.log.get("ac-bracket", 0)+self.log.get("ac-rack", 0) >= (26 if self.old >= 1 else 12): continue
                off = R.choice((0, 0, .3, -.3)) if q["u1"]-q["u0"] > 1.6 else 0; u = (q["u0"]+q["u1"])/2+off; v = q["v0"]-.14-.65-(.06 if R.random() < .5 else .22); d = w.blank(u-.50, u+.64, v-.42, v+.68, tol=.03, share=.95, need=1.1)
                if d is None: continue
                if self.rec.get("rack") or (self.dorm and R.random() < .5): self.put(w, "ac-rack", u, v, d, c=0xf4f4f0); self.unit(w, u, v, d)
                else: self.unit(w, u, v, d, wall=True)
                w.mark(u-.52, u+.66, v-.45, v+.75)
                if R.random() < .6:
                    for h in (v-.50-q["f"], 3., 2., 1.3):
                        if h > 9 or h > v-.50-q["f"]+.01: continue
                        s = self.strip(w, u+.42, .03, v-.50-h+.02, v-.50, over=.08)
                        if s: self.put(w, "ac-drain", u+.42, v-.50-h, s[1], (.2, h, 1), far=60); w.mark(u+.38, u+.46, v-.50-h, v-.5); break
        # 시스템 실외기: 뒤쪽 넓은 땅
        if (self.rec.get("row") or abs(area(self.b["p"])) > 900 and R.random() < .30) and self.glassy < .8:
            for w in sorted((w for w in self.walls if w.role != "front" and w.L > 8), key=lambda w: (w.role != "back", -w.L)):
                n = R.choice((2, 3, 3, 4)); p = self.spot(w, 1.36*n, 1.9, flat=.32, deep=1.3, tries=60)
                if p:
                    u, f, d = p; f0 = self.ground(w, u-.68*n, u+.68*n, .05, 1.3)[0]; f += .08
                    for q in (.51, .85): self.put(w, "ac-base", u, f0-.06, d+q, (1.36*n+.04, f-f0+.06, 1))
                    for j in range(n): self.put(w, "ac-vrf", u+(j-(n-1)/2)*1.36, f, d+.68, c=R.choice((None, 0xf2efe6)))
                    w.mark(u-.7*n, u+.7*n, f-.2, f+1.85); break

    def pane(self, w, q):
        """창 유리 가운데 여닫는 칸 하나(맨 아랫줄에서 고른다)"""
        g0, g1, h0, h1 = q["glass"]; s = w.rect(g0, g1, h0, h1); G = w.C[s] == 2
        if G.size == 0: return None
        def spans(m, lo, hi):
            out = []; i = 0
            while i < len(m):
                j = i
                while j < len(m) and m[j]: j += 1
                if lo <= (j-i)*RES <= hi: out.append((i, j))
                i = j+1
            return out
        rows = spans(G.mean(1) > .55, .55, 2.0)
        if not rows: return None
        r = rows[0]; cols = spans(G[r[0]:r[1]].mean(0) > .6, .4, 1.5)
        if not cols: return None
        c = self.R.choice(cols); return g0+c[0]*RES, g0+c[1]*RES, h0+r[0]*RES, h0+r[1]*RES

    # ── 창 둘레 ─────────────────────────
    def runs(self, w):
        """같은 높이로 붙어 있는 창은 한 줄로 묶는다(창대석 하나). 사이에 기둥이 튀어나오면 나눈다"""
        out = []
        for q in sorted((q for q in w.pw if q["wall"] is not None), key=lambda q: (round(q["v0"]/.08), q["u0"])):
            g = out[-1] if out else None
            if g and abs(q["v0"]-g["v0"]) < .04 and abs(q["v1"]-g["v1"]) < .06 and abs(q["wall"]-g["wall"]) < .015 and -.4 < q["u0"]-g["u1"] < .5 and q["u1"]-g["u0"] < 16:
                s = w.rect(g["u1"], max(g["u1"], q["u0"]), q["v0"]-.12, q["v0"]-.03)
                if not w.D[s].size or (np.abs(w.D[s]-g["wall"]).max() < .02 and not w.occ[s].any()): g["u1"] = q["u1"]; continue
            out.append(dict(q))
            if g and abs(q["v0"]-g["v0"]) < .2 and g["u1"]-.5 < q["u0"] < g["u1"]+.012: out[-1]["u0"] = g["u1"]+.012  # 길이 때문에 끊긴 자리는 맞대기만 한다
        return out

    def windows(self):
        R = self.R; stone = self.glassy < .62; sc = R.choice((0x8d9294, 0x74797c)) if float(self.color @ np.array([.213, .715, .072])) < .035 and not self.brick else 0xffffff if not self.brick else R.choice((0xffffff, 0xf2ece0, 0xe4e6e6)); guard = self.rec.get("guard") or (self.old >= .4 and R.random() < (.85 if self.dorm else .5)); drip = self.old >= 1 and R.random() < .30; shade = .4 <= self.old and self.dong not in SEEN and not self.dorm and (self.b["fl"] or 1) <= 5 and R.random() < .12
        shut = R.choice((1, 2, 3)) if self.old >= .4 and self.dong not in SEEN and not self.dorm and R.random() < (.4 if self.dong in WORK else .12) else 0; shc = R.choice((0xffffff, 0xcfd3cf, 0xb8c2b8, 0xc9bda8))
        for w in self.walls:
            runs = self.runs(w)
            for q in runs:  # 창대석과 물끊기. 이미 창턱이 있으면 놔둔다
                u0, u1, v0, v1, d = q["u0"], q["u1"], q["v0"], q["v1"], q["wall"]; low = v0-q["f"]
                def room(a, b, h0, h1, u):  # 양옆으로 내밀 길이: 옆 창의 것이나 홈통, 배관에 닿지 않게
                    near = min((abs(o["u0"]-u) if a >= u-.001 else abs(u-o["u1"]) for o in runs if o is not q and abs(o["v0"]-v0) < .2 and (o["u0"] > u-.2 if a >= u-.001 else o["u1"] < u+.2)), default=9)
                    return 0 if w.occ[w.rect(a, b, h0, h1)].any() or a < 0 or b > w.L else max(0, min(.06, near/2-.005))
                s = w.rect(u0+.1, u1-.1, v0-.16, v0); q["has"] = has = (float(np.percentile(w.D[s], 90))-d if w.D[s].size else 1) > .018 or w.occ[s].any()
                if stone and self.old >= .4 and not has and .25 < low < 24 and v1-v0 < 3:
                    a, b = u0-room(u0-.07, u0, v0-.08, v0+.02, u0), u1+room(u1, u1+.07, v0-.08, v0+.02, u1); self.put(w, "sill", (a+b)/2, v0+.004, d, (b-a, 1, 1), sc, far=130)
                s = w.rect(u0, u1, v1+.01, v1+.12); a = w.D[s]
                if drip and low < 7.5 and a.size and float(a.max())-d < .015 and v1+.1 < w.H*RES and not w.occ[s].any(): self.put(w, "drip", (u0+u1)/2, v1+.02, d, (u1-u0-.01, 1, 1), far=70)
                if shade and w.n[1] > .5 and low > 2.5 and 1.4 < u1-u0 < 7 and w.blank(u0, u1, v1+.05, v1+.3) is not None:
                    a, b = u0-min(.15, 2.4*room(u0-.15, u0, v1, v1+.4, u0)), u1+min(.15, 2.4*room(u1, u1+.15, v1, v1+.4, u1)); self.put(w, "shade", (a+b)/2, v1+.18, d, (b-a, 1, 1)); w.mark(u0, u1, v1, v1+.35)
            for q in w.pw:
                if q["wall"] is None: continue
                u0, u1, v0, v1, d = q["u0"], q["u1"], q["v0"], q["v1"], q["wall"]; wd = u1-u0; uc = (u0+u1)/2; low = v0-q["f"]
                s = w.rect(u0+.1, u1-.1, v0-.16, v0); has = (float(np.percentile(w.D[s], 90))-d if w.D[s].size else 1) > .018
                if shut and w.role == "back" and .5 < low < 2.4 and .7 < wd < 2.7 and .5 < v1-v0 < 2.2 and not has and q["fill"] > .9 and w.gap[w.rect(u0, u1, v0, v1)].min() > .6 and R.random() < .5:  # 창고와 기계실 창은 덧문을 닫아 둔다
                    n = max(2, round(wd/.62)); g = (wd+.08)/n; shut -= 1
                    for i in range(n): self.put(w, "win-shutter", u0-.04+g*(i+.5), v0+.005, d, (g-.008, v1-v0-.01, 1), shc)
                    w.mark(u0, u1, v0, v1); continue
                if guard and .35 < low < 2.3 and w.role != "front" and wd < 6 and v1-v0 < 2.4 and not has and not w.occ[w.rect(u0, u1, v0, v1)].any():
                    n = max(1, round(wd/1.6)); g = wd/n
                    if w.blank(u0-.07, u0-.02, v0+.1, v1-.1, tol=.04, share=.85) is not None and w.blank(u1+.02, u1+.07, v0+.1, v1-.1, tol=.04, share=.85) is not None:
                        for i in range(n): self.put(w, "guard", u0+g*(i+.5), v0, d, (g-(.05 if n > 1 else 0), v1-v0, 1))
                # 방충망: 깊이가 있는 미닫이창의 유리 한 칸에 꼭 맞게
                rec = d-q["d"]
                if .07 < rec < .5 and wd < 4.4 and .8 < v1-v0 < 3 and low < 13 and R.random() < (.20 if self.dorm else .13*self.old):
                    p = self.pane(w, q)
                    if p: self.put(w, "screen", (p[0]+p[1])/2, p[2]+.005, q["d"]+.012, (p[1]-p[0]-.01, p[3]-p[2]-.01, 1), far=60)

    # ── 환기구와 작은 것 ─────────────────────────
    def vents(self):
        R = self.R
        for w in self.walls:
            n = {"front": R.random() < .15, "side": R.choice((0, 1, 1)), "back": R.choice((0, 1, 1, 2))}[w.role]+(1 if (self.dong in WET or self.dorm) and w.role != "front" else 0); n = int(n) if self.old >= .4 or R.random() < .4 else 0
            keep = .8 if (self.b["fl"] or 1) < 7 else .5; keys = sorted({round(q["u1"]/.6) for q in w.pw if q["wall"] is not None}); pick_ = set(R.sample(keys, min(n, len(keys))))
            for q in w.pw:
                if q["wall"] is None or round(q["u1"]/.6) not in pick_ or R.random() > keep: continue
                for u in (q["u1"]+.28, q["u0"]-.28):
                    v = q["v1"]-.12; d = w.blank(u-.12, u+.12, v-.12, v+.12)
                    if d is None: continue
                    self.put(w, "vent-cap", u, v, d); w.mark(u-.13, u+.13, v-.13, v+.13)
                    if R.random() < .15:
                        d = w.blank(u-.12, u+.12, v-.40, v-.16)
                        if d is not None: self.put(w, "vent-cap", u, v-.28, d, k=.8); w.mark(u-.12, u+.12, v-.4, v-.16)
                    break
            if w.role != "front" and R.random() < .5*max(.3, self.old):
                for _ in range(R.choice((1, 2, 3))):
                    u = R.uniform(.4, max(.41, w.L-.4)); f = self.ground(w, u-.2, u+.2)[1]; v = f+2.05+R.choice((0, self.fh)); d = w.blank(u-.22, u+.22, v-.05, v+.40)
                    if d is not None: self.put(w, "vent-fan", u, v, d); w.mark(u-.22, u+.22, v-.05, v+.4)

    def small(self):
        R = self.R; n = 0; side = [w for w in self.walls if w.L > 4]
        for w in side:
            f = lambda u: self.ground(w, max(0, u-.2), min(w.L, u+.2))[1]
            if w.role != "front" and R.random() < .55:  # 콘센트
                u = R.uniform(.5, w.L-.5); d = w.blank(u-.1, u+.1, f(u)+.35, f(u)+.65)
                if d is not None: self.put(w, "outlet", u, f(u)+.48, d); w.mark(u-.1, u+.1, f(u)+.3, f(u)+.7)
            if w.role != "front" and R.random() < .5:  # 투광등
                u = R.choice((R.uniform(.6, 1.6), w.L-R.uniform(.6, 1.6))); v = f(u)+R.uniform(4, 5.2); d = w.blank(u-.2, u+.2, v-.2, v+.15)
                if d is not None: self.put(w, "flood", u, v, d); w.mark(u-.2, u+.2, v-.2, v+.15)
            if n < 4 and R.random() < .55:  # 모서리 감시 카메라
                u = R.choice((.45, w.L-.45)); v = f(u)+R.uniform(3.3, 4.2); d = w.blank(u-.1, u+.1, v-.12, v+.12)
                if d is not None: self.put(w, R.choice(("cctv-dome", "cctv-bullet")), u, v, d); w.mark(u-.12, u+.12, v-.2, v+.15); n += 1
            if self.old >= .4 and w.role != "front":  # 남은 배관 구멍 마개, 전선관
                for q in R.sample(w.pw, min(len(w.pw), 3)):
                    if q["wall"] is not None and self.log.get("hole-cap", 0) < 6 and R.random() < .5:
                        u, v = q["u0"]-.18, q["v0"]+.12; d = w.blank(u-.07, u+.07, v-.07, v+.07)
                        if d is not None: self.put(w, "hole-cap", u, v, d, far=50)
                if R.random() < .4 and w.L > 8:
                    for _ in range(25):
                        u = R.uniform(.5, w.L-.5); t = self.top(w, u-.1, u+.1); g = f(u); h = min(t-.5, g+R.choice((self.fh, 2*self.fh, 9))); s = self.strip(w, u, .10, g+.1, h)
                        if s: self.put(w, "conduit", u, g-.03, s[1], (.2, h-g, 1)); w.mark(u-.1, u+.1, g, h); break
            elif self.brick and R.random() < .3:
                pass
        if R.random() < .5 and side:  # 소화전 표시등
            w = R.choice(side); u = R.uniform(.5, w.L-.5); v = self.ground(w, u-.2, u+.2)[1]+1.9; d = w.blank(u-.1, u+.1, v-.1, v+.1)
            if d is not None: self.put(w, "fire-light", u, v, d); w.mark(u-.1, u+.1, v-.1, v+.1)

    # ── 꼭대기 ─────────────────────────
    def tops(self):
        """파라펫 두겁: 꼭대기가 벽 면 그대로 끝나는(따로 두겁이 없는) 벽만"""
        if self.old < .4 or self.glassy > .6: return
        R = self.R; c = R.choice((None, 0xe6e6e2, 0x9aa09f, 0xcfd6d2))
        for w in self.walls:
            if w.L < 4 or any(k[0] == w.i for k in self.gut): continue
            n = int(w.L/.5); ok = []
            for i in range(n):
                u0, u1 = i*.5, (i+1)*.5; t = self.top(w, u0, u1); s = w.rect(u0, u1, t-.32, t-.02); C, D = w.C[s], w.D[s]
                if C.size == 0 or (C == 1).mean() < .95: ok.append(None); continue
                m = float(np.median(D)); below = w.rect(u0, u1, t-1.0, t-.5); wall = float(np.median(w.D[below])); a, b = w.tone(s), w.tone(below)
                ok.append((round(t, 2), m) if abs(m-wall) < .02 and float(D.max())-m < .02 and np.abs(a-b).max() < .10+.25*b.max() else None)
            if sum(o is not None for o in ok) < n*.8: continue  # 토막 난 두겁은 어색하다
            i = 0
            while i < n:
                if ok[i] is None: i += 1; continue
                j = i+1
                while j < n and ok[j] and abs(ok[j][0]-ok[i][0]) < .04 and abs(ok[j][1]-ok[i][1]) < .02 and j-i < 24: j += 1
                if j-i >= 4:
                    a, e = i*.5, j*.5 if j < n else w.L; self.put(w, "coping", (a+e)/2, ok[i][0], ok[i][1], (e-a, 1, 1), c)
                i = j


def write(dump, sites, save, patch=False):
    f = os.environ.get("FACADE_OUT") or os.path.join(ROOT, "kit", "facade-place.gz"); parts, colors, was = [], [], []
    if patch:  # 있던 자료에서 이번에 훑은 동만 바꾼다
        L = gzip.decompress(open(f, "rb").read()).decode().split("\n"); J = json.loads(L[0]); parts, colors = J["parts"], J["colors"]; was = list(zip(J["b"], L[1:]))
    AGE = [.30, .55, .42, .68, .36, .5, .75, .4, .6, .25, .47, .58, .33]
    def pi(l, x):
        if x not in l: l.append(x)
        return l.index(x)
    out, flat_ = [], []
    for s in sites:
        b = s.b; ws = []
        for w in s.walls:
            items = [o for o in s.out if o["w"] == w.i]
            if not items: continue
            q = dict(p=[], u=[], v=[], d=[], s=[], c=[], y=[], r=[], f=[], k=[])
            for i, o in enumerate(items):
                q["p"].append(pi(parts, o["p"])); q["u"].append(round(o["u"]*100)); q["v"].append(round(o["v"]*100)); q["d"].append(round(o["d"]*1000))
                if o["s"]: q["s"] += [i, *(round(x*100) for x in o["s"])]
                if o["c"] is not None: q["c"] += [i, pi(colors, o["c"])]
                if o["y"]: q["y"] += [i, o["y"]]
                if o["r"]: q["r"] += [i, o["r"]]
                if o["f"]: q["f"] += [i, o["f"]]
                if o["k"]: q["k"] += [i, round(o["k"]*100)]
                x, y, z = w.world(round(o["u"], 2), round(o["v"], 2), round(o["d"], 3)); yaw = w.yaw+o["y"]/1000; e = dict(b=b["i"], p=o["p"], x=round(x, 3), y=round(y, 3), z=round(z, 3), w=round(yaw, 4), a=AGE[(i*7) % 13], c=o["c"], s=o["s"], f=o["f"] or None, k=o["k"] or None)
                if o["r"]: a, h = o["r"]/2000, w.yaw/2; e["q"] = [math.sin(h)*math.sin(a), math.sin(h)*math.cos(a), math.cos(h)*math.sin(a), math.cos(h)*math.cos(a)]
                flat_.append(e)
            ws.append([round(w.o[0], 2), round(w.o[1], 2), round(w.yaw*1e4), w.y0*100, {k: v for k, v in q.items() if v}])
        if ws: out.append(dict(i=b["i"], d=s.dong or None, c=[round(b["c"][0], 1), round(b["c"][1], 1)], t=round(b["top"]*100), h=round(b["h"]*100), w=ws))
    json.dump(flat_, open(os.environ.get("FACADE_FLAT", "/tmp/fac/place.json"), "w"))
    if save:
        # 첫 줄은 표, 다음은 한 줄에 건물 하나(게임이 건물마다 나눠 읽어 한 번에 오래 멈추지 않게)
        pack = lambda x: json.dumps(x, separators=(",", ":")); new = {o["i"]: ([o["i"], o["d"], *o["c"], o["t"], o["h"]], pack(o["w"])) for o in out}; mine = {s.b["i"] for s in sites}
        rows = [new.pop(h[0]) if h[0] in new else (h, l) for h, l in was if h[0] in new or h[0] not in mine]+list(new.values())
        J = dict(v=2, n=sum(len(w[4]["p"]) for _, l in rows for w in json.loads(l)), parts=parts, low=[int(p in LOW) for p in parts], colors=colors, age=AGE, b=[h for h, _ in rows]); raw = "\n".join([pack(J)]+[l for _, l in rows]).encode()
        with open(f, "wb") as h: h.write(gzip.compress(raw, 9, mtime=0))
        cnt = {}
        for e in flat_: cnt[e["p"]] = cnt.get(e["p"], 0)+1
        print(f, f"{len(raw)//1024}KB → {os.path.getsize(f)//1024}KB", dict(sorted(cnt.items(), key=lambda q: -q[1])))


def main():
    t0 = time.time(); folder = sys.argv[1]; only = [a for a in sys.argv[2:] if not a.startswith("-")]; dump = Dump(folder); G = dump.J
    dump.ROADS = [r["p"] for r in G["roads"] if r["t"] in ("primary", "secondary", "tertiary", "unclassified", "residential", "living_street", "trunk")]
    kind = np.array([classify(o) for o in dump.objs])
    if "--objs" in sys.argv:
        for o, k in sorted(zip(dump.objs, kind), key=lambda q: (q[1], q[0]["n"])): print(k, o["t"], repr(o["n"]), repr(o["p"]), repr(o["m"]), o["c"], o["tri"])
        return
    sites = []
    for b in dump.b:
        if only and (b["dong"] or b["name"] or str(b["i"])) not in only: continue
        if not only and (b["dong"] in SKIP or b["layer"] or b["shelter"]): continue
        s = Site(dump, b, kind); s.run(); s.free(); sites.append(s)
        print(f"{b['dong'] or b['name'] or b['i']:>8} 벽 {len(s.walls):2d} 유리 {s.glassy:.2f} {'벽돌' if s.brick else '    '} 부품 {len(s.out):4d}", " ".join(f"{k}:{v}" for k, v in sorted(s.log.items(), key=lambda q: -q[1])[:9]), flush=True)
    patch = "--patch" in sys.argv; write(dump, sites, patch or not only or "FACADE_OUT" in os.environ, patch); print(f"{sum(len(s.out) for s in sites)}개, {time.time()-t0:.0f}초")


if __name__ == "__main__": main()
