# 古镇买灯记 · 砍价绝招

[观看 19.5 秒短片](https://blake-deng.github.io/Guzhen-Zhongshan/film/) · [五组新旧镜头与实景出处](https://blake-deng.github.io/Guzhen-Zhongshan/film/compare.html)

一位迪拜采购商走进星光联盟，试调餐吊灯的色温，再试试网上学来的砍价方法。故事、人物和报价为虚构。店铺使用通用名称。镜头中能看到商场名称和转角标识。

## 取材与创作

- [星光联盟官网](https://s-light.world/)的外观与中庭图片、[采购指南](https://jingsourcing.com/b-guzhen-lighting-market/)和[中庭设计报道](https://mixinfo.id-china.com.cn/a-14212-1.html)用于校对幕墙、镜面球、挑空、扶梯和天幕。中英文导视参考[导视升级报道](https://www.sohu.com/a/1054442816_121123772)。楼层字样、广告、店铺布局和步行距离为镜头设计。
- [南方+ 采风报道](https://static.nfnews.com/content/202605/22/c12457156.html)中叶志文拍摄的展厅照片用于参考灯墙与发光拱门。[古镇灯饰传媒](https://www.gzdsweekly.com.cn/nd.jsp?fromColId=2&id=6934)中的星光联盟店展厅用于参考水晶灯陈列。对照页的两侧均为项目渲染，实拍只提供原文链接。
- 砍价情节借鉴 [Mandarin The Wild 的《怎么砍价》](https://mandarinthewild.com/library/read/how-to-bargain-in-chinese)和[秀水街讲价报道](https://www.jiemian.com/article/2008801.html)。对白重新编写，采用 [Kokoro v1.1-zh](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh) 本地合成。音乐与拟音由项目脚本生成。

## 发布和复现

`site/` 存放当前成片、播放器、字幕、封面和对照页。仓库根目录执行 `npm run release` 时只复制这六个文件至 `docs/film/`。Pages 构建无需配音模型或图形环境。

`src/` 存放本版场景、两位角色、配音分句和渲染脚本。镜头在 `movie.js` 中编排，`gate.js` 使用主地图的行人网格。复现采用 macOS 系统中文字体、仓库锁定的 Node 依赖、Python 3、NumPy、SoundFile、Pillow、Playwright WebKit 和 FFmpeg。安装好依赖后，从仓库根目录执行以下命令。

```sh
cd film/src
python3 groove.py
python3 foley.py
python3 sound.py
python3 render.py full
python3 finish.py
```

新渲染的文件保存在 `work/film-output/`。发布前核对画面，再更新播放器文件。若仅需重渲现有台词，可直接使用已附的十句 WAV。更换台词才需另行安装 sherpa-onnx 和多语言 Kokoro 模型，运行 `python3 voices.py 95 50` 后同步修改 `sound.py` 中的字幕与时间轴。
