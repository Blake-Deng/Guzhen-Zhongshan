# 古镇路网核对记录

2026 年 12 月核查的 OpenStreetMap 两个分片，按 `src/prepare.py` 重新裁切和简化后，所得 1,785 段道路线与原始 `model.json` 一致。本次补充的是数据处理时漏掉的街巷、短路名和路面宽度修正。未找到证据证明这些路段于 2026 年新开通。

| 时间 | 核查内容 | 处理 |
| --- | --- | --- |
| 2018 年 10 月 20 日 | [无名生活街道 636287908](https://www.openstreetmap.org/way/636287908/history) 已有记录，原提取脚本将 `living_street` 截成了 `living` | 补回约 85 米街巷，按 4.5 米宽示意。首次收录时间仅说明当时已有地图记录 |
| 2025 年 3 月、4 月和 11 月 | [Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9) 和 [Wayback 元数据](https://metadata.maptiles.arcgis.com/arcgis/rest/services/World_Imagery_Metadata_2026_r11/MapServer) | 在时代广场、华丰汇、东岸北路、古神公路和古镇快线等处抽查双幅道路、路口及下穿通道。仅作视觉核对，未提取或分发影像。影像署名为 Esri、Vantor、Earthstar Geographics、GIS User Community |
| 2026 年 11 月 29 日 | [Sentinel-2 L2A，S2B_49QGF_20261129_0_L2A](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_49QGF_20261129_0_L2A)，包含经处理的 Copernicus Sentinel 数据（2026 年） | 将镇界和道路与 10 米分辨率影像对照。只核查道路走廊，不能由此判定单条车道、窄巷或开通日期 |
| 2026 年 12 月 | [OpenStreetMap 主区](https://api.openstreetmap.org/api/0.6/map?bbox=113.140,22.580,113.240,22.708)和[南部](https://api.openstreetmap.org/api/0.6/map?bbox=113.146,22.555,113.225,22.581) | 将原先因长度不足 260 米未收录的 23 个名称加入搜索，合计 131 个。中山西環高速按简体同名记录去重 |

[road-updates.json](road-updates.json) 的 `remove` 是原始 `roads` 数组从零开始的下标。前 14 个 `add` 与它们逐项对应，沿用原中心线和方向。东岸北路、古神公路、东兴中路和新兴大道中的部分双幅路段按每幅 8 米、岐江公路部分路段按每幅 10 米绘制，以减少两幅路面和车道线重叠。宽度由成对中心线间距和两车道绘制需要估算，局部汇合处仍有重叠。最后一项是补回的街巷。全部 15 段的路面与现有建筑轮廓、水面已检查，无平面交叠。

`tags` 与原始 1,785 条道路逐项对应，优先使用 OSM 的 `name`，无名称时取路线编号 `ref`，两者均无则留空。

古神公路、东岸北路和古镇快线的六段隧道保留地面缺口。岐江公路近古神公路的 [127198345](https://www.openstreetmap.org/way/127198345) 仍记为施工状态，未绘为可行驶道路。

道路与地名数据 © OpenStreetMap contributors，经裁切、简化及估宽，按 [ODbL 1.0](https://www.openstreetmap.org/copyright) 提供。道路用于三维展示，不能用于导航。
