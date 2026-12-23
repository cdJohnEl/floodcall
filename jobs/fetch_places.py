"""Look up candidate riverside communities in OpenStreetMap (Nominatim, 1 request/second)."""
import json, time, urllib.parse, urllib.request, pathlib
C = [l.split("|") for l in """Adankolo|Kogi|7.79,6.74
Ganaja|Kogi|7.74,6.74
Lokoja|Kogi|7.80,6.74
Felele|Kogi|7.86,6.72
Koton Karfe|Kogi|8.10,6.80
Shintaku|Kogi|7.79,6.78
Ajaokuta|Kogi|7.56,6.65
Itobe|Kogi|7.40,6.70
Idah|Kogi|7.11,6.73
Onyedega|Kogi|6.90,6.75
Odeke|Kogi|6.80,6.75
Echeno|Kogi|6.85,6.75
Geregu|Kogi|7.48,6.67
Gboloko|Kogi|7.75,6.95
Bagana|Kogi|7.98,7.55
Eroko|Kogi|7.60,6.75
Jamata|Kogi|8.05,6.75
Umaisha|Nasarawa|8.02,7.20
Loko|Nasarawa|8.00,7.83
Makurdi|Benue|7.73,8.53
Onitsha|Anambra|6.14,6.78
Atani|Anambra|6.01,6.75
Odekpe|Anambra|6.08,6.76
Okpoko|Anambra|6.12,6.78
Ossomala|Anambra|5.86,6.70
Ogwu Ikpele|Anambra|5.75,6.65
Umunankwo|Anambra|5.92,6.72
Akili Ozizor|Anambra|5.97,6.74
Nzam|Anambra|6.45,6.72
Otuocha|Anambra|6.34,6.85
Umuleri|Anambra|6.31,6.86
Nsugbe|Anambra|6.25,6.82
Iyiowa Odekpe|Anambra|6.09,6.77
Inoma|Anambra|6.50,6.70
Anam|Anambra|6.35,6.78
Asaba|Delta|6.20,6.73
Illah|Delta|6.42,6.65
Aboh|Delta|5.55,6.53
Patani|Delta|5.23,6.19
Yenagoa|Bayelsa|4.92,6.26
Sagbama|Bayelsa|5.15,6.19
Kaiama|Bayelsa|5.12,6.30
Odi|Bayelsa|5.17,6.30
Sabagreia|Bayelsa|5.04,6.25
Amassoma|Bayelsa|4.97,6.11
Trofani|Bayelsa|5.27,6.33
Agbere|Bayelsa|5.24,6.36
Sampou|Bayelsa|5.11,6.31
Adagbabiri|Bayelsa|5.18,6.20
Tungbo|Bayelsa|5.12,6.15
Oporoma|Bayelsa|4.80,6.08
Swali|Bayelsa|4.91,6.27""".splitlines()]
out=[]
for n,st,ll in C:
    a,o=map(float,ll.split(","))
    q=urllib.parse.urlencode(dict(q=f"{n}, {st}, Nigeria",format="jsonv2",limit=5,addressdetails=1,viewbox=f"{o-.35},{a+.35},{o+.35},{a-.35}",bounded=1))
    r=urllib.request.Request("https://nominatim.openstreetmap.org/search?"+q,headers={"User-Agent":"FloodCall-student-hackathon/1.0"})
    try: d=json.load(urllib.request.urlopen(r,timeout=30))
    except Exception as e: print(n,"ERR",e); d=[]
    d=[x for x in d if x["category"] in("place","boundary")]
    d.sort(key=lambda x:x["category"]!="place")
    if d:
        x=d[0]; ad=x["address"]; out.append(dict(name=n,state=st,lga=ad.get("county") or ad.get("municipality") or ad.get("city") or "",lat=float(x["lat"]),lon=float(x["lon"]),osm=f'{x["osm_type"]}/{x["osm_id"]}',type=x["category"]+"/"+x["type"]))
        print(out[-1])
    else: print(n,"none")
    time.sleep(1.2)
pathlib.Path("data/raw/places.json").write_text(json.dumps(out,indent=1))
print(len(out))
