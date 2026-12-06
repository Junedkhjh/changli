import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
const root=process.cwd(),out=path.join(root,'dist'),asset=path.join(root,'assets'),source=path.join(asset,'changli-native.glb');
const model=fs.readFileSync(source);if(model.length<20||model.readUInt32LE(0)!==0x46546c67||model.readUInt32LE(4)!==2||model.readUInt32LE(8)!==model.length)throw Error('Invalid original GLB');
if(!fs.existsSync(path.join(root,'main-v190.js')))throw Error('V1.9 not installed');
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
for(const e of fs.readdirSync(root,{withFileTypes:true}))if(e.isFile()&&!['player-v250.js','gameplay-v250.js'].includes(e.name)&&/\.(html|css|js|mjs)$/.test(e.name)&&!/(?:-test\.mjs|^cloudflare-build\.mjs$)/.test(e.name))fs.copyFileSync(path.join(root,e.name),path.join(out,e.name));
fs.cpSync(asset,path.join(out,'assets'),{recursive:true,filter:p=>path.resolve(p)!==path.join(asset,'rover-v250')&&path.resolve(p)!==source&&!/^changli-v190-.*\.bin$/.test(path.basename(p))&&path.basename(p)!=='model-v190.json'});
const hash=crypto.createHash('sha256').update(model).digest('hex'),size=8*1024*1024,parts=[];
for(let i=0,offset=0;offset<model.length;i++,offset+=size){const data=model.subarray(offset,offset+size),file=`changli-v190-${hash.slice(0,12)}-${i}.bin`;fs.writeFileSync(path.join(out,'assets',file),data);parts.push({file,bytes:data.length});}
fs.writeFileSync(path.join(out,'assets','model-v190.json'),JSON.stringify({bytes:model.length,sha256:hash,parts}));
fs.writeFileSync(path.join(out,'_headers'),'/assets/changli-v190-*.bin\n  Cache-Control: public, max-age=31536000, immutable\n');
function check(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())check(p);else if(fs.statSync(p).size>25*1024*1024)throw Error('Cloudflare file limit: '+p);}}check(out);
fs.writeFileSync(path.join(out,'_routes.json'),JSON.stringify({version:1,include:['/api/realm'],exclude:[]}));
console.log(`GLB preserved byte-for-byte: ${parts.length} chunks, SHA256 ${hash}`);
