# 灯都古镇 · 中山 3D

用真实路网、镇界和 17,518 个建筑轮廓搭建的三维概念模型。可从利和中心沿灯饰商圈飞到星光联盟、灯都生态湿地公园，也可切换到全镇，沿河道查看海洲片区。

![核心区三维模型](data/备用视图/1.jpg)

## 直接查看

- 下载 [dist/index.html](dist/index.html) 后用 Chrome、Edge 或 Safari 打开。约 3.5 MB，已包含场景、脚本、贴图和三张备用图，无需服务器、地图密钥或网络请求。没有 WebGL 2 的设备会显示备用图。
- [Blender 工程](灯都古镇.blend) 已打包材质。推荐 Blender 4.5 或更新版本，在相机视图下切换时间轴第 1、2、3 帧，分别查看核心区、全镇和利和中心。
- [通用 GLB](灯都古镇.glb) 按米建模，可导入 Blender 等三维软件。14 个地标与幸福华庭单独命名，普通建筑按街区分组。地表、绿化、道路、铁路和水系可以独立编辑。
- [全镇鸟瞰](data/备用视图/2.jpg) · [利和中心近景](data/备用视图/3.jpg) · [政府标准地图原图，粤TS（2023）第013号](https://www.zs.gov.cn/attachment/0/490/490779/2359940.jpg)

单指拖动旋转，双指缩放或平移。桌面端用左键旋转、右键平移、滚轮缩放。搜索地标或道路、点击标注可跳转到近景。按 H 切换纯净视图，按 Esc 退出自动漫游。

## 在 Codex Cloud 中接着改

在手机 ChatGPT 的 Codex 中选择 Cloud，使用默认环境，选择或让 Codex 克隆本仓库。建议保留同一个云端任务来继续修改。可直接发以下指令。

> 请打开 https://github.com/Blake-Deng/Guzhen-Zhongshan 的 main 分支，阅读 README.md 和 SOURCES.md，运行 npm start，提供 4173 端口的私有 HTTP 预览，确认能切换日景和夜景。先保留当前建模版本，等我指定要改的地方。每次修改后请重新构建并测试手机竖屏。

如果没有自动出现预览入口，在任务的 HTTP Previews 中添加端口 4173。已有预览文件可以直接启动，修改代码后再安装依赖并构建。服务仅提供 dist 目录中的文件。

## 本地及云端构建

需要 Node.js 22 和 Python 3。安装、构建与预览命令如下。

```sh
npm ci
npm run build
npm start
```

- `npm run web` 只刷新浏览版及 dist/index.html。完整构建还会生成 GLB 并运行 glTF Validator，将报告写到 work/validation.json。
- 如需同步生成 Blender 工程，使用独立 Python 3.11 环境安装 `bpy==4.5.17`，再运行 `python src/blender.py`。Blender 工程和预览图是独立文件，修改网页后需按需重新导出。
- `src/places.js` 定义地标体块、屋顶和灯带，`src/model.js` 生成普通建筑和分层网格，`src/viewer.js` 控制镜头、地标、日夜与漫游，`src/template.html` 管理交互布局。
- `data/model.json` 是可直接构建的米制场景数据。经纬度换算为 X = (经度 − 113.185) × 102800，Z = (22.620 − 纬度) × 110750。经纬度版图层及估高另存于 data。
- `src/prepare.py` 记录最初的地图预处理方法。它依赖独立的本地原始切片（work 目录下的 town.osm、south.osm、cmab.geojson、overture.geojson、esa.tif）和 numpy、shapely、rasterio。仓库已含预处理成果，日常构建无需这一步。

## 精度与署名

建筑高度以模型估计为主。地标外观、住宅排布、树木位置、夜间照明和列车为示意，平面地表未还原地形和全部桥梁高差。图层年份不同，可能存在偏移、粘连或缺失。仅供空间浏览与建模研究。

© OpenStreetMap contributors · Overture Maps Foundation（ODbL 1.0）。包含 East Asian Buildings、Zhang 等 CMAB 与 ESA WorldCover 2021 v200 的处理成果（CC BY 4.0）。详见 [数据来源、局限与许可](SOURCES.md) 及 [第三方代码许可](THIRDPARTY.txt)。
