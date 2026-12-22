"""Blender CPU bake: 8 azimuths x 2 elevations from real meshes."""
import bpy, math, os, json, struct
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
tmp=Path(os.environ['RUNNER_TEMP'])/'swz-impostor-inputs'
models=json.loads((tmp/'models.json').read_text())

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def grass():
    # Exact original V5.2 LOD2 A mesh, UVs, supplied color/alpha.
    data=(root/'assets/forest520/grass-0.f32').read_bytes()
    vals=list(struct.iter_unpack('<8f',data)); assert len(vals)%3==0
    mesh=bpy.data.meshes.new('Original grass LOD2 A')
    mesh.from_pydata([(v[0],-v[2],v[1]) for v in vals],[],[tuple(range(i,i+3)) for i in range(0,len(vals),3)])
    mesh.update(); uv=mesh.uv_layers.new(name='UVMap')
    for loop in mesh.loops:
        v=vals[loop.vertex_index];uv.data[loop.index].uv=(v[6],v[7])
    obj=bpy.data.objects.new('Original grass LOD2 A',mesh);bpy.context.collection.objects.link(obj)
    mat=bpy.data.materials.new('Original grass');mat.use_nodes=True
    n=mat.node_tree.nodes; l=mat.node_tree.links;bs=n.get('Principled BSDF')
    t=n.new('ShaderNodeTexImage');t.image=bpy.data.images.load(str(tmp/'grass-color.png'))
    l.new(t.outputs['Color'],bs.inputs['Base Color']);l.new(t.outputs['Alpha'],bs.inputs['Alpha']);bs.inputs['Roughness'].default_value=.9
    obj.data.materials.append(mat)
    return [obj]

def imported(name):
    bpy.ops.import_scene.gltf(filepath=models[name])
    meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
    # glTF may contain all LODs; retain highest-quality named level if present.
    import re
    lod0=[o for o in meshes if re.search(r'lod[ _-]?0(?:\b|_)',o.name,re.I)]
    if lod0:
        meshes=lod0
        for o in bpy.context.scene.objects:
            if o.type=='MESH' and o not in meshes:o.hide_render=True
    return meshes

def bake(name):
    reset();objs=grass() if name=='grass' else imported(name)
    assert objs, name+' has no meshes'
    bpy.context.view_layer.update()
    pts=[o.matrix_world@Vector(p) for o in objs for p in o.bound_box]
    lo=Vector(tuple(min(v[i] for v in pts) for i in range(3)));hi=Vector(tuple(max(v[i] for v in pts) for i in range(3)))
    center=(lo+hi)*.5; height=hi.z-lo.z
    if height<=1e-5:raise RuntimeError('Invalid height '+name)
    # All angles share an orthographic square; no animation scale jumps.
    frame=max((v-center).length for v in pts)*2.10
    scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=24
    scene.cycles.use_denoising=False;scene.render.film_transparent=True
    scene.render.resolution_x=scene.render.resolution_y=384 if name=='tree' else 256;scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.image_settings.color_depth='8'
    scene.view_settings.view_transform='Standard';scene.view_settings.look='None';scene.view_settings.exposure=0;scene.view_settings.gamma=1
    world=bpy.data.worlds.new('Neutral world');scene.world=world;world.use_nodes=True;world.node_tree.nodes.get('Background').inputs[0].default_value=(.55,.55,.55,1);world.node_tree.nodes.get('Background').inputs[1].default_value=.8
    camera=bpy.data.objects.new('Bake camera',bpy.data.cameras.new('Orthographic'));scene.collection.objects.link(camera);scene.camera=camera;camera.data.type='ORTHO';camera.data.ortho_scale=frame;camera.data.clip_end=frame*20
    # Lighting rotates with camera to avoid baked direction discontinuities.
    light=bpy.data.objects.new('Soft fill',bpy.data.lights.new('Soft fill','SUN'));scene.collection.objects.link(light);light.data.energy=1.1;light.data.angle=.3
    dest=tmp/name;dest.mkdir(exist_ok=True)
    for j,elev in enumerate((0,35)):
        for i in range(8):
            a=i*math.pi/4;e=math.radians(elev)
            d=Vector((math.cos(a)*math.cos(e),-math.sin(a)*math.cos(e),math.sin(e)))
            camera.location=center+d*frame*3;camera.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
            light.rotation_euler=Vector((-d.x,-d.y,-.8)).to_track_quat('-Z','Y').to_euler()
            scene.render.filepath=str(dest/f'{j*8+i:02}.png');bpy.ops.render.render(write_still=True)
    (dest/'info.json').write_text(json.dumps({'framePerHeight':frame/height,'centerHeight':.5,'angles':16,'elevations':[0,35]}))

for name in ('tree','flower','grass'):bake(name)
