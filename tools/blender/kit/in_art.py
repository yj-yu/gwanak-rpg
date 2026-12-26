"""예술과 체육 실내 부품. 방마다 제 묶음만 받게 나눴다: in-art(연습실), in-art-upright(업라이트 피아노), in-art-craft(물레실), in-art-show(촬영, 인쇄, 전시, 49동 계단), in-art-gym(체육관과 탁구장), in-art-pool(수영장과 전망대).
근거와 치수: 음대 연습실, 미대 물레실, 우석갤러리, 49동 중정, 71동 체육관, 71-2동 수영장의 공개 사진. 출처와 추정은 kit/SOURCES.md 와 room-*.js 머리말
제품은 흔한 규격이고 특정 제품을 잰 값이 아니다(추정). 상표와 실제 작품은 넣지 않는다.

    /opt/blender/venv/bin/python tools/blender/kit/in_art.py [묶음 ...] [부품id ...] [--preview]

공통 도구는 indoor_lib.py. 나머지 묶음의 부품은 in_craft.py, in_gym.py, in_pool.py 에 있고 여기서 함께 만든다."""
from indoor_lib import *

EBONY, EBONY2, BRASS, IVKEY = "#0d0d10", "#17171b", "#c79a45", "#f0ece0"
LACQ = "glass"  # 검은 옻칠: 검은 유리 재질을 써서 반사가 또렷하다
PLY, PLYE, BISQ = "#d9bd92", "#b88f5e", "#eeebe4"
N3 = lambda b, *n: n[b.lod]


def bez(p0, p1, p2, p3, n):
    """3차 곡선의 점(끝점 빼고)"""
    return [tuple(p0[k]*(1-t)**3+3*p1[k]*t*(1-t)**2+3*p2[k]*t*t*(1-t)+p3[k]*t**3 for k in range(2)) for t in (i/n for i in range(n))]


def inset(poly, d):
    """반시계 다각형을 안으로 d 만큼 줄인다"""
    n = len(poly); out = []
    for i in range(n):
        a, p, c = Vector(poly[i-1]), Vector(poly[i]), Vector(poly[(i+1) % n]); u = (p-a).normalized(); v = (c-p).normalized(); m = Vector((-u.y, u.x))+Vector((-v.y, v.x)); m = m/max(.35, m.length_squared/2)
        out.append((p.x+m.x*d, p.y+m.y*d))
    return out


# ── 피아노 ─────────────────────────
WHITE = [i for i in range(52)]; SHARP = [i for i in range(51) if i % 7 not in (1, 4)]; KW = .0235
def keyboard(b, y0, top, live=None):
    """88건반. y0 앞 끝, top 흰 건반 윗면 높이. live=(첫, 끝) 흰 건반 번호는 비워 둔다(게임이 따로 움직이는 건반)"""
    l = b.lod; skip = lambda i: live and live[0] <= i <= live[1]
    if l == 0:
        for i in WHITE:
            if skip(i): continue
            x = (i-25.5)*KW; w = KW/2-.0005; b.quad((x-w, y0+.0015, top), (x+w, y0+.0015, top), (x+w, y0+.150, top), (x-w, y0+.150, top), "panel", IVKEY)
            b.quad((x-w, y0, top-.017), (x+w, y0, top-.017), (x+w, y0+.0015, top), (x-w, y0+.0015, top), "panel", IVKEY)
    else:
        for a, c in ([(0, 51)] if not live else [(0, live[0]-1), (live[1]+1, 51)]):
            x0, x1 = (a-26)*KW, (c-25)*KW; b.quad((x0, y0, top), (x1, y0, top), (x1, y0+.150, top), (x0, y0+.150, top), "panel", IVKEY); b.quad((x0, y0, top-.017), (x1, y0, top-.017), (x1, y0, top), (x0, y0, top), "panel", IVKEY)
    if l == 2:
        x0, x1 = -25.6*KW, 25.6*KW
        for a, c in ([(x0, x1)] if not live else [(x0, (live[0]-26)*KW), ((live[1]-25)*KW, x1)]): b.quad((a, y0+.052, top+.004), (c, y0+.052, top+.004), (c, y0+.150, top+.006), (a, y0+.150, top+.006), "panel", "#55534e")
        return
    for i in SHARP:
        if live and live[0] <= i < live[1]: continue
        x = (i-25)*KW; p = [(-.0055, 0), (.0055, 0), (.0042, .0115), (-.0042, .0115)]; y1, y2, z = y0+.054, y0+.150, top
        V = [(x+a, y1, z+h) for a, h in p]+[(x+a, y2, z+h) for a, h in p]; V[2] = (x+.0042, y1+.007, z+.0115); V[3] = (x-.0042, y1+.007, z+.0115)
        b.raw(V, [[0, 1, 2, 3], [3, 2, 6, 7], [1, 5, 6, 2], [4, 0, 3, 7]], "carpaint", "#111113", 20)


def pcaster(b, at, r=.045, w=.018):
    """피아노 다리의 놋쇠 겹바퀴"""
    n = N3(b, 14, 9, 6)
    with b.at(at):
        for s in ((-1, 1) if b.lod < 2 else (0,)): b.cyl(r, w if b.lod < 2 else w*2.6, (s*.017-(w/2 if b.lod < 2 else w*1.3), 0, r), (0, 90, 0), "chrome", BRASS, n, bevel=.003)
        b.cyl(.026, .03, (0, 0, r*1.62), mat="chrome", color=BRASS, n=n, caps="top"); b.box(.012, .03, r*1.3, (0, 0, r*.7), mat="chrome", color=shade(BRASS, .8), open="-z")


@P("in-art", "piano-grand", "XL", use="앞(건반 쪽)이 +z. 원점은 건반 앞턱 바로 밑 바닥. 흰 건반 23~30(가운데 도에서 높은 도)은 비어 있다: 게임이 따로 놓는다", far=60)
def piano_grand(b, l):
    """그랜드 피아노(길이 2.0m, 폭 1.49m, 뚜껑을 받침대로 연 모양)"""
    k = N3(b, 12, 7, 4); W = .745; pol = dict(mat=LACQ, color=EBONY)
    rim = [(-W, .0), (W, .0), (W, .62)]+bez((W, .62), (W, 1.36), (.09, 1.14), (.035, 1.72), k)[1:]+bez((.035, 1.72), (.0, 2.10), (-W, 2.08), (-W, 1.60), k)+[(-W, 1.60)]
    back = [p for p in rim if p[1] > .01]; back = [(-W, .20)]+[] if False else rim
    # 옆판: 건반 뒤부터 둥글게 한 바퀴
    side = [(W, .205)]+rim[2:]+[(-W, .205)]; t = .042
    b.sweep([(-t, -.1925), (0, -.1925), (0, .1925), (-t, .1925)] if l else [(-t, -.1925), (-.004, -.1925), (0, -.1885), (0, .1885), (-.004, .1925), (-t+.004, .1925), (-t, .1885)], [(x, y, .7925) for x, y in side], True, True, up=(0, 0, 1), smooth=40, **pol)
    inn = inset(rim, .040); inn = [p for p in inn if p[1] > .20]; inn = [(W-.04, .20)]+inn[1:]+[(-W+.04, .20)] if inn[0][1] > .3 else inn
    # 밑판과 받침살
    b.prism([(x, max(y, .06)) for x, y in inset(rim, .012)], .03, (0, 0, .60), mat=LACQ, color=EBONY2, bevel=0)
    if l < 2:
        for a, c in (((-.60, .55), (.10, 1.50)), ((.55, .45), (-.45, 1.45)), ((0., .30), (-.32, 1.70))): bar(b, (*a, .565), (*c, .565), .07, .07, "wood", "#5a4636")
    # 울림판, 쇠틀, 줄
    b.prism([(x, max(y, .250)) for x, y in inn], .012, (0, 0, .835), mat="wood", color="#c08d4e"); gold = "#c4a052"
    fr = inset(inn, .028); fr = [(x, max(y, .235)) for x, y in fr]
    if l < 2:
        b.prism([(-.67, .235), (.67, .235), (.67, .47), (-.67, .50)], .02, (0, 0, .905), mat="chrome", color=gold, bevel=.004)
        # 가장자리 쇠틀(안쪽으로 폭 7cm 띠)
        i2 = inset(fr, .075); n = len(fr); V = [(x, y, .912) for x, y in fr]+[(x, y, .905) for x, y in i2]; b.raw(V, [[i, (i+1) % n, n+(i+1) % n, n+i] for i in range(n)], "chrome", gold, 40)
        ends = [(-.36, 1.86), (-.12, 1.70), (.12, 1.22), (.40, .95)]
        for (x0, (x1, y1)) in zip((-.30, -.05, .20, .46), ends): bar(b, (x0, .46, .925), (x1, y1, .925), .03, .034, "chrome", gold)
        bar(b, (-.66, .52, .925), (-.62, 1.60, .925), .03, .034, "chrome", gold)
        m = 46 if l == 0 else 16
        for i in range(m):
            u = i/(m-1); x = -.64+1.27*u
            if u < .30: y1 = 1.72-.10*u; x1 = x+.30-.2*u; z, c = .938, "#a8663a"
            else: v = (u-.30)/.70; y1 = 1.80-1.12*v**.62; x1 = x-.05*(1-v); z, c = .926, "#b9bcc0"
            w = (.0013 if l == 0 else .003)*(1.6 if u < .30 else 1); b.quad((x-w, .30, z), (x+w, .30, z), (x1+w, y1, z), (x1-w, y1, z), "chrome", c)
        if l == 0:
            for r_ in range(3):
                for i in range(30): x = -.62+1.24*i/29; b.box(.007, .007, .022, (x, .262+.028*r_+.006*(i % 2), .925), mat="stainless", color="#8f9498", open="-z")
        for i in range(N3(b, 34, 12)):
            u = i/(N3(b, 34, 12)-1); x = -.60+1.12*u; b.box(.020 if l == 0 else .05, .014, .035, (x, .56-.06*u, .945), mat="fabric", color="#17171a", open="-z")
        b.box(1.30, .020, .030, (0, .515, .965), mat=LACQ, color=EBONY, bevel=.003)
    else: b.prism(fr, .01, (0, 0, .905), mat="chrome", color=gold)
    # 건반 자리: 바닥, 옆 볼, 앞턱, 뚜껑
    b.box(1.49, .20, .05, (0, .105, .63), bevel=.005, open="", **pol)
    for s in (-1, 1): b.prism([(-.02, .60), (.205, .60), (.205, .985), (.17, .985), (.03, .80), (-.02, .78)], .10, (s*.695-.05, 0, 0), (90, 0, 90), bevel=.006, **pol)
    b.box(1.29, .022, .055, (0, .016, .678), bevel=.004, **pol); b.box(1.29, .15, .012, (0, .105, .690), mat="wood", color="#4b3a2c", open="-z")
    b.box(1.29, .012, .26, (0, .236, .735), mat=LACQ, color=EBONY2, open="-z+y")
    keyboard(b, .030, .7455, (23, 30)); b.box(1.24, .010, .012, (0, .186, .744), mat="fabric", color="#7d1f27", open="-z")
    with b.at((0, .197, .745), (-14, 0, 0)): b.box(1.29, .018, .165, bevel=.006, **pol); b.box(1.10, .003, .004, (0, -.0095, .118), mat="chrome", color=BRASS, open="+y") if l == 0 else None
    b.box(1.29, .035, .075, (0, .222, .905), bevel=.004, **pol)
    # 보면대
    with b.at((0, .335, .985)):
        b.box(1.28, .23, .014, (0, .02, 0), bevel=.003, **pol)
        with b.at((0, .04, .02), (-22, 0, 0)): b.prism([(-.36, 0), (.36, 0), (.36, .17), (.30, .245), (-.30, .245), (-.36, .17)], .014, (0, .007, 0), (90, 0, 0), bevel=.003, **pol); b.box(.72, .034, .012, (0, -.020, -.004), bevel=.003, **pol)
        if l < 2: bar(b, (0, .15, .012), (0, .115, .19), .02, .012, LACQ, EBONY)
    # 뚜껑: 저음 쪽(왼쪽) 긴 모서리를 축으로 40도 연다. 앞 날개는 접어 올렸다
    lid = [(x, y) for x, y in inset(rim, -.012)]; ycut = .46
    main = [(W+.012, ycut)]+[p for p in lid if p[1] > ycut+.02]+[(-W-.012, ycut)]
    with b.at((-W-.012, 0, .992), (0, -40, 0)):
        with b.at((W+.012, 0, 0)):
            b.prism(main, .020, bevel=.004, **pol)
            b.prism([(x, y) for x, y in inset(main, .006)], .0015, (0, 0, -.002), mat="rubber", color="#0b0b0d", bevel=0)  # 안쪽 면: 속의 줄과 쇠틀이 비쳐 어둡게 보인다
            f = [(-W-.008, ycut+.004), (W+.008, ycut+.004), (W+.008, ycut+.42), (-W-.008, ycut+.42)]; g = [q for q in f]; b.prism([(x, min(y, .66+(.18 if x < 0 else .16))) for x, y in g], .018, (0, 0, .021), bevel=.004, **pol)
            if l == 0:
                for y in (.62, 1.05, 1.45): b.box(.05, .10, .004, (-W+.012, y, -.004), mat="chrome", color=BRASS)
    a = rad(40); ux = .60+W+.012; top = (-W-.012+ux*cos(a), .74, .992+ux*sin(a)-.004); rod(b, (.700, .70, .975), top, .011, N3(b, 8, 5, 4), LACQ, EBONY)
    if l < 2: b.box(.05, .03, .02, (.700, .70, .975), mat="chrome", color=BRASS, bevel=.003)
    # 다리 셋과 페달
    for x, y in ((-.615, .235), (.615, .235), (-.36, 1.70)):
        b.box(.150, .150, .045, (x, y, .558), bevel=.006, **pol)
        body(b, .135, .135, [(.026, .128), (.012, .20), (0, .56)] if l else [(.030, .128), (.022, .134), (.022, .165), (.026, .17), (.012, .30), (0, .56)], .008 if l == 0 else 0, 1, (x, y, 0), mat=LACQ, color=EBONY, caps="bottom" if l < 2 else "none"); pcaster(b, (x, y, 0), .042)
    for s in (-1, 1): b.box(.034, .030, .43, (s*.075, .32, .175), bevel=.004, **pol)
    b.box(.30, .13, .062, (0, .30, .120), bevel=.008, **pol); b.box(.24, .10, .03, (0, .32, .572), bevel=.004, **pol)
    if l < 2:
        for s in (-1, 1): rod(b, (s*.07, .36, .14), (s*.13, .66, .60), .006, N3(b, 6, 4), "chrome", BRASS)
        for i in (-1, 0, 1):
            if l == 0: body(b, .040, .125, [(.004, 0), (0, .004), (.002, .012), (.010, .015)], (.018, .004), 4, (i*.062, .185, .134), mat="chrome", color=BRASS); rod(b, (i*.02, .33, .17), (i*.02, .33, .57), .004, 5, "chrome", BRASS, False)
            else: b.box(.036, .12, .012, (i*.062, .185, .134), mat="chrome", color=BRASS)


@P("in-art", "piano-bench", "M", tint="방석 가죽 #17181b(검정)", use="그랜드와 업라이트 앞. 앞이 +z")
def piano_bench(b, l):
    """높낮이를 돌려 맞추는 피아노 의자(56 x 34cm, 높이 49cm, 단추 누빔 방석)"""
    pol = dict(mat="carpaint", color=EBONY)
    cushion(b, .56, .345, .075, (0, 0, .405), .012, N3(b, 3, 2, 1), mat="plastic", color=TINT, crown=.016, soft=.022)
    if l == 0:
        for i in range(4):
            for j in range(2): dome(b, (-.18+.12*i, -.07+.14*j, .494), "+z", .009, .003, "plastic", "#08080a", 7)
    b.box(.555, .34, .026, (0, 0, .380), bevel=.004, **pol)
    for s in (-1, 1): b.box(.022, .30, .07, (s*.265, 0, .305), bevel=.003, **pol); b.box(.52, .022, .07, (0, s*.150, .305), bevel=.003, **pol)
    for sx in (-1, 1):
        for sy in (-1, 1):
            body(b, .052, .052, [(.010, 0), (0, .10), (0, .31)] if l else [(.012, 0), (.010, .004), (.002, .10), (0, .31)], .004 if l == 0 else 0, 1, (sx*.245, sy*.140, 0), mat="carpaint", color=EBONY)
        if l < 2:
            for a, c in ((-.13, .13), (.13, -.13)): bar(b, (sx*.20, a, .315), (sx*.20, c, .378), .006, .022, "stainless", "#8a8e91")
            b.lathe([(.007, 0), (.007, .03), (.026, .032), (.030, .045), (.026, .058), (.010, .062)], N3(b, 12, 7), (sx*.276, 0, .335), (0, 90*sx, 0), "carpaint", EBONY, "top")


@P("in-art-upright", "piano-upright", "L", use="등을 벽에 붙인다(원점은 뒷면 바닥 가운데, 앞이 +z)", ground=True)
def piano_upright(b, l):
    """업라이트 피아노(폭 1.53m, 깊이 0.62m, 높이 1.21m), 건반 뚜껑을 연 모양"""
    pol = dict(mat="carpaint", color=EBONY); W = 1.53; y = -.345
    for s in (-1, 1): b.box(.036, .345, 1.19, (s*(W/2-.018), y/2, .012), bevel=.004, **pol)
    b.box(W+.02, .385, .022, (0, -.185, 1.19), bevel=.005, **pol); b.box(W-.07, .02, 1.17, (0, -.015, .015), mat="wood", color="#6b5138", open="+y")
    b.box(W-.074, .020, .33, (0, y+.022, .845), bevel=.004, **pol); b.box(W-.074, .022, .46, (0, y+.02, .13), bevel=.004, **pol); b.box(W-.07, .05, .10, (0, y+.03, .015), bevel=.003, **pol)
    if l < 2:
        groove(b, -W/2+.08, .885, W/2-.08, 1.14, y+.0115, .003, "#050506"); groove(b, -W/2+.10, .17, W/2-.10, .55, y+.0085, .003, "#050506")
    # 건반대, 볼, 앞턱
    b.box(W, .30, .06, (0, y-.13, .605), bevel=.006, **pol)
    for s in (-1, 1):
        b.prism([(0, .66), (-.275, .66), (-.275, .74), (-.25, .765), (-.06, .80), (0, .845)], .10, (s*(W/2-.05)-.05, y, 0), (90, 0, 90), bevel=.005, **pol)
        body(b, .055, .060, [(.006, 0), (0, .05), (0, .56), (-.008, .605)], .006 if l == 0 else 0, 1, (s*(W/2-.05), y-.225, 0), mat="carpaint", color=EBONY); b.box(.055, .27, .055, (s*(W/2-.05), y-.12, .02), bevel=.004, **pol)
    b.box(W-.20, .02, .045, (0, y-.268, .665), bevel=.004, **pol); b.box(W-.20, .15, .010, (0, y-.17, .690), mat="wood", color="#4b3a2c", open="-z")
    keyboard(b, y-.255, .735); b.box(1.24, .010, .012, (0, y-.098, .734), mat="fabric", color="#7d1f27", open="-z")
    with b.at((0, y-.075, .74), (-12, 0, 0)): b.box(W-.21, .018, .14, bevel=.006, **pol)
    with b.at((0, y-.035, .872), (-16, 0, 0)): b.box(W-.24, .014, .030, (0, -.012, 0), bevel=.003, **pol)
    for i in (-1, 0, 1):
        if l == 0: body(b, .040, .115, [(.004, 0), (0, .004), (.002, .012), (.010, .015)], (.018, .004), 4, (i*.085, y-.05, .062), mat="chrome", color=BRASS)
        else: b.box(.036, .115, .012, (i*.085, y-.05, .062), mat="chrome", color=BRASS)
    if l < 2:
        for s in (-1, 1): caster(b, (s*(W/2-.05), -.05, 0), 0, .022)


# ── 보면대 ─────────────────────────
@P("in-art", "music-stand", "S", tint="받침판 #1b1c1f(검정)", use="앞(연주자 쪽)이 +z")
def music_stand(b, l):
    """검은 철판 보면대(받침판 51 x 32cm, 높이 1.15m)"""
    k = dict(mat="panel", color="#1a1b1e")
    for i in range(3):
        with b.at((0, 0, 0), (0, 0, 90+120*i)):
            V = [(.02, -.022, .040), (.02, .022, .040), (.27, .014, .004), (.27, -.014, .004), (.02, -.022, .034), (.02, .022, .034), (.27, .014, 0), (.27, -.014, 0)]; b.raw(V, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 4, 7, 3], [1, 2, 6, 5], [3, 7, 6, 2]], "panel", "#1a1b1e")
    b.lathe([(.034, .030), (.034, .046), (.017, .060)], N3(b, 12, 8, 5), caps="top", **k); n = N3(b, 10, 7, 4); b.cyl(.0125, .62, (0, 0, .045), n=n, caps="top" if l < 2 else "none", **k); b.cyl(.0085, .40, (0, 0, .655), mat="stainless", color="#8d9194", n=n, caps="none")
    if l < 2: b.cyl(.018, .035, (0, 0, .640), n=n, bevel=.004, mat="plastic", color="#101113")
    with b.at((0, -.012, 1.045), (-24, 0, 0)):
        slab(b, .51, .0016 if l == 0 else .003, .32, (0, 0, -.045), 0, 0, mat="panel", color=TINT)
        b.box(.51, .050, .0016 if l == 0 else .003, (0, -.026, -.045), mat="panel", color=TINT); b.box(.51, .0016 if l == 0 else .003, .014, (0, -.050, -.045), mat="panel", color=TINT)
        if l < 2: b.box(.09, .022, .05, (0, .014, .02), bevel=.003, **k); b.cyl(.012, .10, (-.05, .030, .035), (0, 90, 0), n=8, **k)


@P("in-art", "music-stand-wood", "S", use="앞(연주자 쪽)이 +z")
def music_stand_wood(b, l):
    """나무 받침판의 연주용 보면대(높이 1.2m)"""
    k = dict(mat="panel", color="#1a1b1e"); n = N3(b, 10, 7, 4)
    for i in range(3): rod(b, (0, 0, .075), (.24*cos(rad(90+120*i)), .24*sin(rad(90+120*i)), .012), .009, N3(b, 6, 5, 4), "panel", "#1a1b1e")
    b.cyl(.015, .55, (0, 0, .05), n=n, caps="top" if l < 2 else "none", **k); b.cyl(.010, .52, (0, 0, .59), n=n, caps="none", **k); b.cyl(.020, .035, (0, 0, .585), n=n, bevel=.004, **k)
    slab(b, .30, .16, .006, (0, -.02, .93), .012, .001, 2, mat="panel", color="#1a1b1e")
    with b.at((0, -.02, 1.115), (-30, 0, 0)):
        slab(b, .52, .014, .34, (0, 0, -.05), 0, .002, mat="wood", color="#8b5a38"); b.box(.52, .045, .012, (0, -.028, -.05), mat="wood", color="#8b5a38", bevel=.002); b.box(.52, .008, .02, (0, -.052, -.05), mat="wood", color="#744a2d", bevel=.002)
        if l == 0:
            for i in range(6): b.quad((-.23+.092*i-.003, -.0072, .02), (-.23+.092*i+.003, -.0072, .02), (-.23+.092*i+.003, -.0072, .25), (-.23+.092*i-.003, -.0072, .25), "dark", "#2f1c10")


@P("in-art", "door-sound", "M", tint="틀 #eceae4(흰색), #3a3d40(검정)", use="벽 면에 놓는다. 폭 1.06, 높이 2.17. 앞이 +z, 뒤쪽도 같은 모양", ground=False)
def door_sound(b, l):
    """연습실 방음 유리문: 두꺼운 흰 틀, 겹유리, 세로 손잡이와 압착 레버(문짝 0.95 x 2.10)"""
    f = dict(mat="panel", color=TINT)
    for s in (-1, 1): b.box(.055, .15, 2.17, (s*.5025, .0, 0), bevel=.003, **f)
    b.box(.95, .15, .055, (0, 0, 2.115), bevel=.003, **f); b.box(.95, .13, .012, (0, 0, 0), mat="stainless", color=STEEL, open="-z")
    for s in (-1, 1): b.box(.10, .062, 2.095, (s*.423, 0, .016), bevel=.004, **f)
    for z, h in ((.016, .14), (2.005, .106)): b.box(.746, .062, h, (0, 0, z), bevel=.004, **f)
    for y in (-.020, .020): b.quad((-.374, y, .155), (.374, y, .155), (.374, y, 2.006), (-.374, y, 2.006), "clear", "#dfeeec", two=True)
    if l < 2:
        for s in (-1, 1): b.quad((-.374, s*.0195, .155), (.374, s*.0195, .155), (.374, s*.0195, .163), (-.374, s*.0195, .163), "dark", "#26282a", two=True)
        for y, s in ((-.031, -1), (.031, 1)):
            b.box(.034, .012, .20, (.425, y+s*.006, .95), bevel=.003, mat="stainless", color=STEEL); rod(b, (.425, y+s*.012, 1.08), (.425, y+s*.052, 1.08), .010, N3(b, 8, 5), "stainless", STEEL); rod(b, (.430, y+s*.050, 1.08), (.310, y+s*.050, 1.08), .010, N3(b, 8, 5), "stainless", STEEL)
        for z in (.30, 1.10, 1.88): b.box(.022, .020, .11, (-.474, -.036, z), mat="stainless", color=STEEL)
        b.box(.24, .045, .050, (-.30, -.054, 2.055), bevel=.004, mat="panel", color="#c9cbcb")


@P("in-art", "panel-groove", "S", stretch="xy", tint="나무 #b99f7e(연한 참나무)", use="벽 면에 놓는다. size [폭, 높이, 1]. 가로 홈은 c.surf 무늬로, 이것은 판 사이 이음과 테두리", ground=False, cast=False)
def panel_groove(b, l):
    """흡음판 벽의 테두리: 12mm 나온 나무 테와 밑 걸레받이"""
    for x, s in ((0, 1), (1, -1)): b.anchor(x, 0); ext(b, [(0, -.014), (s*.03, -.014), (s*.03, 0), (0, 0)], "z", 0, 0, (x, 0, .5), (x, 1, .5), "wood", TINT, False)
    ext(b, [(-.014, 0), (0, 0), (0, .07), (-.014, .07)], "x", 0, 0, (0, 0, .5), (1, 0, .5), "wood", TINT, False)
    ext(b, [(-.014, -.03), (0, -.03), (0, 0), (-.014, 0)], "x", 0, 0, (0, 1, .5), (1, 1, .5), "wood", TINT, False)


@P("in-art", "metronome", "S", use="앞이 +z. 추 막대는 게임이 따로 그린다(축 y 0.045, z 0.036)")
def metronome(b, l):
    """나무 메트로놈 몸통(밑 11.5cm, 높이 22cm), 눈금판, 태엽 손잡이"""
    w = dict(mat="carpaint", color="#6a2f1a"); V = lambda a, z: [(-a, -a, z), (a, -a, z), (a, a, z), (-a, a, z)]; R = V(.0575, .012)+V(.054, .030)+V(.020, .205)+V(.0165, .218); b.raw(R, [[4*k+i, 4*k+(i+1) % 4, 4*k+4+(i+1) % 4, 4*k+4+i] for k in range(3) for i in range(4)]+[[12, 13, 14, 15]], mat="carpaint", color="#6a2f1a")
    f = lambda x, z, d=.0012: (x, -(.054-(z-.030)*.1943)-d, z); q = lambda x0, z0, x1, z1, m, c, d=.0012: b.quad(f(x0, z0, d), f(x1, z0, d), f(x1, z1, d), f(x0, z1, d), m, c)
    V2 = [f(-.040, .036), f(.040, .036), f(.013, .190), f(-.013, .190)]; b.quad(*V2, "wood", "#2c1710")
    if l < 2:
        q(-.009, .050, .009, .182, "sign", "#e9dfc4", .002)
        for i in range(12 if l == 0 else 6): z = .060+.0105*i*(1 if l == 0 else 2); q(-.009, z, -.002 if i % 3 else .004, z+.0009, "dark", "#2a221c", .0026)
        for sx in (-1, 1):
            for sy in (-1, 1): b.cyl(.008, .012, (sx*.045, sy*.045, 0), mat="chrome", color=BRASS, n=N3(b, 10, 6), caps="none")
        b.cyl(.004, .016, (.050, 0, .070), (0, 90, 0), "chrome", BRASS, N3(b, 7, 5)); b.box(.004, .026, .012, (.068, 0, .064), mat="chrome", color=BRASS, bevel=.002)


@P("in-art", "air-box", "S", use="벽 앞. 앞이 +z")
def air_box(b, l):
    """공기청정기(0.38 x 0.24 x 0.62m, 상표 없음)"""
    w = dict(mat="plastic", color="#eceeec"); body(b, .38, .24, [(.006, 0), (0, .01), (0, .60), (.010, .62)], .035, N3(b, 3, 2, 1), **w)
    if l < 2:
        m = N3(b, 16, 7)
        for i in range(m): b.box(.30, .010, .010, (0, -.122, .08+.30*i/(m-1)), mat="plastic", color="#d3d6d5", open="+y")
        b.box(.28, .16, .004, (0, .01, .619), mat="dark", color="#3a3e41"); face(b, -.05, .50, .05, .525, -.1215, "dark", "#26292b"); face(b, -.012, .507, .012, .518, -.1225, "lamp", "#7fd6ff")


def finish():
    for m in ("in_craft", "in_gym", "in_pool"):
        if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), m+".py")): __import__(m)


if __name__ == "__main__":
    finish()
    args = [a for a in sys.argv[1:] if not a.startswith("-")]; fam = [a for a in args if a in GROUPS]; ids = [a for a in args if a not in GROUPS]; show = "--preview" in sys.argv; sys.argv = sys.argv[:1]; bad = 0
    if ids and "KIT_OUT" not in os.environ: kitlib.OUT = "/tmp/iv/in/kit"  # 몇 개만 만들 때는 저장소의 묶음을 덮지 않는다
    for g in fam or list(GROUPS):
        kitlib.PARTS[:] = [p for p in GROUPS[g] if not ids or p.id in ids]
        if not kitlib.PARTS: continue
        try: build(g, nominal=NOMINAL, preview=show)
        except SystemExit: bad = 1
    sys.exit(bad)
