"""Validate the small example's half-open master clock; no Blender dependency."""
import json
import math
import sys
from pathlib import Path

def validate(p):
    d = json.loads(Path(p).read_text(encoding='utf-8'))
    for k in ('fps', 'width', 'height'):
        if type(d.get(k)) is not int or d[k] <= 0: raise ValueError(f'{k} must be positive integer')
    if d['width'] % 2 or d['height'] % 2: raise ValueError('width and height must be even')
    if not isinstance(d.get('shots'), list) or not d['shots']: raise ValueError('shots required')
    cursor=0; ids=set()
    for s in d['shots']:
        sid=s.get('id')
        if not isinstance(sid,str) or not sid.isascii() or not sid.isalnum() or sid in ids: raise ValueError('shot ids must be unique ASCII alphanumeric')
        ids.add(sid)
        if type(s.get('start')) is not int or s['start'] != cursor: raise ValueError(f'{sid}: gap/overlap')
        if type(s.get('duration')) is not int or s['duration'] < 2: raise ValueError(f'{sid}: duration must be >=2')
        if not isinstance(s.get('lens_mm'),(float,int)) or isinstance(s['lens_mm'],bool) or not math.isfinite(s['lens_mm']) or s['lens_mm'] <= 0: raise ValueError('lens must be positive')
        for k in ('camera_start','camera_end','target'):
            v=s.get(k)
            if not isinstance(v,list) or len(v)!=3 or any(type(x) not in (int,float) or not (-10000 < x < 10000) for x in v): raise ValueError(f'{sid}: invalid {k}')
        if s['camera_start']==s['target'] or s['camera_end']==s['target']: raise ValueError(f'{sid}: camera at target')
        cursor += s['duration']
    return d
if __name__=='__main__':
    try:
        data=validate(sys.argv[1]); print(f"OK {len(data['shots'])} shots, {sum(x['duration'] for x in data['shots'])} frames at {data['fps']} fps")
    except (ValueError, OSError, KeyError, IndexError, TypeError) as e:
        print('INVALID:',e,file=sys.stderr); sys.exit(1)
