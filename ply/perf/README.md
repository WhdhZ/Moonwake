# 月汐渡口 · 群岛篇转镜测试

[游玩当前版](../../Moonwake-Isles.html)　[对照版数据](before.json)　[当前版数据](paced.json)　[加入出帧调节前的中间测试](after.json)

Chrome 159，1440 × 810 浏览器窗口，内部画布 720 × 405，浏览器报告 16 个逻辑处理器。当前版使用 4 个绘制线程。对照版为本次优化之前的 Ply2D 群岛篇。两版使用相同的模型和默认画质设置。

## 结果

每个转镜测试按住方向键，先预热 550 毫秒，再测约 5.08 秒，约一整圈。帧率按实际完成的主画布更新计数，P95 表示 95% 的帧间隔不超过该数值。测量在同机分两趟进行，场景顺序不同。每个场景每版一次，负载变化会影响结果。启动和首次进入房间的时间另计。

| 场景 | 优化前 FPS | 当前 FPS | 当前 P95，毫秒 | 超过 33.3 毫秒的帧，优化前 → 当前 |
| --- | ---: | ---: | ---: | ---: |
| 月汐渡口 | 44.6 | 97.2 | 21.0 | 15 → 3 |
| 枫灯夜市 | 49.9 | 106.9 | 20.0 | 16 → 1 |
| 花岬灯塔 | 54.3 | 111.1 | 14.5 | 11 → 0 |
| 候船屋 | 66.9 | 102.9 | 12.9 | 0 → 0 |
| 灯塔工坊 | 64.4 | 95.2 | 13.9 | 0 → 0 |
| 阵雨夜市 | 46.4 | 107.5 | 19.5 | 5 → 3 |
| 夜航船码头 | 41.4 | 100.4 | 20.8 | 2 → 5 |
| 海雾 | 50.2 | 103.7 | 19.5 | 7 → 0 |
| 最远视角 | 57.5 | 97.9 | 20.8 | 2 → 1 |
| 跟拍近景 | 62.7 | 108.6 | 14.5 | 7 → 1 |

十组转镜合计从 2,740 帧中的 65 个长帧降到 5,242 帧中的 14 个。夜航船场景长帧数量有增加。当前版最大间隔 42 毫秒，重负载时仍可能短暂低于 60 FPS。另测夜市静止镜头从 28.7 到 129 FPS，渡口行走为 109 FPS。

## 画质验证

在 60 个室外画面和 16 个室内画面上，逐个比较内部画布的 RGBA 像素。室外覆盖新旧两套造型、三座岛、船只和五种天气，包含 0.72 至 3.6 倍缩放以及多档俯角。并行版、前台 WebAssembly 版、纯 JavaScript 版均与优化前对照画面一致。每种路径比较 2,216 万余个像素，差异为零。室内始终走前台绘制。

## 实现与取舍

- [渲染队列](pool.js) 按设备能力选择 1 至 4 个工作线程。主线程处理游戏状态和输入。每次仅排队最新一次输入，丢弃过期机位的结果，按序交给浏览器显示。高刷新率屏幕在帧完成时间不均匀时最多缓冲一个刷新周期。
- [帧绘制](frame.js) 在同一线程上完成地形、角色、船、水面和后处理，向主线程传回一张 RGBA 图像。转镜时只保留天空遮挡需要的行，静止时可复用场景深度缓存。多线程提高了 CPU 和内存需求，每个工作线程有独立的 128 MiB WebAssembly 地址空间。
- [渲染加速器](renderer.ts) 沿用原版水面和地形计算，另将船只投影、灯光和画面调色移到 WebAssembly。先剔除屏幕外的块，再对可见块排序，保留只在倒影中可见的部分。室内背景按画布大小缓存。
- 不使用动态降分辨率、模型简化、减小可见距离、关闭天气、减少动画方向或插帧。禁用 Worker 或 WebAssembly 时保留前台渲染路径。低核心数设备及回退路径的帧率可能更低。

## 复测

在 Moonwake 目录运行。依赖位于 ply 目录，并需安装 Chrome。常规构建使用已编译的 renderer.wasm。

```powershell
node build.mjs --isles --baseline
node build.mjs --isles
node ply/perf/bench.cjs --old port market tower station workshop rain ferry fog wide close idle
node ply/perf/bench.cjs port ferry fog wide market station workshop tower rain close idle walk
node ply/perf/verify.cjs workers direct js
node ply/perf/input.cjs
node ply/isles/check.cjs
```

`--baseline` 把对照版写到 gallery/Isles-pre-perf.html。设置环境变量 OUT 可将测试结果写入 ply/perf 下的同名 JSON。修改 AssemblyScript 后可用以下命令重编，再重新构建 HTML。

```powershell
npx --package assemblyscript@0.28.8 asc ply/perf/renderer.ts -O3 --enable nontrapping-f2i --runtime stub --noAssert --initialMemory 2048 --maximumMemory 2048 -o ply/perf/renderer.wasm
```
