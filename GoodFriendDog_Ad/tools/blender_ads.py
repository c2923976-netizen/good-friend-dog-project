# Good Friend Dog三个短广告完全由Blender制作(Blender 5, EEEVEE),电影的音乐。
# 运行( 从工程文件夹中) :
#   blender.exe -b -P GoodFriendDog_Ad/工具/工具/blender_ads.py - ad>[测试,满] 咖啡
#     <ad> = 模式 "一个狗牌, 四个模式" 16: 9, 15 s
#             16点9分15秒,我正准备
#             9:16(手机/社交电话),15秒 翻译: 翻译: 翻译:
#             “活地图”地图+4过滤器16:9、12秒 tools/capture_map.js)
#     测试=少数低质量的静止框架,以检查外观(默认)
#     = 完整 = 每个框架, 然后是带音乐的 MP4 (在项目文件夹中)
#
# - - - - - 初学者指南 - - - - - - - - - - - - - -
# 与 tag3d.py (首先读取): bpy, 由节点制成的材料, 区域灯光。
# 此文件中的新想法 :
# Blender快速实时投影器(如游戏引擎)比循环更快,我猜,
#   所以450框架广告需要几分钟,而不是小时。
# - 代码动画: 而不是键盘, 更新(f) 被调用在每一个框架 f 和
#   以简单的数学来移动/改变颜色(见“图图帮助”)。
# - HUD:词词和标志是连接相机的平平物体,所以总是
#   坐在屏幕上同一个地方,像字幕一样,我...,我...,我...,我...,
# - 编码:PNG框架+音乐被放入Blender的视频编辑时间表和
#   保存为 MP4 (H. 264 视频, AAC 声音)。 不需要其它程序。
# 框架框架转到 GoodFriendDog_Ad/blender_renders/<ad>/(不在 git 中: 它们从此文件重建 )。
import bpy, bmesh, math, os, sys, time

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
AD = argv[0] if argv else "modes"
MODE = argv[1] if len(argv) > 1 else "test"

HERE = os.path.dirname(os.path.abspath(__file__))
ADDIR = os.path.normpath(os.path.join(HERE, ".."))          # GoodFriendDog_Ad
PROJ = os.path.normpath(os.path.join(ADDIR, ".."))          # 项目文件夹项目文件夹
APP = os.path.join(ADDIR, "assets", "app")
SHOTS = os.path.join(PROJ, "Muse_handover", "screenshots")
LOGO = os.path.join(PROJ, "Muse_handover", "brand", "logo_1024.png")
BGM = os.path.join(PROJ, "Good Friend Dog - BGM.wav")
FONT_BOLD = "C:/Windows/Fonts/segoeuib.ttf"
FONT_REG = "C:/Windows/Fonts/segoeui.ttf"
FPS = 30
LENGTH = 360 if AD == "map" else 450                         # 框:12 s为地图 ad, 15 s为其他
FRAMES = os.path.join(ADDIR, "blender_renders", AD + ("_test" if MODE == "test" else ""))
os.makedirs(FRAMES, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
fonts = {"bold": bpy.data.fonts.load(FONT_BOLD), "reg": bpy.data.fonts.load(FONT_REG)}

# - - - - - - - 颜色 - - - - - - Name
def srgb(h):  # web 颜色 - > Blender 的线性颜色(见 tag3d.py)
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1.0,)

def mixc(a, b, t):
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(4))

GREEN, BLUE, RED, YELLOW = "#34C759", "#0A84FF", "#FF3B30", "#FFCC00"   # 应用程序的标记模式
WHITE, GREY, ORANGE = "#F5F5F7", "#A1A1A6", "#F0883E"

# - - - - - - 时间帮助符( f =框架号) - - - - - - - ~!
def clamp01(x): return max(0.0, min(1.0, x))
def prog(f, a, b): return clamp01((f - a) / (b - a))                # 甲前0人,乙后1人
def eout(t): return 1 - (1 - t) ** 3                                 # 快速启动, 软停止
def eio(t): return 4 * t ** 3 if t < 0.5 else 1 - (-2 * t + 2) ** 3 / 2   # 软开始和停止开始和停止
def lerp(a, b, t): return a + (b - a) * t
def window(f, a, b, fin=12, fout=10):  # 0 - > 1 (从 a 淡入)... 1 - > 0 (从 b 淡出)到 b)
    return min(eout(prog(f, a, a + fin)), 1 - eio(prog(f, b - fout, b)))

# ---------- 材质 ----------
def principled(name, base, metallic=0.0, rough=0.4, coat=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = base
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Roughness"].default_value = rough
    if "Coat Weight" in b.inputs: b.inputs["Coat Weight"].default_value = coat
    return m

def blended(m):  # EEEVEE 中平滑的显示
    for attr, val in (("surface_render_method", "BLENDED"), ("blend_method", "BLEND")):
        try: setattr(m, attr, val)
        except Exception: pass

def glow_mat(name, hexcol, strength=1.0):
    """Self-lit colour that can fade: returns (material, emission node, fade socket 0..1)."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    em = nt.nodes.new("ShaderNodeEmission"); em.inputs["Color"].default_value = srgb(hexcol)
    em.inputs["Strength"].default_value = strength
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    mx = nt.nodes.new("ShaderNodeMixShader"); mx.inputs[0].default_value = 0.0
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs[0])
    blended(m)
    return m, em, mx.inputs[0]

def mix_sockets(node):  # 颜色 A/B/Result 插座, 即 RGBA 设置的“ 混合” 节点的颜色
    a = [s for s in node.inputs if s.name == "A" and s.type == "RGBA"][0]
    b = [s for s in node.inputs if s.name == "B" and s.type == "RGBA"][0]
    r = [s for s in node.outputs if s.name == "Result" and s.type == "RGBA"][0]
    return a, b, r

def image_mat(name, paths, use_alpha=False):
    """Self-lit picture(s). Several paths = cross-fades between them.
    Returns (material, [fade sockets between picture i and i+1], overall fade socket)."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    texs = []
    for p in paths:
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(p, check_existing=True)
        t.interpolation = "Cubic"; texs.append(t)
    col = texs[0].outputs["Color"]; swaps = []
    for t in texs[1:]:
        mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"
        a, b, r = mix_sockets(mx)
        nt.links.new(col, a); nt.links.new(t.outputs["Color"], b)
        mx.inputs[0].default_value = 0.0; swaps.append(mx.inputs[0]); col = r
    em = nt.nodes.new("ShaderNodeEmission"); em.inputs["Strength"].default_value = 1.0
    nt.links.new(col, em.inputs["Color"])
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    mx = nt.nodes.new("ShaderNodeMixShader")
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    mul = nt.nodes.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; mul.inputs[1].default_value = 1.0
    if use_alpha: nt.links.new(texs[0].outputs["Alpha"], mul.inputs[0])
    else: mul.inputs[0].default_value = 1.0
    nt.links.new(mul.outputs[0], mx.inputs[0])
    nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs[0])
    blended(m)
    return m, swaps, mul.inputs[1]

CERAMIC = principled("Ceramic", srgb("#EDEDEB"), rough=0.3, coat=0.4)
ALU = principled("Aluminium", srgb("#C9CCD1"), metallic=1.0, rough=0.22)
BEZEL = principled("Bezel", srgb("#2A2C30"), rough=0.12, coat=1.0)
GLASS = principled("Glass", srgb("#050506"), rough=0.06, coat=1.0)
GRAPHITE = principled("Graphite", srgb("#3A3B3F"), metallic=1.0, rough=0.3)

def link(obj, parent=None):
    if obj.name not in scene.collection.objects: scene.collection.objects.link(obj)
    obj.parent = parent
    return obj

def adopt(o, parent):  # 移动 a 移动 bpy.ops 原始进入现场收集, 由父( 父) 管理
    for c in list(o.users_collection): c.objects.unlink(o)
    return link(o, parent)

def smooth(o):
    for p in o.data.polygons: p.use_smooth = True

# ---- 标记( 与模式相同).........-- 标记( 狗牌模式 tag3d.py; 1 单位 = 1 mm, 面孔 - Y) -- -- -- -- -- --
def build_tag(name):
    pivot = link(bpy.data.objects.new(name, None))
    me = bpy.data.meshes.new(name + "Body"); bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(3.0, 0.66, 3.0), verts=bm.verts)
    corner = [e for e in bm.edges if abs(e.verts[0].co.y - e.verts[1].co.y) > 0.5]
    bmesh.ops.bevel(bm, geom=corner, offset=0.8, segments=18, profile=0.5, affect="EDGES")
    for f in bm.faces:
        f.material_index = 0 if abs(f.normal.y) > 0.7 else 1; f.smooth = True
    bm.to_mesh(me); bm.free()
    body = link(bpy.data.objects.new(name + "Body", me), pivot)
    me.materials.append(CERAMIC); me.materials.append(ALU)
    bev = body.modifiers.new("Soft", "BEVEL"); bev.width = 0.2; bev.segments = 10
    bev.limit_method = "ANGLE"; bev.angle_limit = math.radians(40); bev.harden_normals = True

    led_m, led_em, _ = glow_mat(name + "LED", GREEN, 5.0)
    led_m.node_tree.nodes["Mix Shader"].inputs[0].default_value = 1.0
    try: led_m.surface_render_method = "DITHERED"
    except Exception: pass
    # 光光: LED光光闪光在白脸上发色(如 tag3d.py)
    halo = bpy.data.materials.new(name + "Halo"); halo.use_nodes = True
    ht = halo.node_tree; ht.nodes.clear()
    tc = ht.nodes.new("ShaderNodeTexCoord")
    grad = ht.nodes.new("ShaderNodeTexGradient"); grad.gradient_type = "SPHERICAL"
    pw = ht.nodes.new("ShaderNodeMath"); pw.operation = "POWER"; pw.inputs[1].default_value = 2.6
    mul = ht.nodes.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; mul.inputs[1].default_value = 1.0
    hem = ht.nodes.new("ShaderNodeEmission"); tr = ht.nodes.new("ShaderNodeBsdfTransparent")
    add = ht.nodes.new("ShaderNodeAddShader"); hout = ht.nodes.new("ShaderNodeOutputMaterial")
    ht.links.new(tc.outputs["Object"], grad.inputs["Vector"]); ht.links.new(grad.outputs["Fac"], pw.inputs[0])
    ht.links.new(pw.outputs[0], mul.inputs[0]); ht.links.new(mul.outputs[0], hem.inputs["Strength"])
    ht.links.new(tr.outputs[0], add.inputs[0]); ht.links.new(hem.outputs[0], add.inputs[1])
    ht.links.new(add.outputs[0], hout.inputs[0])
    blended(halo)

    def cyl(n, r, depth, y, mat):
        bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=r, depth=depth, location=(0, y, 0), rotation=(math.pi / 2, 0, 0))
        o = adopt(bpy.context.active_object, pivot); o.name = name + n; o.data.materials.append(mat); smooth(o)
    cyl("Bezel", 0.40, 0.05, -0.335, BEZEL)
    cyl("LED", 0.30, 0.05, -0.348, led_m)
    bpy.ops.mesh.primitive_circle_add(vertices=64, radius=1.25, fill_type="NGON", location=(0, -0.3315, 0), rotation=(math.pi / 2, 0, 0))
    h = adopt(bpy.context.active_object, pivot); h.data.materials.append(halo); h.visible_shadow = False
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 1.55))
    lug = adopt(bpy.context.active_object, pivot); lug.scale = (0.75, 0.42, 0.5); lug.data.materials.append(ALU)
    lb = lug.modifiers.new("Round", "BEVEL"); lb.width = 0.12; lb.segments = 6; smooth(lug)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.5, minor_radius=0.08, major_segments=64, minor_segments=16, location=(0, 0, 2.1), rotation=(math.pi / 2, 0, 0))
    ring = adopt(bpy.context.active_object, pivot); ring.data.materials.append(ALU); smooth(ring)
    return {"pivot": pivot, "em": led_em, "hem": hem, "halo": mul.inputs[1]}

def set_led(tag, col, strength=5.0, halo=1.0):  # =线性颜色图普
    tag["em"].inputs["Color"].default_value = col
    tag["em"].inputs["Strength"].default_value = strength
    tag["hem"].inputs["Color"].default_value = col
    tag["halo"].default_value = halo

# - - - - - 电话: 圆形正正体+应用程序屏幕( 图片交叉淡出) - - - - - - - - - - - - - - - - - - - - -
def rounded_rect(name, w, h, r, y, seg=10):
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    pts = []
    for cx, cz, a0 in ((w / 2 - r, -h / 2 + r, -90), (w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180)):
        for i in range(seg + 1):
            a = math.radians(a0 + 90 * i / seg)
            pts.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    vs = [bm.verts.new((x, y, z)) for x, z in pts]          # 反时针从 -Y = 脸部相机中看到
    bm.faces.new(vs)
    uv = bm.loops.layers.uv.new("UV")
    for f in bm.faces:
        for lp in f.loops:
            lp[uv].uv = ((lp.vert.co.x + w / 2) / w, (lp.vert.co.z + h / 2) / h)
    bm.to_mesh(me); bm.free()
    return bpy.data.objects.new(name, me)

def build_phone(name, screens):
    pivot = link(bpy.data.objects.new(name, None))
    SW, SH = 2.449, 5.3                                       # 屏幕, 与 1170 x 2532 截图相同形状
    W, H, D = SW + 0.2, SH + 0.2, 0.3
    me = bpy.data.meshes.new(name + "Body"); bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(W, D, H), verts=bm.verts)
    corner = [e for e in bm.edges if abs(e.verts[0].co.y - e.verts[1].co.y) > D * 0.5]
    bmesh.ops.bevel(bm, geom=corner, offset=0.42, segments=16, profile=0.5, affect="EDGES")
    for f in bm.faces:
        f.material_index = 0 if abs(f.normal.y) > 0.7 else 1; f.smooth = True
    bm.to_mesh(me); bm.free()
    body = link(bpy.data.objects.new(name + "Body", me), pivot)
    me.materials.append(GLASS); me.materials.append(GRAPHITE)
    bev = body.modifiers.new("Soft", "BEVEL"); bev.width = 0.05; bev.segments = 6
    bev.limit_method = "ANGLE"; bev.angle_limit = math.radians(40)
    scr = link(rounded_rect(name + "Screen", SW, SH, 0.33, -D / 2 - 0.004), pivot)
    m, swaps, fade = image_mat(name + "ScreenMat", screens)
    fade.default_value = 1.0
    scr.data.materials.append(m); scr.visible_shadow = False
    return {"pivot": pivot, "swaps": swaps}

# - - - - - 光脉冲环 - - - - - - - - - - - - -
class Pulse:
    def __init__(self, start, hexcol, center, r0=1.6, r1=6.0, dur=45, peak=1.0, strength=2.5):
        bpy.ops.mesh.primitive_torus_add(major_radius=r1, minor_radius=0.013, major_segments=160, minor_segments=8, rotation=(math.pi / 2, 0, 0))  # 完全大小, 线保持线细
        self.o = adopt(bpy.context.active_object, None); self.o.visible_shadow = False
        m, self.em, self.fade = glow_mat("Pulse", hexcol, strength)
        self.o.data.materials.append(m)
        self.start, self.center, self.r0, self.r1, self.dur, self.peak = start, center, r0, r1, dur, peak
    def update(self, f):
        p = (f - self.start) / self.dur
        if p < 0 or p > 1:
            self.fade.default_value = 0.0; self.o.scale = (0.001,) * 3; return
        s = lerp(self.r0, self.r1, eout(p)) / self.r1
        self.o.scale = (s, s, 1)
        self.o.location = self.center(f)
        self.fade.default_value = self.peak * min(1.0, p * 8) * (1 - p) ** 1.6

# - - - - - - - - - - - - - - - - -工作室:世界,灯光,相机,HUD -
def studio(width, height, lens=50, floor=False):
    r = scene.render
    r.resolution_x, r.resolution_y, r.resolution_percentage = width, height, 100
    r.fps = FPS
    scene.frame_start, scene.frame_end = 0, LENGTH - 1
    for eng in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
        try: r.engine = eng; break
        except Exception: pass
    ee = scene.eevee
    for attr, val in (("taa_render_samples", 16 if MODE == "test" else 64), ("use_raytracing", True),
                      ("use_shadows", True), ("shadow_ray_count", 2)):
        try: setattr(ee, attr, val)
        except Exception: pass
    scene.view_settings.view_transform = "Standard"; scene.view_settings.look = "None"
    r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGB"
    world = bpy.data.worlds.new("Black"); scene.world = world; world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = srgb("#000000")
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 1.0
    aim = link(bpy.data.objects.new("LightAim", None))
    def area(n, loc, size, power):
        l = bpy.data.lights.new(n, "AREA"); l.size = size; l.energy = power
        o = link(bpy.data.objects.new(n, l)); o.location = loc
        tt = o.constraints.new("TRACK_TO"); tt.target = aim; tt.track_axis = "TRACK_NEGATIVE_Z"; tt.up_axis = "UP_Y"
    area("Key", (-6, -7, 7), 7, 800); area("Rim", (7, 6, 6), 5, 650)
    area("Top", (0, -0.5, 11), 10, 500); area("Fill", (6, -8, 0), 6, 200)
    if floor:
        bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, -2.9))
        fl = bpy.context.active_object
        fl.data.materials.append(principled("Floor", srgb("#060607"), rough=0.16, coat=0.0))
    target = link(bpy.data.objects.new("Target", None))
    cd = bpy.data.cameras.new("Cam"); cd.lens = lens; cd.clip_start = 0.05
    cam = link(bpy.data.objects.new("Cam", cd))
    ct = cam.constraints.new("TRACK_TO"); ct.target = target; ct.track_axis = "TRACK_NEGATIVE_Z"; ct.up_axis = "UP_Y"
    scene.camera = cam
    glare()
    return cam, target

def glare():  # 光闪闪闪闪闪的柔软光芒 LED 光环( compositor " glare " 节点)
    try:
        r = scene.render; r.use_compositing = True
        tree = bpy.data.node_groups.new("Glow", "CompositorNodeTree")
        scene.compositing_node_group = tree
        tree.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
        rl = tree.nodes.new("CompositorNodeRLayers")
        g = tree.nodes.new("CompositorNodeGlare")
        out = tree.nodes.new("NodeGroupOutput")
        for key, val in (("Type", "Bloom"), ("Threshold", 1.2), ("Strength", 0.9), ("Size", 0.55), ("Saturation", 1.0), ("Quality", "Medium")):
            if key in g.inputs:
                try: g.inputs[key].default_value = val
                except Exception as e: print("glare input", key, e)
        tree.links.new(rl.outputs["Image"], g.inputs["Image"])
        tree.links.new(g.outputs["Image"], out.inputs[0])
        print("glare on")
    except Exception as e:
        print("glare skipped:", e)

class Hud:
    """Flat things fixed to the screen. Positions: x in frame widths, y in frame heights (0 = centre).
    Sizes: in S = the short side of the frame (height for 16:9, width for 9:16)."""
    D = 1.0
    def __init__(self, cam):
        self.cam = cam
        w, h = scene.render.resolution_x, scene.render.resolution_y
        span = self.D * 36.0 / cam.data.lens                  # 距离 D 时看到宽(或高度)
        self.fw, self.fh = (span, span * h / w) if w >= h else (span * w / h, span)
        self.S = min(self.fw, self.fh)
        self.items = []
        # 全屏黑色, 曾经从黑中淡化成黑黑黑黑黑
        bpy.ops.mesh.primitive_plane_add(size=1)
        fader = adopt(bpy.context.active_object, cam); fader.scale = (self.fw * 1.5, self.fh * 1.5, 1)
        fader.location = (0, 0, -self.D * 0.9)
        m, _, self.black = glow_mat("Fader", "#000000", 1.0); fader.data.materials.append(m)
        fader.visible_shadow = False
    def text(self, body, size, x, y, color=WHITE, bold=True, align="CENTER", a=0, b=LENGTH, rise=0.025):
        cu = bpy.data.curves.new("T", "FONT"); cu.body = body; cu.font = fonts["bold" if bold else "reg"]
        cu.size = size * self.S; cu.align_x = align; cu.align_y = "CENTER"; cu.space_line = 0.78
        o = link(bpy.data.objects.new("T", cu), self.cam); o.visible_shadow = False
        o.location = (x * self.fw, y * self.fh, -self.D)
        m, em, fade = glow_mat("TextMat", color); cu.materials.append(m)
        self.items.append({"o": o, "fade": fade, "base": o.location.copy(), "a": a, "b": b, "rise": rise * self.S, "pop": False})
        return self.items[-1]
    def logo(self, size, x, y, a=0, b=LENGTH):
        bpy.ops.mesh.primitive_plane_add(size=1)
        o = adopt(bpy.context.active_object, self.cam); o.scale = (size * self.S,) * 2 + (1,)
        o.location = (x * self.fw, y * self.fh, -self.D); o.visible_shadow = False
        m, _, fade = image_mat("LogoMat", [LOGO], use_alpha=True); o.data.materials.append(m)
        self.items.append({"o": o, "fade": fade, "base": o.location.copy(), "a": a, "b": b, "rise": 0.0, "pop": True, "size": size * self.S})
        return self.items[-1]
    def update(self, f):
        for it in self.items:
            v = window(f, it["a"], it["b"])
            it["fade"].default_value = v
            k = eout(prog(f, it["a"], it["a"] + 18))
            it["o"].location = it["base"] - type(it["base"])((0, it["rise"] * (1 - k), 0))
            if it["pop"]:
                s = it["size"] * lerp(0.86, 1.0, k); it["o"].scale = (s, s, 1)
    def end_card(self, a, tagline="Every dog says hello."):
        """Logo, name and line on black; positions measured in S so 16:9 and 9:16 look alike."""
        sy = self.S / self.fh
        self.logo(0.24, 0, 0.13 * sy, a=a, b=LENGTH + 99)
        self.text("Good Friend Dog", 0.105, 0, -0.10 * sy, a=a + 10, b=LENGTH + 99)
        self.text(tagline, 0.05, 0, -0.21 * sy, color=GREY, bold=False, a=a + 22, b=LENGTH + 99)
    def fades(self, f, fin=15, fout=14):
        self.black.default_value = max(1 - prog(f, 0, fin), prog(f, LENGTH - 1 - fout, LENGTH - 1))

TILT, REST = math.radians(6), math.radians(-24)

# =====================================================================================
# Ad 1 - "一个狗牌,四种模式" (16: 9)
# =====================================================================================
def ad_modes():
    cam, target = studio(1920, 1080, lens=50)
    hud = Hud(cam)
    tag = build_tag("Tag")
    MODES = [("Friend.", GREEN, "Tap tags. Make a friend."), ("Identity.", BLUE, "Who I am, in one tap."),
             ("Lost.", RED, "Every phone nearby helps."), ("Check-in.", YELLOW, "Every walk, remembered.")]
    B0, BEAT = 100, 60
    hud.text("One tag. Four modes.", 0.075, 0, -0.36, a=28, b=92)
    for k, (word, col, line) in enumerate(MODES):
        s = B0 + BEAT * k
        hud.text(word, 0.15, 0.06, 0.07, color=col, align="LEFT", a=s + 4, b=s + BEAT - 2)
        hud.text(line, 0.05, 0.062, -0.09, color=GREY, bold=False, align="LEFT", a=s + 10, b=s + BEAT - 2)
    hud.end_card(372)

    def tag_x(f):
        return lerp(0, -2.7, eio(prog(f, 76, 100)))
    pulses = []
    for k, (_, col, _) in enumerate(MODES):
        for d in (0, 14):
            pulses.append(Pulse(B0 + BEAT * k + d, col, lambda f: (tag_x(f), 0.8, 0.0), r0=1.7, r1=4.3, dur=50, peak=0.8))

    def update(f):
        p = tag["pivot"]
        spin = 2 * math.pi * (1 - eio(prog(f, 0, 56)))
        nudge = sum(0.22 * (-1) ** k * math.sin(math.pi * prog(f, B0 + BEAT * k, B0 + BEAT * k + 28)) for k in range(4))
        exit_t = eio(prog(f, 338, 372))
        p.rotation_euler = (TILT, 0, REST - spin + nudge + 0.06 * math.sin(f / 30 * 1.3) + 3 * exit_t)
        p.location = (tag_x(f), 0, lerp(-0.7, 0, eout(prog(f, 0, 60))) + 0.08 * math.sin(f / 30 * 1.7) + 7.5 * exit_t)
        # LED: 内演时绿色,然后每种模式的颜色(快速交叉淡出),最后绿色绿色绿色
        col = srgb(GREEN)
        for k, (_, c, _) in enumerate(MODES):
            s = B0 + BEAT * k
            if f >= s - 6: col = mixc(col, srgb(c), prog(f, s - 6, s + 2))
        flash = sum(4.0 * (1 - prog(f, B0 + BEAT * k, B0 + BEAT * k + 20)) * (f >= B0 + BEAT * k) for k in range(4))
        set_led(tag, col, 2.4 + flash, 1.0)
        for pu in pulses: pu.update(f)
        cam.location = (lerp(-1.3, 1.3, eio(f / (LENGTH - 1))), lerp(-19.5, -16.0, eio(f / (LENGTH - 1))), 1.1)
        target.location = (lerp(0, -0.9, eio(prog(f, 76, 100))) * (1 - exit_t), 0, 0.2)
        hud.update(f); hud.fades(f)
    return update, "Tag Modes (16x9)", 8.0, [0, 45, 115, 185, 250, 300, 360, 420]

# =====================================================================================
# AD 2 -"塔普,见面,朋友" (16: 9)
# =====================================================================================
def ad_tap():
    cam, target = studio(1920, 1080, lens=50)
    hud = Hud(cam)
    A, B = build_tag("TagA"), build_tag("TagB")
    phone = build_phone("Phone", [os.path.join(APP, "tap.png"), os.path.join(APP, "tap_found.png"),
                                  os.path.join(SHOTS, "07_friend_mochi.png")])
    TOUCH = 92
    hud.text("Two dogs meet.", 0.075, 0, -0.36, a=14, b=82)
    hud.text("Their tags say hello.", 0.075, 0, -0.36, a=104, b=178)
    hud.text("Tap.", 0.15, -0.40, 0.17, align="LEFT", a=222, b=348)
    hud.text("Meet.", 0.15, -0.40, 0.0, align="LEFT", a=252, b=348)
    hud.text("Friends.", 0.15, -0.40, -0.17, color=ORANGE, align="LEFT", a=300, b=348)
    hud.end_card(374)
    pulses = [Pulse(TOUCH + d, GREEN, lambda f: (0, 1.0, 0.0), r0=0.6, r1=7.5, dur=55, peak=1.0) for d in (0, 9, 18)]
    pulses += [Pulse(252 + d, GREEN, lambda f: (1.9, 1.2, 0.0), r0=2.0, r1=7.0, dur=55, peak=0.6) for d in (0, 12)]

    def update(f):
        # 两条狗牌滑翔 滑进去 拍进 散开 向两边走
        come = eout(prog(f, 0, 55)); touch = eio(prog(f, 66, TOUCH)); back = eout(prog(f, TOUCH, TOUCH + 24))
        leave = eio(prog(f, 176, 208))
        gap = lerp(lerp(lerp(9.5, 2.3, come), 1.6, touch), 1.95, back) + 9 * leave
        for t, sgn in ((A, -1), (B, 1)):
            p = t["pivot"]
            p.location = (sgn * gap, 0, 0.1 * math.sin(f / 30 * 1.6 + sgn) - 0.15)
            p.rotation_euler = (TILT, 0.06 * math.sin(f / 30 * 1.3 + sgn), -sgn * 0.38 + sgn * 0.5 * (1 - come))
            hit = 5.0 * (1 - prog(f, TOUCH, TOUCH + 26)) * (f >= TOUCH)
            set_led(t, srgb(GREEN), 2.4 + hit, 1.0)
        # 电话在电话中上升, 显示扫描, 匹配, 然后莫知的朋友页面
        ph = phone["pivot"]
        up = eout(prog(f, 192, 232)); down = eio(prog(f, 340, 372))
        ph.location = (1.9, -0.5, lerp(-8.5, -0.05, up) - 8.5 * down)
        ph.rotation_euler = (math.radians(4), 0, lerp(-0.45, -0.12, up) + 0.04 * math.sin(f / 30))
        phone["swaps"][0].default_value = eio(prog(f, 244, 254))
        phone["swaps"][1].default_value = eio(prog(f, 296, 308))
        for pu in pulses: pu.update(f)
        cam.location = (lerp(-0.8, 0.6, eio(f / (LENGTH - 1))), lerp(-18.5, -15.5, eio(prog(f, 0, 180))) - 1.0 * eio(prog(f, 180, 230)), 0.9)
        target.location = (0, 0, 0)
        hud.update(f); hud.fades(f)
    return update, "Tap to Meet (16x9)", 22.0, [0, 40, 92, 104, 150, 230, 270, 320, 400]

# =====================================================================================
# Ad 3 - “低模式”(9:16,用于电话和社会) 3 -
# =====================================================================================
def ad_lost():
    cam, target = studio(1080, 1920, lens=50)
    hud = Hud(cam)
    tag = build_tag("Tag")
    phone = build_phone("Phone", [os.path.join(SHOTS, "10_lost_mode.png"), os.path.join(APP, "lost_alert.png"),
                                  os.path.join(SHOTS, "12_live_map_friends.png")])
    RED_AT = 62
    hud.text("Lucky's gone.", 0.13, 0, 0.30, a=10, b=84)
    hud.text("Switch his tag\nto Lost.", 0.105, 0, -0.30, a=80, b=164)
    hud.text("Lost Mode, on.", 0.1, 0, 0.415, a=206, b=254)
    hud.text("Friends nearby\nare alerted.", 0.1, 0, 0.405, a=258, b=310)
    hud.text("Follow Lucky live.", 0.1, 0, 0.415, color=RED, a=314, b=364)
    hud.end_card(384)
    pulses = [Pulse(RED_AT + 28 * k, RED, lambda f: (0, 0.8, lerp(0.3, 9.0, eio(prog(f, 160, 196)))), r0=1.7, r1=5.2, dur=50, peak=0.9) for k in range(4)]
    pulses += [Pulse(212 + 34 * k, RED, lambda f: (0, 1.5, -0.6), r0=4.6, r1=9.5, dur=60, peak=0.35) for k in range(4)]

    def update(f):
        p = tag["pivot"]; out = eio(prog(f, 160, 196))
        p.location = (0, 0, lerp(-0.6, 0.3, eout(prog(f, 0, 50))) + 0.08 * math.sin(f / 30 * 1.7) + 9 * out)
        p.rotation_euler = (TILT, 0, REST + 0.5 * (1 - eout(prog(f, 0, 60))) + 0.07 * math.sin(f / 30 * 1.2) + 0.3 * math.sin(math.pi * prog(f, RED_AT, RED_AT + 26)))
        col = mixc(srgb(GREEN), srgb(RED), prog(f, RED_AT - 4, RED_AT + 4))
        beat = 0.5 + 0.5 * math.cos(2 * math.pi * max(0, f - RED_AT) / 28)   # 失去模式闪烁模式
        set_led(tag, col, 2.4 + (5.0 * beat if f >= RED_AT else 0) + 6.0 * (1 - prog(f, RED_AT, RED_AT + 18)) * (f >= RED_AT), 1.0)
        ph = phone["pivot"]; up = eout(prog(f, 166, 206)); down = eio(prog(f, 360, 386))
        ph.scale = (1.55,) * 3
        ph.location = (0, -0.4, lerp(-13, -0.75, up) - 13 * down)
        ph.rotation_euler = (math.radians(3), 0, lerp(0.35, 0.0, up) + 0.035 * math.sin(f / 30 * 0.9))
        phone["swaps"][0].default_value = eio(prog(f, 252, 262))
        phone["swaps"][1].default_value = eio(prog(f, 308, 318))
        for pu in pulses: pu.update(f)
        cam.location = (lerp(-0.6, 0.6, eio(f / (LENGTH - 1))), lerp(-19.0, -17.0, eio(f / (LENGTH - 1))), 0.4)
        target.location = (0, 0, 0)
        hud.update(f); hud.fades(f)
    return update, "Lost Mode (9x16)", 42.0, [0, 40, 70, 120, 200, 240, 285, 340, 410]

# =====================================================================================
# Ad 4 - “ 活地图” 及其快速过滤器( 16: 9, 12 s, 紧切)
# =====================================================================================
def ad_map():
    cam, target = studio(1920, 1080, lens=50)
    hud = Hud(cam)
    shots = ["map_0_lucky", "map_1_friends", "map_2_parks", "map_3_vets", "map_4_alerts", "map_5_alert_card"]
    phone = build_phone("Phone", [os.path.join(APP, s + ".png") for s in shots])
    PX = 2.0                                                  # 手机摆在画面中央偏右，文字放在左边
    # 每个过滤器一拍; 颜色 = 地图上过滤器针的颜色
    FILTERS = [("Friends", ORANGE, 162), ("Dog parks", "#34A853", 444), ("Vets", BLUE, 726), ("Lost alerts", RED, 1008)]
    B0, BEAT, CARD = 62, 34, 204                              # 第一次轻触、两次轻触之间的帧，以及走失卡片
    hud.text("Live map.", 0.15, -0.40, 0.08, align="LEFT", a=6, b=58)
    hud.text("Follow Lucky's walk, live.", 0.055, -0.40, -0.08, color=GREY, bold=False, align="LEFT", a=12, b=58)
    hud.text("One tap shows", 0.05, -0.40, 0.31, color=GREY, bold=False, align="LEFT", a=B0 - 6, b=CARD - 4)
    for k, (word, col, _) in enumerate(FILTERS):
        hud.text(word + ".", 0.115, -0.40, 0.17 - 0.145 * k, color=col, align="LEFT", a=B0 + BEAT * k + 4, b=CARD - 4)
    hud.text("Help find\nlost dogs nearby.", 0.11, -0.40, 0.02, align="LEFT", a=CARD + 4, b=268)
    hud.end_card(278)
    pulses = [Pulse(B0 + BEAT * k + 6, c, lambda f: (PX, 1.2, 0.0), r0=3.0, r1=4.8, dur=40, peak=0.45) for k, (_, c, _) in enumerate(FILTERS)]
    pulses.append(Pulse(CARD + 4, RED, lambda f: (PX, 1.2, 0.0), r0=3.0, r1=4.8, dur=40, peak=0.55))

    # 指针: 屏幕上软白点, 按下每个过滤按钮, 然后红色针
    SW, SH, D = 2.449, 5.3, 0.3                               # 屏幕大小和电话深度(如在建设-手机中)
    def on_screen(px, py):                                    # 将截图的像素坐标转换为手机屏幕上的点坐标
        return ((px / 1170 - 0.5) * SW, -D / 2 - 0.012, (0.5 - py / 2532) * SH)
    bpy.ops.mesh.primitive_circle_add(vertices=48, radius=0.15, fill_type="NGON", rotation=(math.pi / 2, 0, 0))
    dot = adopt(bpy.context.active_object, phone["pivot"]); dot.visible_shadow = False
    m, _, dot_fade = glow_mat("Touch", "#FFFFFF", 1.0); dot.data.materials.append(m)
    taps = [(B0 + BEAT * k, on_screen(x, 1860)) for k, (_, _, x) in enumerate(FILTERS)] + [(CARD - 4, on_screen(342, 1165))]

    def update(f):
        ph = phone["pivot"]
        up = eout(prog(f, 0, 30)); down = eio(prog(f, 262, 284))
        ph.location = (PX, -0.5, lerp(-8.5, -0.05, up) - 8.5 * down)
        ph.rotation_euler = (math.radians(4), 0, lerp(-0.5, -0.14, up) + 0.035 * math.sin(f / 30 * 0.9))
        # 屏幕: 每一个过滤器开关在开关刚开关后, 最后一个打开丢失的狗卡
        for k, sw in enumerate(phone["swaps"]):
            t0 = B0 + BEAT * k + 4 if k < 4 else CARD
            sw.default_value = eio(prog(f, t0, t0 + 5))
        a, s = 0.0, 1.0
        for t, pos in taps:
            if t - 9 <= f <= t + 10:
                dot.location = pos
                a = 0.6 * min(prog(f, t - 9, t - 3), 1 - prog(f, t + 3, t + 10))
                s = lerp(1.25, 0.8, eio(prog(f, t - 5, t))) + 0.5 * eout(prog(f, t, t + 10))
        dot_fade.default_value = a; dot.scale = (s, s, s)
        for pu in pulses: pu.update(f)
        cam.location = (lerp(-0.8, 0.8, eio(f / (LENGTH - 1))), lerp(-17.5, -15.8, eio(f / (LENGTH - 1))), 0.9)
        target.location = (0, 0, 0)
        hud.update(f); hud.fades(f)
    return update, "Live Map (16x9)", 56.0, [10, 40, 66, 100, 134, 170, 214, 250, 300, 340]

# - - - - - - - 构建,转换,编码 - - - - -
update, title, music_at, test_frames = {"modes": ad_modes, "tap": ad_tap, "lost": ad_lost, "map": ad_map}[AD]()

def on_frame(sc, depsgraph=None):
    update(sc.frame_current)
bpy.app.handlers.frame_change_pre.append(on_frame)

frames = test_frames if MODE == "test" else range(LENGTH)
t0 = time.time()
for i, f in enumerate(frames):
    path = os.path.join(FRAMES, "%04d.png" % f)
    if MODE == "full" and os.path.exists(path):
        continue                                             # 已经完成: 让已停止的音效使音效变为音效
    scene.frame_set(f)
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print("frame %d  (%d/%d, %.0f s)" % (f, i + 1, len(frames), time.time() - t0), flush=True)

if MODE == "full":
    # 将框架和音乐放入新场景的视频编辑时间表中,并保存 MP4。
    out_mp4 = os.path.join(PROJ, "Good Friend Dog - Blender Ad - " + title + ".mp4")
    w, h = scene.render.resolution_x, scene.render.resolution_y
    ed = bpy.data.scenes.new("Edit")
    ed.render.resolution_x, ed.render.resolution_y, ed.render.resolution_percentage = w, h, 100
    ed.render.fps = FPS
    ed.frame_start, ed.frame_end = 1, LENGTH
    ed.view_settings.view_transform = "Standard"
    se = ed.sequence_editor_create()
    strips = se.strips if hasattr(se, "strips") else se.sequences   # 以 Blender 4. 4+ 重新命名
    names = ["%04d.png" % f for f in range(LENGTH)]
    img = strips.new_image("frames", os.path.join(FRAMES, names[0]), channel=2, frame_start=1)
    for n in names[1:]: img.elements.append(n)
    snd = strips.new_sound("music", BGM, channel=1, frame_start=1 - int(music_at * FPS))
    # 保持15秒,然后音乐在音乐中和外消散,我只要15秒,我只要15秒,我只要15
    snd.frame_final_start, snd.frame_final_end = 1, LENGTH + 1
    for fr, vol in ((1, 0.0), (12, 1.0), (LENGTH - 40, 1.0), (LENGTH, 0.0)):
        snd.volume = vol; snd.keyframe_insert("volume", frame=fr)
    r = ed.render
    try: r.image_settings.media_type = "VIDEO"
    except Exception: pass
    r.image_settings.file_format = "FFMPEG"
    r.ffmpeg.format = "MPEG4"; r.ffmpeg.codec = "H264"
    r.ffmpeg.constant_rate_factor = "HIGH"; r.ffmpeg.ffmpeg_preset = "GOOD"
    r.ffmpeg.audio_codec = "AAC"; r.ffmpeg.audio_bitrate = 192; r.ffmpeg.audio_channels = "STEREO"
    r.ffmpeg.audio_mixrate = 48000
    r.filepath = out_mp4
    r.use_sequencer = True
    bpy.app.handlers.frame_change_pre.remove(on_frame)
    with bpy.context.temp_override(scene=ed):
        bpy.ops.render.render(animation=True, scene=ed.name)
    print("WROTE", out_mp4)
print("DONE", AD, MODE, "%.0f s" % (time.time() - t0))
