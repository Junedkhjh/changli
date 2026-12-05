// Art-directed lightweight shading: keeps the existing skinned meshes, UVs and morphs.
// Standard material remains intact; this replaces only final lighting for selected materials.
export const faceDay={value:1};
const styles={Face:1,Eye:2,Bangs:3,Hair:3};
export function applyFaceRender(m){
 const style=styles[m.name];if(!style)return false;
 m.roughness=style===1?.85:style===2?.38:.65;
 if(style===3&&m.normalScale)m.normalScale.multiplyScalar(.55);
 if(m.emissive){m.emissive.setRGB(0,0,0);m.emissiveMap=null;}
 m.onBeforeCompile=shader=>{
  shader.uniforms.swzDay=faceDay;
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform float swzDay;');
  const patch=`
  // Soft illustrative lighting with a controlled face fill, independent of a harsh backlight.
  float swzN = dot(normalize(normal),normalize(vec3(-0.38,0.64,0.80)));
  float swzBand = smoothstep(-0.35,0.58,swzN);
  float swzLight = mix(0.48,1.0,swzDay);
  vec3 swzTint = mix(vec3(0.78,0.82,1.0),vec3(1.0,0.94,0.91),swzDay);
  vec3 swzBase = diffuseColor.rgb;
  ${style===1?`vec3 swzShade = mix(vec3(0.82,0.66,0.72),vec3(1.0,0.99,0.98),swzBand);
  outgoingLight = mix(outgoingLight,swzBase*swzShade*swzLight*swzTint,0.88);`:style===2?`outgoingLight = mix(outgoingLight,swzBase*(0.90+0.10*swzBand)*mix(0.65,1.0,swzDay),0.94);`: `vec3 swzShade = mix(vec3(0.73,0.62,0.79),vec3(1.02,0.99,1.01),swzBand);
  outgoingLight = mix(outgoingLight,swzBase*swzShade*swzLight*swzTint,0.66);`}
  #include <opaque_fragment>`;
  // The chunk is present in Three r180 MeshStandardMaterial; no change to vertex shader.
  if(shader.fragmentShader.includes('#include <opaque_fragment>'))shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',patch);
 };
 m.customProgramCacheKey=()=>`swz-face-v140-${style}`;
 m.needsUpdate=true;return true;
}
