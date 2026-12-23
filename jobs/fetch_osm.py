"""Fetch named schools/halls near each community and the main river lines, from Overpass."""
import json, time, urllib.parse, urllib.request, pathlib
U="https://maps.mail.ru/osm/tools/overpass/api/interpreter"
def q(s):
    for i in range(4):
        try:
            r=urllib.request.Request(U,data=urllib.parse.urlencode({"data":s}).encode(),headers={"User-Agent":"FloodCall-student-hackathon/1.0"})
            return json.load(urllib.request.urlopen(r,timeout=200))["elements"]
        except Exception as e: print("retry",e); time.sleep(8)
    return []
P=json.load(open("data/raw/places.json"))
sel="".join(f'nwr(around:5000,{p["lat"]},{p["lon"]})[amenity~"^(school|college|townhall|community_centre)$"][name];' for p in P)
e=q(f"[out:json][timeout:180];({sel});out center tags;")
S=[dict(name=x["tags"]["name"],kind=x["tags"]["amenity"],lat=x.get("lat") or x["center"]["lat"],lon=x.get("lon") or x["center"]["lon"],osm=f'{x["type"]}/{x["id"]}') for x in e]
pathlib.Path("data/raw/safe_candidates.json").write_text(json.dumps(S,indent=1)); print("schools",len(S))
e=q("[out:json][timeout:180];("+"".join(f'way(around:12000,{p["lat"]},{p["lon"]})[waterway=river];' for p in P)+'way(4.3,5.6,8.4,8.8)[waterway=river][name~"Niger|Benue|Nun|Forcados|Ekole"];);out tags geom;')
F=[dict(type="Feature",properties=dict(name=x["tags"].get("name")),geometry=dict(type="LineString",coordinates=[[g["lon"],g["lat"]] for g in x["geometry"]])) for x in e]
pathlib.Path("data/raw/rivers.geojson").write_text(json.dumps(dict(type="FeatureCollection",features=F)))
from collections import Counter; print("rivers",len(F),Counter(f["properties"]["name"] for f in F), sum(len(f["geometry"]["coordinates"]) for f in F))
import math
for p in P:
    d=sorted((math.hypot((s["lat"]-p["lat"])*111,(s["lon"]-p["lon"])*110),s["name"]) for s in S)
    d=[x for x in d if x[0]<5]; print(p["name"],len(d),[(round(a,1),b) for a,b in d[:3]])
