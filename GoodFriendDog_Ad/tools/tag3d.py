# Good Friend Dog 狗牌:模型+工作室为广告(Blender 5, Cypels)提供产品。
# 运行 : : : : : : :  blender.exe - - - P工具/tag3d.py - --unt文件夹>[测试,全部]
# 写透明PNG(有软地板阴影): spin_ 000.spin_ 119, 模式_ 朋友/ 身份/ 丢失/ checkin。
#
# - - - - - 初学者指南 - - - - - - - - - - - - - -
# 运行程序的程序: Blender (免费 3D 软件), 使用其内置
#   Python. "-b" = 在背景中运行,没有窗口, "-P" =运行此
#   Python 文件。 所有的"..."之后的东西 都传递到这个脚本上 :
#     保存图片的文件夹 < $[Out]
#     测试 2 快速测试图片( 默认)
#     只对 4 色模式静态
#     + 120 框架旋转
# 其作用是:用简单的形状用3D立体构建狗狗牌,设置,
#   摄影棚(灯光、地板、照相机)和制片厂(摄影机)。
#   广告片中然后使用巴布亚新几内亚框架。
#
# 主要想法:
# - bpy = "Blender Python": 控制 Blender 的模块。
#   bpy.data =文件内的一切(对象、材料、灯光...)。
#   bpy.ops = “操作员”:与Blender菜单/按钮的动作相同。
# - bmesh = 用于编辑3D模型的点/边缘/面的工具。
# - 材料 = 表面是由(彩色、亮光、金属...)组成的。
#   材料建于“节点”:小盒子连接在一起,
#   与Blender的 Shader 编辑器相同。
# - 循环=Blender现实(光追踪)的制造者。
# - 缩进(线起点的空格)是Python语法的一部分:
#   缩写线线在“def”、“for”、“for”、“if”下 属于该区块。
# - "#"开始评论; Python 忽略了其他的线条。
#
# 装入脚本所需的 Python 模块( 数学、 文件路径等 )。
import bpy, bmesh, math, os, sys

# 在“ -”之后读取命令行选项。
# 输出=输出文件夹( 默认: 资产/ tag3d 与此项目相邻)。
# MODE = “ 测试”、“ 模式” 或“ 全部”。
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = argv[0] if argv else os.path.join(os.path.dirname(__file__), "..", "assets", "tag3d")
MODE = argv[1] if len(argv) > 1 else "test"
os.makedirs(OUT, exist_ok=True)

# ---------- 清空场景 ----------
# 从一个完全空的 Blender 文件( 没有默认立方体或灯) 开始,
# 所以结果每次都是一样的。
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# srgb(h): 将“ # 34C759” 等网络颜色转换为颜色编号
# 布莱德会期待。 为什么: 布莱德会用“ 线性” 光线工作, 而网络颜色则用
# 系指 "sRGB" (屏幕调整后为屏幕)不作这种转换,
# 颜色看起来太苍白。 输出 : (红色、 绿色、 蓝色、 阿尔法) 0. 1. 1。
def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1.0,)

# 原则(...) : 制定标准材料 ("原则的BSDF"是
# 输入:底色、金属(0=非), 焦 =, 焦 =
# 金属,1=金属,1=金属,粗体(0=镜光,1=毛垫),外套(清晰)
# 浮华的顶层层, 类似清漆。 输出: 新材料。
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

# 狗牌上有三个材料: 白陶瓷脸、刷牙金属侧面,
# 和环绕着圆环的闪亮的黑环,上有一个圆环的圆环, LED.
CERAMIC = principled("Ceramic", srgb("#EDEDEB"), rough=0.3, coat=0.4)
ALU = principled("Aluminium", srgb("#C9CCD1"), metallic=1.0, rough=0.22)
BEZEL = principled("Bezel", srgb("#2A2C30"), rough=0.12, coat=1.0)

# LED:纯排放,每发颜色变化
# “排放”=表面自发光(光)释放
# 清除后,排放节点与材料输出连接。
# “ 它们是” 保留下来, 设置为_ led () 以后可以更改颜色。
LED = bpy.data.materials.new("LED")
LED.use_nodes = True
nt = LED.node_tree
nt.nodes.clear()
em = nt.nodes.new("ShaderNodeEmission")
em.inputs["Strength"].default_value = 5.0
out = nt.nodes.new("ShaderNodeOutputMaterial")
nt.links.new(em.outputs[0], out.inputs[0])

# 光光:光来自 LED 围绕它加注白色面孔(透明+排放, 辐射倾卸)
# 节点链条:盘片上的位置 - > 球状梯度( 极中, 极中)
# 电子
# 光亮被添加到一个全可见通表面, 所以只有彩色
# 白色脸庞上方的光亮显示,最强烈靠近 LED.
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

# 设定值(_L), 时间轴: 更改 LED 以白的、的、的、的、的、的、的、的、的、
# e.g绿色为朋友模式,红色为迷失模式,在每张照片之前。
def set_led(hexcol, strength=5.0):
    c = srgb(hexcol)
    em.inputs["Color"].default_value = c
    em.inputs["Strength"].default_value = strength
    hem.inputs["Color"].default_value = c

# - - - - - - 狗牌 (1 单位 = 1 mm; 面朝 - Y) -- -- -- -- -- -- --
# pivot = 隐形的“空”对象。每个狗牌部分都附在后面
# 转动主轴 将整个狗牌同时旋转 转动
# “ 链接” 将对象添加到现场 - 否则它存在, 但没有显示。
pivot = bpy.data.objects.new("TagPivot", None)
scene.collection.objects.link(pivot)

# 链接(obj):在现场添加obj并将其附加到对角。返回 obj。
def link(obj):
    scene.collection.objects.link(obj)
    obj.parent = pivot
    return obj

# 圆正方,0.8 mm 厚
# 步数: 立方体, 平平地, 绕着4个角, 并有一个大
# 双向/背面材料 0
# 和侧边材料1(铝),然后加上“Bevel”
# 使剩下的锋利边缘稍稍柔软 来 来 来 来 来 来 来 来 来 来 来
me = bpy.data.meshes.new("Body")
bm = bmesh.new()
bmesh.ops.create_cube(bm, size=1.0)
bmesh.ops.scale(bm, vec=(3.0, 0.66, 3.0), verts=bm.verts)
corner_edges = [e for e in bm.edges if abs(e.verts[0].co.y - e.verts[1].co.y) > 0.5]
bmesh.ops.bevel(bm, geom=corner_edges, offset=0.8, segments=18, profile=0.5, affect="EDGES")
for f in bm.faces:
    f.material_index = 0 if abs(f.normal.y) > 0.7 else 1  # 前前/后白、侧铝
    f.smooth = True
bm.to_mesh(me); bm.free()
body = link(bpy.data.objects.new("Body", me))
me.materials.append(CERAMIC); me.materials.append(ALU)
bev = body.modifiers.new("Soft edges", "BEVEL")
bev.width = 0.2; bev.segments = 10; bev.limit_method = "ANGLE"; bev.angle_limit = math.radians(40)
bev.harden_normals = True

# 为何需要通过:::::::: bpy.ops “ 添加” 命令将新对象插入“ ”“ 添加” 命令“ 添加” 命令“ 添加” 命令
# 当前收藏当前自动收藏; 我们从那里删除它并重新链接它
# 我们自己的方式, 附属于枢纽。
def adopt(o):  # 在狗牌角下移动新添加的原始
    for c in list(o.users_collection): c.objects.unlink(o)
    return link(o)

# 圆柱体(...) : 添加一个平面盘状圆柱体( 弧度 r, 厚度)
# 深处躺在狗牌前方的面部 和材料垫子
# 向镜头前旋转90度 光滑的阴影隐藏着方块 光滑的阴影隐藏着面孔
def cylinder(name, r, depth, y, mat, verts=64):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=(0, y, 0), rotation=(math.pi / 2, 0, 0))
    o = adopt(bpy.context.active_object); o.name = name
    o.data.materials.append(mat)
    for p in o.data.polygons: p.use_smooth = True
    return o

# 黑贝泽环 和小一点的 LED 就坐在前面的旁边,
cylinder("Bezel", 0.40, 0.05, -0.335, BEZEL)
cylinder("LED", 0.30, 0.05, -0.348, LED)

# 脸部光盘
bpy.ops.mesh.primitive_circle_add(vertices=64, radius=1.25, fill_type="NGON", location=(0, -0.3315, 0), rotation=(math.pi / 2, 0, 0))
halo = adopt(bpy.context.active_object); halo.name = "Halo"; halo.data.materials.append(HALO)

# 上方的圆圈 + 键盘穿过它(环面是相机,像产品照片一样),我看看
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 1.55))
lug = adopt(bpy.context.active_object)
lug.scale = (0.75, 0.42, 0.5); lug.data.materials.append(ALU)
lb = lug.modifiers.new("Round", "BEVEL"); lb.width = 0.12; lb.segments = 6
for p in lug.data.polygons: p.use_smooth = True
bpy.ops.mesh.primitive_torus_add(major_radius=0.5, minor_radius=0.08, major_segments=64, minor_segments=16, location=(0, 0, 2.1), rotation=(math.pi / 2, 0, 0))
ring = adopt(bpy.context.active_object)
ring.data.materials.append(ALU)
for p in ring.data.polygons: p.use_smooth = True

# - - - - - - - - - - - - - - - - - - 地板阴影 (影子捕捉者) - -
# 图片中除
# 阴暗的阴影在它上落下。因此,巴布亚新几内亚是透明的,但仍然有一个
# 软阴影,可以放置在电影中的任何背景。
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, -2.6))
floor = bpy.context.active_object
floor.is_shadow_catcher = True

# - - - - - - - - - - - -灯光:软的大型工作室盒 - - - -软的
# 区域(...) : 添加矩形“ 区域” 光( 如工作室软箱)。
# 大尺寸=较轻光;电源=亮度(湿度)。
# 缩 TRACK_TO 限制使光线总是指向标记。
# 古老的光照光: 键=主要光, 轮环 = 从后面到外框
# 边缘, 顶端 = 上方( 投在地板阴影上), 填充 = 微光
# 使黑暗面柔软,我...,
def area(name, loc, size, power, shadow=False):
    l = bpy.data.lights.new(name, "AREA"); l.size = size; l.energy = power
    if hasattr(l, "use_shadow"): l.use_shadow = shadow  # 仅上方框绘制下方阴影
    o = bpy.data.objects.new(name, l); scene.collection.objects.link(o); o.location = loc
    tt = o.constraints.new("TRACK_TO"); tt.target = pivot; tt.track_axis = "TRACK_NEGATIVE_Z"; tt.up_axis = "UP_Y"
    return o
area("Key", (-6, -7, 7), 7, 800)
area("Rim", (7, 6, 6), 5, 650)
area("Top", (0, -0.5, 11), 10, 700, shadow=True)
area("Fill", (6, -8, 0), 6, 200)

# 暗白世界增加了温柔的光芒
# 每个方向,就像摄影棚的白色墙壁,我...,我...,我...,我...,我...
world = bpy.data.worlds.new("Studio"); scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (1, 1, 1, 1)
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.22

# - - - - - - - - - - 摄像头 - - - -
# 85毫米镜头(经典产品/光镜,略微扭曲),
# 目标在一个看不见的"绿宝石" 来
# 指向狗牌中心附近。
target = bpy.data.objects.new("Target", None); scene.collection.objects.link(target); target.location = (0, 0, -0.15)
cam_data = bpy.data.cameras.new("Cam"); cam_data.lens = 85
cam = bpy.data.objects.new("Cam", cam_data); scene.collection.objects.link(cam)
cam.location = (0, -15, 2.6)
ct = cam.constraints.new("TRACK_TO"); ct.target = target; ct.track_axis = "TRACK_NEGATIVE_Z"; ct.up_axis = "UP_Y"
scene.camera = cam

# -- -- -- -- 转换设置 -- -- -- -- -- -- -- -- -- -- -- -- --
# 透明地(RGBA, 透明胶片) 1000 x 1000 px 平方公尺的PNGs (RGBA)。
# “ 沙德” 视图 = 颜色没有改变, 所以它们与应用程序相符。
# 样本=每像素有多少光线:更多=更清洁但更慢
# 耐水性会去除剩下的谷物 玉米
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
r.use_persistent_data = True  # 将 GPU 的场景保留在框架之间( 并不是重建每个框架)
# 试 / excuse = "请输入此选项;如果它造成错误,请做除此以外部分
# 使用是因为并非每个计算机都有相同的
# 图形卡特性。
try:
    scene.cycles.denoiser = "OPTIX"  # RTX卡而非CPU上的黑白
except Exception:
    if hasattr(scene.cycles, "denoising_use_gpu"):
        scene.cycles.denoising_use_gpu = True
# 使用图形卡( 图形卡) 来转换 - 比 CPU 更快。
# 尝试 NVIDIA OptiX 先试, 然后 CUDA; 仅打开匹配设备。
# 如果两者都行不通,Blender默默地留在CPU上。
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

# shot( path): 将一张图片变为一张图片, 并将其保存到路径。
# 在“ all” 模式中, 已经存在的图片会被跳过, 所以很长的时间
# 停止的变体可以重新启动, 并保持它离开的状态。
def shot(path):
    if MODE == "all" and os.path.exists(path):
        return  # 已经完成 ( 停止后 继续)
    r.filepath = path
    bpy.ops.render.render(write_still=True)

# ef(p): 输入 p0至1(旋转的距离),输出也
# 0到1但开始缓慢, 加速,然后减速在最后,
# 让旋转看起来更自然。
def ease(p):  # 插入(立中)
    return 4 * p * p * p if p < 0.5 else 1 - (-2 * p + 2) ** 3 / 2

# 角度: TILT 将标记向后倾斜6度; REST 将标记向后倾斜24度
# 弧度将度转换为
# 单位 Blender 用于旋转。
TILT = math.radians(6)
REST = math.radians(-24)  # 3/4 休息角度

# 颜色模式, 来自应用程序的 TagScreen : 朋友绿色、 身份蓝色、 丢失红色、 报到黄色绿色、 身份蓝色、 丢失
MODES = [("friend", "#34C759"), ("identity", "#0A84FF"), ("lost", "#FF3B30"), ("checkin", "#FFCC00")]

# - - - - - - - - - 使图片 - - - - - -
# 模式:仅前视图和侧视图,以快速检查外观。
if MODE == "test":
    set_led("#34C759")
    pivot.rotation_euler = (TILT, 0, REST)
    shot(os.path.join(OUT, "test_front.png"))
    pivot.rotation_euler = (TILT, 0, REST + math.radians(110))
    shot(os.path.join(OUT, "test_side.png"))
else:
    # 软 LED 蓝色是蓝色的,红色是红色的红色的蓝色是蓝色的红色的红色是红色的红色的蓝色是蓝色的红色的红色是红色的
    # (仍为每个模式一个,全部来自同一个休息角度;),
    #  模式停止后“ 模式” 模式停止, “ 所有” 模式继续旋转 )
    for name, col in MODES:
        set_led(col, 2.2)
        pivot.rotation_euler = (TILT, 0, REST)
        shot(os.path.join(OUT, "mode_" + name + ".png"))
    if MODE == "modes":
        print("DONE", MODE); sys.exit(0)
    set_led("#34C759")
    N = 120  # 30英尺时4秒 完全转弯 向休息角
    # 每个框架: 将标记再向前移一点( 一个完整的360度转)
    # 以休息角度结束,升至0.12 mm和, 以休息角度结束),升至0.12 mm和,
    # 向后向下向下(正弦曲线),它似乎浮起来。文件编号
    # 旋转_ 000... 旋转_ 119 (% 03d = 3位数, 首字母为零)。
    for i in range(N):
        p = ease(i / (N - 1))
        pivot.rotation_euler = (TILT, 0, REST - 2 * math.pi + 2 * math.pi * p)
        pivot.location.z = 0.12 * math.sin(math.pi * i / (N - 1))
        shot(os.path.join(OUT, "spin_%03d.png" % i))
print("DONE", MODE)
