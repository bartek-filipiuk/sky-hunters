"""Numerical checks for all exported game sights."""
from pathlib import Path
import numpy as np
import json
import sys
dir=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[2]/'dist/assets/terrain'
files=sorted(dir.glob('*.json'))
assert len(files)==8
for file in files:
    d=json.load(file.open())
    assert len(d['views'])==3
    for v in d['views']:
        a=np.array(v['layers'])
        assert a.shape==(6,1800)
        assert np.isfinite(a).all() and (np.abs(a)<90).all()
        assert 0<=v['bearing']<360
        idx=v['bearing']*5
        i=int(idx); f=idx-i
        peaks=a[:,i]*(1-f)+a[:,(i+1)%1800]*f
        assert np.argmax(peaks)==v['targetLayer']
        assert abs(np.max(peaks)-v['angle'])<.002
        assert v['distances'][4]<=v['distance']<v['distances'][5]
        sky=np.max(a,axis=0)
        span=sky[np.arange(i-90,i+91)%1800]
        print(f"{d['id']:12} {v['name']:24} {v['bearing']:7.2f}° {v['angle']:6.2f}°  ±18° peak offset {(np.argmax(span)-90)/5:6.1f}° vertical excess {span.max()-v['angle']:6.2f}° profile span {span.max()-span.min():5.1f}°")
