extends Node3D
# Native Godot exploration port. No browser, DOM, WebView or network runtime.
const Z: float = 2.25
const START: float = 7.1
const END: float = 19.5
const LENGTH: float = END-START
var profile: Dictionary
var camera: Camera3D
var robot: Node3D
var hero: Node3D
var sun: DirectionalLight3D
var env: Environment
var sky_mat: ProceduralSkyMaterial
var lake_mat: ShaderMaterial
var hud: Label
var player := Vector3(0,0,5.6)
var yaw: float = 0.0
var pitch: float = -0.08
var third_person := false
var move_id: int = -1
var look_id: int = -1
var move_origin := Vector2.ZERO
var move_axis := Vector2.ZERO
var last_hud: float = 0.0
var last_light: float = 0.0
var clock_offset: float = 0.0
var obstacles: Array[Vector3] = []
var rng := RandomNumberGenerator.new()

func shore(a: float) -> float:
	return 13.5+1.5*sin(a*3.0)+1.2*cos(a*5.0)

func ground(x: float,z: float) -> float:
	var a:=atan2(z-Z,x)
	var d:=Vector2(x,z-Z).length()-shore(a)
	var hills:=sin(x*.22)*cos(z*.19)+.6*sin(x*.39+z*.18)
	return -.73+smoothstep(0.0,6.0,d)*(.95+hills*.28)+smoothstep(8.0,35.0,d)*(4.0+hills*1.8)

func deck(x: float,r: float) -> float:
	var t:=clampf((r-START)/LENGTH,0.0,1.0)
	var nx:int=profile["nx"]
	var nz:int=profile["nz"]
	var h:Array=profile["heights"]
	var u:=clampf((x/float(profile["width"])+1.0)*.5*(nx-1),0.0,nx-1)
	var v:=t*(nz-1)
	var i:=mini(nx-2,int(floor(u)))
	var j:=mini(nz-2,int(floor(v)))
	var k:=j*nx+i
	return (ground(0,Z+END)+.035)*t+lerpf(lerpf(float(h[k]),float(h[k+1]),u-i),lerpf(float(h[k+nx]),float(h[k+nx+1]),u-i),v-j)

func surface(x:float,z:float)->float:
	var r:=Vector2(x,z-Z).length()
	if r<=7.3: return 0.0
	if absf(x)<=1.12 and z-Z>=START and z-Z<=END: return deck(x,z-Z)
	if r>49.0 or r<shore(atan2(z-Z,x))+5.0: return NAN
	var y:=ground(x,z)
	return y if y>=-.32 else NAN

func can_move(x:float,z:float)->bool:
	if is_nan(surface(x,z)): return false
	for o in obstacles:
		if Vector2(x-o.x,z-o.z).length()<o.y+.23: return false
	return true

func material(c:Color,rough:float=.85)->StandardMaterial3D:
	var m:=StandardMaterial3D.new()
	m.albedo_color=c
	m.roughness=rough
	return m

func mesh_instance(mesh:Mesh,m:Material,at:Vector3,shadow:bool=true)->MeshInstance3D:
	var n:=MeshInstance3D.new()
	n.mesh=mesh
	n.material_override=m
	n.position=at
	if not shadow: n.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(n)
	return n

func box(size:Vector3,at:Vector3,m:Material)->MeshInstance3D:
	var b:=BoxMesh.new()
	b.size=size
	return mesh_instance(b,m,at)

func cylinder(top:float,bottom:float,height:float,at:Vector3,m:Material)->MeshInstance3D:
	var b:=CylinderMesh.new()
	b.top_radius=top
	b.bottom_radius=bottom
	b.height=height
	b.radial_segments=32
	return mesh_instance(b,m,at)

func vertex(st:SurfaceTool,p:Vector3,uv:Vector2,c:Color,n:Vector3)->void:
	st.set_uv(uv)
	st.set_color(c)
	st.set_normal(n)
	st.add_vertex(p)

func terrain_point(st:SurfaceTool,a:float,r:float)->void:
	var x:=cos(a)*r
	var z:=Z+sin(a)*r
	var y:=ground(x,z)
	var n:=Vector3(ground(x-.05,z)-ground(x+.05,z),.1,ground(x,z-.05)-ground(x,z+.05)).normalized()
	var color:=Color("274729").lerp(Color("638947"),clampf(.48+.27*sin(x*.63)+.21*cos(z*.81),0.0,1.0))
	color=color.lerp(Color("998e66"),(1.0-smoothstep(1.0,4.0,r-shore(a)))*.85)
	vertex(st,Vector3(x,y,z),Vector2(x,z)*.33,color,n)

func build_land()->void:
	var st:=SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	const A=288
	const B=56
	for i in range(B+1):
		for j in range(A+1):
			var a:=float(j)/A*TAU
			terrain_point(st,a,lerpf(shore(a),56.0,float(i)/B))
	for i in range(B):
		for j in range(A):
			var k:=i*(A+1)+j
			var n:=k+A+1
			for index in [k,n,k+1,k+1,n,n+1]: st.add_index(index)
	var m:=material(Color.WHITE)
	m.vertex_color_use_as_albedo=true
	m.cull_mode=BaseMaterial3D.CULL_DISABLED
	mesh_instance(st.commit(),m,Vector3.ZERO,false)

func build_terrace()->void:
	var stone:=material(Color("c0b09a"))
	var teal:=material(Color("385659"),.62)
	var gold:=material(Color("b48b4c"),.46)
	cylinder(7.6,7.72,.34,Vector3(0,-.19,Z),stone)
	var st:=SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	vertex(st,Vector3.ZERO,Vector2(.5,.5)*6.0,Color.WHITE,Vector3.UP)
	for i in range(193):
		var a:=float(i)/192.0*TAU
		var p:=Vector3(cos(a)*7.6,0,sin(a)*7.6)
		vertex(st,p,(Vector2(p.x,-p.z)/15.2+Vector2(.5,.5))*6.0,Color.WHITE,Vector3.UP)
	for i in range(192):
		st.add_index(0)
		st.add_index(i+1)
		st.add_index(i+2)
	st.generate_tangents()
	var floor_mat:=material(Color.WHITE,1.0)
	floor_mat.albedo_texture=load("res://assets/floor-albedo.png")
	floor_mat.normal_enabled=true
	floor_mat.normal_texture=load("res://assets/floor-normal.png")
	floor_mat.roughness_texture=load("res://assets/floor-surface.png")
	floor_mat.roughness_texture_channel=BaseMaterial3D.TEXTURE_CHANNEL_GREEN
	floor_mat.ao_enabled=true
	floor_mat.ao_texture=floor_mat.roughness_texture
	floor_mat.ao_texture_channel=BaseMaterial3D.TEXTURE_CHANNEL_RED
	floor_mat.texture_filter=BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	floor_mat.cull_mode=BaseMaterial3D.CULL_DISABLED
	mesh_instance(st.commit(),floor_mat,Vector3(0,0,Z),false)
	for side in [-1,1]:
		var previous:=Vector3.ZERO
		for a in [25,49,73,97,121,145]:
			var q:=deg_to_rad(float(side*a))
			var p:=Vector3(sin(q)*6.65,0,Z-cos(q)*6.65)
			obstacles.append(Vector3(p.x,.53,p.z))
			box(Vector3(.93,.18,.93),p+Vector3(0,.09,0),stone)
			cylinder(.25,.34,3.5,p+Vector3(0,1.89,0),teal)
			box(Vector3(.94,.15,.94),p+Vector3(0,3.68,0),gold)
			if previous!=Vector3.ZERO:
				var d:=p-previous
				var rail:=box(Vector3(d.length()+.12,.28,.66),(p+previous)*.5+Vector3(0,4.4,0),teal)
				rail.rotation.y=-atan2(d.z,d.x)
			previous=p
	box(Vector3(1.4,.3,.8),Vector3(0,.15,-1.65),stone)
	box(Vector3(.95,.85,.16),Vector3(0,.72,-2.02),teal)
	obstacles.append(Vector3(0,.90,-1.8))

func add_model(path:String)->Node3D:
	var packed:=load(path) as PackedScene
	var model:=packed.instantiate() as Node3D
	add_child(model)
	return model

func find_anim(node:Node)->AnimationPlayer:
	if node is AnimationPlayer: return node as AnimationPlayer
	for child in node.get_children():
		var result:=find_anim(child)
		if result!=null:return result
	return null

func build_assets()->void:
	var b:=add_model("res://assets/bridge.glb")
	b.transform=Transform3D(Basis(Vector3.RIGHT,Vector3.UP,Vector3(0,(ground(0,Z+END)+.035)/LENGTH,1)),Vector3(0,0,Z+START))
	hero=add_model("res://assets/changli.glb")
	hero.position=Vector3(0,0,Z)
	hero.scale=Vector3.ONE*1.12
	var anim:=find_anim(hero)
	if anim!=null:
		for name in anim.get_animation_list():
			if name.ends_with("Stand1"):
				anim.get_animation(name).loop_mode=Animation.LOOP_LINEAR
				anim.play(name)
				break
	robot=add_model("res://assets/robot.glb")
	# Web asset uses original model coordinates; normalize height by merged local mesh AABB.
	var bounds:=AABB()
	var first:=true
	for mesh in robot.find_children("*","MeshInstance3D",true,false):
		var part:=mesh as MeshInstance3D
		var local:Transform3D=robot.global_transform.affine_inverse()*part.global_transform
		var aabb:AABB=local*part.get_aabb()
		bounds=aabb if first else bounds.merge(aabb)
		first=false
	var size:=maxf(bounds.size.y,.001)
	var scale_factor:=1.15/size
	var pivot:=Node3D.new()
	add_child(pivot)
	robot.reparent(pivot,false)
	robot.scale=Vector3.ONE*scale_factor
	robot.position=Vector3(-bounds.get_center().x,-bounds.position.y+.35/scale_factor,-bounds.get_center().z)*scale_factor
	robot=pivot
	robot.visible=false

func build_forest()->void:
	# MultiMesh batches retain native GPU instancing instead of thousands of draw calls.
	var trunk:=CylinderMesh.new()
	trunk.top_radius=.45
	trunk.bottom_radius=1.0
	trunk.height=1.0
	trunk.radial_segments=8
	var crown:=SphereMesh.new()
	crown.radius=1.0
	crown.height=2.0
	crown.radial_segments=12
	crown.rings=8
	var tm:=MultiMesh.new()
	tm.transform_format=MultiMesh.TRANSFORM_3D
	tm.mesh=trunk
	tm.instance_count=240
	var cm:=MultiMesh.new()
	cm.transform_format=MultiMesh.TRANSFORM_3D
	cm.use_colors=true
	cm.mesh=crown
	cm.instance_count=720
	for i in range(240):
		var a:=rng.randf()*TAU
		var r:=shore(a)+rng.randf_range(3.0,31.0)
		var x:=cos(a)*r
		var z:=Z+sin(a)*r
		while absf(x)<4.3 and z>Z+15.0 and z<Z+29.0:
			a=rng.randf()*TAU
			r=shore(a)+rng.randf_range(3.0,31.0)
			x=cos(a)*r
			z=Z+sin(a)*r
		var y:=ground(x,z)
		var h:=rng.randf_range(2.4,5.6)
		var w:=rng.randf_range(.65,1.35)
		obstacles.append(Vector3(x,maxf(.18,h*.043),z))
		tm.set_instance_transform(i,Transform3D(Basis.from_scale(Vector3(h*.043,h,h*.043)),Vector3(x,y+h*.5,z)))
		for j in range(3):
			var q:=rng.randf()*TAU
			var s:=w*rng.randf_range(.75,1.35)
			cm.set_instance_transform(i*3+j,Transform3D(Basis.from_scale(Vector3(s,s*rng.randf_range(.85,1.5),s)),Vector3(x+cos(q)*w*.45,y+h*(.67+j*.15),z+sin(q)*w*.45)))
			cm.set_instance_color(i*3+j,Color("315d32").lerp(Color("829d4c"),rng.randf()))
	for mm in [tm,cm]:
		var inst:=MultiMeshInstance3D.new()
		inst.multimesh=mm
		var tree_mat:=material(Color("72513c") if mm==tm else Color.WHITE)
		tree_mat.vertex_color_use_as_albedo=mm==cm
		inst.material_override=tree_mat
		inst.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(inst)

func build_lighting()->void:
	env=Environment.new()
	env.background_mode=Environment.BG_SKY
	sky_mat=ProceduralSkyMaterial.new()
	var sky:=Sky.new()
	sky.sky_material=sky_mat
	env.sky=sky
	env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color=Color("acc4df")
	env.ambient_light_energy=.6
	var w:=WorldEnvironment.new()
	w.environment=env
	add_child(w)
	sun=DirectionalLight3D.new()
	sun.shadow_enabled=true
	sun.directional_shadow_max_distance=45.0
	add_child(sun)
	var plane:=PlaneMesh.new()
	plane.size=Vector2(118,118)
	lake_mat=ShaderMaterial.new()
	lake_mat.shader=load("res://lake.gdshader")
	lake_mat.set_shader_parameter("ripple_normal",load("res://assets/water-normal.png"))
	mesh_instance(plane,lake_mat,Vector3(0,-.47,Z),false)
	update_lighting()

func update_lighting()->void:
	# Local device time, approximate solar cycle; not an astronomical ephemeris.
	var dt:=Time.get_time_dict_from_system()
	var hours:=float(dt.hour)+float(dt.minute)/60.0+clock_offset
	var angle:=(hours-6.0)*TAU/24.0
	var day:=smoothstep(-.15,.3,sin(angle))
	sun.rotation_degrees=Vector3(-maxf(8.0,absf(sin(angle))*65.0),hours*15.0,0)
	sun.light_color=Color("b3c9ff").lerp(Color("fff0d5"),day)
	sun.light_energy=lerpf(.12,1.3,day)
	sky_mat.sky_top_color=Color("071222").lerp(Color("4785bd"),day)
	sky_mat.sky_horizon_color=Color("202d42").lerp(Color("c5d9e9"),day)
	sky_mat.ground_horizon_color=sky_mat.sky_horizon_color
	env.ambient_light_energy=lerpf(.17,.65,day)
	lake_mat.set_shader_parameter("day",day)

func add_button(parent:Control,label:String,x:float,action:Callable)->void:
	var b:=Button.new()
	b.text=label
	b.custom_minimum_size=Vector2(135,48)
	b.position=Vector2(x,48)
	b.pressed.connect(action)
	parent.add_child(b)

func build_ui()->void:
	var layer:=CanvasLayer.new()
	add_child(layer)
	var ui:=Control.new()
	ui.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	ui.mouse_filter=Control.MOUSE_FILTER_IGNORE
	layer.add_child(ui)
	hud=Label.new()
	hud.position=Vector2(14,10)
	hud.add_theme_font_size_override("font_size",19)
	hud.mouse_filter=Control.MOUSE_FILTER_IGNORE
	ui.add_child(hud)
	add_button(ui,"View",14,toggle_view)
	add_button(ui,"Home",155,go_home)
	add_button(ui,"Day / night",296,toggle_time)
	var hint:=Label.new()
	hint.text="Left: drag to move    Right: drag to look"
	hint.mouse_filter=Control.MOUSE_FILTER_IGNORE
	ui.add_child(hint)
	hint.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_LEFT)
	hint.position.y-=36
	hint.position.x=14

func toggle_view()->void:
	third_person=not third_person

func go_home()->void:
	player=Vector3(0,0,5.6)
	yaw=0.0
	pitch=-.08

func toggle_time()->void:
	clock_offset=fmod(clock_offset+12.0,24.0)
	update_lighting()

func _ready()->void:
	Engine.max_fps=0
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	rng.seed=330
	profile=JSON.parse_string(FileAccess.get_file_as_string("res://assets/bridge-profile.json"))
	build_lighting()
	build_land()
	build_terrace()
	build_forest()
	build_assets()
	camera=Camera3D.new()
	camera.fov=66
	camera.near=.06
	camera.far=75.0
	add_child(camera)
	camera.make_current()
	build_ui()
	update_camera()

func _notification(what:int)->void:
	if what==NOTIFICATION_APPLICATION_FOCUS_OUT:
		move_id=-1
		look_id=-1
		move_axis=Vector2.ZERO

func _input(event:InputEvent)->void:
	if event is InputEventScreenTouch and not event.pressed:
		if event.index==move_id:
			move_id=-1
			move_axis=Vector2.ZERO
		if event.index==look_id:
			look_id=-1

func _unhandled_input(event:InputEvent)->void:
	if event is InputEventScreenTouch:
		var e:=event as InputEventScreenTouch
		if e.pressed:
			if e.position.x<get_viewport().get_visible_rect().size.x*.5 and move_id<0:
				move_id=e.index
				move_origin=e.position
				move_axis=Vector2.ZERO
			elif look_id<0:look_id=e.index
		else:
			if e.index==move_id:
				move_id=-1
				move_axis=Vector2.ZERO
			if e.index==look_id:
				look_id=-1
	elif event is InputEventScreenDrag:
		var e:=event as InputEventScreenDrag
		if e.index==move_id:move_axis=((e.position-move_origin)/95.0).limit_length(1.0)
		elif e.index==look_id:
			yaw-=e.relative.x*.004
			pitch=clampf(pitch-e.relative.y*.003,-1.15,1.05)

func update_camera()->void:
	var forward:=Vector3(-sin(yaw),0,-cos(yaw))
	var eye:=player+Vector3(0,1.57,0)
	var direction:=Vector3(forward.x*cos(pitch),sin(pitch),forward.z*cos(pitch))
	robot.visible=third_person
	robot.position=player
	robot.rotation.y=yaw+PI
	if third_person:
		camera.position=eye-direction*3.0+Vector3(0,.45,0)
		var y:=surface(camera.position.x,camera.position.z)
		if not is_nan(y):camera.position.y=maxf(camera.position.y,y+.35)
		camera.look_at(eye+direction*.3)
	else:
		camera.position=eye
		camera.look_at(eye+direction)

func _process(delta:float)->void:
	var keyboard:=Input.get_vector("ui_left","ui_right","ui_up","ui_down")
	var axis:Vector2=(keyboard+move_axis).limit_length(1.0)
	var forward:=Vector3(-sin(yaw),0,-cos(yaw))
	var right:=Vector3(cos(yaw),0,-sin(yaw))
	var movement:Vector3=(right*axis.x-forward*axis.y)*minf(delta,.10)*2.65
	if can_move(player.x+movement.x,player.z):player.x+=movement.x
	if can_move(player.x,player.z+movement.z):player.z+=movement.z
	var h:=surface(player.x,player.z)
	if not is_nan(h):player.y=h
	update_camera()
	last_hud+=delta
	last_light+=delta
	if last_hud>=.5:
		last_hud=0.0
		var fps:=Engine.get_frames_per_second()
		hud.text="NATIVE • %d FPS • %.1f ms • UNCAPPED"%[fps,1000.0/maxf(1.0,fps)]
	if last_light>=30.0:
		last_light=0.0
		update_lighting()
