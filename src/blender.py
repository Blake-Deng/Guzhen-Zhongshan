"""Convert the local glTF model to a self-contained Blender 4.5 scene.

From the project root, run: python3.11 -m pip install 'bpy==4.5.*'
Then run: python3.11 src/blender.py
"""

import math
from pathlib import Path

import bpy
from mathutils import Vector


SOURCE = Path("灯都古镇.glb").resolve()
OUTPUT = SOURCE.with_suffix(".blend")


def ground(lon, lat, height=0.0):
    # Blender's glTF importer converts east/up/south to east/north/up.
    return Vector(((lon - 113.185) * 102800, (lat - 22.620) * 110750, height))


def collection(scene, name):
    group = bpy.data.collections.new(name)
    scene.collection.children.link(group)
    return group


def rig_object(group, data, location, target):
    ob = bpy.data.objects.new(data.name, data)
    group.objects.link(ob)
    ob.location = location
    ob.rotation_euler = (target - location).to_track_quat("-Z", "Y").to_euler()
    return ob


def setup_lighting(scene):
    group = collection(scene, "03 · 日光")
    scene.world = bpy.data.worlds.new("晴空 · 漫射天光")
    scene.world.use_nodes = True
    sky = next(n for n in scene.world.node_tree.nodes if n.type == "BACKGROUND")
    sky.inputs[0].default_value = (0.66, 0.79, 1.0, 1.0)
    sky.inputs[1].default_value = 0.56
    sun = bpy.data.lights.new("西南暖阳", "SUN")
    sun.color = (1.0, 0.84, 0.66)
    sun.energy = 3.65
    sun.angle = math.radians(2.5)
    rig_object(group, sun, Vector((-1800, -1400, 2350)), Vector((0, 0, 0)))


def camera(group, name, target, offset, lens):
    data = bpy.data.cameras.new(name)
    data.sensor_fit = "HORIZONTAL"
    data.sensor_width = 36
    data.lens = lens
    data.clip_start = 1.0
    data.clip_end = 80000
    data.display_size = 32
    return rig_object(group, data, target + Vector(offset), target)


def town_camera(scene, group, meshes):
    # The town is stretched north-south. Looking east places the river in
    # the foreground and fits the entire model along the long image axis.
    low = [math.inf] * 3
    high = [-math.inf] * 3
    for obj in meshes:
        world = obj.matrix_world
        for corner in obj.bound_box:
            pt = world @ Vector(corner)
            for i in range(3):
                low[i] = min(low[i], pt[i])
                high[i] = max(high[i], pt[i])
    centre = (Vector(low) + Vector(high)) * 0.5
    extent = Vector(high) - Vector(low)
    distance = max(20000, 1.5 * extent.length)
    offset = Vector((-1, 0, 1.12)).normalized() * distance
    cam = camera(group, "02 · 全镇鸟瞰", centre, offset, 45)
    cam.data.type = "ORTHO"
    aspect = scene.render.resolution_x / scene.render.resolution_y
    height = extent.y
    depth = (extent.x * offset.z - extent.z * offset.x) / distance
    cam.data.ortho_scale = 1.085 * max(height, depth * aspect)
    cam.data.clip_end = max(cam.data.clip_end, 2 * distance)
    return cam


def setup_views(scene, meshes):
    group = collection(scene, "02 · 八个机位")
    focus = ground(113.1872, 22.6112, 50)
    core = camera(group, "01 · 灯都核心区", focus, (1280, -3890, 3290), 40)
    town = town_camera(scene, group, meshes)
    tower = ground(113.198059, 22.603012, 143)
    near = camera(group, "03 · 利和中心", tower, (-478, -653, 232), 42)
    villa = camera(group, "04 · 灯都华庭临水别墅", Vector((278, -1043, 5.55)), (-29, -14, 2.8), 31)
    islands = camera(group, "05 · 灯都华庭水岸全景", Vector((292, -1017, 0)), (89, -316, 203), 23)
    fudu = camera(group, "06 · 曹二富都花园", Vector((1352, 2096, 22)), (-185, -471, 386), 31)
    north = camera(group, "07 · 大信北侧住宅", Vector((1700, 2926, 37)), (170, -355, 194), 30)
    village = camera(group, "08 · 海洲沿河民居", Vector((-1307, 5875, 5)), (128, -149, 102), 29)
    cameras = (core, town, near, villa, islands, fudu, north, village)
    scene.frame_start = 1
    scene.frame_end = len(cameras)
    for frame, cam in enumerate(cameras, start=1):
        scene.timeline_markers.new(cam.name, frame=frame).camera = cam
    scene.frame_set(1)
    scene.camera = core

    # Open in an ordinary navigable perspective view, with the render
    # cameras separately available through the timeline and Numpad 0.
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type != "VIEW_3D":
                continue
            space = area.spaces.active
            space.clip_start = 1.0
            space.clip_end = 80000
            space.lens = 50
            space.camera = core
            space.region_3d.view_perspective = "PERSP"
            space.region_3d.view_rotation = core.rotation_euler.to_quaternion()
            space.region_3d.view_location = focus
            space.region_3d.view_distance = 3250
            space.overlay.show_floor = False
            space.overlay.show_axis_x = False
            space.overlay.show_axis_y = False
            space.overlay.show_cursor = False
            space.overlay.show_relationship_lines = False
            space.overlay.show_extras = False
            # Material preview keeps the exported UV maps and vertex colors.
            space.shading.type = "MATERIAL"
            space.shading.use_scene_lights = False
            space.shading.use_scene_world = False
            space.shading.studiolight_intensity = 1.05


def convert():
    if not SOURCE.is_file():
        raise FileNotFoundError(f"请在含有 {SOURCE.name} 的工程目录运行此脚本")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = "中山 · 灯都古镇"
    scene["支路估绘"] = "仅供浏览，不可导航。参考 SinoLC-1, Li et al. (2023), CC BY 4.0, https://doi.org/10.5281/zenodo.7709281"
    scene["地理数据"] = "© OpenStreetMap contributors, Overture Maps Foundation (ODbL 1.0). Contains modified Copernicus Sentinel data (2026). See SOURCES.md."
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.length_unit = "METERS"
    scene.unit_settings.scale_length = 1
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 4
    scene.render.resolution_x = 1920
    scene.render.resolution_y = 1080
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - High Contrast"
    model = collection(scene, "01 · 古镇模型")
    bpy.context.view_layer.active_layer_collection = (
        bpy.context.view_layer.layer_collection.children[model.name]
    )
    bpy.ops.import_scene.gltf(filepath=str(SOURCE), import_pack_images=True)
    bpy.context.view_layer.update()
    meshes = [obj for obj in scene.objects if obj.type == "MESH"]
    for ob in meshes:
        if ob.name.startswith('支路估绘') or ob.name in {'地块','水岸','西江与河涌','路缘','道路','车道线','钢轨'}:
            ob.visible_shadow = False
    if not meshes:
        raise RuntimeError("GLB 中没有可用的网格")
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = None
    setup_lighting(scene)
    setup_views(scene, meshes)
    bpy.data.texts.new("使用说明").write(
        "灯都古镇 · 中山市古镇镇\n\n"
        "打开后可自由旋转、缩放和平移。视口使用材质预览，首次加载需编译着色器。\n"
        "按小键盘 0 进入相机视图，再用左右方向键切换时间轴上的八个机位。\n"
        "第 1 帧看核心区，第 2 帧看全镇（北在左侧），第 3 帧看利和中心。\n"
        "第 4、5 帧分别看灯都华庭临水别墅和水岸全景。第 6 至 8 帧看富都花园、大信北侧住宅、海洲沿河民居。\n"
        "按 F12 渲染当前机位。场景使用 Cycles 和独立日光，颜色与材质预览略有差异。\n\n"
        "场景以米为单位，X 朝东，Y 朝北，Z 向上。参考原点为东经 113.185°、北纬 22.620°。\n"
        "本模型供空间浏览，部分建筑高度、立面和地标细节经过估算或简化。\n"
        "数据来源与使用说明见工程随附文档。\n"
    )
    bpy.ops.file.pack_all()
    bpy.context.preferences.filepaths.save_version = 0
    result = bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUT), compress=True)
    if "FINISHED" not in result:
        raise RuntimeError("Blender 文件写入失败")
    print(f"{OUTPUT}  ·  {len(meshes)} 个网格对象  ·  {len(bpy.data.materials)} 种材质")


if __name__ == "__main__":
    convert()
