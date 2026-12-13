# 灯都古镇 · 数据来源与建模说明

模型覆盖广东省中山市古镇镇的古镇、曹步、海洲片区，供浏览城镇布局、比较街区尺度和继续建模。依据 OpenStreetMap 镇界，在本地平面上计算的范围约 **51.85 平方千米**。[古镇镇政府简介](https://www.zs.gov.cn/gzz/gzgk/gzjj/)公布的辖区总面积为 **52.2 平方千米**。两者的边界来源和面积计算方法可能有差异。模型不能用于确权、工程测量或导航。

## 地图与地理数据

| 来源及许可 | 在模型中的使用方式 |
| --- | --- |
| [中山市自然资源局发布的 2023 版标准地图](https://www.zs.gov.cn/zrzyj/tpxw/content/post_2359940.html)，附件 [24 古镇镇](https://www.zs.gov.cn/attachment/0/490/490779/2359940.jpg) | 原图见左侧链接，用来对照镇域、交通、水系和地名。按发布页要求，使用原图须标注审图号 **粤TS（2023）第013号**。该号仅对应政府原图，不能作为本三维模型的审图号。 |
| © OpenStreetMap contributors，详见[版权说明](https://www.openstreetmap.org/copyright)与 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) | [主区下载](https://api.openstreetmap.org/api/0.6/map?bbox=113.140,22.580,113.240,22.708)及[南部补取](https://api.openstreetmap.org/api/0.6/map?bbox=113.146,22.555,113.225,22.581)按要素编号合并，再用[关系 5668294](https://www.openstreetmap.org/relation/5668294)拼合镇界并裁切。采用道路、水系、绿地、运动场、用地、城际铁路和 487 个建筑轮廓。链接会返回更新后的数据。 |
| © OpenStreetMap contributors, Overture Maps Foundation。[Buildings 2026-11-18.0](https://stac.overturemaps.org/2026-11-18.0/buildings/building/collection.json)，[署名及许可](https://docs.overturemaps.org/attribution/)为 ODbL 1.0 | 局部读取分片 00377。跳过其中来自 OSM 的重复记录，扣除既有建筑、道路与铁路缓冲区、水面及幸福华庭预留区，剔除狭小碎片并简化轮廓，保留 16,357 个面。所取区域的记录没有高度或层数。 |
| Qian Shi 等，[East Asian Buildings](https://doi.org/10.5281/zenodo.8174931)，2023，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 经 Overture 引入的东亚建筑轮廓。相邻屋顶可能连成一片，大型建筑也可能被识别为多个面。 |
| Yecheng Zhang、Huimin Zhao、Ying Long，[CMAB 第 7 版](https://doi.org/10.6084/m9.figshare.27992417.v7)，2025，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，另见[数据论文](https://doi.org/10.1038/s41597-025-04730-5) | 主要用于匹配楼高。在 OSM 与 Overture 留空处，另取距已有建筑超过 2 米、面积至少 120 平方米且避开道路等保留区的 674 个面。数据年份、轮廓错位和楼群合并都会影响高度匹配。 |
| Daniele Zanaga 等，[ESA WorldCover 10 m 2021 v200](https://doi.org/10.5281/zenodo.7254221)，2022，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 从 [N21E111 图幅](https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N21E111_Map.tif)裁取古镇周边。对林木、草地、农田、湿地与水体分类做平滑和矢量化，补入与已有水面不相交的小型水塘。10 米像元不能定位单棵树或精确岸线。 |

© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. [产品使用说明](https://esa-worldcover.org/en/data-access)

## 怎样理解模型数字

[建筑轮廓](data/建筑轮廓.geojson)共有 **17,518 个面**，其中 17,504 个按高度拉伸，14 个地标单独建模。轮廓裁切会拆分原始要素，因此不能把面数当作实有楼栋数。另建的幸福华庭 17 栋住宅不计入此数。[楼高估计](data/楼高估计.json)的每一行与轮廓文件中的同序要素配对，原始编号可能重复。

| 高度标记 | 轮廓数 | 含义 |
| --- | ---: | --- |
| `sample` | 16,081 | 从面内代表点查找最近的 CMAB 建筑面，距离不超过 7 米时取其高度。邻近楼栋可能共用一个估计值。 |
| `typical` | 1,423 | 匹配距离过远或公寓、办公楼估值偏低时，根据面积、类型及固定随机种子选取示意高度。 |
| `design` | 13 | 为地标设定的造型参数。裙楼、塔楼、天窗等部件可有独立高度。 |
| `reported` | 1 | 利和中心主塔使用公开资料的 305 米。 |

普通建筑主体高度限在 3.4 至 130 米。[模型数据](data/model.json)还包含 1,785 段道路线、134 个水面、约 4.96 千米城际铁路及 40,661 个基础植树点。道路按等级估宽，树木按绿地和道路分布生成，另有地标装饰树。高架桥墩、门窗、屋顶、材质和夜景灯带都经过艺术化处理。

地理文件采用 WGS84 经纬度。网页和 GLB 以东经 113.185°、北纬 22.620° 为原点，单位为米，X 轴正向朝东，Y 轴朝上，Z 轴朝南。经纬度每度分别近似换算为 102,800 米和 110,750 米。地面按平面处理。详见[数据处理脚本](src/prepare.py)和[几何生成脚本](src/model.js)。

## 地标参照

- **利和中心**。依据[中山市市场监督管理局的项目介绍](https://www.zs.gov.cn/zszjj/gkmlpt/content/2/2526/post_2526248.html)确定主塔高度。塔冠、玻璃幕墙、裙房轮廓和相邻楼体采用简化设计。
- **利和幸福华庭**。[项目资料的建筑高度条目](https://www.sohu.com/a/326972051_100021790)列出 1 至 7 幢高 168 米，8 至 17 幢高 71.65 或 87.4 米。参考 [Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9)观察楼群布局，按两排近似布置，北排分为 4＋3 栋，南排分为 3＋2＋2＋3 栋。南排两档高度的逐栋分配为示意。影像署名为 Esri、Vantor、Earthstar Geographics、GIS User Community。模型未嵌入影像。
- **华艺广场**。参考[中山市文广旅局介绍](https://www.zs.gov.cn/zjzs/lygg/zssj/content/post_2118179.html)及[买购网项目介绍](https://www.maigoo.com/citiao/1280050.html)。模型采用约 52 米的裙楼和 198 米的塔楼，二者均以地面为基准。轮廓表中的 53 米仅为造型参数。
- **会展中心及灯饰卖场**。[第 26 届古镇灯博会展后报告第 37 页](https://limg.jiagle.com/gilf/postshowreport/26cn.pdf#page=37)用于核对主会场及利和、华艺、星光、时代等分会场。外观与灯光见[地标脚本](src/places.js)。资料页面与照片仅供参照，未作为建筑贴图。

## 署名、复用与技术参考

本项目随附的 OSM、Overture 衍生地理数据库按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。公开使用时请保留来源、许可和改动说明，并按许可提供相应的衍生数据库或变更文件。上表列出的 CC BY 4.0 原始资料保留各自署名与许可。标准地图和参考影像遵循各自发布方的使用说明。

[GlobalBuildingAtlas](https://github.com/zhu-xlab/GlobalBuildingAtlas) 仅参与覆盖度、轮廓合并情况及位置偏差测试。最终模型未使用该数据集的轮廓或高度。[PKU-3D](https://github.com/sldyns/PKU-3D) 与 [OSM2World](https://osm2world.org/) 为校园交互和地图转三维方法的参考项目。

网页使用 Three.js、earcut 和 fflate。构建过程使用 pngjs、esbuild 及 glTF Validator。依赖版本与原始许可文本见 [THIRDPARTY.txt](THIRDPARTY.txt)。
