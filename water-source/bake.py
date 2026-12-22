"""Bake the supplied Blender ocean's evaluated mesh, not a generated replacement."""
import bpy, numpy as np, math, json, hashlib, sys
from pathlib import Path
from mathutils import Matrix
root=Path(__file__).resolve().parents[1]
out=root/'assets'/'ocean510';out.mkdir(parents=True,exist_ok=True)
scene=bpy.context.scene
matches=[(o,m) for o in scene.objects if o.type=='MESH' for m in o.modifiers if m.type=='OCEAN']
if len(matches)!=1: raise RuntimeError(f'Expected one source Ocean modifier, found {[(o.name,m.name) for o,m in matches]}')
obj,mod=matches[0]
start,end=scene.frame_start,scene.frame_end
if end<=start:raise RuntimeError('Source animation has no frame range')
fps=scene.render.fps/scene.render.fps_base


fixed_faces = None
fixed_indices = None
fixed_winding = None

def canonical_faces(mesh):
    faces = []

    for poly in mesh.polygons:
        v = tuple(poly.vertices)
        k = v.index(min(v))
        faces.append(v[k:] + v[:k])

    return sorted(faces)

def sample(frame, topology=False, manual=False):
    global fixed_faces, fixed_indices, fixed_winding

    scene.frame_set(int(frame))
    if manual:
        mod.time=initial_time+(frame-start)/fps
        obj.update_tag()
    bpy.context.view_layer.update()
    dg=bpy.context.evaluated_depsgraph_get();ev=obj.evaluated_get(dg);mesh=ev.to_mesh()
    try:
        n=len(mesh.vertices)
        p=np.empty(n*3,dtype=np.float32);mesh.vertices.foreach_get('co',p);p=p.reshape(-1,3)
        normals=np.empty(n*3,dtype=np.float32);mesh.vertices.foreach_get('normal',normals);normals=normals.reshape(-1,3)
        M=np.array(ev.matrix_world,dtype=np.float32);p=p@M[:3,:3].T+M[:3,3]
        normals=normals@np.linalg.inv(M[:3,:3]);
        # Blender Z-up -> Three.js Y-up, proper right-handed rotation.
        p=p[:,[0,2,1]].copy();p[:,2]*=-1
        normals=normals[:,[0,2,1]].copy();normals[:,2]*=-1
        faces = canonical_faces(mesh)
        winding = np.linalg.det(M[:3,:3]) < 0

        if fixed_faces is None:
            mesh.calc_loop_triangles()

            indices = np.empty(
                len(mesh.loop_triangles)*3,
                dtype=np.int32
            )

            mesh.loop_triangles.foreach_get(
                'vertices', indices
            )

            if winding:
                indices = indices.reshape(-1,3)[:,[0,2,1]].copy().ravel()

            fixed_faces = faces
            fixed_winding = winding
            fixed_indices = indices.astype('<u4')

            print("Original vertices:", n)
            print("Original polygons:", len(faces))
            print("Original triangles:", len(indices)//3)

        elif faces != fixed_faces or winding != fixed_winding:
            raise RuntimeError(
                f"Actual polygon topology changed at frame {frame}: "
                f"{n} vertices, {len(faces)} polygons"
            )

        return p, normals, fixed_indices
    finally: ev.to_mesh_clear()

scene.frame_set(start);initial_time=mod.time
p0,_,idx=sample(start);n=len(p0)
if n<4 or not len(idx):raise RuntimeError('Empty source ocean')
p1,_,idx1=sample(min(end,start+max(1,(end-start)//3)))
p2,_,idx2=sample(end)
if p0.shape!=p1.shape or p0.shape!=p2.shape or not np.array_equal(idx,idx1) or not np.array_equal(idx,idx2):raise RuntimeError('Ocean topology changes across frames; fixed-topology bake not supported')
manual=bool(np.max(np.abs(p0-p1))<1e-6 and np.max(np.abs(p0-p2))<1e-6)
width=1024;rows=math.ceil(n/width)
# Keep each atlas <= 8 MiB and <= 4096 pixels tall. Never decimate source geometry.
count=min(50,end-start+1,4096//rows,(8*1024*1024)//(width*rows*4))
if count<3:raise RuntimeError(f'Source ocean too dense for mobile animation atlas: {n} vertices')
frames=np.rint(np.linspace(start,end,count)).astype(int)
# Store sampled time explicitly: frame rounding is handled in the browser.
positions=[];normals=[]
for frame in frames:
    p,q,ix=sample(int(frame),manual=manual)
    if p.shape!=p0.shape or not np.array_equal(ix,idx):raise RuntimeError(f'Ocean topology differs at frame {frame}')
    if not np.isfinite(p).all() or not np.isfinite(q).all():raise RuntimeError('Non-finite ocean data')
    positions.append(p);normals.append(q)
P=np.stack(positions);N=np.stack(normals)
if float(np.max(np.ptp(P,axis=0)))<1e-5:raise RuntimeError('Source Ocean modifier did not animate')
# Fit supplied mesh to the current lake footprint; constrain crest height for terrace clearance.
lo=P[0].min(axis=0);hi=P[0].max(axis=0);span=hi-lo
if min(span[0],span[2])<1e-5:raise RuntimeError('Ocean is not horizontal')
center=(lo+hi)*.5;center[1]=float(P[:,:,1].mean())
scale=np.array([118/span[0],1,118/span[2]],dtype=np.float32)
scale[1]=min(float(min(scale[0],scale[2])),.20/max(float(np.max(np.abs(P[:,:,1]-center[1]))),1e-6))
P=(P-center)*scale
N=N/scale;N/=np.maximum(np.linalg.norm(N,axis=2,keepdims=True),1e-9)
# Base horizontal coordinates + original per-frame XYZ displacements.
base=P[0].copy();base[:,1]=0;D=P-base[None,:,:]
dlo=D.min(axis=(0,1));dhi=D.max(axis=(0,1));extent=np.maximum(dhi-dlo,1e-8)

def atlas(data,path):
    a=np.zeros((count,rows*width,4),dtype=np.uint8);a[:,:n,:3]=np.clip(np.rint(data*255),0,255).astype(np.uint8);a[:,:n,3]=255
    a.tofile(path)
    assert path.stat().st_size==width*rows*count*4
atlas((D-dlo)/extent,out/'positions.rgba');atlas(N*.5+.5,out/'normals.rgba')
base.astype('<f4').tofile(out/'mesh.f32');idx.tofile(out/'indices.u32')
# Record original source material parameters; the Blender render graph itself is not WebGL-compatible.
materials=[]
for mat in obj.data.materials:
    if mat is None:continue
    rec={'name':mat.name,'nodes':[]}
    if mat.use_nodes:
        for node in mat.node_tree.nodes:
            vals={}
            for key in ('IOR','Roughness','Transmission','Transmission Weight'):
                s=node.inputs.get(key)
                if s is not None and not s.is_linked and isinstance(s.default_value,(int,float)):vals[key]=float(s.default_value)
            if vals:rec['nodes'].append({'type':node.type,**vals})
    materials.append(rec)
ior=next((node['IOR'] for mat in materials for node in mat['nodes'] if 'IOR' in node and 1<=node['IOR']<=2.5),1.45)
source=root/'water-source'/'original.blend'
meta={'version':510,'sourceSha256':hashlib.sha256(source.read_bytes()).hexdigest(),'object':obj.name,'modifier':mod.name,'sourceFrames':[start,end],'frames':frames.tolist(),'fps':fps,'vertices':n,'indices':len(idx),'width':width,'rows':rows,'height':rows*count,'deltaMin':dlo.tolist(),'deltaRange':extent.tolist(),'fitScale':scale.tolist(),'manualOceanTime':manual,'viewportResolution':int(getattr(mod,'viewport_resolution',0)),'renderResolution':int(getattr(mod,'resolution',0)),'ior':ior,'materials':materials,'maxQuantizationError':(extent/510).tolist()}
(out/'model.json').write_text(json.dumps(meta,indent=2))
for p in out.iterdir():assert p.stat().st_size<25*1024*1024,p
print('PASS: actual source ocean evaluated',json.dumps({k:meta[k] for k in ('object','vertices','indices','frames','fitScale','manualOceanTime','maxQuantizationError')}))
