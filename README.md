# AI-Localization

AI 辅助的本地化（汉化）工程合集，每个子目录一个独立项目。

| 目录 | 内容 | 上游 | 状态 |
|---|---|---|---|
| [`experimental-idle-rpg/`](experimental-idle-rpg/) | Experimental Idle RPG v0.4.4h 简体中文版（非官方） | [GauTech/experimental-idle-rpg](https://github.com/GauTech/experimental-idle-rpg)（MIT） | 可玩 |

---

## experimental-idle-rpg

<https://gautech.github.io/experimental-idle-rpg/> 的本地镜像 + 运行时简体中文汉化，并修掉了两个上游 bug。

### 试玩

<https://golmmmm.github.io/AI-Localization/experimental-idle-rpg/>

> 需先在仓库 **Settings → Pages** 里把 `main` 分支根目录发布为站点，链接才会生效。

### 本地运行

克隆或下载后**双击 `experimental-idle-rpg/index.html`** 即可。上游用 ES module 加载 `src/main.js`，`file://` 下会被浏览器拦掉，这里已用 esbuild 打包成普通脚本 `dist/bundle.js`。

也可以起本地服务器：

```powershell
cd experimental-idle-rpg
python -m http.server 8000
# 浏览器打开 http://127.0.0.1:8000/
```

### 汉化方式

运行时覆盖层，不改游戏源码里的英文原文：

- `zh-cn-dict.js` —— 词典，`window.EXPRPG_ZH = {"英文原文": "中文译文"}`；
- `zh-cn.js` —— 覆盖层，用 `MutationObserver` 监听整个文档，翻译文本节点和 `title`/`placeholder`/`alt` 属性，正则模板处理战斗日志、升级、任务、读书倒计时等动态句子；
- 货币单位 `W` / `C` / `S` / `G` 保留英文，不译成「木/铜/银/金 币」。

想加词条：在 `zh-cn-dict.js` 里补一行 `"Some English text": "中文",`，刷新页面即可。

### 声明

**非官方汉化**，与原作者 GauTech 无隶属、背书或审核关系，不以盈利为目的。上游为 **MIT** 许可，`experimental-idle-rpg/LICENSE`（`Copyright (c) 2025 GauTech`）原样保留，本仓库同样以 MIT 分发。

相对上游的全部改动、素材署名、以及「作者要求即下架」的承诺，见 [NOTICE](NOTICE)。

---

## English

This repository hosts AI-assisted localizations, one subdirectory per project.

`experimental-idle-rpg/` is an **unofficial** Simplified Chinese translation of [Experimental Idle RPG](https://github.com/GauTech/experimental-idle-rpg) v0.4.4h by GauTech (MIT licensed). It is a runtime overlay (a dictionary plus a DOM translation layer) and does not modify the game's original English text in the source; two upstream bugs are also fixed. Open `experimental-idle-rpg/index.html` directly, or serve the directory over HTTP.

Not affiliated with or endorsed by the original author. The upstream MIT `LICENSE` is kept as-is and this translation is distributed under the same terms. See [NOTICE](NOTICE) for the exact list of changes relative to upstream, third-party asset credits, and the takedown commitment.

## License

MIT. Upstream portions remain © 2025 GauTech — see `experimental-idle-rpg/LICENSE`.
