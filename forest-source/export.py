"""Export original Poly Haven grass mesh variants (the supplied LOD2 objects)."""
import bpy, json, hashlib, re, math, struct
from pathlib import Path
root=Path(__file__).resolve().parents[1]
out=root/'assets'/'forest520'
source=root/'forest-source'/'original-grass.blend'
meta=json.loads((out/'source.json').read_text())
assert hashlib.sha256(source.read_bytes()).hexdigest()==meta['blendSha256']
assert Path(bpy.data.filepath).resolve()==source.resolve()
# These object names exist in the uploaded Blender file; exclude geonodes scatter previews.
pattern=re.compile(r'grass_medium_01_(?:mid|large|small|tall|tiny)_[a-z]_LOD2$')
objects=sorted([o for o in bpy.data.objects if o.type=='MESH' and pattern.fullmatch(o.name)],key=lambda o:o.name)
if not objects: raise RuntimeError('Original LOD2 mesh objects not found')
# Three mid-sized source variants; use the actual original mesh, not regenerated cards.
preferred=[o for o in objects if re.fullmatch(r'grass_medium_01_mid_[abc]_LOD2',o.name)]
if len(preferred)!=3: raise RuntimeError(f'Expected original mid_a/b/c LOD2: {[(o.name,len(o.data.vertices)) for o in objects]}')
variants=[]
for i,obj in enumerate(preferred):
    m=obj.data
    m.calc_loop_triangles()
    if not m.uv_layers.active or not len(m.loop_triangles): raise RuntimeError(f'Missing geometry or UV: {obj.name}')
    uv=m.uv_layers.active.data
    # Source local coordinate space excludes the Blender preview layout translation.
    coords=[v.co.copy() for v in m.vertices]
    low=[min(v[k] for v in coords) for k in range(3)]; high=[max(v[k] for v in coords) for k in range(3)]
    h=high[2]-low[2]
    if not math.isfinite(h) or h<1e-6:raise RuntimeError(f'Invalid grass height: {obj.name}')
    cx=(low[0]+high[0])*.5;cy=(low[1]+high[1])*.5
    # Preserve triangle topology and UV seams, normalize height for existing placements.
    data=bytearray()
    for tri in m.loop_triangles:
        for li in tri.loops:
            loop=m.loops[li];v=m.vertices[loop.vertex_index];x,y,z=v.co
            try: n=m.corner_normals[li].vector
            except (AttributeError,IndexError): n=v.normal if m.polygons[tri.polygon_index].use_smooth else m.polygons[tri.polygon_index].normal
            u,w=uv[li].uv
            values=((x-cx)/h,(z-low[2])/h,-(y-cy)/h,n.x,n.z,-n.y,u,w)
            if not all(map(math.isfinite,values)):raise RuntimeError('Nonfinite source vertex')
            data.extend(struct.pack('<8f',*values))
    name=f'grass-{i}.f32';(out/name).write_bytes(data)
    count=len(m.loop_triangles)*3
    assert len(data)==count*32 and len(data)<25*1024*1024
    variants.append({'object':obj.name,'file':name,'vertices':count,'triangles':count//3,'sha256':hashlib.sha256(data).hexdigest(),'sourceHeight':h})
    print('PASS original mesh',obj.name,count//3,'triangles')
manifest={'version':520,'sourceSha256':meta['blendSha256'],'lod':2,'variants':variants,'textureSize':meta['textureSize']}
(out/'grass-model.json').write_text(json.dumps(manifest,indent=2))
print('PASS: original Blender grass geometry with UVs exported')
