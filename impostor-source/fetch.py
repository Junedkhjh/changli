"""Fetch CC0 source models for offline baking only."""
import hashlib, json, os, urllib.request, urllib.parse
from pathlib import Path
root=Path(os.environ['RUNNER_TEMP'])/'swz-impostor-inputs'
root.mkdir(exist_ok=True)
UA='SWZ-Changli-Asset-Baker/5.3 (https://github.com/Junedkhjh/changli; noncommercial game asset baking)'

def read(url):
    u=urllib.parse.urlparse(url)
    if u.scheme!='https' or u.hostname not in {'api.polyhaven.com','dl.polyhaven.com','dl.polyhaven.org','cdn.polyhaven.com'}:raise RuntimeError('Unexpected source URL '+url)
    with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':UA}),timeout=180) as r:return r.read()

def fetch(slug):
    data=json.loads(read('https://api.polyhaven.com/files/'+slug))['gltf']['1k']['gltf']
    dest=(root/slug).resolve();dest.mkdir(exist_ok=True)
    def write(rel,entry):
        f=(dest/rel).resolve()
        if not f.is_relative_to(dest):raise RuntimeError('Unsafe source filename')
        b=read(entry['url'])
        if entry.get('size') is not None and len(b)!=entry['size']:raise RuntimeError('Size mismatch '+rel)
        if entry.get('md5') and hashlib.md5(b).hexdigest()!=entry['md5']:raise RuntimeError('Hash mismatch '+rel)
        f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(b);return f
    main=write('model.gltf',data)
    for rel,entry in data.get('include',{}).items():write(rel,entry)
    return str(main)

(root/'models.json').write_text(json.dumps({'tree':fetch('tree_small_02'),'flower':fetch('flower_gazania')}))
