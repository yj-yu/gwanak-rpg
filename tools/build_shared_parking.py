"""shared-parking.json 만들기 — 자전거와 공유 탈것을 세우는 캠퍼스 주차 지점.

세 공개 출처를 합친다. 네이버, 카카오 같은 상용 지도는 약관이 데이터 추출과 재배포를 막으므로 쓰지 않는다.

  1) 서울대학교 캠퍼스맵 편의시설 (https://map.snu.ac.kr)
     GET /api/amenities.action?convin_inst_knd_cd=<분류>&current_lat_val=&current_lon_val=
     분류 51 = 자전거 거치대, 50 = 개인형 이동장치 주차구역. 응답은 cp949 JSON, rows[] 에
     convin_inst_seq, convin_inst_kor_nm, convin_inst_eng_nm, lat_val, lon_val 이 들어 있다.
     분류 목록은 /api/amenities/category.action. 학교가 캠퍼스맵으로 공개하는 교내 시설 정보이고,
     이것만이 교내 거치대를 담고 있다(구청 자산 목록과 OSM 에는 거의 없다).
  2) 행정안전부 자전거보관소정보 (공공누리 1유형, 출처표시)
     https://www.data.go.kr/data/15017318/standard.do
     파일: https://file.localdata.go.kr/file/download/bicycle_parking_info/info?orgCode=3200000 (서울관악구)
     캠퍼스 밖 관악구 거치대를 채운다. 보관대수와 공기주입기, 수리대 여부가 있다.
  3) campus.json 의 OSM POI (ODbL 1.0)
     amenity=bicycle_rental(따릉이 대여소)과 amenity=bicycle_parking.

    python3 tools/build_shared_parking.py

좌표는 build_campus.py 와 같은 평면(원점 126.951, 37.462, 미터, z 는 남쪽이 +)으로 바꾼다.
게임에서 읽는 쪽은 bike-rack.js.
"""
import csv, io, json, math, os, sys, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

LON0, LAT0 = 126.951, 37.462
KX = 111320 * math.cos(math.radians(LAT0))
KY = 110574
X0, Z0, X1, Z1 = -1148.7, -1105.7, 972.0, 1824.5  # campus.json 의 bounds

SNU_API = "https://map.snu.ac.kr/api/amenities.action?convin_inst_knd_cd={cd}&current_lat_val=&current_lon_val="
SNU_KIND = {"51": "rack", "50": "pm"}  # 자전거 거치대 / 개인형 이동장치 주차구역
MOIS_URL = "https://file.localdata.go.kr/file/download/bicycle_parking_info/info?orgCode=3200000"
UA = {"User-Agent": "GwanakCampusSim/0.2 (educational prototype)"}
MERGE_M = 20.0  # 이보다 가까운 같은 종류는 한 곳으로 본다


def proj(lon, lat):
    return [round((lon - LON0) * KX, 1), round(-(lat - LAT0) * KY, 1)]


def in_world(x, z):
    return X0 <= x <= X1 and Z0 <= z <= Z1


def grab(url, cache, referer=None):
    if os.path.exists(cache) and os.path.getsize(cache) > 500:
        return open(cache, "rb").read()
    headers = dict(UA)
    if referer:
        headers["Referer"] = referer
    data = urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=120).read()
    os.makedirs(os.path.dirname(cache), exist_ok=True)
    open(cache, "wb").write(data)
    return data


def read_snu(cache_dir):
    out = []
    for cd, kind in SNU_KIND.items():
        raw = grab(SNU_API.format(cd=cd), os.path.join(cache_dir, f"snu_amenities_{cd}.json"))
        doc = json.loads(raw.decode("cp949", "replace"))
        for r in doc.get("rows") or []:
            try:
                x, z = proj(float(r["lon_val"]), float(r["lat_val"]))
            except (KeyError, TypeError, ValueError):
                continue
            if not in_world(x, z):
                continue
            out.append({"x": x, "z": z, "k": kind, "cap": 0,
                        "n": (r.get("convin_inst_kor_nm") or "").strip(),
                        "en": (r.get("convin_inst_eng_nm") or "").strip(),
                        "src": "snu", "seq": r.get("convin_inst_seq")})
    return out


def read_mois(cache_dir):
    raw = grab(MOIS_URL, os.path.join(cache_dir, "bicycle_parking_gwanak.csv"),
               referer="https://file.localdata.go.kr/file/bicycle_parking_info/info")
    out = []
    for r in csv.DictReader(io.StringIO(raw.decode("cp949", "replace"))):
        try:
            x, z = proj(float(r["WGS84경도"]), float(r["WGS84위도"]))
        except (KeyError, TypeError, ValueError):
            continue
        if not in_world(x, z):
            continue
        try:
            cap = int(float(r.get("보관대수") or 0))
        except ValueError:
            cap = 0
        yes = lambda k: (r.get(k) or "").strip() in ("Y", "y", "여", "있음")
        out.append({"x": x, "z": z, "k": "rack", "cap": cap,
                    "n": (r.get("자전거보관소명") or "").strip(), "en": "",
                    "pump": yes("공기주입기비치여부"), "fix": yes("수리대설치여부"),
                    "roof": yes("차양막설치여부"), "src": "mois"})
    return out


def read_osm():
    """campus.json 에 이미 들어 있는 OSM POI 를 쓴다(따로 받지 않는다)."""
    with open(os.path.join(ROOT, "campus.json"), encoding="utf-8") as f:
        d = json.load(f)
    out = []
    for p in d.get("poi") or []:
        if p.get("t") not in ("bicycle_rental", "bicycle_parking"):
            continue
        x, z = p["c"]
        out.append({"x": x, "z": z,
                    "k": "rental" if p["t"] == "bicycle_rental" else "rack",
                    "cap": 0, "n": (p.get("n") or "").strip(), "en": "", "src": "osm"})
    return out


def merge(spots):
    """가까운 같은 종류를 하나로. 서울대 자료를 가장 믿고, 이름과 설비는 있는 쪽을 남긴다."""
    rank = {"snu": 0, "mois": 1, "osm": 2}
    spots = sorted(spots, key=lambda s: (rank.get(s["src"], 9), -s["cap"]))
    kept = []
    for s in spots:
        hit = next((q for q in kept if q["k"] == s["k"]
                    and math.hypot(q["x"] - s["x"], q["z"] - s["z"]) <= MERGE_M), None)
        if hit is None:
            kept.append(dict(s))
            continue
        if hit["src"] == s["src"] and abs(hit["x"] - s["x"]) < 0.5 and abs(hit["z"] - s["z"]) < 0.5:
            hit["cap"] += s["cap"]      # 같은 자리에 두 줄로 올라온 것은 합친다
        else:
            hit["cap"] = max(hit["cap"], s["cap"])
        for k in ("n", "en"):
            if not hit.get(k) and s.get(k):
                hit[k] = s[k]
        for k in ("pump", "fix", "roof"):
            hit[k] = hit.get(k) or s.get(k)
        if s["src"] not in hit["src"]:
            hit["src"] += "+" + s["src"]
    return kept


def main():
    cache = os.path.join(ROOT, "osm2")
    if not os.path.isdir(cache):
        cache = os.path.join(HERE, ".cache")
    try:
        spots = merge(read_snu(cache) + read_mois(cache) + read_osm())
    except OSError as e:
        print("내려받기 실패:", e, file=sys.stderr)
        return 1
    spots.sort(key=lambda s: (s["k"], s["z"], s["x"]))

    out = []
    for i, s in enumerate(spots):
        item = {"id": f"{s['k'][0]}{i:02d}", "x": s["x"], "z": s["z"], "k": s["k"],
                "src": s["src"]}
        if s["cap"]:
            item["cap"] = s["cap"]
        if s.get("n"):
            item["n"] = s["n"]
        if s.get("en"):
            item["en"] = s["en"]
        for k in ("pump", "fix", "roof"):
            if s.get(k):
                item[k] = True
        out.append(item)

    doc = {
        "attr": ("교내 자전거 거치대와 개인형 이동장치 주차구역: 서울대학교 캠퍼스맵(map.snu.ac.kr). "
                 "교외 자전거보관소: 행정안전부 자전거보관소정보(공공데이터포털, 공공누리 1유형 출처표시). "
                 "따릉이 대여소: Map data (c) OpenStreetMap contributors (ODbL 1.0)."),
        "note": "tools/build_shared_parking.py 가 만든다. 손으로 고치지 말 것.",
        "spots": out,
    }
    with open(os.path.join(ROOT, "shared-parking.json"), "w", encoding="utf-8") as f:
        json.dump(doc, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")
    from collections import Counter
    c = Counter(s["k"] for s in out)
    print(f"shared-parking.json: {len(out)}곳 "
          f"(자전거 거치대 {c['rack']}, 킥보드 주차구역 {c['pm']}, 따릉이 대여소 {c['rental']})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
