"""Generate reproducible terrain profiles from AWS Open Data Terrain Tiles (Mapzen)."""
import concurrent.futures as cf
from pathlib import Path
import math
import subprocess
import tempfile
import json
import sys
import time
import numpy as np
from PIL import Image

R=6371008.8
script=Path(__file__).resolve().parent
cache=Path(tempfile.gettempdir())/'sky-terrain'/'cache'
sites=json.loads((script/'sites.json').read_text())
output=Path(sys.argv[1]) if len(sys.argv)>1 else script.parent.parent/'dist/assets/terrain'
output.mkdir(exist_ok=True,parents=True)
cache.mkdir(exist_ok=True,parents=True)

def tile(z,x,y):
    p=cache/f"{z}-{x}-{y}.png"
    if not p.exists():
        url=f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"
        for attempt in range(3):
            try:
                subprocess.run(['curl','-fsSL','--max-time','20',url,'-o',str(p)],check=True)
                with Image.open(p) as data:
                    assert data.size==(256,256)
                break
            except Exception:
                p.unlink(missing_ok=True)
                if attempt==2:
                    print("Failed",url,flush=True)
                    raise
                time.sleep(.5)
    with Image.open(p) as data:
        raw=np.asarray(data,dtype=np.float32)
    return raw[:,:,0]*256+raw[:,:,1]+raw[:,:,2]/256-32768

def pixel(z,lat,lon):
    f=128*2**z
    return (lon/np.pi+1)*f-.5,(1-np.arcsinh(np.tan(lat))/np.pi)*f-.5

def bbox(views,z,r):
    lats,lons=np.deg2rad(np.array([o[1:3] for o in views])).T
    xs,ys=pixel(z,lats,lons)
    width=r/R*128*2**z/math.pi/np.cos(lats.max()+r/R)+2
    return (int((xs.min()-width)//256),int((xs.max()+width)//256),
            int((ys.min()-width)//256),int((ys.max()+width)//256))

def ranges(z,r):
    # Coarsen far-away tiles to keep downloads modest.
    return [(z,min(r,14000) if z<13 else 4600),(10,r)]

if __name__=="__main__":
    with cf.ThreadPoolExecutor(6) as pool:
        futures={}
        for slug,target,views,zmax,rmax in sites:
            for z,r in ranges(zmax,rmax):
                x0,x1,y0,y1=bbox(views,z,r)
                print(slug,z,r,x0,x1,y0,y1,flush=True)
                for x in range(x0,x1+1):
                    for y in range(y0,y1+1):
                        futures[z,x,y]=pool.submit(tile,z,x,y)
        print(len(futures),"tiles",flush=True)
        for f in cf.as_completed(futures.values()): f.result()
    print("tiles ready",flush=True)

def make_grid(views,z,r):
    x0,x1,y0,y1=bbox(views,z,r)
    dem=np.block([[tile(z,x,y) for x in range(x0,x1+1)] for y in range(y0,y1+1)])
    def sample(phi,lamb):
        xx,yy=pixel(z,phi,lamb)
        xx-=x0*256
        yy-=y0*256
        x=xx.astype(int)
        y=yy.astype(int)
        fx=xx-x
        fy=yy-y
        assert np.min(x)>=0 and np.min(y)>=0
        return (1-fy)*((1-fx)*dem[y,x]+fx*dem[y,x+1])+fy*((1-fx)*dem[y+1,x]+fx*dem[y+1,x+1])
    return sample

def point(name,lat,lon,alt):
    return dict(name=name,lat=lat,lon=lon,alt=int(round(alt)))

def bearing_distance(lat,lon,tlat,tlon):
    cp,sp=np.cos(lat),np.sin(lat)
    x=np.cos(tlat)*np.sin(tlon-lon)
    y=cp*np.sin(tlat)-sp*np.cos(tlat)*np.cos(tlon-lon)
    z=sp*np.sin(tlat)+cp*np.cos(tlat)*np.cos(tlon-lon)
    return np.rad2deg(np.arctan2(x,y))%360,R*np.arctan2(np.hypot(x,y),z)

az=np.deg2rad(np.arange(1800)*.2)[None,:]
cosaz,sinaz=np.cos(az),np.sin(az)

def render(view,target,grids):
    name,lat,lon=view
    a,b=np.deg2rad([lat,lon])
    observer=grids[0][1](a,b)+2.5
    output=point(*view,observer)
    bearing,d=bearing_distance(a,b,*np.deg2rad(target[1:3]))
    maxd=grids[-1][0]
    starts=[max(105,min(340,d*.04)),.17*d,.36*d,.61*d,.82*d,1.18*d,maxd]
    ranges=np.asarray(starts,dtype=int)
    assert np.all(np.diff(ranges)>0)
    layers=[]
    sa,ca=np.sin(a),np.cos(a)
    for begin,end in zip(ranges,ranges[1:]):
        layer=np.full((az.shape[1],),-90.)
        start=begin
        for radius,get in grids:
            if start>=radius:continue
            last=min(end,radius)
            if last<=start:break
            step=max(6,min(50,(last+start)*.0011))
            for sub in np.array_split(np.linspace(start,last,int((last-start)/step)+2),max(1,int((last-start)/step/100))):
                delta=sub[:,None]/R
                sd,cd=np.sin(delta),np.cos(delta)
                phi=np.arcsin(sa*cd+ca*sd*cosaz)
                lamb=b+np.arctan2(sinaz*sd*ca,cd-sa*np.sin(phi))
                z=get(phi,lamb)
                # Round Earth line of sight relative to the local observer horizontal.
                height=np.rad2deg(np.arctan2((R+z)*cd-(R+observer),(R+z)*sd))
                layer=np.maximum(layer,height.max(axis=0))
            start=last
        layers.append(np.round(layer,3).tolist())
    i=bearing/.2
    k=int(i); q=i-k
    at=np.array([(1-q)*arr[k]+q*arr[(k+1)%1800] for arr in layers])
    theory=np.rad2deg(np.arctan2(target[3]-observer-d*d/(2*R),d))
    print('%-26s alt %5.0f range %5.0f bearing %6.2f angle %5.2f expected %5.2f through '%(name,observer,d,bearing,at[4],theory),np.round(at,1), flush=True)
    output.update(bearing=round(float(bearing),4),angle=round(float(at[4]),3),
                  distance=int(round(d)),targetLayer=4,layers=layers,distances=ranges.tolist())
    return output

if __name__=="__main__":
    for slug,target,views,zmax,rmax in sites:
        grids=[(r,make_grid(views,z,r)) for z,r in ranges(zmax,rmax)]
        profiles=[render(view,target,grids) for view in views]
        data=dict(id=slug,target=point(*target),views=profiles)
        (output/(slug+'.json')).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
