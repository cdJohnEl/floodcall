"""Snap communities to main-river cells, download history, fit thresholds, save the 2022 replay.
Raw API answers are cached in data/raw so a rerun does not call the API again."""
import json, math, time, urllib.parse, urllib.request, pathlib
import numpy as np
RAW=pathlib.Path("data/raw"); API="https://flood-api.open-meteo.com/v1/flood?"
FIRST,LAST=1997,2021            # the API returns no values before 1997
KM=lambda a,o,b,p: math.hypot((a-b)*111.2,(o-p)*111.2*math.cos(math.radians(a)))

def get(name,**k):
    f=RAW/f"{name}.json"
    if f.exists(): return json.loads(f.read_text())
    for i in range(5):
        try:
            d=json.load(urllib.request.urlopen(API+urllib.parse.urlencode(k,safe=","),timeout=120)); f.write_text(json.dumps(d)); time.sleep(3); return d
        except urllib.error.HTTPError as e:
            print(name,e.code,e.read()[:120]); time.sleep(25)
    raise SystemExit("API unavailable, run again later")

def gumbel(am):
    """Gumbel fit by L-moments -> 2, 5 and 20 year levels."""
    x=np.sort(am,axis=-1); n=x.shape[-1]; b0=x.mean(-1); b1=(x*np.arange(n)).sum(-1)/(n*(n-1))
    s=(2*b1-b0)/math.log(2); m=b0-0.57721566*s
    return [m-s*math.log(-math.log(1-1/T)) for T in (2,5,20)]

def main():
    P=[p for p in json.loads((RAW/"places.json").read_text()) if p["name"]!="Adankolo"]
    # 1. scan every 0.05 degree cell near a community, one flood-season week
    snap=lambda v:round(math.floor(v/.05)*.05+.025,3)
    cells=sorted({(round(snap(p["lat"])+i*.05,3),round(snap(p["lon"])+j*.05,3)) for p in P for i in range(-4,5) for j in range(-4,5) if math.hypot(i,j)<=4.3})
    flow={}
    for c in range(0,len(cells),150):
        ch=cells[c:c+150]
        d=get(f"scan_{c}",latitude=",".join(str(a) for a,_ in ch),longitude=",".join(str(o) for _,o in ch),daily="river_discharge",start_date="2021-09-20",end_date="2021-09-26")
        for x in d:
            v=[y for y in x["daily"]["river_discharge"] if y is not None]
            if v: flow[(round(x["latitude"],3),round(x["longitude"],3))]=float(np.mean(v))
    print("cells scanned",len(cells))
    # 2. nearest cell that carries at least 70% of the largest flow within 25 km, at most 15 km away
    keep=[]
    for p in P:
        near=[(c,v,KM(p["lat"],p["lon"],*c)) for c,v in flow.items() if KM(p["lat"],p["lon"],*c)<=25]
        top=max(v for _,v,_ in near); c,v,km=min((x for x in near if x[1]>=.7*top),key=lambda x:x[2])
        print(f'{p["name"]:14}{c} {v:8.0f} m3/s {km:5.1f} km','' if km<=15 else 'REJECTED')
        if km<=15: keep.append({**p,"cell":f"{c[0]}_{c[1]}","snap_km":round(km,1)})
    # 3. thresholds per unique cell
    rng=np.random.default_rng(2022); pts={}
    for c in sorted({p["cell"] for p in keep}):
        a,o=map(float,c.split("_"))
        d=get(f"hist_{c}",latitude=a,longitude=o,daily="river_discharge",start_date=f"{FIRST}-01-01",end_date="2022-12-31",timezone="GMT")
        t=np.array(d["daily"]["time"]); q=np.array(d["daily"]["river_discharge"],float); y=np.array([int(x[:4]) for x in t])
        yrs=[k for k in range(FIRST,LAST+1) if np.isfinite(q[y==k]).sum()>=330]
        am=np.array([np.nanmax(q[y==k]) for k in yrs]); lv=gumbel(am)
        bs=gumbel(am[rng.integers(0,len(am),(1000,len(am)))])
        w=(t>="2022-08-01")&(t<="2022-10-31")
        lat=a; river="Benue" if o>6.95 and a>7.5 else "Niger"
        pts[c]=dict(id=c,lat=a,lon=o,river=river,confidence="lower" if a<5.65 else "standard",years=len(yrs),
            thresholds=[round(float(v)) for v in lv],
            pct=[[round(float(v)) for v in np.percentile(b,np.arange(0,101,2))] for b in bs],
            annual={**{int(k):round(float(v)) for k,v in zip(yrs,am)},2022:round(float(np.nanmax(q[y==2022])))},
            replay=[round(float(v)) for v in q[w]])
        r=pts[c]; print(c,r["years"],r["thresholds"],"2022 max",r["annual"][2022],[next((str(tt) for tt,v in zip(t[w],q[w]) if v>=l),None) for l in lv])
    json.dump(keep,open(RAW/"snapped.json","w"),indent=1)
    d0=[str(x) for x in t[w]]
    json.dump(dict(source="Copernicus GloFAS v4 via Open-Meteo Flood API",start=d0[0],end=d0[-1],points=list(pts.values())),open("data/river.json","w"))
    print(len(keep),"communities",len(pts),"river points")
if __name__=="__main__": main()
