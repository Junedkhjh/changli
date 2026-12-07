// Art-directed lightweight shading: keeps the existing skinned meshes, UVs and morphs.
// Standard material remains intact; this replaces only final lighting for selected materials.
export const faceDay={value:1};
export const faceNight={value:0};
const styles={Face:1,Eye:2,Bangs:3,Hair:3,Up:4,Down:4,Cloth:4};
export function applyFaceRender(m){
 const style=styles[m.name];if(!style)return false;
 m.roughness=style===1?.85:style===2?.38:style===4?.7:.65;
 if(style===3&&m.normalScale)m.normalScale.multiplyScalar(.55);
 if(style===4&&m.normalScale)m.normalScale.multiplyScalar(.85);
 if(m.emissive){m.emissive.setRGB(0,0,0);m.emissiveMap=null;}
 m.onBeforeCompile=shader=>{
  shader.uniforms.swzDay=faceDay;
 shader.uniforms.swzNight=faceNight;
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform float swzDay;\nuniform float swzNight;');
  const patch=`
  // Soft illustrative lighting with a controlled face fill, independent of a harsh backlight.
  float swzN = dot(normalize(normal),normalize(vec3(-0.38,0.64,0.80)));
  float swzBand = smoothstep(-0.35,0.58,swzN);
  float swzLight = mix(0.48,1.0,swzDay);
  vec3 swzTint = mix(vec3(0.78,0.82,1.0),vec3(1.0,0.94,0.91),swzDay);
  vec3 swzBase = diffuseColor.rgb;
  ${style===1?`vec3 swzShade = mix(vec3(0.79,0.69,0.77),vec3(1.0,0.99,0.98),swzBand);
  outgoingLight = mix(outgoingLight,swzBase*swzShade*swzLight*swzTint,0.88);`:style===2?`outgoingLight = mix(outgoingLight,swzBase*(0.91+0.09*swzBand)*mix(0.65,1.0,swzDay),0.94);
  float irisMask=smoothstep(.07,.25,swzBase.r-swzBase.b)*smoothstep(.04,.14,swzBase.g-swzBase.b);
  outgoingLight += vec3(.65,.36,.08)*irisMask*swzNight;`:style===4?`
  // Soft toon ramp on the existing skinned outfit. Preserve diffuse atlas seams and patterns.
  float swzLum = dot(swzBase,vec3(0.2126,0.7152,0.0722));
  float swzRed = smoothstep(0.10,0.38,swzBase.r-swzBase.g)*smoothstep(0.10,0.35,swzBase.r-swzBase.b);
  float swzGold = smoothstep(0.08,0.25,swzBase.g-swzBase.b)*smoothstep(0.09,0.25,swzBase.g)*(1.0-swzRed);
  float swzPale = smoothstep(0.12,0.45,swzLum)*(1.0-smoothstep(0.12,0.34,max(swzBase.r,max(swzBase.g,swzBase.b))-min(swzBase.r,min(swzBase.g,swzBase.b))));
  float swzClothBand = smoothstep(-0.08,0.35,swzN);
  vec3 swzShadow = mix(vec3(0.53,0.55,0.72),vec3(0.56,0.31,0.35),swzRed);
  swzShadow = mix(swzShadow,vec3(0.64,0.51,0.30),swzGold);
  vec3 swzClothShade = mix(swzShadow,vec3(1.0,0.99,0.98),swzClothBand);
  vec3 swzClothTint = mix(vec3(0.74,0.83,1.0),vec3(1.0,0.97,0.94),swzDay);
  float swzEdge = pow(1.0-clamp(abs(normalize(normal).z),0.0,1.0),3.0);
  vec3 swzArt = swzBase*swzClothShade*swzClothTint*mix(0.36,1.0,swzDay);
  swzArt += swzBase*swzEdge*(0.09+0.20*swzGold+0.05*swzPale)*mix(0.55,1.0,swzDay);
  outgoingLight = mix(outgoingLight,swzArt,0.67);`: `vec3 swzShade = mix(vec3(0.73,0.62,0.79),vec3(1.02,0.99,1.01),swzBand);
  outgoingLight = mix(outgoingLight,swzBase*swzShade*swzLight*swzTint,0.66);
  float swzRim=1.0-clamp(abs(normal.z),0.0,1.0);outgoingLight+=swzBase*swzRim*swzRim*.15*mix(.55,1.,swzDay);`}
  #include <opaque_fragment>`;
  // The chunk is present in Three r180 MeshStandardMaterial; no change to vertex shader.
  if(shader.fragmentShader.includes('#include <opaque_fragment>'))shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',patch);
 };
 m.customProgramCacheKey=()=>`swz-material-v210-${style}`;
 m.needsUpdate=true;return true;
}
