# 月汐渡口 · 群岛篇

当前版已更新渲染器。参见[转镜实测与画质验证](../perf/README.md)。

双击 [Moonwake-Isles.html](../../Moonwake-Isles.html) 即可离线游玩。按 **V** 在同一机位切换原版造型和群岛新版，暂停时也可以切换。按 **O** 自动环绕，**C** 跟随，滚轮缩放。按 **T** 等到夜市开放，搭船需要先点亮灯塔。各版本独立存档。

[原版](../../Moonwake-Classic.html)　[第一版 Ply2D](../../Moonwake-Ply2D.html)　[九位居民转面](../../gallery/Isles-Rotation.png)　[素材总览](../../gallery/Isles-Assets-1.png)

[白天的花岬](../../gallery/Isles-Tower.png)　[夜航船](../../gallery/Isles-Ferry.png)　[候船屋](../../gallery/Isles-station-room.png)　[灯塔工坊](../../gallery/Isles-tower-room.png)

![夜市](../../gallery/Isles-Market.png)

## 模型与素材库

沿用旅人、三花猫和候船屋。本次新增 66 项，其中建筑 4 项、居民 9 位、船只 2 艘、码头设施 11 项、植被 8 项、室内陈设 18 项、道具 14 项。花灯的点亮和熄灭造型分别保存。完整列表见 [labels.json](labels.json)。

如已单独配置本机素材库，默认路径为 `%USERPROFILE%\Ply2D\index.html`。点击“文件夹”打开相应目录，复用时一起复制 JSON、切片与贴图。16 方向图集用于预览或二维展示。居民的摆臂、迈步、眨眼和问候在游戏中实时生成。重复放置的植物、灯笼、货箱和缆绳各保留代表性样本，场景照明、天气、绳索锚点、交互和居民作息由游戏管理。

- [art.js](art.js) 负责群岛造型和配色。[entry.js](entry.js) 将建模笔触写入 Ply2D 体积，再合并至原有场景的深度、光照与倒影管线。
- [people.js](people.js) 负责九位居民的立体建模、关节和头像。普通镜头直接使用当前角度，倒影只在可能见水时绘制。
- [edition.mjs](edition.mjs) 将同一套模型接入场景。两组室外地形一次构建。室内只将当前版本的缓存放入 WebAssembly 内存，切换时复用空间。

## 重建与验证

在 Moonwake 目录中运行。需要 Node.js、Chrome 和项目依赖。首次安装依赖可用 `npm ci --prefix ply`。

```powershell
node build.mjs --isles
node ply/isles/check.cjs
node ply/isles/inspect.cjs
node ply/perf/bench.cjs market port
```

重导出需要本机的 Ply2D 工具目录，含 ff25a42 版图集渲染器。这一步会覆盖同名模型。手动编辑过的文件请先另存。

```powershell
node ply/isles/export.mjs
node "$HOME\Ply2D\Tools\catalog.mjs"
node ply/isles/library.cjs
```

导出时才启用模型收集器。游戏无需素材库或本地服务即可运行。对比实测以 Chrome 中完成画布更新的时间为准。测试交叉运行两个版本，每版三次，每次连续旋转一周。详见 [夜市数据](market.json) 和 [渡口数据](timings.json)。

## 历史数据（群岛篇首次发布）

Chrome 159，浏览器窗口 1440 × 810，内部画面 720 × 405，两个投影工作线程。游戏时间 20 点，天气晴。帧率和第 95 百分位帧间隔均取三轮中位数，长帧数取三轮总和。结果只代表本次测试环境。

| 地点 | 版本 | FPS | 第 95 百分位帧间隔 | 超过 33.3 毫秒 |
| --- | --- | ---: | ---: | ---: |
| 渡口 | 第一版 Ply2D | 52.2 | 27.8 ms | 11 |
| 渡口 | 群岛篇 | 49.2 | 26.8 ms | 5 |
| 夜市 | 第一版 Ply2D | 72.2 | 21.3 ms | 1 |
| 夜市 | 群岛篇 | 65.8 | 22.3 ms | 1 |

首次发布时群岛篇在两处的中位帧率都有下降。渡口长帧较少，夜市长帧数持平。以上测量针对室外连续转镜，首次加载、进屋和按 V 切换造型的耗时另计。
