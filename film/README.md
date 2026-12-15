# 古镇买灯记 · 讲价绝招（粤语版）

[观看 20 秒短片](https://blake-deng.github.io/Guzhen-Zhongshan/film/) · [手机分享版](https://blake-deng.github.io/Guzhen-Zhongshan/film/share.mp4) · [粤语字幕](site/dialogue.srt)

一位迪拜采购商走进星光联盟，试调餐吊灯的色温，再试试网上学来的砍价方法。故事、人物和报价为虚构。店铺使用通用名称。镜头中能看到商场名称和转角标识。

## 取材与创作

- [星光联盟官网](https://s-light.world/)的外观与中庭图片、[采购指南](https://jingsourcing.com/b-guzhen-lighting-market/)、[夜景照片](https://kitau.ru/putevoditel-po-guangzhou/lyustry-i-svet/)和[中庭设计报道](https://mixinfo.id-china.com.cn/a-14212-1.html)用于校对幕墙、镜面球、挑空、扶梯和天幕。中英文导视参考[导视升级报道](https://www.sohu.com/a/1054442816_121123772)。楼层字样、广告、店铺布局和步行距离为镜头设计。
- [南方+ 采风报道](https://static.nfnews.com/content/202605/22/c12457156.html)中叶志文拍摄的展厅照片用于参考灯墙与发光拱门。[古镇灯饰传媒](https://www.gzdsweekly.com.cn/nd.jsp?fromColId=2&id=6934)中的星光联盟店展厅用于参考水晶灯陈列。实景照片只用作参考，片中画面由项目渲染。
- [南方+ 的采购商采访](https://static.nfnews.com/content/202605/14/c12426248.html)提供了古镇外商选灯的背景。砍价情节借鉴 [Mandarin The Wild 的《怎么砍价》](https://mandarinthewild.com/library/read/how-to-bargain-in-chinese)和[秀水街讲价报道](https://www.jiemian.com/article/2008801.html)。粤语对白采用合成语音，买家和店主分别使用 WanLung 和 HiuMaan。片尾保留口型并消音。音乐与拟音由项目脚本生成。

## 发布和复现

`site/` 存放同一剪辑的 1080p 原片和 720p 分享版，以及播放器、字幕和封面。仓库根目录执行 `npm run release` 时只复制这五个文件至 `docs/film/`。Pages 构建无需配音模型或图形环境。

`src/` 存放本版场景、两位角色、配音分句和渲染脚本。镜头在 `movie.js` 中编排，`gate.js` 使用主地图的行人网格。复现采用 macOS 系统中文字体、仓库锁定的 Node 依赖、Python 3、NumPy、SoundFile、Pillow、Playwright WebKit 和 FFmpeg。安装好依赖后，从仓库根目录执行以下命令。

```sh
cd film/src
python3 groove.py
python3 foley.py
python3 sound.py
python3 render.py full
python3 finish.py
```

重建后，成片和字幕保存在 `work/film-output/`。11 句配音以独立 WAV 文件保存在 `src/`。修改对白时，同步更新 `sound.py` 中的字幕和时间点。`timeline.py` 控制片尾消音和切黑的时机。
