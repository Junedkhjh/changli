import json,struct,pathlib,numpy as np
p=pathlib.Path(__file__).parent/'assets/changli-native.glb';d=p.read_bytes();magic,ver,size=struct.unpack_from('<4sII',d);assert (magic,ver,size)==(b'glTF',2,len(d));jl,jt=struct.unpack_from('<I4s',d,12);g=json.loads(d[20:20+jl]);bl,bt=struct.unpack_from('<I4s',d,20+jl);data=d[28+jl:];assert len(data)==bl==g['buffers'][0]['byteLength'];assert len(g['skins'][0]['joints'])==265;assert len(g['animations'])==15;assert len(g['meshes'])==7
for v in g['bufferViews']:assert v['byteOffset']%4==0 and v['byteOffset']+v['byteLength']<=bl
sz={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16};dt={5123:'<u2',5125:'<u4',5126:'<f4'}
def read(i):
 a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];z=np.frombuffer(data,dtype=dt[a['componentType']],count=a['count']*sz[a['type']],offset=v['byteOffset']).reshape(a['count'],sz[a['type']]);assert np.isfinite(z).all();return z
tracks=0
for a in g['animations']:
 for s in a['samplers']:
  t=read(s['input']);v=read(s['output']);assert len(t)==len(v) and (np.diff(t[:,0])>0).all()
 for c in a['channels']:
  if c['target']['path']=='rotation':assert np.max(np.abs(np.linalg.norm(read(a['samplers'][c['sampler']]['output']),axis=1)-1))<1e-5
  tracks+=1
for m in g['meshes']:
 p=m['primitives'][0];a=p['attributes'];w=read(a['WEIGHTS_0']);j=read(a['JOINTS_0']);assert np.max(np.abs(w.sum(1)-1))<1e-5 and j.max()<265;assert read(p['indices']).max()<len(w)
 for t in p.get('targets',[]):
  aa=g['accessors'][t['POSITION']];sp=aa.get('sparse');assert sp and sp['count']<=aa['count']
  vi=g['bufferViews'][sp['indices']['bufferView']];ids=np.frombuffer(data,'<u4',count=sp['count'],offset=vi['byteOffset']);assert np.all(np.diff(ids.astype('int64'))>0) and ids.max()<aa['count']
print('GLB integrity PASS; clips:',len(g['animations']),'tracks:',tracks,'mesh groups:',len(g['meshes']),'joints:',len(g['skins'][0]['joints']),'morphs:',sum(len(m.get('weights',[])) for m in g['meshes']))
