"""실내 공용 부품 묶음: 가구, 천장과 벽 설비, 문과 창, 작은 물건. 학교 어느 방에나 되풀이해 놓는다.

    /opt/blender/venv/bin/python tools/blender/kit/indoor.py [묶음 ...] [부품id ...] [--preview]

부품은 indoor_seat.py(앉는 것), indoor_desk.py(책상), indoor_store.py(수납과 책), indoor_fix.py(천장, 벽), indoor_door.py(문, 창), indoor_small.py(책상 위), indoor_floor.py(바닥 설비와 화분)에 있고
그림판은 indoor_atlas.py 가 그린다. 만들 때마다 부품 목록 docs/kit-indoor.md 를 새로 쓴다(PARTS_MD 환경변수를 주면 그 자리에만). 치수 근거는 kit/SOURCES.md, 점검은 tests/kit-indoortest.js."""
import importlib, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kitlib, indoor_atlas
from indoor_lib import GROUPS, NOMINAL, INFO, ROOT, build
HERE = os.path.dirname(os.path.abspath(__file__))
for m in ("indoor_seat", "indoor_desk", "indoor_store", "indoor_fix", "indoor_door", "indoor_small", "indoor_floor"):
    if os.path.exists(os.path.join(HERE, m+".py")): importlib.import_module(m)

NAMES = {"indoor": "앉는 것", "indoor-desk": "책상과 탁자", "indoor-store": "수납, 책, 도서관 장치", "indoor-fix": "천장과 벽 설비", "indoor-door": "문, 창, 구조", "indoor-small": "책상과 식탁 위 물건", "indoor-floor": "바닥 설비, 안내물, 화분"}
AX = {"": "", "x": "가로(size[0])", "xy": "가로와 높이(size[0], size[1])", "xyz": "가로, 높이, 깊이(size)"}


def listing(path):
    """부품 목록 문서. 크기는 만들어진 상자에서 읽는다(늘어나는 부품은 기준 크기)"""
    db = "/tmp/kit/indoor-boxes.json"; old = json.load(open(db)) if os.path.exists(db) else {}
    for g, ps in GROUPS.items():
        for p in ps:
            if p.data: lo, hi = p.data[0]["box"]; old[p.id] = {"box": [round(float(v), 3) for v in (*lo, *hi)], "tri": [len(d["i"]) for d in p.data]}
    ids = {p.id for ps in GROUPS.values() for p in ps}; old = {k: v for k, v in old.items() if k in ids}; os.makedirs(os.path.dirname(db), exist_ok=True); json.dump(old, open(db, "w"))
    T = ["# 실내 공용 부품 목록 (자동으로 새로 쓴다: tools/blender/kit/indoor.py)", "",
         "- 받기: `kits:["+", ".join(f'"{g}"' for g in GROUPS)+"]` 가운데 쓰는 묶음만. 놓기: `c.part(\"id\",x,y,z,{yaw,size:[w,h,d],c:0xrrggbb})`",
         "- 앞은 게임 +z(yaw 0). 원점: 바닥 물건은 바닥 가운데, 벽 물건은 벽 면의 가운데(높이는 설명에), 천장 물건은 천장 면(아래로 매달린다). 아래 크기는 폭 x 높이 x 깊이(m)",
         "- 색을 받는 부품은 `c` 를 꼭 준다(안 주면 흰색). 늘어나는 부품은 `size` 에 실제 길이를 준다(두께는 그대로). 늘어나지 않는 것도 `size:[1.02,1,1]` 처럼 조금 늘릴 수 있다",
         "- `age` 는 0.05~0.15 로 준다. 안 주면 야외 물건처럼 낡고 나무가 회색으로 바랜다. 등의 빛나는 면은 `lamp` 재질이라 밤 값(uKitS.x)으로 켜진다", "- 벽 문(door-*)은 벽에 구멍을 내지 않고 벽 면에 붙이고, 움직이는 문은 leaf-* 와 frame-door 로 따로 놓는다. 천장 물건은 모두 천장 면 아래에 있어 천장 판에 가려지지 않는다",
         "- 비슷한 물건을 새로 만들기 전에 색(c), 크기(size, s), yaw 로 바꿔 쓸 수 있는지 본다. 자판기, 우체통, 무인 정산기, 택배함, 도서 반납함은 yard-booth, 게시물 종이는 yard 묶음에 있다", ""]
    for g, ps in GROUPS.items():
        T += [f"## {g} ({NAMES.get(g, g)}, {len(ps)}종)", "", "| id | 크기 | 늘어남 | 색(c) | 설명 | 놓는 법 |", "|---|---|---|---|---|---|"]
        for p in ps:
            q = old.get(p.id); i = INFO[p.id]; s = "?" if not q else " x ".join(f"{v:.2f}" for v in (q["box"][3]-q["box"][0], q["box"][5]-q["box"][2], q["box"][4]-q["box"][1]))
            T.append(f"| `{p.id}` | {s} | {AX[p.stretch]} | {i['tint'] or '고정'} | {i['doc']} | {i['use']} |")
        T.append("")
    os.makedirs(os.path.dirname(path), exist_ok=True); open(path, "w").write("\n".join(T)); print("목록", path)


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("-")]; fams = [a for a in args if a in GROUPS]; ids = [a for a in args if a not in GROUPS]; show = "--preview" in sys.argv; sys.argv = sys.argv[:1]; bad = 0
    if ids and "KIT_OUT" not in os.environ: kitlib.OUT = "/tmp/ind/kit"  # 몇 개만 만들 때는 저장소의 묶음을 덮지 않는다
    for fam in fams or list(GROUPS):
        kitlib.PARTS[:] = [p for p in GROUPS[fam] if not ids or p.id in ids]
        if not kitlib.PARTS: continue
        at = indoor_atlas.draw(fam, kitlib.OUT)
        try: build(fam, nominal=NOMINAL, preview=show, extra={"atlas": os.path.basename(at)} if at else None)
        except SystemExit: bad = 1
    listing(os.environ.get("PARTS_MD") or os.path.join(ROOT, "docs/kit-indoor.md")); sys.exit(bad)
