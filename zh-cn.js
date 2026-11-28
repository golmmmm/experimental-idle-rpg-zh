/*
 * 实验性放置RPG —— 简体中文覆盖层（运行时汉化）
 *
 * 思路与 Yet Another Idle RPG 的汉化补丁一致：
 *   1) zh-cn-dict.js 提供「英文原文 → 中文」词典；
 *   2) 本脚本用 MutationObserver 盯着整个文档，把新出现的文本节点/属性翻成中文；
 *   3) 无法整句命中的（数值、副词条、拼装名）用正则模板拆开翻译。
 *
 * 注意：所有词条都必须在模块级登记，绝不能在 translate() 里登记——
 * 否则每翻译一次就会往表里追加一条，越玩越卡（YAIRPG 那边踩过的坑）。
 */
(function () {
  "use strict";

  var DICT = window.EXPRPG_ZH || {};
  var MAP = {};
  var NORM = {};
  var LOWER = {};

  function normalize(s) {
    return s.replace(/\s+/g, " ").trim().toLowerCase();
  }

  (function build() {
    for (var k in DICT) {
      if (!Object.prototype.hasOwnProperty.call(DICT, k)) continue;
      var v = DICT[k];
      MAP[k] = v;
      var nk = normalize(k);
      if (!(nk in NORM)) NORM[nk] = v;
      var lk = k.toLowerCase();
      if (!(lk in LOWER)) LOWER[lk] = v;
    }
  })();

  // 生成的装备名/料理名用词级拼装（"Cheap iron dagger" → 廉价铁匕首）
  var WORDS = {
    cheap: "廉价", crude: "粗制", simple: "简易", basic: "基础", standard: "标准",
    old: "旧", worn: "磨损", weak: "脆弱", sturdy: "坚固", strong: "强力",
    quality: "品质", low: "低", high: "高", fine: "精良", expert: "专家",
    journeyman: "熟练", upstart: "新秀", super: "超级", master: "大师",
    iron: "铁", steel: "钢", blacksteel: "黑钢", mithril: "秘银", platinum: "铂金",
    copper: "铜", silver: "银", gold: "金", wooden: "木", wood: "木",
    ash: "白蜡木", mahogany: "红木", bone: "骨", leather: "皮革", wool: "羊毛",
    cloth: "布", chitin: "甲壳", silk: "丝绸", dragon: "龙", wolf: "狼", boar: "野猪",
    rat: "鼠", ant: "蚂蚁", spider: "蜘蛛", slime: "史莱姆",
    dagger: "匕首", sword: "剑", axe: "斧", hammer: "锤", spear: "矛", staff: "法杖",
    wand: "魔杖", shield: "盾", bow: "弓", pickaxe: "镐", sickle: "镰", rod: "钓竿",
    blade: "刃", hilt: "柄", shaft: "杆", handle: "握柄", head: "头", base: "坯",
    exterior: "外壳", internal: "内衬", armor: "护甲", gloves: "手套", gauntlets: "护手",
    helmet: "头盔", hat: "帽", shoes: "鞋", boots: "靴", pants: "裤子", legs: "腿甲",
    chestplate: "胸甲", shirt: "上衣", vest: "背心", cures: "治疗",
    fish: "鱼", dish: "料理", meal: "餐", meat: "肉", cooked: "熟", roasted: "烤",
    bread: "面包", soup: "汤", juice: "汁", potion: "药水", elixir: "药剂",
    powder: "粉末", salve: "药膏", ointment: "药膏", draught: "药水", brew: "酿",
    healing: "治疗", mana: "法力", stamina: "体力", health: "生命",
    minor: "次级", major: "强效", greater: "高级", lesser: "初级",
    fragment: "碎片", shard: "碎片", piece: "块", ingot: "锭", ore: "矿石",
    log: "原木", plank: "木板", processed: "加工", rough: "粗", long: "长",
    short: "短", medium: "中", heavy: "重", light: "轻", quick: "快",
    trophy: "战利品", pelt: "皮", hide: "皮", fang: "牙", tusk: "獠牙", tail: "尾",
    wing: "翼", wings: "翅膀", bone: "骨", bones: "骨", meat: "肉", chunks: "块"
  };

  // 属性/数值缩写（技能里程碑里用它们）
  var STAT_WORDS = {
    str: "力量", hp: "生命", stamina: "体力", agl: "敏捷", dex: "灵巧",
    int: "直觉", magic: "魔力", defense: "防御", "attack speed": "攻速",
    "attack power": "攻击力", "magic power": "魔法威力", "crit rate": "暴击率",
    "crit dmg": "暴击伤害", "stamina efficiency": "体力效率", "mana efficiency": "法力效率",
    "shield strength": "盾牌强度", "hit chance": "命中率", EP: "闪避点", AP: "攻击点",
    "stamina regeneration (flat)": "体力回复（固定）", "health regeneration (flat)": "生命回复（固定）",
    "xp gain": "经验获取", hero: "英雄", mana: "法力"
  };

  var cache = {};
  var cacheCount = 0;

  function putCache(key, val) {
    if (cacheCount > 4000) { cache = {}; cacheCount = 0; }
    cache[key] = val;
    cacheCount++;
  }

  function wordwise(s) {
    var tokens = s.split(/(\s+)/);
    var out = [];
    var used = 0;
    for (var i = 0; i < tokens.length; i++) {
      var t = tokens[i];
      if (/^\s+$/.test(t) || t === "") { out.push(t); continue; }
      var key = t.toLowerCase().replace(/[,:;.!]+$/, "");
      var suffix = t.slice(key.length);
      if (Object.prototype.hasOwnProperty.call(WORDS, key)) {
        out.push(WORDS[key] + suffix);
        used++;
      } else if (/^[\d%.+\-/x]+$/.test(t)) {
        out.push(t);
      } else {
        return null;
      }
    }
    return used > 0 ? out.join("").replace(/([\u4e00-\u9fa5])\s+(?=[\u4e00-\u9fa5])/g, "$1") : null;
  }

  function digitsUnit(s) {
    var m = /^([\d.]+)\s*\/\s*([\d.]+)\s*(hp|mana|stamina|xp)$/i.exec(s);
    if (!m) return null;
    var unit = { hp: "生命", mana: "法力", stamina: "体力", xp: "经验" }[m[3].toLowerCase()];
    return m[1] + "/" + m[2] + " " + unit;
  }

  function duration(s) {
    var m = /^(\d+)h(?:(\d+)m)?$/.exec(s);
    if (m) return m[1] + "小时" + (m[2] ? m[2] + "分" : "");
    m = /^(\d+)m$/.exec(s);
    if (m) return m[1] + "分";
    return null;
  }

  /** "49 minutes" / "1 hour" / "3 hours" / "2h" → 中文时长 */
  function time_zh(s) {
    var m = /^(\d+) minutes?$/.exec(s);
    if (m) return m[1] + " 分钟";
    m = /^(\d+) hours?$/.exec(s);
    if (m) return m[1] + " 小时";
    var d = duration(s);
    return d === null ? s : d;
  }

  // 注意：货币单位 W/C/S/G 是 <span class="coin"> 里的单字母，按需求保留英文，不做翻译。

  /**
   * 核心：返回中文译文；返回 null 表示「保持原文」。
   */
  function translate(str) {
    if (!str) return null;
    var s = str.trim();
    if (!s || !/[A-Za-z]/.test(s)) return null;
    if (MAP[s]) return MAP[s];
    if (NORM[normalize(s)]) return NORM[normalize(s)];
    if (LOWER[s.toLowerCase()]) return LOWER[s.toLowerCase()];

    // 带引号的名称："'Cheap fish dish' :"
    var m = /^'(.+?)'\s*:?$/.exec(s);
    if (m) {
      var inner = translate(m[1]) || wordwise(m[1]);
      if (inner) return "「" + inner + "」" + (/:$/.test(s) ? "：" : "");
    }

    // 对话选项名：游戏用 `"${name}"` 渲染，文本节点自带双引号
    m = /^"(.+)"$/.exec(s);
    if (m) {
      var inner2 = translate(m[1]) || wordwise(m[1]);
      if (inner2) return '"' + inner2 + '"';
    }

    // 中文引号包裹的同一情况
    m = /^\u201c(.+)\u201d$/.exec(s);
    if (m) {
      var inner3 = translate(m[1]) || wordwise(m[1]);
      if (inner3) return "\u201c" + inner3 + "\u201d";
    }

    // "名字 x0/25"
    m = /^(.+?)\s+x(\d+)\s*\/\s*(\d+)$/.exec(s);
    if (m) {
      var nm = translate(m[1]) || wordwise(m[1]);
      if (nm) return nm + " x" + m[2] + "/" + m[3];
    }

    // "名字 x2"
    m = /^(.+?)\s+x(\d+)$/.exec(s);
    if (m) {
      var nm2 = translate(m[1]) || wordwise(m[1]);
      if (nm2) return nm2 + " x" + m[2];
    }

    var du = digitsUnit(s);
    if (du) return du;

    if (duration(s)) return duration(s);

    // "等级 3" / "Lvl 3" / "Level 12"
    m = /^(lvl|level)\.?\s*(\d+)$/i.exec(s);
    if (m) return "等级 " + m[2];

    // "Damage: 10 (Base: 10)" / "Targets: 2 (Base: 2)" / "Cooldown: 120 (Base:120" / "Duration: 120 (Base: 100)"
    // （魔法提示用；源里 Cooldown 那行少一个右括号）
    m = /^([A-Za-z][A-Za-z ]{0,30}):\s*([\d.]+)\s*\(Base:\s*([\d.]+)\)?$/.exec(s);
    if (m) {
      var baseLab = MAP[m[1]] || NORM[normalize(m[1])];
      if (baseLab) return baseLab + "：" + m[2] + "（基础 " + m[3] + "）";
    }

    // 地点类型减益：'stamina efficiency x0.564 [base: x0.5]' / 'defense: 0.8 [base: 1]'
    m = /^(.+?)(: | x)([\d.]+) \[base: (x?[\d.]+)\]$/.exec(s);
    if (m) {
      var debuffLabel = MAP[m[1]] || NORM[normalize(m[1])];
      if (!debuffLabel) {
        var dl = translate(m[1]);
        debuffLabel = dl === null ? null : dl;
      }
      if (debuffLabel) return debuffLabel + (m[2] === ": " ? "：" : " x") + m[3] + "（基础 " + m[4] + "）";
    }

    // "Label: value"
    m = /^([A-Za-z][A-Za-z0-9 '()*\-\/\.]{0,48}):\s*(.*)$/.exec(s);
    if (m) {
      var lk = m[1].trim();
      var lab = MAP[lk] || NORM[normalize(lk)];
      if (lab) {
        var val = m[2];
        var vtr = val ? translate(val) : null;
        return lab + "：" + (vtr !== null ? vtr : val);
      }
    }

    // 活动解锁文本被游戏在末尾拼了 ":"（main.js:811 `unlock_text + ":<br>"`），
    // 放在 Label: value 规则之后：短标签（Slot:/Stats:）已经被上面处理掉，
    // 这里只会命中「整句 + 冒号」的情况，去掉冒号后按整句词典翻译。
    if (s.length > 1 && s.charAt(s.length - 1) === ":") {
      var noColon = s.slice(0, -1);
      var nc = MAP[noColon] || NORM[normalize(noColon)] || LOWER[noColon.toLowerCase()];
      if (nc) return nc;
      var nct = translate(noColon);
      if (nct !== null) return nct;
    }

    // "[weapon]" / "[Cheap short iron blade]"
    m = /^\[(.+)\]$/.exec(s);
    if (m) {
      var inb = translate(m[1]) || wordwise(m[1]);
      if (inb) return "[" + inb + "]";
    }

    // "Your amulet slot"
    m = /^Your (.+) slot$/.exec(s);
    if (m) {
      var sl = translate(m[1]) || wordwise(m[1]);
      if (sl) return "你的" + sl + "装备位";
    }

    // "amulet slot"（"Your" 被拆到别的节点时）
    m = /^([A-Za-z][A-Za-z \-]{0,20}) slot$/.exec(s);
    if (m) {
      var sl2 = translate(m[1]) || wordwise(m[1]);
      if (sl2) return sl2 + "装备位";
    }

    // 逗号分隔列表："Poison, Freeze, Burn, Stun"
    if (s.indexOf(", ") !== -1) {
      var parts = s.split(", ");
      var done = [];
      var hit = 0;
      for (var pi = 0; pi < parts.length; pi++) {
        var seg = translate(parts[pi]);
        if (seg !== null) { done.push(seg); hit++; } else if (parts[pi].trim() !== "") { done.push(parts[pi]); }
      }
      if (hit > 0) return done.join("、");
    }

    // "Monday 01/04/999 11:09"
    m = /^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/.exec(s);
    if (m && MAP[m[1]]) {
      return MAP[m[1]] + s.slice(m[1].length);
    }

    // "[originally x1.5" 这类补充说明
    m = /^\[originally\s*(.+)$/.exec(s);
    if (m) return "（原为 " + m[1];

    // "Select a [medium handle]"
    m = /^Select an? \[(.+)\]$/.exec(s);
    if (m) {
      var sel = translate(m[1]) || wordwise(m[1]) || m[1];
      return "选择一个[" + sel + "]";
    }

    // "- Burn" 这类列表项
    m = /^-\s*(.+)$/.exec(s);
    if (m) {
      var li = translate(m[1]);
      if (li) return "- " + li;
    }

    // "Go to [Catacombs]"
    m = /^(Go to|Travel to|Enter) \[(.+)\]$/.exec(s);
    if (m) {
      var dst = translate(m[2]) || wordwise(m[2]) || m[2];
      return (m[1] === "Enter" ? "进入[" : "前往[") + dst + "]";
    }

    // 拼装名（"Cheap iron dagger"）
    var ww = wordwise(s);
    if (ww) return ww;

    return null;
  }

  // —— 战斗/消息模板 ——（模块级正则，只在 translate 里用，不注册进任何表）
  var MSG_TEMPLATES = [
    [/^lvl (\d+):\s*(.*)$/, function (m) {
      var parts = m[2].split(/\s*,\s*/).filter(function (x) { return x.trim() !== ""; });
      var out = [];
      for (var i = 0; i < parts.length; i++) {
        var t = translate(parts[i]);
        if (t === null) t = parts[i];
        t = String(t).trim();
        if (t && t !== "、" && t !== "，") out.push(t);
      }
      return "等级 " + m[1] + "：" + out.join("，");
    }],
    [/^\+([\d.]+) (.+)$/, function (m) {
      return "+" + m[1] + " " + (STAT_WORDS[m[2]] || tr(m[2]));
    }],
    [/^\[\s*Entering (.+?)\s*\]$/, function (m) { return "[ 进入" + (translate(m[1]) || m[1]) + " ]"; }],
    [/^(.+?) was critically hit by for ([\d.]+) dmg$/, function (m) { return tr(m[1]) + "被暴击，受到 " + m[2] + " 点伤害"; }],
    [/^(.+?) was critically hit for ([\d.]+) dmg$/, function (m) { return tr(m[1]) + "被暴击，受到 " + m[2] + " 点伤害"; }],
    [/^(.+?) was hit by (.+?) for ([\d.]+) dmg$/, function (m) {
      return tr(m[1]) + "被" + tr(m[2]) + "击中，受到 " + m[3] + " 点伤害";
    }],
    [/^(.+?) was hit by for ([\d.]+) dmg$/, function (m) { return tr(m[1]) + "被击中，受到 " + m[2] + " 点伤害"; }],
    [/^(.+?) was hit for ([\d.]+) dmg$/, function (m) { return tr(m[1]) + "受到 " + m[2] + " 点伤害"; }],
    [/^(.+?) missed (.+)$/, function (m) { return tr(m[1]) + "未命中" + tr(m[2]); }],
    [/^(.+?) evaded an attack(?: \(x(\d+)\))?$/, function (m) {
      return tr(m[1]) + "闪避了一次攻击" + (m[2] ? "（x" + m[2] + "）" : "");
    }],
    [/^(.+?) was defeated$/, function (m) { return tr(m[1]) + "被击败"; }],
    [/^(.+?) blocked an attack$/, function (m) { return tr(m[1]) + "格挡了一次攻击"; }],
    [/^(.+) is getting stronger\. Reached level (\d+)$/, function (m) { return tr(m[1]) + "变得更强了。达到等级 " + m[2]; }],
    [/^HP increased by ([\d.]+)$/, function (m) { return "生命上限 +" + m[1]; }],
    [/^Stamina increased by ([\d.]+)$/, function (m) { return "体力上限 +" + m[1]; }],
    [/^Mana increased by ([\d.]+)$/, function (m) { return "法力上限 +" + m[1]; }],
    [/^Strength increased by ([\d.]+)$/, function (m) { return "力量 +" + m[1]; }],
    [/^Agility increased by ([\d.]+)$/, function (m) { return "敏捷 +" + m[1]; }],
    [/^Dexterity increased by ([\d.]+)$/, function (m) { return "灵巧 +" + m[1]; }],
    [/^Intuition increased by ([\d.]+)$/, function (m) { return "直觉 +" + m[1]; }],
    [/^Magic increased by ([\d.]+)$/, function (m) { return "魔力 +" + m[1]; }],
    [/^Skill xp gains increased by ([\d.]+)%$/, function (m) { return "技能经验获取 +" + m[1] + "%"; }],
    [/^Unlocked location (.+)$/, function (m) { return "解锁地点：" + tr(m[1]); }],
    [/^Looted ULTRA RARE "(.+)" x(\d+)$/, function (m) { return "拾取 超稀有「" + tr(m[1]) + "」x" + m[2]; }],
    [/^Looted (.+)$/, function (m) {
      var t = loot_list(m[1]);
      return t ? "拾取" + t : null;
    }],
    [/^Gained (.+)$/, function (m) {
      var t = loot_list(m[1]);
      return t ? "获得" + t : null;
    }],
    [/^Looted "(.+)" x(\d+)$/, function (m) { return "拾取「" + tr(m[1]) + "」x" + m[2]; }],
    [/^Gained "(.+)" x(\d+)$/, function (m) { return "获得「" + tr(m[1]) + "」x" + m[2]; }],
    // 采集结算汇总：'Gained in total: "Wool" x11, "Rat pelt" x2'
    [/^Gained in total: (.+)$/, function (m) {
      var t = loot_list(m[1]);
      return t ? "总计获得：" + t : null;
    }],
    // 活动结束：'Hero finished animal care'
    [/^(.+?) finished (.+)$/, function (m) {
      var who = translate(m[1]);
      var what = translate(m[2]);
      if (who === null || what === null) return null;
      return who + "完成了" + what;
    }],
    // 活动收益：'Hero earned 12' （金额后面跟着金币图标 span，文本节点被截断）
    [/^(.+?) earned (.+)$/, function (m) {
      var who = translate(m[1]);
      if (who === null) return null;
      var amt = translate(m[2]);
      return who + "赚取了 " + (amt === null ? m[2] : amt);
    }],
    // 地点奖励给技能经验：'Hero gained 10xp to Lockpicking'（main.js:982）
    [/^(.+?) gained ([\d.]+)xp to (.+)$/, function (m) {
      return tr(m[1]) + "获得了 " + m[2] + " 点「" + tr(m[3]) + "」经验";
    }],
    // 制作日志
    [/^Crafted (\d+)x \[(.+)\]\. \((\d+) \/ (\d+) success rate\)$/, function (m) {
      return "制作了 " + m[1] + " 个「" + tr(m[2]) + "」（成功 " + m[3] + " / " + m[4] + "）";
    }],
    [/^Crafted (\d+)x \[(.+)\]\.\s*\n+\s*Highest quality = ([\d.]+)% \(x (\d+)\)$/, function (m) {
      return "制作了 " + m[1] + " 个「" + tr(m[2]) + "」\n\n最高品质 = " + m[3] + "%（x " + m[4] + "）";
    }],
    [/^Created (.+?) x(\d+)$/, function (m) { return "制作了「" + tr(m[1]) + "」x" + m[2]; }],
    [/^Created (.+?) \[([\d.]+)% quality\]$/, function (m) {
      return "制作了「" + tr(m[1]) + "」（品质 " + m[2] + "%）";
    }],
    [/^Failed to create (.+)!$/, function (m) { return "制作「" + tr(m[1]) + "」失败！"; }],
    // 配方提示里的「任意某类部件」：'Any handle x1:'
    [/^Any (.+?) x(\d+):$/, function (m) { return "任意「" + tr(m[1]) + "」x" + m[2] + "："; }],
    // 读书动作状态：'Reading the book, 1 hour left'
    // 注意 display.js 的 start_activity_animation 每 600ms 会
    // innerHTML.split(",")[0] + ", N left"，所以译文必须保留英文逗号！
    [/^(.+?), (\d+ (?:minutes?|hours?)) left(\.*)$/, function (m) {
      var head = translate(m[1]);
      if (head === null) head = m[1];
      return head + ", 还剩 " + time_zh(m[2]) + m[3];
    }],
    // 盾牌物品提示：'Can block up to: 2 damage [base: 2]'
    [/^Can block up to: (.+?) damage \[base: (.+?)\]$/, function (m) {
      return "最多可格挡 " + m[1] + " 点伤害（基础 " + m[2] + "）";
    }],
    // 书籍提示：'Time to read: 320 minutes'
    [/^Time to read: (\d+) minutes?$/, function (m) { return "阅读耗时：" + m[1] + " 分钟"; }],
    [/^Reading it provided (.+?) with:$/, function (m) { return "阅读此书将让" + tr(m[1]) + "获得："; }],
    // 读书相关日志（书名译文里已带《》，就别再套「」）
    [/^Finished the book "(.+)"$/, function (m) { return "读完了" + book_zh(m[1]); }],
    [/^Gained (\d+) XP in (.+?) from rereading "(.+)"$/, function (m) {
      return "重读" + book_zh(m[3]) + "获得 " + m[1] + " 点" + tr(m[2]) + "经验";
    }],
    // 队伍变动（main.js:6456-6497）
    [/^(.+?) has joined the party\.$/, function (m) { return tr(m[1]) + "加入了队伍。"; }],
    [/^The (.+?) has been removed from the party\.$/, function (m) {
      // 这里传进来的是 ally_id（如 Skeleton1），末尾数字要去掉才对得上词典
      var raw = m[1];
      var t = tr(raw);
      if (t === raw && /\d$/.test(raw)) t = tr(raw.slice(0, -1));
      return t + "离开了队伍。";
    }],
    [/^(.+?) is already in the party\. How did you manage that\?$/, function (m) {
      return tr(m[1]) + "已经在队伍里了。你是怎么做到的？";
    }],
    [/^Party is full\. Cannot add (.+)\.$/, function (m) { return "队伍已满，无法加入" + tr(m[1]) + "。"; }],
    [/^Nobody named (.+?) is in your party\.$/, function (m) { return "队伍里没有叫" + tr(m[1]) + "的人。"; }],
    [/^Ally with ID (.+?) does not exist\.$/, function (m) { return "ID 为 " + m[1] + " 的同伴不存在。"; }],
    [/^(.+?) fights alone!$/, function (m) { return tr(m[1]) + "独自战斗！"; }],
    [/^Looted: "(.+)"(?: x(\d+))?$/, function (m) { return "拾取「" + tr(m[1]) + "」" + (m[2] ? "x" + m[2] : ""); }],
    // 工作/采集悬浮提示（format_money 的金币 span 会把整句切成多段）
    [/^Available from ([\d.]+) to ([\d.]+)$/, function (m) {
      return "开放时间 " + m[1] + " 点至 " + m[2] + " 点";
    }],
    [/^Pays (.+)$/, function (m) {
      var v = translate(m[1]);
      return "薪酬 " + (v === null ? m[1] : v);
    }],
    [/^per every (.+?) worked$/, function (m) { return "每工作 " + time_zh(m[1]) + "结算一次"; }],
    [/^"(.+?)" skill lvl ([\d.]+) to ([\d.]+)$/, function (m) {
      return "「" + tr(m[1]) + "」技能等级 " + m[2] + " 至 " + m[3];
    }],
    [/^Every (.+?), chance to find:$/, function (m) { return "每 " + time_zh(m[1]) + "，有几率发现："; }],
    [/^x([\d\-]+) "(.+?)" at ([\d.]+)%(?: \(requires skill: lvl (\d+)\))?$/, function (m) {
      return "x" + m[1] + "「" + tr(m[2]) + "」，" + m[3] + "% 几率" + (m[4] ? "（需要技能等级 " + m[4] + "）" : "");
    }],
    [/^x([\d.]+) (.+?) xp gain$/, function (m) { return tr(m[2]) + "经验获取 x" + m[1]; }],
    [/^x([\d.]+) (.+)$/, function (m) { return "x" + m[1] + " " + (STAT_WORDS[m[2]] || tr(m[2])); }],
    // 地点类型减益的简写形式（减益值等于基础值时没有 [base: …]）：'AP x0.37'
    [/^(.+?) x([\d.]+)$/, function (m) {
      var v = translate(m[1]);
      return v === null ? null : v + " x" + m[2];
    }],
    [/^Reduces environmental penalty in (.+?) areas by ([\d.]+)%$/, function (m) {
      return "在" + tr(m[1]) + "区域降低环境惩罚 " + m[2] + "%";
    }],
    [/^(.+?) and (.+)$/, function (m) {
      var a = translate(m[1]);
      var b = translate(m[2]);
      if (a !== null && b !== null) return a + "与" + b;
      return null;
    }],
    [/^Unlocked new skill: (.+)$/, function (m) { return "解锁新技能：「" + tr(m[1]) + "」"; }],
    // 技能升阶（main.js:3770）：'Skill Tough skin upgraded to Wooden skin'
    [/^Skill (.+?) upgraded to (.+)$/, function (m) { return "技能「" + tr(m[1]) + "」升级为「" + tr(m[2]) + "」"; }],
    // 技能分类标签：'Combat skills'（新分类没单独词条时自动拼）
    [/^(.+?) skills$/, function (m) {
      var v = translate(m[1]);
      return v === null ? null : v + "技能";
    }],
    [/^(.+) obtained "(.+)" x(\d+)(?: \(Quality: (\d+)\))?$/, function (m) {
      return tr(m[1]) + "获得了「" + tr(m[2]) + "」x" + m[3] + (m[4] ? "（品质：" + m[4] + "）" : "");
    }],
    [/^(.+) obtained "(.+?) x(\d+)"$/, function (m) {
      return tr(m[1]) + "获得了「" + tr(m[2]) + "」x" + m[3];
    }],
    [/^You can now talk with (?:the )?(.+)$/, function (m) { return "你现在可以与" + tr(m[1]) + "交谈了"; }],
    // 地点通关提示：'You should talk to the Gourmet'（main.js:1029/4140）
    [/^You should talk to (?:the )?(.+)$/, function (m) { return "你应该去找" + tr(m[1]) + "谈谈"; }],
    [/^Quest "(.+)" started\.$/, function (m) { return "任务「" + tr(m[1]) + "」已开始。"; }],
    [/^Gained \+([\d.]+) (.+?) XP from completing quest "(.+)"$/, function (m) {
      return "完成任务「" + tr(m[3]) + "」获得 +" + m[1] + " " + tr(m[2]) + "经验";
    }],
    [/^Obtained ([\d.]+)xp for clearing (.+) for the first time$/, function (m) {
      return "首次通关" + tr(m[2]) + "，获得 " + m[1] + " 经验";
    }],
    [/^Obtained additional ([\d.]+)xp for clearing (.+)$/, function (m) {
      return "再次通关" + tr(m[2]) + "，获得额外 " + m[1] + " 经验";
    }],
    // 技能奖励版：'Obtained additional 100 Fate Mastery skill xp for clearing Frostbitten Knight'
    [/^Obtained additional ([\d.]+) (.+?) skill xp for clearing (.+)$/, function (m) {
      return "再次通关「" + tr(m[3]) + "」，额外获得 " + m[1] + " 点「" + tr(m[2]) + "」技能经验";
    }],
    [/^level (\d+)\/(\d+)$/i, function (m) { return "等级 " + m[1] + "/" + m[2]; }],
    [/^(.+?) has reached level (\d+)$/, function (m) { return "「" + tr(m[1]) + "」达到等级 " + m[2]; }],
    [/^Skill milestones: \+(\d+)$/, function (m) { return "技能里程碑：+" + m[1]; }],
    [/^Multiplies hit chance by ([\d.]+)$/, function (m) { return "命中率乘以 " + m[1]; }],
    [/^Multiplies your evasion chance by ([\d.]+)$/, function (m) { return "闪避率乘以 " + m[1]; }],
    [/^Multiplies damage against (.+?) enemies by ([\d.]+)$/, function (m) { return "对" + tr(m[1]) + "敌人的伤害乘以 " + m[2]; }],
    [/^Multiplies drop chances? from (.+?) by ([\d.]+)$/, function (m) { return tr(m[1]) + "的掉落几率乘以 " + m[2]; }],
    [/^Multiplies (.+) by ([\d.]+)$/, function (m) { return tr(m[1]) + "乘以 " + m[2]; }],
    [/^Thanks to (.+?) reaching new milestone, (.+?) gained:$/, function (m) {
      return "由于「" + tr(m[1]) + "」达到新的里程碑，" + tr(m[2]) + "获得了：";
    }],
    // 地点行动
    [/^Quick return to \[(.+)\]$/, function (m) { return "快速返回[" + tr(m[1]) + "]"; }],
    [/^You have learned a new stance: "(.+)"$/, function (m) { return "你学会了新架势：「" + tr(m[1]) + "」"; }],
    [/^You have learned a new magic: "(.+)"$/, function (m) { return "你学会了新魔法：「" + tr(m[1]) + "」"; }],
    [/^Rewards: ([A-Za-z ]+): (.+)$/, function (m) {
      return "奖励：" + (MAP[m[1]] || tr(m[1])) + " " + tr(m[2]);
    }],
    [/^Rewards: (.+)$/, function (m) { return "奖励：" + tr(m[1]); }],
    [/^Getting ([\d.]+) base xp per in-game minute to (.+?) \(([^)]+)\)(?: \| Cost: ([\d.]+) (.+))?$/, function (m) {
      return "每分钟 " + m[1] + " 点基础经验 → " + tr(m[2]) + "（" + tr(m[3]) + "）" + (m[4] ? " ｜ 消耗 " + m[4] + " " + tr(m[5]) : "");
    }],
    [/^Getting ([\d.]+) base xp per gathering cycle to (.+?) \(([^)]+)\)$/, function (m) {
      return "每采集周期 " + m[1] + " 点基础经验 → " + tr(m[2]) + "（" + tr(m[3]) + "）";
    }],
    [/^Next earnings in: (.+)$/, function (m) { var t = translate(m[1]); return "下次收益：" + (t === null ? m[1] : t); }],
    [/^There's not enough time left to earn more, but (.+?) might still learn something\.\.\.$/, function (m) {
      return "剩下的时间不够再赚收益了，但" + tr(m[1]) + "也许还能学到点什么……";
    }],
    [/^Finish (.+)$/, function (m) { return "结束" + tr(m[1]); }],
    [/^\(earnings: (.+)\)$/, function (m) { return "（收益：" + tr(m[1]) + "）"; }],
    [/^You can now trade with (.+)$/, function (m) { return "你现在可以与" + tr(m[1]) + "交易了"; }],
    [/^Unlocked activity "(.+)" in location "(.+)"$/, function (m) {
      return "解锁活动「" + tr(m[1]) + "」（地点：" + tr(m[2]) + "）";
    }],
    [/^Trade with (?:the )?(.+)$/, function (m) { return "与" + tr(m[1]) + "交易"; }],
    [/^Clear (.+)$/, function (m) { return "完成" + tr(m[1]); }],
    [/^Enter (.+)$/, function (m) { return "进入" + tr(m[1]); }],
    [/^Requires (.+?) x (\d+)$/, function (m) { return "需要 " + tr(m[1]) + " x" + m[2]; }],
    // 任务条件列表项：'Requires Farming skill level 2'
    [/^Requires (.+?) skill level (\d+)$/, function (m) { return "需要「" + tr(m[1]) + "」技能等级 " + m[2]; }],
    [/^([\d.]+) Hero XP$/, function (m) { return m[1] + " 英雄经验"; }],
    [/^([\d.]+) (.+) Skill XP$/, function (m) { return m[1] + " " + tr(m[2]) + "技能经验"; }],
    [/^Item: (.+?) x(\d+)$/, function (m) { return "物品：" + tr(m[1]) + " x" + m[2]; }],
    [/^Item: (.+)$/, function (m) { return "物品：" + tr(m[1]); }],
    [/^Unlock: (.+)$/, function (m) { return "解锁：" + tr(m[1]); }],
    [/^(?:Talk to|Speak to|Speak with) (?:the )?(.+)$/, function (m) { return "与" + tr(m[1]) + "交谈"; }],
    [/^Return to (?:the )?(.+)$/, function (m) { return "返回" + tr(m[1]); }],
    [/^Go back to (?:the )?(.+)$/, function (m) { return "返回" + tr(m[1]); }],
    [/^Run around (?:the )?(.+)$/, function (m) { return "在" + tr(m[1]) + "周围转悠"; }],
    [/^Face the \[(.+)\]$/, function (m) { return "面对[" + tr(m[1]) + "]"; }],
    [/^Face the (.+)$/, function (m) { return "面对" + tr(m[1]); }],
    [/^Fight (?:the )?(.+)$/, function (m) { return "与" + tr(m[1]) + "战斗"; }],
    [/^Explore (?:the )?(.+)$/, function (m) { return "探索" + tr(m[1]); }],
    [/^Search (?:the )?(.+)$/, function (m) { return "搜查" + tr(m[1]); }]
  ];

  function tr(s) {
    var v = translate(s);
    return v === null ? s : v;
  }

  /** 书名：词典里的书名已带《》，原样返回；没有书名号才补「」 */
  function book_zh(s) {
    var t = tr(s);
    return /^[《「]/.test(t) ? t : "「" + t + "」";
  }

  /**
   * 拾取汇总：'"Rat fang" x1 (+1), "Rat pelt" x2'
   * 每个条目可带 (+新增数量) 后缀。
   */
  function loot_list(s) {
    var parts = s.split(", ");
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var mm = /^"(.+)" x(\d+)(?: \(\+(\d+)\))?$/.exec(parts[i].trim());
      if (!mm) return null;
      out.push("「" + tr(mm[1]) + "」x" + mm[2] + (mm[3] ? "（+" + mm[3] + "）" : ""));
    }
    return out.length ? out.join("，") : null;
  }

  var _translate = translate;
  translate = function (s) {
    // 里程碑行、拾取/获得汇总行、读书倒计时行要优先走模板，
    // 否则会被下面的「逗号列表」规则按 ", " 拆碎（读书行一拆就成「正在读书、1 hour left」）
    if (/^(lvl \d+|Looted |Gained |Rewards: |Reading the book, |Re-reading the book, )/.test(s)) {
      for (var i0 = 0; i0 < MSG_TEMPLATES.length; i0++) {
        var m0 = MSG_TEMPLATES[i0][0].exec(s);
        if (m0) {
          var o0 = MSG_TEMPLATES[i0][1](m0);
          if (o0) return o0;
        }
      }
    }
    var r = _translate(s);
    if (r !== null) return r;
    for (var i = 0; i < MSG_TEMPLATES.length; i++) {
      var m = MSG_TEMPLATES[i][0].exec(s);
      if (m) {
        var out = MSG_TEMPLATES[i][1](m);
        if (out) return out;
      }
    }
    return null;
  };

  function translateWithSpace(node) {
    var raw = node.nodeValue;
    if (!raw) return false;
    var lead = raw.match(/^\s*/)[0];
    var trail = raw.match(/\s*$/)[0];
    var core = raw.slice(lead.length, raw.length - trail.length);
    if (!core) return false;
    var key = core;
    var out = cache[key] !== undefined ? cache[key] : translate(core);
    putCache(key, out);
    if (out === null || out === core) return false;
    node.nodeValue = lead + out + trail;
    return true;
  }

  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 0 };
  var ATTRS = ["title", "placeholder", "alt", "aria-label"];

  function skipNode(node) {
    var p = node.parentNode;
    while (p && p.nodeType === 1) {
      if (p.classList && (p.classList.contains("material-icons") || p.classList.contains("no-translate"))) return true;
      p = p.parentNode;
    }
    return false;
  }

  function do_text(node) {
    if (!node) return;
    var raw = node.nodeValue;
    if (!raw || !/[A-Za-z]/.test(raw)) return;
    var parent = node.parentNode;
    if (parent && parent.nodeType === 1 && SKIP[parent.tagName] === 1) return;
    if (skipNode(node)) return;
    translateWithSpace(node);
  }

  /**
   * 结束按钮旁的收益框：游戏写的是 `(earnings: ` + 金币 span + `)`，
   * 括号被拆在不同文本节点里，单个节点凑不出 `(earnings: …)`，
   * 所以按元素整体把首尾括号换掉（保留金币 span 的颜色，币种字母不动）。
   */
  function fix_earnings_box(el) {
    if (!el || el.nodeType !== 1 || el.id !== "action_end_earnings") return false;
    var h = el.innerHTML;
    var m = /^\(earnings: ([\s\S]*)\)$/.exec(h);
    if (!m) return false;
    var body = m[1];
    if (body.indexOf("<") === -1) body = tr(body);
    el.innerHTML = "（收益：" + body + "）";
    return true;
  }

  function do_attrs(el) {
    if (!el || el.nodeType !== 1 || !el.getAttribute) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i];
      var v = el.getAttribute(a);
      if (!v || !/[A-Za-z]/.test(v)) continue;
      var out = translate(v);
      if (out !== null && out !== v) el.setAttribute(a, out);
    }
    if (el.tagName === "INPUT" && (el.type === "button" || el.type === "submit")) {
      var bv = el.value;
      if (bv && /[A-Za-z]/.test(bv)) {
        var bo = translate(bv);
        if (bo !== null && bo !== bv) el.value = bo;
      }
    }
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { do_text(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    var els = root.querySelectorAll ? root.querySelectorAll("*") : [];
    for (var i = 0; i < els.length; i++) {
      fix_earnings_box(els[i]);
      do_attrs(els[i]);
    }
    if (root.nodeType === 1) { fix_earnings_box(root); do_attrs(root); }
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var n;
    var batch = [];
    while ((n = walker.nextNode())) batch.push(n);
    for (var j = 0; j < batch.length; j++) do_text(batch[j]);
  }

  function on_mutations(records) {
    for (var i = 0; i < records.length; i++) {
      var rec = records[i];
      if (rec.type === "characterData") { do_text(rec.target); continue; }
      if (rec.type === "attributes") { do_attrs(rec.target); continue; }
      for (var j = 0; j < rec.addedNodes.length; j++) {
        var node = rec.addedNodes[j];
        if (node.nodeType === 3) do_text(node);
        else if (node.nodeType === 1) walk(node);
      }
      if (rec.target && rec.target.nodeType === 1) fix_earnings_box(rec.target);
    }
  }

  function start() {
    walk(document.documentElement);
    var observer = new MutationObserver(on_mutations);
    observer.observe(document.documentElement, {
      childList: true, subtree: true,
      characterData: true,
      attributes: true, attributeFilter: ATTRS
    });
    if (document.title) {
      var t = translate(document.title);
      if (t) document.title = t;
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }

  window.__zh_patch = { version: "exprpg-zh-1", translate: translate, dict: MAP, count: Object.keys(MAP).length };
})();
