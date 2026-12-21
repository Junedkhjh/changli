shader_type spatial;
render_mode cull_disabled, world_vertex_coords;
uniform sampler2D ripple_normal : hint_normal, repeat_enable, filter_linear_mipmap_anisotropic;
uniform float day : hint_range(0.0,1.0) = 1.0;
varying vec3 wp;
void vertex(){ wp=VERTEX; }
void fragment(){
 vec2 p=wp.xz;
 vec2 n1=texture(ripple_normal,p*.19+vec2(TIME*.022,TIME*.011)).rg*2.0-1.0;
 vec2 n2=texture(ripple_normal,p.yx*.43+vec2(-TIME*.017,TIME*.009)).rg*2.0-1.0;
 vec2 n3=texture(ripple_normal,p*.88-vec2(TIME*.009,TIME*.015)).rg*2.0-1.0;
 vec2 slopes=(n1*.44+n2*.34+n3*.22)*.14;
 vec3 n=normalize(vec3(slopes.x,1.0,slopes.y));
 NORMAL=normalize((VIEW_MATRIX*vec4(n,0.0)).xyz);
 float f=pow(1.0-clamp(dot(NORMAL,VIEW),0.0,1.0),5.0);
 ALBEDO=mix(mix(vec3(.007,.027,.042),vec3(.019,.12,.14),day),mix(vec3(.025,.04,.065),vec3(.31,.49,.65),day),f);
 ROUGHNESS=.14;
 METALLIC=.12;
 SPECULAR=.5;
}
