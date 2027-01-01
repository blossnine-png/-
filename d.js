// 伴生帝兵 v2.0.0
(async function setupDibing() {
  const host = window.parent || window;
  const doc = host.document;
  const runtimeKey = '__banshengDibingDispose';
  host[runtimeKey]?.();

  const bookName = '伴生帝兵拓展';
  const key = '伴生帝兵';
  const fortuneDefaults = {
    类型: '被动',
    效果: '与宿主伴生的残缺帝兵，器身未合、尚待修补与唤醒，当前无法直接催动其威能。',
    使用状态: '常驻',
    压制状态: '正常',
  };
  const techniqueName = '帝玄归元诀';
  const techniqueDefaults = {
    类型: '天阶-无属性辅助',
    境界: '入门',
    熟练度: 0,
    描述: '玄觞初醒时，帝兵断纹映出归元诀的首段，后三段仍缺。依首段静心调息，可令呼吸与经脉运转相合，使吐纳渐趋平稳。',
  };
  const techniqueChapters = [
    { level: '入门', title: '归元引息', threshold: '初醒', unlock: '玄觞初醒时传下',
      summary: '静心调息，辅助吐纳。',
      effect: '静心调息，使呼吸与经脉运转相合，辅助吐纳。' },
    { level: '小成', title: '玄罡护元', threshold: '金丹期', unlock: '玄觞晋入金丹期后显现',
      summary: '护住一人，削弱一次冲击。',
      effect: '主动凝出一道短时护幕，护住自己或近旁一人，削弱一次冲击；交锋中依《道渊》天道战斗审查与境界压制律裁定。' },
    { level: '大成', title: '凝息成锋', threshold: '化神期', unlock: '玄觞晋入化神期后显现',
      summary: '凝出一道短击，攻向单个目标。',
      effect: '调动一小股自身灵息凝成短击，攻向单个目标。消耗与命中依当下交手情况与《道渊》天道战斗审查裁定。' },
    { level: '圆满', title: '兵中藏法', threshold: '合体期', unlock: '玄觞晋入合体期后显现',
      summary: '藏一式术法于帝兵，交由玄觞操控。',
      effect: '玩家把一式已掌握且能施展的术法藏入帝兵，存入时结清消耗。帝兵一次藏一式，留存一日。玄觞可依战况引发或散去，目标、距离与效果按原术法与《道渊》天道战斗审查裁定。' },
  ];
  const initialRecord = { 器形: '', 器形描述: '', 状态: '残缺', 帝灵修为: '' };
  const itemDefaults = {
    等级: '极品仙器（帝兵）',
    类型: '攻伐',
    损耗度: 80,
    状态: '不可用',
    描述: '此兵与你伴生，如今器身残缺。你眼下尚无法催动它的威能。几道旧纹止于断处。',
  };
  const spiritRealms = ['', '炼气期', '筑基期', '金丹期', '元婴期', '化神期', '炼虚期', '合体期', '大乘期', '渡劫期', '真仙境', '金仙境', '玄仙境', '仙帝境'];
  const mortalLastRealm = '渡劫期';
  const lastRealm = spiritRealms.at(-1);
  const realmAbilities = {
    炼气期: '兵纹辨析 · 霜息灵觉',
    筑基期: '辨材鉴器 · 霜气稳脉',
    金丹期: '霜华护主 · 器识预警',
    元婴期: '神识霜刺 · 兵影协防',
    化神期: '霜纹小域 · 断纹溯源',
    炼虚期: '虚空截锋 · 器魂镇压',
    合体期: '玄霜实域 · 藏法御机',
    大乘期: '帝纹镇界 · 咫尺挪移',
    渡劫期: '一丝仙威 · 护道抗劫',
    真仙境: '基础仙则 · 仙纹初醒',
    金仙境: '霜丝断空 · 藏法升华',
    玄仙境: '兵界覆压 · 易规破禁',
    仙帝境: '帝道本源 · 帝兵归位',
  };
  const inXianWorld = (data) => String(data?.stat_data?.主角?.所在界 || '玄天界').includes('仙界');
  function nextRealm(realm,data) {
    const index = spiritRealms.indexOf(realm);
    const cap = spiritRealms.indexOf(inXianWorld(data) ? lastRealm : mortalLastRealm);
    return index > 0 && index < cap ? spiritRealms[index+1] : '';
  }
  const canAscendFrom = (realm,data) => Boolean(nextRealm(realm,data));
  // 《道渊》对应破境丹；凡人九境（炼气至渡劫）两界皆可晋升，仙人四境（真仙至仙帝）仅在主角位于仙界时解锁。
  const promotionPills = {
    炼气期: '筑基丹', 筑基期: '凝金丹', 金丹期: '化婴丹', 元婴期: '相生神游丹',
    化神期: '虚合破元丹', 炼虚期: '天罡合体丹', 合体期: '虚灵丹',
    渡劫期: '渡劫仙丹', 真仙境: '蕴仙升极丹', 金仙境: '化界真金丹', 玄仙境: '玄道帝基丹',
  };
  const pillNames = new Set(Object.values(promotionPills));
  const repairRanges = { 弥隙: [1, 3], 续纹: [4, 6], 铸身: [7, 10] };
  const chapterThresholds = ['炼气期', '金丹期', '化神期', '合体期'];
  const chapterNames = ['首段', '第二段', '第三段', '末段'];
  const forms = {
    剑: '一柄残缺的剑。',
    刀: '一柄残缺的刀。',
    枪: '一杆残缺的枪。',
    戟: '一杆残缺的戟。',
  };
  const formTag = '[DibingForm]';
  const storyTag = /\[DibingEvent\]([\s\S]*?)\[\/DibingEvent\]/;
  const stateTag = /\[DibingState\]([\s\S]*?)\[\/DibingState\]/;
  const promptId = 'bansheng-dibing-current-record';
  const scaling = /(?:炼气|筑基|金丹|元婴|化神|炼虚|合体|大乘|渡劫|真仙|金仙|玄仙|仙帝|超脱)[初中后期境层大圆满一二三四五六七八九十\d\s]*(?:级别|层次|层级)?(?:的|之)?\s*(?:灵力|法力|仙元|战力|灵压|神识|威能|实力)/u;
  const iconPaths = {
  "mark": [
    "0 0 48 54",
    "<g fill=\"none\" stroke=\"currentColor\"><path d=\"M4 16 24 3l20 13v21L24 51 4 37Z\" opacity=\".68\"/><path d=\"M7 18 24 7l17 11v16L24 47 7 35Z\" opacity=\".29\"/><path d=\"M10 34 24 43l14-9M9 17l7 4M39 17l-7 4\" opacity=\".72\"/></g><path d=\"m24 9 3.3 17.7-3.3 4.8-3.3-4.8Z\" fill=\"currentColor\"/><path d=\"m12 21 7.4 3.2 4.6 10.2 4.6-10.2L36 21l-6.8 9L24 39l-5.2-9Z\" fill=\"currentColor\"/><path d=\"m21 36 3 3 3-3M24 40v3\" fill=\"none\" stroke=\"currentColor\"/>"
  ],
  "pulse": [
    "0 0 24 24",
    "<path d=\"M2.5 13h4l3.1-7.6 4.3 13.2 3.1-8 2 2.4h2.5\"/>"
  ],
  "plug": [
    "0 0 24 24",
    "<path d=\"m8 13-2 2a3.5 3.5 0 0 0 5 5l3-3m2-6 2-2a3.5 3.5 0 0 0-5-5l-3 3M8 10l6 6m-3-3 3-3\"/>"
  ],
  "up": [
    "0 0 24 24",
    "<path d=\"m5.5 15 6.5-6.5 6.5 6.5\"/>"
  ],
  "down": [
    "0 0 24 24",
    "<path d=\"m6 9 6 6 6-6\"/>"
  ],
  "right": [
    "0 0 24 24",
    "<path d=\"M3 12h17m-6-6 6 6-6 6\"/>"
  ],
  "cornerArrow": [
    "0 0 24 24",
    "<path d=\"M6 18 18 6M7 6h11v11\"/>"
  ],
  "book": [
    "0 0 24 24",
    "<path d=\"M3 5c3.4-1.3 6.7-.8 9 1.6 2.3-2.4 5.6-2.9 9-1.6v13.9c-3.6-1.1-6.3-.6-9 1.2-2.7-1.8-5.4-2.3-9-1.2Z\"/><path d=\"M12 7v13M6 9l3 .5m6 0 3-.5\"/>"
  ],
  "journal": [
    "0 0 24 24",
    "<path d=\"M5 20h15M6 17l1.2-4.7L17.5 3l3.3 3.4L10.4 16ZM14.7 5.7l3.3 3.4\"/>"
  ],
  "sun": [
    "0 0 24 24",
    "<circle cx=\"12\" cy=\"12\" r=\"4.1\"/><path d=\"M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2\"/>"
  ],
  "flower": [
    "0 0 24 24",
    "<path d=\"M12 18c-3-3-4.5-6.7 0-12 4.5 5.3 3 9 0 12Zm0 0C6.1 18 3.2 14.1 3 9c5.3.4 8.3 3.8 9 9Zm0 0c5.9 0 8.8-3.9 9-9-5.3.4-8.3 3.8-9 9Z\"/><path d=\"M6 20h12\"/>"
  ],
  "ascend": [
    "0 0 36 28",
    "<path d=\"m18 2 4 6-4 5-4-5Z\" fill=\"currentColor\" fill-opacity=\".17\"/><path d=\"m2 10 7 2 9 9 9-9 7-2M7 6l5 2 6 7 6-7 5-2M7 18l4 1 7 6 7-6 4-1\"/>"
  ],
  "eye": [
    "0 0 24 24",
    "<path d=\"M2 12s4.5-6.5 10-6.5S22 12 22 12s-4.5 6.5-10 6.5S2 12 2 12Z\"/><circle cx=\"12\" cy=\"12\" r=\"2.6\"/>"
  ],
  "gear": [
    "0 0 24 24",
    "<path d=\"M9.7 3.5 10.3 2h3.4l.6 1.5.4 1.1 1.8 1 2.6-.4 1.7 2.9-1.6 2.1v3.5l1.6 2.2-1.7 2.9-2.6-.4-1.8 1-.4 1.1-.6 1.5h-3.4l-.6-1.5-.4-1.1-1.8-1-2.6.4-1.7-2.9 1.6-2.2v-3.5L3.2 8.1l1.7-2.9 2.6.4 1.8-1Z\"/><circle cx=\"12\" cy=\"12\" r=\"3.4\"/>"
  ]
};
  const assetRoot = 'https://cdn.jsdelivr.net/gh/blossnine-png/-@db-art-1.5.0/';
  const assetFallback = 'https://raw.githubusercontent.com/blossnine-png/-/db-art-1.5.0/';
  const imageNames = ['sword','dao','spear','halberd','mist','silk','filigree','moonlake','portrait'];
  const artwork = Object.fromEntries(imageNames.map(name => [name, assetRoot + name + '.webp']));
  const portrait = artwork.portrait;
  const css = `
.frame .journal-tabs,.frame .managebar{display:flex;gap:12px;align-items:center;font-size:clamp(14px,1.4vw,19px);color:#d7bdd8}
.frame .journal-tabs button,.frame .managebar button{cursor:pointer;padding:7px 0;white-space:nowrap}
.frame .journal-tabs button:last-child,.frame .managebar button:last-child{margin-left:auto;font-size:14px;color:#ecc582}
.frame .managebar{font-size:14px;background:#24172dee}
.frame .reader.record-panel{display:flex;flex-direction:column;overflow:hidden;min-height:0}
.record-panel>.journal-tabs,.record-panel>.managebar{flex:none}
.frame .record-panel>.journal-tabs{margin:0;flex-wrap:nowrap;border-bottom:1px solid #dfb57450}
.frame .record-panel>.journal-tabs button:hover:enabled{background:transparent;color:#fff2c9;text-shadow:0 0 8px #ffbf747a}
.record-panel>.armory-log li:first-child{border-top:0}
.record-panel>.armory-log{scroll-padding-top:3px}
.record-panel>.armory-log{flex:1;min-height:0;overflow:auto;scrollbar-width:thin;scrollbar-color:#a88763 #271b32;overscroll-behavior:contain}
.record-panel>.armory-log:focus-visible{outline:1px solid #eac684;outline-offset:1px}
.frame .managebar[hidden]{display:none}
.frame .journal-tabs .chosen{color:#ffe3a3;border-bottom:1px solid #ffd198}
.frame .armory-log .trash{grid-area:1/2/3/3;padding:7px;color:#efb8a8;cursor:pointer}
.frame .armory-log input{appearance:auto;accent-color:#dba95b;width:16px;height:16px;vertical-align:middle;margin-right:8px}

.spirit-controls{display:flex;align-items:center;gap:14px;justify-content:space-evenly;margin:10px 0 14px;padding:5px 8px;border:1px solid #bb916c66;background:radial-gradient(ellipse at 20% 55%,#a977d34d,transparent 55%),#170b22aa;border-radius:6px}
.spirit-controls .model{width:var(--pet);height:var(--pet-h);flex:none;filter:drop-shadow(0 2px 4px #140c26) drop-shadow(0 0 9px #c891f65c)}
.sizing{display:grid;gap:7px;font:16px var(--serif);letter-spacing:1px;color:#ffe4ad;padding:9px 0}
.sizing small{color:#d5bbdc;letter-spacing:0;font:12px var(--nums)}
.sizing div{display:flex;border:1px solid #b18d72;border-radius:5px;overflow:hidden}
.sizing button{flex:1;min-width:40px;padding:7px 0;cursor:pointer;background:#372242}
.sizing button:focus-visible{outline:2px solid white;outline-offset:-3px}
.sizing button[aria-pressed=true]{background:linear-gradient(135deg,#ffdfaa,#d5a668);color:#2b1438;font-weight:bold}
.sizing button+button{border-left:1px solid #b18d7299}
.sizing select{font:14px var(--serif);padding:5px 6px;color:#f8dca5;border:1px solid #896576;border-radius:4px;background:#281832;cursor:pointer}
@media(max-width:370px){.sizing button{min-width:34px}.spirit-controls{gap:6px;padding-inline:4px}}

:host{--pet:78px;--pet-h:104px}.spirit-controls{max-width:100%}.sheet.detail-api{max-height:90dvh;overflow:auto}.armory-log li p{overflow-wrap:anywhere}

:host{
  --night:#180f23; --ink:#251a32; --line:#8c7057; --gold:#eccb8e;
  --paper:#f3e6ce; --soft:#d5c8dc; --amethyst:#d8b6ff; --lilac:#e1afee;
  --serif:"Noto Serif SC","SimSun",serif; --sans:"Microsoft YaHei","Noto Sans SC",sans-serif;
  --brush:"STXingkai","KaiTi",var(--serif); --nums:"Bahnschrift","Consolas",sans-serif;
  --scene:var(--db-sword,none);
  --moonlake:var(--db-moonlake,none);
}
*{box-sizing:border-box}
button, input{font:inherit; color:inherit; border:0; outline:0; background:transparent}
h1, h2, h3, p{margin:0}
button{padding:0}
i, em{font-style:normal}
svg{display:block}
.icon{width:18px;height:18px;flex:none;fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round;stroke-width:1.55}
.frame{position:relative; margin:auto; max-width:1600px; border:1px solid #98784e; box-shadow:0 12px 30px #0a041299,0 0 0 4px #170f1f,0 0 0 5px #4c394e; background:linear-gradient(140deg,#32223e,#1b1427 60%,#2b1a34)}
.corners{position:absolute;inset:-1px;pointer-events:none;z-index:5}
.corners i{position:absolute;width:30px;height:30px;border-top:2px solid #eac285;border-left:2px solid #eac285;left:0;top:0}
.corners i::after{content:"";position:absolute;left:4px;top:4px;width:8px;height:8px;border-top:1px solid #c99c68;border-left:1px solid #c99c68}
.corners i:nth-child(2){left:auto;right:0;transform:rotate(90deg)}
.corners i:nth-child(3){left:auto;top:auto;right:0;bottom:0;transform:rotate(180deg)}
.corners i:nth-child(4){top:auto;bottom:0;transform:rotate(270deg)}
.head{position:relative;display:grid;grid-template-columns:minmax(max-content,1fr) auto auto minmax(max-content,.67fr);grid-template-areas:"brand changes nav tools";align-items:center;gap:28px;height:83px;padding:0 25px;border-bottom:1px solid #735a62;background:linear-gradient(100deg,#35213f,#22182d 44%,#302039)}
.head:after{content:"";position:absolute;height:1px;bottom:-3px;left:0;right:0;background:linear-gradient(90deg,transparent,#dbb78052,transparent)}
.brand{grid-area:brand;display:flex;align-items:center;gap:14px;white-space:nowrap}
.brand-mark{width:47px;height:53px;color:#f1ce91;flex:none}
.brand h1{text-shadow:0 1px 4px #24162d;font-family:var(--serif);font-size:29px;font-weight:650;letter-spacing:3px;color:#f5e4c2;line-height:1}
.changes{grid-area:changes;display:flex;align-items:center;justify-content:center;gap:8px;border:1px solid #b58ace96;background:#573967a1;color:#e7cfff;border-radius:3px;padding:7px 10px;white-space:nowrap;font-size:13px}
.changes .icon{width:16px;height:16px;color:#e3beff}
.changes strong{border-left:1px solid #c796d77d;padding-left:8px;font:600 14px var(--nums);color:#f0dcff}
.changes strong small{margin-left:3px;font:450 11px var(--sans);color:#dec7fa}
.main-nav{grid-area:nav;display:flex;align-items:stretch;height:100%;gap:18px}
.nav-item{position:relative;font:520 17px var(--serif);letter-spacing:2px;padding:0 8px;white-space:nowrap;color:#d7cadf;display:grid;place-items:center}
.nav-item.active{color:#ffde9e}
.nav-item.active:before{content:"";position:absolute;inset:0 -3px;background:linear-gradient(0deg,#d9af7126,transparent 67%)}
.nav-item.active:after{content:"";position:absolute;height:2px;bottom:0;left:3px;right:3px;background:linear-gradient(90deg,transparent,#e0b673 25% 75%,transparent)}
.nav-item.active i{position:absolute;bottom:-2px;left:calc(50% - 3px);width:6px;height:6px;transform:rotate(45deg);border:1px solid #fce1a8;background:#ddb57b;z-index:1}
.tools{grid-area:tools;display:flex;align-items:center;justify-content:flex-end;gap:12px}
.api-launch{display:flex;align-items:center;gap:8px;color:#e4d7df;font-size:13px;white-space:nowrap}
.api-launch .icon{color:var(--gold);width:16px;height:16px}
.fold{margin-left:2px;border-left:1px solid #a58b9c55;padding-left:13px;color:#e6c491;display:grid;place-items:center;height:24px}
.fold .icon{width:16px;height:16px;stroke-width:2}
.board{padding:17px;display:grid;grid-template-columns:minmax(0,2.53fr) minmax(290px,1fr);gap:14px;grid-template-areas:"hero spirit" "lower spirit";grid-template-rows:auto auto}
.hero{grid-area:hero;position:relative;isolation:isolate;overflow:hidden;border:1px solid #ab8a5b;aspect-ratio:2.12;background:#20142c}
.hero-art, .hero-shade, .portrait img, .portrait:after{position:absolute}
.hero-art{inset:0;background-image:var(--scene);background-position:50% 50%;background-size:cover}
.hero-shade{inset:0;background:linear-gradient(90deg,#110a1cb5 0%,#150c2157 29%,transparent 55%),linear-gradient(0deg,#1b1023b5,transparent 24%)}
.hero-line{position:absolute;inset:7px;border:1px solid #e9c88842;pointer-events:none}
.hero-line:before, .hero-line:after{content:"";position:absolute;height:3px;width:3px;background:#eed19b;transform:rotate(45deg);top:-2px;left:-2px}
.hero-line:after{left:auto;top:auto;bottom:-2px;right:-2px}
.weapon-type{position:absolute;top:34px;left:34px;display:flex;align-items:center;gap:11px;color:#e9d6b8;font:500 15px var(--serif);letter-spacing:2px}
.weapon-type:before{content:"";width:29px;height:1px;background:linear-gradient(90deg,#b38952,#f9d994)}
.hero-copy{position:absolute;left:33px;top:42%;transform:translateY(-24%)}
.title-line{display:flex;align-items:center;gap:13px}
.weapon-title{font:400 clamp(54px,5.1vw,85px)/1.08 var(--brush);letter-spacing:0;color:#fdeccd;text-shadow:0 3px 12px #120923,0 0 30px #24142a}
.seal{color:#ffebbd;font:500 13px/1.13 var(--serif);letter-spacing:1px;padding:4px 2px 3px 3px;writing-mode:vertical-rl;border:1px solid #d2ad79;border-radius:2px;outline:1px solid #9c775c;outline-offset:1px;background:#58334d;box-shadow:inset 0 0 0 2px #794f67}
.weapon-note{margin:16px 0 0 3px;color:#e4d6e7;font:400 15px/1.9 var(--serif);letter-spacing:1px;text-shadow:0 1px 6px #1a0f23}
.hero-act{position:absolute;left:36px;bottom:34px;display:flex;align-items:center;gap:13px;padding:10px 16px;background:linear-gradient(108deg,#f7dea9,#d6ab6d);color:#352238;box-shadow:inset 0 0 0 1px #fadd9f,inset 0 0 0 3px #946a4977;clip-path:polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px);font:650 15px var(--serif);letter-spacing:1px}
.hero-act .icon{width:16px;height:16px}
.lower{grid-area:lower;min-width:0;display:grid;grid-template-columns:1.13fr 1fr;gap:14px}
.book, .journal{min-width:0;position:relative;overflow:hidden;padding:19px 22px 18px;min-height:153px}
.section-label{font:550 13px var(--sans);letter-spacing:1px;display:flex;align-items:center;gap:8px}
.section-label .icon{width:16px;height:16px}
.book{background:radial-gradient(ellipse at 76% 0%,#7959866b,transparent 62%),repeating-linear-gradient(165deg,#e3bca410 0 1px,transparent 1px 5px),repeating-linear-gradient(18deg,#c9a9d60b 0 1px,transparent 1px 4px),linear-gradient(103deg,#442959,#563769 57%,#392642);color:#f9dea5;border:1px solid #b7956b;box-shadow:inset 0 0 0 4px #4f375a88,inset 0 0 0 5px #b7957280}
.book:before{content:"";position:absolute;left:9px;top:0;bottom:0;width:2px;background:#e6c28f5c}
.book .section-label{color:#e4d3e7}
.book h3{text-shadow:0 1px 5px #281630;position:relative;font:650 28px var(--serif);letter-spacing:2px;margin:10px 0 12px}
.book-line{display:flex;align-items:center;gap:11px;font-size:13px;color:#eadddf;z-index:1;position:relative}
.step{display:inline-flex;align-items:center;justify-content:center;border:1px solid #bb967b;padding:1px 7px;color:#f7dda9;font:600 12px/1.55 var(--serif)}
.section-open{position:absolute;right:17px;top:17px;opacity:.85}
.section-open .icon{width:16px;height:16px}
.journal{background:linear-gradient(110deg,#34243f,#251a2f);border:1px solid #796373}
.journal .section-label{color:#e7c994}
.journal-row{margin-top:12px;padding-left:12px;position:relative;font:400 15px var(--serif);letter-spacing:.5px;display:flex;align-items:center;justify-content:space-between;gap:8px;color:#e7dce9}
.journal-row:before{content:"";position:absolute;left:0;top:45%;height:4px;width:4px;transform:rotate(45deg);background:#d0a66f}
.journal-row+.journal-row{margin-top:10px}
.journal-row small{font:400 11px var(--sans);color:#c5b3cb;white-space:nowrap}
.journal .section-open{color:#d1af85}
.spirit{grid-area:spirit;min-width:0;display:flex;flex-direction:column;border:1px solid #ac8f69;background:linear-gradient(135deg,#34243e,#2b1d34 55%,#2e2037);position:relative}
.portrait{position:relative;flex:1;min-height:210px;overflow:hidden;background:#332639}
.portrait img{height:auto;width:123%;max-width:none;left:-19%;top:-13%}
.portrait:after{content:"";inset:0;background:linear-gradient(0deg,#2c1e36 1%,#291b34b3 12%,transparent 45%),linear-gradient(90deg,#2a1c393b,transparent 60%)}
.awake{position:absolute;right:15px;top:15px;z-index:1;border:1px solid #d6bdd98c;border-radius:2px;padding:4px 8px;background:#30203ac9;color:#f4e6ee;display:flex;align-items:center;gap:6px;font-size:11px;letter-spacing:1px}
.small-gem{width:5px;height:5px;transform:rotate(45deg);background:#e4c6fd;box-shadow:0 0 6px #c096e2}
.spirit-title{position:absolute;z-index:1;bottom:4px;left:24px;display:flex;gap:12px;align-items:center}
.spirit-title .identity{writing-mode:vertical-rl;letter-spacing:2px;font:500 13px var(--serif);color:#f5e1bf;border-left:1px solid #cca26f;padding-left:5px}
.spirit-title h2{color:#fff0dc;font:400 53px/1.12 var(--brush);text-shadow:0 2px 8px #201327}
.spirit-stats{padding:17px 22px 23px;background:linear-gradient(#2c1e36,#261a2d)}
.cult{padding:15px 13px 15px;background:radial-gradient(ellipse at 100% 30%,#9770465c,transparent 64%),linear-gradient(112deg,#38293d,#45333f);border:1px solid #b18b56;position:relative;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:15px}
.cult:before, .cult:after{position:absolute;content:"";width:6px;height:6px;border-top:1px solid #f8d899;border-left:1px solid #f8d899;top:2px;left:2px}
.cult:after{top:auto;left:auto;bottom:2px;right:2px;transform:rotate(180deg)}
.measure{display:flex;align-items:center;justify-content:space-between;gap:7px;color:#f2d9aa}
.measure-label{display:flex;align-items:center;gap:6px;font-size:13px;white-space:nowrap}
.measure-label .icon{width:15px;height:15px}
.num{font:500 17px var(--nums);white-space:nowrap}
.num i{color:#d2c3cd;font:400 12px var(--nums)}
.track{position:relative;height:4px;margin-top:10px;background:#8c738655}
.track > span{position:absolute;inset:0;background:linear-gradient(90deg,#a57846,#e5b56a 60%,#ffe6ae);box-shadow:0 0 7px #f7be6f57}
.track > span:after{content:"";position:absolute;right:0;top:-1px;width:6px;height:6px;transform:rotate(45deg);background:#ffeecc;box-shadow:0 0 7px #edc986}
.realm{margin-top:11px;display:flex;align-items:center;gap:7px;font:520 14px var(--serif);color:#efdce6;letter-spacing:1px}
.realm .icon{width:15px;height:15px;color:#c6acb0}
.ability-note{margin-top:6px;font:400 12px/1.45 var(--sans);color:#d7c1da;letter-spacing:.4px}
.ascend{display:grid;place-items:center;align-content:center;gap:5px;border-left:1px solid #bb96655e;padding:1px 0 1px 12px;color:#ffdfa0;font:650 15px var(--serif);white-space:nowrap}
.ascend .icon{width:30px;height:25px;stroke-width:1.2}
.ascend .icon{filter:drop-shadow(0 0 5px #e6b66855)}
.affinity{padding:17px 1px 0}
.affinity .measure{color:#eccfee}
.affinity .num{font-size:15px}
.affinity .track{height:3px;background:#9e80a64f}
.affinity .track > span{width:42%;background:linear-gradient(90deg,#9568ac,#e2abe8);box-shadow:none}
.affinity .track > span:after{height:5px;width:5px;top:-1px;background:#f8d7f7;box-shadow:0 0 5px #d1a0db}
.detail-box{position:relative;background:linear-gradient(130deg,#412d52,#2a1e36 75%);border:1px solid #a28568;box-shadow:0 10px 25px #09031166,inset 0 0 0 4px #35253f,inset 0 0 0 5px #a8869a69;padding:22px 24px 24px}
.detail-head{display:flex;align-items:center;justify-content:space-between;gap:10px;border-bottom:1px solid #a88a9f69;padding-bottom:13px;margin-bottom:16px}
.detail-head h2{font:600 25px var(--serif);letter-spacing:1.5px;display:flex;align-items:center;gap:9px}
.detail-head h2 .icon{width:22px;height:22px}
.detail-head .hint{font:450 12px var(--sans);white-space:nowrap;color:#d7c4de}
.detail-change .detail-head h2{color:#e9caff}
.diff{border-bottom:1px solid #ae899c56;padding:0 0 15px;margin:0 0 16px}
.diff:last-child{border-bottom:0;margin-bottom:0;padding-bottom:0}
.diff-cap{display:flex;align-items:center;justify-content:space-between;font-size:14px;color:#f0dff0}
.delta{font:550 15px var(--nums);color:#e3bbfb}
.diff-nums{margin:9px 0;display:flex;gap:12px;align-items:center;font:500 23px var(--nums);color:#f7e4c9}
.diff-nums .before{color:#c5afcf}
.diff-nums .icon{color:#c5aec8;width:17px}
.diff .track{margin-top:0;height:3px}
.diff .track.gold > span{width:100%}
.diff .track.violet > span{width:42%;background:linear-gradient(90deg,#9666ac,#e2abe8)}
.diff .track.violet > span:after{background:#f7d7f7;box-shadow:0 0 4px #d2a2d6}
.detail-api .hint{display:inline-flex;align-items:center;gap:6px;border:1px solid #b1947980;padding:3px 7px;color:#edd6b6}
.detail-api .hint:before{content:"";height:5px;width:5px;background:#e2bb80;border-radius:50%}
.field{display:block;margin-top:13px;color:#e8dbe9;font-size:13px}
.preview-input{margin-top:6px;display:flex;align-items:center;justify-content:space-between;border:1px solid #b497bb63;background:#24182f;min-height:35px;padding:8px 11px;font:400 13px var(--sans);color:#ccb9d5}
.preview-input.mono{font:400 14px var(--nums);letter-spacing:.5px}
.preview-input .icon{width:15px;height:15px;color:#d0bdd5}
.detail-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:21px}
.secondary, .primary{display:flex;gap:6px;align-items:center;padding:8px 15px;border:1px solid #b49a84;line-height:1.2;font:500 13px var(--sans)}
.primary{background:#e4c189;color:#37243b;border-color:#f4d69f}
.secondary{color:#f0dfd2}
.secondary .icon{width:14px;height:14px}
@container dibing (min-width:1520px){
.portrait img{top:-19%}
}
@container dibing (max-width:1100px){
.head{gap:13px;padding:0 19px;height:72px;grid-template-columns:minmax(max-content,1fr) auto auto minmax(max-content,.55fr)}
.main-nav{gap:8px}
.brand h1{font-size:24px}
.brand{gap:9px}
.brand-mark{width:40px}
.nav-item{font-size:15px}
.board{padding:13px;gap:12px;grid-template-columns:minmax(0,2fr) minmax(250px,1fr)}
.lower{gap:10px}
.hero{aspect-ratio:1.68}
.book, .journal{padding:15px;min-height:137px}
.book h3{font-size:23px}
.journal-row{font-size:13px}
.spirit-stats{padding:12px 13px 18px}
.cult{column-gap:8px;padding:12px 10px}
.weapon-type, .hero-copy{left:25px}
.hero-act{left:27px;bottom:26px}
.weapon-title{font-size:54px}
.weapon-note{font-size:14px}
}
@container dibing (max-width:800px){
.head{grid-template-columns:1fr auto;grid-template-areas:"brand tools" "changes nav";grid-template-rows:52px 40px;height:auto;gap:0 8px;padding:0 14px}
.brand{gap:7px}
.brand h1{font-size:23px;letter-spacing:2px}
.brand-mark{width:32px;height:39px}
.tools{gap:9px}
.fold{padding-left:10px}
.changes{justify-self:start;padding:4px 8px;font-size:12px;gap:5px}
.main-nav{justify-self:end;gap:12px}
.nav-item{font-size:15px;padding:0 4px}
.hero{aspect-ratio:1.6}
.weapon-title{font-size:45px}
.weapon-note{font-size:12px}
.weapon-type{top:22px;font-size:13px}
.board{grid-template-columns:minmax(0,1.65fr) minmax(208px,1fr);gap:10px;padding:10px}
.lower{grid-template-columns:1fr}
.journal{display:none}
.book{min-height:112px}
.cult{column-gap:6px}
.ascend{font-size:13px;padding-left:7px}
.realm{font-size:13px;gap:4px}
.spirit-title h2{font-size:45px}
}
@container dibing (max-width:640px){
.frame{box-shadow:0 0 0 2px #21152b,0 0 0 3px #564453}
.corners i{width:17px;height:17px}
.head{grid-template-columns:auto 1fr;grid-template-rows:53px 39px;gap:0;padding:0 11px}
.main-nav{gap:6px}
.nav-item{font-size:14px;letter-spacing:1px;padding:0 5px}
.api-launch{font-size:12px;gap:5px}
.api-launch .icon{width:14px;height:14px}
.tools{gap:7px}
.board{display:flex;flex-direction:column;padding:8px;gap:9px}
.hero{order:0;aspect-ratio:auto;height:clamp(222px,63vw,305px)}
.hero-art{inset:0 0 24px;background-size:cover;background-position:68% 37%}
.hero-shade{background:linear-gradient(0deg,#271a30 1%,#21152bf2 13%,#1e142777 33%,transparent 59%),linear-gradient(90deg,#1b122355,transparent 45%)}
.weapon-type{left:15px;top:13px;gap:7px;font-size:11px}
.weapon-type:before{width:16px}
.hero-copy{left:16px;top:auto;bottom:14px;transform:none}
.title-line{gap:9px}
.weapon-title{font-size:42px;line-height:1}
.seal{font-size:10px;padding:2px 1px}
.weapon-note{margin:7px 0 0;font-size:11.5px;line-height:1.6;letter-spacing:.25px}
.hero-act{left:auto;right:15px;bottom:16px;font-size:12px;gap:5px;padding:7px 9px}
.hero-act .icon{width:13px;height:13px}
.spirit{order:1}
.portrait{min-height:0;flex:none;height:clamp(119px,33vw,175px)}
.portrait img{width:114%;left:-13%;top:50%;transform:translateY(-27%)}
.portrait:after{background:linear-gradient(90deg,#24182fed 1%,#291b3475 20%,transparent 47%),linear-gradient(0deg,#2c1e36 0%,#2f203870 20%,transparent 52%)}
.spirit-title{left:15px;bottom:5px;gap:8px}
.spirit-title .identity{font-size:10px}
.spirit-title h2{font-size:40px}
.awake{right:11px;top:10px;font-size:10px;padding:3px 6px}
.spirit-stats{padding:7px 12px 14px}
.cult{padding:9px 12px;column-gap:13px}
.measure-label{font-size:12px}
.num{font-size:15px}
.num i{font-size:11px}
.realm{margin-top:6px;font-size:12px;gap:7px}
.track{margin-top:7px}
.ascend{padding:0 2px 0 13px;font-size:14px;gap:3px}
.ascend .icon{width:24px;height:20px}
.affinity{padding:10px 2px 0}
.affinity .num{font-size:13px}
.affinity .track{height:3px}
.lower{order:2;display:grid;grid-template-columns:1fr;gap:9px}
.book, .journal{padding:13px 17px;min-height:0}
.book h3{font-size:24px;margin:5px 0 8px}
.book .section-label, .journal .section-label{font-size:11px}
.journal{display:block}
.journal-row{font-size:13px;margin-top:9px}
.journal-row+.journal-row{margin-top:6px}
.section-open{right:13px;top:12px}
.section-open .icon{width:14px;height:14px}
}
@container dibing (max-width:365px){
.head{padding:0 9px}
.brand h1{font-size:21px}
.main-nav{gap:3px}
.nav-item{font-size:13px;padding:0 3px}
.changes{font-size:11px;padding:3px 5px;gap:4px}
.changes strong{font-size:12px;padding-left:5px}
.weapon-title{font-size:37px}
.weapon-note{font-size:10.5px}
.hero-act{right:12px;font-size:11px}
.book h3{font-size:22px}
.hero{height:218px}
}
:host{
 --filigree:var(--db-filigree,none);
 --silk:var(--db-silk,none);
}
.applique{
 position:absolute;display:block;aspect-ratio:1;pointer-events:none;user-select:none;
 background-image:var(--filigree);background-repeat:no-repeat;background-size:300% 100%;
}
.ruyi{background-position:0% 50%}
.formation{position:absolute;display:block;aspect-ratio:1;pointer-events:none}
.formation svg{width:100%;height:100%;overflow:visible}
.formation .array-outer,.formation .array-inner{transform-box:fill-box;transform-origin:50% 50%}
.book .formation::after{content:"";position:absolute;inset:38%;border-radius:50%;background:radial-gradient(#fffdea9e,transparent 70%);box-shadow:0 0 12px #ed9fffab}

.moon-butterfly{background-position:100% 50%}
.head{
 background:linear-gradient(105deg,#21132bc0,#35203e94 24%,#251a2ed9 45%,#251a2ee6 64%,#39244091 97%),var(--silk) center 52% / 202px 202px repeat;
}
.head:after{bottom:-2px;background:linear-gradient(90deg,#74554077,#e5c284ba 25%,#ba92743b 52%,#d4b183ac 87%,#69543d66)}
.head .brand:after{
 content:"";height:7px;max-width:126px;flex:1 1 0%;margin-left:8px;opacity:.68;
 background:linear-gradient(90deg,#e0b87b,transparent 97%) left center / 100% 1px no-repeat,
  linear-gradient(45deg,transparent 28%,#ebc790 29% 66%,transparent 67%) left center / 5px 5px no-repeat;
}
.head .changes{box-shadow:inset 0 0 6px #ae7abd21,0 1px 5px #16091b66}
.hero-line{border-color:#d7b67b82;box-shadow:inset 0 0 0 1px #261a241f}
.hero .ruyi{width:clamp(90px,9.9vw,153px);filter:saturate(.82) brightness(.94) drop-shadow(0 1px 1px #140a15b0)}
.hero .ruyi.nw{left:-4px;top:-4px}
.hero .ruyi.se{right:-4px;bottom:-4px;transform:rotate(180deg)}
.hero .ruyi.ne, .hero .ruyi.sw{width:clamp(49px,5.6vw,85px);opacity:.90}
.hero .ruyi.ne{right:0;top:0;transform:scaleX(-1)}
.hero .ruyi.sw{left:0;bottom:0;transform:scaleY(-1)}
.book{
 isolation:isolate;
 background:linear-gradient(103deg,#2f1d3ce0 2%,#361d49aa 32%,#40284d38 68%,#2a172e70 100%),
  var(--silk) 58% 52% / 185px 185px repeat;
 box-shadow:inset 0 0 0 3px #322132,inset 0 0 0 4px #d5b27a9c,inset 0 0 14px #21141f75;
}
.book:before{
 left:7px;top:4px;bottom:4px;width:5px;
 border-left:1px solid #dbb17c94;border-right:1px solid #d6ae786b;
 background:repeating-linear-gradient(38deg,#c6975d24 0 1px,#472a4bdb 1px 4px);
}
.book .formation{
 width:clamp(104px,9.2vw,143px);right:38px;top:50%;transform:translateY(-50%);
 filter:drop-shadow(0 0 3px #c275ff77);
}
.book .section-label, .book h3, .book-line, .section-open{position:relative;z-index:1}
.section-open{position:absolute}
.book h3{color:#ffe0a5;text-shadow:0 1px 1px #30142a,0 0 9px #321730}
.journal{
 background:linear-gradient(106deg,#33223ff5 4%,#2b1c35e0 43%,#271c32b8 84%,#33223ec4),var(--silk) right 30% / 190px 190px repeat;
}
.portrait .moon-butterfly{
 width:clamp(44px,4.7vw,72px);right:16px;bottom:7px;z-index:1;opacity:.97;
 filter:saturate(.82) brightness(.95) drop-shadow(0 1px 2px #1d1128b8);
}
.name-thread{
 position:absolute;z-index:1;pointer-events:none;bottom:20px;left:156px;right:clamp(66px,5.7vw,88px);height:1px;
 background:linear-gradient(90deg,#cda86a19,#e4c493bd 24%,#e3bc86c9 88%,#c8a67533);
}
.name-thread:before, .name-thread:after{
 content:"";position:absolute;width:4px;height:4px;top:-1.5px;transform:rotate(45deg);background:#ddba81;
}
.name-thread:before{left:8%}
.name-thread:after{right:8%}
.spirit-title{bottom:7px}
.cult{
 background:radial-gradient(ellipse at 97% 23%,#bd86403c,transparent 64%),linear-gradient(103deg,#33253cf2 5%,#38283bdc 68%,#433239a3),var(--silk) right 42% / 145px 145px repeat;
}
.detail-box{isolation:isolate}
.detail-box:before{
 content:"";position:absolute;pointer-events:none;z-index:-1;inset:5px;
 background:var(--silk) 69% 20% / 183px 183px repeat;opacity:.40;
 mask-image:linear-gradient(179deg,#000,transparent 24%,transparent 84%,#0005);
}
.detail-box>.ruyi{width:49px;filter:saturate(.77) brightness(.9);z-index:0}
.detail-box>.ruyi.nw{left:0;top:0}
.detail-box>.ruyi.se{right:0;bottom:0;transform:rotate(180deg)}
.detail-head{position:relative}
@container dibing (max-width:1100px){
.book .formation{width:clamp(70px,8.1vw,93px);right:23px}
.name-thread{left:145px;right:66px}
}
@container dibing (max-width:800px){
.head .brand:after{display:none}
.head{background-size:auto,155px 155px}
.book .formation{width:89px;right:31px}
.name-thread{left:128px;right:60px;bottom:16px}
.portrait .moon-butterfly{right:12px;bottom:5px}
}
@container dibing (max-width:700px){
.detail-box{padding:17px 16px 18px}
.detail-box>.ruyi{width:32px}
}
@container dibing (max-width:640px){
.hero .ruyi{width:clamp(60px,16vw,82px)}
.hero .ruyi.ne, .hero .ruyi.sw{width:clamp(36px,9.6vw,53px)}
.hero .ruyi.nw{left:0;top:0}
.hero .ruyi.se{right:0;bottom:0}
.hero-line{inset:5px}
.weapon-type{left:23px;top:15px}
.book{background-size:auto,142px 142px}
.book .formation{width:clamp(78px,22vw,100px);right:29px}
.journal{background-size:auto,148px 148px}
.portrait .moon-butterfly{width:43px;right:9px;bottom:4px}
.name-thread{left:113px;right:58px;bottom:10px}
.spirit-title{bottom:4px}
.cult{background-size:auto,auto,110px 110px}
}
@container dibing (max-width:365px){
.book .formation{width:73px;right:24px}
.name-thread{left:108px;right:55px}
}
:is(.hero,.work-panel)[data-art="dao"] .hero-art{background-image:var(--db-dao,none)}
:is(.hero,.work-panel)[data-art="spear"] .hero-art{background-image:var(--db-spear,none)}
:is(.hero,.work-panel)[data-art="halberd"] .hero-art{background-image:var(--db-halberd,none)}
:is(.hero,.work-panel)[data-art="mist"] .hero-art{background-image:var(--db-mist,none)}
:host{display:block;width:100%;min-width:0;max-width:100%;container:dibing / inline-size;letter-spacing:normal;text-align:left;color:var(--paper);font:14px/1.55 var(--sans);color-scheme:dark}
:host([data-dibing-dialogs]){display:contents;container:none}
*,*:before,*:after{box-sizing:border-box}
[hidden]{display:none !important}
button{cursor:pointer}button:disabled{cursor:default;opacity:.52}
button:focus-visible,input:focus-visible,[tabindex]:focus-visible{outline:2px solid #ebcd93;outline-offset:2px}
button:focus:not(:focus-visible){outline:0}
.frame{width:100%;margin:6px 0;min-width:0;box-shadow:inset 0 0 0 2px #493347}
.head{height:66px;padding-inline:18px;gap:16px}.brand h1{margin:0}.brand-mark{width:37px;height:44px}
.board{line-height:1.5;gap:12px;padding:13px;align-items:stretch}
.armory-panes{grid-area:hero;position:relative;min-width:0;min-height:310px;aspect-ratio:2.12}
.armory-panes>section {position:absolute;inset:0;width:100%;height:100%;min-width:0}
.hero{aspect-ratio:auto;min-height:0}.weapon-type{left:28px;top:25px;max-width:83%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.weapon-interior{position:absolute;inset:19% 7% 7% 3.6%;display:flex;flex-direction:column;justify-content:flex-end;gap:clamp(12px,2.2cqw,30px);pointer-events:none}
.weapon-interior>*{pointer-events:auto;align-self:flex-start;margin:0;min-width:0;max-width:100%}
.hero-copy{position:static;transform:none;min-height:0}
.weapon-title{font-size:clamp(38px,5.3cqw,76px);line-height:1.13;max-width:100%;overflow-wrap:anywhere;max-height:2.26em;overflow:auto;scrollbar-width:thin}
.title-line{max-width:100%;gap:9px}.seal{flex-shrink:0;max-height:7em}.long-seal{writing-mode:horizontal-tb;max-width:9em;line-height:1.35;overflow-wrap:anywhere}
.weapon-note{max-width:min(36em,71%);font-size:clamp(12px,1.35cqw,16px);line-height:1.55;max-height:5em;overflow:auto;scrollbar-width:thin;text-shadow:0 1px 6px #100815,0 0 8px #100815;margin:8px 0 0}
.form-area{display:grid;gap:5px}.actions,.form-area form,.reader form{display:flex;align-items:center;flex-wrap:wrap;gap:6px}
.actions button,.form-area form button,.reader form button,.manual-result button,.promotion footer button,.detail-actions button,.detail-head>button{padding:5px 10px;border:1px solid #a1806499;border-radius:2px;min-height:28px;color:#f6e3c1;background:#312039ed;font-size:13px}
.actions button:hover:enabled,.detail-actions button:hover:enabled,.form-area button:hover:enabled,.reader button:hover:enabled{border-color:#efcc90;background:#563a59}
.actions .primary,.promotion footer .primary,.detail-actions .primary{background:linear-gradient(108deg,#f8dfaa,#d4ad74);color:#352238;border-color:#efcf98}
.hero-actions .primary{display:inline-flex;align-items:center;gap:10px;padding:8px 14px;clip-path:polygon(4px 0,100% 0,100% calc(100% - 4px),calc(100% - 4px) 100%,0 100%,0 4px)}
.form-area input,.reader form input{padding:4px 7px;min-width:0;width:min(155px,100%);background:#201629;border:1px solid #a38366}
.form-area>.status:empty{display:none}.status,.feedback{font-size:12px;color:#dfc9e9;overflow-wrap:anywhere}
.book,.journal{text-align:start;cursor:pointer;display:block}
.book-title{display:block;position:relative;z-index:1;max-width:62%;margin:10px 0 12px;font:650 clamp(18px,2.35cqw,30px) var(--serif);letter-spacing:1px;color:#ffe0a5}
.journal-row>span,.journal-row small{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.journal-row>span{flex-shrink:0;max-width:54%}.journal-row small{max-width:54%}
.section-open{pointer-events:none}
.portrait-thumb{position:absolute;inset:0;display:block;width:100%;height:100%;padding:0}
.portrait:after,.portrait .spirit-title,.portrait .awake,.portrait .name-thread,.moon-butterfly{pointer-events:none}
.portrait-dialog{width:min(92vw,calc(92dvh * 2 / 3),1024px);max-width:96vw;max-height:96dvh;padding:0;margin:auto;border:1px solid #c1a076;background:#211725}
.portrait-full{display:block;width:100%;padding:0}
.portrait .portrait-full img{position:static;display:block;width:100%;height:auto;aspect-ratio:2/3;max-width:100%;object-fit:contain;transform:none}
dialog::backdrop{background:#100b18d6}
.cult.solo{grid-template-columns:1fr}.spirit-stats{padding-bottom:16px}
.track>span[style*="width: 0%"]:after{display:none}
.armory-promotion{min-width:0}
.frame[data-folded="false"] .armory-promotion>.cultivation-pending{display:none}
.frame[data-folded="true"] .armory-promotion,.armory-promotion:has(.promotion-result){padding:5px 12px}
.cultivation-pending,.promotion-result{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;width:100%;padding:6px 10px;border:1px solid #a38367;color:#ffe3a5;background:linear-gradient(90deg,#563743,#35243c);text-align:left}
.cultivation-pending span,.promotion-result span{font-size:12px}
.cultivation-pending[data-ready="true"],.promotion-result{border-color:#cfaa70;background:linear-gradient(90deg,#694b35,#422c3d)}
.reader{overflow:auto;scrollbar-width:thin;scrollbar-color:#a88763 #271b32;padding:17px 20px;border:1px solid #9e8160;color:#f3e7d7;background:linear-gradient(110deg,#33243ff5,#251b30e8),var(--silk) center/192px}
.reader header,.manual-heading,.manual-result{display:flex;align-items:baseline;gap:5px 8px;flex-wrap:wrap}.reader>header{justify-content:space-between;margin-bottom:10px}
.reader h3{font:600 24px var(--serif);margin:0}.reader h4{font:550 16px var(--serif);margin:0}
.reader p{font-size:13px;line-height:1.6;margin:5px 0;overflow-wrap:anywhere}
.reader>section{margin:10px 0;padding:10px;border:1px solid #aa8b6a64}
.reader .actions{margin:9px 0}.reader ul,.reader ol,.promotion ul{list-style:none;margin:0;padding:0}
.manual-chapters li{display:grid;grid-template-columns:3em minmax(0,1fr);gap:9px;padding:9px 0;border-top:1px solid #a08a7160}
.manual-level,.manual-state{align-self:start;padding:2px 5px;border:1px solid #9f84666b;color:#efcf9c;font-size:12px;text-align:center}
.manual-chapters [aria-current="step"] .manual-level{color:#301e24;background:#e8c88e}
.manual-title{color:#f9e1b7;min-height:25px;text-align:left}.manual-title:after{content:"⌄";margin-left:6px;font-size:12px;color:#ceb082}
.manual-result,.manual-type,.manual-unlock,.manual-detail,.armory-log p{font-size:12px;color:#d3bddf}.manual-detail{border-left:1px solid #a781a4;padding-left:8px}
.manual .manual-chapters header{justify-content:space-between}.armory-log li{border-top:1px solid #a18a765e;padding:6px 0}.armory-log strong{color:#ead2a1}
.armory-checks li,.promotion li{display:flex;align-items:baseline;justify-content:space-between;gap:8px;border-bottom:1px solid #a9937b54;padding:6px 0;font-size:13px;overflow-wrap:anywhere}.owned-count{white-space:nowrap;color:#efd5a6}.owned-count[data-ready="false"]{color:#ffb89e}
.sheet,.promotion{box-sizing:border-box;width:min(410px,calc(100vw - 24px));max-width:calc(100vw - 24px);max-height:calc(100dvh - 32px);overflow:auto;scrollbar-width:thin;color:#f0decb;padding:19px;margin:auto;border:1px solid #b3956a;background:linear-gradient(130deg,#412d52,#281c32 78%);box-shadow:0 14px 54px #0008}
.sheet:not([open]),.promotion:not([open]),.portrait-dialog:not([open]){display:none}
dialog.sheet,dialog.promotion,dialog.portrait-dialog{position:fixed;inset:0;margin:auto}
.sheet .preview-input{width:100%;border:1px solid #947a9a;line-height:1.4}.detail-head>button{margin-left:auto}.sheet .diff-nums{flex-wrap:wrap;font-size:16px;overflow-wrap:anywhere;white-space:normal}
.sheet .diff{margin:9px 0;padding:5px 0 9px}.sheet .feedback,.promotion p{font-size:12px;color:#d4bfdc;margin:8px 0}.sheet .feedback:empty{display:none}
.promotion header,.promotion footer{display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center}
.promotion h4{margin:0;font:600 22px var(--serif)}.promotion-target{font-size:12px;color:#d4bfdc}.promotion ul{margin:8px 0 14px}.promotion li.is-pill{color:#f6d99f}.promotion footer{justify-content:flex-end}
.changes[data-updated="false"]{color:#dfd1df;background:#302335;border-color:#725e78}
@container dibing (max-width:1100px){
 .head{gap:10px}.armory-panes{aspect-ratio:1.72;min-height:294px}.book-title{font-size:23px}.board{padding:10px;gap:9px}
}
@container dibing (max-width:800px){
 .head{height:auto;gap:0 7px;padding:0 12px}.armory-panes{min-height:282px;aspect-ratio:1.55}
 .journal{display:block}.lower{grid-template-columns:1fr 1fr}.book .formation{right:9px;width:56px;opacity:.50}.book-title{font-size:20px;max-width:90%}.book .section-open{right:8px;top:6px}
}
@container dibing (max-width:640px){
 .armory-panes{order:0;min-height:0;aspect-ratio:auto;height:clamp(246px,65cqw,320px)}
 .head{grid-template-rows:48px 36px}.board{padding:7px;gap:8px}
 .weapon-interior{inset:28% 14px 11px 15px;gap:6px}.hero-copy{width:100%}
 .weapon-title{font-size:clamp(30px,8cqw,46px);max-height:1.15em}
 .weapon-note{max-width:100%;max-height:3.1em;line-height:1.5;font-size:12px;margin-top:4px}
 .hero-actions .primary{padding:4px 9px}.form-area form input{width:125px}
 .lower{grid-template-columns:1fr}.book .formation{width:77px;right:27px;opacity:1}.book-title{font-size:24px;margin:5px 0 7px;max-width:65%}
 .reader{padding:12px}.reader h3{font-size:20px}.armory-promotion span{font-size:11px}
}
@container dibing (max-width:327px){
 .head{grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"brand tools" "changes changes" "nav nav";grid-template-rows:42px 26px 31px}
 .main-nav{justify-self:stretch;justify-content:space-between}.brand{gap:4px}.brand h1{font-size:19px}.brand-mark{width:25px}
 .head .tools{gap:5px}.changes{font-size:11px}.hero .ruyi{width:48px}.hero .ruyi.ne,.hero .ruyi.sw{width:29px}
 .weapon-interior{inset:24% 9px 8px 11px}.hero .actions{gap:4px}.hero .actions button{font-size:12px;padding:3px 7px}
 .book .formation{width:61px;right:20px}.book-title{font-size:20px}.name-thread{left:104px;right:46px}
 .spirit-stats{padding:7px 8px 12px}.cult{padding:8px;gap:6px}.ascend{padding-left:7px}
}
@media(max-width:460px){.sheet,.promotion{padding:14px}.sheet .detail-head h2{font-size:21px}}
@container dibing (max-width:235px){
 .head{padding-inline:6px}.brand h1{font-size:16px;letter-spacing:1px}.brand-mark{width:17px;height:24px}
 .tools .api-launch{font-size:11px;gap:3px}.fold{padding-left:5px;margin-left:0}.head .tools{gap:4px}
 .board{padding:5px}.book .formation{width:45px;right:14px}.name-thread{display:none}
}

.main-nav .nav-item:not(.active) i {display:none}
.work-panel.reader {
  isolation:isolate;
  background:linear-gradient(115deg,#33213ede,#24182db0),var(--silk) center/160px;
}
.reader .work-art {
  pointer-events:none;z-index:-1;inset:0;
  background-size:cover;background-position:center;
  opacity:.65;mask-image:linear-gradient(125deg,#0000 6%,#0003 35%,#000 90%);
}
.reader.work-panel header .status {padding:2px 7px;border:1px solid #c2997d78;background:#271d32e0;color:#ffe1a8;font-size:12px}
.work-panel .work-notice,.work-panel .work-last,.work-panel.reader>header {text-shadow:0 1px 4px #1b0d22}
.reader .work-inspection {
  margin:10px 0 8px;
  padding:11px 14px;
  background:linear-gradient(105deg,#543557df,#271a32ce);
  border:1px solid #b39a7680;
  box-shadow:inset 0 0 0 3px #25152970;
}
.work-inspection header {align-items:center;margin-bottom:6px}
.work-inspection h4 {overflow-wrap:anywhere;min-width:0;font-family:var(--serif);color:#fff2da}
.work-inspection .work-tier,.work-gain {
  border:1px solid #dbba7899;
  font:550 12px/1.5 var(--serif);
  padding:1px 7px;
  color:#ffe1a0;
  background:#61465282;
}
.work-notice {
  display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;
  gap:5px 9px;margin:7px 0 10px;padding:8px 11px;
  border:1px solid #b9927c96;border-left:2px solid #e1ae85;
  background:linear-gradient(100deg,#693a4c9c,#3a233f8a);
  color:#ffd4bf;font:500 13px/1.55 var(--serif);overflow-wrap:anywhere;
}
.work-notice[data-stage="已修成"] {color:#ffe2a5;border-color:#bf9c64ab;background:linear-gradient(100deg,#7451338c,#3a233f8a)}
.work-notice strong {display:inline-flex;align-items:center;gap:8px}
.work-notice span {font-size:12px;color:#f9e6d7}
.work-notice .small-gem {width:6px;height:6px;background:currentColor;transform:rotate(45deg);box-shadow:0 0 7px currentColor}
.reader .work-last {font-family:var(--serif);margin:15px 0 12px;color:#e7d2ce}
.work-panel.reader .actions {gap:7px;margin:8px 0}
.work-panel.reader .actions button {padding:6px 13px}
.work-panel .armory-checks li:last-child {border-bottom:0}
.armory-log li {display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto auto;column-gap:9px;position:relative;padding:9px 0 10px 15px}
.armory-log li:before {content:"";position:absolute;left:2px;top:17px;transform:rotate(45deg);width:5px;height:5px;background:#c09c6d}
.armory-log li:first-child:before {background:#ffe197;box-shadow:0 0 7px #ffd174}
.armory-log li strong,.armory-log li p {grid-column:1;min-width:0}
.armory-log li p {margin-bottom:0;color:#e4d8e2}
.armory-log li .work-gain {grid-area:1/2;align-self:center;font-family:var(--sans);border-color:#c79f5a66}
.head .changes[data-attention="true"] {color:#ffe0b2;border-color:#bc8d68;background:linear-gradient(100deg,#62394b,#452541)}
@container dibing (max-width:460px) {
  .work-panel.reader .actions button {padding:5px 9px;font-size:12px}
  .work-panel .work-inspection {padding:8px 9px}
  .work-inspection .armory-checks li {font-size:12px}
  .armory-log li {column-gap:4px;padding-left:13px}
  .work-notice {padding:6px 8px}
}


.frame {
  background:linear-gradient(110deg,#1c102ac7,#22133382),var(--moonlake) center/cover,#21152f;
}
.head {
  background:linear-gradient(95deg,#22133185,#21142bd9 27%,#21142bc9 68%,#28183160),
             var(--moonlake) center 26% / cover,#21152f;
}
.head .api-launch {
  width:34px;height:34px;display:grid;place-items:center;padding:0;border:1px solid #dabe8561;
  border-radius:50%;background:#291937b0;box-shadow:inset 0 0 8px #e2b07014;
}
.head .api-launch .icon {width:21px;height:21px;color:#ffe0a0}
.head .api-launch:is(:hover,:focus-visible) {border-color:#f1c886;background:#503056}
@container dibing (max-width:340px) {
  .head .api-launch {width:28px;height:28px}
  .head .api-launch .icon {width:18px;height:18px}
}
.frame .journal,.frame .reader,.sheet,.promotion {
  background:linear-gradient(105deg,#21152af7,#2e1c3bd9 52%,#28173590),var(--moonlake) 76% center/cover,#21132d;
}
.frame .reader {text-shadow:0 1px 4px #110a19}
.frame .work-art {opacity:.32}
.frame .journal {background-position:center,82% center}
.frame .spirit-stats {background:linear-gradient(100deg,#25192fe8,#331e43a3),var(--moonlake) right bottom/cover}
.frame .book {background-color:#281837}
.detail-actions {flex-wrap:wrap}
.detail-api .detail-head {margin-bottom:10px}
.detail-api .detail-head h2 {color:#ffdea0}
.detail-api .field {margin-top:9px}
.detail-api .preview-input {background:#1a1227d9;color:#f3e5f8;border-color:#ab87bc7a}
.detail-api .api-title {
  display:flex;align-items:center;gap:8px;color:#ffdfa7;font:600 17px var(--serif);
  margin:17px 0 4px;
}
.detail-api .api-title::after {content:"";flex:1;height:1px;background:linear-gradient(90deg,#caa5648a,transparent)}
.motion-switch {
  display:flex;gap:9px;align-items:center;width:100%;padding:11px;
  border:1px solid #d5b7dc42;background:linear-gradient(90deg,#422852b3,#23132fe8);
  color:#f4e5fa;font:500 15px var(--serif);
}
.motion-switch .icon {color:#f5cf8b}
.motion-switch i {
  position:relative;width:41px;height:21px;margin-left:auto;border:1px solid #997b9a;
  border-radius:16px;background:#271e30;
}
.motion-switch i::before {
  content:"";position:absolute;left:3px;top:2px;width:15px;height:15px;
  background:#b6a8bb;border-radius:50%;box-shadow:0 0 6px #191022;
}
.motion-switch[aria-checked="true"] i {background:linear-gradient(95deg,#7e508d,#ad6d98);border-color:#ecc88a}
.motion-switch[aria-checked="true"] i::before {transform:translateX(18px);background:#ffeac0;box-shadow:0 0 8px #fad27f}
.sheet[data-loading] .feedback::before {
  content:"";display:inline-block;width:7px;height:7px;margin-right:9px;
  background:#f4d59d;transform:rotate(45deg);
}
.ember-field {position:absolute;inset:0;overflow:hidden;pointer-events:none;display:none}
@media (prefers-reduced-motion:no-preference) {
  :host([data-dibing-motion="on"]) .ember-field {display:block}
  .ember-field i {
    position:absolute;bottom:0;width:3px;height:3px;border-radius:50%;
    background:#fff1b9;box-shadow:0 0 6px 1px #ffd381ba;opacity:0;
    animation:ember-rise var(--flight) var(--offset) ease-in-out infinite;
  }
  .ember-field i:nth-child(3n) {background:#f2dcff;box-shadow:0 0 8px 2px #bd82ff9e}
  .ember-field i:nth-child(4n) {width:2px;height:2px}
  :host([data-dibing-motion="on"]) .hero-art::after {
    content:"";position:absolute;inset:0;pointer-events:none;
    background:linear-gradient(112deg,transparent 35%,#d1a1ff15 45%,#ffe1a648 50%,transparent 58%);
    animation:blade-sheen 7s ease-in-out infinite;
  }
  :host([data-dibing-motion="on"]) .nav-item.active::after {animation:unfold-rule .36s ease-out}
  :host([data-dibing-motion="on"]) .track>span::before {
    content:"";position:absolute;inset:0;
    background:linear-gradient(110deg,transparent 42%,#fff7e6bd 50%,transparent 58%) 135% 0/340% 100%;
    animation:thread-shine 4.8s ease-in-out infinite;
  }
  :host([data-dibing-motion="on"]) .ascend .icon,
  :host([data-dibing-motion="on"]) .changes:is([data-updated="true"],[data-attention="true"]) .icon,
  :host([data-dibing-motion="on"]) .sheet[data-loading] .feedback::before {
    animation:gem-light 1.9s ease-in-out infinite;
  }
  :host([data-dibing-motion="on"]) .ascend .icon {animation:ascend-mark 2.1s ease-in-out infinite}
  :host([data-dibing-motion="on"]) .api-launch .icon {transition:transform .45s ease}
  :host([data-dibing-motion="on"]) .api-launch:hover .icon {transform:rotate(60deg)}
  :host([data-dibing-motion="on"]) .motion-switch i::before {transition:transform .2s ease}

  :host([data-dibing-motion="on"]) .array-outer {animation:array-turn 60s linear infinite}
  :host([data-dibing-motion="on"]) .array-inner {animation:array-turn 90s linear infinite reverse}
  :host([data-dibing-motion="on"]) dialog[open] {animation:reveal-sheet .23s ease-out}
  :host([data-dibing-motion="on"]) .manual-detail:not([hidden]) {animation:reveal-sheet .2s ease-out}
  @keyframes ember-rise {
    0% {transform:translate(0,4px);opacity:0}
    23% {opacity:.94}
    59% {transform:translate(var(--drift),-68px);opacity:.63}
    100% {transform:translate(0,-152px);opacity:0}
  }
  @keyframes blade-sheen {
    0%,70% {opacity:0;transform:translateX(-68%)}
    81% {opacity:.84}
    98%,100% {opacity:0;transform:translateX(65%)}
  }
  @keyframes thread-shine {0%,46% {background-position:135% 0} 88%,100% {background-position:-35% 0}}
  @keyframes array-turn {to{transform:rotate(1turn)}}
  @keyframes unfold-rule {from {transform:scaleX(.1)} to {transform:scaleX(1)}}
  @keyframes gem-light {50% {opacity:.58;filter:drop-shadow(0 0 5px #f3bbff)}}
  @keyframes ascend-mark {50% {transform:translateY(-3px);filter:drop-shadow(0 0 6px #ffcf77)}}
  @keyframes reveal-sheet {from {opacity:0;scale:.98} to {opacity:1;scale:1}}
}

  `;
  let sharedSheet;

  const motionKey = 'bansheng-dibing.motion.v1';
  const reducedMotion = host.matchMedia?.('(prefers-reduced-motion: reduce)');
  let effectsEnabled = true;
  try { effectsEnabled = host.localStorage.getItem(motionKey) !== 'off'; } catch {}
  const motionAllowed = () => effectsEnabled && !reducedMotion?.matches &&
    typeof host.Element?.prototype.animate === 'function';

  function applyMotion(mount) {
    if (!mount?.shadowRoot) return;
    const enabled = motionAllowed();
    mount.dataset.dibingMotion = enabled ? 'on' : 'off';
    if (!enabled) {
      // Finish finite transitions so a half-folded panel cannot trap clicks.
      for (const animation of mount.shadowRoot.getAnimations?.() || []) {
        if (animation.effect?.getTiming().iterations !== Infinity) animation.finish();
      }
    }
  }
  function syncEffects() {
    floating?.fx();
    applyMotion(activeHook);
    applyMotion(popup?.mount);
  }
  function motionControl() {
    const toggle = button('', () => {
      effectsEnabled = !effectsEnabled;
      toggle.setAttribute('aria-checked',String(effectsEnabled));
      try { host.localStorage.setItem(motionKey,effectsEnabled ? 'on' : 'off'); } catch {}
      syncEffects();
    });
    toggle.className = 'motion-switch';
    toggle.setAttribute('role','switch');
    toggle.setAttribute('aria-checked',String(effectsEnabled));
    toggle.append(icon('sun'),el('span','动态特效'),el('i'));
    return toggle;
  }
  function emberField() {
    const field = named('div','ember-field');
    field.setAttribute('aria-hidden','true');
    for (let i=0; i<14; i++) {
      const spark = el('i');
      spark.style.left = (12 + (i * 37) % 86) + '%';
      spark.style.setProperty('--flight',(5 + i % 5) + 's');
      spark.style.setProperty('--drift',(i % 2 ? -1 : 1) * (9 + i % 7 * 3) + 'px');
      spark.style.setProperty('--offset',(-i * 1.71) + 's');
      field.append(spark);
    }
    return field;
  }

  // A single URL probe per artwork is shared by all panels and dialogs.
  const backgrounds = new Map();
  function setBackdrop(mount,name) {
    let task = backgrounds.get(name);
    if (!task) {
      task = new Promise(resolve => {
        const probe = new host.Image();
        probe.onload = () => resolve(artwork[name]);
        probe.onerror = () => resolve(assetFallback + name + '.webp');
        probe.src = artwork[name];
      });
      backgrounds.set(name,task);
    }
    task.then(url => {
      if (mount.isConnected) mount.style.setProperty('--db-' + name,'url("' + url + '")');
    });
  }
  function prepareArt(root) {
    const mount = root.host;
    for (const name of ['moonlake','silk','filigree']) setBackdrop(mount,name);
    const weapon = root.querySelector('.hero')?.dataset.art;
    if (weapon) setBackdrop(mount,weapon);
  }

  function attachStyles(root) {
    applyMotion(root.host);
    prepareArt(root);
    if (host.CSSStyleSheet?.prototype.replaceSync && "adoptedStyleSheets" in root) {
      if (!sharedSheet) { sharedSheet = new host.CSSStyleSheet(); sharedSheet.replaceSync(css); }
      root.adoptedStyleSheets = [sharedSheet];
    } else { const style=el("style",css);root.prepend(style); }
  }

  const own = (object, name) => Object.prototype.hasOwnProperty.call(object, name);
  const record = (value) => value && typeof value === 'object' && !Array.isArray(value);
  function plain(value) {
    if (typeof value !== 'string' || scaling.test(value) || /[<>\u0000-\u0008]/u.test(value)) return '';
    return value.trim();
  }

  const validProgress = (value) => Number.isInteger(value) && value >= 0 && value <= 100;
  const readAffection = (data) => {
    const value = data?.stat_data?.事件?.玄觞好感;
    return validProgress(value) ? value : null;
  };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function short(value, limit) {
    const result = plain(value);
    return result.length <= limit && !/[\r\n\u0001-\u001f]/u.test(result) ? result : '';
  }

  function materialsFrom(value, maxTypes, maxQuantity) {
    if (!Array.isArray(value) || value.length < 1 || value.length > maxTypes) return [];
    const seen = new Set();
    const result = [];
    for (const material of value) {
      const name = short(material?.名称, 32);
      const raw = material?.数量;
      const count = typeof raw === 'string' && /^\d+$/u.test(raw) ? Number(raw) : raw;
      if (!name || seen.has(name) || !Number.isSafeInteger(count) || count < 1 || count > maxQuantity) return [];
      seen.add(name);
      result.push({ 名称: name, 数量: count });
    }
    return result;
  }

  function promotionMaterials(value) {
    const list = materialsFrom(value, 3, 3);
    return list.some(({ 名称 }) => pillNames.has(名称)) ? [] : list;
  }

  function promotionNeeds(details) {
    const pill = promotionPills[details.帝灵修为];
    return [...(pill ? [{ 名称: pill, 数量: 1 }] : []), ...details.晋升材料];
  }

  function bagCount(data, name) {
    const bag = data?.stat_data?.主角?.储物袋;
    const raw = record(bag) && own(bag, name) ? bag[name]?.数量 : undefined;
    const count = typeof raw === 'string' && /^\d+$/u.test(raw) ? Number(raw) : raw;
    return Number.isSafeInteger(count) && count > 0 ? count : 0;
  }

  const hasMaterials = (data, list) => list.length > 0 &&
    list.every(({ 名称, 数量 }) => bagCount(data, 名称) >= 数量);
  const spentMaterials = (before, after, list) => record(before?.stat_data?.主角) &&
    list.every(({ 名称, 数量 }) => bagCount(before, 名称) - bagCount(after, 名称) >= 数量);

  function repairPlan(raw) {
    const id = Number.isSafeInteger(raw?.编号) && raw.编号 >= 0 ? String(raw.编号) : short(raw?.编号,48);
    const part = short(raw?.部位, 48);
    const place = short(raw?.场地, 60);
    const tier = raw?.档位;
    const materials = materialsFrom(raw?.材料, 12, 1000000);
    if (!id || !part || !place || !own(repairRanges, tier) || !materials.length) return null;
    return {
      编号: id, 部位: part, 档位: tier, 材料: materials, 场地: place, 场地就绪: raw.场地就绪 === true,
      现场: typeof raw.现场 === 'string' ? raw.现场 : '',
    };
  }

  function sceneKey(data) {
    const world = data?.stat_data?.世界;
    // The sixth location component describes the surroundings and can change each turn.
    return JSON.stringify([String(world?.当前地点 || '').split(/[·・]/u).slice(0, 5).join('·'), world?.危机程度 || '']);
  }

  const siteReady = (data, plan) => Boolean(plan?.场地就绪 && plan.现场 === sceneKey(data));
  const repairReady = (data, plan) => siteReady(data, plan) && hasMaterials(data, plan.材料);

  function techniqueLevel(data) {
    const level = data?.stat_data?.主角?.功法?.[techniqueName]?.境界;
    return techniqueChapters.findIndex((chapter) => chapter.level === level) + 1;
  }

  function unlockedChapters(realm) {
    const stage = spiritRealms.indexOf(realm);
    return chapterThresholds.filter((threshold) => stage >= spiritRealms.indexOf(threshold)).length;
  }

  const isChapter = (value) => Number.isInteger(value) && value >= 1 && value <= chapterNames.length;
  function knownChapters(data) {
    const entry = data?.stat_data?.主角?.功法?.[techniqueName];
    if (!record(entry)) return 0;
    const description = String(entry.描述 || '');
    const annotation = description.match(/【已参悟诀段】[ \t]*([234])(?=\s|$)/u);
    const oldNotes = description.matchAll(/已(?:参悟|领悟|补齐)(?:了)?(第二段|第三段|末段)|(第二段|第三段|末段)(?:诀文)?已(?:参悟|领悟|补齐)/gu);
    const legacy = [...oldNotes].map((match) => chapterNames.indexOf(match[1] || match[2]) + 1);
    return Math.max(1, techniqueLevel(data), Number(annotation?.[1] || 0), ...legacy);
  }

  function worldClock(value) {
    if (typeof value !== 'string') return null;
    const parts = value.match(/^(.+?)[·・]\s*(\d{1,6})年[·・]\s*(\d{1,2})月(\d{1,2})日[·・]\s*(\d{1,2})(?:点|时|:|：)(\d{1,2})分?$/u);
    if (!parts) return null;
    const [year, month, day, hour, minute] = parts.slice(2).map(Number);
    const time = new Date(0);
    time.setUTCFullYear(year, month - 1, day);
    time.setUTCHours(hour, minute, 0, 0);
    if (time.getUTCFullYear() !== year || time.getUTCMonth() !== month - 1 ||
      time.getUTCDate() !== day || hour >= 24 || minute >= 60) return null;
    return { era: parts[1], time: time.valueOf() };
  }

  function storedSpellAge(spell, data) {
    const started = worldClock(spell?.起时);
    const current = worldClock(data?.stat_data?.世界?.当前时间);
    return started && current && started.era === current.era ? current.time - started.time : null;
  }
  const storedSpellExpired = (spell, data) => storedSpellAge(spell, data) >= 86_400_000;

  function normalizeStoredSpell(raw) {
    const spell = short(raw?.术法, 42);
    return spell ? { 术法: spell, 起时: short(raw.起时, 90) } : null;
  }

  function changeFormLine(value) {
    return '我选择「铸身」，将帝兵重铸为「' + value + '」。';
  }

  function visibleAction(text, label) {
    return typeof text === 'string' && text.split(/\r?\n/u).some((line) => line.trim() === label);
  }

  function askedToReforge(text, name) {
    return visibleAction(text, changeFormLine(name)) || (typeof text === 'string' && text.includes(name) &&
      /(?:重铸成|重铸为|改铸成|改铸为|铸身.*改形)/u.test(text) && !/(?:不要|暂不|保留原|保持原)/u.test(text));
  }

  function api(name) {
    for (const owner of [window, window.TavernHelper, host.TavernHelper]) {
      if (typeof owner?.[name] === 'function') return owner[name].bind(owner);
    }
    const bound = host.TavernHelper?._bind?.['_' + name];
    return typeof bound === 'function' ? bound.bind(window) : undefined;
  }

  function context() {
    return (window.SillyTavern || host.SillyTavern)?.getContext?.();
  }

  const hasOriginalBookName = (name) => name === bookName || name === bookName + '.json' ||
    /^伴生帝兵拓展\s*\(\d+\)$/.test(name);

  function boundWorldbookNames() {
    const names = new Set(api('getGlobalWorldbookNames')?.() || []);
    try {
      names.add(api('getChatWorldbookName')?.('current'));
    } catch {
      // A chat need not have a book of its own.
    }
    try {
      const character = api('getCharWorldbookNames')?.('current');
      for (const name of [character?.primary, ...(character?.additional || [])]) names.add(name);
    } catch {
      // A group chat can have global or chat books while no character is selected.
    }
    return [...names].filter((name) => typeof name === 'string' && name);
  }

  let worldbookMatches = new Map();

  function bookEnabled() {
    return boundWorldbookNames().some((name) => hasOriginalBookName(name) || worldbookMatches.get(name) === true);
  }

  async function checkRenamedWorldbooks() {
    const names = boundWorldbookNames();
    const matches = worldbookMatches;
    if (names.some((name) => hasOriginalBookName(name) || matches.get(name) === true)) return;
    const getWorldbook = api('getWorldbook');
    if (!getWorldbook) return;
    await Promise.all(names.filter((name) => !matches.has(name)).map(async (name) => {
      try {
        const entries = await getWorldbook(name);
        // Workshop downloads can give the same entries a different worldbook name.
        const content = entries.filter((entry) => entry.enabled).map((entry) => entry.content);
        const hasForm = content.some((text) => typeof text === 'string' && text.includes(formTag));
        const hasState = content.some((text) => typeof text === 'string' && stateTag.test(text));
        matches.set(name, hasForm && hasState);
      } catch {
        // Retry on the next refresh if the book is still being loaded.
      }
    }));
  }

  function parseBlock(text, pattern) {
    const match = text.match(pattern);
    if (!match) return null;
    try {
      const body = match[1].trim();
      const fence = String.fromCharCode(96).repeat(3);
      const raw = body.startsWith(fence) && body.endsWith(fence) ? body.slice(3,-3).trim().replace(/^json\s*/iu,'') : body;
      const data = JSON.parse(raw);
      return record(data) ? { data, source: match[1].trim() } : null;
    } catch {
      return null;
    }
  }

  function parseEvent(text) {
    const event = parseBlock(text, storyTag)?.data;
    const title = plain(event?.标题);
    const managed = /^(?:唤醒玄觞|尝试晋升|发起晋升|探查裂痕|修补|弥隙|续纹|铸身|参悟《帝玄归元诀》)/u;
    const options = Array.isArray(event?.选项) ? [...new Set(event.选项.map(plain).filter((value) =>
      value && !managed.test(value)))] : [];
    return title && options.length > 0 ? { title, options } : null;
  }

  let sharedMvu;
  const getMvu = () => sharedMvu || window.Mvu || host.Mvu;
  const getChat = () => api('getChatMessages');

  function readMvuAt(scope) {
    try {
      const data = getMvu().getMvuData(scope);
      return record(data?.stat_data?.主角) && record(data.stat_data.世界) ? data : null;
    } catch {
      return null;
    }
  }

  function messageRecord(ctx, message) {
    const raw = ctx.chat?.[message.message_id];
    const swipe = raw?.swipe_info?.[raw.swipe_id];
    return [message.extra?.[key], raw?.extra?.[key], swipe?.extra?.[key], swipe?.[key]].find(record);
  }

  function read() {
    const ctx = context();
    const chatId = ctx?.getCurrentChatId?.() ?? ctx?.chatId;
    if (!chatId || !getChat() || !getMvu()?.getMvuData || !bookEnabled()) return null;

    const replies = getChat()('0-{{lastMessageId}}', { role: 'all', hide_state: 'all' }).filter((message) =>
      message.role === 'assistant' || (message.is_hidden && message.role === 'system' &&
        ctx.chat?.[message.message_id]?.is_user === false && !message.extra?.type));
    const messages = replies.filter((message) => !message.is_hidden);
    const last = messages.at(-1);
    if (!last) return null;
    const full = getChat()(last.message_id, { include_swipes: true })[0];
    const scope = { type: 'message', message_id: last.message_id };
    const priorReplies = replies.slice(0, replies.indexOf(last));
    const latestData = readMvuAt(scope);
    let before = null;
    for (let index = priorReplies.length - 1; index >= 0 && !before; index--) {
      before = readMvuAt({ type: 'message', message_id: priorReplies[index].message_id });
    }
    const data = latestData || before;
    if (!data) return null;
    const chatKey = JSON.stringify([ctx.characterId, chatId]);
    const branch = JSON.stringify([chatKey, last.message_id, full?.swipe_id, last.message]);
    const currentRecord = messageRecord(ctx, last);
    const previousRecord = priorReplies.findLast((message) => messageRecord(ctx, message));
    const savedRecord = currentRecord || (previousRecord && messageRecord(ctx, previousRecord));
    const sourceRecord = savedRecord || data.stat_data[key];
    const previousInput = ctx?.chat?.[last.message_id - 1];
    let actionText = previousInput?.is_user ? previousInput.mes : '';
    if (!actionText && last.message_id > 0 && !previousInput) {
      const input = getChat()(last.message_id - 1, { role: 'user' })[0];
      if (input?.role === 'user') actionText = input.message;
    }
    const details = { ...initialRecord };
    for (const field of Object.keys(initialRecord)) {
      if (typeof sourceRecord?.[field] === 'string') details[field] = sourceRecord[field];
    }
    if (!spiritRealms.includes(details.帝灵修为)) details.帝灵修为 = '';
    details.修为进度 = details.帝灵修为 === lastRealm ? 100 :
      details.帝灵修为 && validProgress(sourceRecord?.修为进度) ? sourceRecord.修为进度 : 0;
    // Crossing back to the mortal world suspends advancement, not the locked recipe.
    details.晋升材料 = details.修为进度 === 100 && details.帝灵修为 !== lastRealm ?
      promotionMaterials(sourceRecord?.晋升材料) : [];
    details.唤醒暂缓 = !details.帝灵修为 && sourceRecord?.唤醒暂缓 === true;
    details.待核销 = readBill(sourceRecord?.待核销);
    details.待修部位 = details.待核销?.工单 || repairPlan(sourceRecord?.待修部位);
    details.已修部位 = Array.isArray(sourceRecord?.已修部位) ? sourceRecord.已修部位.filter((part) =>
      short(part?.编号, 48) && short(part?.部位, 48)) : [];
    details.兵纹线索 = short(sourceRecord?.兵纹线索, 150);
    details.休养中 = sourceRecord?.休养中 === true;
    details.已参悟诀段 = isChapter(sourceRecord?.已参悟诀段) ? sourceRecord.已参悟诀段 : knownChapters(before || data);
    details.已修成功法 = isChapter(sourceRecord?.已修成功法) ? sourceRecord.已修成功法 : techniqueLevel(before || data);
    const stored = record(sourceRecord) && own(sourceRecord, '藏术') ? sourceRecord.藏术 : sourceRecord?.留印;
    details.藏术 = normalizeStoredSpell(stored);
    details.记载 = Array.isArray(sourceRecord?.记载) ? sourceRecord.记载.filter((entry) =>
      short(entry?.标题, 36) && plain(entry?.结果)) : [];
    const voiceAt=m=>m?.extra?.帝灵碎语||ctx.chat?.[m?.message_id]?.extra?.帝灵碎语;
    const currentVoice=voiceAt(last);
    const voices=currentVoice||voiceAt(priorReplies.findLast(m=>Array.isArray(voiceAt(m)?.条目)));
    details.碎语=Array.isArray(voices?.条目)?voices.条目.filter(x=>typeof x?.id==='string'&&poses.includes(x.动作)&&Array.isArray(x.话语)&&x.话语.length<=3&&x.话语.every(t=>short(t,48))).slice(-30):[];
    const item = data.stat_data.主角.器物?.[key];
    const techniqueGranted = savedRecord?.已传归元诀 === true;
    return { data, before, actionText, scope, branch, chatKey, messages, last, full, item, details,
      previousId: priorReplies.at(-1)?.message_id,
      priorState: (previousRecord && messageRecord(ctx, previousRecord)) || before?.stat_data?.[key],
      currentRecord, voiceMark:currentVoice?.戳, mvuPending: !latestData, affection: readAffection(data),
      hasFormEvent: last.message.includes(formTag) || priorReplies.some((message) => message.message.includes(formTag)),
      registered: Boolean(savedRecord), techniqueGranted };
  }

  function seedFortune(protagonist) {
    if (!record(protagonist.器物) || !own(protagonist.器物, key)) return false;
    const fortunes = protagonist.气运 ??= {};
    if (!record(fortunes) || own(fortunes, key)) return false;
    fortunes[key] = { ...fortuneDefaults };
    return true;
  }

  function seedItem(data, registered) {
    const protagonist = data.stat_data.主角;
    if (!own(protagonist, '器物') && !registered) protagonist.器物 = {};
    const inventory = protagonist.器物;
    if (!record(inventory) || (registered && !own(inventory, key))) return false;
    const original = protagonist.气运?.[key]?.效果;
    const inherited = plain(original);
    const defaults = { ...itemDefaults, 描述: inherited.length >= 30 ? inherited : itemDefaults.描述 };
    if (!own(inventory, key)) {
      inventory[key] = defaults;
      return true;
    }
    const item = inventory[key];
    if (!record(item)) return false;
    let changed = false;
    for (const [field, value] of Object.entries(defaults)) {
      if (own(item, field)) continue;
      item[field] = value;
      changed = true;
    }
    return changed;
  }

  function seedTechnique(data) {
    const protagonist = data.stat_data.主角;
    if (!own(protagonist, '功法')) protagonist.功法 = {};
    const techniques = protagonist.功法;
    if (!record(techniques) || own(techniques, techniqueName)) return false;
    techniques[techniqueName] = { ...techniqueDefaults };
    return true;
  }

  function clearLegacy(data) {
    const legacy = data.stat_data[key];
    if (!record(legacy) || !Object.entries(legacy).every(([field, value]) =>
      own(initialRecord, field) && typeof value === 'string')) return false;
    delete data.stat_data[key];
    const properties = data.schema?.properties;
    const fields = properties?.[key]?.properties;
    if (record(fields) && Object.keys(fields).every((field) => own(initialRecord, field))) delete properties[key];
    return true;
  }

  function remember(next, title, result) {
    next.记载 = [...next.记载, { 标题: title, 结果: result }];
  }

  function recordLoss(view, next, title, reported, required) {
    const list = materialsFrom(reported, required.length, 1000000);
    if (!list.length || !list.every((item) =>
      required.some(({ 名称, 数量 }) => 名称 === item.名称 && 数量 >= item.数量))) return true;
    if (!spentMaterials(view.before, view.data, list)) return false;
    remember(next, title, list.map(({ 名称, 数量 }) => 名称 + '×' + 数量).join('、'));
    return true;
  }

  function partKey(value) {
    if (Number.isSafeInteger(value) && value >= 0) return String(value);
    return short(value, 48).normalize('NFKC').replace(/\s+/gu, '').toLowerCase();
  }

  function samePart(a, b) {
    return partKey(a.编号) === partKey(b.编号) || partKey(a.部位) === partKey(b.部位);
  }

  function matchesWork(result, plan) {
    if (!plan || !record(result)) return false;
    const id = partKey(result.编号);
    const part = partKey(result.部位);
    const name = partKey(plan.部位);
    if (part && part !== name) return false;
    return id === partKey(plan.编号) || id === name || part === name;
  }

  // A fresh inspection can update the site. It cannot change an accepted bill.
  function inspectWork(raw, current, data) {
    const plan = repairPlan(raw);
    if (!plan) return null;
    const fixed = current && samePart(current, plan) ? current : plan;
    return { ...fixed, 场地: plan.场地, 场地就绪: plan.场地就绪, 现场: sceneKey(data) };
  }

  function readBill(raw) {
    const plan = repairPlan(raw?.工单);
    const counts = raw?.原有数量;
    if (!plan || !Number.isInteger(raw.楼层) || !Array.isArray(counts) ||
        counts.length !== plan.材料.length || !counts.every((n,i) => Number.isSafeInteger(n) && n >= plan.材料[i].数量)) return null;
    if (!record(raw.结算) || !matchesWork(raw.结算,plan) || raw.结算.结果 !== '完成') return null;
    return { ...raw, 工单:plan, 下一处:repairPlan(raw.下一处) };
  }

  function unpaidMaterials(bill, data) {
    const bag = data?.stat_data?.主角?.储物袋;
    if (!record(bag)) return bill.工单.材料;
    const missing = [];
    bill.工单.材料.forEach(({名称, 数量}, i) => {
      const value = bag[名称]?.数量;
      const valid = !own(bag, 名称) || (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0)
        || (typeof value === 'string' && /^\d+$/u.test(value));
      const spent = valid ? Math.max(0, bill.原有数量[i] - bagCount(data, 名称)) : 0;
      if (spent < 数量) missing.push({名称,数量:数量 - spent});
    });
    return missing;
  }

  function needsReview(reason, work) {
    return { 状态:'待补判', 原因:reason, 部位:work?.部位 || '' };
  }

  function applyRepair(next, bill, data) {
    const plan = bill.工单;
    const result = bill.结算;
    const repeated = next.已修部位.some(previous => samePart(previous,plan));
    const before = next.修为进度;
    if (next.帝灵修为 && !repeated) {
      const [low, high] = repairRanges[plan.档位];
      const cap = high === 10 && result.关键结构完整 !== true ? 9 : high;
      const raw = result.修为增量;
      const amount = Number.isInteger(raw) ? raw : /^\+?\d{1,4}$/u.test(String(raw)) ? Number(raw) : low;
      next.修为进度 = Math.min(100, before + Math.max(low, Math.min(amount, cap)));
    }
    if (!repeated) next.已修部位 = [...next.已修部位, {编号:plan.编号,部位:plan.部位}];
    next.待核销 = null;
    next.待修部位 = bill.下一处;
    if (plan.档位 !== '弥隙') next.兵纹线索 = short(result.兵纹线索, 150) || next.兵纹线索;
    const gain = next.修为进度 - before;
    const note = gain ? '修为 +' + gain : repeated ? '旧处重修' : next.修为进度 === 100 ? '修为已满' : '帝灵沉寂';
    remember(next, plan.档位, plan.部位 + '已修复 · ' + note);
    const newForm = short(bill.改形, 40);
    if (newForm && plan.档位 === '铸身' && newForm !== next.器形) {
      next.器形 = newForm;
      next.器形描述 = own(forms, newForm) ? forms[newForm] : newForm;
      remember(next, '器形重铸', newForm);
    }
    next.器形描述 = plain(bill.器形描述) || next.器形描述;
    next.状态 = short(bill.状态,28) || next.状态;
    if (next.修为进度 === 100 && canAscendFrom(next.帝灵修为, data) && !next.晋升材料.length) {
      next.晋升材料 = promotionMaterials(bill.晋升材料);
    }
    return {状态:'已修成',部位:plan.部位,档位:plan.档位,增量:gain,原因:note,耗材:plan.材料};
  }

  function reconcileBill(view, next, payload) {
    const bill = next.待核销;
    const plan = bill.工单;
    const id = partKey(plan.编号);
    const sameTurn = bill.楼层 === view.last.message_id;
    const confirmed = partKey(payload?.核销) === id || matchesWork(payload?.修补结算,plan) && payload.修补结算.结果 === '完成';
    const missing = unpaidMaterials(bill, view.data);
    if (!sameTurn && partKey(payload?.撤回核销) === id && view.actionText.includes('撤回核销')) {
      next.待核销 = null;
      next.待修部位 = plan;
      return {状态:'已撤回',部位:plan.部位,原因:'保留待修部位'};
    }

    // Accept a delayed write on this turn or the immediately following reply.
    // A different transaction or a later floor needs explicit attribution.
    const otherUse = payload?.晋升结果 || payload?.修补结算 || payload?.勘查 ||
      /出售|售出|卖掉|卖给|赠给|赠予|送给|炼丹|炼器|丢弃|交易|购买|交换|炼药|换取|消耗于/u.test(
        view.actionText + '\n' + storyText(view.last.message));
    const nextReply = bill.楼层 === view.previousId && !otherUse && !payload?.核销 &&
      plan.材料.every(({名称,数量},i) => bill.原有数量[i] - bagCount(view.data,名称) === 数量);
    if (!missing.length && (sameTurn || nextReply || confirmed)) {
      const settled = applyRepair(next,bill,view.data);
      if (!sameTurn && payload?.勘查) {
        const following = inspectWork(payload.勘查,next.待修部位,view.data);
        if (following && !samePart(following, plan)) next.待修部位 = following;
      }
      return settled;
    }
    return {状态:'待核销',部位:plan.部位,档位:plan.档位,原因:missing.length ? '耗材待扣' : '核对耗材归属'};
  }

  function resolveWork(view, next, payload) {
    if (next.待核销) return reconcileBill(view,next,payload);
    const previous = next.待修部位;
    const result = payload?.修补结算;
    const current = inspectWork(payload?.勘查,previous,view.data);
    if (!result) {
      if (current) next.待修部位 = current;
      else if (payload?.勘查 === null) next.待修部位 = null;
      if (payload?.勘查 && !current) return needsReview('勘查清单不全',previous);
      if (repairClaim(view)) return needsReview('缺少修补结果',next.待修部位);
      return null;
    }

    // Match the operation before applying a second, unrelated inspection.
    const inline = inspectWork(result,previous,view.data);
    const work = [current,previous,inline].find(plan => matchesWork(result, plan));
    if (!work) {
      if (!previous && current) next.待修部位 = current;
      return needsReview(previous || current ? '部位与勘查不符' : '缺少勘查清单',next.待修部位);
    }
    const conflict = next.已修部位.some(p => partKey(p.编号) === partKey(result.编号) && !samePart(work,p));
    if (conflict) return needsReview('部位编号冲突',work);
    next.待修部位 = work;
    if (!siteReady(work === previous ? view.before : view.data,work)) return needsReview('场地待核实',work);
    if (!['完成','中断'].includes(result.结果)) return needsReview('修补结果不明',work);
    if (result.结果 === '中断') {
      const consumed = materialsFrom(result.消耗,work.材料.length,1000000);
      if (result.消耗?.length && (!consumed.length || !consumed.every(item =>
        work.材料.some(cost => cost.名称 === item.名称 && cost.数量 >= item.数量)))) return needsReview('中断清单不符',work);
      if (consumed.length && !recordLoss(view,next,'修补耗材',consumed,work.材料)) return needsReview('中断耗材待核实',work);
      return {状态:'已中断',部位:work.部位,原因:'保留待修部位'};
    }
    if (!hasMaterials(view.before,work.材料)) return needsReview('修补前材料不足',work);
    const newForm = short(result.新器形,40);
    const following = current && !samePart(current,work) ? current : null;
    next.待核销 = {
      楼层:view.last.message_id,
      工单:work,
      原有数量:work.材料.map(item => bagCount(view.before,item.名称)),
      结算:{编号:work.编号,部位:work.部位,结果:'完成',修为增量:result.修为增量,
        关键结构完整:result.关键结构完整 === true,兵纹线索:short(result.兵纹线索,150)},
      改形:newForm && askedToReforge(view.actionText,newForm) ? newForm : '',
      下一处:following,
      状态:short(payload.状态,28),
      器形描述:plain(payload.器形描述),
      晋升材料:promotionMaterials(payload.晋升材料)
    };
    return reconcileBill(view,next,payload);
  }

  function settlePromotion(view, next, payload) {
    const destination = nextRealm(next.帝灵修为,view.data);
    if (!destination || next.修为进度 !== 100 || !next.晋升材料.length) return true;
    const materials = promotionNeeds(next);
    if (!hasMaterials(view.before, materials)) return true;
    if (payload.晋升结果 === '中断') return recordLoss(view, next, '晋升耗材', payload.晋升消耗, materials);
    const completed = payload.晋升结果 === '完成' || payload.晋升成功 === true;
    if (!completed || payload.帝灵修为 !== destination) return true;
    if (!spentMaterials(view.before, view.data, materials)) return false;
    const target = payload.帝灵修为;
    remember(next, '玄觞晋升', next.帝灵修为 + ' → ' + target);
    next.帝灵修为 = target;
    next.修为进度 = target === lastRealm ? 100 : 0;
    next.晋升材料 = [];
    return true;
  }



  function settleTechnique(view, next, payload) {
    const studied = payload?.参悟完成;
    const level = techniqueLevel(view.data);
    if (level && isChapter(studied) && studied === Math.max(1, next.已参悟诀段) + 1 &&
      studied <= unlockedChapters(next.帝灵修为)) {
      next.已参悟诀段 = studied;
      remember(next, '参悟《帝玄归元诀》', chapterNames[studied - 1]);
    }
    if (level > next.已修成功法) {
      if (level > 1) remember(next, '《帝玄归元诀》', '修成' + techniqueChapters[level - 1].level);
      next.已修成功法 = level;
    }
    next.已参悟诀段 = Math.max(next.已参悟诀段, level);

    const age = storedSpellAge(next.藏术, view.data);
    const result = payload?.藏术结算;
    if (age >= 86_400_000 || (age === null && result === '到期') ||
      result === '玄觞引发' || result === '玄觞散去') {
      next.藏术 = null;
    }
    if (level === chapterNames.length && !next.藏术) {
      const spell = normalizeStoredSpell(payload?.藏术);
      if (spell) next.藏术 = { ...spell, 起时: short(view.data.stat_data.世界.当前时间, 90) };
    }
  }

  function storyText(message) {
    return message.replace(/\[(DibingEvent|DibingState|DibingVoice)\][\s\S]*?\[\/\1\]/gi,'')
      .replace(/<(think|thinking|analysis|UpdateVariable)\b[^>]*>[\s\S]*?<\/\1>/gi,'').replaceAll(formTag,'').trim();
  }

  function repairClaim(view) {
    if (!view.details.器形) return false;
    const story = storyText(view.last.message);
    if (/尚未修成|中断|未能修复|无法修补|未曾动手|未完成|暂缓修补|修补失败/u.test(story)) return false;
    if (/我选择「(?:弥隙|续纹|铸身)」|我要修补「/u.test(view.actionText)) return true;
    const action = /修补|修复|弥隙|续纹|铸身|重铸/u.test(view.actionText);
    const work = view.details.待修部位;
    const paid = work && spentMaterials(view.before,view.data,work.材料);
    const evidence = /修复|修补|弥合|合拢|补完|续好|重铸|归位|接续|消耗/u.test(story);
    if ((action || paid) && evidence) return true;
    const aboutArtifact = work || action || /帝兵|玄觞|弥隙|续纹|铸身|兵纹|断纹/u.test(story);
    return aboutArtifact && /(?:已经|成功|终于|顺利|彻底|完全|完成了?|已)(?:完全|彻底)?(?:弥隙|续纹|铸身|修复|修补)|(?:修补|修复|弥隙|续纹|铸身)(?:完成|完毕|成功|已成)|(?:裂隙|裂痕|浅裂|断纹|裂口)[^。！？\n]{0,10}(?:已合|合拢|修复|愈合)/u.test(story);
  }

  function readStoryReceipt(message) {
    const blocks = [];
    for (const match of message.matchAll(new RegExp(stateTag.source, 'g'))) {
      const receipt = parseBlock(match[0],stateTag);
      if (receipt) blocks.push(receipt);
    }
    if (!blocks.length) return null;
    // Some models put the inspection and the result into adjacent blocks.
    const data = blocks.reduce((fields,block) => ({...fields,...block.data}),{});
    return {data,source:blocks.map(block => block.source).join('\n')};
  }

  function receiptFor(view) {
    const native = readStoryReceipt(view.last.message);
    const supplement = extraReceipt(view);
    if (!native || !supplement) return native || supplement;
    // A supplement only fills the failed work, never the other successful actions.
    const data = {...native.data};
    for (const field of ['勘查','修补结算','核销']) {
      if (own(supplement.data,field)) data[field] = supplement.data[field];
    }
    if (!data.晋升材料 && supplement.data.晋升材料) data.晋升材料 = supplement.data.晋升材料;
    return {data,source:native.source + '\n' + supplement.source};
  }

  function recoverUnsettled(view, receipt) {
    // Old clients marked ignored work as read. Only retry the active message
    // when its history proves that no repair was committed on this branch.
    if (view.currentRecord?.历史修补已登记 || view.currentRecord?.本轮修补 || !receipt?.data.修补结算 || !view.priorState) return false;
    const previous = view.priorState.记载;
    return Array.isArray(previous) && !view.details.记载.slice(previous.length).some(entry =>
      own(repairRanges,entry.标题) || entry.标题 === '修补耗材');
  }

  function applyStory(next, payload, work, data) {
    if (!work || work.状态 === '已修成') {
      if (next.器形) next.器形描述 = plain(payload.器形描述) || next.器形描述;
      next.状态 = short(payload.状态,28) || next.状态;
    }
    if (payload.兵纹线索 === null && !payload.修补结算) next.兵纹线索 = '';
    if (canAscendFrom(next.帝灵修为, data) && next.修为进度 === 100 && !next.晋升材料.length) {
      next.晋升材料 = promotionMaterials(payload.晋升材料);
    }
    if (spiritRealms.indexOf(next.帝灵修为) >= spiritRealms.indexOf('金丹期')) {
      if (payload.玄觞动静 === '退养') next.休养中 = true;
      if (payload.玄觞动静 === '恢复') next.休养中 = false;
    }
  }

  function resolveTurn(view) {
    const receipt = receiptFor(view);
    const local = view.currentRecord;
    const freshReceipt = receipt && receipt.source !== local?.回执;
    const payload = freshReceipt || recoverUnsettled(view,receipt) ? receipt.data : null;
    const next = {...view.details};
    if (!next.帝灵修为 && (payload?.唤醒 === true || payload?.帝灵修为 === spiritRealms[1])) {
      next.帝灵修为 = spiritRealms[1];
      next.唤醒暂缓 = false;
      next.修为进度 = 0;
      remember(next, '玄觞初醒', '炼气期 · 传下《帝玄归元诀》首段');
    }

    let work = null;
    let accepted = true;
    const finished = ['已修成','已中断','已撤回'].includes(local?.本轮修补?.状态);
    if (!finished && (next.待核销 || payload || (!local?.本轮修补 && repairClaim(view)))) {
      work = resolveWork(view,next,payload);
    }
    if (payload) {
      if (!work && !payload.修补结算 && (payload.晋升结果 || payload.晋升成功 === true)) {
        accepted = settlePromotion(view,next,payload);
      }
      if (accepted) applyStory(next,payload,work,view.data);
    }
    settleTechnique(view,next,payload);
    const changed = !same(next,view.details);
    const feedbackChanged = work && !same(work,local?.本轮修补);
    if (!changed && !feedbackChanged && !(payload && accepted) && view.registered) return null;

    if (work) next.本轮修补 = work;
    if (payload && accepted) next.回执 = receipt.source;
    if (view.details.帝灵修为 && view.details.帝灵修为 !== next.帝灵修为) {
      next.本轮晋升 = { 原境界:view.details.帝灵修为,新境界:next.帝灵修为 };
    }
    return {...next,本轮变更:changed || local?.本轮变更 === true};
  }

  let disposed = false;
  let generating = false;
  let variableUpdate = false;
  let waitingForMvu = false;
  let ready = false;
  let queue = Promise.resolve();
  let timer;
  let startup;
  let observer;
  let injection;
  let injectedText = '';
  let selectedAction;
  let presentation;
  let fallbackHook;
  let activeHook;
  const stops = [];
  const mounts = new WeakMap();

  function busy() {
    return generating || variableUpdate || getMvu()?.isDuringExtraAnalysis?.()
      || doc.body?.dataset.generating === 'true';
  }

  function enqueue(work) {
    const pending = queue.then(() => { if (!disposed) return work(); });
    queue = pending.catch((error) => console.error('[伴生帝兵]', error));
    return pending;
  }

  async function saveMvuData(view, data) {
    const fresh = read();
    if (fresh?.branch !== view.branch || fresh.mvuPending) return null;
    if (!same(fresh.data.stat_data,view.data.stat_data)) {
      schedule();
      return null;
    }
    await getMvu().replaceMvuData(data, view.scope);
    const saved = read();
    if (saved?.branch !== view.branch) return null;
    api('eventEmit')?.('daoyuan_mvu_manual_updated');
    return saved;
  }

  async function saveRecord(view, state) {
    const fresh = read();
    if (fresh?.branch !== view.branch || fresh.mvuPending) return null;
    const { swipes_info: swipes, swipe_id: swipe } = fresh.full || {};
    if (!Array.isArray(swipes) || !Number.isInteger(swipe)) return null;
    const info = structuredClone(swipes);
    // The active message has its own extras. A Tavern swipe can wrap its extras in a metadata object.
    const currentSwipe = info[swipe];
    let extra = record(fresh.last.extra) ? fresh.last.extra : currentSwipe;
    if (extra === currentSwipe && record(currentSwipe?.extra)) extra = currentSwipe.extra;
    if (!record(extra)) extra = {};
    const previous = record(extra[key]) ? extra[key] : {};
    const {碎语,仅碎语,本楼碎语戳,...game}=state;
    const next=fresh.techniqueGranted?{...game,已传归元诀:true}:game;
    const updated={...extra};
    if(!仅碎语)updated[key]={...previous,...next};
    if(仅碎语||本楼碎语戳){
      updated.帝灵碎语={戳:本楼碎语戳||fresh.voiceMark||voiceStamp(fresh),条目:碎语.slice(-30)};
    }
    info[swipe]=updated;
    await api('setChatMessages')([{message_id:fresh.last.message_id,swipes_info:info}],{refresh:'none'});
    const saved=read();
    if(saved?.branch!==view.branch)return null;
    if((仅碎语||本楼碎语戳)&&!same(saved.details.碎语,碎语))return null;
    if(仅碎语)return saved;
    const actual=saved.currentRecord;
    return record(actual)&&Object.entries(next).every(([field,value])=>same(actual[field],value))?saved:null;
  }

  function promotionContext(view) {
    const {details,data} = view;
    const destination = nextRealm(details.帝灵修为,data);
    const extras = destination && details.修为进度 === 100 ? details.晋升材料 : [];
    return {
      所在界: inXianWorld(data) ? '仙界' : '玄天界',
      下一境界: destination || undefined,
      晋升材料: extras,
      晋升清单: extras.length ? promotionNeeds(details) : [],
    };
  }

  function currentRecord(view) {
    const {details} = view;
    return {
      器形: plain(details.器形),
      器形描述: plain(details.器形描述),
      状态: plain(details.状态),
      帝灵修为: details.帝灵修为,
      玄觞能力: details.帝灵修为 ? realmAbilities[details.帝灵修为] || '' : '',
      修为进度: details.修为进度,
      玄觞好感: details.帝灵修为 ? view.affection : undefined,
      ...promotionContext(view),
      待修部位: details.待修部位 && {
        编号: details.待修部位.编号,
        部位: details.待修部位.部位,
        档位: details.待修部位.档位,
        材料: details.待修部位.材料,
        场地: details.待修部位.场地,
        场地就绪: siteReady(view.data, details.待修部位),
        材料齐备: hasMaterials(view.data, details.待修部位.材料),
      },
      已修总数:details.已修部位.length,
      已修部位: details.已修部位.slice(-5).map(({编号,部位}) => ({编号,部位})),
      待核销: details.待核销 && {
        编号:details.待核销.工单.编号,部位:details.待核销.工单.部位,
        尚欠:unpaidMaterials(details.待核销,view.data)
      },
      兵纹线索: details.兵纹线索,
      玄觞休养: details.休养中,
      已参悟诀段: Math.max(details.已参悟诀段, techniqueLevel(view.data)),
      藏术: details.藏术,
    };
  }

  function injectRecord(view) {
    const content = record(view?.item) ? '【伴生帝兵记录】\n' + JSON.stringify(currentRecord(view)) : '';
    if (content === injectedText) return;
    if (injection?.uninject) injection.uninject();
    else if (injectedText) api('uninjectPrompts')?.([promptId]);
    injection = content ? api('injectPrompts')?.([{
      id: promptId, position: 'in_chat', depth: 1, role: 'system', content, should_scan: false,
    }]) : null;
    injectedText = content;
  }

  function el(tag, value) {
    const node = doc.createElement(tag);
    if (value) node.textContent = value;
    return node;
  }

  function button(name, callback, disabled = false) {
    const node = el('button', name);
    node.type = 'button';
    node.disabled = disabled;
    node.addEventListener('click', callback);
    return node;
  }

  function selectAction(view, line, allowed = () => true) {
    if (busy()) return false;
    const latest = read();
    const input = doc.querySelector('#send_textarea');
    if (!input || latest?.branch !== view.branch || latest.mvuPending || !record(latest.item) || !allowed(latest)) return false;
    const prior = selectedAction?.chatKey === latest.chatKey ? selectedAction.line : '';
    const draft = input.value.split('\n').filter((text) => text !== line && (!prior || text !== prior)).join('\n');
    input.value = draft + (draft && !draft.endsWith('\n') ? '\n' : '') + line;
    selectedAction = { chatKey: latest.chatKey, line };
    if(floating?.layer.open)floating.close();
    input.dispatchEvent(new host.Event('input', { bubbles: true }));
    input.focus();
    return true;
  }

  const actionLine = (label) => '我选择「' + label + '」。';
  const studyAllowed = (view, number) => techniqueLevel(view.data) > 0 &&
    number === Math.max(1, view.details.已参悟诀段, techniqueLevel(view.data)) + 1 &&
    number <= unlockedChapters(view.details.帝灵修为);

  function armoryButton(text, callback, disabled = false, primary = false) {
    const control = button(text, callback, disabled);
    control.className = 'armory-action' + (primary ? ' primary' : '');
    return control;
  }

  function materialRow(data, material) {
    const { 名称, 数量 } = material;
    const count = bagCount(data, 名称);
    const row = el('li');
    const value = el('span', count + ' / ' + 数量);
    value.className = 'owned-count';
    value.dataset.ready = String(count >= 数量);
    value.setAttribute('aria-label', '已有 ' + count + '，所需 ' + 数量);
    row.append(el('span', 名称), value);
    return row;
  }

  function roundChanges(view) {
    const list = [];
    if (view.mvuPending) return list;
    const old = view.priorState || {};
    const compare = (label, from, to) => {
      if (!same(from,to)) list.push({label,from:from ?? '未有',to:to ?? '未有'});
    };
    if (view.priorState || view.currentRecord) {
      const d = view.details;
      for (const [field,label] of [['器形','帝兵器形'],['器形描述','器形描述'],['状态','器身状态'],['帝灵修为','玄觞境界']]) {
        compare(label,old[field] || initialRecord[field] || null,d[field] || null);
      }
      compare('玄觞修为',validProgress(old.修为进度) ? old.修为进度 : 0,d.修为进度);
      compare('玄觞休养',old.休养中 ? '休养中' : '平常',d.休养中 ? '休养中' : '平常');
      compare('兵纹线索',old.兵纹线索 || null,d.兵纹线索 || null);
      compare('已参悟诀段',old.已参悟诀段 || knownChapters(view.before),d.已参悟诀段);
      compare('兵中藏法',old.藏术?.术法 || old.留印?.术法 || null,d.藏术?.术法 || null);
      const supplies = m => (Array.isArray(m) ? m : []).filter(x => x?.名称).map(x => x.名称 + '×' + x.数量).join('、') || null;
      const work = p => p ? [p.档位,p.部位,p.场地,supplies(p.材料),p.场地就绪 ? '场地就绪' : '场地待备'].filter(Boolean).join(' · ') : null;
      compare('待修部位',work(old.待修部位),work(d.待修部位));
      compare('晋升附材',supplies(old.晋升材料),supplies(d.晋升材料));
    }
    if (view.before) {
      const was = view.before.stat_data.主角;
      const now = view.data.stat_data.主角;
      const fortuneText = entry => record(entry) ? [entry.使用状态, entry.压制状态, entry.效果].filter(Boolean).join(' · ') || '已登记' : null;
      compare('帝兵气运',fortuneText(was.气运?.[key]),fortuneText(now.气运?.[key]));
      const itemText = item => !record(item) ? null : [item.状态,item.损耗度 === undefined ? '' : '损耗度 ' + item.损耗度,item.描述].filter(Boolean).join(' · ');
      const method = t => !record(t) ? null : [t.境界,t.熟练度 === undefined ? '' : '熟练度 ' + t.熟练度].filter(Boolean).join(' · ');
      compare('主角器物',itemText(was.器物?.[key]),itemText(view.item));
      compare(techniqueName,method(was.功法?.[techniqueName]),method(now.功法?.[techniqueName]));
      if (view.details.帝灵修为) compare('玄觞好感',readAffection(view.before),view.affection);
      const tracked = new Set(materialsFrom(view.currentRecord?.本轮修补?.耗材,12,1000000).map(item => item.名称));
      for (const source of [old,view.details]) {
        for (const items of [source.待修部位?.材料,source.晋升材料]) {
          if (Array.isArray(items)) for (const m of items) if (m?.名称) tracked.add(m.名称);
        }
        if (source.晋升材料?.length && promotionPills[source.帝灵修为]) tracked.add(promotionPills[source.帝灵修为]);
      }
      for (const name of tracked) compare(name,bagCount(view.before,name),bagCount(view.data,name));
    }
    const feedback = workFeedback(view);
    if (feedback && ['已修成','已撤回','已中断'].includes(feedback.状态)) {
      list.unshift({label:'修补结算',from:null,to:[feedback.部位,feedback.状态,feedback.原因].filter(Boolean).join(' · ')});
    }
    if (!list.length && !feedback && view.currentRecord?.本轮变更 === true) {
      const latest = view.details.记载.at(-1);
      list.push({label:'帝兵记录',from:null,to:latest ? latest.标题 + ' · ' + latest.结果 : '已更新'});
    }
    return list;
  }

  function messageStamp(text) {
    let hash = 2166136261;
    for (let i=0;i<text.length;i++) hash = Math.imul(hash ^ text.charCodeAt(i),16777619);
    return text.length + '-' + (hash>>>0).toString(36);
  }

  function extraReceipt(view) {
    const extra = view.currentRecord?.补判;
    if (!extra || extra.正文 !== messageStamp(view.last.message) || !record(extra.结果)) return null;
    return { data:extra.结果, source:'额外API/' + extra.正文 + '/' + JSON.stringify(extra.结果) };
  }

  const settingsKey = 'bansheng-dibing.extra-api.v1';
  function providerConfig() {
    let stored = {}, secret = {};
    try { stored = JSON.parse(host.localStorage.getItem(settingsKey) || '{}') || {}; } catch {}
    try { secret = JSON.parse(host.sessionStorage.getItem(settingsKey) || '{}') || {}; } catch {}
    const base = typeof stored.base === 'string' ? stored.base : '';
    const model = typeof stored.model === 'string' ? stored.model : '';
    const savedToken = typeof stored.token === 'string' ? stored.token : '';
    const legacyToken = !savedToken && secret.base === base && typeof secret.token === 'string' ? secret.token : '';
    if (legacyToken) {
      try {
        host.localStorage.setItem(settingsKey, JSON.stringify({ base, model, token: legacyToken }));
        host.sessionStorage.removeItem(settingsKey);
      } catch {}
    }
    return { base, model, token: savedToken || legacyToken };
  }

  function providerBase(value) {
    const raw = typeof value === 'string' ? value.trim() : '';
    if (!raw) throw Error('未填写接口地址：请填入以 http:// 或 https:// 开头的地址（如 https://api.example.com/v1）');
    let url;
    try { url = new URL(raw); } catch { throw Error('接口地址无法解析：必须包含 http:// 或 https:// 协议头且不能有多余空格'); }
    if (!['http:','https:'].includes(url.protocol)) throw Error('接口地址协议不受支持：仅允许 http:// 或 https://');
    if (url.username || url.password || url.search || url.hash) throw Error('接口地址含多余部分：请去掉用户名、密码、?参数或 #片段，只填到 /v1');
    return url.href.replace(/\/+$/,'').replace(/\/(?:chat\/completions|models)$/,'');
  }

  function extractErrorDetail(text) {
    if (!text) return '';
    try {
      const parsed = JSON.parse(text);
      const msg = parsed?.error?.message ?? parsed?.message ?? parsed?.detail ?? parsed?.error;
      if (typeof msg === 'string' && msg.trim()) return msg.trim().replace(/\s+/g,' ').slice(0,120);
    } catch {}
    if (/^\s*</.test(text)) return '';
    return text.trim().replace(/\s+/g,' ').slice(0,120);
  }

  function formatHttpError(status, url, bodyText) {
    const detail = extractErrorDetail(bodyText);
    const suffix = detail ? '（接口返回：' + detail + '）' : '';
    if (status === 401) return '鉴权失败 (HTTP 401)：API 密钥未填、填错或已过期' + suffix;
    if (status === 403) return '权限不足 (HTTP 403)：当前密钥无权调用此模型或被中转站拦截' + suffix;
    if (status === 404) return '路径不存在 (HTTP 404)：请检查接口地址是否漏写或错写 /v1（请求了 ' + url + '）' + suffix;
    if (status === 405) return '请求方式被拒 (HTTP 405)：地址可能写到了非接口页面，请只填到 /v1' + suffix;
    if (status === 429) return '请求受限或额度不足 (HTTP 429)：账号余额耗尽、并发超限或触发限流' + suffix;
    if (status >= 500) return '上游模型服务故障 (HTTP ' + status + ')：服务端暂时不可用，请稍后重试' + suffix;
    return '接口拒绝请求 (HTTP ' + status + ')' + (detail ? '：' + detail : '：请核对模型名与 OpenAI 接口格式');
  }

  async function providerRequest(cfg,path,payload,signal) {
    const url = providerBase(cfg.base) + '/' + path;
    const headers = {Accept:'application/json'};
    if (cfg.token) headers.Authorization = 'Bearer ' + cfg.token;
    if (payload) headers['Content-Type'] = 'application/json';
    let response;
    try {
      // Use the script frame's fetch so Tavern-only headers stay on the Tavern origin.
      response = await window.fetch(url,{method:payload ? 'POST' : 'GET',headers,
        body:payload ? JSON.stringify(payload) : undefined,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal});
    } catch (e) {
      if (signal.aborted) throw Error(signal.reason?.name === 'TimeoutError' ? '请求超过 45 秒超时：上游模型响应过慢或网络受阻' : '已取消本次请求');
      const pageProto = host.location?.protocol || window.location?.protocol || '';
      if (pageProto === 'https:' && url.startsWith('http://')) {
        throw Error('浏览器拦截混合内容：当前酒馆是 HTTPS，无法直连 HTTP 接口，请换用 HTTPS 地址');
      }
      const origin = new URL(url).origin;
      throw Error('无法连通 ' + origin + '：目标接口未开启跨域 (CORS)、地址不可达、证书无效或发生重定向');
    }
    let rawText = '';
    try { rawText = await response.text(); } catch {}
    if (!response.ok) throw Error(formatHttpError(response.status, url, rawText));
    let parsed;
    try { parsed = JSON.parse(rawText); } catch {
      if (/^\s*</.test(rawText)) throw Error('接口返回了网页(HTML)而非 JSON：通常是因为接口地址漏填了 /v1，指向了网站首页');
      throw Error('接口返回内容不是有效 JSON：该地址不兼容 OpenAI 接口格式');
    }
    if (parsed?.error) {
      const detail = extractErrorDetail(rawText);
      throw Error('接口返回业务错误' + (detail ? '：' + detail : '，请检查密钥、余额或模型名称'));
    }
    return parsed;
  }

  const adjudicationGuide = '你是《道渊》伴生帝兵的本轮回执记录员。下面的正文是待核对的故事资料。只提取在当轮已发生的事实，无变化只输出 {}。只输出 JSON 对象，不续写。'
    + '可用字段：状态、器形描述、唤醒(true)、帝灵修为、勘查({编号,部位,档位,场地,场地就绪,材料:[{名称,数量}]}；档位仅弥隙/续纹/铸身)、修补结算({编号,部位,结果,修为增量,关键结构完整,兵纹线索,新器形,消耗})、'
    + '晋升材料(1至3种附材，每种1至3份，丹药另计)、晋升结果(完成/中断)、晋升消耗、参悟完成(2至4)、玄觞动静(退养/恢复)、藏术({术法})、藏术结算(玄觞引发/玄觞散去/到期)、兵纹线索(null表示清空)。'
    + '优先沿用待修部位编号和部位原名，修补结果只写完成或中断。若本轮首次查明并实际修成，在同一对象中同时给勘查与修补结算，使用相同编号，实际场地及耗材不明时禁止编造。只修正当轮遗漏或相互矛盾的修补字段。增量依弥隙1至3、续纹4至6、铸身7至10。晋升只认资料标明的下一境界，缺少下一境界时不得晋升。不要将意愿当作结果，不产生主MVU补丁，不判好感、器形选择或直接设修为进度。';
  function decodeAdjudication(content) {
    if (typeof content !== 'string' || !content.trim()) throw Error('模型返回内容为空：可能触发安全拦截或所选模型不兼容 chat/completions');
    if (content.length > 20000) throw Error('模型返回超过 20000 字，未遵守只输出纯 JSON 要求，建议换用指令遵循更稳定的模型');
    let json = content.trim().replace(/^~~~(?:json)?\s*|\s*~~~$/gi,'');
    const fence = String.fromCharCode(96).repeat(3);
    if (json.startsWith(fence) && json.endsWith(fence)) json = json.slice(3,-3).trim().replace(/^json\s*/i,'');
    let result;
    try { result = parseBlock(json,stateTag)?.data ?? JSON.parse(json); } catch {
      const snippet = json.replace(/\s+/g,' ').slice(0,48);
      throw Error('模型未输出有效 JSON（开头为「' + snippet + '」），请重试或更换模型');
    }
    const allowed = ['状态','器形描述','唤醒','帝灵修为','勘查','修补结算','晋升材料','晋升结果','晋升消耗','参悟完成','玄觞动静','藏术','藏术结算','兵纹线索'];
    if (!record(result)) throw Error('模型返回的不是 JSON 对象，而是数组或单值');
    const unsupported = Object.keys(result).filter(k => !allowed.includes(k));
    if (unsupported.length) throw Error('模型返回了不支持的回执字段：' + unsupported.join('、'));
    const badFields = [];
    if (own(result,'勘查') && result.勘查 !== null && !repairPlan(result.勘查)) badFields.push('勘查');
    if (own(result,'晋升材料') && !promotionMaterials(result.晋升材料).length) badFields.push('晋升材料');
    if (own(result,'帝灵修为') && !spiritRealms.slice(1).includes(result.帝灵修为)) badFields.push('帝灵修为');
    if (own(result,'修补结算') && (!(partKey(result.修补结算?.编号) || partKey(result.修补结算?.部位)) || !['完成','中断'].includes(result.修补结算?.结果))) badFields.push('修补结算');
    if (own(result,'晋升结果') && !['完成','中断'].includes(result.晋升结果)) badFields.push('晋升结果');
    if (own(result,'唤醒') && typeof result.唤醒 !== 'boolean') badFields.push('唤醒');
    if (own(result,'状态') && !short(result.状态,28)) badFields.push('状态');
    if (own(result,'器形描述') && !short(result.器形描述,1800)) badFields.push('器形描述');
    if (own(result,'参悟完成') && ![2,3,4].includes(result.参悟完成)) badFields.push('参悟完成');
    if (own(result,'玄觞动静') && !['退养','恢复'].includes(result.玄觞动静)) badFields.push('玄觞动静');
    if (own(result,'藏术') && !normalizeStoredSpell(result.藏术)) badFields.push('藏术');
    if (own(result,'藏术结算') && !['玄觞引发','玄觞散去','到期'].includes(result.藏术结算)) badFields.push('藏术结算');
    if (own(result,'兵纹线索') && result.兵纹线索 !== null && !short(result.兵纹线索,150)) badFields.push('兵纹线索');
    if (badFields.length) throw Error('模型返回的回执字段格式有误：' + badFields.join('、'));
    return result;
  }

  function reviewBlock(view) {
    if (!view || view.mvuPending || busy()) return '本轮 MVU 变量仍在同步中，请等状态栏更新完成后再补判';
    if (!view.details.器形) return '伴生帝兵尚未定形，请先在「兵形初现」中选择器形';
    const work = workFeedback(view);
    if (work?.状态 === '待补判') return '';
    if (work?.状态 === '待核销') return '上一笔修补耗材尚未核销，请先在「修补」页完成核销或撤回';
    if (extraReceipt(view)) return receiptFor(view)?.source === view.currentRecord?.回执 ? '本轮已通过独立 API 补判过，无需重复触发' : '已有补判结果等待结算';
    if (readStoryReceipt(view.last.message) || work?.状态 === '已修成') return '本轮主模型已输出有效回执，无需重复补判';
    return '';
  }

  function reviewContext(view) {
    const d = view.details;
    const receipt = readStoryReceipt(view.last.message)?.data;
    const plan = d.待修部位;
    const costs = plan?.材料.map(({名称,数量}) => ({
      名称,数量,修补前:bagCount(view.before,名称),当前:bagCount(view.data,名称)
    }));
    return {
      ...promotionContext(view),
      器形:d.器形,器形描述:d.器形描述,状态:d.状态,帝灵修为:d.帝灵修为,修为进度:d.修为进度,
      待修部位:plan,耗材核对:costs,已参悟诀段:d.已参悟诀段,藏术:d.藏术,
      待补判:view.currentRecord?.本轮修补?.原因,原修补结算:receipt?.修补结算,
      玩家行动:view.actionText.slice(-1200),本轮正文:storyText(view.last.message).slice(-14000)
    };
  }

  async function adjudicate(view,cfg,signal) {
    const evidence = reviewContext(view);
    if (!evidence.本轮正文) throw Error('本轮没有可补判的正文');
    const reply = await providerRequest(cfg,'chat/completions',{model:cfg.model,stream:false,temperature:0,messages:[
      {role:'system',content:adjudicationGuide},{role:'user',content:JSON.stringify(evidence)}]},signal);
    const choice = reply?.choices?.[0];
    const finishReason = choice?.finish_reason;
    const content = choice?.message?.content;
    if ((typeof content !== 'string' || !content.trim()) && finishReason === 'content_filter') {
      throw Error('补判被上游内容审核拦截 (content_filter)，请更换模型或渠道后重试');
    }
    const result = decodeAdjudication(content);
    return enqueue(async () => {
      const fresh = read();
      if (signal.aborted || disposed || fresh?.branch !== view.branch) throw Error('楼层已切换，补判已取消');
      const blocked = reviewBlock(fresh);
      if (blocked) throw Error(blocked);
      let patch = result;
      if (fresh.currentRecord?.本轮修补?.状态 === '待补判') {
        if (!result.修补结算 && !result.勘查) throw Error('本轮未查明修补结果，可重新补判');
        patch = Object.fromEntries(Object.entries(result).filter(([field]) =>
          ['修补结算','勘查','晋升材料'].includes(field)));
      }
      const supplement = {正文:messageStamp(fresh.last.message),结果:patch};
      const saved = await saveRecord(fresh,{...fresh.details,补判:supplement});
      if (!saved) throw Error('补判结果未能写入当前消息（楼层可能正在刷新或已被切页），请稍后重试');
      await refresh();
      const final = read();
      if (final?.branch !== view.branch) throw Error('楼层已切换');
      if (!Object.keys(patch).length) return '补判完成 · 无变更';
      return reviewBlock(final) || workFeedback(final)?.原因 || '本轮待补判';
    });
  }

  let popup;
  function closePopup() {
    if (!popup) return;
    const old = popup;
    popup = null;
    old.request?.abort();
    if (old.dialog.open) old.dialog.close();
    old.mount.remove();
  }
  function popupPanel(title,style) {
    closePopup();
    const mount = el('div');
    mount.dataset.dibingDialogs = '';
    mount.style.display = 'contents';
    doc.body.append(mount);
    const root = mount.attachShadow({mode:'open'});
    attachStyles(root);
    const dialog = named('dialog','detail-box sheet ' + style);
    dialog.setAttribute('aria-label',title);
    const heading = named('header','detail-head');
    const label = el('h2',title);
    label.prepend(icon(style === 'detail-api' ? 'gear' : 'pulse'));
    const close = button('关闭',closePopup);
    heading.append(label,close);
    dialog.append(ornament('ruyi nw'),ornament('ruyi se'),heading);
    root.append(dialog);
    const p = {mount,dialog,request:null};
    popup = p;
    dialog.addEventListener('close',() => {if (popup === p) closePopup();});
    dialog.addEventListener('click',e => {if(e.target === dialog) {
      const r=dialog.getBoundingClientRect();
      if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) closePopup();
    }});
    dialog.showModal();
    return p;
  }

  async function withRequest(p,controls,status,work) {
    if (p.request) return;
    const controller = new host.AbortController();
    p.request = controller;
    p.dialog.dataset.loading = '';
    const previous = controls.map(control=>control.disabled);
    controls.forEach(control=>{control.disabled=true;});
    const timeout = host.setTimeout(()=>controller.abort(new host.DOMException('timeout','TimeoutError')),45000);
    try { await work(controller.signal); }
    catch (error) { if (popup===p) status.textContent=error.message || '请求失败'; }
    finally {
      host.clearTimeout(timeout);p.request=null;
      delete p.dialog.dataset.loading;
      controls.forEach((control,i)=>{control.disabled=previous[i];});
    }
  }
  function showSettings() {
    const p = popupPanel('帝兵设置','detail-api');
    floating?.settings(p.dialog);p.dialog.append(motionControl());
    const title = named('h3','api-title','独立 API');
    title.prepend(icon('plug'));
    p.dialog.append(title);
    appendApiSettings(p);
  }
  function appendApiSettings(p) {
    const cfg = providerConfig();
    function input(labelText,type,value,placeholder) {
      const label = named('label','field',labelText);
      const entry = el('input');entry.className='preview-input';entry.type=type;entry.value=value;entry.placeholder=placeholder;
      entry.autocomplete='off';entry.spellcheck=false;label.append(entry);p.dialog.append(label);return entry;
    }
    const base=input('接口地址','url',cfg.base,'https://…/v1');
    const secret=input('API 密钥','password',cfg.token,'输入密钥');
    const model=input('模型','text',cfg.model,'选择或输入模型');
    const options=el('datalist');options.id='dibing-extra-models';model.setAttribute('list',options.id);
    const initialStatus = !cfg.base
      ? '尚未配置：请填写接口地址（如 https://api.example.com/v1）、API 密钥与模型名'
      : !cfg.model
        ? '配置不完整：已保存接口地址，但缺少模型名称（可点「测试连接」拉取或手填）'
        : !cfg.token
          ? '已保存接口地址与模型，但未填写 API 密钥（免鉴权接口可直接用；若需鉴权，请求会返回 401）'
          : '配置完整（地址、模型与密钥已持久保存，切换角色卡或重开页面不丢失）';
    let inheritedToken=Boolean(cfg.token);
    secret.addEventListener('input',()=>{inheritedToken=false;});
    const status = named('p','feedback',initialStatus);status.setAttribute('role','status');
    base.addEventListener('input',()=>{
      if(inheritedToken && base.value.trim().replace(/\/+$/,'')!==cfg.base){
        secret.value='';inheritedToken=false;
        status.textContent='已更换接口地址：为防止旧密钥泄露到新地址，已自动清空密钥栏，请重新填写并保存';
      }
    });
    const footer=named('footer','detail-actions');
    const values=()=>({base:providerBase(base.value),token:secret.value.trim(),model:model.value.trim()});
    const test=button('测试连接',()=>withRequest(p,[test,save,base,secret,model],status,async signal=>{
      status.textContent='正在连接…';
      const data=await providerRequest(values(),'models',null,signal);
      if (!Array.isArray(data?.data)) throw Error('接口已连通，但未返回 OpenAI 标准模型列表（部分中转站不支持 /models，可直接手填模型名后点保存）');
      const ids=data.data.map(m=>typeof m?.id === 'string' ? m.id : '').filter(Boolean);
      options.replaceChildren(...ids.map(id=>{const o=el('option');o.value=id;return o;}));
      if (!model.value.trim() && ids.length) model.value=ids[0];
      status.textContent=ids.length
        ? '连接成功 · 拉取到 '+ids.length+' 个模型（请确认下方模型名后点「保存配置」）'
        : '接口已连通，但返回的模型列表为空：请手动输入模型名称后点「保存配置」';
    }));
    const save=button('保存配置',()=>{
      try {
        const next=values();
        if (!next.model) throw Error('未填写模型名称：请点「测试连接」拉取模型列表，或手动填入模型名');
        try {
          host.localStorage.setItem(settingsKey,JSON.stringify({base:next.base,model:next.model,token:next.token}));
          host.sessionStorage.removeItem(settingsKey);
        } catch {
          throw Error('浏览器阻止写入本地存储（如无痕模式或空间已满），配置无法持久保存');
        }
        status.textContent=next.token
          ? '已持久保存（地址、模型与密钥均已写入本地，切换角色卡与重开页面不丢失）'
          : '已持久保存地址与模型（未填密钥：若目标接口需要鉴权，调用时会返回 401）';
      } catch(e){status.textContent=e.message || '写入本地配置失败';}
    });save.className='primary';
    footer.append(test,save);p.dialog.append(options,status,footer);
  }
  function showChanges(message='') {
    const view=read(); if(!view)return;
    const p=popupPanel('变量更新','detail-change');
    p.branch=view.branch;
    const changes=roundChanges(view);
    const state=named('p','feedback',view.mvuPending ? '变量同步中' : changes.length ? '本轮 · '+changes.length+' 项' : '本轮未更新');
    const work = workFeedback(view);
    if (work) p.dialog.append(workNotice(work));
    p.dialog.append(state);
    for(const {label,from,to} of changes) {
      const row=named('div','diff');
      const title=named('div','diff-cap',label);
      if(typeof from==='number' && typeof to==='number')title.append(named('span','delta',(to-from>0?'+':'')+(to-from)));
      const nums=named('div','diff-nums');
      if(from !== null)nums.append(named('span','before',String(from)),icon('right'));
      nums.append(el('span',String(to)));row.append(title,nums);p.dialog.append(row);
    }
    const footer=named('footer','detail-actions'),status=named('p','feedback');
    status.setAttribute('role','status');
    const blocked=reviewBlock(view);status.textContent=message || blocked;
    const run=button('补判本轮',()=>{
      const latest=read();
      if(latest?.branch!==view.branch){status.textContent='楼层已切换，请重新打开';return;}
      const reason=reviewBlock(latest);if(reason){status.textContent=reason;return;}
      const cfg=providerConfig();
      if(!cfg.base){status.textContent='缺少接口地址：请点左侧「设置」填入接口地址并保存';return;}
      if(!cfg.model){status.textContent='缺少模型名称：请点左侧「设置」填入或测试拉取模型并保存';return;}
      return withRequest(p,[run],status,async signal=>{
        status.textContent='正在补判…';
        const result=await adjudicate(latest,cfg,signal);
        if(popup===p)showChanges(result);
      });
    },Boolean(blocked));run.className='primary';
    footer.append(button('设置',showSettings),run);p.dialog.append(status,footer);
  }

  function techniqueProgress(view) {
    const entry = view.data.stat_data.主角.功法?.[techniqueName];
    if (!record(entry)) return null;
    const proficiency = entry.熟练度;
    return {
      level: plain(entry.境界),
      proficiency: Number.isFinite(proficiency) && proficiency >= 0 && proficiency <= 100 ? proficiency : null,
    };
  }

  function techniquePanel(view, locked, ui) {
    const progress = techniqueProgress(view);
    const learned = techniqueLevel(view.data);
    const studied = Math.max(learned, view.details.已参悟诀段);
    const revealed = Math.max(studied, unlockedChapters(view.details.帝灵修为));
    const panel = el('section');
    panel.className = 'manual';
    panel.tabIndex = 0;
    const header = el('header');
    const heading = el('div');
    heading.className = 'manual-heading';
    const type = el('span', '天阶 · 无属性辅助');
    type.className = 'manual-type';
    heading.append(el('h3', techniqueName), type);
    const status = progress ? [progress.level || '已获得',
      progress.proficiency === null ? '' : '熟练度 ' + progress.proficiency].filter(Boolean).join(' · ') : '未获得';
    const badge = el('span', status);
    badge.className = 'manual-state';
    header.append(heading, badge);
    const chapters = el('ol');
    chapters.className = 'manual-chapters';
    const disclosures = [];
    function paintDisclosures() {
      for (const { number, control, detail } of disclosures) {
        const open = ui.openChapter === number;
        control.setAttribute('aria-expanded', String(open));
        detail.hidden = !open;
      }
    }
    for (const [index, { level, title, threshold, unlock, summary, effect }] of techniqueChapters.entries()) {
      const number = index + 1;
      const item = el('li');
      if (level === progress?.level) item.setAttribute('aria-current', 'step');
      const label = el('div', level);
      label.className = 'manual-level';
      const chapter = el('div');
      const chapterHeader = el('header');
      const titleHeading = el('h4');
      const control = button(title, () => {
        ui.openChapter = ui.openChapter === number ? 0 : number;
        paintDisclosures();
      });
      control.className = 'manual-title';
      const detail = el('div');
      detail.id = 'dibing-manual-detail-' + number;
      detail.className = 'manual-detail';
      const condition = el('p', unlock);
      condition.className = 'manual-unlock';
      detail.append(condition, el('p', effect));
      control.setAttribute('aria-controls', detail.id);
      titleHeading.append(control);
      disclosures.push({ number, control, detail });
      const result = el('div');
      result.className = 'manual-result';
      if (studyAllowed(view, number)) {
        const text = '参悟《帝玄归元诀》' + chapterNames[index];
        const study = armoryButton('参悟', () => selectAction(view, actionLine(text), (fresh) =>
          studyAllowed(fresh, number)), locked, true);
        study.setAttribute('aria-label', '参悟' + title);
        result.append(study);
      } else {
        const labelText = number <= learned ? '已修成' : number <= studied ? '待修习' :
          number <= revealed ? '待参悟' : index === 0 ? '初醒传授' : threshold + '显现';
        result.append(el('span', labelText));
      }
      chapterHeader.append(titleHeading, result);
      chapter.append(chapterHeader, el('p', summary), detail);
      item.append(label, chapter);
      chapters.append(item);
    }
    panel.append(header, chapters);
    paintDisclosures();
    const spell = view.details.藏术;
    if (spell && !storedSpellExpired(spell, view.data)) {
      const recorded = el('p', '藏术 · ' + spell.术法);
      recorded.className = 'manual-result manual-spell';
      panel.append(recorded);
    }
    return panel;
  }

  function overview(title, status, description) {
    const panel = el('section');
    const header = el('header');
    header.append(el('h3', title));
    if (status) {
      const badge = el('span', status);
      badge.className = 'status';
      header.append(badge);
    }
    panel.append(header);
    if (description) panel.append(el('p', description));
    return panel;
  }

  function named(tag, className, text) {
    const node = el(tag, text);
    node.className = className;
    return node;
  }

  function icon(id, className = 'icon') {
    const node = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const [box, paths] = iconPaths[id];
    node.setAttribute('viewBox', box);
    node.setAttribute('class', className);
    node.setAttribute('aria-hidden', 'true');
    node.innerHTML = paths;
    return node;
  }

  function ornament(name) {
    const node = named('i', 'applique ' + name);
    node.setAttribute('aria-hidden', 'true');
    return node;
  }

  function artworkFor(shape) {
    const forms = {剑:'sword',刀:'dao',枪:'spear',戟:'halberd'};
    return own(forms,shape) ? forms[shape] : 'mist';
  }

  function weaponPanel(view, form, locked, selectTab) {
    const { details, item } = view;
    const panel = named('section', 'hero');
    const shape = details.器形;
    panel.dataset.art = artworkFor(shape);
    panel.append(named('div','hero-art'), named('div','hero-shade'), emberField(), named('div','hero-line'));
    for (const corner of ['nw','ne','sw','se']) panel.append(ornament('ruyi ' + corner));
    panel.append(named('div','weapon-type', '器形 · ' + (shape || '未定')));
    const interior = named('div','weapon-interior');
    const copy = named('div','hero-copy');
    const title = named('div','title-line');
    const damage = short(details.状态,28);
    const shapeTitle = panel.dataset.art !== 'mist' && damage === '残缺' ? '残' + shape : shape;
    title.append(named('h2','weapon-title',shapeTitle || (form ? '兵形初现' : '伴生帝兵')));
    if (damage) title.append(named('span',damage.length > 3 ? 'seal long-seal' : 'seal',damage));
    copy.append(title);
    const desc = plain(details.器形描述) || plain(item.描述);
    if (desc) {
      const note = named('p','weapon-note',desc);
      note.tabIndex = 0;
      copy.append(note);
    }
    interior.append(copy);
    const actions = named('div','actions hero-actions');
    if (form) {
      const controls = named('div','form-area');
      for (const child of [...form.children]) if (child.tagName !== 'HEADER') controls.append(child);
      interior.append(controls);
    } else if (shape) {
      if (!details.帝灵修为) {
        actions.append(armoryButton('唤醒玄觞', () => selectAction(view, actionLine('唤醒玄觞'), fresh =>
          Boolean(fresh.details.器形 && !fresh.details.帝灵修为)), locked, true));
        if (!details.唤醒暂缓) actions.append(armoryButton('暂且收起', () => enqueue(async () => {
          const fresh = read();
          if (busy() || fresh?.branch !== view.branch || fresh.mvuPending || fresh.details.帝灵修为) return;
          const saved = await saveRecord(fresh,{...fresh.details,唤醒暂缓:true,本轮变更:true});
          if (saved && presentation?.chatKey === saved.chatKey) {
            presentation.collapsed = true;
            render(saved);
          }
        }), locked));
      } else {
        const repair = armoryButton('修补帝兵', () => selectTab('repair'), false, true);
        repair.append(icon('right'));
        actions.append(repair);
      }
      interior.append(actions);
    }
    panel.append(interior);
    return panel;
  }

  function workFeedback(view) {
    const bill = view.details.待核销;
    if (!bill) return view.currentRecord?.本轮修补 || null;
    const missing = unpaidMaterials(bill,view.data);
    return {状态:'待核销',部位:bill.工单.部位,档位:bill.工单.档位,
      原因:missing.length ? missing.map(m => m.名称 + ' ×' + m.数量).join('、') : '待确认扣料归属'};
  }

  function workNotice(feedback) {
    const block = named('div','work-notice');
    block.setAttribute('role','status');
    block.dataset.stage = feedback.状态;
    const done = feedback.状态 === '已修成';
    const pending = feedback.状态 === '待核销';
    const title = done ? feedback.档位 + '已成' : pending ? '耗材待核销' :
      feedback.状态 === '待补判' ? '本轮待补判' : '修补' + feedback.状态;
    const heading = el('strong',title);
    heading.prepend(named('i','small-gem'));
    block.append(heading,el('span',[feedback.部位,feedback.原因].filter(Boolean).join(' · ')));
    return block;
  }

  function billActions(view,locked) {
    const actions = named('div','actions');
    const part = view.details.待核销.工单;
    const active = fresh => fresh.details.待核销?.工单.编号 === part.编号;
    actions.append(armoryButton('核对耗材', () => selectAction(view,
      actionLine('核对耗材') + '核对「' + part.部位 + '」上次实际用掉的材料，只补记尚未入账的消耗。',active),locked,true));
    actions.append(armoryButton('撤回核销', () => selectAction(view,
      actionLine('撤回核销') + '重新核实「' + part.部位 + '」，若上次未修成，撤回这笔待核销记录。',active),locked));
    return actions;
  }

  function billSummary(view) {
    const bill = view.details.待核销;
    const plan = bill.工单;
    const missing = unpaidMaterials(bill,view.data);
    const section = named('section','work-inspection');
    const header = el('header');
    header.append(named('span','work-tier',plan.档位),el('h4',plan.部位));
    section.append(header);
    const list = named('ul','armory-checks');
    for (const material of plan.材料) {
      const balance = missing.find(entry => entry.名称 === material.名称)?.数量 || 0;
      const row = el('li');
      const value = named('span','owned-count','已扣 ' + (material.数量 - balance) + ' / ' + material.数量);
      value.dataset.ready = String(balance === 0);
      row.append(el('span',material.名称),value);
      list.append(row);
    }
    section.append(list);
    return section;
  }

  function inspectionCard(plan,data) {
    const body = named('section','work-inspection');
    const heading = el('header');
    const tier = named('span','work-tier',plan.档位);
    heading.append(tier,el('h4',plan.部位));
    const requirement = named('ul','armory-checks');
    const site = el('li');
    const ready = siteReady(data,plan);
    const label = named('span','owned-count',ready ? '场地就绪' : '场地待备');
    label.dataset.ready=String(ready);
    site.append(el('span',plan.场地),label);
    requirement.append(...plan.材料.map(material => materialRow(data,material)),site);
    body.append(heading,requirement);
    return body;
  }

  function repairActions(view, locked, actions) {
    const plan = view.details.待修部位;
    const ready = repairReady(view.data,plan);
    const canWork = fresh => !fresh.details.待核销 && fresh.details.待修部位?.编号 === plan.编号 &&
      repairReady(fresh.data,fresh.details.待修部位);
    const repairLine = actionLine(plan.档位) + '我要修补「' + plan.部位 + '」。';
    actions.append(armoryButton(plan.档位,() => selectAction(view,repairLine,canWork),locked || !ready,true));
    if (plan.档位 !== '铸身') return null;
    const shapes = el('div');
    shapes.hidden = true;
    const shapeActions = named('div','actions');
    const feedback = named('span','status');
    feedback.setAttribute('role','status');
    const reform = armoryButton('重选器形',() => {
      shapes.hidden = !shapes.hidden;
      reform.setAttribute('aria-expanded',String(!shapes.hidden));
      if (!shapes.hidden) shapeActions.querySelector('button')?.focus();
    },locked || !ready);
    reform.setAttribute('aria-expanded','false');
    actions.append(reform);
    formButtons(shapeActions,shapes,view,locked || !ready,feedback,value => {
      const selected = selectAction(view,changeFormLine(value),canWork);
      if (selected) {
        shapes.hidden = true;
        reform.setAttribute('aria-expanded','false');
      }
      return selected;
    });
    shapes.append(feedback);
    return shapes;
  }

  function repairPanel(view,event,eventCard,locked) {
    const {details,data} = view;
    const plan = details.待修部位;
    const feedback = workFeedback(view);
    const panel = overview('帝兵修补',short(details.状态,28),'');
    panel.classList.add('work-panel');
    panel.dataset.art = artworkFor(details.器形);
    const background = named('div','hero-art work-art');
    background.setAttribute('aria-hidden','true');
    panel.prepend(background);
    if (details.待核销) {
      panel.querySelector('header .status')?.remove();
      panel.querySelector('header').append(named('span','status','耗材待核销'));
      panel.append(billSummary(view),billActions(view,locked));
    } else {
      if (feedback) panel.append(workNotice(feedback));
      const actions = named('div','actions');
      if (details.器形) actions.append(armoryButton('探查裂痕', () => selectAction(view,actionLine('探查裂痕'),
        fresh => Boolean(fresh.details.器形 && !fresh.details.待核销)),locked));
      if (feedback?.状态 === '待补判') {
        actions.append(armoryButton('查看补判',() => showChanges(),locked,true));
      }
      if (plan) {
        panel.append(inspectionCard(plan,data));
        const shapes = repairActions(view,locked,actions);
        panel.append(actions);
        if (shapes) panel.append(shapes);
      } else {
        const newest = details.记载.findLast(entry => own(repairRanges,entry.标题));
        if (newest && !feedback) panel.append(named('p','work-last',newest.结果));
        if (!newest && !feedback && details.器形) panel.append(named('p','work-last','残纹未明'));
        panel.append(actions);
      }
    }
    if (details.兵纹线索) panel.append(el('p',details.兵纹线索),armoryButton('循纹查探',
      () => selectAction(view,actionLine('循纹查探'),fresh => Boolean(fresh.details.兵纹线索)),locked));
    if (event && !event.form && eventCard) panel.append(eventCard);
    return panel;
  }

  const voiceTag=/\[DibingVoice\]([\s\S]*?)\[\/DibingVoice\]/i;
  const poses=['静候','戏谑','欢呼','思索','欣喜','示警','担忧','生气','护主','困倦','招呼','说话'];
  function voiceFor(view,state) {
    if (!state.帝灵修为 || state.休养中) return null;
    const text=storyText(view.last.message);
    const input=view.actionText||'';
    if (/(?:玄觞[，,！!？?：:、\s]|(?:询问|问|唤|对|和|向|呼唤|传音给|轻唤)玄觞(?:说|道|传音|问|[，。：“「\s]|$))/u.test(input)
        || /玄觞[^。！？\n]{0,38}(?:[「“]|(?:道|说|答|传音)[：:])|[「“][^」”\n]*主人|[」”][，,。 ]*玄觞(?:笑|道|说|答)/u.test(text)) return null;
    const obj=parseBlock(view.last.message,voiceTag)?.data;
    if(obj?.静默===true)return null;
    const lines=(Array.isArray(obj?.话语)?obj.话语:[obj?.话语]).map(t=>short(t,48))
      .filter(t=>t&&!/[\[\]{}]|Dibing|UpdateVariable/i.test(t)&&!text.includes(t)).slice(0,3);
    if(lines.length)return {动作:poses.includes(obj.动作)?obj.动作:'说话',话语:lines};
    if (!text) return null;
    const work=state.本轮修补 || view.currentRecord?.本轮修补;
    if(state.本轮晋升||view.currentRecord?.本轮晋升)return {动作:'欢呼',话语:['主人，我又能多帮你一点啦！']};
    if(work?.状态==='已修成')return {动作:'欣喜',话语:['主人，这处断纹接上了！']};
    if(readStoryReceipt(view.last.message)?.data.唤醒)return {动作:'招呼',话语:['主人？','我好像……只记得自己的名字。']};
    const match=[
      [/负伤|鲜血|伤口|受伤/,'担忧','主人，先看看伤处，好不好？'],
      [/偷袭|暗箭|杀气|伏击/,'示警','主人，当心！'],
      [/断纹|裂隙|裂痕/,'思索','主人，咱们再仔细瞧瞧这道纹路？'],
      [/休息|歇息|熄灯/,'困倦','主人，歇一会儿吧……'],
      [/坊市|掌柜|摊主/,'戏谑','主人，荷包可得捂紧了。'],
      [/清晨|晨光|拂晓/,'招呼','主人，早呀！']
    ].find(([re])=>re.test(text));
    return match?{动作:match[1],话语:[match[2]]}:null;
  }
  function voiceStamp(view){
    return messageStamp(JSON.stringify([view.last.message_id,view.full?.swipe_id,view.last.message]));
  }
  function withVoice(view,state){
    const next=state||view.details;
    if(!next.帝灵修为)return state;
    const id=voiceStamp(view);
    if(view.voiceMark===id)return state;
    const voice=voiceFor(view,next);
    const prior=view.voiceMark;
    if(!voice&&!prior)return state;
    const rows=next.碎语.filter(row=>row.id!==id&&row.id!==prior);
    if(voice)rows.push({id,楼层:view.last.message_id,...voice});
    return {...(state||{仅碎语:true}),碎语:rows.slice(-30),本楼碎语戳:id};
  }
  let journalMode=0;
  function logPanel(view){
    const panel=overview('帝兵记载','',''),list=named('ol','armory-log');
    panel.classList.add('record-panel');
    const top=panel.querySelector('header'),bar=named('div','managebar'),picked=new Set();
    const tabs=['帝兵记载','玄觞碎语'];
    let tab=journalMode,manage=false;
    const docs=[view.details.记载,view.details.碎语];
    function confirmDelete(ids){
      if(!ids.length||busy())return;
      const field=tab?'碎语':'记载',p=popupPanel('删除'+tabs[tab],'');
      p.branch=view.branch;
      p.dialog.append(el('p','确认删除所选的 '+ids.length+' 条'+tabs[tab]+'？'),named('p','feedback','当前分支内删除后无法恢复。'+(tab?'':'修为、功法和已修部位将保留。')));
      const footer=named('footer','detail-actions'),cancel=button('取消',closePopup),ok=button('确认删除',()=>{
        ok.disabled=true;
        enqueue(async()=>{
          if(popup!==p)return;
          const f=read();
          if(busy()||f?.branch!==view.branch||f.mvuPending||!same(f.details[field],docs[tab])){
            closePopup();schedule();return;
          }
          const chosen=new Set(ids);
          const keep=f.details[field].filter((_,i)=>!chosen.has(i));
          const state=tab?{仅碎语:true,碎语:keep}:{...f.details,记载:keep};
          if(!tab){
            // Legacy receipts may have only a journal entry as proof of a repair.
            state.历史修补已登记=!!(f.currentRecord?.历史修补已登记||f.currentRecord?.本轮修补||
              f.details.记载.slice(f.priorState?.记载?.length||0).some(x=>own(repairRanges,x.标题)||x.标题==='修补耗材'));
          }
          const saved=await saveRecord(f,state);
          if(!saved){p.dialog.querySelector('.feedback').textContent='保存失败，请重试。';ok.disabled=false;return}
          if(popup===p)closePopup();
          render(saved);
        });
      });
      ok.style.color='#ffb1ad';footer.append(cancel,ok);p.dialog.append(footer);cancel.focus()
    }
    function paint(){
      top.replaceChildren();top.classList.add('journal-tabs');
      tabs.forEach((t,i)=>{const b=button(t,()=>{journalMode=tab=i;list.scrollTop=0;manage=false;picked.clear();paint()});b.className=tab===i?'chosen':'';top.append(b)});
      const edit=button(manage?'完成':'管理',()=>{manage=!manage;picked.clear();paint()});edit.disabled=!!(busy()||view.mvuPending);top.append(edit);
      list.replaceChildren();const ids=docs[tab].map((e,i)=>i).reverse();
      const del=button('删除（'+picked.size+'）',()=>confirmDelete([...picked]));del.disabled=!picked.size;
      bar.hidden=!manage||!ids.length;
      bar.replaceChildren(button(picked.size===ids.length?'取消全选':'全选',()=>{if(picked.size===ids.length)picked.clear();else ids.forEach(i=>picked.add(i));paint()}),button('清空本栏',()=>confirmDelete(ids)),del);
      for(const i of ids){
        const entry=docs[tab][i],row=el('li');
        const name=tab?'第'+entry.楼层+'楼 · '+entry.动作:entry.标题;
        const label=el('strong',name);
        row.append(label,el('p',tab?entry.话语.join(' '):entry.结果));
        if(manage){
          const c=el('input');c.type='checkbox';c.setAttribute('aria-label','选择'+name);c.checked=picked.has(i);
          c.onchange=()=>{if(c.checked)picked.add(i);else picked.delete(i);paint()};label.prepend(c);
          const trash=button('',()=>confirmDelete([i]));trash.className='trash';trash.setAttribute('aria-label','删除'+name);
          trash.innerHTML='<svg class="icon" viewBox="0 0 24 24"><path d="M3 6h18M9 6V3h6M5 6l1 15h12l1-15M10 10v7m4-7v7"/></svg>';row.append(trash);
        }
        list.append(row);
      }
      if(!ids.length)list.append(el('li','暂无'+tabs[tab]));
    }
    list.tabIndex=0;panel.append(bar,list);paint();return panel;
  }

  function techniqueArray() {
    const seal = named('span','formation');
    seal.setAttribute('aria-hidden','true');
    const wheel = (n, draw) => Array.from({length:n},(_,i) =>
      '<g transform="rotate('+(360*i/n)+')">'+draw(i)+'</g>').join('');
    const signs = [7,3,5,1,0,4,2,6];
    const rim = wheel(8,i=>{
      const trigrams = [0,1,2].map(row=>'M-9 '+(-87+row*5)+(signs[i] & (4>>row)?'h18':'h7m4 0h7')).join('');
      return '<path d="'+trigrams+'" stroke="#fff0be" stroke-width="3"/>'+
        '<path d="M-28 -88Q0 -98 28 -88M-21 -68L-12 -72H12L21 -68" stroke="#f8ba58" stroke-width="1.9"/>'+
        '<g transform="rotate(22.5)"><path d="M0 -101L7 -83 0 -63 -7 -83Z" fill="#51255a" stroke="#ffc867" stroke-width="2"/>'+
        '<path d="M0 -97L3.4 -83 0 -74 -3.4 -83Z" fill="#ffebac" stroke="none"/>'+
        '<circle cy="-83" r="2.3" fill="white" stroke="none"/></g>';
    });
    const needles = wheel(8,i=>'<path d="M0 -65L7 -41 0 -28 -7 -41Z" fill="#371445" stroke="#ffe088" stroke-width="2"/>'+
      '<path d="M0 -59L2.6 -41 0 -35 -2.6 -41Z" fill="'+(i%2?'#efc4ff':'#fff4ab')+'" stroke="none"/>'+
      '<g transform="rotate(22.5)"><circle cy="-54" r="2.4" fill="#fee8ff" stroke="#ffbf75"/></g>');
    seal.innerHTML =
      '<svg viewBox="0 0 208 208" fill="none" stroke="#f5c275" stroke-width="1.4" stroke-linejoin="round">'+
      '<defs><radialGradient id="db-arcane-glow"><stop stop-color="#fffaff"/><stop offset=".13" stop-color="#dfadff"/>'+
      '<stop offset=".32" stop-color="#9c51db"/><stop offset=".66" stop-color="#532365"/><stop offset="1" stop-color="#21102f" stop-opacity=".68"/></radialGradient></defs>'+
      '<g transform="translate(104 104)"><circle r="97" fill="url(#db-arcane-glow)" stroke="#ffca76"/>'+
      '<g class="array-outer"><circle r="94" stroke-width="3" pathLength="360" stroke-dasharray="33 12" stroke-dashoffset="16.5"/>'+
      '<circle r="69" stroke="#ffe7b0" stroke-width="2"/>'+rim+'</g>'+
      '<g class="array-inner"><circle r="65" stroke="#ebafff" stroke-width="1.7"/>'+
      '<path d="M0 -64L45 45 -64 0 45 -45 0 64 -45 -45 64 0 -45 45Z" stroke="#ffdf9c" stroke-width="2"/>'+
      '<circle r="52" stroke="#fff2c1" stroke-dasharray="1.9 3.2"/>'+needles+'</g>'+
      '<circle r="26" fill="#3b165f" stroke="#ffe095" stroke-width="2.8"/>'+
      '<circle r="21" fill="#854ac6" stroke="#e6aaff" stroke-width="1.6"/>'+
      '<path d="M0 -26L5 -6 17 0 5 6 0 26 -5 6 -17 0 -5 -6Z" fill="#fff9df" stroke="#ffce68"/>'+
      '<path d="M0 -13L4 0 0 13 -4 0Z" fill="#bf7dff" stroke="none"/></g></svg>';
    return seal;
  }

  function summaryCards(view, select) {
    const lower = named('div', 'lower');
    function card(style, label, glyph, tab) {
      const tile = button('', () => select(tab));
      tile.className = style;
      tile.setAttribute('aria-label', label);
      const heading = named('span', 'section-label', label);
      heading.prepend(icon(glyph));
      const arrow = named('span', 'section-open');
      arrow.append(icon('cornerArrow'));
      tile.append(heading, arrow);
      lower.append(tile);
      return tile;
    }
    const book = card('book','所修功法','book','technique');
    const technique = techniqueLevel(view.data);
    book.append(techniqueArray(),named('strong','book-title', techniqueName));
    const line = named('span','book-line');
    if (technique) {
      line.append(named('span','step',techniqueChapters[technique-1].level),
        el('span',techniqueChapters[technique-1].title));
    } else line.append(el('span','未获得'));
    book.append(line);
    const journal = card('journal','最近记载','journal','record');
    const log = view.details.记载.slice(-2).reverse();
    if (!log.length) journal.append(named('span','journal-row','暂无记载'));
    for (const {标题,结果} of log) {
      const row = named('span','journal-row');
      row.append(el('span',标题),el('small',结果));
      journal.append(row);
    }
    return lower;
  }

  function armoryPanel(view, event, eventCard, locked, form, changes) {
    const defaultTab = form ? 'weapon' : event ? 'repair' : 'weapon';
    if (presentation?.chatKey !== view.chatKey) {
      presentation = { chatKey:view.chatKey, tab:defaultTab, collapsed:false, meters:new Map() };
    }
    const ui = presentation;
    const container = named('div','armory frame');
    const edges = named('div','corners');
    edges.setAttribute('aria-hidden','true');
    edges.append(el('i'),el('i'),el('i'),el('i'));
    const header = named('header','armory-header head');
    const brand = named('div','brand');
    brand.append(icon('mark','brand-mark'),el('h1',key));
    const body = named('div','armory-body board');
    body.id = 'dibing-body';
    const panes = named('div','armory-panes');
    const nav = named('div','armory-tabs main-nav');
    nav.setAttribute('role','tablist');
    nav.setAttribute('aria-label',key);
    const fold = button('',()=>floating?.layer.open?floating.close():setFolded(!ui.collapsed));
    fold.className = 'armory-fold fold';
    fold.setAttribute('aria-controls',body.id);
    const round = button('',() => showChanges());
    round.className = 'armory-round changes';
    round.setAttribute('aria-haspopup','dialog');
    const waiting = view.mvuPending || variableUpdate;
    round.dataset.updated = String(!waiting && changes.length > 0);
    const work = workFeedback(view);
    const attention = ['待核销','待补判'].includes(work?.状态);
    round.dataset.attention = String(attention);
    const repairLabel = work?.状态 === '待核销' ? '耗材待核销' : '本轮待补判';
    const indicator = waiting ? '变量同步中' : attention ? repairLabel : changes.length ? '本轮变量更新' : '本轮未更新';
    round.append(icon('pulse'),el('span',indicator));
    if (!waiting && changes.length) {
      const count = el('strong',String(changes.length));
      count.append(el('small','项'));
      round.append(count);
    }
    const settingsButton = button('',showSettings);
    settingsButton.setAttribute('aria-label','帝兵设置');
    settingsButton.title = '帝兵设置';
    settingsButton.className = 'api-launch';
    settingsButton.setAttribute('aria-haspopup','dialog');
    settingsButton.append(icon('gear'));
    const actions = named('div','tools');
    actions.append(settingsButton, fold);
    header.append(brand,round,nav,actions);
    const promotion = promotionNotice(view,locked);
    let foldMotion;
    function setFolded(folded, interactive = true) {
      if (interactive && folded === ui.collapsed) return;
      const animate = interactive && body.isConnected && motionAllowed();
      const start = animate && !body.hidden
        ? {height:body.getBoundingClientRect().height,opacity:Number(host.getComputedStyle(body).opacity)}
        : {height:0,opacity:0};
      foldMotion?.cancel();
      foldMotion = null;
      body.style.overflow = '';
      ui.collapsed = folded;
      container.dataset.folded = String(folded);
      body.inert = folded;
      fold.replaceChildren(icon(folded ? 'down' : 'up'));
      fold.setAttribute('aria-expanded',String(!folded));
      fold.setAttribute('aria-label',folded ? '展开伴生帝兵' : '收起伴生帝兵');
      if (!animate) {
        body.hidden = folded;
        return;
      }
      body.hidden = false;
      const end = folded ? {height:0,opacity:0} : {height:body.getBoundingClientRect().height,opacity:1};
      body.style.overflow = 'hidden';
      const animation = body.animate([
        {height:start.height + 'px',opacity:start.opacity},
        {height:end.height + 'px',opacity:end.opacity},
      ],{duration:folded ? 210 : 300,easing:'cubic-bezier(.22,.72,.18,1)',fill:'both'});
      foldMotion = animation;
      animation.onfinish = () => {
        if (foldMotion !== animation) return;
        body.hidden = folded;
        body.style.overflow = '';
        foldMotion = null;
        animation.cancel();
      };
    }
    const tabs = [
      ['weapon','帝兵',weaponPanel(view,form,locked,openTab)],
      ['technique','功法',techniquePanel(view,locked,ui)],
      ['repair','修补',repairPanel(view,event,eventCard,locked)],
      ['record','记载',logPanel(view)]
    ];
    let tabMotion;
    function openTab(id, interactive = true) {
      const changed = ui.tab !== id;
      ui.tab = id;
      if (interactive) setFolded(false);
      for (const [tabId,,panel,control] of tabs) {
        const active = tabId === id;
        panel.hidden = !active;
        control.setAttribute('aria-selected',String(active));
        control.classList.toggle('active',active);
        control.tabIndex = active ? 0 : -1;
        if (active && changed && interactive && motionAllowed()) {
          tabMotion?.cancel();
          tabMotion = panel.animate([
            {opacity:.38,transform:'translateY(5px)'},
            {opacity:1,transform:'translateY(0)'},
          ],{duration:230,easing:'ease-out'});
        }
      }
    }
    for (const tab of tabs) {
      const [id,label,panel] = tab;
      const control = button(label,() => openTab(id));
      control.className = 'nav-item';
      control.append(el('i'));
      control.dataset.pane = id;
      control.setAttribute('role','tab');
      control.id = 'dibing-tab-' + id;
      panel.id = 'dibing-panel-' + id;
      control.setAttribute('aria-controls',panel.id);
      panel.setAttribute('role','tabpanel');
      panel.setAttribute('aria-labelledby',control.id);
      if (id !== 'weapon') panel.classList.add('reader');
      tab.push(control);
      nav.append(control);
      panes.append(panel);
    }
    nav.addEventListener('keydown',e => {
      const index = tabs.findIndex(tab => tab[3] === e.target);
      if (index < 0 || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      const target = tabs[(index+(e.key === 'ArrowLeft' ? 3 : 1))%4];
      openTab(target[0]);
      target[3].focus();
    });
    openTab(ui.tab,false);
    setFolded(ui.collapsed,false);
    body.append(panes,spiritPanel(view,promotion,ui),summaryCards(view,openTab));
    container.append(edges,header);
    if (promotion) container.append(promotion);
    container.append(body);
    return container;
  }

  function spiritPanel(view, promotion, ui) {
    const {details} = view;
    const realm = details.帝灵修为;
    const aside = named('aside','spirit');
    const photo = portraitFrame();
    photo.className = 'portrait';
    const awake = named('span','awake',realm ? (details.休养中 ? '休养中' : '已苏醒') : '沉寂');
    awake.prepend(named('i','small-gem'));
    const name = named('div','spirit-title');
    name.append(named('span','identity','帝灵'),el('h2','玄觞'));
    photo.append(awake,named('i','name-thread'),ornament('moon-butterfly'),name);
    const stats = named('div','spirit-stats');
    function meter(value,label,glyph) {
      const box = el('div');
      const info = named('div','measure');
      const caption = named('span','measure-label',label);
      caption.prepend(icon(glyph));
      const num = named('span','num',String(value));
      num.append(el('i',' / 100'));
      info.append(caption,num);
      const track = named('div','track');
      track.setAttribute('role','progressbar');
      track.setAttribute('aria-label',label === '修为' ? '玄觞修为' : '玄觞好感');
      track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');track.setAttribute('aria-valuenow',String(value));
      const fill = el('span');fill.style.width = value + '%'; track.append(fill);
      const previous = ui.meters.get(label) ?? 0;
      ui.meters.set(label,value);
      if (previous !== value && !ui.collapsed && motionAllowed()) {
        fill.animate([{width:previous + '%'},{width:value + '%'}],{duration:520,easing:'cubic-bezier(.23,.74,.2,1)'});
      }
      box.append(info,track);
      return box;
    }
    const cult = named('div','cult');
    const power = meter(details.修为进度,'修为','sun');
    const destination = named('div','realm',realm || '未苏醒');
    const pending = promotion?.querySelector('.cultivation-pending');
    if (pending) {
      destination.append(icon('right'),el('span', nextRealm(realm,view.data)));
      const rise = button('待晋升',() => pending.click());
      rise.className = 'ascend';
      rise.prepend(icon('ascend'));
      rise.setAttribute('aria-haspopup','dialog');
      cult.append(power,rise);
    } else {
      cult.classList.add('solo');
      cult.append(power);
    }
    power.append(destination);
    if (realm && realmAbilities[realm]) power.append(named('div', 'ability-note', realmAbilities[realm]));
    stats.append(cult);
    if (realm && view.affection !== null) {
      const affection = meter(view.affection,'好感度','flower');
      affection.className = 'affinity';
      stats.append(affection);
    }
    aside.append(photo,stats);
    return aside;
  }

  function portraitFrame() {
    const frame = el('div');
    const dialog = el('dialog');
    dialog.className = 'portrait-dialog';
    dialog.setAttribute('aria-label', '玄觞立绘大图');
    dialog.id = 'dibing-portrait';
    const thumb = button('', () => {
      if (!fullImage.src) fullImage.src = portrait;
      dialog.showModal();
    });
    thumb.className = 'portrait-thumb';
    thumb.setAttribute('aria-label', '查看玄觞大图');
    thumb.setAttribute('aria-haspopup', 'dialog');
    thumb.setAttribute('aria-controls', dialog.id);
    const full = button('', () => dialog.close());
    full.className = 'portrait-full';
    full.setAttribute('aria-label', '还原玄觞立绘');
    const preview = el('img');
    const fullImage = el('img');
    for (const image of [preview, fullImage]) {
      image.alt = '玄觞月下托蝶';
      image.width = 1024;
      image.height = 1536;
      image.draggable = false;
      image.referrerPolicy = 'no-referrer';
      image.addEventListener('error',() => {
        image.src = assetFallback + 'portrait.webp';
      },{once:true});
    }
    preview.src = portrait;
    thumb.append(preview);
    full.append(fullImage);
    dialog.append(full);
    dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => { if (thumb.isConnected) thumb.focus({ preventScroll: true }); });
    frame.append(thumb, dialog);
    return frame;
  }

  const promotionAllowed = (view) => Boolean(view.details.晋升材料.length &&
    canAscendFrom(view.details.帝灵修为, view.data) && view.details.修为进度 === 100 &&
    hasMaterials(view.data, promotionNeeds(view.details)));



  function promotionNotice(view, locked) {
    const { details, data: snapshot, currentRecord } = view;
    const realm = details.帝灵修为;
    const notice = el('div');
    notice.className = 'armory-promotion';
    const completed = currentRecord?.本轮晋升;
    if (completed?.新境界 === realm && spiritRealms.indexOf(completed.原境界) > 0 &&
        spiritRealms.indexOf(realm) === spiritRealms.indexOf(completed.原境界) + 1) {
      const result = el('div');
      result.className = 'promotion-result';
      result.setAttribute('role', 'status');
      result.append(el('strong', '玄觞晋升成功'), el('span', completed.原境界 + ' → ' + realm));
      notice.append(result);
      return notice;
    }
    const target = nextRealm(realm,snapshot);
    if (details.修为进度 !== 100 || !target) return null;
    const ready = promotionAllowed(view);
    const transition = realm + ' → ' + target;
    const materials = !details.晋升材料.length ? '附材待定' : ready ? '材料齐备' : '材料未齐';
    const dialog = el('dialog');
    dialog.className = 'promotion';
    dialog.setAttribute('aria-label', '晋升材料');
    dialog.id = 'dibing-promotion';
    const pending = button('', () => { if (!dialog.open) dialog.showModal(); });
    pending.className = 'cultivation-pending';
    pending.dataset.ready = String(ready);
    pending.setAttribute('aria-haspopup', 'dialog');
    pending.setAttribute('aria-controls', dialog.id);
    pending.append(el('strong', '玄觞待晋升'), el('span', transition + ' · ' + materials));

    const title = el('header');
    const destination = el('span', transition);
    destination.className = 'promotion-target';
    title.append(el('h4', '晋升材料'), destination);
    const legend = el('span', '已有 / 所需');
    legend.className = 'promotion-target';
    const list = el('ul');
    for (const material of promotionNeeds(details)) {
      const row = materialRow(snapshot, material);
      if (material.名称 === promotionPills[realm]) row.classList.add('is-pill');
      list.append(row);
    }
    if (!details.晋升材料.length) list.append(el('li', '附材待定'));
    const footer = el('footer');
    footer.append(button('关闭', () => dialog.close()));
    let launched = false;
    if (ready) {
      footer.append(armoryButton('尝试晋升', () => {
        if (busy()) return;
        const fresh = read();
        if (fresh?.branch !== view.branch || fresh.mvuPending || !promotionAllowed(fresh)) return;
        dialog.close();
        launched = selectAction(view, actionLine('尝试晋升'), promotionAllowed);
      }, locked, true));
    }
    dialog.append(title, legend, list, footer);
    dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => { if (!launched && pending.isConnected) pending.focus({ preventScroll: true }); });
    notice.append(pending, dialog);
    return notice;
  }

  async function chooseForm(view, value) {
    const fresh = read();
    if (busy() || fresh?.branch !== view.branch || fresh.mvuPending) return false;
    if (!record(fresh.item) || fresh.details.器形 || !short(value, 40)) return false;
    const description = own(forms, value) ? forms[value] : value;
    const state = { ...(resolveTurn(fresh) || fresh.details), 器形: value, 器形描述: description, 本轮变更: true };
    remember(state, '器形已定', value);
    const receipt = fresh.currentRecord?.回执;
    if (receipt && !state.回执) state.回执 = receipt;
    const saved = await saveRecord(fresh, state);
    if (!saved) return false;
    if (presentation?.chatKey === saved.chatKey) {
      presentation.tab = 'weapon';
      presentation.collapsed = false;
    }
    injectRecord(saved);
    render(saved);
    if (!saved.techniqueGranted && spiritRealms.indexOf(saved.details.帝灵修为) > 0) schedule(0);
    return true;
  }

  function formButtons(actions, card, view, disabled, feedback, select = (value) => chooseForm(view, value)) {
    const custom = el('form');
    custom.hidden = true;
    const input = el('input');
    input.setAttribute('aria-label', '自定器形');
    input.required = true;
    input.maxLength = 40;
    const confirm = el('button', '确定');
    confirm.type = 'submit';
    const back = button('取消', () => {
      custom.hidden = true;
      opener.focus();
    });
    const choose = (value) => {
      const controls = [...actions.querySelectorAll('button'), input, confirm, back];
      for (const control of controls) control.disabled = true;
      enqueue(() => select(value)).then((saved) => {
        if (!saved) feedback.textContent = '器形未能写入当前楼层（请等待生成或变量同步完成后重试）';
      }, () => { feedback.textContent = '器形未能写入当前楼层（请等待生成或变量同步完成后重试）'; }).finally(() => {
        for (const control of controls) control.disabled = disabled;
      });
    };
    for (const name of Object.keys(forms)) actions.append(button(name, () => choose(name), disabled));
    const opener = button('自定', () => {
      custom.hidden = false;
      input.focus();
    }, disabled);
    actions.append(opener);
    custom.addEventListener('submit', (event) => {
      event.preventDefault();
      const value = short(input.value, 40);
      if (value) choose(value);
      else feedback.textContent = '器形无效：需 1 至 40 字，且不能包含 <>、换行或“XX期灵力”等战力倍率词';
    });
    custom.append(input, confirm, back);
    card.append(actions, custom);
  }

  const pref='bansheng-dibing.float.v1.';
  function setting(k,d){try{return JSON.parse(host.localStorage.getItem(pref+k)??'null')??d}catch{return d}}
  function storeSetting(k,v){try{host.localStorage.setItem(pref+k,JSON.stringify(v))}catch{}}
  let inlineOn=setting('inline',false)===true, floating;
  function createFloat(){
    const shell=doc.createElement('div');shell.id='dibing-xuanshang';
    const shadow=shell.attachShadow({mode:'open'});
    shadow.innerHTML="<style>#pet{position:fixed;width:var(--pet);z-index:2147483647;right:5vw;bottom:calc(var(--foot) + 26px);user-select:none;-webkit-user-select:none}\n#sprite{height:var(--pet-h);position:relative;width:100%;display:block;touch-action:none;cursor:grab;isolation:isolate;-webkit-tap-highlight-color:transparent}\n#sprite:active{cursor:grabbing}\n#sprite .ling{filter:drop-shadow(0 2px 2px #18072996) drop-shadow(0 0 5px #daaffb73)}\n#pet.left .ling{scale:-1 1}\n#sprite:before{content:\"\";position:absolute;inset:10% -14% -5%;background:radial-gradient(ellipse,#cc9cff75,transparent 68%);z-index:-1}\n#sprite:after{content:\"\";position:absolute;bottom:-3%;left:11%;width:78%;height:9%;border-radius:50%;border:1px solid #ffdfa58a;box-shadow:0 0 10px #ba76ff80,inset 0 0 9px #d3a2ff87;background:radial-gradient(ellipse,#edbcffaf,#8244cf38 56%,transparent 60%);z-index:-1}\n.spark{position:absolute;width:7%;height:8%;background:#fff4b5;clip-path:polygon(50% 0,62% 39%,100% 50%,62% 60%,50% 100%,37% 60%,0% 50%,37% 40%);animation:twinkle 2.4s ease-in-out infinite;pointer-events:none}\n.spark.a{left:5%;top:20%}.spark.b{right:8%;top:8%;animation-delay:-.9s}.spark.c{right:10%;bottom:9%;animation-delay:-.3s}\n@keyframes twinkle{50%{opacity:.3;scale:.55}}\n:host{all:initial;--gold:#f8d597;--kai:\"KaiTi\",\"STKaiti\",\"Noto Serif SC\",serif;--pet:78px;--pet-h:104px;color-scheme:dark}\n*{box-sizing:border-box}button{font:inherit;background:none;padding:0;border:0;cursor:pointer;color:inherit}button:focus-visible{outline:1px solid #efcc88}\n[hidden]{display:none!important}\n#layer:not([open]){display:none}\n#layer[open]{display:flex;position:fixed;inset:0;width:100%;height:100dvh;max-width:none;max-height:none;margin:0;padding:max(10px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left));border:none;overflow:auto;overscroll-behavior:contain;background:transparent;scrollbar-width:thin}\n#layer::backdrop{background:#100919b8;backdrop-filter:blur(6px)}\n#db-content{display:block;width:min(1150px,100%);margin:auto;min-width:0}\n#pet{font-family:var(--kai);line-height:1.1}\n#sprite:not(.painted){background:radial-gradient(ellipse,#8756a4,#322242 62%,transparent 68%);color:#ffe5b4}\n#sprite:not(.painted) canvas{display:none!important}\n#sprite:not(.painted):after{content:'帝兵';width:100%;height:auto;left:0;bottom:43%;background:none;border:0;box-shadow:none;font:14px var(--kai);text-align:center}\n#pet.sleep #sprite{filter:saturate(.48)}\n#pet.pending #sprite .ling{filter:drop-shadow(0 0 7px gold)}\n#pet.pending:after{content:'待晋升';font:12px var(--kai);color:#fff4c2;background:#462656ed;border:1px solid #f6ce80;position:absolute;left:50%;bottom:-5px;transform:translateX(-50%);white-space:nowrap;border-radius:8px;padding:1px 4px;pointer-events:none}\n:host(.calm) *{animation:none!important}\n#bubble{\n position:absolute;display:block;top:0;right:calc(100% + 14px);width:max-content;max-width:min(328px,calc(100vw - var(--pet) - 34px));min-width:140px;\n padding:12px 20px 14px;text-align:left;isolation:isolate;overflow-wrap:anywhere;\n border-radius:5px 19px 5px 19px;\n color:#fffaf6;\n background:linear-gradient(113deg,rgba(42,23,62,.66),rgba(54,30,82,.52) 64%,rgba(74,44,108,.36));\n -webkit-backdrop-filter:blur(7px) saturate(1.2);backdrop-filter:blur(7px) saturate(1.2);\n box-shadow:0 5px 18px #10061b38,inset 0 0 18px #c79aff16;\n animation:db-speak .32s ease-out both\n}\n#bubble::before{\n content:\"\";position:absolute;inset:0;border-radius:inherit;padding:1px;pointer-events:none;\n background:linear-gradient(126deg,#fff4be,#dfae7255 28%,#c68af529 46%,#d4acff80 63%,#ffdda3 90%,#e7a95d8a);\n -webkit-mask:linear-gradient(white 0 0) content-box,linear-gradient(white 0 0);\n -webkit-mask-composite:xor;mask-composite:exclude\n}\n#bubble::after{\n content:\"\";position:absolute;top:var(--tip,50%);right:-4px;width:7px;height:7px;transform:translateY(-50%) rotate(45deg);\n background:linear-gradient(135deg,#fff9d3,#e1a555);box-shadow:0 0 0 2px #5c386b,0 0 0 3px #ffdf90aa,0 0 12px #ffbf77\n}\n#pet.left #bubble{right:auto;left:calc(100% + 14px);border-radius:19px 5px 19px 5px}\n#pet.left #bubble::after{right:auto;left:-4px}\n#bubble.over::after{display:none}\n.tag{display:flex;align-items:center;gap:8px;margin-bottom:5px;color:#ffe1a5;font:21px/1.1 STXingkai,var(--kai);letter-spacing:.15em;text-shadow:0 1px 3px #190c25,0 0 8px #47214b}\n.tag svg{width:26px;height:22px;transform:rotate(-17deg);filter:drop-shadow(0 0 4px #d295ffb8)}\n.tag::after{content:\"\";height:1px;flex:1;background:linear-gradient(90deg,#ebc692a6,#ebc6920d)}\n.tag i{order:2;display:block;width:10px;height:13px;clip-path:polygon(50% 0,62% 38%,100% 50%,62% 61%,50% 100%,38% 61%,0 50%,38% 38%);background:#ffe3a7}\n#speech{\n display:block;max-height:30dvh;overflow:auto;white-space:pre-line;letter-spacing:.02em;line-height:1.65;\n font:18px/1.65 var(--kai);text-shadow:0 1px 3px #10081f,0 0 5px #1b092c,0 0 9px #11041a99;\n scrollbar-width:thin;scrollbar-color:#dbbb89 transparent\n}\n@keyframes db-speak{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}\n@media(max-width:730px),(pointer:coarse){\n #bubble{padding:10px 15px 11px}\n #speech{font-size:clamp(14px,4.08vw,17px)}\n .tag{font-size:18px;margin-bottom:4px;gap:6px}.tag svg{width:21px;height:18px}\n}\n@media(max-width:360px){#bubble{padding:10px 12px}#speech{letter-spacing:0}}\n@media(prefers-reduced-motion:reduce){#bubble{animation:none}}\n</style><div id=\"pet\">\n<button id=\"bubble\" aria-label=\"收起碎语\"><span class=\"tag\"><svg aria-hidden=\"true\" viewBox=\"0 0 44 36\" fill=\"none\">\n<defs><linearGradient id=\"db-wing\" x2=\".6\" y2=\"1\"><stop stop-color=\"#fff1f9\"/><stop offset=\".47\" stop-color=\"#e8baff\"/><stop offset=\"1\" stop-color=\"#8448df\"/></linearGradient></defs>\n<g stroke=\"#fff4d5\" stroke-linejoin=\"round\" stroke-width=\"1.2\">\n<path fill=\"url(#db-wing)\" d=\"M22 22C20 9 11 7 2 3C4 16 4 19 15 21C6 24 11 31 10 34Q21 32 22 22C23 32 34 34 34 34C33 31 38 24 29 21C40 19 40 16 42 3C33 7 24 9 22 22Z\"/>\n<path d=\"M22 21Q16 13 6 8M22 21Q28 13 38 8M14 29 22 21 30 29M16 7Q22 12 22 21Q22 12 28 7\"/></g>\n<path d=\"M22 10L24 18 30 21 24 23 22 30 20 23 14 21 20 18Z\" fill=\"#fff8e3\"/></svg>玄觞<i aria-hidden=\"true\"></i></span>\n<span id=\"speech\"></span></button>\n<button id=\"sprite\" aria-label=\"打开伴生帝兵\" aria-haspopup=\"dialog\"><i class=\"spark a\"></i><i class=\"spark b\"></i><i class=\"spark c\"></i></button>\n</div>\n<dialog id=\"layer\" aria-label=\"伴生帝兵\"></dialog>";
    doc.body.append(shell);
    const $=s=>shadow.querySelector(s),pet=$('#pet'),sprite=$('#sprite'),bubble=$('#bubble'),layer=$('#layer');
    const panel=el('div');panel.id='db-content';layer.append(panel);
    const framesData=[{"title":"静候","cx":0.5134575569358178,"id":"01"},{"title":"眨眼","cx":0.5145228215767634,"id":"02"},{"title":"戏谑","cx":0.5238095238095238,"id":"03"},{"title":"欢呼","cx":0.4989648033126294,"id":"04"},{"title":"思索","cx":0.5062240663900415,"id":"05"},{"title":"欣喜","cx":0.5093167701863354,"id":"06"},{"title":"示警","cx":0.5134575569358178,"id":"07"},{"title":"担忧","cx":0.5145228215767634,"id":"08"},{"title":"生气","cx":0.5113871635610766,"id":"09"},{"title":"护主","cx":0.5134575569358178,"id":"10"},{"title":"困倦","cx":0.5145228215767634,"id":"11"},{"title":"招呼","cx":0.5134575569358178,"id":"12"},{"title":"摊手","cx":0.5217391304347826,"id":"13"},{"title":"屈肘","cx":0.524896265560166,"id":"14"},{"title":"高举","cx":0.5279503105590062,"id":"15"},{"title":"握拳","cx":0.5217391304347826,"id":"16"},{"title":"提拳","cx":0.533195020746888,"id":"17"},{"title":"雀跃","cx":0.525879917184265,"id":"18"},{"title":"开口","cx":0.5093167701863354,"id":"19"},{"title":"引手","cx":0.524896265560166,"id":"20"},{"title":"指向","cx":0.5341614906832298,"id":"21"},{"title":"结印","cx":0.525879917184265,"id":"22"},{"title":"聚气","cx":0.5124481327800829,"id":"23"},{"title":"凝盾","cx":0.5300207039337475,"id":"24"}];
    let drag=null,moved=false,point=setting('point',null),memory='',hide,stopped=false;
    if(!Number.isFinite(point?.x)||!Number.isFinite(point?.y))point=null;
    const smallDevice=host.matchMedia('(max-width:640px), (pointer:coarse)');
    function chatBottom(vh,dy){
      const tops=[doc.querySelector('#chat')?.getBoundingClientRect().bottom,
        ...['#send_form','#send_textarea'].map(s=>doc.querySelector(s)?.getBoundingClientRect().top)];
      return Math.min(vh-12,...tops.filter(t=>t>dy+vh*.38).map(t=>t-dy-14));
    }
    function place(){
      if(stopped)return;
      const vv=host.visualViewport;
      const dx=vv?.offsetLeft||0,dy=vv?.offsetTop||0;
      const w=vv?.width||host.innerWidth;
      const vh=vv?.height||host.innerHeight;
      const h=chatBottom(vh,dy);
      const p=pet.getBoundingClientRect().width,q=pet.getBoundingClientRect().height;
      const x=Math.min(w-p-6,Math.max(6,point?point.x*(w-p):w-p-12));
      let y=Math.max(5,Math.min(h-q,point?point.y*(h-q):(h-q)*(smallDevice.matches?.58:.55)));
      if(!point&&!layer.open){
        const blocked=(top)=>{
          for(const row of [.12,.5,.88])for(const col of [.3,.73]){
            for(let node of doc.elementsFromPoint(dx+x+p*col,dy+top+q*row)){
              if(node===shell||node===doc.body||node.closest?.('#chat .mes'))continue;
              const r=node.getBoundingClientRect();
              if(r.width>210||r.height>226||r.width<10||r.height<10)continue;
              if(node.matches('button,[role=button],iframe')||host.getComputedStyle(node).position==='fixed')return true;
            }
          }
          return false;
        };
        for(const v of [y,...[.41,.27,.72,.14,.84,.5].map(n=>n*(h-q))])if(!blocked(v)){y=v;break}
      }
      const left=x+p/2<w/2;
      pet.classList.toggle('left',left);pet.style.left=dx+x+'px';pet.style.top=dy+y+'px';
      pet.style.bottom='auto';pet.style.right='auto';
      if(bubble.hidden)return;
      const space=(left?w-x-p:x)-23;
      bubble.style.maxWidth=Math.max(100,Math.min(328,space))+'px';
      bubble.classList.remove('over');bubble.style.left='';bubble.style.right='';bubble.style.top='';
      if(space<172||bubble.offsetHeight>Math.max(160,h*.45)){
        bubble.style.maxWidth=Math.min(320,w-20)+'px';
        bubble.style.left=Math.max(10-x,Math.min(w-x-bubble.offsetWidth-10,p/2-bubble.offsetWidth/2))+'px';
        bubble.style.right='auto';bubble.classList.add('over');
        const bh=bubble.offsetHeight;
        bubble.style.top=Math.max(4-y,Math.min(h-y-bh,y>bh+12?-bh-8:q+8))+'px';
      }else bubble.style.top=Math.max(4-y,Math.min((q-bubble.offsetHeight)*.47,h-y-bubble.offsetHeight))+'px';
    }
    // 从透明动作原画读取姿势，时序单位为秒。
const artPoses = (() => {
 const pictures=[];
    function fetchImage(src){
      return new Promise((ok,fail)=>{
        const p=new host.Image();p.decoding='async';p.onload=()=>ok(p);p.onerror=fail;p.src=src;
      });
    }
    const loadOne=i=>{
      const path='p/'+framesData[i].id+'.webp';
      return fetchImage(assetRoot+path).catch(()=>fetchImage(assetFallback+path)).then(img=>pictures[i]=img)
    };
    const ready=loadOne(0).then(()=>{
      pictures[0]&&sprite.classList.add('painted');
      const todo=[1,2,3,6,9,11,...framesData.map((_,i)=>i).filter(i=>![0,1,2,3,6,9,11].includes(i))];
      async function batch(){while(!stopped&&todo.length){const i=todo.shift();await loadOne(i).catch(()=>{});if(!stopped&&!motionAllowed())puppet.sync()}}
      for(let n=0;n<5;n++)void batch();
      return true;
    });
const clips={
  静候:[[0,0],[1.7,1],[1.82,0],[4.22,1],[4.33,0],[4.55,1],[4.65,0],[6.5,0]],
  戏谑:[[0,0],[.12,18],[.24,19],[.36,20],[.5,2],[1.52,20],[1.78,2],[3.42,20],[3.55,19],[3.71,18],[3.84,0]],
  欢呼:[[0,0],[.11,15],[.24,16],[.36,3],[.52,17],[.88,3],[1.15,17],[1.52,3],[2.23,16],[2.53,5],[3.25,16],[3.44,15],[3.58,0]],
  思索:[[0,0],[.18,1],[.34,4],[3.2,1],[3.35,0]],
  欣喜:[[0,0],[.15,15],[.32,16],[.49,5],[3.12,16],[3.3,15],[3.47,0]],
  示警:[[0,0],[.08,18],[.19,6],[2.65,18],[2.86,0]],
  担忧:[[0,0],[.15,18],[.3,7],[2.89,18],[3.05,0]],
  生气:[[0,0],[.13,15],[.32,8],[2.76,15],[2.96,0]],
  护主:[[0,0],[.17,15],[.38,21],[.79,22],[1.07,23],[1.29,9],[2.87,23],[3.12,22],[3.31,21],[3.47,15],[3.65,0]],
  困倦:[[0,0],[.36,1],[.76,10],[2.8,1],[3.81,0]],
  招呼:[[0,0],[.11,12],[.24,13],[.39,14],[.65,11],[.92,14],[1.13,11],[1.41,14],[1.72,11],[2.03,13],[2.18,12],[2.33,0]],
  说话:[[0,0],[.2,18],[.42,0],[.61,18],[.84,0],[1.3,18],[1.48,0],[1.71,18],[1.96,0],[2.4,1],[2.51,0]]
 };
 const hold={静候:0,戏谑:2,欢呼:3,思索:4,欣喜:5,示警:6,担忧:7,生气:8,护主:9,困倦:10,招呼:11,说话:18};
 const ease=x=>(x=Math.min(1,Math.max(0,x)),x*x*(3-2*x));
 function paint(c,name,age,clock,still=false,lift=0){
   const ctx=c.getContext('2d'),w=c.width,h=c.height;
   let time=age;
   if(name!=='静候'&&time>clips[name].at(-1)[0]){
     time-=clips[name].at(-1)[0];name='静候'
   }
   const seq=clips[name];if(name==='静候')time%=6.5;
   let next=seq.findIndex(([ms])=>ms>time);if(next<0)next=seq.length;
   const [stamp,id]=seq[Math.max(0,next-1)],prev=seq[Math.max(0,next-2)][1];
   const fade=still?1:ease((time-stamp)/(name==='静候'?.047:.076));
   const t=still?0:clock;
   const pulse=(at,len)=>Math.max(0,Math.sin(Math.PI*Math.min(1,Math.max(0,(time-at)/len))));
   let dx=0,dy=0,tilt=0,halo=0;
   if(!still){
     dy=-.017*Math.sin(t*2.42);tilt=.017*Math.sin(t*1.81);dx=.005*Math.sin(1.75*t);
     if(name==='欢呼')dy+=.022*pulse(0,.28)-.058*(pulse(.26,.67)+pulse(.95,.69));
     if(name==='戏谑')tilt-=.043*pulse(.1,3.55);
     if(name==='示警')dy-=.034*pulse(.09,.57);
     if(name==='招呼')tilt+=.05*Math.sin(11*time)*pulse(0,2.32);
     if(name==='护主'){dy+=.02*pulse(.15,.75)-.02*pulse(.9,1.7);halo=pulse(1.18,.66)}
     if(name==='思索')tilt-=.067*pulse(.21,3.1);
     if(name==='困倦')tilt+=.073*pulse(.54,2.8);
     if(name==='生气')dx+=.014*Math.sin(time*36)*pulse(.22,.67);
     if(name==='担忧')dy+=.009*Math.sin(time*17)*pulse(.3,1.95);
     if(name==='欣喜')dy-=.031*pulse(.2,.73);
     tilt-=.085*lift;dy-=.019*lift
   }
   ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(w*(.5+dx),h*(.52+dy));ctx.rotate(tilt);
   // 以靴子中线校准重心。整张原画等比绘制。
   const draw=(i,a)=>{
     if(a<=0)return;
     const pic=pictures[i]||pictures[0],ph=h*.90,pw=ph*pic.naturalWidth/pic.naturalHeight;
     ctx.globalAlpha=a;ctx.drawImage(pic,-pw*framesData[i].cx,-ph*.529,pw,ph)
   }
   if(still||prev===id||fade===1)draw(still?hold[name]:id,1);
   else{draw(prev,1-fade);ctx.globalCompositeOperation='lighter';draw(id,fade);ctx.globalCompositeOperation='source-over'}
   if(halo>0){
     ctx.globalAlpha=halo*.8;ctx.strokeStyle='#ffdfa3';ctx.lineWidth=w*.007;
     ctx.shadowBlur=w*.055;ctx.shadowColor='#be84ff';ctx.beginPath();
     ctx.arc(0,-h*.014,w*(.14+.33*ease((time-1.18)/.66)),0,Math.PI*2);ctx.stroke()
   }
   ctx.restore();c.dataset.frame=String(still?hold[name]:id);
 }
 return {paint,ready,clips,hold};
})();
const puppet=(()=>{
 const small=host.matchMedia('(max-width:640px), (pointer:coarse)'),reduce=host.matchMedia('(prefers-reduced-motion: reduce)');
 const key='dibing.spirit.size.v1';
 let size=0;
 try{const choice=host.localStorage.getItem(key);if(['0','1','2'].includes(choice))size=Number(choice)}catch{}
 let test=null,frame=0,last=0,start=0,clock=0,holding=0,loaded=false,action='静候';
 function build(target){
   const c=doc.createElement('canvas');c.className='ling';c.width=300;c.height=400;
   c.style.cssText='width:100%;height:100%;display:block;pointer-events:none';c.setAttribute('aria-hidden','true');
   target.prepend(c);return c
 }
 const live=build(sprite);
 function dimensions(){
   const k=[1,1.5,2][size],w=(small.matches?48.96:78)*k,h=(small.matches?65.28:104)*k;
   shell.style.setProperty('--pet',w+'px');
   shell.style.setProperty('--pet-h',h+'px');
   if(test?.el.isConnected){test.el.style.setProperty("--pet",w+"px");test.el.style.setProperty("--pet-h",h+"px");} if(test?.el.isConnected)test.measure.textContent=+w.toFixed(2)+' × '+ +h.toFixed(2)+' px';
   place()
 }
 function tick(now){
   frame=0;
   if(stopped||!loaded||doc.hidden)return;
   if(test&&!test.el.isConnected)test=null;
   if(!test&&layer.open)return;
   const calm=shell.classList.contains('calm')||reduce.matches;
   const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
   clock+=dt;holding+=((drag?1:0)-holding)*(1-Math.exp(-12*dt));
   if(test){
     const span=artPoses.clips[test.action].at(-1)[0]+1.2;
     artPoses.paint(test.r,test.action,(clock-test.start)%span,clock,calm)
   }else artPoses.paint(live,action,calm?0:clock-start,clock,calm,holding);
   if(!calm)frame=host.requestAnimationFrame(tick)
 }
 function sync(){host.cancelAnimationFrame(frame);last=host.performance.now();tick(last)}
 function settings(mount){
   const box=doc.createElement('div');box.className='spirit-controls';
   box.innerHTML='<div class="model"></div><div class="sizing"><b>玄觞大小</b><small></small><div role="group" aria-label="玄觞大小"></div><select aria-label="动作预览"></select></div>';
   mount.append(box);
   test={el:box,measure:box.querySelector('small'),r:build(box.querySelector('.model')),action:'招呼',start:clock};
   const list=box.querySelector('select');
   for(const name of Object.keys(artPoses.clips))list.add(new host.Option('预览 · '+name,name));
   list.value=test.action;
   list.onchange=()=>{test.action=list.value;test.start=clock;sync()};
   const tabs=box.querySelector('[role=group]');
   for(const [i,text] of ['小','中','大'].entries()){
     const b=doc.createElement('button');b.textContent=text;b.type='button';b.setAttribute('aria-pressed',String(size===i));
     b.onclick=()=>{
       size=i;try{host.localStorage.setItem(key,String(i))}catch{}
       for(const el of tabs.children)el.setAttribute('aria-pressed',String(el===b));
       dimensions()
     };tabs.append(b)
   }
   mount.addEventListener('close',()=>{test=null;sync()},{once:true});dimensions();sync()
 }
 small.addEventListener('change',dimensions);
 reduce.addEventListener('change',sync);
 doc.addEventListener('visibilitychange',sync);
 artPoses.ready.then(()=>{if(!stopped){loaded=true;sync()}}).catch(()=>{sprite.classList.add("failed")});
 return {stop(){host.cancelAnimationFrame(frame);small.removeEventListener("change",dimensions);reduce.removeEventListener("change",sync);doc.removeEventListener("visibilitychange",sync)},dimensions,settings,sync,respond(name){action=name||'静候';start=clock;sync()}};
})();

    const anchor=()=>fallbackHook;
    function relocate(){
      const target=layer.open?layer:inlineOn&&anchor()?.isConnected?anchor():layer;
      if(panel.parentNode!==target)target.append(panel);
      panel.hidden=!layer.open&&target===layer;
      if(layer.open)panel.style.setProperty('display','block');else panel.style.removeProperty('display');
    }
    function close(){
      if(layer.open)layer.close();
      relocate();puppet.sync();place()
    }
    function open(){
      if(stopped||layer.open)return;
      bubble.hidden=true;
      if(presentation?.collapsed)panel.shadowRoot?.querySelector('.armory-fold')?.click();
      layer.append(panel);panel.hidden=false;layer.showModal();layer.scrollTop=0;relocate();puppet.sync()
    }
    layer.addEventListener('close',()=>{if(!stopped){relocate();puppet.sync();place()}});
    layer.addEventListener('click',e=>{if(e.target===layer)close()});
    sprite.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary)return;
      const a=pet.getBoundingClientRect();drag={x:e.clientX,y:e.clientY,l:a.left,t:a.top,id:e.pointerId};
      moved=false;sprite.setPointerCapture(e.pointerId);
    };
    sprite.onpointermove=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const a=e.clientX-drag.x,b=e.clientY-drag.y;
      if(Math.hypot(a,b)>5)moved=true;if(!moved)return;
      const vv=host.visualViewport,vh=vv?.height||host.innerHeight,dy=vv?.offsetTop||0;
      const bottom=chatBottom(vh,dy);
      point={x:(drag.l+a-(vv?.offsetLeft||0))/Math.max(1,(vv?.width||host.innerWidth)-pet.offsetWidth),y:(drag.t+b-dy)/Math.max(1,bottom-pet.offsetHeight)};
      place()
    };
    sprite.onpointerup=sprite.onpointercancel=()=>{
      if(moved&&drag){point.x=point.x<.5?.025:.975;point.y=Math.max(.02,Math.min(.98,point.y));storeSetting('point',point);place()}
      drag=null
    };
    sprite.onclick=e=>{if(!moved||!e.detail)open()};
    bubble.onclick=()=>bubble.hidden=true;
    const input=doc.querySelector('#send_textarea');
    const ro=host.ResizeObserver&&new host.ResizeObserver(place);if(input)ro?.observe(input);
    if(doc.querySelector('#chat'))ro?.observe(doc.querySelector('#chat'));
    host.addEventListener('resize',place);
    host.visualViewport?.addEventListener('resize',place);host.visualViewport?.addEventListener('scroll',place);
    const fx=()=>{shell.classList.toggle('calm',!motionAllowed());puppet.sync()};
    puppet.dimensions();fx();
    const layoutTimer=setTimeout(place,1900);
    function update(view){
      relocate();
      pet.classList.toggle('sleep',!view.details.帝灵修为);
      const pending=canAscendFrom(view.details.帝灵修为,view.data)&&view.details.修为进度===100;
      pet.classList.toggle('pending',pending);
      sprite.title=pending?'玄觞 · 待晋升':'伴生帝兵';
      if(view.mvuPending||busy()){bubble.hidden=true;return}
      const id=voiceStamp(view);
      const entry=view.details.碎语.find(x=>x.id===id);
      const token=view.chatKey+id+JSON.stringify(entry||null);
      if(token===memory)return;
      memory=token;
      clearTimeout(hide);bubble.hidden=true;
      if(entry&&view.details.帝灵修为&&!view.details.休养中&&!layer.open){
        $('#speech').textContent=entry.话语.join('\n');bubble.hidden=false;
        hide=setTimeout(()=>bubble.hidden=true,10000);
      }
      puppet.respond(entry?.动作||'静候');place()
    }
    function settings(dialog){
      puppet.settings(dialog);
      const opt=button('',()=>{
        inlineOn=!inlineOn;storeSetting('inline',inlineOn);
        opt.setAttribute('aria-checked',String(inlineOn));relocate();schedule(0)
      });
      opt.className='motion-switch';opt.setAttribute('role','switch');opt.setAttribute('aria-checked',String(inlineOn));
      opt.append(icon('mark'),el('span','在正文显示帝兵面板'),el('i'));opt.style.marginBottom='10px';dialog.append(opt)
    }
    function destroy(){
      stopped=true;clearTimeout(hide);clearTimeout(layoutTimer);if(layer.open)layer.close();
      ro?.disconnect();host.removeEventListener('resize',place);
      host.visualViewport?.removeEventListener('resize',place);host.visualViewport?.removeEventListener('scroll',place);
      puppet.stop();panel.remove();shell.remove();
    }
    return {panel,layer,close,settings,fx,update,destroy}
  }

  function render(view) {
    if (popup?.branch && popup.branch !== view?.branch) closePopup();
    const weapon = view?.details;
    const available = record(view?.item);
    const event = available ? parseEvent(view.last.message) : null;
    const state = available && Boolean(parseBlock(view.last.message, stateTag));
    const canMount = available && (weapon.器形 || view.hasFormEvent || event || state);
    const lastNode = canMount && doc.querySelector('#chat .mes[mesid="' + view.last.message_id + '"]');
    let messageNode = lastNode;
    if (canMount && !messageNode) {
      const visibleIds = new Set(view.messages.map(({ message_id }) => String(message_id)));
      messageNode = [...doc.querySelectorAll('#chat .mes[mesid]')].findLast((node) => visibleIds.has(node.getAttribute('mesid')));
    }
    const place = messageNode && (messageNode.querySelector('.mes_text') || messageNode);
    if(!canMount){
      closePopup();floating?.destroy();floating=null;
      fallbackHook?.remove();fallbackHook=null;activeHook=null;
      return;
    }
    floating??=createFloat();
    if(fallbackHook && (!inlineOn||fallbackHook.parentNode!==place)){
      fallbackHook.remove();fallbackHook=null;
    }
    if(inlineOn&&place&&!fallbackHook){
      fallbackHook=el('div');fallbackHook.dataset.dibingInline='';place.append(fallbackHook);
    }
    floating.update(view);
    const hook=floating.panel;
  if (activeHook && activeHook !== hook) {
      activeHook.shadowRoot?.replaceChildren();
      mounts.delete(activeHook);
    }
    activeHook = hook || null;
    if (!hook) return;

    const root = hook.shadowRoot || hook.attachShadow({ mode: 'open' });
    const locked = view.mvuPending || busy();
    const activeForm = !weapon.器形 && (view.hasFormEvent||!!event||state);
    const plan = weapon.待修部位;
    const requirements = [...(plan?.材料 || []), ...promotionNeeds(weapon)];
    const changes = roundChanges(view);
    const signature = JSON.stringify([view.branch,inlineOn, event, activeForm, locked, view.mvuPending, weapon, view.affection,
      inXianWorld(view.data), view.currentRecord?.本轮晋升, workFeedback(view), changes, view.currentRecord?.补判, techniqueProgress(view), view.item.描述,
      siteReady(view.data, plan), requirements.map(({ 名称 }) => bagCount(view.data, 名称))]);
    if (mounts.get(hook) === signature) return;
    let form = null;
    if (activeForm) {
      form = overview('兵形初现', plain(weapon.状态), '');
      const actions = el('div');
      actions.className = 'actions';
      const feedback = el('span');
      feedback.className = 'status';
      feedback.setAttribute('role', 'status');
      formButtons(actions, form, view, locked, feedback);
      form.append(feedback);
    }
    let eventCard = null;
    if (event) {
      eventCard = overview(event.title, '', '');
      const actions = el('div');
      actions.className = 'actions';
      const feedback = el('span');
      feedback.className = 'status';
      feedback.setAttribute('role', 'status');
      for (const option of event.options) {
        actions.append(button(option, () => {
          if (selectAction(view, actionLine(option))) feedback.textContent = '已选';
        }, locked));
      }
      eventCard.append(actions, feedback);
    }
    root.replaceChildren(armoryPanel(view, event, eventCard, locked, form, changes));
    attachStyles(root);
    mounts.set(hook, signature);
  }

  function syncTechniqueNotes(data, before, after) {
    const technique = data.stat_data.主角.功法?.[techniqueName];
    if (typeof technique?.描述 !== 'string') return;
    const lostSpell = before.藏术 && !after.藏术;
    const legacyNote = after.藏术 && /^\s*【留印】/mu.test(technique.描述);
    if (!lostSpell && !legacyNote) return;
    const lines = technique.描述.split(/\r?\n/u);
    technique.描述 = lostSpell
      ? lines.filter(line => !/^\s*【(?:留印|藏术)】/u.test(line)).join('\n')
      : lines.map(line => line.replace(/^(\s*)【留印】/u,'$1【藏术】')).join('\n');
  }

  function prepareTurn(view) {
    const data = structuredClone(view.data);
    const stats = data.stat_data;
    const established = view.registered && Boolean(view.details.器形 || view.details.帝灵修为);
    seedItem(data,established);
    seedFortune(stats.主角);
    const item = stats.主角.器物?.[key];
    if (!record(item)) return {data,state:null};
    let state = resolveTurn({...view,data,item});
    const after = state || view.details;
    if (after.帝灵修为) {
      stats.事件 ??= {};
      if (record(stats.事件) && !own(stats.事件,'玄觞好感')) stats.事件.玄觞好感 = 0;
      if (!view.techniqueGranted) {
        seedTechnique(data);
        if (record(stats.主角.功法?.[techniqueName])) {
          state = {...after,已传归元诀:true,本轮变更:true,
            已参悟诀段:Math.max(1,after.已参悟诀段),已修成功法:Math.max(techniqueLevel(data),after.已修成功法)};
        }
      }
    }
    syncTechniqueNotes(data,view.details,after);
    if (view.registered) clearLegacy(data);
    return {data,state:withVoice(view,state)};
  }

  async function commitTurn(view) {
    const {data,state} = prepareTurn(view);
    let current = view;
    if (!same(data.stat_data,view.data.stat_data)) current = await saveMvuData(view,data);
    if (!current || !state) return current;
    return saveRecord(current,state);
  }

  async function refresh(allowGeneration = false) {
    const ctx = context();
    if (ctx?.getCurrentChatId?.() ?? ctx?.chatId) await checkRenamedWorldbooks();
    if (disposed) return;
    let view = read();
    if (view && !view.mvuPending && !variableUpdate && !getMvu().isDuringExtraAnalysis?.() && (allowGeneration || !busy())) {
      view = await commitTurn(view) ?? read();
    }
    injectRecord(view?.mvuPending ? null : view);
    render(view);
  }

  function schedule(delay = 80) {
    clearTimeout(timer);
    timer = setTimeout(() => { void enqueue(() => refresh()); }, delay);
  }

  function on(name, callback) {
    if (!name) return;
    const handle = api('eventOn')(name, callback);
    stops.push(() => {
      if (typeof handle === 'function') handle();
      else handle?.stop?.();
    });
  }

  function connect() {
    if (disposed || ready || !doc.body || !api('eventOn') || !getChat()
      || !api('setChatMessages') || !api('injectPrompts')) return;
    const wait = api('waitGlobalInitialized');
    if (!waitingForMvu && wait) {
      waitingForMvu = true;
      void Promise.resolve(wait('Mvu')).then((mvu) => {
        if (mvu?.getMvuData && mvu?.replaceMvuData) sharedMvu = mvu;
        connect();
      }, () => {});
    }
    const mvu = getMvu();
    if (!mvu?.getMvuData || !mvu?.replaceMvuData) return;
    ready = true;
    clearInterval(startup);
    const events = window.tavern_events || host.tavern_events || context()?.eventTypes || {};
    for (const name of ['MESSAGE_RECEIVED', 'MESSAGE_SWIPED', 'MESSAGE_EDITED', 'MESSAGE_DELETED',
      'MESSAGE_UPDATED', 'CHARACTER_MESSAGE_RENDERED']) {
      on(events[name], () => schedule());
    }
    for (const name of ['WORLDINFO_SETTINGS_UPDATED', 'WORLDINFO_UPDATED']) {
      on(events[name], () => {
        worldbookMatches = new Map();
        schedule();
      });
    }
    on(events.CHAT_CHANGED, () => {
      closePopup();
      generating = false;
      variableUpdate = false;
      injectRecord(null);
      render(null);
      schedule();
    });
    on(events.GENERATION_STARTED, (_type, options, dryRun) => {
      if (dryRun || options?.dryRun) return;
      generating = true;
      schedule();
    });
    on(events.GENERATION_AFTER_COMMANDS, () => enqueue(() => refresh(true)));
    for (const name of ['GENERATION_ENDED', 'GENERATION_STOPPED']) {
      on(events[name], () => {
        generating = false;
        variableUpdate = false;
        schedule();
      });
    }
    on(mvu.events?.VARIABLE_INITIALIZED, () => schedule());
    on('daoyuan_mvu_manual_updated', () => schedule());
    on(mvu.events?.VARIABLE_UPDATE_STARTED, () => { variableUpdate = true; });
    on(mvu.events?.VARIABLE_UPDATE_ENDED, () => {
      variableUpdate = false;
      schedule();
    });
    on(mvu.events?.BEFORE_MESSAGE_UPDATE, () => {
      variableUpdate = false;
      schedule();
    });

    observer = new host.MutationObserver((mutations) => {
      const messageNodes = '.mes, .mes_text, [data-dibing-event]';
      if (mutations.some((mutation) => [...mutation.addedNodes, ...mutation.removedNodes].some((node) =>
        node === activeHook || node === fallbackHook || node.matches?.(messageNodes) || node.querySelector?.(messageNodes)))) schedule();
    });
    observer.observe(doc.body, { childList: true, subtree: true });
    schedule(0);
  }

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    closePopup();
    reducedMotion?.removeEventListener?.('change',syncEffects);
    clearTimeout(timer);
    clearInterval(startup);
    observer?.disconnect();
    for (const stop of stops) stop();
    injectRecord(null);
    render(null);
    if (host[runtimeKey] === dispose) delete host[runtimeKey];
    window.removeEventListener('pagehide', dispose);
  };
  reducedMotion?.addEventListener?.('change',syncEffects);
  host[runtimeKey] = dispose;
  window.addEventListener('pagehide', dispose, { once: true });
  startup = setInterval(connect, 250);
  connect();
})();
