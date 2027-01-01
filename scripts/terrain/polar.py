"""Sample a height field on rays around each tripod, for the terrain renderer.
Run after terrain.py. Output is a temporary array of distances and elevations in metres.
"""
from pathlib import Path
import tempfile
import numpy as np
from terrain import sites, R, make_grid, ranges

cache = Path(tempfile.gettempdir()) / 'sky-terrain' / 'polar'
cache.mkdir(exist_ok=True, parents=True)
bear = np.deg2rad(np.arange(2048)*360/2048)
for slug,target,points,zmax,rmax in sites:
    grids=[(r,make_grid(points,z,r)) for z,r in ranges(zmax,rmax)]
    for i,(_,lat,lon) in enumerate(points):
        phi0,lam0=np.deg2rad([lat,lon])
        observer=grids[0][1](phi0,lam0)+2.5
        sp,cp=np.sin(phi0),np.cos(phi0)
        # Sparse samples nearby, resolve distant ridges every 25–55 m.
        dist=np.concatenate([np.geomspace(1,1200,164,endpoint=False),np.linspace(1200,rmax,625)])
        field=np.empty((dist.size,2049),dtype='<f4')
        field[:,0]=dist
        for indices in np.array_split(np.arange(dist.size),10):
            d=dist[indices,None]
            sa,ca=np.sin(d/R),np.cos(d/R)
            phi=np.arcsin(sp*ca+cp*sa*np.cos(bear))
            lam=lam0+np.arctan2(np.sin(bear)*sa*cp,ca-sp*np.sin(phi))
            # Blend lower and higher resolution away from the observing point.
            height=grids[1][1](phi,lam)
            near=(d[:,0]<grids[0][0])
            if near.any():
                t=np.clip((1-d[near]/grids[0][0])*8,0,1)
                height[near]+=t*(grids[0][1](phi[near],lam[near])-height[near])
            field[indices,1:]=((R+height)*ca-(R+observer))
        assert np.isfinite(field).all()
        field.tofile(cache/f'{slug}-{i}.bin')
    print(slug,flush=True)
