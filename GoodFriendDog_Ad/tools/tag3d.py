# Good Friend Dog tag: model + studio renders for the ad (Blender 5, Cycles).
# Run:  blender.exe -b -P tools/tag3d.py -- <out folder> [test|all]
# Writes transparent PNGs (with a soft floor shadow): spin_000..spin_119, mode_friend/identity/lost/checkin.
#
# ---------- Beginner's guide ----------
# Which program runs it: Blender (free 3D software), using its built-in
#   Python. "-b" = run in the background with no window, "-P" = run this
#   Python file. Everything after "--" is passed on to this script:
#     <out folder>  where to save the pictures
#     test          2 quick test pictures (default)
#     modes         only the 4 colour-mode stills
#     all           the 4 mode stills + the 120-frame spin
# What it does: builds the dog tag in 3D from simple shapes, sets up a
#   photo studio (lights, floor, camera) and renders (photographs) it.
#   The PNG frames are then used in the ad film.
#
# Key ideas:
# - bpy = "Blender Python": the module that controls Blender.
#   bpy.data = everything in the file (objects, materials, lights...).
#   bpy.ops = "operators": the same actions as Blender's menus/buttons.
# - bmesh = a tool for editing the points/edges/faces of a 3D model.
# - Material = what a surface is made of (colour, shiny, metal...).
#   Materials are built from "nodes": small boxes wired together, the
#   same as in Blender's Shader Editor.
# - Cycles = Blender's realistic (ray-traced) renderer.
# - Indentation (spaces at line starts) is part of Python's grammar:
#   the indented lines under "def", "for", "if" belong to that block.
# - "#" starts a comment; Python ignores the rest of that line.
#
# Load the Python modules this script needs (math, file paths, etc.).
import bpy, bmesh, math, os, sys

# Read the command-line options after "--".
# OUT = output folder (default: assets/tag3d next to this project).
# MODE = "test", "modes" or "all". makedirs creates the folder if needed.
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = argv[0] if argv else os.path.join(os.path.dirname(__file__), "..", "assets", "tag3d")
MODE = argv[1] if len(argv) > 1 else "test"
os.makedirs(OUT, exist_ok=True)

# ---------- clean scene ----------
# Start from a completely empty Blender file (no default cube or lamp),
# so the result is the same every time.
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# srgb(h): turn a web colour like "#34C759" into the colour numbers
# Blender expects. Why: Blender works in "linear" light, while web colours
# are "sRGB" (brightness-adjusted for screens). Without this conversion,
# the colours would look too pale. Output: (red, green, blue, alpha), 0..1.
def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1.0,)

# principled(...): make a standard material ("Principled BSDF" is
# Blender's all-purpose surface). Inputs: base colour, metallic (0 = not
# metal, 1 = metal), rough (0 = mirror-shiny, 1 = matte), coat (a clear
# glossy top layer, like varnish). Output: the new material.
def principled(name, base, metallic=0.0, rough=0.4, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = base
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Roughness"].default_value = rough
    if "Coat Weight" in b.inputs:
        b.inputs["Coat Weight"].default_value = coat
    return m

# The tag's three materials: white ceramic face, brushed-metal sides,
# and a glossy dark ring (bezel) around the LED.
CERAMIC = principled("Ceramic", srgb("#EDEDEB"), rough=0.3, coat=0.4)
ALU = principled("Aluminium", srgb("#C9CCD1"), metallic=1.0, rough=0.22)
BEZEL = principled("Bezel", srgb("#2A2C30"), rough=0.12, coat=1.0)

# LED: pure emission, colour changed per shot
# "Emission" = the surface gives off its own light (glows). The node tree
# is cleared, then an Emission node is wired to the Material Output.
# "em" is kept so set_led() can change its colour later.
LED = bpy.data.materials.new("LED")
LED.use_nodes = True
nt = LED.node_tree
nt.nodes.clear()
em = nt.nodes.new("ShaderNodeEmission")
em.inputs["Strength"].default_value = 5.0
out = nt.nodes.new("ShaderNodeOutputMaterial")
nt.links.new(em.outputs[0], out.inputs[0])

# Halo: light from the LED tinting the white face around it (transparent + emission, radial falloff)
# Node chain: position on the disc -> spherical gradient (bright centre,
# dark edge) -> raised to a power (fades faster) -> x1.2 -> glow strength.
# The glow is added to a fully see-through surface, so only coloured
# light shows on top of the white face, strongest near the LED.
HALO = bpy.data.materials.new("Halo")
HALO.use_nodes = True
ht = HALO.node_tree
ht.nodes.clear()
tc = ht.nodes.new("ShaderNodeTexCoord")
grad = ht.nodes.new("ShaderNodeTexGradient"); grad.gradient_type = "SPHERICAL"
pw = ht.nodes.new("ShaderNodeMath"); pw.operation = "POWER"; pw.inputs[1].default_value = 2.6
mul = ht.nodes.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; mul.inputs[1].default_value = 1.2
hem = ht.nodes.new("ShaderNodeEmission")
tr = ht.nodes.new("ShaderNodeBsdfTransparent")
add = ht.nodes.new("ShaderNodeAddShader")
hout = ht.nodes.new("ShaderNodeOutputMaterial")
ht.links.new(tc.outputs["Object"], grad.inputs["Vector"])
ht.links.new(grad.outputs["Fac"], pw.inputs[0])
ht.links.new(pw.outputs[0], mul.inputs[0])
ht.links.new(mul.outputs[0], hem.inputs["Strength"])
ht.links.new(tr.outputs[0], add.inputs[0])
ht.links.new(hem.outputs[0], add.inputs[1])
ht.links.new(add.outputs[0], hout.inputs[0])

# set_led(hexcol, strength): change the LED (and its halo) to a colour,
# e.g. green for Friend mode, red for Lost mode, before each picture.
def set_led(hexcol, strength=5.0):
    c = srgb(hexcol)
    em.inputs["Color"].default_value = c
    em.inputs["Strength"].default_value = strength
    hem.inputs["Color"].default_value = c

# ---------- the tag (1 unit = 1 cm; it faces -Y) ----------
# pivot = an invisible "Empty" object. Every tag part is attached
# (parented) to it, so turning the pivot turns the whole tag at once.
# "link" adds an object to the scene - otherwise it exists but is not shown.
pivot = bpy.data.objects.new("TagPivot", None)
scene.collection.objects.link(pivot)

# link(obj): add obj to the scene and attach it to the pivot. Returns obj.
def link(obj):
    scene.collection.objects.link(obj)
    obj.parent = pivot
    return obj

# body: 3 × 3 cm rounded square, 0.8 cm thick
# Steps: make a cube, squash it flat, round the 4 corners with a big
# bevel (18 segments = smooth curve), give front/back faces material 0
# (ceramic) and the sides material 1 (aluminium), then add a "Bevel"
# modifier that softens all the remaining sharp edges slightly.
me = bpy.data.meshes.new("Body")
bm = bmesh.new()
bmesh.ops.create_cube(bm, size=1.0)
bmesh.ops.scale(bm, vec=(3.0, 0.66, 3.0), verts=bm.verts)
corner_edges = [e for e in bm.edges if abs(e.verts[0].co.y - e.verts[1].co.y) > 0.5]
bmesh.ops.bevel(bm, geom=corner_edges, offset=0.8, segments=18, profile=0.5, affect="EDGES")
for f in bm.faces:
    f.material_index = 0 if abs(f.normal.y) > 0.7 else 1  # front/back white, sides aluminium
    f.smooth = True
bm.to_mesh(me); bm.free()
body = link(bpy.data.objects.new("Body", me))
me.materials.append(CERAMIC); me.materials.append(ALU)
bev = body.modifiers.new("Soft edges", "BEVEL")
bev.width = 0.2; bev.segments = 10; bev.limit_method = "ANGLE"; bev.angle_limit = math.radians(40)
bev.harden_normals = True

# Why adopt is needed: bpy.ops "add" commands put the new object into the
# current collection automatically; we remove it from there and re-link it
# our own way, attached to the pivot.
def adopt(o):  # move a freshly added primitive under the tag pivot
    for c in list(o.users_collection): c.objects.unlink(o)
    return link(o)

# cylinder(...): add a flat disc-like cylinder (radius r, thickness depth)
# lying on the tag's front face at depth y, with material mat.
# Rotated 90 degrees so it faces the camera. Smooth shading hides facets.
def cylinder(name, r, depth, y, mat, verts=64):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=(0, y, 0), rotation=(math.pi / 2, 0, 0))
    o = adopt(bpy.context.active_object); o.name = name
    o.data.materials.append(mat)
    for p in o.data.polygons: p.use_smooth = True
    return o

# The dark bezel ring, and the slightly smaller LED sitting just in front.
cylinder("Bezel", 0.40, 0.05, -0.335, BEZEL)
cylinder("LED", 0.30, 0.05, -0.348, LED)

# halo disc on the face
bpy.ops.mesh.primitive_circle_add(vertices=64, radius=1.25, fill_type="NGON", location=(0, -0.3315, 0), rotation=(math.pi / 2, 0, 0))
halo = adopt(bpy.context.active_object); halo.name = "Halo"; halo.data.materials.append(HALO)

# lug on top + key ring through it (the ring faces the camera, like the product photo)
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 1.55))
lug = adopt(bpy.context.active_object)
lug.scale = (0.75, 0.42, 0.5); lug.data.materials.append(ALU)
lb = lug.modifiers.new("Round", "BEVEL"); lb.width = 0.12; lb.segments = 6
for p in lug.data.polygons: p.use_smooth = True
bpy.ops.mesh.primitive_torus_add(major_radius=0.5, minor_radius=0.08, major_segments=64, minor_segments=16, location=(0, 0, 2.1), rotation=(math.pi / 2, 0, 0))
ring = adopt(bpy.context.active_object)
ring.data.materials.append(ALU)
for p in ring.data.polygons: p.use_smooth = True

# ---------- floor shadow (shadow catcher) ----------
# A big floor under the tag that is invisible in the picture except for
# the shadow falling on it. So the PNG is transparent but still has a
# soft shadow, and can be placed on any background in the film.
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, -2.6))
floor = bpy.context.active_object
floor.is_shadow_catcher = True

# ---------- lights: big soft studio boxes ----------
# area(...): add a rectangular "area" light (like a studio softbox).
# Bigger size = softer light; power = brightness (watts).
# The TRACK_TO constraint makes the light always point at the tag.
# Classic photo lighting: Key = main light, Rim = from behind to outline
# the edges, Top = from above (casts the floor shadow), Fill = weak light
# that softens the dark side.
def area(name, loc, size, power, shadow=False):
    l = bpy.data.lights.new(name, "AREA"); l.size = size; l.energy = power
    if hasattr(l, "use_shadow"): l.use_shadow = shadow  # only the top box draws the floor shadow
    o = bpy.data.objects.new(name, l); scene.collection.objects.link(o); o.location = loc
    tt = o.constraints.new("TRACK_TO"); tt.target = pivot; tt.track_axis = "TRACK_NEGATIVE_Z"; tt.up_axis = "UP_Y"
    return o
area("Key", (-6, -7, 7), 7, 800)
area("Rim", (7, 6, 6), 5, 650)
area("Top", (0, -0.5, 11), 10, 700, shadow=True)
area("Fill", (6, -8, 0), 6, 200)

# The "world" = the surroundings. A dim white world adds gentle light from
# every direction, like the white walls of a photo studio.
world = bpy.data.worlds.new("Studio"); scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (1, 1, 1, 1)
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.22

# ---------- camera ----------
# An 85 mm lens (a classic product/portrait lens, little distortion),
# placed 15 cm in front of the tag and aimed at an invisible "Target"
# point near the tag's centre.
target = bpy.data.objects.new("Target", None); scene.collection.objects.link(target); target.location = (0, 0, -0.15)
cam_data = bpy.data.cameras.new("Cam"); cam_data.lens = 85
cam = bpy.data.objects.new("Cam", cam_data); scene.collection.objects.link(cam)
cam.location = (0, -15, 2.6)
ct = cam.constraints.new("TRACK_TO"); ct.target = target; ct.track_axis = "TRACK_NEGATIVE_Z"; ct.up_axis = "UP_Y"
scene.camera = cam

# ---------- render settings ----------
# 1000 x 1000 px square PNGs with transparency (RGBA, film_transparent).
# "Standard" view = colours are not altered, so they match the app.
# Samples = how many light rays per pixel: more = cleaner but slower
# (fewer for quick tests). Denoising removes the remaining grain.
r = scene.render
r.engine = "CYCLES"
r.resolution_x = r.resolution_y = 1000
r.resolution_percentage = 100
r.film_transparent = True
r.image_settings.file_format = "PNG"
r.image_settings.color_mode = "RGBA"
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"
scene.cycles.samples = 48 if MODE == "test" else 110
scene.cycles.use_denoising = True
r.use_persistent_data = True  # keep the scene on the GPU between frames (no rebuild every frame)
# try / except = "try this; if it causes an error, do the except part
# instead of crashing". Used because not every computer has the same
# graphics card features.
try:
    scene.cycles.denoiser = "OPTIX"  # denoise on the RTX card instead of the CPU
except Exception:
    if hasattr(scene.cycles, "denoising_use_gpu"):
        scene.cycles.denoising_use_gpu = True
# Use the graphics card (GPU) to render - much faster than the CPU.
# Try NVIDIA OptiX first, then CUDA; switch on only the matching devices.
# If neither works, Blender silently stays on the CPU.
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for dev_type in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = dev_type
            prefs.get_devices()
            gpus = [d for d in prefs.devices if d.type == dev_type]
            if gpus:
                for d in prefs.devices: d.use = d.type == dev_type
                scene.cycles.device = "GPU"
                print("render device:", dev_type, [d.name for d in gpus])
                break
        except Exception as e:
            print("no", dev_type, e)
except Exception as e:
    print("GPU setup failed, CPU render:", e)

# shot(path): render one picture and save it to path.
# In "all" mode, pictures that already exist are skipped, so a long
# render that was stopped can be restarted and continue where it left off.
def shot(path):
    if MODE == "all" and os.path.exists(path):
        return  # already rendered (lets a stopped render carry on)
    r.filepath = path
    bpy.ops.render.render(write_still=True)

# ease(p): input p from 0 to 1 (how far through the spin), output also
# 0 to 1 but starting slowly, speeding up, then slowing down at the end,
# so the spin looks natural instead of robotic.
def ease(p):  # ease in-out (cubic)
    return 4 * p * p * p if p < 0.5 else 1 - (-2 * p + 2) ** 3 / 2

# Angles: TILT leans the tag back 6 degrees; REST turns it 24 degrees so
# it is seen slightly from the side. radians() converts degrees into the
# unit Blender uses for rotation.
TILT = math.radians(6)
REST = math.radians(-24)  # the 3/4 resting angle

# colour modes, from the app's TagScreen: Friend green, Identity blue, Lost red, Check-in yellow
MODES = [("friend", "#34C759"), ("identity", "#0A84FF"), ("lost", "#FF3B30"), ("checkin", "#FFCC00")]

# ---------- render the pictures ----------
# test mode: just a front view and a side view, to check the look quickly.
if MODE == "test":
    set_led("#34C759")
    pivot.rotation_euler = (TILT, 0, REST)
    shot(os.path.join(OUT, "test_front.png"))
    pivot.rotation_euler = (TILT, 0, REST + math.radians(110))
    shot(os.path.join(OUT, "test_side.png"))
else:
    # a softer LED for the colour stills, so blue stays blue and red stays red
    # (one still per mode, all from the same resting angle;
    #  "modes" mode stops after these, "all" mode continues to the spin)
    for name, col in MODES:
        set_led(col, 2.2)
        pivot.rotation_euler = (TILT, 0, REST)
        shot(os.path.join(OUT, "mode_" + name + ".png"))
    if MODE == "modes":
        print("DONE", MODE); sys.exit(0)
    set_led("#34C759")
    N = 120  # 4 s at 30 fps: one full turn, easing into the resting angle
    # For each frame: turn the tag a bit further (one full 360-degree turn
    # in total, ending at the resting angle) and lift it up to 0.12 cm and
    # back down (a sine curve), so it seems to float. Files are numbered
    # spin_000 ... spin_119 (%03d = 3 digits with leading zeros).
    for i in range(N):
        p = ease(i / (N - 1))
        pivot.rotation_euler = (TILT, 0, REST - 2 * math.pi + 2 * math.pi * p)
        pivot.location.z = 0.12 * math.sin(math.pi * i / (N - 1))
        shot(os.path.join(OUT, "spin_%03d.png" % i))
print("DONE", MODE)
