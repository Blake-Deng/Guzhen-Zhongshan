# 古镇 V1.2 支路估绘说明

## 怎样读这张图

在 2026 年三维图点「路网」。青绿色为估绘线，可点「原路」暂时隐藏。点选一条青绿色线后，该段变为橙色，卡片显示编号、长度、估宽及依据。用「定位链接」打开同一处。反馈时请带上版本号和路段编号，编号随版本重建可能变化。

截至本版，原有 1,786 段道路中心线独立保留。以下数量按路口、分叉和连接处分段计数。长度包含到现有道路中心线的连接段，不能直接当作实际新增里程。仅在 2026 年模型叠加，未推定开通年份。车辆动画不使用这些路线。

| 模型场景 | 估绘线段 | 中心线长度 | 估宽范围 | 附近有交通类像元的段数 |
| --- | ---: | ---: | ---: | ---: |
| 村镇巷道 | 2,108 | 44.633 公里 | 1.6–3.0 米 | 71 |
| 厂区通道 | 429 | 17.868 公里 | 2.6–4.6 米 | 31 |
| 小区通道 | 61 | 1.743 公里 | 2.7–3.3 米 | 15 |
| 合计 | 2,598 | 64.244 公里 |  | 117 |

**这些线是待核实的研究成果。** 其中 2,481 段附近没有识别到交通类像元，主要依据建筑间隙、地面分类和邻接关系推断。交通类也包括铁路等设施，另 117 段仍不能据此确认有路。类别按模型地块及周边建筑用途估计。广场、停车位、私家庭院、厂房装卸区和屋顶缝隙可能出现误判，树荫下的窄巷及近年建成的道路可能漏判。没有核实门禁、围墙、台阶、路权和车辆能否通行。不能用于导航。

## 数据、时间和许可

- Li 等（2023），[SinoLC-1 华南](https://doi.org/10.5281/zenodo.7709281)，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，另见[论文](https://doi.org/10.5194/essd-15-4749-2023)和[拍摄年份网格](https://doi.org/10.5281/zenodo.8214467)。从 [AustinZhu 镜像](https://huggingface.co/datasets/AustinZhu/SinoLC-1) 的广东包提取中山和江门瓦片，拼接、裁切后按原像元保留分类。镇界内 39,567,073 个像元中 39,516,291 个有分类，约 99.87%。这是地表分类的覆盖比例，不能用作道路完整率。年份粗网格在古镇主要标记 2018 年，南端小部分为 2021 年。此处使用的是基于米级影像的公开深度学习分类成果，不包含原始高清照片。
- 使用两期经处理的 Copernicus Sentinel-2 L2A 数据，日期为 2026 年 10 月 7 日和 11 月 29 日。红、绿和近红外波段为 10 米，短波红外为 20 米。用于识别区域地表、水体和植被，无法逐条判定窄巷。Contains modified Copernicus Sentinel data (2026).
- © OpenStreetMap contributors 和 Overture Maps Foundation。基准路网、镇界、地块及建筑见 [SOURCES.md](../SOURCES.md) 和 [路网核对](road-notes.md)。另有 East Asian Buildings 和 Zhang 等的 CMAB 建筑成果，按各自许可保留署名。估绘数据库按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。

## 如何提取与核查

1. 将镇内 SinoLC-1 对齐到本地 1 米格网，采用最近邻重采样。原图像元在这里约 1.10 × 1.19 米。类别 1 为交通用地，类别 6 包括房屋和硬化的开敞地表。二者共同提供候选区域，仅使用类别 1 会漏掉多数村巷。
2. 在 10 米格网上，从现有小路附近选 22,168 个正样本，从远离路网的屋顶、水体和植被等背景选 146,314 个负样本。用两期 Sentinel-2 光谱、指数、邻域统计和米级分类占比训练 80 棵树的 ExtraTrees 分类器。按 500 米空间块留出 34,064 格，弱标签 ROC AUC 为 0.9579。该值仅评估上述样本的区分度。没有独立的现场道路真值，不能由此给出新巷道的准确率。SinoLC-1 也使用过 OSM 训练标签。
3. 排除当前三维模型的建筑、可见水面、桥墩和运动场。对剩余候选区域提取中轴，删除重复路面、短毛刺、急弯和不连通分支，并计算道路两侧建筑距离。用已知道路或小区原有铺装作为接驳点，按沿线最窄净空限制宽度。局部平面图无法完整表达立交和高差。
4. 对输出的每段线按估宽做缓冲，检查镇界、模型内障碍物、重复、回折和接驳。通过检查仅表示与当前模型相容。现有路网、楼位和历史分期也可能含误差。

## 数据文件和复现

[支路估绘.geojson](支路估绘.geojson) 为 WGS84 中心线，顶层 feature 的 id 对应网页编号。`width_est_m` 为估计宽度，`length_m` 为模型米制长度。`built_fraction` 为沿线约每 2 米取样时命中交通或建成类的比例。`near_traffic_fraction` 为取样点周边 7 × 7 格内有交通类像元的比例。`surface_score` 是沿线通过地表筛选的平均分，不代表通行概率。[lanes.json](lanes.json) 中的 `lines` 依次记录类别、估宽和本地平面折线，`samples` 依次记录以上三个指标，`stops` 为三处俯视示例坐标。

普通浏览和网页构建直接使用仓库中的结果。重新提取时先在仓库根目录执行 `npm ci`。将广东数据包放在 `work/South_Guangdong.zip`，按 [SOURCES.md](../SOURCES.md#分期与图源) 准备两期 Sentinel-2 波段。已有裁切后的 `work/guzhen.tif` 时跳过第二条命令。

```sh
python3 -m pip install numpy scipy shapely rasterio scikit-learn scikit-image networkx
python3 src/sinolc.py work/South_Guangdong.zip work/guzhen.tif
python3 src/lane_obstacles.py
python3 src/lane_surface.py
python3 src/lanes.py
python3 src/check_lanes.py
npm test
npm run release
```

复现环境为 Python 3.12、Shapely 2.2、rasterio 1.5.2、scikit-learn 1.8、scikit-image 0.26、NetworkX 3.7。软件版本、数据日期及手工修订会影响分段和编号。更新模型后请重新核实示例位置及统计。
