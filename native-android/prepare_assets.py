"""Prepare exact source assets from the adjacent Changli checkout, no internet or WebView."""
from pathlib import Path
import shutil, hashlib, struct, json
p=Path(__file__).resolve().parent
src=p.parent/'assets'
out=p/'assets';out.mkdir(exist_ok=True)
manifest={}
def copy(source,target):
    a=src/source; b=out/target
    if not a.is_file(): raise SystemExit(f'Missing required asset: {a}')
    shutil.copyfile(a,b)
    manifest[target]=hashlib.sha256(b.read_bytes()).hexdigest()
for a,b in [('changli-native.glb','changli.glb'),('player-robot/robot-face.glb','robot.glb'),('bridge490/wooden-bridge.glb','bridge.glb'),('bridge490/deck-profile.json','bridge-profile.json'),('floor480/normal.png','floor-normal.png'),('floor480/ao-roughness.png','floor-surface.png'),('water470/water_normal.png','water-normal.png')]:copy(a,b)
with (out/'floor-albedo.png').open('wb') as f:
    for i in range(2):f.write((src/f'floor480/albedo-{i}.bin').read_bytes())
manifest['floor-albedo.png']=hashlib.sha256((out/'floor-albedo.png').read_bytes()).hexdigest()
for n in ('changli.glb','robot.glb','bridge.glb'):
    pth=out/n
    with pth.open('rb') as f: magic,ver,size=struct.unpack('<4sII',f.read(12))
    assert magic==b'glTF' and ver==2 and size==pth.stat().st_size,n
for n in ('floor-albedo.png','floor-normal.png','floor-surface.png'):
    with (out/n).open('rb') as f: h=f.read(24)
    assert h[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',h[16:24])==(4096,4096),n
pfile=json.loads((out/'bridge-profile.json').read_text())
assert len(pfile['heights'])==pfile['nx']*pfile['nz'] and pfile['length']>0

# Godot GLTF sampler compatibility fix.
for name in ("changli.glb", "robot.glb", "bridge.glb"):
    path = out / name
    raw = path.read_bytes()

    length, kind = struct.unpack_from("<II", raw, 12)
    assert kind == 0x4E4F534A, "Invalid GLB JSON"

    doc = json.loads(raw[20:20+length])
    samplers = doc.get("samplers", [])
    repaired = 0

    for tex in doc.get("textures", []):
        idx = tex.get("sampler")

        if idx is not None and not (
            isinstance(idx, int)
            and 0 <= idx < len(samplers)
        ):
            tex.pop("sampler")
            repaired += 1

    if repaired:
        data = json.dumps(
            doc, separators=(",", ":")
        ).encode("utf-8")

        data += b" " * ((-len(data)) % 4)
        tail = raw[20+length:]

        result = struct.pack(
            "<4sII", b"glTF", 2,
            20+len(data)+len(tail)
        )

        result += struct.pack(
            "<II", len(data), 0x4E4F534A
        ) + data + tail

        path.write_bytes(result)
        manifest[name] = hashlib.sha256(result).hexdigest()

    print(f"PASS: {name}: {repaired} invalid samplers repaired")

(out/'asset-hashes.json').write_text(json.dumps(manifest,indent=2))
print('PASS: source GLBs, 4K textures and bridge profile prepared without resizing')
