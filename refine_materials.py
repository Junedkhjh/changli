"""Regrade existing UV atlases using colour samples from supplied outfit references.
Run with the reference JPGs in the directory passed as the first argument.
No projection of screenshot poses; no geometry, UV, or animation changes.
"""
from pathlib import Path
from PIL import Image,ImageFilter
import numpy as np, json, struct, io, sys
root=Path(sys.argv[1] if len(sys.argv)>1 else '/mnt/data')
p=Path(__file__).parent/'assets/changli-native.glb'
raw=p.read_bytes(); jl=struct.unpack_from('<I',raw,12)[0];g=json.loads(raw[20:20+jl]);buf=raw[28+jl:]
# Outfit-only regions (normalised screenshot coordinates). Multiple lighting conditions.
refs=[('ec27aaab9af257fa0b2017ee9dd51307',(.25,.53,.83,.92)),('75663e8572fab4031123249664d5bdba',(.30,.40,.76,.91)),('cac79fda716356a49660090aecc314f8',(.35,.46,.79,.89)),('ff76400be0373509f75d0c9c7023187d',(.34,.43,.72,.86)),('93c66da66acd03afabb310c9960ffa98',(.20,.34,.82,.85)),('6825bee53360da846a880083c21f97a7',(.32,.46,.75,.85)),('1c4dc2b2a455ca8e41f203470652c7c0',(.33,.49,.75,.86)),('31fc5475b5c236a3e4b7df9b0be7bc51',(.21,.66,.83,.96)),('5f0eacc68c9a223faf5b2fbf3a46458c',(.15,.63,.85,.94))]
def sm(a,b,x):
 t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def masks(a):
 r,gr,b=np.moveaxis(a,-1,0);mx=np.max(a,axis=-1);mn=np.min(a,axis=-1);lum=.2126*r+.7152*gr+.0722*b
 red=sm(45,100,r-gr)*sm(28,80,r-b)*sm(85,150,r)*(1-sm(.58,.77,gr/np.maximum(r,1)))
 gold=sm(18,40,gr-b)*sm(8,25,r-gr)*sm(100,160,gr)*sm(.45,.65,gr/np.maximum(r,1))*(1-red)
 white=sm(88,150,lum)*sm(-8,12,b-r)*(1-sm(40,85,mx-mn))*(1-red)*(1-gold)
 dark=(1-sm(42,95,lum))*(1-sm(35,85,mx-mn))*(1-red)*(1-gold)
 return {'red':red,'gold':gold,'white':white,'dark':dark}
samples={k:[] for k in ('red','gold','white','dark')}
for name,box in refs:
 im=Image.open(root/(name+'.jpg')).convert('RGB');w,h=im.size;im=im.crop(tuple(int(v*s) for v,s in zip(box,(w,h,w,h))));a=np.asarray(im,dtype=np.float32);mm=masks(a)
 for k,m in mm.items():
  v=a[m>.8]
  if len(v)>50:samples[k].append(np.median(v,axis=0))
palette={k:np.median(v,axis=0) for k,v in samples.items() if v};print('Reference palette', {k:np.round(v,1).tolist() for k,v in palette.items()})
replacements={}; olddir=Path('/tmp/swz-v15-old');newdir=Path('/tmp/swz-v15-new');olddir.mkdir(exist_ok=True);newdir.mkdir(exist_ok=True)
for mat in g['materials']:
 name=mat['name'];i=mat['pbrMetallicRoughness']['baseColorTexture']['index'];imidx=g['textures'][i]['source'];view=g['images'][imidx]['bufferView'];bv=g['bufferViews'][view];im=Image.open(io.BytesIO(buf[bv['byteOffset']:bv['byteOffset']+bv['byteLength']])).convert('RGB');a=np.asarray(im,dtype=np.float32);im.save(olddir/(name+'.png'));out=a.copy();mm=masks(a)
 if name in ('Up','Down','Cloth'):
  for k,m in mm.items():
   v=a[m>.8]
   if len(v)>50 and k in palette:
    # Move colour slightly toward the reference, not baked-in scene lighting.
    med=np.median(v,axis=0);d=palette[k]-med;d-=np.dot(d,[.2126,.7152,.0722])*.65;d=np.clip(d*.25,-12,12)
    out+=m[...,None]*d
  # Preserve original embroidery and seams; enhance only material islands, avoid skin.
  detail=a-np.asarray(im.filter(ImageFilter.GaussianBlur(1.8)),dtype=np.float32)
  weight=np.maximum.reduce(list(mm.values()));out+=detail*weight[...,None]*.20
 elif name=='Face':
  # Slight clarity on existing face UV, no new features painted across mouth or eyes.
  r,gr,b=np.moveaxis(a,-1,0); yy,xx=np.ogrid[:a.shape[0],:a.shape[1]];xx=xx/(a.shape[1]-1);yy=yy/(a.shape[0]-1)
  skin=sm(150,220,r)*sm(105,170,gr)*sm(85,155,b)*sm(.12,.22,xx)*(1-sm(.78,.88,xx))*(1-sm(.57,.66,yy));detail=a-np.asarray(im.filter(ImageFilter.GaussianBlur(2)),dtype=np.float32);out+=skin[...,None]*detail*.12
 elif name=='Eye':
  r,gr,b=np.moveaxis(a,-1,0);iris=sm(75,155,r)*sm(20,65,r-b)*sm(30,85,gr);out+=iris[...,None]*np.array([3,2,-1]);out+=iris[...,None]*(a-np.asarray(im.filter(ImageFilter.GaussianBlur(1.5)),dtype=np.float32))*.12
 result=Image.fromarray(np.uint8(np.clip(out,0,255)));result.save(newdir/(name+'.png'))
 if name in ('Up','Down','Cloth','Face','Eye'):
  q=io.BytesIO();result.save(q,format='PNG',compress_level=5);replacements[view]=q.getvalue();g['images'][imidx]['mimeType']='image/png'
# Rebuild buffer views in place, retaining every non-image byte and all indices.
newbuf=bytearray()
for i,bv in enumerate(g['bufferViews']):
 old=buf[bv['byteOffset']:bv['byteOffset']+bv['byteLength']];payload=replacements.get(i,old)
 newbuf.extend(b'\0'*((-len(newbuf))%4));bv['byteOffset']=len(newbuf);bv['byteLength']=len(payload);newbuf.extend(payload)
newbuf.extend(b'\0'*((-len(newbuf))%4));g['buffers'][0]['byteLength']=len(newbuf);j=json.dumps(g,separators=(',',':')).encode();j+=b' '*((-len(j))%4);p.write_bytes(struct.pack('<4sII',b'glTF',2,28+len(j)+len(newbuf))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(newbuf),b'BIN\0')+newbuf)
print('Updated',len(replacements),'UV texture maps; GLB bytes',p.stat().st_size)
