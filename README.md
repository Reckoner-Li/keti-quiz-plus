# 公差 60⁺⁴⁰₀ · 多科目刷题与背知识

> **下偏差为 0，多一分浪费，少一分重修。**

这是一个**纯前端、零构建、离线可用**的单页刷题与背知识应用。没有 npm、不需要后端或数据库，在电脑上直接双击 `index.html` 就能使用；也配有单文件离线打包脚本，可一键打包成单个 HTML 文件发到手机浏览器直接打开。

目前内置两门科目：
- **人工智能与计算科学A**：714 道题（9 个章节）、89 条背知识卡片
- **机械工程基础**：999 道题（含单选、多选、判断、填空、主观，配齐全部题干图/选项图及 37 张红线答案详解图）、163 条背知识卡片（13 个章节，含 92 张课件原图）

---

## 一、快速打开与修改

- **直接刷题**：双击根目录的 `index.html`，浏览器会直接打开页面；断网也能正常看图与加载离线字体。
- **在编辑器里修改**：用 VS Code / IDEA 打开整个 `keti-quiz` 文件夹，修改任意 `assets/css/`、`assets/js/` 或 `assets/data/` 中的文件并保存，回到浏览器按 **`Ctrl + F5`** 强刷即生效。
- **手机端离线单文件版**：运行 `D:\Antigravity_workspace\公差60单文件版\build_singlefile.py` 会自动读取 `index.html` 里的所有 CSS、JS、数据与配图，打包生成单个 `公差60_单文件版.html`（手机浏览器直开，无需 MT 管理器）。

> 说明：所有脚本均采用经典 `<script>` 顺序加载（不依赖 ES Modules），确保 `file://` 双击打开不会触发浏览器跨域拦截。

---

## 二、模块化目录结构

每个文件开头都写有**内容说明与修改指引注释**，方便直接定位修改：

```text
keti-quiz/
├─ index.html                       入口骨架：导航、主视图容器与按序引入的 css / data / js
├─ README.md                        本说明与维护速查手册
├─ example.json                     “导入题目”用的 4 题示例 JSON
└─ assets/
   ├─ icon.png                      应用图标（侧栏、顶栏、标签页 favicon）
   ├─ icon-touch.png                手机主屏幕图标（180×180）
   ├─ icon.ico                      Windows 快捷方式图标
   ├─ mech-images/                  机械工程基础全部配图
   │  ├─ *.png                      题干图与选项图（已按 PDF 真实 SMask 像素校准去重）
   │  ├─ answers/                   红线补画与答案详解对比图（37 张）
   │  └─ knowledge/                 机械工程基础课件知识点配图（92 张）
   │
   ├─ data/                         【数据区】题库、知识点与内置科目注册
   │  ├─ questions.js               人工智能与计算科学A · 题库（window.QUIZ_DATA）
   │  ├─ knowledge.js               人工智能与计算科学A · 背知识（window.KNOWLEDGE_DATA）
   │  ├─ mech-questions.js          机械工程基础 · 题库（window.MECH_QUIZ_DATA）
   │  ├─ mech-knowledge.js          机械工程基础 · 背知识（window.MECH_KNOWLEDGE_DATA）
   │  └─ courses.js                 内置科目清单（window.KETI_COURSES）
   │
   ├─ css/                          【样式区】按功能与层叠顺序拆分的 10 个样式文件
   │  ├─ 00-fonts.css               离线 Base64 WOFF2 字体
   │  ├─ 01-base.css                :root 设计变量、Reset、应用骨架、按钮与标签控件
   │  ├─ 02-pages.css               首页统计磁贴、章节网格、题库/错题本列表与学习数据页
   │  ├─ 03-quiz-modal.css          刷题卡片、单/多/判断/填空/主观题、反馈区、弹窗壳与动效
   │  ├─ 04-learn-roll.css          背知识卡片、滚动中心与章节起步弹窗
   │  ├─ 05-responsive-base.css     基础响应式断点（<=1180 / 1060 / 980 / 760 / 520px）
   │  ├─ 06-features.css            每题笔记、速刷恢复条、导入弹窗、主题外观、AI 浮窗与多科目
   │  ├─ 07-media-lightbox.css      解析配图画廊、知识点配图与全屏点击放大灯箱
   │  ├─ 08-desktop-quiz-layout.css 电脑端与平板端（>=761px）同屏多图分栏与自适应选项网格
   │  └─ 09-supervisor-dark.css     公差 60⁺⁴⁰₀ 上下偏差标 + 阴湿监督暗黑视觉系统
   │
   └─ js/                           【逻辑区】按功能与依赖顺序拆分的 11 个脚本模块
      ├─ 01-core.js                 全局常量、品牌名、SVG 图标库、单文件内联图解析(assetUrl)与工具函数
      ├─ 02-supervisor.js           阴湿监督模式独立状态、100+ 场景语录库与切换控制
      ├─ 03-theme.js                主题色派生、背景图压缩、明暗主题切换与无损恢复(applyTheme)
      ├─ 04-courses-data.js         多科目切换、外部导入题目校验与题库索引构建
      ├─ 05-storage.js              localStorage 学习进度持久化、背知识/分组统计与临时 UI 状态
      ├─ 06-ai-assistant.js         AI 答疑（DeepSeek 官网独立小窗 + 页面内流式 API 备用）
      ├─ 07-views-main.js           路由导航、首页/背知识/滚动中心/题库/错题本/学习数据与数据备份
      ├─ 08-quiz-engine.js          刷题渲染、选项网格判断、灯箱、笔记、词刻滚动、速刷与总结页
      ├─ 09-modals.js               全部模态弹窗（主题、章节、题目详情、导入、科目、确认框）与抽屉菜单
      ├─ 10-events.js               主视图渲染入口(render)与点击/输入/键盘快捷键事件分发
      └─ 11-init.js                 启动初始化、全局事件监听、切屏抓包彩蛋与调试快照
```

---

## 三、想改某个功能去哪找文件？（速查表）

| 你想修改的内容 | 直接打开哪个文件 |
| --- | --- |
| 改应用名、副标题、默认配色预设、AI 模型/接口地址 | `assets/js/01-core.js` |
| 增删改“阴湿监督模式”的各种台词（首页/题卡/对错反馈/切屏） | `assets/js/02-supervisor.js`（编辑 `YINSHI` 对象） |
| 调整阴湿暗黑模式的配色、边框亮度或图纸底色 | `assets/css/09-supervisor-dark.css` + `assets/js/03-theme.js`（`darkVars`） |
| 调整亮色版默认字号、圆角、侧栏宽度、按钮样式 | `assets/css/01-base.css` |
| 调整电脑/平板刷题时多图题的图片大小、左右分栏比例或列数 | `assets/css/08-desktop-quiz-layout.css` + `assets/js/08-quiz-engine.js`（`optionsLayoutInfo`） |
| 调整手机端（`<=760px`）排版 | `assets/css/05-responsive-base.css` |
| 修改某道机械/AI 题的题干、答案、解析或配图 | `assets/data/mech-questions.js` 或 `assets/data/questions.js` |
| 修改某条知识点卡片内容或配图 | `assets/data/mech-knowledge.js` 或 `assets/data/knowledge.js` |
| 新增一门内置科目 | `assets/data/` 放新文件 → `index.html` 引入 → `assets/data/courses.js` 注册 |
| 修改错题移出条件（默认连对 2 次）、每组默认题量 | `assets/js/05-storage.js` |
| 修改键盘快捷键（`A–F`、`1–6`、`Enter`、`Backspace`、`Tab`、`Ctrl`、`Esc`） | `assets/js/10-events.js`（`onKeyDown`） |

> **存储兼容性提示**：`01-core.js` 中的 `STORE_KEY`、`THEME_KEY`、`YINSHI_KEY`、`COURSE_STORE_KEY`、`ACTIVE_COURSE_KEY` 与 `BACKUP_TYPE` 均沿用原有键名，请勿随意改动，否则浏览器已保存的刷题记录、笔记与主题会读取不到。

---

## 四、主要功能一览

1. **背知识**：按章节或全库逐条卡片背诵，支持多张课件原图与点击全屏放大；`Enter` 记为“会了”，`Backspace` 记为“还不熟”并挪到本轮末尾，`← / →` 自由翻看。
2. **滚动刷题（词刻式）**：每组按 **新学 → 滚动强化 → 结课复习** 循环；答错的题会自动排到本轮末尾回炉，答对为止。
3. **题库与自定义速刷**：支持按章节、题型、难度、掌握状态与关键词筛选；速刷顶部支持直接输入题号跳转、自动保存断点进度、每题独立自动保存笔记（`Tab` 开关）。
4. **电脑端 & 平板端同屏优化**：在 `>=761px` 视口下，多图题自动切换为**左题干图 + 右 2×2 / 3×2 选项图网格**并带独立右下角放大镜按钮；短文字选项自动排成单行或 2–3 列，题干与选项同屏看齐；手机端（`<=760px`）保持原竖屏布局不变。
5. **阴湿监督模式（独立开关）**：侧栏、手机抽屉菜单、刷题顶栏及“主题外观”弹窗均支持一键切换。开启后进入暗黑曜石红氛围并启用 100+ 场景监督语录与切屏提醒；关闭后**无损恢复**你原有的主题色、背景图与正经版界面，绝不修改原主题配置。
6. **多科目、外部导入与数据备份**：内置双科目 + 支持页面内新建自定义科目与导入 JSON 题目；“学习数据”页支持全科目 JSON 导出/导入，源码版与单文件离线版的存档 100% 互通。
7. **AI 答疑**：按单次 `Ctrl` 或点击按钮打开 DeepSeek 官网独立小窗，也可在“API 备用”面板填入 DeepSeek API key 进行页面内流式问答（key 仅存本地浏览器）。

---

## 五、常用快捷键

| 快捷键 | 适用页面 | 作用 |
| --- | --- | --- |
| `A–F` 或 `1–6` | 刷题 / 速刷 | 单选直接作答，多选勾选/取消选项 |
| `T` / `F` | 判断题 | 快速选“正确” / “错误” |
| `Enter` | 刷题 / 背知识 | 刷题：提交多选/填空或进入下一题；背知识：记为“会了” |
| `Backspace` | 背知识 | 记为“还不熟”，挪到本轮末尾 |
| `←` / `→` | 速刷 / 背知识 | 上一题/下一题、上一条/下一条 |
| `Space` | 主观题 | 展开参考答案 |
| `Tab` | 刷题 / 速刷 | 展开或收起当前题的笔记栏 |
| `F` | 刷题 / 速刷 | 收藏或取消收藏当前题 |
| 单按 `Ctrl` | 全局 | 打开或关闭 AI 答疑小窗/面板 |
| `Esc` | 全局 | 优先关闭大图/弹窗/菜单/AI 面板，否则保存进度并退出当前模式 |

---

## 六、外部导入题目 JSON 格式

在“题库 → 导入题目”中可直接粘贴 JSON 或选择 `.json` 文件（可参考根目录的 `example.json`），顶层为 `{"questions": [...]}` 或直接为题目数组：

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `type` | 是 | `single` 单选、`multi` 多选、`judge` 判断、`fill` 填空、`short` 主观题 |
| `stem` | 是 | 题干文本（最多 4000 字） |
| `options` | 单选/多选 | 2–6 个选项字符串数组；纯图选项可留空字符串并在 `optionImages` 对应位置给图 |
| `answer` | 客观/填空 | 单选写字母如 `"B"`；多选写 `"AC"` 或 `["A","C"]`；判断写 `"正确"`/`"错误"`；填空写答案字符串或数组 |
| `reference` | 主观题 | 参考答案 |
| `image` / `optionImages` | 否 | 题干图与选项图（相对路径、URL 或 `data:` URI） |
| `explain` / `explainImage` | 否 | 文字解析与答案详解配图 |
| `accept` | 否 | 填空题其他可接受答案数组 |
| `level` / `topic` / `id` | 否 | 难度 `1/2/3`、知识点标签、自定义唯一 ID（同 ID 导入将覆盖更新） |
