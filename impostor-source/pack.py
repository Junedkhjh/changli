"""Union silhouette strips: conservative alpha crop across every view. Pack sky density + gradient."""
from pathlib import Path
from PIL import Image
import numpy as np,json,os
root=Path(__file__).resolve().parents[1];tmp=Path(os.environ['RUNNER_TEMP'])/'swz-impostor-inputs';out=root/'assets/impostor530';out.mkdir(parents=True,exist_ok=True)
meta={'version':530,'sources':{'tree':'https://polyhaven.com/a/tree_small_02','flower':'https://polyhaven.com/a/flower_gazania','grass':'original supplied grass_medium_01 V5.2 LOD2 A'},'species':{}}
for name in ('tree','flower','grass'):
    imgs=[Image.open(tmp/name/f'{i:02}.png').convert('RGBA') for i in range(16)]
    n=imgs[0].width;assert all(im.size==(n,n) for im in imgs)
    # Per-frame 2px transparent edge, prevent adjacent tile bleeding.
    alpha=np.maximum.reduce([np.asarray(im)[:,:,3] for im in imgs]);assert np.count_nonzero(alpha>40)>n*n*.005,name+' is empty'
    atlas=Image.new('RGBA',(4*n,4*n))
    for i,im in enumerate(imgs):atlas.paste(im,((i%4)*n,(i//4)*n))
    atlas.save(out/f'{name}.webp',lossless=True,method=4)
    strips=[]
    for y0 in range(0,n,n//8):
        y1=min(n,y0+n//8);ys,xs=np.where(alpha[y0:y1]>12)
        if len(xs):strips.append([max(0,(int(xs.min())-3)/n),max(0,1-y1/n),min(1,(int(xs.max())+4)/n),min(1,1-y0/n)])
    info=json.loads((tmp/name/'info.json').read_text());info.update({'file':f'{name}.webp','tile':n,'strips':strips,'triangles':len(strips)*2});meta['species'][name]=info
# Original sky map, baked two-scale field and gradients, periodically sampled.
a=np.asarray(Image.open(root/'assets/world/clouds.jpg').convert('L').resize((512,512),Image.Resampling.LANCZOS),dtype=np.float32)/255
# Integer octave frequencies preserve tile periodicity.
y,x=np.indices(a.shape);b=a[(y*2+71)%512,(x*2+117)%512];f=.76*a+.24*b
# Derivative maps approximate lit edge from the original texture without extra shader lookups.
dx=(np.roll(f,-5,1)-np.roll(f,5,1))*.5;dy=(np.roll(f,-5,0)-np.roll(f,5,0))*.5
packed=np.stack([f,np.clip(.5+dx,0,1),np.clip(.5+dy,0,1)],axis=-1)
Image.fromarray(np.rint(packed*255).astype(np.uint8),'RGB').save(out/'cloud-field.png')
(out/'manifest.json').write_text(json.dumps(meta,indent=2));print(json.dumps(meta,indent=2))
assert all(p.stat().st_size<25*1024*1024 for p in out.iterdir())
