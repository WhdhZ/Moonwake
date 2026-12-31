# 月汐渡口 · Ply2D 对比版

新版见 [群岛篇](isles/README.md)，包含九位居民、夜市建筑、灯塔、船只和室内外物件。

直接用桌面浏览器打开 [Moonwake-Ply2D.html](../Moonwake-Ply2D.html)。[原版 Moonwake-Classic.html](../Moonwake-Classic.html) 仍可独立运行。对比版使用单独的存档，切换外观时会保留当前进度、姿态、机位和时间。

![同机位画面](../gallery/Ply2D-comparison.png)

- 按 **V** 或点击画面上的 **Ply2D / 原版** 按钮，在同一场景切换造型。按 Esc 暂停后也能切换，方便检查侧面和前后遮挡。
- 按 **C** 跟拍，再用鼠标滚轮拉近，拖动或按左右方向键环绕。按 **O** 自动环绕，**R** 复位镜头，**H** 返回栈桥。
- 用 WASD 行走、Shift 跑步、空格跳跃、F 摸猫。靠近候船屋的前门或后门按 E 进入。按 T 选择时间，观察白天和夜晚的窗户与屋顶。

## 造型与渲染

[八方向近景](../gallery/Ply2D-angles.png) 展示了黄色雨帽、侧面的罗盘徽章、红围巾、背包和三花猫。主角和猫的模型由 [Ply2D](https://github.com/danielwh2/ply2d) 0.1.1 的 createVolume 构建。drawVolumeInverse 与 applyOutlines 在局部深度缓冲区绘制身体部件，按原场景的深度处理遮挡与水面倒影。围巾和尾巴随动作摆动。NPC 沿用原版美术。

候船屋外观使用同一套体素建模工具。启动时把模型编入渡口地形，复用原来的太阳投影、夜灯、水面倒影和后台线程。室内保留原有布局和可交互物品。对比版需要额外保存一份起点地形，首次加载和内存占用会增加。

## 转镜测试

Windows 无头 Chrome 159，窗口 1440 × 810，游戏画布 720 × 405，两个地形工作线程。使用两个独立文件，在栈桥同一位置、同一时间和天气下按住右方向键。预热后各进行三轮约 5.07 秒的完整转镜。每轮按主画布完成写入的次数计算帧率，另算相邻帧间隔的第 95 百分位。下表前两列为三轮中位数，最后一列为三轮最大值。

| 版本 | 每秒帧数 | P95 帧间隔 | 最长帧间隔 |
| --- | ---: | ---: | ---: |
| 原版 | 61.4 | 21.6 ms | 32.8 ms |
| Ply2D | 64.1 | 21.0 ms | 31.1 ms |

本次两组帧率范围有重叠，不能从三轮测试推断所有设备都能提速。数据记录的是游戏提交画面的节奏，显示器刷新率和浏览器合成都可能影响实际观感。详见 [原始数据](timings.json)。compare.cjs 可在本地导出每秒 30 帧的造型对比片，前半段站立，后半段行走。

## 重新构建

在 Moonwake 根目录执行以下命令。构建使用 Node.js 24，画面与交互测试使用本地 Chrome。视频导出需要 FFmpeg，可以通过 FFMPEG_PATH 指定程序路径。

~~~powershell
npm ci --prefix ply
node build.mjs --ply
node ply/check.cjs
node ply/bench.cjs
node ply/compare.cjs
~~~

运行 `node build.mjs --classic` 生成原版。默认构建生成群岛篇。Ply2D 的 MIT 许可证随对比版 HTML 一起打包。
