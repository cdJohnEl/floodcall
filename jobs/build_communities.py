"""Find high ground from terrain tiles and create the fictional households."""
import json, math, random, pathlib, urllib.request, io, re
import numpy as np
from PIL import Image
RAW=pathlib.Path("data/raw"); Z=12; (RAW/"terrain").mkdir(exist_ok=True)
FEAT=json.loads((RAW/"rivers.geojson").read_text())["features"]
rivers=[f["geometry"]["coordinates"] for f in FEAT]
MAIN=[f["geometry"]["coordinates"] for f in FEAT if re.search("Niger|Benu|Nun|Forcados",f["properties"]["name"] or "")]
SEG=np.array([(*a,*b) for l in rivers for a,b in zip(l,l[1:])])           # lon,lat,lon,lat
def xy(lat,lon,lat0): return lon*111.2*math.cos(math.radians(lat0)), lat*111.2
def river_km(lat,lon):
    k=111.2*math.cos(math.radians(lat)); ax,ay,bx,by=(SEG[:,0]-lon)*k,(SEG[:,1]-lat)*111.2,(SEG[:,2]-lon)*k,(SEG[:,3]-lat)*111.2
    dx,dy=bx-ax,by-ay; t=np.clip(-(ax*dx+ay*dy)/np.maximum(dx*dx+dy*dy,1e-12),0,1); return float(np.hypot(ax+t*dx,ay+t*dy).min())
def crosses(a,b):
    (y1,x1),(y2,x2)=a,b; o=lambda ax,ay,bx,by,cx,cy:(bx-ax)*(cy-ay)-(by-ay)*(cx-ax)
    s1=o(x1,y1,x2,y2,SEG[:,0],SEG[:,1])*o(x1,y1,x2,y2,SEG[:,2],SEG[:,3])
    s2=o(SEG[:,0],SEG[:,1],SEG[:,2],SEG[:,3],x1,y1)*o(SEG[:,0],SEG[:,1],SEG[:,2],SEG[:,3],x2,y2)
    return bool(((s1<0)&(s2<0)).any())
cache={}
def tile(x,y):
    if (x,y) not in cache:
        f=RAW/"terrain"/f"{x}_{y}.png"
        if not f.exists(): f.write_bytes(urllib.request.urlopen(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png",timeout=60).read())
        a=np.asarray(Image.open(f).convert("RGB")).astype(float); cache[x,y]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
    return cache[x,y]
def elev(lat,lon,r=2):
    n=2**Z*256; px=(lon+180)/360*n; s=math.sin(math.radians(lat)); py=(.5-math.log((1+s)/(1-s))/(4*math.pi))*n
    v=[tile(int(px+i)//256,int(py+j)//256)[int(py+j)%256,int(px+i)%256] for i in range(-r,r+1) for j in range(-r,r+1)]
    return float(np.median(v))
DIR=["N","NE","E","SE","S","SW","W","NW"]
def find_high(lat,lon):
    base=elev(lat,lon); rk=river_km(lat,lon); c=[]
    for km in np.arange(.6,5.01,.2):
        for b in range(0,360,15):
            la=lat+km*math.cos(math.radians(b))/111.2; lo=lon+km*math.sin(math.radians(b))/(111.2*math.cos(math.radians(lat)))
            if river_km(la,lo)<rk+.4*km or crosses((lat,lon),(la,lo)): continue
            c.append((elev(la,lo)-base,km,b,la,lo))
    if not c: return None
    good=[x for x in c if x[0]>=15]
    g=min(good,key=lambda x:(x[1],-x[0])) if good else max(c,key=lambda x:x[0]-x[1]*1.5)
    return dict(lat=round(g[3],5),lon=round(g[4],5),km=round(g[1],1),dir=DIR[round(g[2]/45)%8],gain_m=round(g[0]),elev_m=round(base+g[0])),round(base),round(rk,2)
LANG={"Benue":["ha","en","pcm"],"Nasarawa":["ha","ha","en"],"Kogi":["ha","yo","en","pcm"],"Anambra":["ig","ig","en","pcm"],"Delta":["ig","pcm","en"],"Bayelsa":["pcm","pcm","en"]}
NAMES={"ha":["Sani","Garba","Danjuma","Yakubu","Bello","Hauwa","Shehu","Ladi","Audu","Zainab"],"yo":["Adebayo","Folake","Ogundele","Ayodele","Bamidele","Titilayo","Oladipo","Kehinde"],"ig":["Okeke","Nwosu","Ngozi","Eze","Chukwuma","Adaeze","Obiora","Nneka","Uche","Ifeoma"],"pcm":["Ebiere","Tari","Preye","Timi","Boma","Ovie","Efe","Doubara","Ese"],"en":["Musa","James","Grace","Emmanuel","Abu","Esther","Peter","Joy","Daniel"]}
HERO={"Loko":dict(language="ha",name="Sani",adults=2,children=4,elderly=1,disabled=0,livestock="goats",boat=False,result="needs_help"),
 "Lokoja":dict(language="yo",name="Adebayo",adults=2,children=2,elderly=1,disabled=0,livestock=None,boat=False,result="heard"),
 "Atani":dict(language="ig",name="Okeke",adults=3,children=3,elderly=0,disabled=0,livestock="chickens",boat=True,result="heard"),
 "Sagbama":dict(language="pcm",name="Ebiere",adults=1,children=3,elderly=1,disabled=0,livestock=None,boat=False,result="needs_help"),
 "Lokoja#2":dict(language="en",name="Musa",adults=2,children=1,elderly=1,disabled=1,livestock=None,boat=False,result="needs_help")}
def main():
    rng=random.Random(2022); com=[]; hh=[]
    for p in json.loads((RAW/"snapped.json").read_text()):
        h=find_high(p["lat"],p["lon"])
        if not h: print("no route away from river:",p["name"]); continue
        sp,base,rk=h; cid=re.sub(r"\W+","-",p["name"].lower()); delta=p["lat"]<5.65
        com.append(dict(id=cid,name=p["name"],state=p["state"],lga=p["lga"].replace("Markurdi","Makurdi").replace("Yenegoa","Yenagoa"),lat=round(p["lat"],5),lon=round(p["lon"],5),osm=p["osm"],point=p["cell"],snap_km=p["snap_km"],river_km=rk,elev_m=base,
            safe={**sp,"quality":"tree_cover" if delta else ("good" if sp["gain_m"]>=15 else "limited")}))
        print(f'{p["name"]:13} river {rk:5.2f} km elev {base:4d} ->',sp,com[-1]["safe"]["quality"])
        heroes=[v for k,v in HERO.items() if k.split("#")[0]==p["name"]]; used=[]
        for i in range(6):
            H=heroes[i] if i<len(heroes) else None
            for _ in range(300):
                r=rng.uniform(.12,1.1)*(1 if i else .6); b=rng.uniform(0,2*math.pi); la=p["lat"]+r*math.cos(b)/111.2; lo=p["lon"]+r*math.sin(b)/111.2
                if river_km(la,lo)>=min(rk,.7) and not crosses((p["lat"],p["lon"]),(la,lo)) and all(math.hypot(la-a,lo-o)>.0016 for a,o in used): break
            used.append((la,lo)); lang=H["language"] if H else rng.choice(LANG[p["state"]])
            name=H["name"] if H else rng.choice([n for n in NAMES[lang] if n not in [x["name"] for x in hh if x["community"]==cid]])
            d=math.hypot((la-sp["lat"])*111.2,(lo-sp["lon"])*110.5); hd=DIR[round(math.degrees(math.atan2(sp["lon"]-lo,sp["lat"]-la))%360/45)%8]
            x=dict(id=f"{cid}-{i+1}",community=cid,name=name,language=lang,adults=rng.randint(1,4),children=rng.choice([0,1,2,2,3,4,5]),elderly=rng.choice([0,0,0,1,1,2]),disabled=1 if rng.random()<.14 else 0,livestock=rng.choice([None,None,"goats","chickens","goats"]),boat=rng.random()<.25,lat=round(la,5),lon=round(lo,5),safe_km=round(d,1),dir=hd)
            if H: x.update({k:v for k,v in H.items() if k!="result"},hero=True)
            # simulated answers used by the replay until a person presses a key
            need=.10+.12*(x["elderly"]>0)+.22*x["disabled"]+.08*(not x["boat"]); u=rng.random()
            w="needs_help" if u<need*.6 else "no_answer" if u<need*.6+.16 else "heard"; u=rng.random()
            dg="needs_help" if w=="needs_help" or u<need else "no_answer" if u<need+.07 else "heard"
            x["sim"]=dict(warning=H["result"] if H else w,danger=H["result"] if H else dg); hh.append(x)
    json.dump(com,open("data/communities.json","w"),ensure_ascii=False,indent=1); json.dump(hh,open("data/households.json","w"),ensure_ascii=False)
    # river lines for the map, thinned
    out=[]
    for l in MAIN:
        k=[l[0]]
        for q in l[1:-1]:
            if math.hypot(q[0]-k[-1][0],q[1]-k[-1][1])>.004: k.append(q)
        out.append([[round(a,4),round(b,4)] for a,b in k+[l[-1]]])
    json.dump(dict(type="FeatureCollection",features=[dict(type="Feature",properties={},geometry=dict(type="LineString",coordinates=c)) for c in out]),open("data/rivers.json","w"))
    lon=[c for l in rivers for c in l]; print("river extent",min(lon),max(lon),min(c[1] for c in lon),max(c[1] for c in lon))
    from collections import Counter; print(len(com),len(hh),Counter(x["language"] for x in hh),Counter(x["sim"]["warning"] for x in hh),Counter(x["sim"]["danger"] for x in hh))
main()
