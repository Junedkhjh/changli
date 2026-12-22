from pathlib import Path
import json, hashlib, struct, math
root=Path(__file__).resolve().parents[1]; out=root/'assets'/'forest520'
m=json.loads((out/'grass-model.json').read_text()); s=json.loads((out/'source.json').read_text())
assert m['version']==520 and m['lod']==2 and len(m['variants'])==3
assert m['sourceSha256']==s['blendSha256']==hashlib.sha256((root/'forest-source'/'original-grass.blend').read_bytes()).hexdigest()
for v in m['variants']:
    p=out/v['file']; b=p.read_bytes()
    assert v['vertices']==3*v['triangles'] and len(b)==32*v['vertices']
    assert hashlib.sha256(b).hexdigest()==v['sha256']
    assert all(math.isfinite(x) for (x,) in struct.iter_unpack('<f',b))
for f in out.iterdir():assert 0<f.stat().st_size<25*1024*1024,f
print('PASS: original source hashes, geometry size and Cloudflare size limits')
