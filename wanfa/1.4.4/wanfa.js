/* 万法机关令 1.4.4 · 托管运行模块 */
export default function start(base) {
/* 万法宗 · 万法机关令。以蜀山助手脚本的共享MVU、分支挂载和结算机制为模板；原木与玄青主题。 */
return (async()=>{
const wanfaCityDistricts = [
  ['外城 · 玄机坊区', ['接引登记殿', '迎云坊', '玄机坊市', '玄机舍区', '千机下院', '初阵下院', '初符下院', '地火下苑', '万法灵膳坊', '万法灵泉', '思过崖']],
  ['内外城交界', ['问剑林', '武院', '临渊台']],
  ['内城 · 千机峰区', ['传道大殿', '任务功德堂', '万象试炼塔', '机关傀儡堂', '丹器堂', '阵法堂', '天符堂', '万法灵草药园', '千机峰洞府区', '千机广场']],
  ['核心圈 · 太虚云阙', ['明镜湖', '万法明镜阁', '万法藏经阁', '万法藏经阁前广场', '太虚神枢殿', '青梧圣苑', '太虚圣苑', '太虚云阙洞府区', '天斗研究院', '太虚观星台', '明镜台', '鉴心台', '鉴心长桥']],
  ['明镜阁内', ['天书阁', '烈阳阁', '溯流阁', '翡翠阁', '黑龙阁', '百相阁', '敛影阁', '淬玉阁', '白山剑阁', '裁决大殿', '刑罚雷狱', '巨神兵坞']],
  ['关联地点', ['天仪下坊', '天斗幻境']],
];

const wanfaDistrictLabels = ['外城', '交界', '内城', '核心圈', '明镜阁', '关联地点'];
const wanfaPlaceAliases = {
  宗门坊市: '玄机坊市', 万法坊市: '玄机坊市', 万机天市: '玄机坊市',
  藏经阁前广场: '万法藏经阁前广场', 万法阁: '万法藏经阁', 万法通天阁: '万法藏经阁',
  太微鉴心湖: '明镜湖', 照影瀚海: '明镜湖', 湖心明镜阁: '万法明镜阁',
  天仪珍馐阁: '万法灵膳坊', 天仪玄池: '万法灵泉',
  青铜演法台: '临渊台', 玄铁演法台: '临渊台', 玄铁演法殿: '临渊台', 太虚论法台: '临渊台',
};

function locateWanfaPlace(value, knownCity) {
  const text = String(value??'').trim();
  const segments = text.split(/[·・]/).map(s=>s.replace(/\s*[（(][^）)]*[）)]\s*$/, '').trim()).filter(Boolean);
  if(segments.some(s=>/^(?:万法(?:宗)?\s*)?东境据点(?:$|\s)/.test(s))) return {text};
  const city = knownCity ?? segments.some(s=>/^(?:万法天仪(?:仙城|城)?|万法宗|天仪仙城|玄机坊区|千机峰区|太虚云阙)$/.test(s));
  for(let i=segments.length-1;i>=0;i--){
    const segment=segments[i], adjacent=(segments[i-1]||'')+segment;
    if(segment==='武院'&&!city&&segments.length>1)continue;
    const canonical=wanfaPlaceAliases[adjacent]||wanfaPlaceAliases[segment]||
      (adjacent==='万法藏经阁前广场'?adjacent:/^万法宗\s*迎云坊$/.test(segment)?'迎云坊':segment);
    if(canonical==='迎云坊'&&!city&&segments.length>1)continue;
    const district=wanfaCityDistricts.findIndex(([,places])=>places.includes(canonical));
    if(district!==-1)return {text, name:canonical, district};
  }
  const district=segments.includes('玄机坊区')?0:segments.includes('千机峰区')?2:segments.includes('太虚云阙')?3:undefined;
  return {text, district};
}

function createWanfaCityView(assets, icon, escape, assetHost) {
  const views = {
    panorama: {
      label: '仙城全景', source: assets.image,
      width: assets.citySize?.panorama?.width??1672, height: assets.citySize?.panorama?.height??941,
      alt: '云海中的万法天仪仙城，明镜阁坐落湖心，万法藏经阁在右侧。',
    },
    map: {
      label: '俯视地图', source: assets.map,
      width: assets.citySize?.map?.width??3920, height: assets.citySize?.map?.height??2440,
      alt: '万法天仪俯视一览图，标有三圈城区、天符堂、初符下院和明镜阁详图。',
    },
  };
  const imageUrls = new Map();
  const pngPrefix = 'data:image/png;base64,';

  function imageUrl(source) {
    if (!assetHost || !source?.startsWith(pngPrefix)) return source;
    if (!imageUrls.has(source)) {
      const decoded = assetHost.atob(source.slice(pngPrefix.length));
      const bytes = new Uint8Array(decoded.length);
      for (let i = 0; i < bytes.length; i++) bytes[i] = decoded.charCodeAt(i);
      imageUrls.set(source, assetHost.URL.createObjectURL(new assetHost.Blob([bytes], {type:'image/png'})));
    }
    return imageUrls.get(source);
  }
  const pictureUrl = view => imageUrl(views[view].source);

  function card(view = 'panorama', label = views[view].label) {
    const picture = views[view];
    const image = '<img src="'+escape(pictureUrl(view))+'" width="'+picture.width+'" height="'+picture.height+'" alt="" decoding="async">';
    const caption = '<span class="city-copy"><span><strong>'+escape(label)+'</strong><small>'+
      (view==='map'?'放大地图':'点开远眺')+'</small></span>'+icon('arrow')+'</span>';
    return '<button type="button" class="city-card city-card--'+view+'" data-action="city-image" data-view="'+view+'">'+
      (view==='map'?caption+image:image+caption)+'</button>';
  }

  function dialogContents(view, zoom, closeAction) {
    const picture = views[view];
    const controls = Object.entries(views).map(([name, item]) =>
      '<button type="button" class="wf-city-toggle" data-action="city-view" data-view="'+name+
      '" aria-pressed="'+(view===name)+'">'+item.label+'</button>').join('');
    return '<header class="city-dialog-head"><h2 id="wf-city-title">万法天仪</h2>'+
      '<button type="button" class="icon-btn" data-action="'+closeAction+'" aria-label="关闭仙城图览" autofocus>'+
      icon('close')+'</button></header>'+
      '<div class="wf-city-tools"><div class="wf-city-views" role="group" aria-label="切换仙城图像">'+controls+'</div>'+
      '<button type="button" class="wf-city-zoom" data-action="zoom" aria-pressed="'+zoom+'">'+
      (zoom?'适应画面':'放大细看')+'</button></div>'+
      '<div id="wf-city-image-scroll" class="city-image-scroll wf-city-image--'+view+(zoom?' zoomed':'')+
      '" tabindex="0" role="region" aria-label="'+picture.label+(zoom?'，可拖动或滚动查看':'')+'">'+
      '<img src="'+escape(pictureUrl(view))+'" width="'+picture.width+'" height="'+picture.height+
      '" alt="'+escape(picture.alt)+'" decoding="async" draggable="false"></div>';
  }

  function directory(renderPlace = escape) {
    return '<div class="districts wf-districts" aria-label="仙城分区地点">'+
      wanfaCityDistricts.map(([title, places]) => '<section class="panel"><h3>'+escape(title)+'</h3><ul>'+
      places.map(name => '<li>'+renderPlace(name)+'</li>').join('')+'</ul></section>').join('')+'</div>';
  }

  function atlas(view, location, choice, renderPlace) {
    const picture = views[view]||views.panorama;
    const district = Number.isInteger(choice)&&wanfaCityDistricts[choice]?choice:location.district??0;
    const [title, places] = wanfaCityDistricts[district];
    const toggle = (label, action, attr, value, active) =>
      '<button type="button" class="wf-atlas-tab" data-action="'+action+'" data-'+attr+'="'+value+
      '" aria-pressed="'+active+'">'+label+'</button>';
    const switches = [
      toggle('仙城全景','atlas-view','view','panorama',view==='panorama'),
      toggle('一览图','atlas-view','view','map',view==='map'),
    ].join('');
    const districts = wanfaDistrictLabels.map((label,i)=>
      toggle(label,'atlas-district','district',i,district===i)).join('');
    const pictureView = view==='map'?'map':'panorama';
    return '<div class="wf-city-atlas"><section class="wf-atlas-visual" aria-label="仙城图览">'+
      '<div class="wf-atlas-tabs" role="group" aria-label="切换图像">'+switches+'</div>'+
      '<button type="button" class="wf-atlas-image wf-atlas-image--'+pictureView+
      '" data-action="city-image" data-view="'+pictureView+'" aria-label="放大'+picture.label+'">'+
      '<span class="wf-atlas-frame"><img src="'+escape(pictureUrl(pictureView))+
      '" width="'+picture.width+'" height="'+picture.height+'" alt="'+escape(picture.alt)+'" decoding="async"></span>'+
      '<span class="wf-atlas-open">查看原图'+icon('arrow')+'</span></button></section>'+
      '<section class="wf-atlas-directory" aria-label="地点名录"><div class="wf-atlas-tabs" role="group" aria-label="仙城分区">'+districts+
      '</div><h3>'+title+'</h3><ul>'+places.map(name=>
        '<li class="wf-atlas-place'+(name===location.name?' is-here':'')+'">'+renderPlace(name,name===location.name)+'</li>'
      ).join('')+'</ul></section></div>';
  }

  function dispose() {
    for (const url of imageUrls.values()) assetHost.URL.revokeObjectURL(url);
    imageUrls.clear();
  }

  return {card, dialogContents, directory, atlas, imageUrl, dispose};
}

function bindWanfaCityPan(root) {
  let drag = null;
  root.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || event.target.tagName !== 'IMG') return;
    const viewport = event.target.closest('.city-image-scroll.zoomed');
    if (!viewport) return;
    drag = {viewport, id:event.pointerId, x:event.clientX, y:event.clientY, left:viewport.scrollLeft, top:viewport.scrollTop};
    viewport.setPointerCapture(event.pointerId);
  });
  root.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    drag.viewport.scrollLeft = drag.left + drag.x - event.clientX;
    drag.viewport.scrollTop = drag.top + drag.y - event.clientY;
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    root.addEventListener(type, event => {
      if (drag?.id === event.pointerId) drag = null;
    });
  }
}

/* 当前经历与任务委托：仅从当前分支已确认的MVU记录构建。 */
function createWanfaJourneyCore(C){
  const text=(v,n=150)=>typeof v==='string'||typeof v==='number'?String(v).slice(0,n):'';
  const ended=['已完成','已结束','已取消','已归档','失效','已退出'];
  function experiences(s){
    if(!C.member(s))return [];
    const x=C.extension(s),out=[];
    for(const [id,r]of C.collection(x,'活动')){
      const originalName=text(r.名称||r.标题),type=text(r.类型),status=text(r.状态);
      const rule=C.eventKind(r,originalName),hunt=rule==='hunt',east=rule==='east',pending=C.activityPending(r);
      const name=rule==='debate'?originalName.replace('万法大辩经','万法辩经大会'):originalName;
      if(!name||r.参与身份==='客方'&&r.凭证核验!==true)continue;
      const registered=r.报名==='已报名'||r.报名===true||rule==='craftFestival'&&status==='已报名';
      const joined=r.参与方式==='观礼'||r.参与身份==='客方'?r.到场===true:registered||r.到场===true;
      const now=C.dateValue(s.世界?.当前时间),end=C.dateValue(r.结束,s.世界?.当前时间);
      const stale=r.已核实结束===true||end!==null&&now!==null&&now>=end+1440;
      const live=!stale&&(status==='进行中'||hunt&&['集结中','返航中'].includes(status)||east&&status==='未开始'||rule==='craftFestival'&&['未开始','已报名'].includes(status));
      if(!pending&&(!live||!joined||ended.includes(status)||r.报名==='已退出'))continue;
      if(!pending&&rule==='exchangeMatch'&&C.exchangeRaceDelay(s,r))continue;
      const stage=text(r.当前环节||r.环节||r.当前阶段||r.阶段)||(r.当前轮次!==undefined?'第'+text(r.当前轮次)+'轮':r.轮次!==undefined?text(r.轮次):r.当前层数!==undefined?'第'+text(r.当前层数)+'层':r.层数!==undefined?'第'+text(r.层数)+'层':status);
      const history=[];
      for(const v of Array.isArray(r.已发生经过)?r.已发生经过:Array.isArray(r.进度记录)?r.进度记录:[]){
        if(typeof v==='string'){if(Array.isArray(r.已发生经过))history.push({title:text(v),note:'',time:''});}
        else if(v&&typeof v==='object'&&['已完成','已发生','进行中','当前'].includes(v.状态))history.push({title:text(v.标题||v.名称||v.阶段),note:text(v.说明||v.进展,400),time:text(v.时间,70)});
      }
      if(Array.isArray(r.已完成环节))for(const v of r.已完成环节)if(typeof v==='string')history.push({title:text(v),note:'已完成',time:''});
      const waiting=Object.values(C.obj(r.奖酬)).concat(Object.values(C.obj(r.待办事项)),Object.values(C.obj(r.交接事项)))
        .filter(item=>['待兑现','待交付','待交接','待验收'].includes(item?.状态))
        .map(item=>text(item.名称||item.说明||item.状态));
      out.push({id:'活动:'+id,recordId:id,collection:'活动',name,type,status:pending?'待交接':status,
        stage:pending?(hunt?'待分配':'待结算'):stage,place:text(r.地点),note:text(r.进展||r.当前进展||r.说明,250),
        todo:text(r.当前待办||r.待办,350)||waiting.join('、'),history,source:r,rule,pending});
    }
    const saint=C.obj(x.圣位晋升);
    if(['议定中','册封中'].includes(saint.阶段)&&saint.资格核验===true&&!s.事件?.万法圣位格局&&!C.saint(s))out.push({id:'圣位晋升',recordId:'圣位晋升',collection:'圣位晋升',name:'万法圣位晋升',type:'圣位晋升',status:'进行中',stage:saint.阶段,place:text(saint.地点),note:text(saint.进展||saint.说明,250),todo:text(saint.当前待办||saint.待办,350),history:[],source:saint,rule:'saint'});
    return out;
  }
  function experienceAction(s,id){
    const e=experiences(s).find(e=>e.id===id);if(!e)throw Error('事件记录已经变化，请重新查看。');
    const action=e.pending?'我想办理「'+e.name+'」原场次已核定的奖酬或交接。请按原场次与事项编号核对，已兑现的保持原账，实际交付后再登记，不重开活动。':
      '我想继续「'+e.name+'」。当前已确认进度为「'+e.stage+'」'+(e.note?'，'+e.note:'')+'。请核对实际时间、地点、个人职责与进度，由我选择下一步。';
    const craft=e.rule==='craftFestival'?'本届原编号为「'+e.recordId+'」。请沿用原展品和研造编号，按当前阶段核对展品；评审、接受立项、实际投产及分成分别办理，由我确认。':'';
    return {text:action+craft,details:{类型:'事件进展',操作:e.pending?'核对奖酬与交接':'续行',编号:e.recordId,来源:e.collection,事件:e.name}};
  }
  function taskKind(t){const label=text(t.类型||t.任务类型);if(label)return label;return /出宗|下坊|秘境|遗迹|山脉|护送|妖兽|魔修/.test(text(t.地点)+' '+text(t.名称))?'出宗历练':'宗内事务';}
  function taskRows(s,tab='待接取',kind='全部类型'){return C.collection(C.extension(s),'任务').filter(([,t])=>tab==='进行中'?['进行中','待结算'].includes(t.状态):tab==='待接取'?['待接取','待确认接取'].includes(t.状态):['已完成','失败','放弃','失效','已取消'].includes(t.状态)).filter(([,t])=>kind==='全部类型'||taskKind(t)===kind);}
  return {experiences,experienceAction,taskKind,taskRows};
}

function createWanfaJourneyView(C,V){
  const {E,br,icon,button,link,empty,group,reward}=V;
  const btn=(label,action,props={},primary=false,disabled=false)=>button(label,action,props,primary,disabled).replace('class="btn','class="wf-live-btn'+(primary?' primary':''));
  const pill=v=>'<span class="xp-pill">'+E(v)+'</span>';
  const eventMarks={festival:'缘',hunt:'狩',east:'境',tower:'试',tournament:'比',exchangeMeeting:'会',exchangeMatch:'擂',debate:'经',newYear:'岁',saint:'印',craftFestival:'造'};
  function experiences(s,rows=C.experiences(s)){
    return '<section class="xp-region"><header class="xp-heading"><h3>'+icon('scroll')+'当前经历</h3><span>'+(rows.length?rows.length+' 项':'')+'</span></header>'+(rows.length?rows.map(e=>'<article class="xp-card" data-wf-key="experience-'+E(e.id)+'"><span class="xp-symbol" aria-hidden="true">'+E(eventMarks[e.rule]||'事')+'</span><div><div class="xp-title"><h4>'+E(e.name)+'</h4>'+pill(e.status)+'</div><p class="xp-current"><span>当前</span>'+E(e.stage)+'</p>'+(e.note?'<p class="xp-note">'+E(e.note)+'</p>':'')+'</div><div class="xp-actions">'+link('查看进展','experience',{id:e.id})+btn(e.pending?'办理交接':'继续此事','experience-action',{id:e.id},true)+'</div></article>').join(''):'<div class="xp-empty"><strong>此刻尚无已确认的进行中事件。</strong>已经发生的经历随原有记录保留。</div>')+'</section>';
  }
  function experienceDetails(s,id){
    const e=C.experiences(s).find(v=>v.id===id);
    if(!e)return '<p>事件已经结束或记录已变化，请返回机关令核对。</p>';
    const rows=[['状态',e.status],['当前环节',e.stage],['所在场景',e.place||'尚未登记'],['实际进展',e.note||'依当前剧情核对']];
    const east=e.rule==='east'?['个人职责','矿段控制','矿脉归属','人员交接','双方约定'].filter(key=>e.source[key]).map(key=>[key,e.source[key]]):[];
    const history=e.history.length?'<ol class="wf-live-timeline">'+e.history.map((h,i)=>'<li class="'+(i===e.history.length-1?'current':'')+'"><time>'+E(h.time)+'</time><strong>'+E(h.title)+'</strong>'+(h.note?'<p>'+br(h.note)+'</p>':'')+'</li>').join('')+'</ol>':'<p>尚无分项经过记录，沿用当前已确认阶段。</p>';
    const exhibits=e.rule==='craftFestival'?C.collection(e.source,'展品').map(([id,item])=>
      group(item.名称||id,[['展品编号',id],...['原研造编号','署名','公开范围','试机结果','评审结果','交接状态'].flatMap(key=>{
        const value=Array.isArray(item[key])?item[key].filter(v=>typeof v==='string').join('、'):item[key];
        return typeof value==='string'&&value?[[key,value]]:[];
      })])):[];
    return group('眼前一事',rows)+(east.length?group('东境记录',east):'')+exhibits.join('')+group('已经发生的经过',[])+history+
      group('当前待办',[['下一步',e.todo||'核对实际场景，由你决定后续行动。']])+
      '<div class="dialog-actions">'+button(e.pending?'办理交接':'继续此事','experience-action',{id:e.id},true)+'</div>';
  }
  function tasks(s,ui){
    const tab=['待接取','进行中','归档'].includes(ui.tasks)?ui.tasks:(C.taskRows(s,'进行中').length?'进行中':'待接取'),kind=ui.taskKind||'全部类型';
    const all=C.collection(C.extension(s),'任务'),kinds=['全部类型',...new Set(all.map(([,t])=>C.taskKind(t)))];
    const rows=C.taskRows(s,tab,kind);
    const head='<div class="wf-live-board-head"><div><span class="wf-live-eyebrow">功德玄光榜 / 已知委托</span><h2>择一事，践所学。</h2><p>先看清委托与报酬，再决定接下哪一桩。</p></div>'+btn('换一批任务','task-refresh')+'</div>';
    const account='<div class="wf-live-account"><div><span><b>'+E(C.role(s))+'</b>当前身份</span><span><b>'+E(C.taskGrade(s)||'待核对')+'级</b>按实际能力核验</span></div><div><span>宗门贡献 <strong class="balance">'+E(C.count(s.主角?.宗门贡献)?s.主角.宗门贡献.toLocaleString():'待核对')+'</strong></span></div></div>';
    const tabs='<nav class="wf-live-tabs" aria-label="任务记录分类">'+[['进行中','已接任务'],['待接取','可接任务'],['归档','已归档']].map(([id,name])=>'<button type="button" class="'+(tab===id?'active':'')+'" data-action="task-filter" data-value="'+id+'" aria-pressed="'+(tab===id)+'">'+name+'<small>'+C.taskRows(s,id).length+'</small></button>').join('')+'</nav>';
    const filters='<div class="wf-live-filters">'+kinds.map(k=>'<button type="button" class="'+(kind===k?'active':'')+'" data-action="task-kind" data-value="'+E(k)+'" aria-pressed="'+(kind===k)+'">'+E(k)+'</button>').join('')+'<span>报酬依功德堂分级与实际委托核定</span></div>';
    return head+account+tabs+filters+'<div class="wf-live-task-list">'+(rows.length?rows.map(([id,t])=>taskCard(s,id,t)).join(''):empty('这里尚无符合条件的已登记任务。','请向任务功德堂核对我的正式身份、实际境界与所在地，提供默认三条可接事务；已有合适挂牌优先沿用，不覆盖已接与待结算记录。'))+'</div><p class="wf-live-quiet-note">正式确认接取后开始计时；完成并验收后结算。借用器物、组织经费与个人报酬分别记录。</p>'+button('问询适合的事务','ask',{text:'请向任务功德堂核对我的正式身份、实际境界、专长与所在地，默认提供三条可接事务。已有适合挂牌优先沿用，不覆盖已接任务；地级、天级列明非贡献奖励，实际难度适配当前能力。'});
  }
  function taskCard(s,id,t){let cost;try{cost=reward(t);}catch{cost='报酬待核对';}const money=!['地','天'].includes(String(t.等级).replace(/级任务|级/g,''))&&C.count(t.奖励贡献);const props={id,entry:'view'};return '<article class="wf-live-task wf-record" data-collection="任务" data-record-id="'+E(id)+'" data-wf-key="任务-'+E(id)+'"><div class="wf-live-task-top"><div><div class="wf-live-task-kicker"><span>'+E(t.等级||'待核定')+'级'+(t.工作档次?' · '+E(t.工作档次):'')+'</span><span>／</span><span>'+E(C.taskKind(t))+'</span></div><h3>'+E(t.名称||id)+'</h3></div><div class="reward">'+(money?'<strong>'+t.奖励贡献.toLocaleString()+'</strong>宗门贡献':E(cost))+'</div></div><p>'+br(['进行中','待结算'].includes(t.状态)?t.进展||t.目标||t.说明:t.目标||t.说明)+'</p><div class="wf-live-task-meta"><span><b>地点</b>'+E(t.地点||'待核对')+'</span><span><b>耗时</b>'+E(t.预计耗时||'待核对')+'</span><span><b>时限</b>'+E(t.截止时间||t.时限||'待核对')+'</span></div><div class="wf-live-task-bottom">'+pill(t.状态==='待接取'?(C.taskAllowed(s,t)?'当前可接':'资格待核对'):t.状态||'待核对')+'<div class="study-actions xp-actions">'+link(t.状态==='待接取'?'查看委托':'查看进展','task-offer',props)+(t.状态==='待接取'?btn('接取任务','task-offer',{id,entry:'accept'},true,!C.taskAllowed(s,t)):t.状态==='待确认接取'?btn('撤回接取申请','cancel-accept',{id}):['进行中','待结算'].includes(t.状态)?link('拟写回报','ask',{text:'我想回报「'+(t.名称||id)+'」的实际进展，请核对完成依据与交接；未完成部分保持原状，不提前结算。'}):'')+'</div></div></article>';}
  function taskOffer(s,id){const t=C.extension(s).任务?.[id];if(!t)return '<p>任务记录已变化，请重新查看。</p>';let cost;try{cost=reward(t);}catch{cost='报酬待核对';}return '<div class="wf-live-reward-banner"><span>完成并验收后的报酬</span><strong>'+E(cost)+'</strong></div>'+group('委托目标',[['目标',t.目标||t.说明||'待核对']])+group('执行安排',[['发布方',t.发布方||t.委托方||'任务功德堂'],['地点',t.地点||'待核对'],['预计耗时',t.预计耗时||'待核对'],['执行时限',t.截止时间||t.时限||'待核对'],['能力要求',t.能力要求||t.最低境界||'依实际能力核验'],['当前状态',t.状态]])+group('验收与交付',[['验收标准',t.验收标准||t.交付要求||'按约定成果由主事核验'],['协作与支援',t.协作安排||t.支援||t.借用器物||'依实际约定核对，不据此视为已获物资']])+(['进行中','待结算','已完成'].includes(t.状态)?group('已有进展',[['实际进展',t.进展||'依已有记录核对'],['完成依据',t.完成依据],['已兑现记录',t.奖励记录]]):'')+'<div class="dialog-actions">'+(t.状态==='待接取'?button(C.taskAllowed(s,t)?'拟写接取申请':'资格待核对','accept',{id},true,!C.taskAllowed(s,t)):t.状态==='待确认接取'?button('撤回接取申请','cancel-accept',{id}):['进行中','待结算'].includes(t.状态)?button('拟写回报','ask',{text:'我想回报「'+(t.名称||id)+'」的实际进展，请核对完成依据与验收，未完成部分保持原状，不提前结算。'}):'')+'</div>';}
  return {experiences,experienceDetails,tasks,taskOffer};
}

function createWanfaCore(){
  'use strict';
  const ROOT='万法宗',own=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k),obj=o=>o&&typeof o==='object'&&!Array.isArray(o)?o:{},clone=o=>JSON.parse(JSON.stringify(o));
  const str=(s,n=3000)=>typeof s==='string'?s.slice(0,n):'',safe=k=>typeof k==='string'&&k.length>0&&k.length<180&&!['__proto__','prototype','constructor'].includes(k)&&!k.startsWith('_');
  const count=n=>Number.isSafeInteger(n)&&n>=0,extension=s=>obj(s?.[ROOT]);
  // 城内、接引殿及两处城外辖地的判定与世界书条目 41 一致。
  const cityName=/^(?:万法天仪(?:仙城|城)?|万法宗(?:仙城|机关城|总坛|山门)|万法仙城|天仪仙城|太虚云阙|核心圈太虚云阙|(?:外城|外城区)?玄机坊区|(?:内城)?千机峰(?:区)?|万法明镜阁|明镜阁|湖心明镜阁)$/;
  const shortVenue=/^(?:明镜台|湖心鉴心台|鉴心台|试炼天梯碑|巡天战舟(?:停泊区|集结点)?|万法藏经阁广场|迎云坊|万法(?:宗|天仪(?:仙城|城)?)?武院)$/;
  const cityFacility=/^(?:接引登记殿|问剑林|临渊台|(?:青铜|玄铁)演法(?:区|台|殿)|太虚论(?:法|剑)台|神枢演道渊|玄机坊市|玄机长街|万机天市|万法宗坊市|万法集市|万法坊市|玄机(?:舍区|下舍|中舍|上舍)|千机(?:下院|内苑|广场|峰洞府区)|初阵下院|玄阵内阁|天阵秘苑|地火下苑|玄火内阁|天火秘苑|天工秘苑|初符下院|玄符内阁|天符秘苑|天符堂|万法天符堂|造化神工渊|造化神炉渊|万象阵枢源|万象试炼塔|万法试炼塔|万法万象试炼塔|万法(?:藏经阁(?:前广场)?|阁|通天阁|传道大殿|任务功德堂|机关傀儡堂|丹器堂|阵法堂|灵草药园|灵泉|灵膳坊|明镜湖|思过崖|宗主府|天斗研究院|天斗幻境)|藏经阁前广场|明镜湖(?:畔)?|太微鉴心湖|照影瀚海|天仪玄池|洗尘灵汤|天仪珍馐阁|百味灵膳堂|凝法阁|青云别苑|紫宸别苑|青梧圣苑|青梧院|太虚圣苑|归源圣殿|归源仙阁|太虚神枢殿|天斗研究院|天斗幻境|太虚观星台|思过崖|天书阁|烈阳阁|溯流阁|翡翠阁|黑龙阁|百相阁|敛影阁|淬玉阁|白山剑阁|裁决大殿|刑罚雷狱|巨神兵坞|明镜阁雷狱|嫣雨烟圣女府|万法圣子府|万法圣女府)$/;
  const qualifiedFacility=/^(?:迎云坊|武院|仙城|机关城|外城|内城|宗门坊市|宗门集市|藏经阁|传道大殿|传法殿|任务功德堂|机关傀儡堂|丹器堂|阵法堂|灵草药园|灵膳坊|灵泉|宗主府|圣子府|圣女府|初法台|融法坛|问道阁|问道秘轩|万道圣坛|亲传别室|符模阁|验符台|试符室|绘符室)$/;
  function locationScope(s){
    const parts=str(s?.世界?.当前地点).split(/[·・]/).map(p=>p.replace(/\s*[（(][^）)]*[）)]\s*$/,'').trim()).filter(Boolean);
    const address=parts.length>=6&&parts.at(-1).length>=20?parts.slice(0,-1):parts;
    if(address.some(p=>/^(?:万法(?:宗)?\s*)?东境据点(?:$|\s)/.test(p)))return '东境据点';
    if(address.some(p=>/^(?:万法(?:宗)?\s*)?天仪下坊(?:$|\s|(?:公开)?接引码头$)/.test(p)))return '天仪下坊';
    const names=address.map(p=>p.split(/\s+/,1)[0]);
    const local=names.some(p=>cityName.test(p)||cityFacility.test(p))||
      address.length===1&&(address[0]==='万法宗'||shortVenue.test(names[0]))||
      address.some(p=>/^万法宗(?:地界|势力地界|辖境)?$/.test(p))&&names.some(p=>qualifiedFacility.test(p))||
      address.some(p=>p.startsWith('万法宗')&&qualifiedFacility.test(p.slice(3).trim()));
    return !local?'':names.includes('接引登记殿')?'接引登记殿':'仙城';
  }
  const inSect=s=>['仙城','接引登记殿'].includes(locationScope(s));
  const roles=['外门弟子','内门弟子','真传弟子','长老亲传','圣子','圣女','长老','大长老','宗主'];
function readWanfaRegistration(title, record, bag, entryStage) {
  const raw = typeof title === 'string' ? title.trim() : '';
  const state = record?.宗籍状态 || '';
  const registered = record?.正式宗籍 || '';
  const ranks = ['外门弟子','内门弟子','真传弟子','长老亲传','圣子','圣女','长老','大长老','宗主'];
  const appearsWanfa = /^(?:万法宗|万法明镜阁)/.test(raw);
  const ended = /未加入|未入宗|已退出|被逐|叛离|脱离|准备加入|已退宗|已除籍|离籍|已转宗|转投|改投|未挂职|待挂职|未受聘|待任命|已卸任|访客|外宾|旁听|客方|[（(](?:被|已)废黜/.test(raw);
  const otherSect = !appearsWanfa && /(?:剑门|宗|派|宫|谷|教|殿|盟|书院|仙朝)(?:[·・\s]*(?:外门弟子|内门弟子|真传弟子|长老亲传|弟子|圣子|圣女|客卿长老|大长老|长老|宗主|掌门))?$/.test(raw);
  if (state === '离籍' || ended || otherSect || ['无','无宗门','散修'].includes(raw)) return {role:'',pending:false};
  const named = /^(?:万法宗[·・\s]*(?:万法)?明镜阁|万法明镜阁)[·・\s]*(传法大长老|客卿长老|大长老|长老)(?:\s*[（(]([^）)]*)[）)])?$/.exec(raw) ||
    /^万法宗[·・\s]*(外门弟子|内门弟子|真传弟子|长老亲传|圣子|圣女|传法大长老|客卿长老|大长老|长老|宗主)(?:\s*[（(]([^）)]*)[）)])?$/.exec(raw);
  const writtenRank = named?.[1] || '';
  const note = named?.[2] || '';
  const candidate = /候选|候补|拟任|预备|待册封|待确认|待核对/.test(note) ||
    (['宗主','传法大长老','大长老','客卿长老','长老'].includes(writtenRank) && /亲传|真传|门下|座下|师尊/.test(note));
  const legacy = candidate ? '' : ({传法大长老:'大长老',客卿长老:'长老'}[writtenRank] || writtenRank);
  const role = state === '在籍' && ranks.includes(registered) && (!legacy || legacy === registered) ? registered :
    !state && !registered ? legacy : '';
  const tokens = ['万法宗外门弟子令牌','万法宗内门弟子令牌','万法宗真传弟子令牌','万法宗长老亲传令牌','万法宗圣子令','万法宗圣女令','万法宗圣子令牌','万法宗圣女令牌','明镜阁长老令'];
  const hasToken = tokens.some(name => Number(bag?.[name]?.数量) > 0);
  const pending = !role && (appearsWanfa || state === '在籍' || state === '待核对' || ranks.includes(registered) || hasToken || entryStage === '已完成');
  return {role,pending};
}
  function registration(s){
    const x=extension(s);
    return readWanfaRegistration(s?.主角?.宗门,x.名籍,s?.主角?.储物袋,x.入门?.阶段);
  }
  const role=s=>registration(s).role;
  const member=s=>Boolean(role(s));
  function registrationRecovery(s){
    const rank=role(s),record=extension(s).名籍;
    return Boolean(rank&&(record?.宗籍状态!=='在籍'||record?.正式宗籍!==rank));
  }
  const elder=s=>['长老','大长老','宗主'].includes(role(s)),special=s=>['长老亲传','圣子','圣女'].includes(role(s)),saint=s=>['圣子','圣女'].includes(role(s));
  function updateAllowed(s){const t=str(s?.主角?.宗门).trim();return member(s)||registration(s).pending||['','无','未知','散修','无宗门'].includes(t);}
  function realm(s){const t=str(s?.主角?.境界);const a=['凡人','炼气','筑基','金丹','元婴','化神','炼虚','合体','大乘','渡劫','真仙','金仙','玄仙','仙帝','超脱'];for(let i=a.length-1;i>=0;i--)if(t.includes(a[i]))return i;const m=t.match(/([一二三四五六七八九]|[1-9])阶/);return m?(/\d/.test(m[1])?+m[1]:'一二三四五六七八九'.indexOf(m[1])+1):-1;}
  const collection=(x,key)=>Object.entries(obj(x?.[key])).filter(([id,v])=>safe(id)&&v&&typeof v==='object'&&!Array.isArray(v));
  const openLease=['租借中','待交接','待结清'];
  function leaseHandoffs(s){
    const identity=registration(s);
    if(identity.role||identity.pending)return [];
    const x=extension(s),rows=new Map(),closed=new Set();
    for(const [shopId,shop] of collection(x,'工坊')){
      const lease=shop.我的租借,id=lease?.办理编号;
      if(!safe(id))continue;
      if(lease.交接已办结===true||lease.状态==='已结清'){closed.add(id);continue;}
      if(!openLease.includes(lease.状态))continue;
      const receipt=obj(x.办理)[id];
      rows.set(id,{id,shopId,receiptId:receipt&&typeof receipt==='object'&&!Array.isArray(receipt)?id:'',name:shop.名称||shopId,place:shop.地点||'',status:lease.状态,start:lease.开始||'',end:lease.结束||''});
    }
    for(const [id,receipt] of collection(x,'办理')){
      if(receipt._凭证?.类型!=='工坊租借'&&receipt.类型!=='工坊租借')continue;
      if(receipt.交接已办结===true||receipt.结果?.交接已办结===true||[receipt.交接状态,receipt.结果?.交接状态,receipt.状态].includes('已结清')){closed.add(id);continue;}
      const status=[receipt.交接状态,receipt.结果?.交接状态,receipt.状态].find(v=>openLease.includes(v));
      if(status&&!rows.has(id))rows.set(id,{id,shopId:'',receiptId:id,name:receipt.名称||'工坊租约',place:receipt.地点||'',status,start:receipt.开始||'',end:receipt.结束||''});
    }
    return [...rows.values()].filter(lease=>!closed.has(lease.id));
  }
  const leaseHandoffLead=id=>'我想办理万法宗工坊租约「'+id+'」的离籍交接。';
  const leaseHandoffRequest=lease=>leaseHandoffLead(lease.id)+'请按原办理编号核对归还、取回和实际结清情况。先说明待办事项，由我确认后办理。';
  const requestedLeaseHandoff=(s,text)=>leaseHandoffs(s).find(lease=>String(text||'').includes(leaseHandoffLead(lease.id)));
  const isBorrowed=b=>['借阅中','已借阅'].includes(b?.状态);
  function blank(){return {名籍:{师承:'',居所:'',入门时间:'',入门方式:'',宗籍状态:'',正式宗籍:'',称谓:''},入门:{阶段:''},任务:{},课业:{},研习:{},目录:{},借阅:{},办理:{},工坊:{},研造:{},闻讯:{},日程:{},活动:{},职事:{},日程标记:{},成果:{}};}
  function seed(data){const next=clone(data),s=next.stat_data;if(!s||!member(s))return {data:next,changed:false};const empty=blank();if(s[ROOT]===undefined)s[ROOT]={};if(!s[ROOT]||typeof s[ROOT]!=='object'||Array.isArray(s[ROOT]))throw new Error('万法宗扩展数据应为对象。');let changed=false;for(const [key,value]of Object.entries(empty))if(!own(s[ROOT],key)){s[ROOT][key]=value;changed=true;}return {data:next,changed};}
  function check(s){if(!member(s)||!role(s))throw new Error('正式万法宗身份尚待核对。');if(!count(s?.主角?.宗门贡献))throw new Error('宗门贡献须为非负整数，请先核对原卡变量。');}
  const DAY=86400000;
  function stamp(y,m,d,h=0,min=0){if(!Number.isInteger(y)||y<1||y>275000||!Number.isInteger(h)||h<0||h>23||!Number.isInteger(min)||min<0||min>59)return null;const t=new Date(0);t.setUTCFullYear(y,m-1,d);t.setUTCHours(h,min,0,0);return t.getUTCFullYear()===y&&t.getUTCMonth()===m-1&&t.getUTCDate()===d?t.getTime():null;}
  function parseDate(v){if(typeof v!=='string')return null;const m=v.match(/(?:^|[^\d])(\d{1,6})年\D*?(\d{1,2})月\D*?(\d{1,2})日(?:\D*?(\d{1,2})(?:点|时|:|：)(\d{1,2})?(?:分)?)?/);if(!m)return null;const phase=v.match(/([子丑寅卯辰巳午未申酉戌亥])时/);const hour=m[4]!==undefined?+m[4]:phase?'子丑寅卯辰巳午未申酉戌亥'.indexOf(phase[1])*2:0;return stamp(+m[1],+m[2],+m[3],hour,+(m[5]||0));}
  const ERA_YEARS=129600,ERA_MINUTES=(stamp(ERA_YEARS+1,1,1)-stamp(1,1,1))/60000;
  function eraNumber(v){if(/^\d+$/.test(v))return Number(v);let total=0,section=0,digit=0;const digits='零一二三四五六七八九';for(const c of v){const n=digits.indexOf(c==='〇'?'零':c==='两'?'二':c);if(n>=0){digit=n;continue;}const unit={十:10,百:100,千:1000,万:10000}[c];if(!unit)return NaN;if(unit===10000){total+=(section+digit)*unit;section=0;}else section+=(digit||1)*unit;digit=0;}return total+section+digit;}
  function eraName(n){const digit='零一二三四五六七八九',small=v=>{let out='',zero=false;for(let p=1000;p>=1;p/=10){const d=Math.floor(v/p)%10;if(d){if(zero)out+='零';out+=digit[d]+({1000:'千',100:'百',10:'十',1:''}[p]);zero=false;}else if(out&&v%p)zero=true;}return out.replace(/^一十/,'十');};return (n>=10000?small(Math.floor(n/10000))+'万'+(n%10000?(n%10000<1000?'零':'')+small(n%10000):''):small(n))+'元会历';}
  function eraOf(v){if(v&&typeof v==='object')return v.era===null?{era:null,calendar:'元会历'}:Number.isSafeInteger(v.era)&&v.era>0&&v.era<=99999?{era:v.era,calendar:v.calendar||eraName(v.era)}:null;const text=String(v||''),m=text.match(/([〇零一二两三四五六七八九十百千万\d]+)元会历/);if(!m)return /[^\s·]元会历/.test(text)?null:{era:null,calendar:'元会历'};const era=eraNumber(m[1]);return Number.isSafeInteger(era)&&era>0&&era<=99999?{era,calendar:m[1]+'元会历'}:null;}
  function dateInfo(v,reference=''){const ms=parseDate(v),ownEra=eraOf(v),ref=eraOf(reference);if(ms===null||!ownEra)return null;const meta=ownEra.era!==null?ownEra:ref;if(!meta)return null;const year=new Date(ms).getUTCFullYear();if(meta.era!==null&&year>ERA_YEARS)return null;const value=(meta.era===null?0:meta.era-1)*ERA_MINUTES+ms/60000;return Number.isSafeInteger(value)?{ms,...meta,value}:null;}
  function dateValue(v,reference=''){return dateInfo(v,reference)?.value??null;}
  function calendarPoint(ms,reference=''){if(!Number.isFinite(ms))return null;const meta=eraOf(reference);if(!meta)return null;let era=meta.era;if(era!==null){const offset=Math.floor((ms-stamp(1,1,1))/(ERA_MINUTES*60000));era+=offset;if(era<1||era>99999)return null;ms-=offset*ERA_MINUTES*60000;}const d=new Date(ms);if(!Number.isFinite(d.getTime())||d.getUTCFullYear()<1||d.getUTCFullYear()>275000)return null;return {ms,era,calendar:era===meta.era?meta.calendar:eraName(era),value:(era===null?0:era-1)*ERA_MINUTES+ms/60000};}
  function formatDate(ms,reference=''){const p=typeof ms==='string'?dateInfo(ms,reference):ms&&typeof ms==='object'?calendarPoint(ms.ms,ms):calendarPoint(ms,reference);if(!p)return '';const t=new Date(p.ms);return `${p.calendar}·${t.getUTCFullYear()}年·${t.getUTCMonth()+1}月${t.getUTCDate()}日·${String(t.getUTCHours()).padStart(2,'0')}点${String(t.getUTCMinutes()).padStart(2,'0')}分`;}
  function addMonths(ms,n){const t=new Date(ms),target=new Date(0);target.setUTCFullYear(t.getUTCFullYear(),t.getUTCMonth()+n,1);target.setUTCHours(t.getUTCHours(),t.getUTCMinutes(),0,0);const end=new Date(target);end.setUTCMonth(end.getUTCMonth()+1,0);target.setUTCDate(Math.min(t.getUTCDate(),end.getUTCDate()));return target.getTime();}
  const rank=s=>({外门弟子:1,内门弟子:2,真传弟子:3,长老亲传:4,圣子:5,圣女:5,长老:6,大长老:7,宗主:8}[role(s)]||0);
  function bookFloor(s){if(!member(s))return 0;const r=role(s);if(r==='宗主')return 10;if(elder(s)||saint(s))return 9;if(r==='长老亲传')return 7;if(r==='真传弟子')return realm(s)>=6?6:5;if(r==='内门弟子')return 4;return Math.max(1,Math.min(3,realm(s)));}
  function permitted(s,item){
    const position=role(s),floor=Number(item.层数||0);
    if(!position||!Number.isInteger(floor)||floor<0||floor>10)return false;
    const holder=str(item.特许对象||item.获准人).trim();
    const hasPermission=item.已获特许===true&&(!holder||holder===str(s.主角?.姓名).trim());
    if(floor>bookFloor(s)&&!(floor===10&&position==='大长老'&&hasPermission))return false;
    if(item.最低境界&&realm(s)<realm({主角:{境界:item.最低境界}}))return false;
    const eligible=Array.isArray(item.准入身份)?item.准入身份:item.准入身份?[item.准入身份]:[];
    if(eligible.length&&!eligible.includes(position))return false;
    if(item.最低身份){const minimum=rank({主角:{宗门:'万法宗'+item.最低身份}});if(!minimum||rank(s)<minimum)return false;}
    return item.需特许!==true||hasPermission;
  }
  function taskGrade(s){return {外门弟子:'凡',内门弟子:'黄',真传弟子:'玄',长老亲传:'地',圣子:'天',圣女:'天'}[role(s)]||'';}
  function taskAllowed(s,t){
    const mine=taskGrade(s),actualRealm=realm(s);
    if(!member(s)||!mine||actualRealm<1)return false;
    if(t.最低境界&&actualRealm<realm({主角:{境界:t.最低境界}}))return false;
    const grade=str(t.等级,10).replace(/级任务|级/g,'');
    if(grade===mine)return true;
    const levels=['凡','黄','玄','地','天'];
    return ['凡','黄'].includes(mine)&&levels.indexOf(grade)===levels.indexOf(mine)+1&&
      t.越阶许可===true&&!!str(t.批准人)&&t.免责灵契已签===true;
  }
  function validateReward(s,t){const g=str(t.等级,10).replace(/级任务|级/g,'');if(['地','天'].includes(g)){if(!str(t.奖励说明))throw new Error('地级、天级任务须列明传法、资源或研习机会等奖励。');if(t.奖励贡献!==undefined&&t.奖励贡献!==0)throw new Error('地级、天级任务不发放贡献奖励。');return 0;}if(!count(t.奖励贡献))throw new Error('任务贡献报酬尚未核定。');const bounds=g==='玄'?[100000,500000]:g==='黄'?[20000,80000]:g==='凡'?({基础:[50,300],熟练:[500,2000],骨干:[3000,10000],零散:[10,49]}[str(t.工作档次).replace(/杂务档|工作档|工作|杂务/g,'')]||[10,10000]):null;if(!bounds||t.奖励贡献<bounds[0]||t.奖励贡献>bounds[1])throw new Error('任务报酬与任务功德堂分档不符，请核对。');return t.奖励贡献;}
  function accept(data,id){const next=clone(data),s=next.stat_data;check(s);const t=extension(s).任务?.[id];if(!t||t.状态!=='待接取')throw new Error('任务状态已变化。');if(!taskAllowed(s,t))throw new Error(elder(s)?'明镜阁长老不接取任务。':'当前身份或越阶许可不符合此项任务。');const reward=validateReward(s,t);t.状态='待确认接取';t._接取申请={等级:str(t.等级),名称:str(t.名称),奖励贡献:reward,奖励说明:str(t.奖励说明),工作档次:str(t.工作档次),身份:role(s)};return next;}
  function cancelAccept(data,id){const next=clone(data),t=extension(next.stat_data).任务?.[id];if(t?.状态==='待确认接取'&&!t._接取凭证&&!str(t.剧情接取时间)){t.状态='待接取';delete t._接取申请;}return next;}
  function adoptStoryTasks(data){const next=clone(data),s=next.stat_data;if(!member(s))return {data:next,changed:false};let changed=false;for(const [id,t]of collection(extension(s),'任务'))if(['进行中','待结算'].includes(t.状态)&&!t._接取凭证&&dateValue(t.剧情接取时间,s.世界?.当前时间)!==null){if(!taskAllowed(s,t))continue;try{const reward=validateReward(s,t),p=t._接取申请;if(p&&(p.等级!==str(t.等级)||p.名称!==str(t.名称)||p.奖励贡献!==reward||p.奖励说明!==str(t.奖励说明)||p.身份!==role(s)))continue;t._接取时间=t.剧情接取时间;t._接取凭证=p?clone(p):{等级:str(t.等级),名称:str(t.名称),奖励贡献:reward,奖励说明:str(t.奖励说明),工作档次:str(t.工作档次),身份:role(s)};extension(s).追踪任务=id;changed=true;}catch{}}return {data:next,changed};}
  function settleTask(data,id){const next=clone(data),s=next.stat_data;check(s);const x=extension(s),t=x.任务?.[id];if(!t||t.状态!=='待结算'||t._已结算)return {data:next,changed:false};if(elder(s))throw new Error('请向功德堂核对原委托交接。');if(Object.keys(obj(t.验收节点)).length)throw new Error('分期项目按验收节点逐期核对，请勿结算整笔总赏。');const p=obj(t._接取凭证);if(!str(t._接取时间)||!p.等级||!str(t.完成依据))throw new Error('需补齐接取凭据与实际完成依据。');const g=p.等级.replace(/级任务|级/g,'');if(['地','天'].includes(g)){if(!str(t.奖励记录)||t.奖励已兑现!==true)throw new Error('非贡献奖励尚待实际兑现并记录。');x.成果[id]={名称:p.名称,说明:t.奖励记录,时间:str(s.世界?.当前时间),来源:'任务奖励'};}else{if(!count(p.奖励贡献)||!count(s.主角.宗门贡献+p.奖励贡献))throw new Error('贡献奖励无法保存。');s.主角.宗门贡献+=p.奖励贡献;}t._已结算=true;t.状态='已完成';t.结算时间=str(s.世界?.当前时间);return {data:next,changed:true,label:t.名称,kind:['地','天'].includes(g)?'非贡献奖励':'贡献奖励'};}
  const pills={筑基丹:{价:1500,阶:1},凝金丹:{价:15000,阶:1},化婴丹:{价:80000,阶:1},相生神游丹:{价:500000,阶:2},虚合破元丹:{价:3000000,阶:3},天罡合体丹:{战略:true,阶:3},虚灵丹:{战略:true,阶:6}};
  function pillPolicy(s,name){
    const p=pills[name];if(!p)return null;
    const free=special(s)&&name!=='虚灵丹';
    return {...p,免费:free,资格:name==='虚灵丹'?Boolean(role(s))&&realm(s)>=7:rank(s)>=p.阶||free};
  }
  const openReceipt=r=>['待确认','待核价','已批准'].includes(r?.状态);
  function strategicApproval(p,result){
    if(result.明镜阁审批!==true||!str(result.明镜阁批准人).trim())return '尚待明镜阁审批。';
    if(result.宗主审批!==true||!str(result.宗主批准人).trim())return '尚待宗主审批。';
    if(p.名称==='天罡合体丹'){
      const total=result.长老会议总人数,yes=result.长老会议赞成人数,roster=result.长老会议名册;
      const named=Array.isArray(roster)?new Set(roster.map(n=>str(n).trim()).filter(Boolean)):null;
      if(!Number.isSafeInteger(total)||total<1||!count(yes)||yes>total||yes*2<total||!str(result.长老会议记录).trim())
        return '须按本次有效名册核验至少半数赞成。';
      if((named&&(named.size!==roster.length||named.size!==total))||
        (!named&&(p.战略流程===2||roster!==undefined)&&!str(roster).trim()))
        return '请补齐本次有表决权的长老会议名册，核对表决总人数。';
    }
    return '';
  }
  function strategicStep(s,r){
    const p=obj(r?._凭证),result=obj(r?.结果);
    if(p.类型!=='战略申领'||!openReceipt(r))return null;
    const policy=pillPolicy(s,p.名称),price=policy?.免费?0:result.核定费用;
    if(!policy?.战略||!policy.资格||p.身份!==role(s)||policy.免费!==p.政策?.免费)
      return {state:'资格待重新核对',detail:'宗籍、修为或配给资格已变化。'};
    const refused=strategicApproval(p,result);
    if(refused)return {state:'待审批',detail:refused};
    if(!count(price))return {state:'待核价',detail:'审批已通过，等待核定本次总费用。'};
    if(price>0&&(r._核价确认?.金额!==price||str(r._核价确认?.报价编号)!==str(result.报价编号)))
      return {state:'待确认费用',detail:price<=s.主角.宗门贡献?'确认费用后，再约定实际交付。':'当前宗门贡献不足，补足后可确认。',price,canConfirm:price<=s.主角.宗门贡献};
    const reference=s.世界?.当前时间,now=dateValue(reference);
    const delivered=dateValue(result.交付时间,reference),applied=dateValue(r.申请时间,reference);
    const confirmed=dateValue(r._核价确认?.时间,reference);
    const validDelivery=result.实际交付===true&&!!str(result.交付方式).trim()&&delivered!==null&&now!==null&&
      delivered<=now&&(applied===null||delivered>=applied)&&(price===0||confirmed===null||delivered>=confirmed);
    if(!validDelivery)return {state:'待实际交付',detail:'费用已核对。按剧情办理交付，交接完成后再登记扣发。',price,canDeliver:true};
    if(r.状态!=='已批准')return {state:'待登记交付',detail:'已有交接记录，待执事确认后按凭据结算。',price};
    const live=extension(s).目录?.[p.对象];
    if(p.名称==='虚灵丹'&&!count(live?.库存))return {state:'库存待核对',detail:'请核对目录原条目的实际战略库存。',price};
    if(count(live?.库存)&&live.库存<p.数量)return {state:'库存不足',detail:'实际库存低于申领数量。',price};
    if(!count(s.主角.宗门贡献)||price>s.主角.宗门贡献)return {state:'贡献不足',detail:'结算时贡献不足。',price};
    return {state:'待结算',detail:'实际交付已核验，可以登记扣发。',price,canSettle:true};
  }
  function workshopPrice(s,f,months=1){
    if(!Number.isInteger(months)||months<1||months>120)throw new Error('租借月数须为1至120。');
    if(!count(f?.单价))return {有效:false,说明:'场租报价待核对'};
    const regular=f.场地类型!=='专项设备',free=regular&&special(s);
    const quotaArea=f.免租配额适用!==false&&(f.免租配额适用===true||own(f,'免租剩余月数')||
      /^(?:天(?:工|火|阵)秘苑|洞天推演场)(?:$|[·・\s（(])/.test(str(f.名称).trim()));
    const quota=regular&&quotaArea&&role(s)==='真传弟子';
    if(quota&&!count(f.免租剩余月数))return {有效:false,说明:'真传免租配额待核对'};
    const waived=free?months:quota?Math.min(months,f.免租剩余月数):0,total=f.单价*(months-waived);
    if(!count(total))throw new Error('租借金额超出范围。');
    return {有效:true,总价:total,单价:f.单价,免租月数:waived,配额扣减:quota?waived:0,说明:free?'常规自用免场租':quota?'免租剩余 '+f.免租剩余月数+' 月；本次免 '+waived+' 月':regular?'按月场租':'专项设备另行核价'};
  }
  function quote(s,type,id){const x=extension(s),item=type==='工坊租借'?x.工坊?.[id]:x.目录?.[id];return JSON.stringify({身份:role(s),类型:type,对象:id,目录:item||null,丹药:item?.名称?pillPolicy(s,item.名称):null});}
  function request(data,type,id,options={}){const next=clone(data),s=next.stat_data;check(s);const x=extension(s),rid=options.rid;if(!safe(rid)||own(x.办理,rid))throw new Error('办理编号无效或重复。');if(collection(x,'办理').some(([,r])=>openReceipt(r)&&r._凭证?.类型===type&&r._凭证?.对象===id))throw new Error('已有相同待办申请。');const p={类型:type,对象:id,名称:'',数量:1,总价:0,单价:0,身份:role(s)};
    if(options.expectedQuote!==undefined&&options.expectedQuote!==quote(s,type,id))throw new Error('报价或办理条件已变化，请重新打开详情核对后申请。');
    if(['兑换','借阅','拓印','传承','配给','战略申领'].includes(type)){const offer=obj(x.目录?.[id]);if(!safe(offer.名称)||!permitted(s,offer))throw new Error('目录或当前阅览、申领权限尚未满足。');p.名称=offer.名称;p.分类=str(offer.分类);p.报价=clone(offer);p.数量=Number(options.qty??1);if(!Number.isInteger(p.数量)||p.数量<1||p.数量>99)throw new Error('数量须为1至99。');if(['器物','功法'].includes(p.分类)&&p.数量!==1)throw new Error('器物与功法逐项办理。');const policy=pillPolicy(s,p.名称);if(policy){if(!policy.资格)throw new Error('尚未达到对应丹药申领身份。');p.政策=policy;if(policy.战略&&type!=='战略申领')throw new Error('战略丹药须按战略申领办理。');if(policy.免费&&type!==(policy.战略?'战略申领':'配给'))throw new Error('该身份应走审批配给。');if(!policy.免费&&!policy.战略&&type!=='兑换')throw new Error('应按固定贡献兑换。');if(policy.战略){p.战略流程=2;if(!policy.免费)p.待核价=true;}p.单价=policy.免费?0:policy.价??0;}else{if(!['兑换','借阅','拓印','传承'].includes(type)||offer.方式!==type)throw new Error('目录办理方式已变化。');if(!count(offer.单价))throw new Error('尚未取得明确报价，请先问询。');p.单价=offer.单价;}
      if(type==='借阅'){p.天数=Number(options.days??1);if(!Number.isInteger(p.天数)||p.天数<1||p.天数>366)throw new Error('请核对借阅天数。');if(count(offer.最长天数)&&p.天数>offer.最长天数)throw new Error('超出此卷准许借阅期限。');p.总价=p.单价*(offer.计费单位==='日'?p.天数:1);}else p.总价=p.单价*p.数量;
      if(!count(p.总价))throw new Error('申请金额超出范围。');if(p.总价>s.主角.宗门贡献)throw new Error('宗门贡献不足。');if(count(offer.库存)&&offer.库存<p.数量)throw new Error('当前库存不足。');
    }else if(type==='归还'){const b=x.借阅?.[id];if(!isBorrowed(b))throw new Error('此卷不在借阅中。');p.名称=b.名称;
    }else if(type==='工坊租借'){const f=x.工坊?.[id];if(!f||!permitted(s,f))throw new Error('场地、权限或报价尚待核对。');p.名称=str(f.名称);p.月数=Number(options.months??1);const fee=workshopPrice(s,f,p.月数);if(!fee.有效)throw new Error(fee.说明);p.单价=fee.单价;p.总价=fee.总价;p.免租月数=fee.免租月数;p.配额扣减=fee.配额扣减;p.报价=clone(f);if(p.总价>s.主角.宗门贡献)throw new Error('租借贡献不足。');
    }else throw new Error('不支持的办理类型。');
    x.办理[rid]={编号:rid,状态:'待确认',申请时间:str(s.世界?.当前时间),_凭证:p,说明:'',结果:{}};return {data:next,receipt:x.办理[rid]};
  }
  function grant(s,p,result){const name=str(result.名称||p.名称,150);if(!safe(name)||name!==p.名称)throw new Error('所得名称与申请不一致。');const kind=p.类型==='传承'?'功法':p.分类;let field,value;if(kind==='功法'){if(p.类型!=='传承'||result.已习得!==true||!str(result.类型)||str(result.描述).length<30)throw new Error('实际传承尚未完成或功法结果不完整。');field='功法';value={类型:result.类型,境界:str(result.境界)||'入门',熟练度:0,描述:result.描述};}else if(kind==='器物'){if(!str(result.等级)||!str(result.类型)||str(result.描述).length<30)throw new Error('器物结果不完整。');field='器物';value={等级:result.等级,类型:result.类型,损耗度:0,状态:str(result.状态)||'正常',描述:result.描述};}else{if(!str(result.描述))throw new Error('物资描述尚未补齐。');field='储物袋';value={描述:result.描述,数量:p.数量};}const bag=obj(s.主角[field]);s.主角[field]=bag;if(own(bag,name)){if(field!=='储物袋')throw new Error('已有同名功法或器物，请核对处理方式。');if(!count(bag[name].数量)||!count(bag[name].数量+value.数量))throw new Error('原物品数量无效。');value.数量+=bag[name].数量;}Object.defineProperty(bag,name,{value,writable:true,enumerable:true,configurable:true});}
  function settle(data,rid){const next=clone(data),s=next.stat_data;check(s);const x=extension(s),r=x.办理?.[rid];if(!r||r.状态==='已完成')return {data:next,changed:false};if(r.状态!=='已批准')throw new Error('办理尚未获准。');const p=obj(r._凭证),result=obj(r.结果);if(!p.类型||!count(p.总价))throw new Error('申请凭据缺失。');if(role(s)!==p.身份)throw new Error('身份已变化，请重新核对原申请。');if(p.报价&&!permitted(s,p.报价))throw new Error('当前资格已变化。');let total=p.总价;
    if(p.类型==='战略申领'){
      const step=strategicStep(s,r);
      if(!step?.canSettle)throw new Error(step?.detail||'战略申领尚未办妥。');
      total=step.price;
    }else if(p.政策){
      const policy=pillPolicy(s,p.名称);
      if(!policy?.资格||policy.免费!==p.政策.免费)throw new Error('丹药配给资格已变化。');
      if(policy.免费&&(result.明镜阁审批!==true||!str(result.明镜阁批准人)))throw new Error('明镜阁审批未确认。');
    }
    if(p.政策){
      if(['筑基丹','凝金丹','化婴丹'].includes(p.名称)&&(result.身份核验!==true||result.用途核验!==true||!str(result.登记编号)))throw new Error('须核验身份、破境用途并登记造册。');
      if(p.名称==='相生神游丹'&&!p.政策.免费&&(result.执事审批!==true||!str(result.执事批准人)||result.配额核验!==true))throw new Error('须由功德堂执事核验实绩、用途与配额后批准。');
      if(p.名称==='虚合破元丹'&&(result.宗主批次核定!==true||!str(result.出丹批次)||!str(result.配给名册)||result.明镜阁审批!==true||!str(result.明镜阁批准人)))throw new Error('须补宗主核定出丹批次、配给名册及明镜阁审核。');
    }
    if(!inSect(s)&&p.类型!=='工坊租借'){const reference=s.世界?.当前时间,delivered=dateValue(result.交付时间,reference),now=dateValue(reference),applied=dateValue(r.申请时间,reference);if(result.实际交付!==true||!str(result.交付方式)||delivered===null||now===null||delivered>now||applied!==null&&delivered<applied)throw new Error('宗外办理须有实际交付、交付方式和真实交付时间；仅审批通过不扣款、不发物。');}
    if(!count(total)||total>s.主角.宗门贡献)throw new Error('成交时贡献不足。');const live=x.目录?.[p.对象];if(p.名称==='虚灵丹'&&!count(live?.库存))throw new Error('虚灵丹战略库存尚待核实。');if(!['借阅','归还','工坊租借'].includes(p.类型)&&count(live?.库存)&&live.库存<p.数量)throw new Error('成交时库存不足。');
    if(p.类型==='借阅'){const reference=s.世界?.当前时间,end=dateValue(result.应还时间,reference),now=dateValue(reference);if(end===null||now===null||end<=now)throw new Error('应还时间须晚于当前剧情时间。');x.借阅[rid]={名称:p.名称,起借时间:s.世界.当前时间,应还时间:result.应还时间,层数:p.报价.层数||0,状态:'借阅中',费用:total};}
    else if(p.类型==='归还'){if(!isBorrowed(x.借阅?.[p.对象]))throw new Error('借阅记录已变化。');x.借阅[p.对象].状态='已归还';}
    else if(p.类型==='拓印'){if(result.拓印完成!==true||!str(result.描述))throw new Error('拓印尚未完成。');grant(s,{...p,分类:'材料'},result);if(count(live?.库存))live.库存-=p.数量;}
    else if(p.类型==='工坊租借'){const reference=s.世界?.当前时间,start=dateInfo(result.开始,reference),end=dateValue(result.结束,start||reference);if(start===null||end===null||end<=start.value)throw new Error('工坊租期尚未确认。');const f=x.工坊?.[p.对象];if(!f)throw new Error('工坊记录已变化。');if(p.配额扣减){if(!count(f.免租剩余月数)||f.免租剩余月数<p.配额扣减)throw new Error('免租配额已变化，请核对申请。');f.免租剩余月数-=p.配额扣减;}f.我的租借={办理编号:rid,开始:result.开始,结束:result.结束,状态:'租借中',费用:total,免租月数:p.免租月数||0};}
    else{grant(s,p,result);if(count(live?.库存))live.库存-=p.数量;}
    s.主角.宗门贡献-=total;r.状态='已完成';r.完成时间=str(s.世界?.当前时间);r.实扣贡献=total;return {data:next,changed:true,label:p.名称};
  }
  function confirmPrice(data,id,expected){
    const next=clone(data),s=next.stat_data;check(s);
    const r=extension(s).办理?.[id],step=strategicStep(s,r);
    if(!step?.canConfirm)throw new Error(step?.detail||'费用尚未核定。');
    if(expected!==undefined&&step.price!==expected)throw new Error('核定金额已变，请重新查看报价。');
    r._核价确认={金额:step.price,时间:str(s.世界?.当前时间),报价编号:str(r.结果.报价编号)};
    return next;
  }
  const bronzeArena='临渊台·青铜演法台', ironArena='临渊台·玄铁演法台', debateArena='临渊台·太虚论法台';
  const fixedSchedule=[
    {标题:'万法启岁礼',别名:'启岁礼',地点:'千机广场 · 初符下院',月:[1],首日:1,末日:3,资格:'依当日仪程与场地准入赴礼、绘符或放灯。'},
    {标题:'宗门交流大会',地点:'千机广场 · 接引登记殿',月:[4],首日:1,末日:7,资格:'外宗来宾依当届会务凭证核验参会权限，与同届交流大比共用一证。'},
    {标题:'宗门交流大比',地点:'临渊台',月:[4],首日:8,末日:14,需报名:true,资格:'同届大会闭幕后开赛。外宗来宾沿用当届会务凭证，按赛告核验参赛或观赛权限。'},
    {标题:'机巧百宝集',别名:'百宝集',地点:'玄机坊市',月:null,首日:15,末日:15,资格:'宗门弟子可逛集，设摊依坊市安排。'},
    {标题:'万法结缘大会',别名:'结缘大会',地点:'明镜湖畔',月:[7],首日:7,末日:7,需报名:true,时辰:'七夕入夜开场，当夜结束',资格:'有结缘意向的弟子可报名参选，弟子可按安排观礼。'},
    {标题:'炼气组大比',赛区:'炼气',地点:bronzeArena,月:[1,4,7,10],首日:20,末日:22},
    {标题:'筑基组大比',赛区:'筑基',地点:bronzeArena,月:[3,9],首日:5,末日:9},
    {标题:'金丹组大比',赛区:'金丹',地点:bronzeArena,月:[11],首日:22,末日:26},
    {标题:'元婴组大比',赛区:'元婴',地点:ironArena,月:[5],首日:21,末日:27,隔年:2,余年:0},
    {标题:'化神组真传大比',赛区:'化神',地点:debateArena,月:[9],首日:20,末日:23,隔年:3,余年:0},
    {标题:'炼虚组真传大比',赛区:'炼虚',地点:debateArena,月:[9],首日:25,末日:28,隔年:3,余年:0},
    {标题:'万象试炼塔冲榜赛',别名:'冲榜赛',地点:'万象试炼塔',月:[2,8],首日:23,末日:27,需报名:true,资格:'已登记弟子可按实际修为与分区资格报名。'},
    {标题:'万法辩经大会',别名:'万法大辩经',地点:'万法藏经阁前广场',月:[2,5,8,11],首日:5,末日:7,资格:'宗门弟子与长老可依会场安排登台。'},
    {标题:'天工造物祭',地点:'千机广场',月:[10],首日:13,末日:17,资格:'观礼、参展与评审依当届安排。'},
    {标题:'星轨参天会',地点:'太虚观星台',月:[12],首日:21,末日:22,隔年:3,余年:1,时辰:'21日入夜至22日拂晓',资格:'实际修为达元婴的内门骨干、真传弟子、长老亲传和圣位，依当届参会及通行条件入场。'},
    {标题:'巡天灵狩',地点:'集结地以公告为准',月:[6,12],首日:8,末日:12,需报名:true,时辰:'例行集结与启航，战程依实际进展',资格:'弟子可申请，实际获准后随征。'}
  ];
  const fullYearMonths=Array.from({length:12},(_,i)=>i+1);
  const terminalAgenda=['已完成','已取消','已结束','已归档','失效'];
  const enrolled=e=>e.报名===true||e.报名==='已报名'||e.状态==='已报名';
  function eventKind(record,title=record?.名称||record?.标题||''){
    const type=str(record?.类型),name=str(title);
    const known=[
      ['exchangeMatch',/宗门交流大比|万法宗交流大比|诸宗交流大比/],
      ['exchangeMeeting',/宗门交流大会|万法宗交流大会|诸宗交流大会/],
      ['debate',/万法(?:辩经大会|大辩经)|^辩经大会$/],
      ['newYear',/万法启岁礼|^启岁礼$/],
      ['craftFestival',/天工造物祭|万法造物祭/],
      ['hunt',/巡天灵狩/],['east',/东境争脉/],['festival',/结缘大会/],
      ['tower',/试炼塔冲榜|万象塔冲榜|^冲榜赛$/],
      ['tournament',/门内大比|宗门大比|(?:炼气|筑基|金丹|元婴|化神|炼虚|外门|内门|真传).*大比/]
    ];
    const external=known.slice(0,2).find(([,pattern])=>pattern.test(type)||pattern.test(name));
    return external?.[0]||known.find(([,pattern])=>pattern.test(type))?.[0]||known.find(([,pattern])=>pattern.test(name))?.[0]||'';
  }
  function activityPending(r){
    const open=table=>Object.values(obj(table)).some(e=>['待兑现','待交付','待交接','待验收'].includes(e?.状态));
    return open(r.奖酬)||open(r.待办事项)||open(r.交接事项)||
      (['待分配','待结算'].includes(r.状态)&&r.奖酬已兑现!==true&&r.交接已办结!==true);
  }
  function fixedDefinition(title,record){
    const name=title+' '+str(record.类型);
    if(record.临时===true||/临时|加赛/.test(name+' '+str(record.会期类型)))return null;
    const kind=eventKind(record,title);
    if(kind==='tournament'){
      const groups=fixedSchedule.filter(d=>d.赛区&&str(record.赛区||record.参赛组||name).includes(d.赛区));
      return groups.length===1?groups[0]:null;
    }
    return fixedSchedule.find(d=>!d.赛区&&((kind&&eventKind(null,d.标题)===kind)||name.includes(d.标题)||d.别名&&name.includes(d.别名)))||null;
  }
  function agenda(s,forCalendar=false){
    const x=extension(s),out=[];
    for(const source of ['课业','活动','日程'])for(const [id,e]of collection(x,source)){
      const title=e.标题||e.名称||id;
      const definition=source!=='课业'?fixedDefinition(title,e):null;
      if(!(forCalendar&&definition)&&(terminalAgenda.includes(e.状态)||x.日程标记?.[id]?.状态==='收起'))continue;
      const time=e.开始||e.时间||e.日期||'',related=e.关联课业?'课业:'+e.关联课业:e.关联活动?'活动:'+e.关联活动:source+':'+id;
      const displayName=eventKind(e,title)==='debate'&&title.includes('万法大辩经')?title.replace('万法大辩经','万法辩经大会'):title;
      out.push({id:source+':'+id,编号:id,来源:source,关联:related,标题:displayName,时间:time,地点:e.地点||'',说明:e.说明||'',值:dateValue(time,s.世界?.当前时间),...(forCalendar?{档案:e,会期:definition}:{})});
    }
    for(const [id,b]of collection(x,'借阅'))if(isBorrowed(b))out.push({id:'借阅:'+id,编号:id,来源:'借阅',标题:'归还《'+b.名称+'》',时间:b.应还时间,地点:'万法藏经阁',说明:'借阅到期不自动扣费或判罚。',值:dateValue(b.应还时间,s.世界?.当前时间)});
    for(const [id,f]of collection(x,'工坊'))if(f.我的租借?.状态==='租借中')out.push({id:'工坊:'+id,编号:id,来源:'工坊',标题:(f.名称||id)+'租期',时间:f.我的租借.结束,地点:f.地点||'',说明:'查看租期不自动续费。',值:dateValue(f.我的租借.结束,s.世界?.当前时间)});
    for(const [id,t]of collection(x,'任务'))if(['进行中','待结算'].includes(t.状态))out.push({id:'任务:'+id,编号:id,来源:'任务',标题:t.名称||id,时间:t.截止时间||'',地点:t.地点||'',说明:t.目标||'',值:dateValue(t.截止时间,s.世界?.当前时间)});
    const seen=new Set(),related=new Set();return out.filter(e=>{const key=e.值===null?e.id:[e.标题.replace(/\s+/g,''),e.值,e.地点].join('|');if(seen.has(key)||e.关联&&related.has(e.关联))return false;seen.add(key);if(e.关联)related.add(e.关联);return true;}).sort((a,b)=>(a.值??Infinity)-(b.值??Infinity));
  }
  const dayMinutes=1440;
  const explicitClock=v=>/(?:\d{1,2}(?:点|时|:|：)|[子丑寅卯辰巳午未申酉戌亥]时)/.test(str(v));
  function dayPoint(point){
    const d=new Date(point.ms);
    return calendarPoint(stamp(d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate()),point);
  }
  function fixedOccurrences(rule,point,months=rule.月||fullYearMonths){
    const year=new Date(point.ms).getUTCFullYear();
    if(rule.隔年&&year%rule.隔年!==rule.余年)return [];
    return months.filter(month=>!rule.月||rule.月.includes(month)).map(month=>{
      const start=calendarPoint(stamp(year,month,rule.首日),point);
      const last=calendarPoint(stamp(year,month,rule.末日),point);
      return {id:'固定:'+rule.标题+':'+start.value,标题:rule.标题,地点:rule.地点,来源:'固定会期',会期:rule,
        时间:formatDate(start),开始点:start,结束点:last,值:start.value,止值:last.value+dayMinutes,
        状态:'常规会期',报名:'',说明:''};
    });
  }
  function surroundingOccurrences(rule,point){
    const rows=[];
    for(const offset of [-24,-12,0,12,24]){
      const p=calendarPoint(addMonths(point.ms,offset),point);
      if(p)rows.push(...fixedOccurrences(rule,p));
    }
    return rows;
  }
  const confirmedNotice=e=>e?.公告已确认===true||e?.已确认===true||e?.来源==='正式公告';
  const meetingStates=['进行中','暂停中','待公告','已取消','待结算','已完成'];
  const exchangeMeetings=s=>collection(extension(s),'活动').map(([,e])=>e).filter(e=>
    eventKind(e)==='exchangeMeeting'&&(confirmedNotice(e)||typeof e.闭幕已确认==='boolean'||
      e.已核实结束===true||meetingStates.includes(e.状态)||e.公告状态==='待确认'));
  function exchangeMeetingGate(meetings,point){
    if(!point)return {awaitingClosure:false,needsReview:false};
    const year=new Date(point.ms).getUTCFullYear();
    const sameCalendar=d=>d&&d.calendar===point.calendar;
    const sameEdition=e=>{
      const original=dateInfo(e.原定开始||e.开始,point);
      return sameCalendar(original)&&new Date(original.ms).getUTCFullYear()===year;
    };
    const planned=(value,day)=>{
      const p=dateInfo(value,point);
      return sameCalendar(p)&&dayPoint(p).ms!==stamp(year,4,day);
    };
    const relevant=meetings.filter(sameEdition);
    return {
      awaitingClosure:relevant.some(e=>e.状态!=='已取消'&&!(e.闭幕已确认===true||
        e.闭幕已确认!==false&&(e.已核实结束===true||['待结算','已完成'].includes(e.状态)))),
      needsReview:relevant.some(e=>e.状态==='已取消'||e.公告状态==='待确认'||planned(e.开始,1)||planned(e.结束,7)),
    };
  }
  function exchangePendingReason(gate,entry){
    if(entry&&(terminalAgenda.includes(entry.状态)||entry.已核实结束===true))return '';
    if(gate.awaitingClosure)return '同届交流大会尚未闭幕，大比等候赛告。';
    if(gate.needsReview&&!(confirmedNotice(entry)&&entry.赛告复核===true&&entry.公告状态!=='待确认'&&
      !['待公告','暂停中'].includes(entry.状态)))return '本届交流会务已有变动，大比等候正式赛告复核。';
    return '';
  }
  function exchangeRaceDelay(s,entry){
    const ref=s.世界?.当前时间;
    const point=dateInfo(entry?.原定开始||entry?.开始,ref)||dateInfo(ref);
    return exchangePendingReason(exchangeMeetingGate(exchangeMeetings(s),point),entry);
  }
  function holdRace(item,reason){
    return reason?{...item,状态:'待赛告',说明:reason,到场止值:null}:item;
  }
  function calendarData(s){
    const reference=s.世界?.当前时间,rows=[],undated=[],overrides=new Map();
    const meetings=exchangeMeetings(s),gates=new Map();
    const gateFor=point=>{
      const key=point.calendar+':'+new Date(point.ms).getUTCFullYear();
      if(!gates.has(key))gates.set(key,exchangeMeetingGate(meetings,point));
      return gates.get(key);
    };
    for(const row of agenda(s,true)){
      const entry=obj(row.档案),rule=row.会期;
      const time=row.时间||(entry.状态==='已取消'?str(entry.原定开始):'');
      const start=dateInfo(time,reference);
      if(!start){if(!terminalAgenda.includes(entry.状态))undated.push(row);continue;}
      const declaredEnd=str(entry.结束||entry.结束时间);
      const end=dateInfo(declaredEnd,start);
      const endIsValid=end&&end.value>=start.value;
      const startTimed=explicitClock(time),endTimed=endIsValid&&explicitClock(declaredEnd);
      const needsAttendance=entry.报名!=='已退出'&&(entry.需到场===true||
        entry.需到场!==false&&(enrolled(entry)||entry.到场===true));
      const item={...row,时间:time,值:start.value,开始点:start,结束点:endIsValid?end:null,
        起时明确:startTimed,止时明确:endTimed,状态:str(entry.状态),
        报名:entry.报名==='已退出'?'已退出':enrolled(entry)?'已报名':str(entry.报名),
        止值:endIsValid?Math.max(start.value+1,end.value+(endTimed?0:dayMinutes)):start.value+1,
        到场止值:needsAttendance&&startTimed&&!terminalAgenda.includes(entry.状态)?
          (endTimed?Math.max(start.value+1,end.value):start.value+1):null};
      if(!rule){rows.push(item);continue;}
      const original=dateInfo(entry.原定开始,start);
      const anchor=original||start;
      const months=rule.月||[new Date(anchor.ms).getUTCMonth()+1];
      const nearest=fixedOccurrences(rule,anchor,months).sort((a,b)=>Math.abs(a.值-anchor.value)-Math.abs(b.值-anchor.value))[0];
      const legacyHunt=rule.标题==='巡天灵狩'&&!original&&entry.会期类型!=='例行'&&!row.标题.includes('例行');
      if(!nearest||legacyHunt&&(start.value<nearest.值||start.value>=nearest.止值)){
        rows.push(item);continue;
      }
      const race=rule.标题==='宗门交流大比';
      const priority=(original?2:0)+(row.来源==='活动'?1:0)+(race&&confirmedNotice(entry)?4:0);
      const existing=overrides.get(nearest.id);
      if(!existing||priority>existing.priority){
        item.地点=item.地点||rule.地点;
        item.改期=dayPoint(start).value!==dayPoint(nearest.开始点).value;
        if(!item.改期&&!endIsValid&&rule.末日>rule.首日&&!terminalAgenda.includes(item.状态)){
          item.结束点=nearest.结束点;
          item.止值=nearest.止值;
          item.常规结束=true;
        }
        overrides.set(nearest.id,{item:race?holdRace(item,exchangePendingReason(gateFor(anchor),entry)):item,priority});
      }
    }
    rows.push(...[...overrides.values()].map(v=>v.item));
    return {rows,undated,overrides,gateFor};
  }
  function eventsOnDay(data,point){
    const day=dayPoint(point),month=new Date(day.ms).getUTCMonth()+1;
    const dates=fixedSchedule.flatMap(rule=>fixedOccurrences(rule,day,[month])).filter(row=>!data.overrides.has(row.id)).map(row=>{
      return row.标题==='宗门交流大比'?holdRace(row,exchangePendingReason(data.gateFor(row.开始点))):row;
    });
    return [...data.rows,...dates].filter(row=>row.值<day.value+dayMinutes&&row.止值>day.value)
      .sort((a,b)=>Number(!a.起时明确)-Number(!b.起时明确)||a.值-b.值||a.标题.localeCompare(b.标题,'zh-CN'));
  }
  function dayAgenda(s,ms,reference=s?.世界?.当前时间){
    const point=calendarPoint(ms,reference);
    return point?eventsOnDay(calendarData(s),point):[];
  }
  function nextTournament(s,data=calendarData(s)){
    const now=dateInfo(s.世界?.当前时间),rule=fixedSchedule.find(d=>d.赛区&&realm({主角:{境界:d.赛区}})===realm(s));
    if(!now||!rule||!member(s)||!role(s))return null;
    const records=data.rows.filter(row=>row.会期===rule&&!terminalAgenda.includes(row.状态));
    const next=records.find(row=>row.状态==='进行中'&&row.报名!=='已退出'&&row.值<=now.value)||
      [...records,...surroundingOccurrences(rule,now).filter(row=>!data.overrides.has(row.id))]
        .filter(row=>row.止值>now.value).sort((a,b)=>a.值-b.值)[0];
    return next?{...next,剩余日数:Math.max(0,Math.ceil((next.值-now.value)/dayMinutes))}:null;
  }
  function calendarConflicts(rows,ms,reference){
    const point=calendarPoint(ms,reference),conflicts=[];
    if(!point)return conflicts;
    const start=dayPoint(point).value,end=start+dayMinutes;
    const timed=rows.filter(row=>row.到场止值!=null);
    for(let i=0;i<timed.length;i++)for(const b of timed.slice(i+1)){
      const a=timed[i];
      if(Math.max(start,a.值,b.值)<Math.min(end,a.到场止值,b.到场止值))conflicts.push([a.标题,b.标题]);
    }
    return conflicts;
  }
  function monthKey(point){const d=new Date(point.ms);return (point.era===null?'':point.era+':')+d.getUTCFullYear()+'-'+(d.getUTCMonth()+1);}
  function monthRows(s,key){
    const now=dateInfo(s?.世界?.当前时间);
    if(!now)return null;
    let year=new Date(now.ms).getUTCFullYear(),month=new Date(now.ms).getUTCMonth()+1,meta=now;
    const match=String(key||'').match(/^(?:(\d{1,5}):)?(\d{1,6})-(\d{1,2})$/);
    if(match&&+match[3]>=1&&+match[3]<=12){
      year=+match[2];month=+match[3];
      if(match[1])meta={era:+match[1],calendar:eraName(+match[1])};
    }
    const first=calendarPoint(stamp(year,month,1),meta);
    if(!first)return null;
    const date=new Date(first.ms),grid=first.ms-((date.getUTCDay()+6)%7)*DAY,data=calendarData(s),rows=[];
    for(let i=0;i<42;i++){
      const point=calendarPoint(grid+i*DAY,first);
      if(!point){rows.push({ms:null,day:'',month:0,today:false,events:[],calendar:''});continue;}
      const d=new Date(point.ms);
      rows.push({ms:point.ms,calendar:point.calendar,day:d.getUTCDate(),month:d.getUTCMonth()+1,
        today:point.value<=now.value&&now.value<point.value+dayMinutes,events:eventsOnDay(data,point)});
    }
    return {year,month,era:first.era,calendar:first.calendar,yearLimit:first.era===null?275000:ERA_YEARS,key:monthKey(first),rows,
      undated:data.undated,本组大比:nextTournament(s,data)};
  }
  function shiftMonth(s,key,n){const m=monthRows(s,key);if(!m||!Number.isInteger(n))return key;const p=calendarPoint(addMonths(stamp(m.year,m.month,1),n),m);return p?monthKey(p):m.key;}
  function tournament(s){
    if(!member(s)||!role(s))return null;
    const policies=[null,['炼气','每季度一次',3,bronzeArena],['筑基','每半年一次',6,bronzeArena],['金丹','每年一次',12,bronzeArena],['元婴','每两年一次',24,ironArena],['化神','每三年一次',36,debateArena],['炼虚','每三年一次',36,debateArena]],policy=policies[realm(s)];
    if(!policy)return null;
    const [境界,周期,月数,赛场]=policy,x=extension(s),reference=s.世界?.当前时间,now=dateValue(reference),terminal=['已完成','已取消','已结束','失效','已归档'],candidates=[];
    for(const source of ['活动','日程'])for(const [id,e]of collection(x,source)){
      const title=str(e.名称||e.标题),group=str(e.赛区||e.参赛组),mentioned=['炼气','筑基','金丹','元婴','化神','炼虚'].filter(r=>title.includes(r));
      if(eventKind(e,title)!=='tournament'||terminal.includes(e.状态)||e.状态==='待结算'||e.报名==='已退出'||
        e.已核实结束===true||(group?group.replace(/组$/,'')!==境界:mentioned.length!==1||mentioned[0]!==境界))continue;
      const start=dateValue(e.开始||e.时间,reference);
      const end=dateValue(e.结束,reference);
      if(end!==null&&now!==null&&now>=end+dayMinutes&&e.状态!=='进行中')continue;
      const priority=now!==null&&start!==null&&start<=now&&e.状态==='进行中'?0:start!==null&&(now===null||start>now)?1:2;
      candidates.push({来源:source,编号:id,标题:title,开始:str(e.开始||e.时间),结束:str(e.结束),状态:str(e.状态)||'待核对',报名:e.报名===true||e.报名==='已报名'||e.状态==='已报名'?'已报名':str(e.报名)||'未确认',值:start,优先:priority});
    }
    candidates.sort((a,b)=>a.优先-b.优先||(a.值??Infinity)-(b.值??Infinity)||(a.来源===b.来源?0:a.来源==='活动'?-1:1));
    const 场次=candidates[0]||null,remaining=now!==null&&场次?.值!==null&&场次?.值!==undefined?Math.max(0,Math.ceil((场次.值-now)/1440)):null;
    return {境界,周期,月数,赛场,场次,剩余日数:remaining,可继续:now!==null&&!!场次&&场次.值!==null&&场次.值<=now&&场次.报名==='已报名',可推进:now!==null&&!!场次&&场次.值!==null&&场次.值>now&&场次.报名==='已报名'};
  }
  function tournamentAction(s,kind){
    const info=tournament(s);if(!info)throw new Error('当前实际修为尚无对应的大比赛区。');
    if(!['查看大比','报名备赛','备赛至开赛','继续本届大比'].includes(kind))throw new Error('未知大比操作。');
    if(kind==='备赛至开赛'&&!info.可推进)throw new Error('须先确认本届报名和未来开赛日期，再安排备赛推进。');
    if(kind==='继续本届大比'&&!info.可继续)throw new Error('请先核对本届报名与实际开赛进度。');
    const round=info.场次,context='我按当前实际修为参加万法宗'+info.境界+'组大比（'+info.周期+'）'+(round?'，核对场次「'+round.标题+'」'+(round.开始?'，已记开赛时间为'+round.开始:'，具体会期待核对'):'，本届会期待向执事核对')+'。';
    const request=kind==='查看大比'?'请向临渊台执事查询本组赛期、报名窗口和我的报名状态；沿用既有赛历，首次问询只确认并记录实际公告，不从今日重新起算，不替我报名或推进时间。':kind==='报名备赛'?'我想报名备赛，请先核验本届报名窗口、实际修为与资格，确认报名成功后才记录已报名，并安排训练、法器调校或傀儡准备。报名不提前开赛、不直接改变日期或发放奖励。':kind==='继续本届大比'?'我想进入或继续本届大比，请先核对实际地点、报到资格、当前轮次和赛事是否已结束，再演绎我当前可以选择的一步行动；不自动代打、判定胜负或发奖。':'我选择备赛至开赛。请先核对紧急事件、任务期限与已有约定；如有紧急事件或会被跳过的期限、约定，先说明冲突并停下让我处理或安排。条件允许时，以符合实际资源和原卡修炼规则的闭关、训练及宗门生活叙述推进至本届赛前准备阶段，不越过开赛时刻；不因快进直接赠送修为、突破、名次或奖励。真实修炼按原卡结算，天品小境界达标正常突破；大境界仍需对应丹药、检定和实际选择。真实流逝月份按期间身份及已领记录核对正常月俸，不因安装、查看或重复快进重复发放。若备赛中境界提高，重新核验新赛区及该组赛期，不压制正常突破。';
    return {text:context+request,details:{类型:'门内大比',操作:kind,境界:info.境界,场次:round?.编号||'',来源:round?.来源||'',开始:round?.开始||'',报名:round?.报名||'未确认'}};
  }
  function summary(s){const x=extension(s);return '【万法机关令｜当前实际记录】\n'+JSON.stringify({身份:s?.主角?.宗门,境界:s?.主角?.境界,贡献:s?.主角?.宗门贡献,名籍:x.名籍,入门:x.入门,任务:Object.fromEntries(collection(x,'任务').filter(([,t])=>['待确认接取','进行中','待结算'].includes(t.状态))),办理:Object.fromEntries(collection(x,'办理').filter(([,r])=>['待确认','已批准'].includes(r.状态))),当前研习:Object.fromEntries(collection(x,'研习').slice(0,3)),当前大比:tournament(s),日程:agenda(s).slice(0,12)})+'\n界面申请的扣款、发货和普通任务贡献由脚本一次结算。地天级任务不发贡献；其实际所得由原卡自然剧情记录，脚本只归档已兑现的奖励说明。不要重复修改同笔主角贡献或物品。待核对者仅查既有个人记录；入门、正式宗籍、境界和圣位格局依已确认剧情登记。';}
  function practiceAction(s,kind){if(!['继续修炼','请教师尊','调养恢复','服丹与突破准备','核对近期安排'].includes(kind))throw new Error('未知修行行动。');const p=obj(s.主角),x=extension(s),pillNames=Object.keys(pills).filter(n=>count(p.储物袋?.[n]?.数量)&&p.储物袋[n].数量>0);const requests={继续修炼:'我想继续修炼，请先核对实际境界、当前修为、已有功法、可用场所和后天灵根等效档位；说明本轮适用的耗时与条件，时间和修为按原卡规则结算，不因点开界面增加修为。档位未确认先核验，正常突破不压制。',请教师尊:'我想请教师尊或现有讲师，请按已确认师承和实际境界整理当前疑问，提供适合我当前基础的讲解；未知师承先核对，不虚构拜师或直接学会高阶功法。',调养恢复:'我想调养恢复，请先核对实际伤势、生命灵力神识精血、可用资源与休息条件，说明适用耗时，再按原卡规则演绎恢复，不凭按钮瞬间回满。',服丹与突破准备:'我想核对已有丹药的服用与突破准备。目前机关令识别到实际持有：'+(pillNames.join('、')||'暂无已确认的本宗破境丹药')+'。请先核对实物、修为、适用境界、丹药用途及突破条件，说明风险和准备，不替我直接服药、消耗物品或突破；由我选择后按原卡处理。',核对近期安排:'请根据我的实际身份、境界、师承和地点，一次核对近期少量可参加课业、可接事务及可用设施；仅记录已经确认的安排，未知日期、报价、配额与库存保留待核对，不新增入门奖励或覆盖已有任务。'};return {text:requests[kind],details:{类型:'个人修行',操作:kind,身份:role(s),境界:p.境界||'',师承:x.名籍?.师承||''}};}
  const core={ROOT,own,obj,clone,str,safe,count,extension,inSect,locationScope,roles,member,registration,registrationRecovery,leaseHandoffs,leaseHandoffRequest,requestedLeaseHandoff,role,elder,special,saint,updateAllowed,realm,rank,collection,isBorrowed,blank,seed,check,parseDate,dateInfo,dateValue,formatDate,addMonths,stamp,DAY,monthKey,shiftMonth,bookFloor,permitted,taskGrade,taskAllowed,validateReward,accept,cancelAccept,adoptStoryTasks,settleTask,pills,pillPolicy,strategicStep,openReceipt,workshopPrice,quote,request,settle,confirmPrice,agenda,dayAgenda,monthRows,nextTournament,calendarConflicts,eventKind,exchangeRaceDelay,activityPending,tournament,tournamentAction,practiceAction,summary};
  return Object.assign(core,typeof createWanfaJourneyCore==='function'?createWanfaJourneyCore(core):{});
}

function createWanfaUpdater(C){
  'use strict';
  const ROOT='万法宗',MODES=['body','extra','api'],danger=new Set(['__proto__','prototype','constructor']);
  const fields=new Set([...Object.keys(C.blank()),'后天灵根','追踪任务','圣位晋升','傀儡名册','嫣雨烟往来']);
  function config(value={},fallback='body'){
    return {mode:MODES.includes(value.mode)?value.mode:fallback,url:C.str(value.url).trim(),key:C.str(value.key),model:C.str(value.model).trim(),tokens:Math.max(256,Math.min(16000,Math.floor(Number(value.tokens)||4000))),automatic:value.automatic!==false};
  }
  function validate(value){const s=config(value);if(s.mode==='api'){let url;try{url=new URL(s.url);}catch{throw new Error('请填写完整的 API 地址。');}if(!['https:','http:'].includes(url.protocol)||url.username||url.password)throw new Error('API 地址须为 HTTP 或 HTTPS，密钥请单独填写。');if(!s.model)throw new Error('请填写模型名称。');}return s;}
  const channel=m=>m==='body'?'正文':m==='extra'?'额外解析':'独立API';
  const tagGuidance='思考、logic_check、Analysis、HTML注释及普通说明中提及更新标签时，写作 &lt;UpdateVariable&gt;、&lt;JSONPatch&gt;，不要写出字面标签；只有真正的变量更新区使用实际标签。';
  function instruction(mode,extra){
    const active=mode==='body'?!extra:mode==='extra'?extra:false;
    return (active?'【万法宗更新通道='+channel(mode)+'】本次负责万法宗扩展更新，只改实际发生的扩展字段，保留已接任务与只读凭据。沿用原卡唯一变量区，在 Analysis 保留通道标记；如已有变量区则合并其中，原卡变量仍按原方式更新。格式为：<UpdateVariable><Analysis>万法宗更新通道='+channel(mode)+'</Analysis><JSONPatch>[]</JSONPatch></UpdateVariable>，数组内填写真实变化，无变化用空数组。':'【万法宗更新分工】本次只演绎正文或更新原卡变量，不在 JSONPatch 中更新 /万法宗；万法宗扩展由所选通道另行记录。原卡自己的变量更新照常。')+tagGuidance;
  }
  const unfence=text=>text.trim().replace(/^```(?:json)?\s*|\s*```$/gi,'').trim();
  function closingElement(source,start,name){
    const tags=new RegExp('<(/?)'+name+'\\b[^>]*>','gi');tags.lastIndex=start;let depth=1,match;
    while((match=tags.exec(source))){depth+=match[1]?-1:1;if(!depth)return {start:match.index,end:tags.lastIndex};}
    return null;
  }
  function jsonEnd(source,start){
    let depth=0,quoted=false,escaped=false;
    for(let i=start;i<source.length;i++){
      const ch=source[i];
      if(quoted){if(escaped)escaped=false;else if(ch==='\\')escaped=true;else if(ch==='"')quoted=false;continue;}
      if(ch==='"')quoted=true;
      else if(ch==='['||ch==='{')depth++;
      else if(ch===']'||ch==='}'){if(--depth===0)return i+1;}
      else if(ch==='<'&&/^<\/?(?:UpdateVariable|JSON_?Patch)\b/i.test(source.slice(i)))return i;
    }
    return source.length;
  }
  function cleanSource(text){
    const source=String(text||''),out=[];let i=0,leading=true,expectJson=false;
    while(i<source.length){
      if((leading||expectJson)&&/\s/.test(source[i])){out.push(source[i++]);continue;}
      if(leading||expectJson){
        const fence=/^```(?:json)?\s*/i.exec(source.slice(i));
        if(fence){out.push(fence[0]);i+=fence[0].length;continue;}
        if(source[i]==='['||source[i]==='{'){const end=jsonEnd(source,i);out.push(source.slice(i,end));i=end;leading=false;expectJson=false;continue;}
      }
      if(source.startsWith('<!--',i)){
        const begin=/^<!--\s*begin_of_Subtext_think\s*-->/i.exec(source.slice(i));
        if(begin){const end=/<!--\s*end_of_Subtext_think\s*-->/gi;end.lastIndex=i+begin[0].length;const match=end.exec(source);i=match?match.index+match[0].length:source.length;}
        else{const end=source.indexOf('-->',i+4);i=end<0?source.length:end+3;}
        out.push('\n');continue;
      }
      const hidden=/^<(thinking|reasoning|logic_check)\b[^>]*>/i.exec(source.slice(i));
      if(hidden){
        const close=closingElement(source,i+hidden[0].length,hidden[1]);i=close?close.end:source.length;out.push('\n');continue;
      }
      const patch=/^<JSON_?Patch\b[^>]*>/i.exec(source.slice(i));
      if(patch){out.push(patch[0]);i+=patch[0].length;leading=false;expectJson=true;continue;}
      out.push(source[i++]);leading=false;expectJson=false;
    }
    return out.join('');
  }
  // Match structural tags outside JSON strings. A false opener cannot consume a later real opener.
  function blocks(source){
    const rows=[],stack=[],tags=/<(\/?)(UpdateVariable|JSON_?Patch|Analysis)\b[^>]*>/gi;let match;
    const root=/^\s*(?:```(?:json)?\s*)?([\[{])/i.exec(source);
    if(root)tags.lastIndex=jsonEnd(source,root[0].length-1);
    const finish=(row,end,closed)=>{
      row.end=end;row.closed=closed;row.confirmed=row.analysis||row.patches.some(p=>p.intent)||row.open.some(p=>p.intent);
      if(!closed&&row.confirmed)row.error=new Error('变量更新块缺少结束标签。');
      if(closed||row.confirmed)rows.push(row);
    };
    while((match=tags.exec(source))){
      const closing=!!match[1],name=match[2].toLowerCase().replace('_',''),end=tags.lastIndex;
      if(name==='updatevariable'){
        if(!closing)stack.push({start:match.index,channels:new Set(),analysis:false,patches:[],open:[]});
        else if(stack.length)finish(stack.pop(),end,true);
        continue;
      }
      const row=stack.at(-1);
      if(name==='analysis'&&!closing){
        const found=closingElement(source,end,'Analysis'),body=source.slice(end,found?found.start:source.length);
        if(row){row.analysis=true;for(const t of body.matchAll(/万法宗更新通道\s*=\s*(正文|额外解析|独立API)/g))row.channels.add(t[1]);if(!found)row.error=new Error('Analysis 缺少结束标签。');}
        if(found)tags.lastIndex=found.end;else if(row)tags.lastIndex=source.length;continue;
      }
      if(!row)continue;
      if(name==='jsonpatch'){
        if(!closing){
          const prefix=/^\s*(?:```(?:json)?\s*)?/i.exec(source.slice(end))[0],start=end+prefix.length,intent=source[start]==='['||source[start]==='{';
          row.open.push({start:end,intent});if(intent)tags.lastIndex=jsonEnd(source,start);
        }else if(row.open.length){const patch=row.open.pop();row.patches.push({...patch,raw:source.slice(patch.start,match.index)});}
      }
    }
    for(const row of stack)finish(row,source.length,false);
    return rows.sort((a,b)=>a.start-b.start);
  }
  function parseBlock(row,source){
    if(row.error)throw row.error;
    if(row.channels.size>1)throw new Error('同一变量更新块不能混用多个更新通道。');
    const patches=[];let lastError;
    for(const candidate of row.patches){
      try{const value=JSON.parse(unfence(candidate.raw));if(!Array.isArray(value))throw new Error('变量更新应为 JSONPatch 数组。');patches.push(...value);}catch(error){lastError=error;}
    }
    for(const candidate of row.open){
      if(candidate.intent)lastError=new Error('JSONPatch 缺少结束标签。');
      else if(!row.patches.length)try{JSON.parse(unfence(source.slice(candidate.start,row.end)));}catch(error){lastError=error;}
    }
    // Do not apply the valid half of a damaged real update batch.
    if(lastError)throw lastError;
    return patches;
  }
  function extract(text,mode='api',legacyBody=false){
    if(String(text||'').length>1000000)throw new Error('本次变量回复过长，请缩短后重试。');
    const source=cleanSource(text),found=blocks(source),confirmed=found.filter(b=>b.confirmed),rows=confirmed.length?confirmed:found,tag=channel(mode);
    if(rows.length){
      const tagged=rows.filter(b=>b.channels.has(tag));let selected=tagged;
      if(!selected.length){
        if(mode==='api')selected=rows.filter(b=>!b.channels.size);
        else if(legacyBody&&mode==='body'&&rows.length===1&&!rows[0].channels.size)selected=rows;
        else if(legacyBody&&mode==='extra'&&!rows.at(-1).channels.size)selected=[rows.at(-1)];
      }
      return selected.flatMap(b=>parseBlock(b,source));
    }
    if(mode!=='api')return [];
    const data=JSON.parse(unfence(source));const result=Array.isArray(data)?data:data?.json_patch;if(!Array.isArray(result))throw new Error('独立更新须返回 JSONPatch 数组。');return result;
  }
  function narrative(text){
    const source=cleanSource(text),ranges=blocks(source).filter(b=>b.confirmed);let cursor=0,out='';
    for(const row of ranges){if(row.start<cursor)continue;out+=source.slice(cursor,row.start)+'\n';cursor=row.end;}
    return out+source.slice(cursor);
  }
  function parts(path){if(typeof path!=='string'||!(path==='/'+ROOT||path.startsWith('/'+ROOT+'/')))throw new Error('更新只能写入万法宗扩展自己的字段。');const a=path.slice(1).split('/').map(v=>v.replace(/~1/g,'/').replace(/~0/g,'~'));if(a.some(v=>!v||danger.has(v)||v.startsWith('_')))throw new Error('更新不能改写脚本凭据或使用无效字段。');return a;}
  function safeValue(value){if(value&&typeof value==='object'){for(const [k,v]of Object.entries(value)){if(danger.has(k)||k.startsWith('_'))throw new Error('模型不能新增或重写脚本凭据。');safeValue(v);}}}
  function apply(data,operations,strict=true,lease=null){
    if(!lease&&!C.updateAllowed(data?.stat_data))throw new Error('当前身份不适用万法宗记录。');if(!Array.isArray(operations)||operations.length>200)throw new Error('本次变量操作数量异常。');
    const next=C.clone(data),s=next.stat_data;let count=0;
    for(const o of operations){if(!o||typeof o!=='object')throw new Error('变量操作格式不正确。');if(!(o.path==='/'+ROOT||String(o.path||'').startsWith('/'+ROOT+'/'))){if(strict)throw new Error('独立更新不能改写原卡变量。');continue;}
      const a=parts(o.path);if(a[1]&&!fields.has(a[1]))throw new Error('扩展字段不在协议内。');
      if(o.op==='move'){
        const from=parts(o.from);if(a.length<3||from.length<3||!fields.has(from[1]))throw new Error('只能移动万法宗集合内的记录或字段。');
        if(a.length>from.length&&from.every((v,i)=>a[i]===v))throw new Error('不能将记录移入自己的子节点。');
        let value=s;for(const key of from){if(!value||typeof value!=='object'||!Object.hasOwn(value,key))throw new Error('要移动的来源不存在。');value=value[key];}
        safeValue(value);if(a.length===from.length&&from.every((v,i)=>a[i]===v)){count++;continue;}
        const plan=apply(next,[{op:'remove',path:o.from},{op:'add',path:o.path,value}],true);s[ROOT]=plan.data.stat_data[ROOT];count++;continue;
      }
      if(a.length<3&&a[1]!=='追踪任务'){
        if(!['add','insert'].includes(o.op))throw new Error('集合只能补建，不能整体替换。');safeValue(o.value);if(!o.value||typeof o.value!=='object'||Array.isArray(o.value))throw new Error('集合应为对象。');
        const fill=(target,value)=>{for(const [key,v]of Object.entries(value)){if(!Object.hasOwn(target,key)||target[key]===''||target[key]===null)target[key]=C.clone(v);else if(v&&typeof v==='object'&&!Array.isArray(v)&&target[key]&&typeof target[key]==='object'&&!Array.isArray(target[key]))fill(target[key],v);else if(JSON.stringify(target[key])!==JSON.stringify(v))throw new Error('已有字段请逐项更新，不能整集合覆盖。');}};
        if(a.length===1){for(const key of Object.keys(o.value))if(!fields.has(key))throw new Error('未知扩展集合。');s[ROOT]??={};fill(s[ROOT],o.value);}else{s[ROOT]??={};s[ROOT][a[1]]??={};fill(s[ROOT][a[1]],o.value);}count++;continue;
      }
      let parent=s;for(const key of a.slice(0,-1)){if(!Object.hasOwn(parent,key)||!parent[key]||typeof parent[key]!=='object')throw new Error('更新路径的父级尚未建立，请先逐层添加。');parent=parent[key];}
      const key=a.at(-1),exists=Object.hasOwn(parent,key),array=Array.isArray(parent),index=key==='-'?parent.length:Number(key);if(array&&!(key==='-'||/^\d+$/.test(key)&&index<=parent.length))throw new Error('数组下标无效。');
      if(['add','insert','replace'].includes(o.op)){safeValue(o.value);if(o.value===undefined)throw new Error('更新缺少 value。');if(o.op==='replace'&&!exists)throw new Error('要替换的字段不存在。');if(exists&&parent[key]&&typeof parent[key]==='object'){
        const protectedKeys=Object.keys(parent[key]).filter(k=>k.startsWith('_'));if(protectedKeys.some(k=>JSON.stringify(parent[key][k])!==JSON.stringify(o.value?.[k])))throw new Error('不能用整条替换清除既有脚本凭据，请逐字段更新。');
      }if(array&&o.op!=='replace')parent.splice(index,0,C.clone(o.value));else parent[key]=C.clone(o.value);}
      else if(o.op==='remove'){if(!exists)throw new Error('要移除的字段不存在。');if(parent[key]&&typeof parent[key]==='object'&&Object.keys(parent[key]).some(k=>k.startsWith('_')))throw new Error('不能删除已办理或已接取的完整记录。');if(array)parent.splice(index,1);else delete parent[key];}
      else if(o.op==='delta'){if(!exists||!Number.isFinite(parent[key])||!Number.isFinite(o.value))throw new Error('增量更新需要数字字段。');parent[key]+=o.value;}
      else throw new Error('仅支持 add、insert、replace、remove、delta 与 move 操作。');count++;
    }
    for(const field of ['任务','办理'])for(const [id,old]of C.collection(data.stat_data?.[ROOT],field)){if(old._已结算===true||old.状态==='已完成'){const fresh=s[ROOT]?.[field]?.[id];if(!fresh||fresh.状态!=='已完成')throw new Error('已结算记录不能回退或删除。');}}
    return {data:next,count,changed:JSON.stringify(data.stat_data[ROOT])!==JSON.stringify(s[ROOT])};
  }
  function ownCommand(c){
    let p=String(c?.args?.[0]??'').trim().replace(/^['"`]|['"`]$/g,'');
    if(p===ROOT||p.startsWith(ROOT+'.')||p.startsWith(ROOT+'[')||(p==='/'+ROOT||p.startsWith('/'+ROOT+'/')))return true;
    return !p&&['insert','assign'].includes(c.type)&&String(c.args?.[1]??'').replace(/^['"`]|['"`]$/g,'')===ROOT;
  }
  function registrationOperations(operations,state){
    const keys={名籍:['宗籍状态','正式宗籍','称谓','师承','居所','入门时间','入门方式'],入门:['阶段']};
    const legacy=C.registrationRecovery(state)?C.role(state):'';
    const old=C.obj(C.extension(state).名籍);
    const compatible=(name,key,value)=>keys[name].includes(key)&&typeof value==='string'&&(!legacy||
      (name==='入门'?!C.extension(state).入门?.阶段||C.extension(state).入门.阶段===value:
        key==='正式宗籍'?value===legacy:key==='宗籍状态'?value==='在籍':!old[key]||old[key]===value));
    const allowed=(name,value)=>Object.fromEntries(Object.entries(C.obj(value)).filter(([key,val])=>compatible(name,key,val)));
    return operations.flatMap(op=>{
      if(!['add','insert','replace'].includes(op?.op))return [];
      const [base,root,section,field,...extra]=String(op.path||'').split('/');
      if(base!==''||root!==ROOT||extra.length)return [];
      if(!section){
        const value=Object.fromEntries(Object.keys(keys).filter(key=>Object.hasOwn(C.obj(op.value),key))
          .map(key=>[key,allowed(key,op.value[key])]));
        return [{...op,value}];
      }
      if(!Object.hasOwn(keys,section))return [];
      if(!field)return [{...op,value:allowed(section,op.value)}];
      return compatible(section,field,op.value)?[op]:[];
    });
  }
  function leaseOperations(operations,lease){
    const statuses=['待交接','待结清','已结清'];
    return operations.filter(op=>{
      if(!['add','insert','replace'].includes(op?.op))return false;
      let path;
      try{path=parts(op.path);}catch{return false;}
      const [,section,id,parent,field]=path;
      const shop=lease.shopId&&section==='工坊'&&id===lease.shopId&&parent==='我的租借'&&path.length===5;
      const receipt=lease.receiptId&&section==='办理'&&id===lease.receiptId&&path.length===4;
      if(!shop&&!receipt)return false;
      const key=shop?field:parent;
      if(key===(shop?'状态':'交接状态'))return statuses.includes(op.value);
      if(key==='交接已办结')return op.value===true;
      return ['办结日期','交接说明','归还记录','取回记录','结清说明'].includes(key)&&typeof op.value==='string';
    });
  }
  function applyOnce(data,operations,scope,strict=true,leaseId=''){
    const old=data?.stat_data?.[ROOT]?._更新凭据,seen=old?.楼层===scope&&Array.isArray(old.操作)?old.操作:[],signature=o=>{const t=JSON.stringify(o);let h=2166136261;for(const ch of t){h^=ch.codePointAt(0);h=Math.imul(h,16777619);}return (h>>>0).toString(36);};
    if(!Array.isArray(operations)||operations.length>200)throw new Error('本次变量操作数量异常。');
    const lease=leaseId?C.leaseHandoffs(data?.stat_data).find(row=>row.id===leaseId):null;
    if(leaseId&&!lease)throw new Error('旧租约已办结或原办理编号已变化。');
    const eligible=lease?leaseOperations(operations,lease):operations;
    const wanted=eligible.filter(o=>!seen.includes(signature(o))),plan=apply(data,wanted,strict,lease);
    if(plan.count){plan.data.stat_data[ROOT]._更新凭据={楼层:scope,操作:[...new Set([...seen,...wanted.map(signature)])].slice(-600)};plan.changed=true;}
    return plan;
  }
  function filter(commands){
    if(!Array.isArray(commands))return;
    for(let i=commands.length-1;i>=0;i--)if(ownCommand(commands[i]))commands.splice(i,1);
  }
  function request(settings,s,messages,rules,generationId,selectedState,reroll=false){
    const c=settings.mode==='api'?validate(settings):null;if(!c&&!reroll)throw new Error('当前未选择独立 API。');
    const history=messages.filter(m=>['assistant','user'].includes(m.role)&&!m.is_hidden).slice(-4).map(m=>({role:m.role,content:narrative(m.message).slice(-4000)}));
    const state=selectedState||{世界:s.世界,主角:{姓名:s.主角?.姓名,宗门:s.主角?.宗门,境界:s.主角?.境界,宗门贡献:s.主角?.宗门贡献},万法宗:s[ROOT]};
    const r=typeof rules==='string'?rules:Object.values(rules||{}).filter(v=>typeof v==='string').join('\n');
    return {generation_id:generationId,should_stream:false,max_chat_history:0,...(c?{custom_api:{apiurl:c.url,key:c.key,model:c.model,source:'openai',max_tokens:c.tokens,temperature:0.3}}:{}),ordered_prompts:[{role:'system',content:'你只负责依据已发生剧情维护万法宗扩展资料。输出 JSONPatch 数组；没有变化输出 []。只允许 /万法宗/集合/条目 及其子字段。不能改原卡变量、不能改任何下划线凭据、不能清空集合或已接任务，不推进剧情、不新增未经演绎的交易或奖励。以当前状态为准，只写必要差异。'+(reroll?'这是当前回复的变量重跑。以当前已保存数据为基线，仅补齐或修正本轮有剧情依据的绝对值，不使用 delta，不重新创建已有任务、借阅或办理，不重复结算。':'')+tagGuidance+r},{role:'user',content:'当前状态：'+JSON.stringify(state)+'\n最近剧情：'+JSON.stringify(history)}]};
  }
  return {config,validate,channel,instruction,extract,apply,applyOnce,registrationOperations,ownCommand,filter,request};
}


function createWanfaPuppets(C,pricing){
  'use strict';
  const tiers=['','一阶','二阶','三阶','四阶','五阶','六阶'];
  const ceilings={外门弟子:3,内门弟子:4,真传弟子:6,长老亲传:6,圣子:6,圣女:6,长老:6,大长老:6,宗主:6};
  const uses=['战斗型','伴侣型'];
  const exteriors=['男性','女性'];
  const roles=[
    {name:'强攻',note:'攻坚破防'},
    {name:'控制',note:'束缚扰敌'},
    {name:'防御',note:'挡击掩护'},
    {name:'敏捷',note:'机动侦察'}
  ];
  const bodies=[
    {name:'灵木机体',material:'灵木',note:'轻型结构'},
    {name:'玄铜机架',material:'玄铜',note:'承力骨架'},
    {name:'沉银机架',material:'沉银',note:'精密关节'}
  ];
  const personalities={
    温柔体贴:'留意玩家的情绪和习惯，察觉疲惫时轻声问候。',
    热情开朗:'乐于主动开口，见到新鲜事便与玩家分享。',
    冷静理性:'遇事先理清情况，再给出判断与处理办法。',
    清冷寡言:'平日安静随行，有问简短作答，情绪少外露。',
    率直爽快:'有话直说，把偏好与顾虑表达清楚。',
    俏皮机灵:'擅长接话和打趣，场合严肃时收住玩笑。',
    端方守礼:'讲究称谓、礼数和分寸，相熟后仍以礼相待。'
  };
  const cupSizes=Array.from('ABCDEFG',letter=>letter+'杯');
  const hair={key:'hair',label:'发色',options:['墨黑','棕褐','银白','金色','赤红']};
  const eyes={key:'eyes',label:'瞳色',options:['墨黑','琥珀','碧绿','浅蓝','灰紫','赤红']};
  const personality={key:'personality',label:'性格',options:Object.keys(personalities),multiline:true};
  const dimensions={
    男性:[
      {key:'maleHeight',label:'身高',unit:'cm'},
      {key:'maleLength',label:'阴茎长度',unit:'cm'},
      {key:'maleWidth',label:'阴茎宽度',unit:'cm'}
    ],
    女性:[
      {key:'femaleHeight',label:'身高',unit:'cm'},
      {key:'breastSize',label:'乳房大小',options:cupSizes},
      {key:'vulvaShape',label:'外阴形态'},
      {key:'vaginalLength',label:'阴道长度',unit:'cm'}
    ]
  };
  const hairLengths = ['短发','长发'];
  const addonChoices = ['不启用','启用'];
  const femaleAddonFields = [
    {...dimensions.男性[1], key:'femaleAddonLength'},
    {...dimensions.男性[2], key:'femaleAddonWidth'}
  ];
  function sizingFor(draft){
    const standard = dimensions[draft.exterior] || [];
    return draft.exterior === '女性' && draft.femaleAddon === '启用' ? [...standard, ...femaleAddonFields] : standard;
  }
  const parameters=new Map([hair,eyes,personality,...dimensions.男性,...dimensions.女性,...femaleAddonFields].map(p=>[p.key,p]));
  const closedStates=['已完成','已归档','已取消','已撤销','已中止','失效'];
  const genericNames=['战斗型傀儡','伴侣型傀儡','战斗＋伴侣傀儡','机关傀儡'];
  const text=(value,max)=>C.str(value,max).replace(/[\r\n\t]/g,' ').trim();
  const initial=()=>({uses:['战斗型'],tier:1,name:'',exterior:'',body:bodies[0].name,role:'强攻',
    hairLength:'',femaleAddon:'不启用',parameters:{}});
  const maxTier=s=>Math.max(0,Math.min(C.realm(s),ceilings[C.role(s)]||0));
  const workshop=tier=>tier<=3?'千机下院':tier===4?'千机内苑':'天工秘苑';
  const bodyOptions=draft=>draft.savedBody?[...bodies,draft.savedBody]:bodies;
  const paramState=(draft,p)=>draft.parameters[p.key]||{choice:'',custom:''};
  function centimeterNumber(value){
    const digits=value.normalize('NFKC').trim().replace(/\s*(?:cm|厘米)$/i,'');
    const match=/^(\d+)(?:\.(\d+))?$/.exec(digits);
    if(!match)return '';
    const integer=match[1].replace(/^0+(?=\d)/,'');
    const fraction=(match[2]||'').replace(/0+$/,'');
    return fraction?integer+'.'+fraction:integer==='0'?'':integer;
  }
  const fieldValue=(draft,p)=>{
    const {choice,custom}=paramState(draft,p);
    if(p.unit){
      const value=centimeterNumber(custom);
      return value?value+' '+p.unit:'';
    }
    if(p.options&&choice!=='自定义')return choice;
    return p.multiline?C.str(custom,300).trim():text(custom,80);
  };
  const normalizeType=value=>String(value||'').replaceAll('+','＋');
  function recordUses(r){
    const type=normalizeType(r.类型);
    if(type==='战斗＋伴侣')return [...uses];
    if(uses.includes(type))return [type];
    return uses.filter(u=>u==='战斗型'?r.战斗配置:r.伴侣配置);
  }
  function specialTier(r){
    for(const level of [r?.实际阶位,r?.拟定阶位,r?.阶位,r?.灵智核心?.阶位,r?.核心阶位]){
      const match=/^([七八78])阶?(?=$|[（(·\s])/.exec(String(level??'').trim());
      if(match)return /[七7]/.test(match[1])?'七阶':'八阶';
    }
    const kind=r?.实际规格||r?.规格;
    return kind==='合体级'?'七阶':['大乘级','渡劫级'].includes(kind)?'八阶':'';
  }
  const isUpgrade=r=>Boolean(r&&([r.办理类型,r.类型,r.方向].includes('傀儡升阶')||
    r.成品编号&&/升阶|进阶|跨阶改造/.test([r.名称,r.说明,r.进展].filter(v=>typeof v==='string').join(' '))));
  const isProject=([id,r])=>Boolean(id?.startsWith('傀儡研造-'))||isUpgrade(r)||
    ['战斗型','伴侣型','战斗＋伴侣'].includes(normalizeType(r?.类型))||Boolean(r?.灵智核心)||
    Boolean(specialTier(r)&&[id,r?.名称,r?.方向,r?.类型].some(value=>/傀儡|巨神兵|机关偃术/.test(value||'')));
  const projectClosed=r=>closedStates.includes(r?.状态)||closedStates.includes(r?.阶段);
  function editable(r){
    return Boolean(r&&!isUpgrade(r)&&!specialTier(r)&&!projectClosed(r)&&(r.状态==='待确认'||
      ['待确认','待重核'].includes(r.报价?.状态)));
  }

  function pick(draft,field,value){
    const options={uses,exterior:exteriors,hairLength:hairLengths,femaleAddon:addonChoices,body:bodyOptions(draft).map(b=>b.name),role:roles.map(r=>r.name)};
    if(!Object.hasOwn(options,field)||!options[field].includes(value))return draft;
    if(Array.isArray(draft[field])){
      const previous=draft[field];
      return {...draft,[field]:previous.includes(value)?previous.filter(item=>item!==value):[...previous,value]};
    }
    return draft[field]===value?draft:{...draft,[field]:value};
  }
  function input(draft,field,value){
    if(field==='puppet-name')return value===draft.name?draft:{...draft,name:value};
    if(field==='puppet-tier'){
      const tier=Number(value);
      return Number.isInteger(tier)&&tier>0&&tier<tiers.length&&tier!==draft.tier?{...draft,tier}:draft;
    }
    const match=/^puppet-(choice|custom)-([A-Za-z]+)$/.exec(field);
    const p=parameters.get(match?.[2]);
    if(!p)return draft;
    const property=match[1],previous=paramState(draft,p);
    if(property==='choice'&&value&&value!=='自定义'&&!p.options?.includes(value))return draft;
    if(previous[property]===value)return draft;
    return {...draft,parameters:{...draft.parameters,[p.key]:{...previous,[property]:value}}};
  }
  const knownText=v=>typeof v==='number'&&Number.isFinite(v)?String(v):text(v,300);
  const recordExterior=r=>r?.外形||({男款:'男性',女款:'女性'})[r?.伴侣配置?.款式];
  function draftFrom(record){
    const draft=initial(),battle=C.obj(record.战斗配置),companion=C.obj(record.伴侣配置);
    const setParam=(p,value)=>{
      const cleaned=p.multiline?C.str(value,300).trim():knownText(value);
      if(!cleaned)return;
      if(p.unit){
        draft.parameters[p.key]={choice:'',custom:centimeterNumber(cleaned)};
        return;
      }
      draft.parameters[p.key]=p.options?.includes(cleaned)?{choice:cleaned,custom:''}:{choice:'自定义',custom:cleaned};
    };
    draft.uses=recordUses(record);
    const exterior=recordExterior(record);
    draft.exterior=exteriors.includes(exterior)?exterior:'';
    draft.savedExterior=draft.exterior;
    draft.savedHairLength=knownText(record.发长);
    const name=text(record.名称,36);
    draft.name=record.自定名===true||record.自定名!==false&&!genericNames.includes(name)?name:'';
    const tier=tiers.indexOf(record.拟定阶位);
    if(tier>0)draft.tier=tier;
    else if(C.count(record.拟定阶位)&&record.拟定阶位>0&&record.拟定阶位<tiers.length)draft.tier=record.拟定阶位;
    const chassis=knownText(record.机体?.制式||record.机体);
    if(chassis){
      draft.body=chassis;
      if(!bodies.some(b=>b.name===chassis))draft.savedBody={name:chassis,material:knownText(record.机体?.主材)};
    }
    const role=({'攻袭':'强攻','守护':'防御'})[battle.作战定位]||battle.作战定位;
    draft.role=roles.some(r=>r.name===role)?role:'';
    setParam(hair,record.发色);
    setParam(eyes,record.瞳色);
    setParam(personality,companion.性格);
    if (hairLengths.includes(draft.savedHairLength)) draft.hairLength=draft.savedHairLength;
    if (draft.exterior==='女性' && (companion.阴茎配置==='启用' || !companion.阴茎配置 && femaleAddonFields.some(p=>companion[p.label]))) {
      draft.femaleAddon='启用';
    }
    for(const p of sizingFor(draft))setParam(p,companion[p.label]);
    return draft;
  }

  function nameTaken(s,name,projectId){
    if(!name)return false;
    const x=C.extension(s),current=projectId?x.研造?.[projectId]:null;
    const sameName=r=>text(r.名称)===name&&
      (r.自定名===true||r.自定名!==false&&!genericNames.includes(name));
    const roster=C.collection(x,'傀儡名册').some(([id,r])=>sameName(r)&&
      (!projectId||(id!==current?.成品编号&&r.研造编号!==projectId&&r.原研造编号!==projectId)));
    return roster||C.collection(x,'研造').some(row=>
      row[0]!==projectId&&isProject(row)&&!isUpgrade(row[1])&&!projectClosed(row[1])&&sameName(row[1]));
  }
  function plan(s,draft,id=''){
    const ceiling=maxTier(s),tier=draft.tier,body=bodyOptions(draft).find(item=>item.name===draft.body)||bodies[0];
    const battle=draft.uses.includes('战斗型'),companion=draft.uses.includes('伴侣型');
    const type=battle&&companion?'战斗＋伴侣':battle?'战斗型':companion?'伴侣型':'';
    const name=text(draft.name,36),exterior=draft.exterior;
    const hasExterior=exteriors.includes(exterior);
    const sizing=sizingFor(draft);
    const activeParameters=[hair,eyes,...(companion?[...sizing,personality]:[])];
    const emptyCustom=activeParameters.find(p=>paramState(draft,p).choice==='自定义'&&!fieldValue(draft,p));
    const invalidSize=activeParameters.find(p=>p.unit&&paramState(draft,p).custom.trim()&&!fieldValue(draft,p));
    const issue=!ceiling?'当前宗籍或修为待核对。':
      !Number.isInteger(tier)||tier<1||tier>ceiling?'请重选当前权限内的阶位。':
      !hasExterior?'请选择男性或女性外形。':
      !type?'请至少启用一种用途。':
      battle&&!roles.some(r=>r.name===draft.role)?'请选择作战定位。':
      invalidSize?'请用大于 0 的数字填写'+invalidSize.label+'（'+invalidSize.unit+'）。':
      emptyCustom?'请填写自定义'+emptyCustom.label+'。':
      nameTaken(s,name,id)?'这个自定名已被同一存档的傀儡或在办案卷使用。':'';
    const defaultHair=exterior===draft.savedExterior&&draft.savedHairLength?
      draft.savedHairLength:exterior==='男性'?'短发':exterior==='女性'?'长发':'';
    const hairLength=hasExterior ? draft.hairLength || defaultHair : '';
    const record=C.extension(s).研造?.[id];
    const oldSizes=recordExterior(record)===exterior?C.obj(record?.伴侣配置):{};
    const inherited={};
    const selectedSex=Object.fromEntries([...sizing,personality].map(p=>{
      const saved=p.unit&&!paramState(draft,p).custom.trim()?knownText(oldSizes[p.label]):'';
      if(saved){
        const amount=centimeterNumber(saved);
        inherited[p.label]=amount?amount+' '+p.unit:saved;
      }
      return [p.label,inherited[p.label]||fieldValue(draft,p)];
    }).filter(([,value])=>value));
    const spec={
      名称:name||(type?type+'傀儡':'机关傀儡'),...(name?{自定名:true}:{}),
      外形:exterior,...(hairLength?{发长:hairLength}:{}),
      ...(fieldValue(draft,hair)?{发色:fieldValue(draft,hair)}:{}),
      ...(fieldValue(draft,eyes)?{瞳色:fieldValue(draft,eyes)}:{}),
      类型:type,方向:'机关偃术',用途:[
        battle?draft.role:'',companion?'陪伴与日常协助':''
      ].filter(Boolean).join('、'),
      拟定阶位:tiers[tier],场地:workshop(tier),
      机体:{制式:body.name,主材:body.material},灵智核心:{阶位:tiers[tier],名称:tiers[tier]+'灵智核心'},
      ...(battle?{战斗配置:{作战定位:draft.role}}:{}),
      ...(companion?{伴侣配置:{
        ...(exterior==='女性'?{阴茎配置:draft.femaleAddon}:{}),
        ...selectedSex}}:{})
    };
    return {ceiling,issue,spec,inherited};
  }

  const fees=[
    ['共用机体与核心','共用费用'],['战斗配置费','战斗配置费'],['伴侣配置费','伴侣配置费'],['代工','代工'],['场租','场租']
  ];
  function money(value){
    const amount=typeof value==='string'&&/^\d+$/.test(value.trim())?Number(value):value;
    return C.count(amount)?amount:null;
  }
  function costKey(spec){
    return JSON.stringify([spec.外形,spec.发色,spec.瞳色,spec.发长,spec.类型,spec.拟定阶位,spec.机体,
      spec.战斗配置?.作战定位,spec.伴侣配置]);
  }
  function feeLines(values,active){
    return fees.filter(([,key])=>key!=='战斗配置费'&&key!=='伴侣配置费'||
      active.includes(key==='战斗配置费'?'战斗型':'伴侣型')).map(([label,key])=>[label,money(values[key])]);
  }
  function recordedQuote(record,active=recordUses(record)){
    const values=C.obj(record.报价);
    return {lines:feeLines(values,active),total:money(values.核定总价),status:text(values.状态,16)};
  }
  function estimate(spec,active,record,stale){
    if(!active.length)return {lines:[],total:null,note:'选择用途后估价'};
    const base=pricing?.tiers?.[spec.拟定阶位],markup=pricing?.markups?.[spec.机体.制式];
    if(!base||!C.count(markup))return {lines:[],total:null,note:'机体或阶位待工坊核价'};
    const site=C.str(record?.场地).trim();
    const sameSite=!site||site.split(/[·・]/).map(part=>part.trim()).includes(spec.场地);
    const rent=!stale&&sameSite?money(record?.报价?.场租):null;
    const lines=feeLines({...base,共用费用:base.共用费用+Math.round(base.共用费用*markup/100),场租:rent},active);
    const total=money(lines.reduce((sum,[,amount])=>sum+(amount??0),0));
    return {lines,total,rentPending:rent===null};
  }
  function budget(s,total){
    const balance=money(s.主角?.宗门贡献);
    const difference=total===null||balance===null?null:balance-total;
    return {balance,difference,canConfirm:total===0||difference!==null&&difference>=0};
  }
  function quote(s,draft,id,configuration=plan(s,draft,id)){
    const record=id?C.extension(s).研造?.[id]:null;
    const reported=recordedQuote(record||{},draft.uses);
    const changing=record&&editable(record)&&costKey(configuration.spec)!==costKey(plan(s,draftFrom(record),id).spec);
    const stale=changing||reported.status==='待重核';
    const ready=reported.total!==null&&['待确认','已确认'].includes(reported.status)&&!stale;
    const status=stale?'待重核':ready?(reported.status==='已确认'?'报价已确认':'报价待确认'):'待工坊核价';
    const locked=Boolean(record&&!editable(record));
    const mode=locked?'record':ready?(reported.status==='已确认'?'wait':'confirm'):record?'requote':'ask';
    const display=ready?reported:estimate(configuration.spec,draft.uses,record,stale);
    const stamp=mode==='confirm'?JSON.stringify([reported.status,reported.total,reported.lines,record.场地??'',costKey(configuration.spec)]):'';
    return {...display,...budget(s,display.total),estimated:!ready,status,mode,stamp};
  }
  const encode=value=>JSON.stringify(value).replaceAll('<','\\u003c').replaceAll('>','\\u003e');
  function action(s,draft,id,requested,stamp){
    const configuration=plan(s,draft,id);
    if(configuration.issue)throw Error(configuration.issue);
    const {spec}=configuration,offer=quote(s,draft,id,configuration);
    if(requested!==offer.mode||!['ask','requote','confirm'].includes(requested)||
      requested==='confirm'&&(!stamp||offer.stamp!==stamp)){
      throw Error('方案或报价已变化，请重新核对。');
    }
    if(requested==='confirm'&&!offer.canConfirm){
      throw Error(offer.balance===null?'当前贡献余额待核对。':
        '当前贡献不足，还差 '+(-offer.difference).toLocaleString('en-US')+' 贡献。');
    }
    const opening=requested==='confirm'?'我确认万法宗傀儡报价，研造编号「'+id+'」，当次总价为 '+offer.total+' 点贡献。':
      requested==='requote'?'我提交调整后的傀儡定制方案，请沿用研造编号「'+id+'」重新核价。':
      '我向万法机关傀儡堂提出傀儡定制委托，研造编号「'+id+'」。';
    const update=requested==='confirm'?
      '\n请核对原案卷的有效报价与当前贡献余额，正式受理后沿原编号立项。实际缴付前再次核验余额，余额不足则暂缓缴付。':
      '\n请按实际情况核对图谱、同阶灵智核心、材料、场地和分项费用。实际出具报价后，在原编号的研造案卷登记阶段「核验」、状态「待确认」及报价对象，报价对象使用状态、共用费用、战斗配置费、伴侣配置费、代工、场租、核定总价等字段，等待我确认。';
    const estimateNote=offer.estimated&&offer.total!==null?'\n机关令'+(offer.rentPending?'基础估价':'预计合计')+'为 '+offer.total+
      ' 点贡献'+(offer.rentPending?'，场租待核定':'')+'，请按工坊实际结果另行核价。':'';
    const fitting=spec.战斗配置?'\n请按所选作战定位与图谱核验战斗装配。':'';
    const kept=spec.伴侣配置?Object.keys(configuration.inherited):[];
    return {
      text:opening+'\n本次选定的方案：'+encode(spec)+estimateNote+update+fitting+
        '\n配件按工坊实际装配登记，已有案卷沿用仍适用的已核验配件记录。'+
        (kept.length?'\n以下尺寸沿用原案卷记录：'+kept.join('、')+'。':'')+
        '\n询价和确认报价均不扣发。实际验收后沿用名称与参数，只在万法宗傀儡名册登记成品。',
      details:{类型:'傀儡定制',操作:requested==='confirm'?'确认报价':requested==='requote'?'重新核价':'核对委托',来源:'研造',编号:id}
    };
  }
  function owns(s,record){
    if(!record||specialTier(record)||['已转让','已售出','已报废'].includes(record.状态))return false;
    const owner=record.所属??record.所有者??record.主人??record.归属;
    const name=text(typeof owner==='object'?owner?.姓名??owner?.名称:owner,100).replace(/\s*[（(](?:私人|私有|玩家|主角)[）)]$/,'');
    const player=text(s.主角?.姓名,100);
    return Boolean(name&&(['主角','玩家','本人','玩家私有','主角私有','玩家本人'].includes(name)||name===player));
  }
  function tierOf(value){
    const label=String(value??'').normalize('NFKC').trim();
    const match=/^([一二三四五六1-6])(?:阶(?=$|[（(·\s])|$)/.exec(label);
    if(!match)return 0;
    return Number(match[1])||tiers.indexOf(match[1]+'阶');
  }
  function upgrade(s,recordId,selected){
    const x=C.extension(s),record=x.傀儡名册?.[recordId];
    if(!C.safe(recordId)||!owns(s,record))return {issue:'当前名册未确认你拥有这具傀儡。'};
    const current=tierOf(record.实际阶位??record.阶位),ceiling=maxTier(s);
    const project=C.collection(x,'研造').find(([,r])=>r.成品编号===recordId&&isUpgrade(r)&&!projectClosed(r));
    const [projectId='',work]=project||[];
    let issue='';
    if(!current)issue='当前阶位待核对。';
    else if(!ceiling)issue='当前宗籍或修为待核对。';
    else if(!work&&/毁废|毁坏|损毁|报废|在修|维修中|返修|待交付/.test(String(record.机体状态||record.状态||'')))issue='当前机体状态需要先由工坊核对。';
    else if(!work&&ceiling<=current)issue=current===6?'已达私人傀儡最高阶位。':'已达当前宗籍与修为的持有上限。';
    const options=issue||!current?[]:tiers.slice(current+1,ceiling+1);
    const target=work?tierOf(work.拟定阶位??work.目标阶位):current<ceiling&&options.includes(tiers[selected])?selected:current+1;
    const place=target>0&&target<tiers.length?workshop(target):'';
    const status=text(work?.报价?.状态,20);
    const total=status==='待重核'?null:money(work?.报价?.核定总价);
    const validTarget=target>current&&target<=ceiling;
    const confirm=Boolean(work&&validTarget&&status==='待确认'&&total!==null);
    const mode=work?(confirm?'confirm':validTarget&&status==='待重核'?'requote':'continue'):'ask';
    const note=work&&!validTarget&&work.阶段!=='待交付'?'请先核对原案卷目标阶位及当前资格。':'';
    const stamp=work?JSON.stringify([projectId,current,target,status,total,work.状态,work.阶段,work.进展,work.报价]):'';
    return {record,current,options,target,place,projectId,work,mode,stamp,total,...budget(s,total),issue,note};
  }
  function upgradeAction(s,recordId,selected,newId,mode,stamp){
    const offer=upgrade(s,recordId,selected);
    if(offer.issue)throw Error(offer.issue);
    if(mode!==offer.mode||offer.stamp!==stamp||!offer.work&&!offer.options.includes(tiers[selected])){
      throw Error('升阶案卷或报价已变化，请重新核对。');
    }
    if(mode==='confirm'&&!offer.canConfirm)throw Error(offer.balance===null?'当前贡献余额待核对。':
      '当前贡献不足，还差 '+(-offer.difference).toLocaleString('en-US')+' 贡献。');
    const projectId=offer.projectId||newId;
    const verb={ask:'询价',confirm:'确认报价',requote:'重新核价',continue:'继续办理'}[mode];
    const opening='我想办理万法宗傀儡升阶，成品编号「'+recordId+'」，名称「'+
      (text(offer.record.名称,100)||recordId)+'」，本次研造编号「'+projectId+'」。';
    const target='目标为'+tiers[offer.target]+'，拟到'+offer.place+'办理。';
    const request={
      ask:target+'请核验权属、宗籍、修为、核心、可复用部件与工坊准入，分列材料、改造和试机工费及场租，并列出旧件返还或鉴定折抵的选择，待我确认。实际出具报价时，在本次研造案卷记办理类型为「傀儡升阶」、成品编号、拟定阶位、场地、核价清单及报价状态「待确认」。',
      confirm:'我确认当前核定总价 '+offer.total+' 点贡献。请沿本次案卷核对报价与旧件处置；如仍有待确认的旧件处置，请先问我。核实余额且工坊实际受理后再开工，实际缴付前复核余额。',
      requote:'请沿本次案卷核对变动并重新核价，列明工料、试机费、适用场租和旧件处置，待我确认。',
      continue:'请沿本次案卷核对工坊当前阶段、目标阶位和当前资格，按实处理核价、受理、缴付、在修、试机、验收或交付，保留尚待我确认的事项。'
    };
    return {text:opening+'\n'+request[mode]+
      '\n询价和确认报价不扣发费用。换核以灵纹记录承接已确认的设定，按新机体试机，持续授权由我复核。验收合格后才更新原成品的整机和核心阶位，沿用原名称、成品编号及权属。',
      details:{类型:'傀儡升阶',操作:verb,来源:'研造',编号:projectId,成品编号:recordId}};
  }
  return {tiers,uses,exteriors,roles,bodies,bodyOptions,personalities,dimensions,hairLengths,addonChoices,femaleAddonFields,
    hair,eyes,personality,paramState,fieldValue,initial,pick,input,plan,action,isProject,isUpgrade,specialTier,editable,draftFrom,quote,recordedQuote,
    owns,upgrade,upgradeAction};
}

function createWanfaPuppetView(C,P,V){
  'use strict';
  const {E,icon,button,link,section,group}=V;
  const moneyLabel=amount=>amount===null?'待核价':amount.toLocaleString('en-US')+' 贡献';
  function entry(){
    return '<section class="puppet-entry"><span class="puppet-entry-icon" aria-hidden="true">'+icon('work')+
      '</span><div><h3>傀儡定制</h3><p>拟定机体、外形与用途配置。</p></div>'+
      button('进入定制','puppet-open',{},true)+'</section>';
  }
  function options(label,field,items,selected,compact=false){
    const controls=items.map(item=>{
      const {name,note}=typeof item==='string'?{name:item}:item;
      const active=Array.isArray(selected)?selected.includes(name):selected===name;
      return '<button type="button" data-action="puppet-pick" data-field-key="'+E(field)+'" data-value="'+E(name)+
        '" class="puppet-option" aria-pressed="'+active+'"><span class="puppet-indicator" aria-hidden="true"></span>'+
        '<span><strong>'+E(name)+'</strong>'+(note?'<small>'+E(note)+'</small>':'')+'</span></button>';
    }).join('');
    return '<fieldset class="puppet-group" data-wf-key="puppet-group-'+E(field)+'"><legend>'+E(label)+
      '</legend><div class="puppet-options'+(compact?' compact':'')+'">'+controls+'</div></fieldset>';
  }
  function parameter(p,draft,inherited){
    const {choice,custom}=P.paramState(draft,p),help=p.multiline?P.personalities[choice]||'':'';
    if(p.unit){
      const invalid=custom.trim()&&!P.fieldValue(draft,p);
      const note=invalid?'请输入大于 0 的数字':inherited?'沿用原案卷「'+inherited+'」':'';
      return '<label>'+E(p.label)+'（'+E(p.unit)+'）<input data-field="puppet-custom-'+E(p.key)+
        '" inputmode="decimal" maxlength="16" value="'+E(custom)+'" placeholder="输入数字" autocomplete="off"'+
        (invalid?' aria-invalid="true"':'')+'>'+(note?'<small>'+E(note)+'</small>':'')+'</label>';
    }
    const select=p.options?'<label>'+E(p.label)+'<select data-field="puppet-choice-'+E(p.key)+'">'+
      '<option value="">'+(p.multiline?'留空':'未指定')+'</option>'+
      [...p.options,'自定义'].map(value=>'<option'+(value===choice?' selected':'')+'>'+E(value)+'</option>').join('')+
      '</select>'+(help?'<small>'+E(help)+'</small>':'')+'</label>':'';
    const customField=p.options?'自定义'+p.label:p.label;
    const manual=!p.options||choice==='自定义'?
      '<label>'+E(customField)+(p.multiline?'<textarea data-field="puppet-custom-'+E(p.key)+
        '" rows="2" maxlength="300" placeholder="写一段简短的性格描述">'+E(custom)+'</textarea>':
        '<input data-field="puppet-custom-'+E(p.key)+'" maxlength="80" value="'+E(custom)+
        '" placeholder="填写'+E(p.label)+'" autocomplete="off">')+'</label>':'';
    return select+manual;
  }
  const sharedRows=spec=>[
    ['外形',spec.外形],['发色',spec.发色],['瞳色',spec.瞳色],['发长',spec.发长],
    ['阶位',spec.拟定阶位],['机体',spec.机体.制式],['灵智核心',spec.灵智核心.名称]
  ].filter(([,value])=>value);
  function battleRows(spec){
    const config=spec.战斗配置;
    return config?[['作战定位',config.作战定位||'待选择']]:[];
  }
  function companionRows(spec){
    return Object.entries(spec.伴侣配置||{});
  }
  function summaryRows(rows){
    return '<dl class="puppet-spec">'+rows.map(([label,value])=>
      '<div><dt>'+E(label)+'</dt><dd>'+E(value)+'</dd></div>').join('')+'</dl>';
  }
  const totalLabel=offer=>offer.estimated?(offer.rentPending?'基础估价':'预计合计'):'核定总价';
  function budgetText(offer){
    if(offer.difference===null)return offer.total===null?'':'贡献余额待核对';
    const {difference,rentPending}=offer;
    if(difference<0)return (rentPending?'至少还差 ':'还差 ')+moneyLabel(-difference);
    if(rentPending)return '可覆盖基础估价';
    return difference===0?'余额刚好够':'预计缴付后余 '+moneyLabel(difference);
  }
  function quickPrice(offer){
    if(offer.total===null||offer.mode==='record')return '';
    const detail=budgetText(offer);
    return '<div class="puppet-quick-price" data-wf-key="傀儡即时估价" role="status"><div><span>'+E(totalLabel(offer))+
      '</span><strong>'+E(moneyLabel(offer.total))+'</strong>'+(offer.rentPending?'<small>场租待核定</small>':'')+
      '</div><div><span>当前贡献</span><strong>'+E(offer.balance===null?'待核对':moneyLabel(offer.balance))+'</strong>'+
      (detail?'<small class="'+(offer.difference<0?'puppet-shortfall':'')+'">'+E(detail)+'</small>':'')+'</div></div>';
  }
  function feePanel(offer){
    const {status,estimated,balance}=offer,detail=balance===undefined?'':budgetText(offer);
    return '<div class="puppet-materials puppet-fees" data-feedback-zone="price"><header class="puppet-fee-head"><h4>'+
      (estimated?'实时估价':'工坊报价')+'</h4>'+
      (status?'<span class="puppet-fee-status" role="status">'+E(status)+'</span>':'')+'</header>'+
      (offer.lines.length?summaryRows(offer.lines.map(([label,value])=>[label,
        label==='场租'&&offer.rentPending?'待核定':moneyLabel(value)])):'')+
      (offer.note?'<p class="puppet-fee-note">'+E(offer.note)+'</p>':
        '<div class="puppet-total"><span>'+E(totalLabel(offer))+'</span><strong>'+E(moneyLabel(offer.total))+'</strong></div>')+
      (balance===undefined?'':'<div class="puppet-wallet"><span>当前贡献</span><strong>'+E(balance===null?'待核对':moneyLabel(balance))+'</strong></div>')+
      (detail?'<p class="puppet-budget-status'+(offer.difference<0?' puppet-shortfall':'')+'" role="status">'+E(detail)+'</p>':'')+'</div>';
  }
  function bench(s,draft,id){
    const configuration=P.plan(s,draft,id),{spec,ceiling,issue,inherited}=configuration,offer=P.quote(s,draft,id,configuration);
    const canRestore=P.editable(C.extension(s).研造?.[id]);
    const tierOptions=P.tiers.slice(1).map((tier,i)=>'<option value="'+(i+1)+'"'+
      (i+1===draft.tier?' selected':'')+(i+1>ceiling?' disabled':'')+'>'+tier+'</option>').join('');
    const battle=spec.战斗配置?'<section class="puppet-config-section" data-wf-key="puppet-battle"><h3>战斗配置</h3>'+
      options('作战定位（单选）','role',P.roles,draft.role)+'</section>':'';
    const addon=draft.exterior==='女性'?
      options('阴茎定制（可选）','femaleAddon',P.addonChoices,draft.femaleAddon,true)+
      (draft.femaleAddon==='启用'?'<div class="puppet-fields" data-wf-key="puppet-female-addon">'+
        P.femaleAddonFields.map(p=>parameter(p,draft,inherited[p.label])).join('')+'</div>':''):'';
    const companion=spec.伴侣配置?'<section class="puppet-config-section" data-wf-key="puppet-companion"><h3>伴侣配置</h3>'+
      (P.dimensions[draft.exterior]?'<div class="puppet-fields">'+P.dimensions[draft.exterior].map(p=>parameter(p,draft,inherited[p.label])).join('')+'</div>':
        '<p class="puppet-hint">选择外形后显示相应尺寸。</p>')+
      addon+'<div class="puppet-fields puppet-personality">'+parameter(P.personality,draft)+'</div></section>':'';
    const battleSummary=battleRows(spec),companionSummary=companionRows(spec);
    const chooseTypes=[{name:'战斗型',note:'四种作战定位'},{name:'伴侣型',note:'身体参数与性格'}];
    return '<section class="puppet-workbench" aria-labelledby="puppet-title"><header class="puppet-heading"><div>'+
      link('返回百工','puppet-back')+'<h2 id="puppet-title" tabindex="-1">傀儡定制</h2></div>'+
      '<span class="puppet-atelier">机关傀儡堂</span></header>'+quickPrice(offer)+
      '<div class="puppet-bench-grid"><section class="puppet-config" aria-label="定制参数">'+
      '<section class="puppet-config-section" data-wf-key="puppet-shared"><h3>共用配置</h3>'+
      '<div class="puppet-fields"><label>傀儡名称<input data-field="puppet-name" maxlength="36" value="'+E(draft.name)+
      '" placeholder="可自定义" autocomplete="off"></label>'+
      '<label>拟定阶位<select data-field="puppet-tier">'+tierOptions+'</select><small>'+
      E(ceiling?'当前可定制至'+P.tiers[ceiling]:'宗籍与修为待核对')+'</small></label></div>'+
      options('外形','exterior',P.exteriors,draft.exterior,true)+
      '<div class="puppet-fields">'+parameter(P.hair,draft)+parameter(P.eyes,draft)+'</div>'+
      options('发长','hairLength',P.hairLengths,draft.hairLength||spec.发长,true)+'<div class="puppet-readouts">'+
      '<span>灵智核心 <b>'+E(spec.灵智核心.名称)+'</b></span></div>'+
      options('机体','body',P.bodyOptions(draft),draft.body)+'</section>'+
      '<section class="puppet-config-section" data-wf-key="puppet-uses">'+
      options('用途（可同时启用）','uses',chooseTypes,draft.uses)+'</section>'+battle+companion+'</section>'+
      '<aside class="puppet-plan" aria-label="当前方案"><div class="puppet-plan-head"><div><p>当前方案</p><h3>'+
      E(spec.名称)+'</h3></div><span class="puppet-tier">'+E(spec.类型||'用途待选')+'</span></div>'+
      feePanel(offer)+summaryRows(sharedRows(spec))+
      (battleSummary.length?'<div class="puppet-materials"><h4>战斗配置</h4>'+summaryRows(battleSummary)+'</div>':'')+
      (companionSummary.length?'<div class="puppet-materials"><h4>伴侣配置</h4>'+summaryRows(companionSummary)+'</div>':'')+
      '<div class="puppet-materials"><h4>研造条件</h4>'+summaryRows([['拟用工坊',spec.场地],['拟用主材',spec.机体.主材]])+'</div>'+
      (issue?'<p class="puppet-hint" role="status">'+E(issue)+'</p>':'')+
      '<div class="puppet-actions">'+(offer.mode==='record'?button('查看案卷','record',{collection:'研造',id},true):
        button('核对方案','puppet-review',{},true,Boolean(issue)))+
      link(canRestore?'恢复案卷配置':'重置配置','puppet-reset')+(id?link('新建方案','puppet-new'):'')+'</div></aside></div></section>';
  }
  function review(s,draft,id){
    const configuration=P.plan(s,draft,id),{spec,issue}=configuration,offer=P.quote(s,draft,id,configuration);
    const battle=battleRows(spec),companion=companionRows(spec);
    const draftLabels={ask:'拟写询价',requote:'拟写重新核价',confirm:'拟写确认报价'};
    const action=draftLabels[offer.mode]?button(draftLabels[offer.mode],'puppet-submit',{mode:offer.mode,quote:offer.stamp},
      true,Boolean(issue)||offer.mode==='confirm'&&!offer.canConfirm):'';
    const materials=offer.mode==='confirm'&&offer.difference<0?button('问询自备材料抵扣','ask',{
      text:'我想为傀儡定制案卷「'+id+'」按自备材料重新询价。请核对我实际已有的灵材、可抵扣范围和场租，沿原编号登记实际核价结果，等我确认。'
    }):'';
    return group('共用配置',[['名称',spec.名称],['用途',spec.类型],...sharedRows(spec)])+
      (battle.length?group('战斗配置',battle):'')+(companion.length?group('伴侣配置',companion):'')+
      group('工坊核对',[['拟用工坊',spec.场地],['拟用主材',spec.机体.主材],['核验事项','图谱、备料、排期']])+
      feePanel(offer)+(issue?'<p class="puppet-hint" role="status">'+E(issue)+'</p>':'')+
      (offer.mode==='wait'?'<p class="puppet-hint">报价已确认，待工坊正式受理。</p>':'')+
      '<div class="dialog-actions">'+action+materials+button('返回配置','close-dialog')+'</div>';
  }
  const specialKeys=['专项经费','核准预算','已核准预算','获拨物资','实际支出'];
  function specialDetails(record,tier){
    const account=C.obj(record.专项经费),approved=account.核准预算??account.已核准预算??record.核准预算??record.已核准预算;
    const shown=value=>C.count(value)?value.toLocaleString('en-US'):value;
    const profile=tier==='七阶'?'合体级':[record.实际规格,record.规格].find(x=>['大乘级','渡劫级'].includes(x));
    return group('宗门专项经费',[
      ['阶位与规格',[tier,profile].filter(Boolean).join(' · ')],
      ['已核准预算',shown(approved)??'待核准'],
      ['获拨物资',account.获拨物资??record.获拨物资??'待登记'],
      ['实际支出',shown(account.实际支出??record.实际支出)??'待登记'],
      ...Object.entries(account).filter(([key])=>!key.startsWith('_')&&!specialKeys.includes(key))
    ]);
  }
  function projectDetails(s,record,id){
    const tier=P.specialTier(record);
    if(tier)return specialDetails(record,tier);
    if(P.isUpgrade(record)){
      const {status,total}=P.recordedQuote(record);
      return group('升阶案卷',[['成品编号',record.成品编号],['当前核价',status==='待重核'?'待重新核价':moneyLabel(total)]]);
    }
    if(P.editable(record))return feePanel(P.quote(s,P.draftFrom(record),id))+
      '<div class="dialog-actions">'+button('打开定制方案','puppet-edit',{id},true)+'</div>';
    const report=P.recordedQuote(record);
    if(!report.status&&report.total===null)return '';
    const display={...report,status:report.status==='待确认'?'报价待确认':
      report.status==='已确认'?'报价已确认':report.status||'待工坊核价'};
    if(report.status==='待重核'){
      display.total=null;
      display.lines=report.lines.map(([label])=>[label,null]);
    }
    return feePanel(display);
  }
  function roster(s){
    const records=C.collection(C.extension(s),'傀儡名册');
    if(!records.length)return '';
    return '<section class="puppet-roster">'+section('傀儡名册','scroll')+'<div class="two-col">'+records.map(([id,r])=>
      '<article class="panel" data-wf-key="puppet-'+E(id)+'">'+
      '<div class="small-label">'+E([r.类型,r.实际阶位||r.阶位].filter(Boolean).join(' · ')||'机关傀儡')+
      '</div><h3>'+E(r.名称||id)+'</h3><p>'+E([r.机体状态||r.状态,r.所在].filter(Boolean).join(' · ')||'状态待核对')+
      '</p>'+button('查看记录','record',{collection:'傀儡名册',id})+'</article>').join('')+'</div></section>';
  }
  const ownedRecords=s=>C.collection(C.extension(s),'傀儡名册').filter(([id,r])=>C.safe(id)&&P.owns(s,r));
  const stateGroups=[
    ['待交付',/待交付|待领取/],['在修',/在修|维修中|返修|改造中/],['损毁',/损毁|毁坏/],
    ['受损',/受损|损伤|故障|失效/],['完好',/完好|正常/],['随行',/^随行$/],['待命',/^待命$/],['停机',/^停机$/]
  ];
  function ownedSummary(s){
    const states=new Map();
    const records=ownedRecords(s);
    for(const [,r] of records){
      const saved=String(r.机体状态||r.状态||'').trim();
      const state=stateGroups.find(([,match])=>match.test(saved))?.[0]||'待核对';
      states.set(state,(states.get(state)||0)+1);
    }
    const summary=records.length?[...states].map(([state,count])=>state+' '+count+' 具').join(' · '):'暂无持有记录';
    return '<button type="button" class="wf-owned-summary" data-action="puppet-roster" aria-haspopup="dialog">'+
      '<span class="wf-owned-summary-icon" aria-hidden="true">'+icon('work')+'</span>'+
      '<span class="wf-owned-summary-copy"><strong>傀儡一览</strong><small>'+E(summary)+'</small></span>'+
      '<span class="wf-owned-summary-count">'+records.length+' 具'+icon('arrow')+'</span></button>';
  }
  function ownedRoster(s){
    const records=ownedRecords(s);
    const rows=records.map(([id,r])=>{
      const offer=P.upgrade(s,id),name=r.名称||id;
      const rank=P.tiers[offer.current]||'阶位待核对';
      const status=[r.类型,r.机体状态||r.状态,r.所在].filter(Boolean).join(' · ');
      const progress=offer.work?['升至'+(P.tiers[offer.target]||'待核对阶位'),offer.work.阶段||offer.work.状态].filter(Boolean).join(' · '):'';
      return '<li class="wf-owned-puppet" data-wf-key="owned-puppet-'+E(id)+'"><div class="wf-owned-puppet-name">'+
        '<strong>'+E(name)+'</strong><span>'+E(rank)+'</span></div>'+
        (status?'<p>'+E(status)+'</p>':'')+(progress?'<p class="wf-puppet-progress">'+E(progress)+'</p>':'')+
        '<div class="wf-owned-puppet-actions">'+button('查看记录','record',{collection:'傀儡名册',id})+
        (offer.work||!offer.issue?button(offer.work?'查看升阶':'申请升阶','puppet-upgrade',{id},true):'')+'</div></li>';
    }).join('');
    return '<div class="wf-owned-puppets" data-wf-key="owned-puppets">'+
      (rows?'<ul aria-label="已持有傀儡">'+rows+'</ul>':'<p class="wf-puppet-empty">名册中暂无归你持有的傀儡。</p>')+'</div>';
  }
  function upgradeReview(s,id,selected){
    const offer=P.upgrade(s,id,selected);
    if(!offer.record)return '<p class="dialog-note">'+E(offer.issue)+'</p>';
    const {work,options,target,mode,stamp,issue,total,balance,difference}=offer;
    const stage=work?group('在办案卷',[
      ['研造编号',offer.projectId],['阶段',work.阶段],['状态',work.状态],['实际进展',work.进展||work.说明]
    ]):'';
    const choose=!work&&options.length?'<div class="wf-form wf-puppet-upgrade-form"><label>目标阶位'+
      '<select data-field="puppet-upgrade-tier">'+options.map(rank=>{
        const value=P.tiers.indexOf(rank);
        return '<option value="'+value+'"'+(target===value?' selected':'')+'>'+rank+'</option>';
      }).join('')+'</select></label></div>':'';
    const amount=group('升阶费用',[
      ['核定总价',moneyLabel(total)],['当前贡献',balance===null?'待核对':moneyLabel(balance)]
    ]);
    const explain=work?'':'<p class="dialog-note">由工坊核定同阶核心、工料、试机和场租，并列出旧件返还或折抵方案。</p>';
    const shortfall=mode==='confirm'&&!offer.canConfirm?
      '<p class="puppet-shortfall" role="status">'+E(difference===null?'当前贡献余额待核对。':
        '当前贡献不足，还差 '+moneyLabel(-difference)+'。')+'</p>':'';
    const actions={ask:'拟写升阶询价',confirm:'拟写确认报价',requote:'拟写重新核价',continue:'拟写后续办理'};
    return group('升阶对象',[['成品编号',id],['当前阶位',P.tiers[offer.current]],
      ['目标阶位',P.tiers[target]],['承接工坊',offer.place]])+choose+stage+
      '<div data-feedback-zone="price">'+amount+shortfall+'</div>'+explain+
      (issue||offer.note?'<p class="dialog-note" role="status">'+E(issue||offer.note)+'</p>':'')+
      '<div class="dialog-actions">'+button(actions[mode],'puppet-upgrade-submit',{mode,stamp},true,
        Boolean(issue)||mode==='confirm'&&!offer.canConfirm)+button('返回傀儡一览','close-dialog')+'</div>';
  }
  return {entry,bench,review,projectDetails,specialKeys,roster,ownedSummary,ownedRoster,upgradeReview};
}

function createWanfaView(C,assets,assetHost,P){
  'use strict';
  const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const br=v=>E(v).replace(/\n/g,'<br>'),icon=n=>assets.toolIcons?.[n]||'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+(assets.icons[n]||assets.icons.scroll)+'</svg>';
  const cityView=createWanfaCityView(assets,icon,E,assetHost);
  const button=(label,action,props={},primary=false,disabled=false)=>'<button type="button" class="btn'+(primary?'':' secondary')+'" data-action="'+action+'" '+Object.entries(props).map(([k,v])=>'data-'+k+'="'+E(v)+'"').join(' ')+' '+(disabled?'disabled':'')+'>'+E(label)+'</button>';
  const link=(label,action,props={})=>'<button type="button" class="quiet-link" data-action="'+action+'" '+Object.entries(props).map(([k,v])=>'data-'+k+'="'+E(v)+'"').join(' ')+'>'+E(label)+icon('arrow')+'</button>';
  const empty=(text,ask='')=>'<section class="panel wf-empty"><p>'+E(text)+'</p>'+(ask?button('问询安排','ask',{text:ask}):'')+'</section>';
  const num=n=>C.count(n)?n.toLocaleString('en-US'):'待核对';
  const list=(s,k)=>C.collection(C.extension(s),k);
  const status=(label,kind='')=>'<span class="wf-status '+kind+'">'+E(label||'待核对')+'</span>';
  function value(v,depth=0){
    if(v===undefined||v===null||v==='')return '待核对';if(typeof v==='boolean')return v?'是':'否';
    if(typeof v!=='object')return br(v);
    if(depth>=5)return '记录层级较多，请核对具体事项。';
    if(Array.isArray(v))return v.length?'<ul class="wf-value-list">'+v.map(x=>'<li>'+value(x,depth+1)+'</li>').join('')+'</ul>':'暂无记录';
    const rows=Object.entries(v).filter(([k])=>!k.startsWith('_'));return rows.length?'<dl class="wf-nested-facts">'+rows.map(([k,x])=>'<dt>'+E(k)+'</dt><dd>'+value(x,depth+1)+'</dd>').join('')+'</dl>':'暂无公开记录';
  }
  function facts(rows){return '<dl class="dialog-facts">'+rows.map(([a,b])=>'<dt>'+E(a)+'</dt><dd>'+value(b)+'</dd>').join('')+'</dl>';}
  const group=(title,rows)=>'<section class="dialog-section"><h3>'+E(title)+'</h3>'+facts(rows)+'</section>';
  const groupHTML=(title,body)=>'<section class="dialog-section"><h3>'+E(title)+'</h3>'+body+'</section>';
  function intro(kicker,title,subtitle=''){return '<div class="page-intro"><div><span class="eyebrow">'+E(kicker)+'</span><h2>'+E(title)+'</h2>'+(subtitle?'<p class="page-subtitle">'+E(subtitle)+'</p>':'')+'</div><div class="study-actions">'+link('门内大比','tournament')+link('修行岁序','calendar')+'</div></div>';}
  function section(title,name,right=''){return '<div class="section-title"><h3>'+icon(name)+E(title)+'</h3>'+right+'</div>';}
  function formation(){return '<svg class="study-drawing" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="79"/><circle cx="100" cy="100" r="63" stroke-dasharray="2 5"/><circle cx="100" cy="100" r="47"/><path d="M100 9v181M9 100h181M36 36l128 128M36 164 164 36M100 21l69 119H31ZM100 179 31 60h138Z"/><circle cx="100" cy="100" r="19"/></svg>';}
  function reward(t){const g=C.str(t.等级).replace(/级任务|级/g,'');return ['地','天'].includes(g)?t.奖励说明||'奖励安排待核对':C.count(t.奖励贡献)?num(t.奖励贡献)+' 贡献'+(t.奖励说明?' · '+t.奖励说明:''):'报酬待核对';}
  function studyCard(s){const first=list(s,'研习').find(([,r])=>!['已完成','已归档'].includes(r.状态));if(!first)return empty('案头尚无已登记的研习。先核对正在练习的功法、阵图或师承课题。','请根据我实际已有的功法、当前修行和已确认师承，整理一项正在推进的研习，未知则先问询，不凭空授予功法或增加熟练度。');const [id,r]=first;return '<article class="wf-study-content">'+'<div class="study-kind">'+E((r.方向||'个人研习')+' · '+(r.阶段||r.状态||'依实际进度'))+'</div><h4>'+E(r.名称||id)+'</h4><p>'+br(r.进展||r.说明||'研习进度尚待核对。')+'</p><div class="study-actions">'+link('展开研习','record',{collection:'研习',id})+'</div></article>';}
  const J=createWanfaJourneyView(C,{E,br,icon,button,link,empty,value,facts,group,reward});
  const puppet=createWanfaPuppetView(C,P,{E,icon,button,link,section,group});
  const yanStages=['第一次接触已完成','再次接触已完成','第三次接触已完成'];
  const yanEndings=['圣女的幸福已达成','圣女的沉沦已达成'];
  function yanAffinity(s,records){
    const asScore=value=>{
      if(typeof value!=='number'&&(typeof value!=='string'||!value.trim()))return null;
      const score=Number(value);
      return Number.isFinite(score)?score:null;
    };
    const partner=s.道侣?.嫣雨烟;
    if(partner&&typeof partner==='object')return ['当前亲密',asScore(partner.亲密)];
    const current=asScore(s.人物?.嫣雨烟?.好感),last=records.关系记录;
    if(current!==null)return ['当前好感',current];
    if(last?.已核实===true&&last.类别==='好感'){
      const archived=asScore(last.数值);
      if(archived!==null)return ['上次核实好感',archived];
    }
    return ['当前好感',null];
  }
  function yanProgress(s){
    const raw=s.事件?.嫣雨烟故事线;
    const stageIndex=yanStages.indexOf(raw),ending=yanEndings.includes(raw);
    const stage=stageIndex>=0||ending?raw:'';
    const records=C.obj(C.extension(s).嫣雨烟往来);
    const sides=[['布道会','圣女的布道会'],['无能的唐弎','无能的唐弎']]
      .filter(([key])=>records.旁支?.[key]==='已完成').map(([,name])=>name);
    const meeting=records.会面?.已确认===true&&['约定中','会面中'].includes(records.会面.状态)?records.会面:null;
    if(!stage&&!sides.length&&!meeting)return null;
    return {stage,known:yanStages.slice(0,stageIndex+1),affinity:yanAffinity(s,records),sides,meeting,ending};
  }
  function yanCard(s){
    const record = yanProgress(s) || {
      known: [], affinity: yanAffinity(s, C.obj(C.extension(s).嫣雨烟往来))
    };
    const [label,score]=record.affinity,steps=['初见','再会','三度相见'];
    const known = Boolean(s.人物?.嫣雨烟 || s.道侣?.嫣雨烟 || score !== null);
    const stage=record.stage || record.meeting?.状态 ||
      (record.sides?.length ? '旁支已记录' : known ? '已相识 · 暂无事件进度' : '尚未相识');
    const milestones=record.known.length?'<ol class="yan-milestones" aria-label="已完成阶段">'+record.known.map((text,i)=>
      '<li class="'+(i===record.known.length-1?'latest':'')+'" title="'+E(text)+'"><span aria-hidden="true">'+
      ['一','二','三'][i]+'</span>'+steps[i]+'</li>').join('')+'</ol>':'';
    return '<section class="yan-card" aria-labelledby="yan-heading"><div class="yan-body"><div class="yan-header">'+
      '<span class="yan-seal" aria-hidden="true">烟</span><h3 id="yan-heading">嫣雨烟<span>故事进度</span></h3></div>'+
      '<p class="yan-stage">'+E(stage)+'</p><dl class="yan-affinity"><dt>'+E(label)+'</dt><dd>'+
      E(score??'未记录')+'</dd></dl>'+milestones+'</div><div class="yan-footer">'+
      (record.meeting?'<span class="yan-meeting"><i aria-hidden="true"></i>'+
      (record.meeting.状态==='会面中'?'会面中':'已有会面之约')+'</span>':'')+link('查看往来','yan-progress')+'</div></section>';
  }
  function yanDetails(s){
    const record=yanProgress(s);
    if(!record)return '<p>暂无往来记录。</p>';
    const history=record.known.concat(record.ending?[record.stage]:[]);
    const timeline=history.length?groupHTML('已发生的剧情','<ol class="yan-history">'+history.map((value,i)=>
      '<li'+(i===history.length-1?' class="latest"':'')+'>'+E(value)+'</li>').join('')+'</ol>'):'';
    const sides=record.sides.length?group('已完成的旁支',record.sides.map(value=>[value,'已完成'])):'';
    const meeting=record.meeting?group('已确认的会面',[['状态',record.meeting.状态],
      ...(record.meeting.地点?[['地点',record.meeting.地点]]:[])]):'';
    return timeline+sides+meeting;
  }
  function home(s){const p=C.obj(s.主角),x=C.extension(s),n=C.obj(x.名籍),r=C.role(s),tasks=C.elder(s)?list(s,'职事').filter(([,t])=>!['已完成','已归档'].includes(t.状态)):list(s,'任务').filter(([,t])=>['进行中','待结算'].includes(t.状态));
    const experiences=C.experiences(s),shown=new Set(experiences.map(e=>e.id));
    const agenda=C.agenda(s).filter(e=>e.来源!=='任务'&&!shown.has(e.id)),rows=[];
    for(const [id,t]of tasks.slice(0,2))rows.push('<article class="task-row"><span class="task-glyph">'+(C.elder(s)?'议':'任')+'</span><div><h4>'+E(t.名称||id)+'</h4><p>'+E(C.elder(s)?t.状态||'依实际安排':reward(t))+'</p></div>'+link('查看','record',{collection:C.elder(s)?'职事':'任务',id})+'</article>');
    for(const a of agenda.slice(0,Math.max(0,3-rows.length)))rows.push('<article class="task-row"><span class="task-glyph date">'+E(a.来源.slice(0,1))+'</span><div><h4>'+E(a.标题)+'</h4><p>'+E(a.时间||'待排期')+'</p></div>'+link('查看','agenda',{id:a.id})+'</article>');
    const pending=list(s,'办理').find(([,r])=>['待确认','已批准','待核价'].includes(r.状态));if(pending){const [id,r]=pending;rows.push('<article class="task-row" data-wf-key="近期办理-'+E(id)+'"><span class="task-glyph">办</span><div><h4>'+E(r._凭证?.名称||id)+'</h4><p>'+E(receiptDescription(s,r))+'</p></div>'+link('查看','record',{collection:'办理',id})+'</article>');}
    const news=list(s,'闻讯').slice(0,3);
    const profile=intro('宗籍与日常','我的修行')+'<div class="wf-hero-grid wf-register"><section class="id-card"><span class="wf-corner" aria-hidden="true"><i></i><i></i><i></i></span><div class="personal-token" aria-hidden="true"><span class="token-name">万法</span></div><div class="id-info"><h3>'+E(p.姓名||'名籍待核对')+'<span class="inline-tag">'+E(r||'身份待核对')+'</span></h3><p class="id-subtitle">'+E(p.境界||'境界待核对')+'</p><dl class="id-facts"><div><dt>师承</dt><dd>'+E(n.师承||'待核对')+'</dd></div><div><dt>居所</dt><dd>'+E(n.居所||'待安排')+'</dd></div></dl></div><div class="credit"><span class="credit-label">宗门贡献</span><strong>'+num(p.宗门贡献)+'</strong><small>'+E(C.saint(s)?'圣位月俸十万 · 依实际周期':C.special(s)?'指定丹药按规审批配给':C.elder(s)?'宗门高阶职责 · 依规调拨':'以功换法 · 百艺入道')+'</small>'+link('名籍与权限','profile')+(C.registrationRecovery(s)?link('核对旧档宗籍','registration-review'):'')+'</div></section></div>';
    const study='<section class="wf-home-study">'+ section(C.elder(s)?'传道与研习':'此刻修行','book','<small>案头一事，慢慢研磨</small>')+'<section class="study-card wf-current-study">'+studyCard(s)+practice(s)+'</section>'+'</section>';
    const recent='<section class="task-section">'+section('近期事务','scroll',link('全部事务','page',{page:'merit'}))+(rows.length?'<div class="task-list">'+rows.join('')+'</div>':empty('此刻尚无已登记的在办事务。','请按当前身份、境界和实际地点核对近期事务。明镜阁长老只安排高阶职责，不接取任务。'))+'</section>';
    const notices='<section class="wf-home-news">'+ section('同门近况','lamp','<small>已知消息 · 注明来处</small>')+(news.length?'<div class="news-box">'+news.map(([id,v])=>'<article class="news-item"><div class="news-meta"><span class="news-type">'+E(v.类别||'仙城近况')+'</span><span>'+E(v.来源||'来源待核对')+'</span></div><h4>'+E(v.标题||id)+'</h4><p>'+br(v.摘要||v.说明)+'</p>'+link('了解此事','record',{collection:'闻讯',id})+'</article>').join('')+'</div>':empty('尚无新近告示或同门消息。','请按我实际可知的信息补充少量万法宗近日消息，注明来源、时间与传闻性质，不推进日期或直接触发重大事件。'))+'</section>';
    const panorama=assets.image?'<div class="wf-hero-atlas wf-home-panorama">'+cityView.card()+'</div>':'';
    return profile+'<div class="wf-daily-columns"><div class="wf-home-column wf-home-personal">'+
      J.experiences(s,experiences)+yanCard(s)+puppet.ownedSummary(s)+panorama+'</div>'+
      '<div class="wf-home-column">'+study+recent+notices+'</div></div><div class="bottom-note">'+icon('spark')+'<span>有教无类，百艺皆可入道。</span><span>'+E(s.世界?.当前地点||'当前地点待核对')+'</span></div>';}
  const studyPaths=[
    {name:'机关偃术',school:'机关傀儡堂',places:['千机下院','千机内苑','天工秘苑'],topics:'机括调校、傀儡组装'},
    {name:'阵法',school:'阵法堂',places:['初阵下院','玄阵内阁','天阵秘苑'],topics:'阵图推演、阵盘刻制'},
    {name:'符道',school:'天符堂',places:['初符下院','玄符内阁','天符秘苑'],topics:'符纹描摹、制符与验符',teacher:'张继玉统筹授课'},
    {name:'丹器',school:'丹器堂',places:['地火下苑','玄火内阁','天火秘苑'],topics:'丹方与火候、材料与铸炼'},
    {name:'剑法',school:'乌冷霜带练',place:'问剑林',topics:'持剑、剑步、控距与收势'},
    {name:'体术',school:'徐舞带练',place:'武院',topics:'站架、步法、发力与卸劲'}
  ];
  function electives(s){
    const realm=C.realm(s);
    if(realm<1)return '';
    const realmTier=realm<=3?0:realm===4?1:2;
    const roleTier=['外门弟子','内门弟子','真传弟子'].indexOf(C.role(s));
    const tier=C.special(s)?realmTier:Math.min(roleTier,realmTier);
    const cards=studyPaths.map(path=>{
      const place=path.place||path.places[tier]||'场地待核对';
      const ask=subject=>link('问询'+subject,'ask',{text:'我想向传道大殿问询'+subject+'研习。请核对'+path.school+'的讲席或带练公告、适合我当前修为的分组、实际地点、时段与入席条件。'+(place==='场地待核对'?'':'我想了解的场地是'+place+'。')+'确认后由我决定是否赴课。'});
      const actions=path.name==='丹器'?ask('炼丹')+ask('炼器'):ask(path.name);
      return '<details class="wf-study-path" data-wf-key="研习方向-'+path.name+'"><summary><span><strong>'+path.name+'</strong><small>'+path.school+' · '+place+'</small></span></summary>'+
        '<div class="wf-study-detail"><p>'+path.topics+(path.teacher?' · '+path.teacher:'')+'</p>'+actions+
        (path.name==='机关偃术'?link('前往百工定制','puppet-open'):path.places?link('查看工坊与研造','page',{page:'workshop'}):'')+'</div></details>';
    });
    return '<section class="wf-paths">'+section('研习方向','book')+'<div class="wf-path-grid">'+cards.join('')+'</div></section>';
  }
  function teaching(s){return intro('传道大殿 / 修学与问难','有所学，亦有所问','讲席按真实会期安排，听讲与习得分别记录。')+list(s,'课业').map(([id,c])=>'<article class="panel course-row"><div class="course-date">'+E(c.时辰||'待排期')+'<small>'+E(c.日期||c.开始||'日期待确认')+'</small></div><div><div class="small-label">'+E(c.地点||'讲席待核对')+'</div><h3>'+E(c.名称||id)+'</h3><p>'+br(c.说明)+'</p><div class="panel-meta">'+E(c.条件||'按身份与实际修为核对')+'</div></div>'+button('问询赴课','ask',{text:'我想参加「'+(c.名称||id)+'」，先核对身份、日期、地点、席位与费用，再安排赴课；查看不增加修为或熟练度。'})+'</article>').join('')+(list(s,'课业').length?'':empty('近期课业尚待核对，不自动套用固定课程。','请根据我的实际身份与境界核对可参加的基础讲席、师承答疑或长老开坛；日期未知则保留待排期。'))+electives(s)+'<div class="two-col"><section class="panel"><div class="small-label">个人研习</div><h3>把疑问留在案上</h3><p>记录已经遇到的问题，带着推演与批注去请教。</p>'+button('核对研习','ask',{text:'请核对我当前实际研习及其进度，只补写已有变化，不新增未经获得的功法。'})+'</section><section class="panel"><div class="small-label">后天入道</div><h3>器灵根与丹灵根</h3><p>查看已经确认的施术记录，或问询适配条件、风险与契约。</p>'+button('查看入道记录','roots')+'</section></div>';}
  function offerType(s,o){const p=C.pillPolicy(s,o.名称);return p?(p.战略?'战略申领':p.免费?'配给':'兑换'):o.方式;}
  function pillRequirements(s,name){if(['筑基丹','凝金丹','化婴丹'].includes(name))return '丹器堂核验身份、破境用途并登记造册';if(name==='相生神游丹')return C.special(s)?'明镜阁审批配给':'功德堂执事审核实绩、用途及配额';if(name==='虚合破元丹')return '宗主核定出丹批次及配给名册，明镜阁审核';if(name==='天罡合体丹')return '长老会议至少半数赞成，宗主核准';if(name==='虚灵丹')return '宗主与明镜阁审批，按实际库存发放';return '';}
  function offerCost(s,o){const p=C.pillPolicy(s,o.名称);if(p)return p.免费?(p.战略?'会议表决 · 宗主核准':'明镜阁审批 · 免费配给'):p.战略?'战略审批 · 不列常规价格':num(p.价)+' 贡献';return C.count(o.单价)?num(o.单价)+' 贡献'+(o.计费单位==='日'?'/日':''):'报价待核对';}
  function bookAccess(s){return C.role(s)==='大长老'?'常规至第九层 · 第十层按卷核验特许':'最高至第'+C.bookFloor(s)+'层';}
  function bookRows(s,ui){return list(s,'目录').filter(([,o])=>['借阅','拓印','传承'].includes(o.方式)&&(o.名称+' '+o.分类+' '+o.描述).includes(ui.search||'')).map(([id,o])=>'<article class="panel book-card"><div class="book-spine" aria-hidden="true">'+E(C.str(o.名称,6))+'</div><div><div class="small-label">'+E(o.品阶||o.分类||'典籍')+(o.层数?' · 第'+E(o.层数)+'层':'')+'</div><h3>'+E(o.名称||id)+'</h3><p>'+br(o.描述)+'</p><div class="panel-meta">'+E(offerCost(s,o))+'</div>'+button(C.permitted(s,o)?'查看与申请':'查看条件','offer',{id})+'</div></article>').join('')||empty('这份已确认目录中暂无对应典籍。','我想向藏经阁问询适合当前境界和阅览权限的典籍、阵图或机关图谱。请只整理少量实际可提供的目录，费用未确认则不填单价。');}
  const loanDate=(s,b)=>C.dateValue(b.应还时间,s.世界?.当前时间)!==null?b.应还时间:'应还时间待核对';
  const loanRecovery='请核对前文已经实际交付或归还的万法藏经阁典籍。按已有记录补齐借阅状态和已确认的应还时间；有办理凭据沿用原记录，已扣贡献不再扣，未知日期留空。';
  function library(s,ui,health){
    const borrowed=list(s,'借阅').filter(([,b])=>C.isBorrowed(b));
    const pending=list(s,'办理').filter(([,r])=>['借阅','归还'].includes(r._凭证?.类型)&&['待确认','已批准'].includes(r.状态));
    const update=currentUpdate(health);
    return intro('万法藏经阁 / 检索与借阅','万卷在阁，择一而深研',bookAccess(s)+'。权限与研习记录分别核对。')+'<label class="search-bar">'+icon('search')+'<input data-field="search" value="'+E(ui.search||'')+'" placeholder="寻一卷典籍、阵图或机关图谱" aria-label="检索典籍"></label><div class="catalog" id="wf-book-results">'+bookRows(s,ui)+'</div><section class="panel"><div class="small-label">我的借阅</div>'+borrowed.map(([id,b])=>'<div class="wf-line"><div><strong>'+E(b.名称)+'</strong><p>'+E(loanDate(s,b))+'</p></div>'+button('申请归还','apply',{type:'归还',id})+'</div>').join('')
      +(borrowed.length?'':'<p>尚无正在借阅的典籍。</p>')
      +pending.map(([id,r])=>{const feedback=ui.recordFeedback?.['办理|'+id];return '<div class="wf-line"><div><strong>'+E(r._凭证.名称)+'</strong><p>'+E(receiptStatus(s,r))+'</p>'+(feedback?'<p class="wf-local-feedback '+E(feedback.level)+'" role="status">'+E(feedback.text)+'</p>':'')+'</div>'+button('查看办理','record',{collection:'办理',id})+'</div>';}).join('')
      +(update.loan&&!pending.length&&!update.fields?.includes('借阅')?'<p class="dialog-note">'+(update.state==='更新失败'?'本轮借阅更新失败。':['更新中','重跑中'].includes(update.state)?'正在核对借阅记录。':'本轮未写入借阅变动。')+'</p>':'')
      +'<div class="study-actions">'+link('核对前文借阅','ask',{text:loanRecovery})+'</div></section>';
  }
  function workshop(s,ui){
    if(ui.puppetOpen)return puppet.bench(s,ui.puppetDraft,ui.puppetId);
    const projects=[],specialProjects=[],shops=list(s,'工坊');
    for(const row of list(s,'研造'))(P.isProject(row)&&P.specialTier(row[1])?specialProjects:projects).push(row);
    const projectCards=records=>'<div class="two-col">'+records.map(([id,p])=>
      '<article class="panel"><div class="small-label">'+E([p.方向||'研造课题',P.specialTier(p)||p.类型,p.阶段||p.状态||'待核对'].filter(Boolean).join(' · '))+
      '</div><h3>'+E(p.名称||id)+'</h3><p>'+br(p.进展||p.说明)+'</p>'+button('查看案卷','record',{collection:'研造',id})+'</article>').join('')+'</div>';
    const shopCards=shops.map(([id,f])=>{
      const quote=C.workshopPrice(s,f);
      return '<section class="panel"><div class="small-label">'+E(f.地点||f.方向||'场地待核对')+'</div><h3>'+
        E(f.名称||id)+'</h3><p>'+br(f.说明)+'</p><div class="panel-meta">'+
        E(quote.有效?quote.说明+' · 本月场租 '+num(quote.总价)+' 贡献':quote.说明)+'</div>'+
        (f.我的租借?'<p>租借：'+E(f.我的租借.开始)+' — '+E(f.我的租借.结束)+'</p>':'')+
        button('问询租借','workshop',{id})+'</section>';
    }).join('');
    const projectsPanel=projects.length?section('研造案卷','scroll')+projectCards(projects):specialProjects.length?'':
      section('研造案卷','scroll')+empty('尚无已登记的研造项目。','请按我已知的技艺、图谱、材料与实际场地，核对可以推进的一项机关、丹器或阵法课题，不凭空发放材料或造物。');
    return intro('百工研造 / 工坊与课题','一器一阵，皆有可研之处')+puppet.entry()+projectsPanel+
      (specialProjects.length?section('宗门专项','scroll')+projectCards(specialProjects):'')+
      puppet.roster(s)+section('工坊与场地','work')+
      (shopCards||empty('工坊排期与报价尚未确认。','我想问询符合当前身份与修为的工坊，先核对设备、可用日期、免租配额与实际报价。'));
  }
  function pillTable(s){return '<section class="panel"><div class="small-label">核心破境资源申领与配额</div><h3>丹药有定价，申领有章程</h3><table class="ledger"><thead><tr><th>丹药</th><th>常规申领</th><th>费用／审批</th></tr></thead><tbody>'+Object.entries(C.pills).map(([name,p])=>'<tr><td>'+E(name)+'</td><td>'+E(name==='虚灵丹'?'合体及以上宗门成员':p.战略?'真传起 · 战略审批':p.阶===1?'外门起':p.阶===2?'内门起':'真传起')+'</td><td>'+E(offerCost(s,{名称:name}))+'</td></tr>').join('')+'</tbody></table><p>圣位与长老亲传的指定六种丹药按明镜阁审批免费配给；天罡合体丹按当次有表决权的长老名册计票，至少半数赞成后报宗主核准。虚灵丹按实际库存、明镜阁及宗主审批办理，另行核价。</p>'+button('问询资源目录','ask',{text:'我想向任务功德堂核对当前可申领的破境资源和实际库存，请遵循固定价格、身份及审批规则，未确认库存不要编造已到货。'})+'</section>';}
  function tasks(s,ui){if(C.elder(s))return list(s,'职事').map(([id,t])=>'<article class="panel"><div class="small-label">明镜职事 · '+E(t.状态||'待核对')+'</div><h3>'+E(t.名称||id)+'</h3><p>'+br(t.说明||t.目标)+'</p>'+button('查看案卷','record',{collection:'职事',id})+'</article>').join('')||empty('尚无已登记的审批、传道或议事事务。明镜阁长老不接取各级任务。','请按我的实际长老职责核对宗门议事、资源审批或传道安排，不给我发布可接取的弟子任务。');
    return J.tasks(s,ui);}
  function receiptStatus(s,r){
    return C.strategicStep(s,r)?.state||(r.状态==='已完成'?'已办妥':r.状态==='已批准'?'已批准 · 待结算':r.状态||'待核对');
  }
  function receiptDescription(s,r){
    const step=C.strategicStep(s,r);if(step)return step.detail;
    if(r.状态==='已完成')return r._凭证?.类型==='工坊租借'?'租期与费用已登记。':'费用与实际所得已登记。';
    if(r.状态==='已批准')return '已取得批准，仍待核对实际结果。';
    return r.状态==='已撤销'?'申请已撤销。':'等待执事核验。';
  }
  function receiptActions(s,id,r){
    const step=C.strategicStep(s,r);
    return (step?.canConfirm?button('确认费用 · '+num(step.price)+' 贡献','price',{id,amount:step.price,quote:r.结果?.报价编号||''},true):'')+
      (step?.canDeliver?button('拟写领取行动','deliver',{id},true):'')+
      (C.openReceipt(r)&&r.结果?.实际交付!==true?button('撤销申请','cancel',{id}):'');
  }
  function receiptFlow(s,r){
    const step=C.strategicStep(s,r),finished=r.状态==='已完成',strategic=r._凭证?.类型==='战略申领';
    const labels=strategic?['登记申请','审批核价','确认费用','交付结算']:['登记申请','核验审批','交付结算'];
    const current=finished?labels.length:strategic?({待审批:1,待核价:1,待确认费用:2,待实际交付:3,待登记交付:3,待结算:3,库存待核对:3,库存不足:3,贡献不足:3}[step?.state]||0):r.状态==='已批准'?2:1;
    return '<ol class="wf-use-steps" aria-label="办理进度">'+labels.map((label,i)=>
      '<li class="'+(i<current?'done':i===current?'current':'')+'"'+(i===current?' aria-current="step"':'')+'><span aria-hidden="true"></span>'+label+'</li>').join('')+'</ol>';
  }
  function receipts(s){
    return list(s,'办理').map(([id,r])=>'<section class="panel wf-record" data-collection="办理" data-record-id="'+E(id)+'" data-wf-key="办理-'+E(id)+'"><div class="wf-receipt-head"><h3>'+E(r._凭证?.名称||id)+'</h3>'+status(receiptStatus(s,r),r.状态==='已完成'?'success':'pending')+'</div>'+
      '<p>'+E(receiptDescription(s,r))+'</p>'+(r.说明?'<p>'+br(r.说明)+'</p>':'')+receiptFlow(s,r)+
      '<div class="study-actions">'+receiptActions(s,id,r)+link('查看办理详情','record',{collection:'办理',id})+'</div></section>').join('')||empty('暂无界面办理记录。');
  }
  function merit(s,ui){const choices=[C.elder(s)?'明镜职事':'任务','资源规则','物资目录','办理记录'];const chosen=choices.includes(ui.merit)?ui.merit:choices[0];let content=chosen===choices[0]?tasks(s,ui):chosen==='资源规则'?pillTable(s):chosen==='办理记录'?receipts(s):list(s,'目录').filter(([,o])=>!['借阅','拓印','传承'].includes(o.方式)).map(([id,o])=>'<article class="panel"><div class="small-label">'+E(o.分类||'物资')+'</div><h3>'+E(o.名称||id)+'</h3><p>'+br(o.描述)+'</p><div class="reward">'+E(offerCost(s,o))+'</div>'+button('查看申领条件','offer',{id})+'</article>').join('')||empty('实际物资目录尚待核对。','我想问询任务功德堂当前实际可提供的物资、价格及库存，按既定申领规则补充少量目录。');return intro(C.elder(s)?'明镜职事 / 审议与资源':'任务功德堂 / 宗门往来',C.elder(s)?'议宗门事，守万法之序':'有所托付，亦有所获',C.elder(s)?'长老承担高阶职责，不进入任务接取体系。':'申请、批准与实际兑现分别记录。')+'<div class="tabs">'+choices.map(v=>'<button class="chip '+(v===chosen?'active':'')+'" data-action="merit-filter" data-value="'+v+'">'+v+'</button>').join('')+'</div>'+content;}
  function city(s,ui){
    const place=locateWanfaPlace(s.世界?.当前地点,C.inSect(s));
    const atlas=cityView.atlas(ui.atlasView,place,ui.atlasDistrict,(name,here)=>
      '<button type="button" class="wf-atlas-place-link" data-action="ask" data-text="'+
      E('我想了解「'+name+'」的公开情况与当前准入条件，请核对我的身份、地点与实际可知信息；查看不自动前往，不公开禁区机密。')+
      '"'+(here?' aria-current="location"':'')+'><span>'+E(name)+'</span>'+icon('arrow')+'</button>');
    const news=list(s,'闻讯');
    return '<header class="wf-atlas-heading"><h2>万法天仪</h2>'+
      (place.text?'<p class="wf-atlas-location"><span>当前位置</span><strong>'+E(place.name||place.text)+'</strong></p>':'')+
      '</header>'+atlas+(news.length?'<details class="wf-city-news" data-wf-key="atlas-news"><summary>'+
      icon('lamp')+'<span>城中近况</span><small>'+news.length+' 条</small>'+icon('down')+'</summary>'+
      '<ul>'+news.map(([id,n])=>'<li><div><h3>'+E(n.标题||id)+'</h3><p>'+br(n.摘要||n.说明)+
      '</p>'+(n.来源?'<small>'+E(n.来源)+'</small>':'')+'</div>'+
      link('查看','record',{collection:'闻讯',id})+'</li>').join('')+'</ul></details>':'');
  }
  function calendarDate(point,clock=false,long=false){
    if(!point)return '';
    const d=new Date(point.ms),date=(d.getUTCMonth()+1)+'月'+d.getUTCDate()+'日';
    const time=clock?' '+String(d.getUTCHours()).padStart(2,'0')+':'+String(d.getUTCMinutes()).padStart(2,'0'):'';
    return (long?point.calendar+'·'+d.getUTCFullYear()+'年':'')+date+time;
  }
  function calendarRange(e){
    const end=e.结束点,start=e.开始点;
    const sameYear=!end||end.era===start.era&&new Date(end.ms).getUTCFullYear()===new Date(start.ms).getUTCFullYear();
    const first=calendarDate(start,e.起时明确,!sameYear);
    return end&&end.value!==start.value?first+' — '+calendarDate(end,e.止时明确,!sameYear):first;
  }
  function calendarWeek(days,month,selected,groupName){
    const own=e=>Boolean(groupName&&e.会期?.赛区===groupName);
    const buttons=days.map((d,i)=>{
      if(d.ms===null)return '<div class="wf-calendar-blank" aria-hidden="true"></div>';
      const chosen=Boolean(selected&&d.ms===selected.ms&&d.calendar===selected.calendar);
      const events=[...d.events].sort((a,b)=>Number(own(b))-Number(own(a))||Number(Boolean(b.会期))-Number(Boolean(a.会期)));
      const label=d.month+'月'+d.day+'日'+(d.today?'，今日':'')+'，'+events.length+'项安排'+
        (events.length?'，'+events.slice(0,2).map(event=>event.标题).join('、'):'')+
        (events.length>2?'，另有'+(events.length-2)+'项':'');
      const labels=events.slice(0,2).map(event=>'<span aria-hidden="true" class="wf-calendar-entry '+
        (event.会期?'sect':'personal')+(own(event)?' own':'')+(event.状态==='已取消'?' canceled':'')+
        '"><span>'+E(event.标题)+'</span></span>').join('');
      const dots=[events.some(e=>e.会期)?'sect':'',events.some(e=>!e.会期)?'personal':''].filter(Boolean);
      const markers='<span class="wf-day-marks" aria-hidden="true">'+dots.map(type=>'<i class="'+type+'"></i>').join('')+'</span>';
      const extra=events.length-2;
      const overflow=extra>0?'<span aria-hidden="true" class="wf-calendar-more"'+
        (extra<10?' data-count="'+extra+'"':'')+'><span>另有'+extra+'项</span></span>':'';
      return '<button type="button" class="wf-day'+(i>=5?' weekend':'')+(d.month!==month?' other':'')+(d.today?' today':'')+
        (chosen?' selected':'')+'" data-action="calendar-day" data-value="'+d.ms+
        '" data-calendar="'+E(d.calendar)+'" data-wf-key="calendar-'+E(d.calendar)+'-'+d.ms+'" aria-label="'+
        E(label)+'" aria-pressed="'+chosen+'"'+(d.today?' aria-current="date"':'')+
        '><b class="wf-day-number">'+d.day+'</b>'+markers+labels+overflow+'</button>';
    });
    return '<div class="wf-calendar-row">'+buttons.join('')+'</div>';
  }
  function calendarItem(e){
    const labels={任务:'任务期限',借阅:'典籍归还',工坊:'租期到期',课业:'课业',活动:'已登记活动',日程:'个人日程'};
    const waiting=e.状态==='待赛告';
    const tag=waiting?'等候赛告':e.状态==='已取消'?'已取消':e.改期?'已改期':e.状态||labels[e.来源]||e.来源;
    const qualification=e.会期?.赛区?'按实际修为核验，仅'+e.会期.赛区+'组可参赛。':e.会期?.资格;
    const attendance=e.报名||(!waiting&&e.会期&&(e.会期.赛区||e.会期.需报名)?'未报名':'');
    const period=calendarRange(e);
    const request='我想核对「'+e.标题+'」（'+period+'）的当届安排、实际地点和进度。'+
      (waiting?'请先核对同届交流大会是否已实际闭幕，以及正式赛告是否已复核；处置未明时只说明已知安排，不报名或开赛。':
        e.会期?'请按已确认的公告核验会期、参与资格和我的报名状态，由我选择下一步。':'请按已有记录说明此事项和我需要做什么。');
    return '<article class="wf-calendar-item '+(e.会期?'sect':'personal')+'" data-wf-key="'+E(e.id)+'">'+
      '<div class="wf-calendar-item-head"><span class="wf-calendar-period">'+E(period)+
      (e.常规结束?'（常规收场日）':'')+'</span><span class="wf-calendar-status">'+E(tag)+'</span></div>'+
      '<h4>'+E(e.标题)+'</h4>'+
      (e.会期?.时辰&&!e.起时明确?'<p>'+E(e.会期.时辰)+'</p>':'')+
      (e.地点?'<p class="wf-calendar-place">'+icon('city')+E(e.地点)+'</p>':'')+
      (qualification?'<p>'+E(qualification)+'</p>':'')+(e.说明?'<p>'+br(e.说明)+'</p>':'')+
      '<div class="wf-calendar-item-foot">'+(attendance?'<span>'+E(attendance)+'</span>':'')+
      link(waiting?'核对赛告':'问询','ask',{text:request})+'</div></article>';
  }
  function calendarMonthPicker(m,ui){
    const months=Array.from({length:12},(_,i)=>i+1);
    return '<details class="wf-calendar-picker"><summary id="wf-calendar-month-toggle" title="选择年月" aria-label="选择年月，当前'+
      E(m.calendar+'·'+m.year+'年'+m.month+'月')+'">'+
      '<span class="wf-calendar-month-meta">'+E(m.calendar)+' · '+m.year+'年</span>'+
      '<span class="wf-calendar-month-label"><b>'+m.month+'</b>月</span></summary>'+
      '<form class="wf-calendar-picker-form" data-calendar-picker>'+
      (m.era===null?'':'<label>元会<input name="era" data-field="calendarEra" type="number" min="1" max="99999" required value="'+E(ui.calendarEra??m.era)+'"></label>')+
      '<label>年份<input name="year" data-field="calendarYear" type="number" min="1" max="'+m.yearLimit+
      '" required value="'+E(ui.calendarYear??m.year)+'"></label>'+
      '<label>月份<select name="month" data-field="calendarMonth">'+
      months.map(v=>'<option value="'+v+'"'+(v===Number(ui.calendarMonth??m.month)?' selected':'')+'>'+v+'月</option>').join('')+
      '</select></label><button type="submit" class="btn">前往</button></form></details>';
  }
  function calendar(s,ui){
    const m=C.monthRows(s,ui.month);
    if(!m)return '<p>世界时间尚未明确，暂不推算日历。</p>';
    const selected=m.rows.find(d=>d.ms!==null&&d.ms===ui.calendarDay?.ms&&d.calendar===ui.calendarDay?.calendar)||
      m.rows.find(d=>d.today&&d.month===m.month)||m.rows.find(d=>d.month===m.month&&d.day===1);
    const next=m.本组大比,groupName=next?.会期?.赛区;
    const countdown=next?(next.剩余日数?'距开赛 '+next.剩余日数+' 日':next.状态==='进行中'?'本届进行中':'已到会期'):'';
    const weeks=[];
    for(let i=0;i<m.rows.length;i+=7){
      const week=m.rows.slice(i,i+7);
      weeks.push(calendarWeek(week,m.month,selected,groupName));
    }
    const conflicts=C.calendarConflicts(selected.events,selected.ms,selected.calendar);
    const pending=m.undated.length?'<details class="wf-calendar-pending"><summary>待排期 '+m.undated.length+
      ' 项</summary>'+m.undated.map(e=>'<div class="wf-line"><strong>'+E(e.标题)+'</strong>'+link('查看','agenda',{id:e.id})+'</div>').join('')+'</details>':'';
    const weekday='日一二三四五六'[new Date(selected.ms).getUTCDay()];
    const selectedDate=calendarDate(selected,false,true);
    const plotTime=s.世界.当前时间,plotParts=plotTime.match(/^(.*?\d+年)[·・\s]*(.+)$/);
    const plotDate=(plotParts?.[2]||plotTime).replace(/(\d{1,2})[点时](\d{1,2})分/g,
      (_,hour,minute)=>hour.padStart(2,'0')+':'+minute.padStart(2,'0')).replaceAll('·',' · ');
    const locations=C.str(s.世界?.当前地点).split(/[·・]/).map(v=>v.trim()).filter(Boolean);
    const site=locations.pop()||'地点待核对';
    return '<div class="wf-schedule">'+
      '<dl class="wf-calendar-context"><div><dt>'+icon('clock')+'剧情时间</dt><dd><strong>'+
      E(plotDate)+'</strong>'+
      (plotParts?'<small>'+E(plotParts[1].replaceAll('·',' · '))+'</small>':'')+'</dd></div>'+
      '<div><dt>'+icon('city')+'所在地点</dt><dd><strong>'+E(site)+'</strong>'+
      (locations.length?'<small>'+E(locations.join(' · '))+'</small>':'')+'</dd></div></dl>'+
      '<section class="wf-schedule-main" aria-label="月历"><div class="wf-calendar-nav">'+calendarMonthPicker(m,ui)+
      '<div class="wf-calendar-controls">'+button('回到今日','calendar-today')+
      '<div class="wf-calendar-arrows"><button type="button" class="wf-calendar-arrow previous" data-action="month" data-step="-1" aria-label="上月" title="上月"></button>'+
      '<button type="button" class="wf-calendar-arrow next" data-action="month" data-step="1" aria-label="下月" title="下月"></button></div></div></div>'+
      '<div class="wf-calendar-board"><div class="wf-calendar-week" aria-hidden="true">'+
      ['一','二','三','四','五','六','日'].map(v=>'<span>'+v+'</span>').join('')+
      '</div><div class="wf-month-grid" role="group" aria-label="'+m.month+'月日历">'+weeks.join('')+'</div></div>'+
      '<div class="wf-calendar-legend"><span class="sect">宗门会期</span><span class="personal">个人日程与期限</span>'+
      '<span class="today">今日</span></div></section>'+
      '<aside class="wf-calendar-rail"><section class="wf-calendar-day-panel" id="wf-calendar-day-panel" aria-labelledby="wf-calendar-day-title">'+
      '<div class="wf-calendar-day-head"><div aria-live="polite"><h3 id="wf-calendar-day-title">'+selected.month+'月'+selected.day+
      '日</h3><span>'+E(selected.calendar!==m.calendar?selected.calendar+' · ':'')+'周'+weekday+
      ' · '+selected.events.length+' 项安排</span></div>'+button('＋ 记事','note',{date:selectedDate})+'</div>'+
      conflicts.map(pair=>'<p class="wf-calendar-conflict">'+E(pair.join(' 与 '))+' 的到场时段重叠。</p>').join('')+
      (selected.events.length?selected.events.map(calendarItem).join(''):'<p class="wf-calendar-empty">这一天暂无安排。</p>')+
      '</section>'+
      (next?'<section class="wf-calendar-next"><div><span>本境界大比</span><strong>'+E(next.标题)+
      '</strong><small>'+E(calendarRange(next))+'</small></div><div><span>'+E(countdown)+'</span>'+
      link('查看大比','tournament')+'</div></section>':'')+pending+'</aside></div>';
  }
  function profile(s){const p=C.obj(s.主角),n=C.obj(C.extension(s).名籍);return group('基本信息',[['姓名',p.姓名],['正式宗籍',C.role(s)],['存档称谓',n.称谓||p.宗门],['境界',p.境界],['灵根',p.灵根]])+group('师承与居所',[['师承',n.师承],['居所',n.居所],['入门时间',n.入门时间],['入门方式',n.入门方式]])+group('宗门权限',[['藏经范围',bookAccess(s)],['资源申领',C.special(s)?'指定六种丹药按明镜阁审批免费配给；天罡合体丹须长老会议表决及宗主核准，虚灵丹不套免费待遇。':'依身份、贡献、实际库存与审批办理。'],['权限边界','阅览资格不代表已习得，审批不代表已交付。'],['办理阶段',C.extension(s).入门?.阶段]])+'<div class="dialog-actions">'+button('核对名籍与晋升','ask',{text:'请核对我已经确认的万法宗身份、师承、居所和真实入门时间，只补齐缺失项。晋升依实际修为与宗门规则办理，不重复招生、发令、发月俸或提高境界。'})+'</div>';}
  function record(s,collection,id){
    if(collection==='任务')return J.taskOffer(s,id);
    const r=C.extension(s)[collection]?.[id];
    if(!r)return '<p>记录已变化，请重新查看。</p>';
    const puppetProject=collection==='研造'&&P.isProject([id,r]);
    const hidden=['名称','标题','结果','说明','目标','进展','奖励记录'];
    if(puppetProject&&P.specialTier(r))hidden.push(...puppet.specialKeys);
    else if(puppetProject&&(r.报价?.状态||r.报价?.核定总价!==undefined))hidden.push('报价');
    const rows=Object.entries(r).filter(([k])=>!k.startsWith('_')&&!hidden.includes(k));
    let body='';
    if(collection==='职事'){
      body=group('事项与进度',[['目标',r.目标||r.说明],['实际进展',r.进展||'依已有记录核对'],['状态',r.状态],
        ['地点',r.地点],['期限',r.截止时间||r.时限]])+group('报酬与交接',[['约定奖励',r.奖励说明||'依实际职事安排'],
        ['完成依据',r.完成依据],['已兑现记录',r.奖励记录||'尚无已兑现记录']]);
    }else if(collection==='办理'){
      const p=C.obj(r._凭证),step=C.strategicStep(s,r);
      const price=r.状态==='已完成'?num(r.实扣贡献)+' 贡献':C.count(step?.price)?num(step.price)+' 贡献':
        p.待核价?'待审批核价':C.count(p.总价)?num(p.总价)+' 贡献':'待核对';
      body=receiptFlow(s,r)+group('申请摘要',[['办理方式',p.类型],['状态',receiptStatus(s,r)],['数量',p.数量],
        ['费用',price],['申请时间',r.申请时间]])+group('审批与实际结果',[['当前说明',receiptDescription(s,r)],['结果',r.结果],['备注',r.说明]]);
    }else{
      body=group('当前记录',rows)+group('进展与说明',[['说明',r.进展||r.说明||r.摘要],['实际结果',r.结果]]);
    }
    if(puppetProject)body+=puppet.projectDetails(s,r,id);
    return body+'<div class="dialog-actions">'+(collection==='办理'?receiptActions(s,id,r):
      button('拟写后续行动','ask',{text:'我想继续处理「'+(r.名称||r.标题||id)+'」，请核对实际进度、身份、日期与地点，再安排后续，不提前结算或自动推进。'}))+'</div>';
  }
  function offer(s,id,ui){const o=C.extension(s).目录?.[id];if(!o)return '<p>目录已变化。</p>';const policy=C.pillPolicy(s,o.名称),allowed=C.permitted(s,o)&&(!policy||policy.资格),type=offerType(s,o),qty=Number(ui.qty??1),days=Number(ui.days??1),qtyOK=Number.isInteger(qty)&&qty>=1&&qty<=99,daysOK=Number.isInteger(days)&&days>=1&&days<=366;let total='待核对报价',warning='';try{const p=C.request({stat_data:s},type,id,{rid:'预览-'+Date.now(),qty,days}).receipt._凭证;total=p.待核价?'待审批核价':p.总价===0?'免费配给／办理':num(p.总价)+' 贡献';}catch(error){warning=error.message;const price=policy?.免费?0:policy?.战略?undefined:policy?.价??o.单价;if(C.count(price)&&qtyOK&&daysOK)total=num(price*(type==='借阅'?(o.计费单位==='日'?days:1):qty))+' 贡献';}return '<p>'+br(o.描述)+'</p>'+group('提供与办理条件',[['办理方式',type],['费用／审批',offerCost(s,o)],['核验要求',pillRequirements(s,o.名称)],['实际库存',C.count(o.库存)?num(o.库存):'待问询'],['身份权限',allowed?'符合已知身份与层级，仍须核验实际条件':'当前权限或条件尚未满足']])+(!allowed?'':('<div class="wf-form"><label>数量<input type="number" min="1" max="99" data-field="qty" value="'+E(ui.qty??1)+'" aria-invalid="'+!qtyOK+'" aria-describedby="wf-qty-help"></label><p id="wf-qty-help" class="'+(qtyOK?'wf-form-help':'wf-field-message')+'">'+(qtyOK?'器物与功法逐项办理。':'数量须为1至99的整数。')+'</p>'+(type==='借阅'?'<label>借阅日数<input type="number" min="1" max="366" data-field="days" value="'+E(ui.days??1)+'" aria-invalid="'+!daysOK+'" aria-describedby="wf-days-help"></label><p id="wf-days-help" class="'+(daysOK?'wf-form-help':'wf-field-message')+'">'+(daysOK?'按此卷实际获准期限核对。':'借阅日数须为1至366的整数。')+'</p>':'')+'</div><div class="wf-summary-total" data-feedback-zone="price"><span>本次预计费用</span><strong>'+E(total)+'</strong></div>'+(warning?'<p class="wf-local-feedback" data-wf-key="offer-condition">'+E(warning)+'，可先问询条件；不自动扣费或发货。</p>':'')))+'<div class="dialog-actions">'+(allowed?button('递交'+(type||'办理')+'申请','apply',{type,id},true,Boolean(warning)):'')+button('先问询条件','ask',{text:'我想了解「'+o.名称+'」的实际提供条件、价格、库存及对应审批，不直接获得或学会。'})+'</div><p class="dialog-note">申请仅登记待办并拟写行动，发送后核验；审批与实际交付分别确认。</p>';}
  function tournament(s){const t=C.tournament(s);if(!t)return '<p>当前实际修为没有对应的弟子大比赛区。器灵根初入凡人须先实际引气入道；合体及以上按高阶论法安排。</p>';const r=t.场次,scheduled=r?.开始?null:C.nextTournament(s);return '<section class="panel"><div class="small-label">'+E(t.赛场)+' · 按实际修为分组</div><h3>'+E(t.境界)+'组 · '+E(t.周期)+'</h3><p>场次：'+E(r?.标题||scheduled?.标题||'待核对本届公告')+'</p><p>开赛：'+E(r?.开始||(scheduled?'常规会期 '+calendarRange(scheduled):'待排期'))+'</p><p>报名：'+E(r?.报名||'未确认')+' · '+E(t.剩余日数===null?(scheduled?(scheduled.剩余日数?'距常规会期 '+scheduled.剩余日数+' 日':'已到常规会期'):'距开赛时间待核对'):t.剩余日数===0?'已到公告开赛时间，请核对进度':'距开赛约 '+t.剩余日数+' 日')+'</p><div class="study-actions">'+button('查看大比','tournament-action',{kind:'查看大比'})+button('报名备赛','tournament-action',{kind:'报名备赛'})+(t.可继续?button('继续本届大比','tournament-action',{kind:'继续本届大比'},true):button('备赛至开赛','tournament-action',{kind:'备赛至开赛'},true,!t.可推进))+'</div></section><p class="dialog-note">先确认本届报名与开赛日期，再安排备赛至开赛。行动填入输入框，由你发送；推进前核对紧急事务和已有约定，停在赛前准备阶段。</p><table class="ledger"><thead><tr><th>境界组</th><th>周期</th></tr></thead><tbody><tr><td>炼气</td><td>每季度</td></tr><tr><td>筑基</td><td>每半年</td></tr><tr><td>金丹</td><td>每年</td></tr><tr><td>元婴</td><td>每两年</td></tr><tr><td>化神、炼虚分别设组</td><td>每三年</td></tr></tbody></table>';}
  function practice(s){return '<section class="wf-practice" data-wf-key="practice"><div class="study-actions">'+button('继续修炼','practice-action',{kind:'继续修炼'},true)+button('请教师尊','practice-action',{kind:'请教师尊'})+'</div><details class="wf-more" data-wf-key="more-practice"><summary>其他修行 '+icon('down')+'</summary><div class="study-actions">'+['调养恢复','服丹与突破准备','核对近期安排'].map(kind=>button(kind,'practice-action',{kind})).join('')+'</div></details><p>先核对条件与耗时，再由你发送行动。</p></section>';}
  function workshopOffer(s,id,ui){const f=C.extension(s).工坊?.[id];if(!f)return '<p>工坊记录已变化。</p>';let fee;const months=Number(ui.months??1),valid=Number.isInteger(months)&&months>=1&&months<=120;try{fee=C.workshopPrice(s,f,months);}catch(error){fee={有效:false,说明:error.message};}return '<p>'+br(f.说明)+'</p>'+group('场地条件',[['当前待遇',fee.说明],['专项费用','材料、代工与专项设备分别核价。'],['实际开工','排期与场地获准不等于已经生产。']])+'<div class="wf-form"><label>月数<input type="number" min="1" max="120" data-field="months" value="'+E(ui.months??1)+'" aria-invalid="'+!valid+'" aria-describedby="wf-months-help"></label><p id="wf-months-help" class="'+(valid?'wf-form-help':'wf-field-message')+'">'+(valid?'实际租期与设备依剧情确认。':'月数须为1至120的整数。')+'</p></div><div class="wf-summary-total" data-feedback-zone="price"><span>本次场租</span><strong>'+E(fee.有效?num(fee.总价)+' 贡献':'待核对')+'</strong></div><p class="dialog-note">'+E(fee.有效?'免 '+fee.免租月数+' 个月；配额只在成功办理后扣减。':'请先核对报价和配额。')+'</p><div class="dialog-actions">'+button('递交租借申请','rent',{id},true,!fee.有效||!valid)+button('先问询排期','ask',{text:'我想核对「'+f.名称+'」的设备、排期、场租与免租剩余月数；专项费用与材料费分别列明。'})+'</div>';}
  function currentUpdate(health){
    if(health.writeBlocked)return {state:'写入已暂停',detail:'原卡未完整保留万法宗记录，请检查原卡与 MVU 后重新启用脚本。'};
    const u=health.update;
    return u?.fingerprint&&u.fingerprint===health.currentFingerprint?u:{state:'待核对'};
  }
  function updateDetails(s,settings,health){
    const u=currentUpdate(health),channel={body:'正文',extra:'原卡额外解析',api:'独立 API'}[u.mode||settings.mode];
    const loans=(u.loans||[]).map(id=>C.extension(s).借阅?.[id]).filter(Boolean);
    const notes=loans.map(b=>(b.名称||'典籍')+' · '+(C.isBorrowed(b)?'已登记借阅 · '+loanDate(s,b):b.状态||'借阅状态待核对'));
    if(u.loan&&!u.fields?.includes('借阅')&&u.state==='本轮无变化')notes.push('本轮未写入借阅变动。若剧情已实际交接，可在藏经栏核对前文借阅。');
    return group('万法宗记录',[['当前状态',u.state],['更新通道',u.reroll&&u.mode!=='api'?'酒馆当前连接 · 手动重跑':channel],['回复楼层',u.messageId??health.messageId],['变动栏目',u.fields?.join('、')],['原因',u.detail]])+notes.map(note=>'<p class="dialog-note">'+E(note)+'</p>').join('')
      +'<p class="dialog-note">重跑会根据现有剧情重新生成当前回复的万法宗变量，聊天正文保留。</p><div class="dialog-actions">'+button('重跑变量','reroll-update',{},true,health.writeBlocked||['更新中','重跑中'].includes(u.state))+'</div>';
  }
  function settings(settings,ui,health){const f=ui.settingsDraft||settings;return '<p>沿用原卡共享MVU。选择一种万法宗记录更新通道，原卡自身的更新方式保持原设。</p><div class="wf-form"><label>更新通道<select data-field="mode">'+[['body','正文'],['extra','原卡额外解析'],['api','独立API']].map(([v,l])=>'<option value="'+v+'" '+(f.mode===v?'selected':'')+'>'+l+'</option>').join('')+'</select></label>'+(f.mode==='api'?'<label class="wide">API地址<input data-field="url" value="'+E(f.url)+'" autocomplete="off" placeholder="https://…"></label><label>模型<input data-field="model" value="'+E(f.model)+'" autocomplete="off"></label><label>密钥<input type="password" data-field="key" value="'+E(f.key)+'" autocomplete="off"></label><label>最大输出<input type="number" data-field="tokens" value="'+E(f.tokens)+'" min="256" max="16000"></label><label><input type="checkbox" data-field="automatic" '+(f.automatic?'checked':'')+'>新回复后更新</label>':'')+'</div><p class="dialog-note">配置保存在本机酒馆设置，不写入聊天变量或导出脚本。更新状态：'+E(currentUpdate(health).state)+'</p><div class="dialog-actions">'+button('保存设置','save-settings',{},true)+button('核对当前回复','update-now')+'</div>';}
  function modal(ui){
    if(ui.city)return '<dialog class="city-dialog" id="wf-dialog" aria-labelledby="wf-city-title">'+
      cityView.dialogContents(ui.city,ui.zoom,'close-dialog')+'</dialog>';
    if(!ui.modal)return '<dialog id="wf-dialog" class="detail-dialog"></dialog>';
    const isCalendar=ui.modal.kind==='calendar';
    const closeLabel=ui.modal.returnToCalendar?'返回修行岁序':ui.modal.returnToPuppetRoster?'返回傀儡一览':'关闭';
    return '<dialog class="detail-dialog '+(ui.modal.wide?'wf-wide':'')+(isCalendar?' wf-calendar-dialog':'')+
      '" id="wf-dialog" aria-labelledby="wf-dialog-title"><header class="dialog-header"><div'+(isCalendar?' class="wf-calendar-heading"':'')+'>'+
      (isCalendar?'<span class="wf-calendar-seal" aria-hidden="true"><i></i></span><div>':'')+
      '<span class="eyebrow">'+E(ui.modal.kicker)+'</span><h2 id="wf-dialog-title"'+
      (isCalendar?' tabindex="-1" autofocus':'')+'>'+E(ui.modal.title)+'</h2>'+
      (isCalendar?'</div>':'')+'</div>'+
      '<button type="button" class="icon-btn" data-action="close-dialog" aria-label="'+closeLabel+'">'+icon('close')+'</button></header>'+
      '<div class="dialog-body">'+ui.modal.body+'</div></dialog>';
  }

  function pendingHome(s){
    const p=C.obj(s.主角),x=C.extension(s),name=C.obj(x.名籍);
    const facts=[
      ['存档称谓',name.称谓||p.宗门||'未记录'],['师承',name.师承||'未记录'],['实际修为',p.境界||'未记录']
    ];
    const recorded=['任务','借阅','研造'].flatMap(kind=>
      C.collection(x,kind)
       .filter(([,row])=>kind==='借阅'||row.状态!=='待接取')
       .map(([id,row])=>[kind,row.名称||id,row.状态||row.阶段||'已登记'])
    );
    const rows=recorded.map(([kind,label,state])=>
      '<li><span>'+E(label)+'</span><small>'+E(kind+' · '+state)+'</small></li>').join('');
    return '<div class="wf-pending" data-mode="pending-registration">'+
      '<section class="wf-pending-summary" aria-labelledby="wf-register-status">'+
      '<h3 id="wf-register-status">宗籍待核对</h3><p>个人记录可查阅，正式登记后开放宗门办理。</p>'+
      '<dl class="wf-pending-facts">'+facts.map(([label,value])=>'<div><dt>'+E(label)+'</dt><dd>'+E(value)+'</dd></div>').join('')+'</dl>'+
      button('核对名籍','registration-review',{},true)+'</section>'+
      '<div class="wf-pending-columns">'+yanCard(s)+
      '<section class="wf-pending-records"><h3>已登记的个人记录</h3>'+
      (rows?'<ul>'+rows+'</ul>':'<p>暂无已登记的任务、借阅或研造。</p>')+
      '</section></div></div>';
  }
  function leaseHome(leases){
    return '<div class="wf-pending" data-mode="lease-handoff"><section class="wf-pending-summary">'+
      '<h3>离籍工坊交接</h3><p>按原租约办理归还、取回和结清。</p></section>'+
      '<div class="wf-pending-columns">'+leases.map(lease=>'<section class="wf-pending-summary"><h3>'+E(lease.name)+'</h3>'+
        facts([['原办理编号',lease.id],['租约状态',lease.status],['办理地点',lease.place],['原租期起',lease.start],['原租期至',lease.end]])+
        button('拟写交接请求','lease-handoff',{id:lease.id},true)+'</section>').join('')+'</div></div>';
  }
  function render(s,ui,settings,health){const leases=C.leaseHandoffs(s),isPending=C.registration(s).pending,isLimited=isPending||leases.length>0,p=C.obj(s.主角),navs=[['identity','宗籍','seal'],['teaching','传道','lamp'],['library','藏经','book'],['workshop','百工','work'],['merit','功德','scroll'],['city','仙城','city']];const art=[['--wf-header-art',assets.header],['--wf-yan-portrait',assets.portrait]].filter(([,url])=>url).map(([key,url])=>key+':url('+JSON.stringify(cityView.imageUrl(url))+')');return '<style>'+assets.css+':host{'+art.join(';')+'}'+'</style><main class="device"><header class="masthead"><div class="brand"><div class="brand-mark">'+icon('seal')+'</div><div><h1>万法宗</h1><p>有教无类 · 以术证道</p></div></div><div class="head-right"><div class="world-time"><span>'+E(p.姓名||'名籍待核对')+' · '+E(C.role(s)||(leases.length?'旧租约待交接':'宗籍待核对'))+'</span><small>'+E(s.世界?.当前时间||'剧情时间待核对')+'</small></div><button type="button"'+(isLimited?' disabled':'')+' class="btn secondary wf-update-status" data-action="update-status" aria-label="变量更新，'+E(currentUpdate(health).state)+'"><span>变量更新</span><small>'+E(currentUpdate(health).state)+'</small></button><button type="button"'+(isLimited?' disabled':'')+' class="icon-btn" data-action="calendar" aria-label="修行岁序" title="修行岁序">'+icon('calendar')+'</button><button type="button" class="icon-btn wf-theme" data-action="theme" aria-pressed="'+(ui.theme==='xuanqing')+'" aria-label="'+(ui.theme==='xuanqing'?'当前玄青主题，切换为原木':'当前原木主题，切换为玄青')+'" title="'+(ui.theme==='xuanqing'?'切换为原木':'切换为玄青')+'">'+icon(ui.theme==='xuanqing'?'moon':'sun')+'</button><button'+(isLimited?' disabled':'')+' class="icon-btn wf-settings" data-action="settings" aria-label="更新设置">'+icon('setting')+'</button><button class="icon-btn" data-action="collapse" aria-expanded="'+ui.open+'" aria-label="'+(ui.open?'收起机关令':'展开机关令')+'">'+icon(ui.open?'collapse':'expand')+'</button></div></header>'+(ui.open?'<nav class="nav" aria-label="机关令功能">'+navs.map(([id,label,n])=>'<button'+(isLimited&&id!=='identity'?' disabled':'')+' data-action="page" data-page="'+id+'" class="'+(id===ui.page?'active':'')+'" aria-current="'+(id===ui.page?'page':'false')+'">'+icon(n)+label+'</button>').join('')+'</nav><div class="page" data-panel="'+E(ui.page==='workshop'&&ui.puppetOpen?'puppet':ui.page)+'" tabindex="0" role="region" aria-label="'+E(navs.find(([id])=>id===ui.page)[1])+'">'+({identity:()=>leases.length?leaseHome(leases):isPending?pendingHome(s):home(s),teaching:()=>teaching(s),library:()=>library(s,ui,health),workshop:()=>workshop(s,ui),merit:()=>merit(s,ui),city:()=>city(s,ui)})[ui.page]()+'</div>':'')+(ui.intent&&!ui.intent.sent?'<div class="wf-feedback wf-draft-strip" role="status"><span>已拟写行动，等待发送。<small>先核对条件，再由你发送；未确认不扣发。</small></span> '+button('撤回本次草稿','withdraw-draft')+'</div>':'')+'<footer class="footer"><span class="footer-mark">万法机关令</span><span>一城百艺 · 各有所长</span><span>'+E(health.update?.state==='请求中'?'正在核对记录':'以当前剧情为准')+'</span></footer></main>'+modal(ui);}
  return {yanDetails,puppetReview:puppet.review,puppetUpgrade:puppet.upgradeReview,puppetRoster:puppet.ownedRoster,experienceDetails:J.experienceDetails,taskOffer:J.taskOffer,E,br,icon,button,link,empty,value,facts,group,render,profile,record,offer,calendar,tournament,practice,workshopOffer,settings,updateDetails,offerType,offerCost,bookRows,reward,disposeCity:cityView.dispose};
}

function createWanfaContext(C,rules,isPuppetProject){
  'use strict';
  const cfg=rules.context,strip=v=>String(v||'').replace(/<UpdateVariable\b[^>]*>[\s\S]*?<\/UpdateVariable>/gi,''),short=(v,n=100)=>C.str(v,n),active=t=>['待确认接取','进行中','待结算'].includes(t.状态),pending=r=>['待确认','已批准','待核价'].includes(r.状态);
  const fieldTopic={任务:'task',办理:'trade',目录:'trade',借阅:'library',工坊:'workshop',研造:'workshop',傀儡名册:'puppet',嫣雨烟往来:'yan',课业:'teaching',日程:'calendar',活动:'calendar',入门:'intro',名籍:'intro',后天灵根:'roots',研习:'cultivation',圣位晋升:'saint'};
  const puppetProject=isPuppetProject||(([id,r])=>id.startsWith('傀儡研造-')||
    ['战斗型','伴侣型','战斗＋伴侣','战斗+伴侣'].includes(r?.类型)||Boolean(r?.灵智核心));
  const inSect=C.inSect;
  const activityTopic=r=>r?.类型==='东境争脉'?'east':'calendar';
  const loanAction=/(?:借书|还书|借典籍|借阅|归还|借走.{0,8}(?:典籍|卷册|玉简)|(?:交回|交还).{0,8}(?:典籍|卷册|玉简)|(?:核对|补登).{0,12}借阅)/;
  function rootState(s){
    const r=C.obj(C.extension(s).后天灵根),label=String(s?.主角?.灵根||'').trim();
    const phase=String(r.施术状态||'').trim(),contract=String(r.契约?.状态||'').trim();
    const complete=['成功','已成功','施术成功','植入成功','已完成','已核验成功'].includes(phase);
    const legacy=/(?:^|[、，,；;\/]\s*)(?:后天|本命)?(?:[金木水火土风雷冰光暗阴阳]+[·：:\s]*)?(?:器灵根|丹灵根)(?:[（(][^）)]*[）)])?(?=$|[、，,；;\/])/.test(label)&&
      !/未成功|失败|待核验|未生效|拟植入|未植入|未取得|申请中|未获得/.test(label);
    const obtained=complete&&['器灵根','丹灵根'].includes(r.类型)||legacy&&(!phase||complete);
    const acceptedContract=r.类型==='器灵根'||['器灵根生死契约','万法宗器灵根生死契约'].includes(r.契约?.名称);
    const effective=acceptedContract&&(['有效','已生效','已签有效','已签且有效','已签署并生效'].includes(contract)||
      obtained&&['已签','已签署','已签订'].includes(contract)&&['已绑定','祭炼绑定完成','已祭炼绑定','已确认绑定'].includes(r.本命绑定));
    return {needed:obtained||effective,record:r,kind:obtained?(/器灵根/.test(label+' '+r.类型)?'器灵根':'丹灵根'):'契约已生效，施术按实际阶段'};
  }
  function choose(rows,text,id,limit=1){const selected=[],seen=new Set(),push=row=>{if(row&&!seen.has(row[0])){seen.add(row[0]);selected.push(row);}};push(rows.find(([k])=>k===id));for(const row of rows){const name=String(row[1].名称||row[1].标题||'');if(name.length>=2&&text.includes(name))push(row);}for(const row of rows)push(row);return selected.slice(0,limit);}
  function leasePlan(s,lease,local){
    const pointer=id=>id.replace(/~/g,'~0').replace(/\//g,'~1');
    const shop=lease.shopId?'/万法宗/工坊/'+pointer(lease.shopId)+'/我的租借/':'';
    const receipt=lease.receiptId?'/万法宗/办理/'+pointer(lease.receiptId)+'/':'';
    const summary='【离籍工坊交接】原办理编号：'+lease.id+'。工坊：'+lease.name+'。原租约状态：'+lease.status+'。'+(lease.place?'地点：'+lease.place+'。':'')+(lease.end?'原租期至：'+lease.end+'。':'');
    const protocol='玩家正在办理原工坊租约交接。先核对原约定，实际归还、取回物品和结清后才更新已发生的进度。保留原租期、费用、原办理状态及结算记录，不恢复宗籍、办理新租约或扣发贡献。只允许原记录逐字段 add 或 replace。'+
      (shop?'可写 '+shop+' 下的状态、交接已办结、办结日期、交接说明、归还记录、取回记录、结清说明。':'')+
      (receipt?'可写 '+receipt+' 下的交接状态、交接已办结、办结日期、交接说明、归还记录、取回记录、结清说明。':'')+
      '交接状态使用待交接、待结清或已结清。相关事项全部办妥才写已结清和交接已办结 true。';
    return {topics:['workshop'],markers:['⟦万法专题:百工⟧'],summary,protocol,apiRules:protocol,apiState:{世界:s.世界,工坊交接:lease},fullEntry:false,local,loan:false,characters:summary.length+protocol.length,topicCharacters:0,needsUpdate:true};
  }
  function plan(s,options={}){
    const x=C.extension(s),messages=options.messages||[],lastUser=[...messages].reverse().find(m=>m.role==='user'&&!m.is_hidden),user=strip(options.user??lastUser?.message),story=options.phase==='update'?strip(options.story||[...messages].reverse().find(m=>m.role==='assistant'&&!m.is_hidden)?.message):'',text=user+'\n'+story,intent=options.intent||null,details=intent?.details||intent||{},topics=new Set(),role=C.role(s),member=C.member(s),local=inSect(s),phase=String(x.入门?.阶段||'');
    const identityPending=C.registration(s).pending;
    const lease=C.requestedLeaseHandoff(s,user);
    if(lease)return leasePlan(s,lease,local);
    const reception=C.locationScope(s)==='接引登记殿';
    const tokens={外门弟子:'万法宗外门弟子令牌',内门弟子:'万法宗内门弟子令牌',真传弟子:'万法宗真传弟子令牌',长老亲传:'万法宗长老亲传令牌',圣子:'万法宗圣子令',圣女:'万法宗圣女令'};
    const recovery=tokens[role]&&(!(Number(s.主角?.储物袋?.[tokens[role]]?.数量)>0)||!C.str(x.名籍?.居所).trim()||role==='长老亲传'&&!C.str(x.名籍?.师承).trim());
    const fullEntry=reception&&(member?cfg.entryPhase.includes(phase)||Boolean(recovery)||C.registrationRecovery(s):C.updateAllowed(s));
    const add=k=>topics.add(k);
    const entryQuestion=/(?:想|申请|询问|问询|请问|如何|能否|打算).{0,12}(?:加入万法宗|拜入万法宗|万法宗入门|万法宗招生)|(?:加入万法宗|万法宗入门).{0,6}(?:条件|手续|要求)|(?:恢复|补齐|核对|继续).{0,6}(?:登记|入门手续)|测灵根/.test(user);
    if(entryQuestion||/万法(?:入门|拜师|收徒|测灵)/.test(user)||/(?:核对|恢复|补齐).{0,20}(?:名籍|身份|师承|居所|入门时间|登记漏项)/.test(user)||user.trim()==='加入万法宗'||fullEntry||!member&&cfg.entryPhase.includes(phase)||options.phase==='update'&&/接引登记殿|测灵核验|登记授令|入门登记/.test(story))add('intro');
    if(/宗门任务|任务功德堂|功德玄光榜|可接事务|可接任务|换一批任务|刷新任务|接取|交付|交差|回报|验收|任务进度|任务报酬|凡级|黄级|玄级|地级|天级/.test(text))add('task');
    if(/丹药|筑基丹|凝金丹|化婴丹|相生神游丹|虚合破元丹|天罡合体丹|虚灵丹|申领|配给|资源审批|物资目录|兑换|领取物资|办理记录/.test(text))add('trade');
    if(loanAction.test(text)||/藏经阁|拓印|传承申请|典籍目录|阅览权限/.test(text))add('library');
    if(/工坊|研造|机关造物|场租|租借|免租|机件|试制|灵材|丹房|阵胚/.test(text))add('workshop');
    if(/讲席|课业|听讲|赴课|请教|讲师|师承答疑|剑法选修|体术选修|剑法课|体术课|问剑林|武院/.test(text))add('teaching');
    if(/月俸|俸禄|岁序|日程|会期|课程安排|记事|日期安排|启岁礼|宗门交流大会|宗门交流大比|结缘大会|百宝集|冲榜赛|星轨参天|万法(?:大辩经|辩经大会)|天工造物祭|巡天灵狩/.test(text))add('calendar');
    if(/迎云坊/.test(text))add('lodging');
    if(/会务凭证|会务通行|来宾通行|提前入城|核准离城期限/.test(text))add('guestAccess');
    if(/门内大比|万法宗大比|报名备赛|备赛至开赛/.test(text)||/大比|本届比赛/.test(text)&&!/宗门交流(?:大会|大比)/.test(text))add('tournament');
    const eastMention=/东境争脉|东境据点|东境军报|东境求援|东境战报|庚金矿脉争议|神猿族袭扰/.test(text);
    if(eastMention)add('east');
    if(/圣位晋升|(?:晋升|提名|册封).{0,8}(?:圣子|圣女|圣位)|废黜圣女|夺取圣位|独尊废黜|双圣共存|圣[子女]大典/.test(text))add('saint');
    if(/修炼|调养|疗伤|恢复灵力|服丹|突破准备|研习|参悟|练习|功法|推演/.test(text))add('cultivation');
    if(/器灵根|丹灵根|后天灵根|造根|本命器物受损|本命法器受损|生死契约/.test(text))add('roots');
    const kind=String(details.类型||''),operation=String(details.操作||''),currentEvents=C.experiences(s);
    const related=(id,r)=>{
      const name=String(r.名称||'');
      return (id.length>=2&&text.includes(id))||(name.length>=2&&text.includes(name));
    };
    const puppetProjects=C.collection(x,'研造').filter(puppetProject);
    const puppetRoster=C.collection(x,'傀儡名册');
    const matchedPuppets=puppetRoster.filter(([id,r])=>related(id,r));
    const puppetMention=/傀儡|战傀|灵智核心|巡天机蜂|巨神兵/.test(text);
    if(['傀儡定制','傀儡升阶'].includes(kind)||puppetMention||matchedPuppets.length||
      puppetProjects.some(([id,r])=>related(id,r)))add('puppet');
    if(kind!=='傀儡定制'&&/嫣雨烟|青梧圣苑/.test(text))add('yan');
    if(kind==='接取任务')add('task');
    if(kind==='事件进展'){
      const e=currentEvents.find(v=>v.recordId===details.编号&&v.collection===details.来源);
      add(e?.rule==='east'?'east':'calendar');
      if(e?.rule==='tournament')add('tournament');
    }
    if(kind==='门内大比')add('tournament');
    if(kind==='记事')add('calendar');
    if(kind==='个人修行'){add(operation==='请教师尊'?'teaching':'cultivation');if(operation==='服丹与突破准备')add('trade');if(operation==='核对近期安排'){add('task');add('teaching');add('workshop');}}
    if(kind==='界面办理'){const receipt=x.办理?.[details.编号],type=receipt?._凭证?.类型;add(type==='工坊租借'?'workshop':['借阅','归还','拓印','传承'].includes(type)?'library':'trade');}
    if(kind==='问询'&&intent){for(const field of ['任务','课业','研习','目录','借阅','工坊','研造','日程','活动'])for(const [,r]of C.collection(x,field)){const name=String(r.名称||r.标题||'');if(name.length>=2&&user.includes(name))add(field==='目录'?['借阅','拓印','传承'].includes(r.方式)?'library':'trade':field==='活动'?activityTopic(r):fieldTopic[field]);}}
    const paths=options.paths||[],puppetPaths={研造:new Set(),傀儡名册:new Set()};
    for(const p of paths){
      const [,,field,id]=String(p).split('/');
      if(field==='活动'&&id?.startsWith('东境争脉-'))add('east');
      else if(fieldTopic[field])add(field==='活动'?activityTopic(x.活动?.[id]):fieldTopic[field]);
      const recordId=String(id||'').replace(/~1/g,'/').replace(/~0/g,'~');
      if(field==='研造'&&recordId&&puppetProject([recordId,x.研造?.[recordId]])){puppetPaths.研造.add(recordId);add('puppet');}
      if(field==='傀儡名册'&&recordId)puppetPaths.傀儡名册.add(recordId);
    }
    for(const field of ['研造','研习','课业','日程','活动'])for(const [,r]of C.collection(x,field)){const name=String(r.名称||r.标题||'');if(name.length>=2&&text.includes(name))add(field==='活动'?activityTopic(r):fieldTopic[field]);}
    const matchedTasks=C.collection(x,'任务').filter(([,t])=>active(t)||t.名称?.length>=2&&text.includes(t.名称));for(const [,t]of matchedTasks)if(t.名称?.length>=2&&text.includes(t.名称))add('task');
    const matchedReceipts=C.collection(x,'办理').filter(([,r])=>pending(r));for(const [,r]of matchedReceipts)if(r._凭证?.名称?.length>=2&&text.includes(r._凭证.名称))add(r._凭证.类型==='工坊租借'?'workshop':['借阅','归还','拓印','传承'].includes(r._凭证.类型)?'library':'trade');
    if(!local&&/客栈|当地|此地|外界|别宗|其他宗门|散修.{0,6}(?:雇佣|悬赏)|药铺/.test(text)&&!/万法|本宗|功德堂/.test(text)&&!intent&&paths.length===0){const ownTask=matchedTasks.some(([,t])=>t.名称?.length>=2&&text.includes(t.名称)),ownReceipt=matchedReceipts.some(([,r])=>r._凭证?.名称?.length>=2&&text.includes(r._凭证.名称));for(const t of [...topics])if(!['intro','cultivation','roots'].includes(t)&&!(t==='east'&&eastMention)&&!(t==='task'&&ownTask)&&!ownReceipt)topics.delete(t);}
    if(kind==='个人修行'&&operation==='服丹与突破准备'&&!/申领|兑换|申请配给/.test(user))topics.delete('trade');
    // 既有宗籍、日期未知或页面停留，不会自行重新加载整套入门流程。
    const allowed=member||C.updateAllowed(s);if(!allowed)topics.clear();
    if(!member)for(const t of [...topics])if(!['intro','roots'].includes(t))topics.delete(t);
    const ordered=Object.keys(cfg.topics).filter(k=>topics.has(k)),markers=ordered.map(k=>'⟦万法专题:'+cfg.topics[k]+'⟧');
    if(topics.has('workshop'))markers.push('⟦万法设施:'+(/阵法|阵胚|阵盘/.test(text)?'阵法':/丹|火|炉/.test(text)?'丹器':'机关')+'⟧');
    const tasks=member?choose(matchedTasks,text,details.类型==='接取任务'?details.编号:x.追踪任务,topics.has('task')?3:1):[],receipts=member?choose(matchedReceipts,text,details.类型==='界面办理'?details.编号:'',topics.has('trade')||topics.has('workshop')||topics.has('library')?2:tasks.length?0:1):[];
    const state={世界:{当前时间:s.世界?.当前时间,当前地点:s.世界?.当前地点},主角:{宗门:s.主角?.宗门,境界:s.主角?.境界,宗门贡献:s.主角?.宗门贡献},万法宗:{}};
    const put=(field,rows)=>{if(rows.length)state.万法宗[field]=Object.fromEntries(rows);};
    if(topics.has('intro')){state.万法宗.名籍=x.名籍;state.万法宗.入门=x.入门;state.主角.灵根=s.主角?.灵根;}
    if(topics.has('saint')){
      if(x.圣位晋升)state.万法宗.圣位晋升=x.圣位晋升;
      if(s.事件?.万法圣位格局)state.事件={万法圣位格局:s.事件.万法圣位格局};
    }
    if(topics.has('task'))put('任务',tasks);
    if(receipts.length)put('办理',receipts);
    if(topics.has('trade')||topics.has('library'))put('目录',choose(C.collection(x,'目录'),text,'',3));
    if(topics.has('library'))put('借阅',choose(C.collection(x,'借阅').filter(([,b])=>C.isBorrowed(b)),text,'',2));
    if(topics.has('workshop')){
      put('工坊',choose(C.collection(x,'工坊'),text,'',2));
      if(!topics.has('puppet'))put('研造',choose(C.collection(x,'研造').filter(([,r])=>!['已完成','已归档'].includes(r.状态)),text,'',2));
    }
    if(topics.has('puppet')){
      const matched=puppetProjects.filter(([id,r])=>id===details.编号||puppetPaths.研造.has(id)||related(id,r));
      put('研造',choose(matched,text,details.编号,2));
      const roster=puppetRoster.filter(([id,r])=>id===details.成品编号||puppetPaths.傀儡名册.has(id)||related(id,r));
      put('傀儡名册',choose(roster,text,details.成品编号,2));
    }
    if(topics.has('yan')){
      if(x.嫣雨烟往来)state.万法宗.嫣雨烟往来=x.嫣雨烟往来;
      if(s.事件?.嫣雨烟故事线)state.事件={...state.事件,嫣雨烟故事线:s.事件.嫣雨烟故事线};
      if(s.道侣?.嫣雨烟?.亲密!==undefined)state.道侣={嫣雨烟:{亲密:s.道侣.嫣雨烟.亲密}};
      else if(s.人物?.嫣雨烟?.好感!==undefined)state.人物={嫣雨烟:{好感:s.人物.嫣雨烟.好感}};
    }
    if(topics.has('teaching'))put('课业',choose(C.collection(x,'课业'),text,'',3));
    if(topics.has('calendar')){put('日程',choose(C.collection(x,'日程').filter(([,e])=>!['已完成','已取消'].includes(e.状态)),text,'',3));put('成果',C.collection(x,'成果').filter(([id,e])=>/月俸|俸禄/.test(id+' '+e.来源+' '+e.名称)).slice(-2));}
    if(topics.has('tournament')){const t=C.tournament(s);if(t?.场次){const a=t.场次;put(a.来源,[[a.编号,x[a.来源]?.[a.编号]]]);}}
    if(topics.has('cultivation'))put('研习',choose(C.collection(x,'研习').filter(([,r])=>!['已完成','已归档'].includes(r.状态)),text,'',2));
    const roots=rootState(s);if(roots.needed||topics.has('roots')){state.万法宗.后天灵根=roots.record;const name=roots.record.本命器物名称;if(name&&s.主角?.器物?.[name])state.主角.器物={[name]:s.主角.器物[name]};}
    const rows=['【万法随身】'+(member?role+'；'+short(s.主角?.境界,40)+'；贡献'+s.主角?.宗门贡献:identityPending?'宗籍待核对；'+short(s.主角?.境界,40):'入门按实际阶段')];
    if(x.名籍?.师承)rows.push('师承：'+short(x.名籍.师承,30));
    for(const [id,t]of tasks)rows.push('任务 '+id+'：'+short(t.名称,26)+'｜'+t.状态+'｜'+short(t.目标,60)+(t.截止时间?'｜期限'+short(t.截止时间,38):''));
    for(const [id,r]of receipts)rows.push('办理 '+id+'：'+short(r._凭证?.名称,30)+'｜'+r.状态+'｜'+r._凭证?.总价+'贡献；所得尚依实际结果');
    if(roots.needed){const r=roots.record,name=r.本命器物名称;rows.push('后天记录：'+roots.kind+(r.修炼等效档位?'；等效'+r.修炼等效档位:'')+(name?'；本命'+short(name,40)+'；'+(short(s.主角?.器物?.[name]?.状态,30)||'状态待核对')+'；损耗'+(s.主角?.器物?.[name]?.损耗度??'待核对'):'')+(r.契约?.状态?'；契约'+short(r.契约.状态,20):''));}
    if(topics.has('intro'))rows.push('办理：'+(phase||'问询未登记')+'；'+(x.名籍?.入门时间?'已有真实入门记录':'未知记录先核对'));
    if(topics.has('tournament')){const t=C.tournament(s);rows.push('大比：'+(t?t.境界+'组，'+t.周期+'；'+(t.场次?JSON.stringify(t.场次):'待排期'):'无对应弟子赛区'));}
    const chosenEvents=currentEvents.filter(e=>text.includes(e.name)||kind==='事件进展'&&details.编号===e.recordId&&details.来源===e.collection);
    const activeEast=currentEvents.find(e=>e.rule==='east');
    if(topics.has('east')&&activeEast&&!chosenEvents.some(e=>e.rule==='east'))chosenEvents.push(activeEast);
    if(chosenEvents.length){
      rows.push('当前经历：'+JSON.stringify(chosenEvents.map(e=>({编号:e.recordId,来源:e.collection,名称:e.name,状态:e.status,当前阶段:e.stage,实际进展:e.note,待办:e.todo}))));
      const activities=chosenEvents.filter(e=>e.collection==='活动').map(e=>[e.recordId,e.source]);
      put('活动',[...Object.entries(state.万法宗.活动||{}),...activities]);
    }
    // 只有本次相关数据才随话题携带；本地页面与全量档案不受裁剪影响。
    const detailFields={task:'任务',trade:'目录',library:'借阅',workshop:'工坊',teaching:'课业',calendar:'日程',cultivation:'研习'};
    const shownFields=ordered.map(topic=>detailFields[topic]).filter(Boolean);
    if(topics.has('puppet'))shownFields.push('研造','傀儡名册');
    for(const field of shownFields){if(state.万法宗[field]){const clean=Object.fromEntries(Object.entries(state.万法宗[field]).map(([id,r])=>[id,Object.fromEntries(Object.entries(r).filter(([k])=>!k.startsWith('_')))]));rows.push(field+'：'+JSON.stringify(clean));}}
    if(topics.has('calendar')&&state.万法宗.成果)rows.push('月俸已领记录：'+JSON.stringify(state.万法宗.成果));
    if(receipts.length)rows.push('待办凭据：'+JSON.stringify(Object.fromEntries(receipts.map(([id,r])=>[id,{类型:r._凭证?.类型,名称:r._凭证?.名称,数量:r._凭证?.数量,总价:r._凭证?.待核价?null:r._凭证?.总价,政策:r._凭证?.政策,玩家已确认费用:r._核价确认?.金额,核价确认时间:r._核价确认?.时间}]))));
    if(intent)rows.push('本次界面行动：'+JSON.stringify(Object.fromEntries(Object.entries(details).filter(([k])=>['类型','操作','编号','成品编号','场次','来源','开始','报名'].includes(k)))));
    const taskQuery=/(?:可接事务|可接任务|功德玄光榜|查看任务榜|换一批任务|刷新任务)/.test(user);
    const eventKeys=new Set(chosenEvents.map(e=>e.rule==='tournament'?'tournamentCarry':e.rule).filter(k=>k&&k!=='east'));
    if(topics.has('calendar')&&/宗门交流大会/.test(user))eventKeys.add('exchangeMeeting');
    if(topics.has('calendar')&&/宗门交流大比|交流赛告/.test(user))eventKeys.add('exchangeMatch');
    if(topics.has('calendar')&&/天工造物祭|万法造物祭/.test(user))eventKeys.add('craftFestival');
    const eventRules=[...eventKeys].map(k=>cfg.text[k]||'').join('\n');
    const loan=topics.has('library')&&loanAction.test(text);
    const strategic=topics.has('trade')&&(/天罡合体丹|虚灵丹/.test(text)||receipts.some(([,r])=>r._凭证?.类型==='战略申领'));
    const puppetRules=topics.has('puppet')?['puppetCore','puppetAccess','puppetCare','puppetBuild','puppetRoster'].map(k=>cfg.text[k]||'').join('\n'):'';
    const publicPuppet=topics.has('puppet')&&/七阶|八阶|巨神兵|宗门专项/.test(text+JSON.stringify(state.万法宗.研造||{}));
    const puppetPrice=topics.has('puppet')&&!publicPuppet?cfg.puppetPricing:'';
    const protocol=cfg.base+
      (identityPending?'\n当前仅核对名籍与入门阶段。以正式登记、有效令牌、实际师承与授位经过为准，仅补已核实的名籍和入门字段；保留既有资料。':'')+
      (topics.has('library')?'\n'+cfg.loan:'')+(strategic?'\n'+cfg.strategic:'')+
      (topics.has('puppet')?'\n私人定制的报价对象只记录实际核定价格，并在万法宗.研造沿原编号登记。贡献足额、玩家确认有效报价且实际受理后正式立项，实际缴付前复核余额。询价及确认报价均不扣发。实际验收后在万法宗.傀儡名册登记，傀儡不写入人物或道侣变量。':'')+
      (publicPuppet?'\n七、八阶为宗门专项，费用由专项经费和物资承担。七阶同制式可按已经核准的造价核对材料与改装差额。八阶按大乘级或渡劫级逐案核价，预算经明镜阁议决、宗主核准。在原研造案卷的「专项经费」对象下按事实登记核准预算、获拨物资和实际支出，可附核准依据。':'');
    const topicText=ordered.map(k=>cfg.text[k==='east'&&chosenEvents.some(e=>e.rule==='east')?'eastCarry':k]||'').join('\n')+
      (puppetRules?'\n'+puppetRules:'')+(puppetPrice?'\n'+puppetPrice:'')+(fullEntry?'\n'+rules.entry:'')+
      (taskQuery?'\n'+(cfg.text.taskGenerator||''):'')+(eventRules?'\n'+eventRules:'');
    const summary=rows.join('\n'),apiText=(member&&!local||identityPending?cfg.text.carry+'\n':'')+(roots.needed?cfg.text.effects+'\n':'')+topicText;
    return {topics:ordered,markers:[...new Set(markers)],summary,protocol,apiRules:protocol+'\n'+apiText,apiState:state,fullEntry,local,loan,characters:summary.length+protocol.length,topicCharacters:topicText.length,needsUpdate:ordered.length>0};
  }
  return {plan,inSect,rootState};
}

function createWanfaUIState(host,doc){
  'use strict';
  const key=node=>{
    if(node.nodeType!==1)return '#'+node.nodeType;
    if(node.id)return node.tagName+'#'+node.id;
    if(node.dataset.wfKey)return node.tagName+'|key|'+node.dataset.wfKey;
    if(node.dataset.field)return node.tagName+'|field|'+node.dataset.field;
    if(node.dataset.action)return node.tagName+'|action|'+JSON.stringify(node.dataset);
    return node.tagName+'|'+node.className;
  };
  const locator=node=>node?.nodeType===1?{id:node.id,field:node.dataset.field,action:node.dataset.action,data:{...node.dataset}}:null;
  function find(root,ref){
    if(!root||!ref)return null;
    if(ref.id)return [...root.querySelectorAll('[id]')].find(e=>e.id===ref.id)||null;
    if(ref.field)return [...root.querySelectorAll('[data-field]')].find(e=>e.dataset.field===ref.field)||null;
    if(ref.action)return [...root.querySelectorAll('[data-action]')].find(e=>Object.entries(ref.data).every(([k,v])=>e.dataset[k]===v))||null;
    return null;
  }
  function update(old,fresh){
    if(old.nodeType!==1){if(old.nodeValue!==fresh.nodeValue)old.nodeValue=fresh.nodeValue;return;}
    for(const a of [...old.attributes])if(!fresh.hasAttribute(a.name)&&!(['DIALOG','DETAILS'].includes(old.tagName)&&a.name==='open'))old.removeAttribute(a.name);
    for(const a of fresh.attributes)if(old.getAttribute(a.name)!==a.value)old.setAttribute(a.name,a.value);
    if(old.tagName==='TEXTAREA'){
      if(old.value!==fresh.value)old.value=fresh.value;old.defaultValue=fresh.defaultValue;return;
    }
    children(old,fresh);
    if(old.tagName==='INPUT'){if(old.value!==fresh.value)old.value=fresh.value;old.checked=fresh.checked;}
    if(old.tagName==='SELECT'&&old.value!==fresh.value)old.value=fresh.value;
  }
  function children(parent,fresh){
    let cursor=parent.firstChild;
    for(const incoming of [...fresh.childNodes]){
      let node=cursor;
      if(!node||key(node)!==key(incoming)){
        node=null;for(let test=cursor;test;test=test.nextSibling)if(key(test)===key(incoming)){node=test;break;}
        if(node)parent.insertBefore(node,cursor);else{node=incoming.cloneNode(true);parent.insertBefore(node,cursor);}
      }
      update(node,incoming);cursor=node.nextSibling;
    }
    while(cursor){const next=cursor.nextSibling;cursor.remove();cursor=next;}
  }
  function capture(shadow,mount){
    const active=shadow.activeElement,selection=active&&['INPUT','TEXTAREA'].includes(active.tagName)?{start:active.selectionStart,end:active.selectionEnd,direction:active.selectionDirection}:null;
    const scroll=[];for(let e=mount;e;e=e.parentElement)if(e.scrollHeight>e.clientHeight||e.scrollWidth>e.clientWidth)scroll.push({node:e,top:e.scrollTop,left:e.scrollLeft});
    for(const e of shadow.querySelectorAll('#wf-dialog,.dialog-body,.city-image-scroll'))scroll.push({node:e,ref:locator(e),class:e.className,top:e.scrollTop,left:e.scrollLeft});
    const rect=active?.getBoundingClientRect(),anchor=rect&&rect.height>0&&rect.bottom>0&&rect.top<host.innerHeight?rect.top:null;
    return {active,ref:locator(active),selection,scroll,anchor,x:host.scrollX,y:host.scrollY};
  }
  function restore(shadow,saved,focus=true){
    if(focus&&saved.active){const node=saved.active.isConnected?saved.active:find(shadow,saved.ref);if(node&&node.getClientRects().length){node.focus({preventScroll:true});if(saved.selection&&saved.selection.start!==null)try{node.setSelectionRange(saved.selection.start,saved.selection.end,saved.selection.direction);}catch{}}}
    for(const item of saved.scroll){const e=item.node.isConnected?item.node:find(shadow,item.ref)||[...shadow.querySelectorAll('.dialog-body,.city-image-scroll')].find(n=>n.className===item.class);if(e){e.scrollTop=item.top;e.scrollLeft=item.left;}}
    if(host.scrollX!==saved.x||host.scrollY!==saved.y)host.scrollTo(saved.x,saved.y);
    if(focus&&saved.anchor!==null&&saved.active?.isConnected&&saved.active.getClientRects().length){
      const delta=saved.active.getBoundingClientRect().top-saved.anchor;
      if(Math.abs(delta)>1){const parent=saved.active.closest('.dialog-body,.city-image-scroll,.page')||saved.scroll.find(i=>!i.node.getRootNode().host)?.node;if(parent)parent.scrollTop+=delta;}
    }
  }
  function patch(shadow,html){const template=doc.createElement('template');template.innerHTML=html;children(shadow,template.content);}
  return {capture,restore,patch,locator,find};
}

async function runWanfa(assets,rules){
  'use strict';
  const host=window.parent||window,doc=host.document,KEY='__wanfa_dispose';
  const C=createWanfaCore(),U=createWanfaUpdater(C),puppets=createWanfaPuppets(C,rules.puppetPricing);
  const V=createWanfaView(C,assets,host,puppets),P=createWanfaContext(C,rules,puppets.isProject),F=createWanfaUIState(host,doc);
  if(typeof host[KEY]==='function')host[KEY]();
  const api=name=>{for(const owner of [window,window.TavernHelper,host.TavernHelper])if(typeof owner?.[name]==='function')return owner[name].bind(owner);const f=host.TavernHelper?._bind?.['_'+name];return typeof f==='function'?f.bind(window):undefined;};
  const health={phase:'starting',member:false,detail:'等待酒馆助手与原卡MVU',chatId:'',messageId:null,update:{state:'空闲'},writeBlocked:false};host.__wanfa_health=health;
  const themeKey='wanfa-theme-v2';
  const readTheme=()=>{try{return host.localStorage.getItem(themeKey)==='wood'?'wood':'xuanqing';}catch{return 'xuanqing';}};
  const initialUi=()=>({theme:readTheme(),page:'identity',open:true,tasks:null,pageOffsets:{},taskKind:'全部类型',merit:'任务',search:'',notice:'',feedback:null,recordFeedback:{},modal:null,city:false,zoom:false,atlasView:'panorama',atlasDistrict:null,month:'',calendarDay:null,qty:1,days:1,months:1,settingsDraft:null,intent:null,quote:null,puppetOpen:false,puppetDraft:puppets.initial(),puppetId:''});
  let ui=initialUi(),stopped=false,queue=Promise.resolve(),timer,busy=false,mvuBusy=false,writing=false,current=null,key='',mount=null,shadow=null,signature='',sharedMvu=null,injection=null,dialogOpener=null,renderedDialog='';
  const stops=[],hash=value=>{let h=2166136261;for(const ch of String(value)){h^=ch.codePointAt(0);h=Math.imul(h,16777619);}return (h>>>0).toString(36);},id=prefix=>prefix+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
  const context=()=>{const ctx=(window.SillyTavern||host.SillyTavern)?.getContext?.();return {ctx,key:String(ctx?.getCurrentChatId?.()??ctx?.chatId??ctx?.characters?.[ctx?.characterId]?.chat??'')};};
  const M=()=>sharedMvu||window.Mvu||host.Mvu;
  function nativeMode(){return (context().ctx?.extensionSettings||host.SillyTavern?.extensionSettings)?.mvu_settings?.更新方式;}
  const settingsKey='wanfa-update-settings-v1';let settings=U.config({},nativeMode()==='额外模型解析'?'extra':'body');try{settings=U.config(JSON.parse(host.localStorage.getItem(settingsKey)||'{}'),settings.mode);}catch{}
  let updating=null,pendingUpdate=null,serial=0,lastUpdateFingerprint='';
  function read(){const ctx=context();if(!ctx.key||!api('getChatMessages'))return null;const messages=api('getChatMessages')('0-{{lastMessageId}}',{hide_state:'all'});if(!Array.isArray(messages))return null;const last=[...messages].reverse().find(m=>m.role==='assistant'&&!m.is_hidden);if(!last)return null;const full=api('getChatMessages')(last.message_id,{include_swipes:true})?.[0]||last;const data=M()?.getMvuData?.({type:'message',message_id:last.message_id});return {ctx,messages,last,data:data?.stat_data?.主角?data:null,fingerprint:ctx.key+'|'+last.message_id+'|'+(full.swipe_id??'')+'|'+hash(last.message)};}
  function requested(messages){const t=[...(messages||[])].reverse().find(m=>m.role==='user')?.message||'';return /万法宗|万法天仪|万法机关令|万法入门|万法拜师|万法收徒|万法测灵/.test(t);}
  function leaseReview(info,includeDraft=false){
    const state=info?.data?.stat_data;
    const latest=[...(info?.messages||[])].reverse().find(m=>m.role==='user'&&!m.is_hidden)?.message||'';
    const input=includeDraft&&ui.intent?.chat===key&&!ui.intent.sent?doc.querySelector('#send_textarea')?.value||'':'';
    const text=input&&ui.intent?.details?.类型==='离籍工坊交接'&&input.includes(ui.intent.text)?ui.intent.text:latest;
    const requested=!C.member(state)&&/我想办理万法宗工坊租约「[^」]+」的离籍交接。/.test(text);
    return {requested,lease:requested?C.requestedLeaseHandoff(state,text):null};
  }
  function reviewingRegistration(info, includeDraft=false){
    const text=[...(info?.messages||[])].reverse().find(m=>m.role==='user'&&!m.is_hidden)?.message||'';
    if(/核对名籍|补登正式宗籍|宗籍核对/.test(text))return true;
    return includeDraft&&ui.intent?.chat===key&&!ui.intent.sent&&ui.intent.details.类型==='名籍核对';
  }
  function relevant(info,includeDraft=false){
    if(!info?.data)return false;
    const state=info.data.stat_data;
    const handoff=leaseReview(info,includeDraft);
    if(handoff.requested)return Boolean(handoff.lease);
    if(!C.member(state)&&(C.extension(state).名籍?.宗籍状态==='离籍'||C.leaseHandoffs(state).length))return false;
    if(!C.updateAllowed(state))return false;
    if(C.registration(state).pending)return reviewingRegistration(info,includeDraft);
    return C.member(state)||requested(info.messages)||!!C.extension(state).入门?.阶段;
  }
  function activity(){const live=doc.body?.dataset.generating==='true',stop=doc.getElementById('mes_stop'),visible=stop&&!stop.hidden&&host.getComputedStyle(stop).display!=='none'&&host.getComputedStyle(stop).visibility!=='hidden'&&stop.getClientRects().length>0;if(live||visible)busy=true;else if(stop&&!M()?.isDuringExtraAnalysis?.())busy=false;return health.activity={reply:busy,variables:mvuBusy,extra:!!M()?.isDuringExtraAnalysis?.()};}
  const isBusy=()=>Object.values(activity()).some(Boolean);
  function updateToken(info){if(!info)return '';let own='';if(settings.mode!=='api')try{own=JSON.stringify(U.extract(info.last.message,settings.mode,settings.mode==='body'?nativeMode()!=='额外模型解析':nativeMode()==='额外模型解析'));}catch{}const story=String(info.last.message||'').replace(/<UpdateVariable\b[^>]*>[\s\S]*?<\/UpdateVariable>/gi,'');return info.fingerprint.split('|').slice(0,3).join('|')+'|'+hash(story+'|'+own);}
  function cancelUpdate(){serial++;updating?.cancel?.();if(updating?.id)Promise.resolve(api('stopGenerationById')?.(updating.id)).catch(()=>{});updating=null;pendingUpdate=null;health.update={mode:settings.mode,state:'空闲'};}
  function schedule(delay=120){clearTimeout(timer);timer=setTimeout(()=>enqueue(()=>refresh()).catch(()=>{}),delay);}
  function enqueue(fn,origin=null){const pending=queue.then(()=>!stopped&&fn());queue=pending.catch(error=>{console.error('[万法宗]',error.message);health.detail=error.message;ui.feedback={message:error.message,level:'error',ref:origin,page:ui.page,dialog:modalIdentity()};ui.notice='';render();});return pending;}
  function modalIdentity(){return ui.city?'city':ui.modal?JSON.stringify([ui.modal.kind||'',ui.modal.collection||'',ui.modal.id||'',ui.modal.kicker,ui.modal.title]):'';}
  function localFeedback(){
    for(const e of shadow.querySelectorAll('[data-runtime-feedback]'))e.remove();
    const insert=(target,message,level='info',key='current')=>{if(!target)return;const p=doc.createElement('p');p.dataset.runtimeFeedback=key;p.className='wf-local-feedback '+level;p.setAttribute('role',level==='error'?'alert':'status');p.textContent=message;target.insertAdjacentElement('afterend',p);};
    for(const [record,message]of Object.entries(ui.recordFeedback||{})){
      const node=[...shadow.querySelectorAll('[data-collection][data-record-id]')].find(e=>e.dataset.collection+'|'+e.dataset.recordId===record);
      const inDialog=ui.modal?.collection+'|'+ui.modal?.id===record;
      const target=inDialog?shadow.querySelector('#wf-dialog .dialog-actions'):node?.querySelector('.study-actions')||node;
      insert(target,message.text,message.level,record);
    }
    const f=ui.feedback;if(f&&f.page===ui.page&&f.dialog===modalIdentity()){
      let target=F.find(shadow,f.ref);const dialog=shadow.querySelector('#wf-dialog');
      if(dialog?.open){
        const field=/地址|HTTP|URL/i.test(f.message)?'url':/模型名称/.test(f.message)?'model':/数量/.test(f.message)?'qty':/借阅天数|借阅日数/.test(f.message)?'days':/月数/.test(f.message)?'months':null;
        const input=field?dialog.querySelector('[data-field="'+field+'"]'):null;
        if(input){input.setAttribute('aria-invalid','true');target=input.closest('label')||input;}
        else if(/贡献|报价|费用|库存/.test(f.message))target=dialog.querySelector('[data-feedback-zone="price"]')||target;
        if(!dialog.contains(target))target=dialog.querySelector('.dialog-actions')||dialog.querySelector('.wf-form')||dialog.querySelector('.dialog-body');
      }
      else if(!target)target=shadow.querySelector('.page-intro')||shadow.querySelector('.masthead');
      if(target){target=target.closest('.study-actions,.dialog-actions')||target;insert(target,f.message,f.level);}
    }else if(ui.notice&&!ui.intent){insert(shadow.querySelector('#wf-dialog[open] .dialog-actions')||shadow.querySelector('#wf-dialog[open] .wf-form')||shadow.querySelector('.page-intro')||shadow.querySelector('.masthead'),ui.notice);}
  }
  function remove(){mount?.remove();mount=null;shadow=null;signature='';renderedDialog='';dialogOpener=null;for(const node of doc.querySelectorAll('[data-wanfa-frontend]'))node.remove();}
  function stopInjection(){try{injection?.uninject?.();api('uninjectPrompts')?.(['wanfa-activation','wanfa-state','wanfa-rules','wanfa-route-body','wanfa-route-extra']);}catch{}injection=null;}
  function contextPlan(info,phase='reply'){const s=info.data.stat_data,latest=[...info.messages].reverse().find(m=>m.role==='user'&&!m.is_hidden)?.message||'',input=doc.querySelector('#send_textarea')?.value||'';let intent=ui.intent?.chat===key&&(latest.includes(ui.intent.text)||!ui.intent.sent&&input.includes(ui.intent.text))?ui.intent:null;let paths=[];if(phase==='update')try{paths=U.extract(info.last.message,settings.mode,settings.mode==='body'?nativeMode()!=='额外模型解析':nativeMode()==='额外模型解析').map(o=>o.path);}catch{}return P.plan(s,{messages:info.messages,user:intent&&!intent.sent?intent.text:latest,intent,phase,story:info.last.message,paths});}
  function injectState(info){stopInjection();if(!relevant(info,true))return;const plan=contextPlan(info);health.context={topics:plan.topics,characters:plan.characters,topicCharacters:plan.topicCharacters,fullEntry:plan.fullEntry,local:plan.local};injection=api('injectPrompts')?.([{id:'wanfa-activation',position:'none',depth:0,role:'system',content:plan.markers.join('\n'),should_scan:true},{id:'wanfa-rules',position:'in_chat',depth:1,role:'system',content:plan.protocol,should_scan:false},{id:'wanfa-state',position:'in_chat',depth:1,role:'system',content:plan.summary,should_scan:false},...['body','extra'].map(mode=>({id:'wanfa-route-'+mode,position:'in_chat',depth:0,role:'system',content:U.instruction(settings.mode,mode==='extra'),should_scan:false,filter:()=>!!M()?.isDuringExtraAnalysis?.()===(mode==='extra')}))]);}
  async function write(transform,prejoin=false){if(isBusy())throw new Error('请等待当前回复与变量更新结束。');if(health.writeBlocked)throw new Error('变量保存曾被校验器改变，请先检查原卡与MVU，再重新启用脚本。');const fresh=read();if(!fresh?.data||!(prejoin?relevant(fresh):C.member(fresh.data.stat_data)))throw new Error('当前身份或聊天记录尚未确认。');const before=C.clone(fresh.data),after=transform(C.clone(before));if(!after)return false;if(read()?.fingerprint!==fresh.fingerprint)throw new Error('聊天或回复分支已切换，本次操作未写入。');writing=true;try{await M().replaceMvuData(after,{type:'message',message_id:fresh.last.message_id});const saved=read();if(saved?.fingerprint!==fresh.fingerprint){ui.notice='原聊天保存后已切换，请在对应分支核对记录。';return false;}if(JSON.stringify(saved.data?.stat_data?.万法宗)!==JSON.stringify(after.stat_data.万法宗)||JSON.stringify(saved.data?.stat_data?.主角)!==JSON.stringify(after.stat_data.主角)){health.writeBlocked=true;try{await M().replaceMvuData(before,{type:'message',message_id:fresh.last.message_id});}catch{}throw new Error('原卡校验器未完整保留万法宗记录，已停止继续结算并尝试还原，请检查MVU日志。');}current=saved;api('eventEmit')?.('daoyuan_mvu_manual_updated');return true;}finally{writing=false;}}
  function fill(text,details={}){const input=doc.querySelector('#send_textarea');if(!input)throw new Error('未找到酒馆输入框。');if(ui.intent&&!ui.intent.sent&&input.value.includes(ui.intent.text))throw new Error('已有待发送行动，请先发送或撤回本次草稿。');const base=input.value;ui.intent={chat:key,text,details,base,sent:false,anchor:current?.fingerprint};input.value=base.trim()?base+'\n'+text:text;ui.intent.inserted=input.value;input.dispatchEvent(new host.Event('input',{bubbles:true}));input.focus({preventScroll:true});ui.feedback=null;ui.notice='行动已填入聊天输入框，由你发送后交给剧情确认。';ui.modal=null;ui.city=false;render();injectState(current);}
  function queueUpdate(force=false,reroll=false){const info=read();if(!relevant(info)||!force&&settings.mode==='api'&&!settings.automatic)return;const token=updateToken(info);if(!force&&(lastUpdateFingerprint===token||pendingUpdate?.force&&pendingUpdate.token===token))return;pendingUpdate={token,force,reroll};schedule(220);}
  async function updateOwn(){if(!pendingUpdate||updating||isBusy()||health.writeBlocked)return;const job=pendingUpdate;pendingUpdate=null;const before=read();if(!relevant(before)||updateToken(before)!==job.token||!job.force&&job.token===lastUpdateFingerprint)return;const selected=contextPlan(before,'update'),reply={mode:settings.mode,messageId:before.last.message_id,fingerprint:before.fingerprint,loan:selected.loan,reroll:job.reroll};if(settings.mode==='api'&&!job.force&&!selected.needsUpdate){lastUpdateFingerprint=job.token;health.update={...reply,state:'本轮无宗门专题'};return;}const mode=settings.mode,ticket=++serial,generationId='wanfa-update-'+ticket+'-'+Date.now(),old=JSON.stringify(before.data.stat_data.万法宗);updating={id:generationId,ticket};health.update={...reply,state:job.reroll?'重跑中':'更新中'};render();try{let text=before.last.message;if(mode==='api'||job.reroll){const generate=api('generateRaw');if(!generate)throw new Error('酒馆助手未提供独立请求接口。');const canceled=new Promise((_,reject)=>{updating.cancel=()=>reject(new Error('本次更新已取消。'));});let timeout;try{text=await Promise.race([generate(U.request(settings,before.data.stat_data,before.messages,selected.apiRules,generationId,selected.apiState,job.reroll)),canceled,new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error('独立更新超时。')),90000);})]);}catch{throw new Error('模型未返回变量更新，请核对连接、网络或请求是否超时。');}finally{clearTimeout(timeout);}if(typeof text!=='string')throw new Error('模型未返回变量更新文本。');}if(stopped||ticket!==serial||mode!==settings.mode)return;const fresh=read();if(fresh?.fingerprint!==before.fingerprint||JSON.stringify(fresh.data?.stat_data?.万法宗)!==old)throw new Error('聊天、分支或记录已变化，更新未写入。');const parsed=U.extract(text,job.reroll?'api':mode,mode==='body'?nativeMode()!=='额外模型解析':nativeMode()==='额外模型解析');
    const leaseId=leaseReview(fresh).lease?.id||'';
    const ops=!leaseId&&(C.registration(before.data.stat_data).pending||reviewingRegistration(before))?U.registrationOperations(parsed,fresh.data.stat_data):parsed;
    if(job.reroll&&ops.some(op=>op?.op==='delta'))throw new Error('重跑返回了增量操作，为避免重复计算，本次未写入。');
    const scope=fresh.fingerprint.split('|').slice(0,3).join('|'),strict=mode==='api'||job.reroll,plan=U.applyOnce(fresh.data,ops,scope,strict,leaseId);if(plan.changed&&!await write(data=>U.applyOnce(data,ops,scope,strict,leaseId).data,true))throw new Error('当前回复已切换，请在原分支核对写入结果。');
    const previous=C.extension(fresh.data.stat_data),next=C.extension(plan.data.stat_data);
    const fields=[...new Set([...Object.keys(previous),...Object.keys(next)])].filter(k=>!k.startsWith('_')&&JSON.stringify(previous[k])!==JSON.stringify(next[k]));
    const loans=C.collection(next,'借阅').filter(([id,b])=>JSON.stringify(previous.借阅?.[id])!==JSON.stringify(b)).map(([id])=>id);
    lastUpdateFingerprint=job.token;health.update={...reply,state:fields.length?'更新成功':'本轮无变化',operations:plan.count,fields,loans};if(job.force)ui.notice='当前回复核对完毕，详见变量更新。';}catch(error){if(ticket!==serial)return;const detail=error instanceof SyntaxError?'返回的变量更新无法解析为 JSON。':error?.message||'保存宗门记录时发生错误。';
    health.update={...reply,state:'更新失败',detail};ui.notice='万法宗记录更新失败，详见变量更新。';}finally{if(ticket===serial){updating=null;current=read();render();injectState(current);}}}
  function modal(kicker,title,body,wide=false){ui.city=false;ui.modal={kicker,title,body,wide};render();}
  function rebuildModal(s){
    if(ui.modal?.kind==='workshop')ui.modal.body=V.workshopOffer(s,ui.modal.id,ui);
    if(ui.modal?.kind==='offer')ui.modal.body=V.offer(s,ui.modal.id,ui);
    if(ui.modal?.kind==='profile')ui.modal.body=V.profile(s);
    if(ui.modal?.kind==='experience')ui.modal.body=V.experienceDetails(s,ui.modal.id);
    if(ui.modal?.kind==='task-offer')ui.modal.body=V.taskOffer(s,ui.modal.id);
    if(ui.modal?.kind==='record')ui.modal.body=V.record(s,ui.modal.collection,ui.modal.id);
    if(ui.modal?.kind==='puppet-review')ui.modal.body=V.puppetReview(s,ui.puppetDraft,ui.puppetId);
    if(ui.modal?.kind==='puppet-roster')ui.modal.body=V.puppetRoster(s);
    if(ui.modal?.kind==='puppet-upgrade')ui.modal.body=V.puppetUpgrade(s,ui.modal.id,ui.modal.target);
    if(ui.modal?.kind==='yan-progress')ui.modal.body=V.yanDetails(s);
    if(ui.modal?.kind==='tournament')ui.modal.body=V.tournament(s);
    if(ui.modal?.kind==='calendar')ui.modal.body=V.calendar(s,ui);
    if(ui.modal?.kind==='settings')ui.modal.body=V.settings(settings,ui,health);
    if(ui.modal?.kind==='update-status')ui.modal.body=V.updateDetails(s,settings,health);
    if(ui.modal?.kind==='note')ui.modal.body=(ui.modal.date?'<p>所选日期 · '+V.E(ui.modal.date)+'</p>':
      '<p>已约定的事项有日期才排期，未知日期先保留待定。</p>')+
      '<textarea data-field="note" aria-label="修行记事" placeholder="写下事项、已约定时间与地点">'+
      V.E(ui.note||'')+'</textarea>'+V.button('拟写记事','save-note');
  }
  function render(){
    if(!current?.data||!(C.member(current.data.stat_data)||C.registration(current.data.stat_data).pending||C.leaseHandoffs(current.data.stat_data).length)){remove();return;}
    const target=doc.querySelector('.mes[mesid="'+current.last.message_id+'"] .mes_text');if(!target)return;
    if(!mount||!mount.isConnected){
      mount=doc.createElement('div');mount.setAttribute('data-wanfa-frontend','');mount.style.cssText='display:block;margin:16px 0 0';
      target.append(mount);shadow=mount.attachShadow({mode:'open'});bindWanfaCityPan(shadow);
      shadow.addEventListener('click',click);shadow.addEventListener('input',input);shadow.addEventListener('change',input);
      shadow.addEventListener('compositionend',input);
      shadow.addEventListener('submit',submitCalendarMonth);
      shadow.addEventListener('cancel',event=>{
        event.preventDefault();
        const picker=shadow.querySelector('.wf-calendar-picker[open]');
        if(picker){
          picker.open=false;picker.querySelector('summary').focus({preventScroll:true});return;
        }
        closeDialog();
      },true);
      signature='';
    }
    if(mount.parentElement!==target)target.append(mount);for(const node of doc.querySelectorAll('[data-wanfa-frontend]'))if(node!==mount)node.remove();
    health.currentFingerprint=current.fingerprint;mount.dataset.wanfaTheme=ui.theme;mount.dataset.ornaments='on';rebuildModal(current.data.stat_data);const html=V.render(current.data.stat_data,ui,settings,health),next=hash(html),identity=modalIdentity(),sameDialog=identity===renderedDialog;
    const saved=F.capture(shadow,mount),wasDialog=!!renderedDialog;
    const previousPage=shadow.querySelector('.page[data-panel]');
    if(previousPage)ui.pageOffsets[previousPage.dataset.panel]=previousPage.scrollTop;
    if(next!==signature){F.patch(shadow,html);signature=next;}
    const dlg=shadow.querySelector('#wf-dialog');
    if(identity&&dlg&&!dlg.open)dlg.showModal();else if(!identity&&dlg?.open)dlg.close();
    if(identity&&!sameDialog){const body=dlg.querySelector('.dialog-body,.city-image-scroll');if(body){body.scrollTop=0;body.scrollLeft=0;}}
    localFeedback();F.restore(shadow,saved,!identity||sameDialog);
    if(wasDialog&&!identity){const opener=F.find(shadow,dialogOpener);if(doc.activeElement!==doc.querySelector('#send_textarea')&&opener?.getClientRects().length)opener.focus({preventScroll:true});dialogOpener=null;}
    const page=shadow.querySelector('.page[data-panel]');
    if(page)page.scrollTop=ui.pageOffsets[page.dataset.panel]||0;
    renderedDialog=identity;
  }
  function input(event){const el=event.target,field=el.dataset?.field;if(!field)return;
    if(field==='puppet-upgrade-tier'){
      if(ui.modal?.kind==='puppet-upgrade'){ui.modal.target=Number(el.value);ui.feedback=null;render();}
      return;
    }
    if(field.startsWith('puppet-')){
      const next=puppets.input(ui.puppetDraft,field,el.value);
      if(event.isComposing){ui.puppetDraft=next;return;}
      if(next!==ui.puppetDraft)setPuppetDraft(next);
      else if(event.type==='compositionend')render();
      return;
    }
    if(['mode','url','model','key','tokens','automatic'].includes(field)){ui.settingsDraft??={...settings};ui.settingsDraft[field]=el.type==='checkbox'?el.checked:el.value;ui.feedback=null;if(field==='mode')render();}
    else if(field==='search'){ui.search=el.value;const box=shadow.querySelector('#wf-book-results');if(box)box.innerHTML=V.bookRows(current.data.stat_data,ui);}
    else{ui[field]=el.value;if(['qty','days','months'].includes(field)){ui.feedback=null;render();}}
  }
  function closeDialog(){
    const calendar=ui.modal?.returnToCalendar,roster=ui.modal?.returnToPuppetRoster;
    const parent=calendar||roster;
    ui.modal=parent?.modal||null;ui.city=false;ui.settingsDraft=null;ui.feedback=null;
    render();
    const body=parent&&shadow?.querySelector('.dialog-body');
    if(body){
      body.scrollTop=parent.scrollTop;
      const opener=roster?F.find(body,roster.opener):body.querySelector('.wf-calendar-day-head [data-action="note"]');
      (opener||(roster&&shadow.querySelector('#wf-dialog [data-action="close-dialog"]')))?.focus({preventScroll:true});
    }
  }
  function setPuppetDraft(next){
    if(next===ui.puppetDraft)return;
    ui.puppetDraft=next;ui.feedback=null;render();
  }
  function openPuppetBench(open){
    ui.page='workshop';ui.puppetOpen=open;ui.notice='';ui.modal=null;ui.city=false;
    render();
    shadow.querySelector(open?'#puppet-title':'[data-action=puppet-open]')?.focus({preventScroll:true});
  }
  function editPuppet(s,recordId){
    const record=C.extension(s).研造?.[recordId];
    if(!puppets.isProject([recordId,record])||!puppets.editable(record))throw Error('本案卷当前不可重拟，请查看实际进度。');
    ui.puppetDraft=puppets.draftFrom(record);ui.puppetId=recordId;ui.pageOffsets.puppet=0;
    openPuppetBench(true);
  }
  async function submitPuppet(mode,stamp){
    if(ui.modal?.kind!=='puppet-review')return;
    if(isBusy())throw Error('请等待当前回复与变量更新结束。');
    await prepareDraft();
    const fresh=read();
    if(!fresh?.data||fresh.fingerprint!==current?.fingerprint)throw Error('聊天分支已变化，请重新核对定制方案。');
    const projectId=ui.puppetId||id('傀儡研造');
    const action=puppets.action(fresh.data.stat_data,ui.puppetDraft,projectId,mode,stamp);
    ui.puppetId=projectId;fill(action.text,action.details);
  }
  async function submitPuppetUpgrade(mode,stamp){
    const modal=ui.modal;
    if(modal?.kind!=='puppet-upgrade')return;
    if(isBusy())throw Error('请等待当前回复与变量更新结束。');
    await prepareDraft();
    const fresh=read();
    if(!fresh?.data||modal.anchor!==fresh.fingerprint||fresh.fingerprint!==current?.fingerprint){
      throw Error('聊天分支或回复已变化，请重新打开傀儡一览核对。');
    }
    const action=puppets.upgradeAction(fresh.data.stat_data,modal.id,modal.target,id('傀儡研造'),mode,stamp);
    fill(action.text,action.details);
  }
  function setCalendarMonth(month){
    ui.month=month;ui.calendarDay=null;
    ui.calendarEra=ui.calendarYear=ui.calendarMonth=null;
    const picker=shadow.querySelector('.wf-calendar-picker');
    if(picker)picker.open=false;
    render();
  }
  function submitCalendarMonth(event){
    const form=event.target;
    if(!form.matches('[data-calendar-picker]'))return;
    event.preventDefault();
    const {era,year,month}=form.elements;
    const point=C.dateInfo((era?.valueAsNumber||'')+'元会历'+year.valueAsNumber+'年'+month.value+'月1日');
    if(!point)return;
    enqueue(()=>{
      if(ui.modal?.kind!=='calendar')return;
      setCalendarMonth(C.monthKey(point));
      shadow.querySelector('#wf-calendar-month-toggle')?.focus({preventScroll:true});
    }).catch(()=>{});
  }
  function offer(id){ui.qty=1;ui.days=1;const s=current.data.stat_data,type=V.offerType(s,C.extension(s).目录?.[id]||{});ui.quote={type,id,value:C.quote(s,type,id)};ui.modal={kicker:'目录 / 办理条件',title:C.extension(s).目录?.[id]?.名称||'目录已变化',kind:'offer',id,body:''};render();}
  async function discardDraft(removeText=true){const intent=ui.intent;if(!intent||intent.sent)return;const input=doc.querySelector('#send_textarea');if(removeText&&input){if(input.value===intent.inserted)input.value=intent.base;else input.value=input.value.replace(intent.text,'');input.dispatchEvent(new host.Event('input',{bubbles:true}));}if(intent.details.类型==='接取任务')await write(data=>C.cancelAccept(data,intent.details.编号));if(intent.details.类型==='界面办理')await write(data=>{const r=data.stat_data.万法宗.办理?.[intent.details.编号];if(r?.状态==='待确认'&&intent.details.操作!=='实际交付')r.状态='已撤销';return data;});ui.intent=null;ui.notice='本次草稿已撤回，原有输入保留。';render();injectState(current);}
  async function prepareDraft(){const input=doc.querySelector('#send_textarea');if(!input)throw new Error('未找到酒馆输入框。');if(ui.intent&&!ui.intent.sent){if(input.value.includes(ui.intent.text))throw new Error('已有待发送行动，请先发送或撤回本次草稿。');await discardDraft(false);}}
  function openWorkshop(recordId){const s=current.data.stat_data,f=C.extension(s).工坊?.[recordId];if(!f)return;ui.months=1;ui.quote={type:'工坊租借',id:recordId,value:C.quote(s,'工坊租借',recordId)};ui.modal={kicker:'百工 / 场地租借',title:f.名称,kind:'workshop',id:recordId,body:V.workshopOffer(s,recordId,ui)};render();}
  async function lodge(type,id,options={}){if(type!=='归还'&&(ui.quote?.type!==type||ui.quote?.id!==id))throw new Error('请先打开详情核对报价。');let receipt,rid=id.startsWith('办-')?id:idLocal();await write(data=>{const p=C.request(data,type,id,{...options,rid,expectedQuote:type==='归还'?undefined:ui.quote?.value});receipt=p.receipt;return p.data;});if(!receipt)return;const p=receipt._凭证;fill(type==='归还'?'我来归还《'+p.名称+'》，请值守执事核验。':type==='工坊租借'?'我想申请租借「'+p.名称+'」'+p.月数+'个月，先核对排期、设备和费用，再依规办理。':'我想按「'+type+'」方式申请「'+p.名称+'」'+p.数量+'份，请先核对身份、现货、费用及所需审批。',{类型:'界面办理',编号:rid,要求:'只补万法宗.办理对应状态、说明和结果；该笔贡献与所得由脚本结算，勿同时改主角同笔物资。'});ui.page='merit';ui.merit='办理记录';render();}
  const idLocal=()=>id('办');
  function click(event){const el=event.target.closest?.('[data-action]');if(!el||el.disabled)return;const a=el.dataset.action,recordId=el.dataset.id,origin=F.locator(el);if(!ui.modal&&!ui.city)dialogOpener=origin;enqueue(async()=>{const s=current?.data?.stat_data;
    if (!s) return;
    const pending=C.registration(s).pending,recovery=C.registrationRecovery(s);
    if((pending||recovery)&&a==='registration-review'){
      modal('宗籍 / 登记',recovery?'核对旧档宗籍':'核对名籍',
        '<p>请接引登记殿核对原名籍、有效令牌和已完成的手续。</p>'+
        '<div class="dialog-actions">'+V.button('拟写核对请求','registration-request',{},true)+'</div>');
      return;
    }
    if((pending||recovery)&&a==='registration-request'){
      await prepareDraft();
      const prior=recovery?'存档已按「'+C.role(s)+'」识别，请保持既有身份与实际修为，已办手续、令牌及奖励不重复发放。':'';
      fill('我想核对名籍。请接引登记殿核验万法宗原名籍、师承、有效令牌，以及已经完成的拜师或授位手续。已确认的正式宗籍请补登，仍有冲突则先列明差异。'+prior,{类型:'名籍核对',操作:'核对名籍'});
      return;
    }
    if (!C.member(s)) {
      const leases=C.leaseHandoffs(s);
      if(!pending&&!leases.length)return;
      if(a==='lease-handoff'){
        const lease=leases.find(row=>row.id===recordId);
        if(!lease)return;
        await prepareDraft();
        fill(C.leaseHandoffRequest(lease),{类型:'离籍工坊交接',编号:lease.id});
        return;
      }
      if(a==='withdraw-draft'&&['名籍核对','离籍工坊交接'].includes(ui.intent?.details?.类型)){await discardDraft();return;}
      if (!['page','yan-progress','theme','collapse','close-dialog'].includes(a) || a==='page'&&el.dataset.page!=='identity') return;
    }
    ui.feedback=null;
    if(a==='puppet-open'||a==='puppet-back'){openPuppetBench(a==='puppet-open');return;}
    if(a==='puppet-edit'){editPuppet(s,recordId);return;}
    if(a==='puppet-pick'){setPuppetDraft(puppets.pick(ui.puppetDraft,el.dataset.fieldKey,el.dataset.value));return;}
    if(a==='puppet-reset'){
      const record=ui.puppetId?C.extension(s).研造?.[ui.puppetId]:null;
      setPuppetDraft(record?puppets.draftFrom(record):puppets.initial());return;
    }
    if(a==='puppet-new'){ui.puppetId='';setPuppetDraft(puppets.initial());return;}
    if(a==='puppet-review'){
      const {issue}=puppets.plan(s,ui.puppetDraft,ui.puppetId);
      if(issue)throw Error(issue);
      ui.modal={kicker:'百工 / 傀儡定制',title:'核对研造方案',kind:'puppet-review',body:''};
      render();return;
    }
    if(a==='puppet-submit'){await submitPuppet(el.dataset.mode,el.dataset.quote);return;}
    if(a==='puppet-roster'){
      ui.modal={kicker:'宗籍 / 私人持有',title:'傀儡一览',kind:'puppet-roster',body:''};
      render();return;
    }
    const returnToPuppetRoster=ui.modal?.kind==='puppet-roster'?
      {modal:ui.modal,scrollTop:shadow.querySelector('.dialog-body')?.scrollTop||0,opener:origin}:null;
    if(a==='record'){
      const collection=el.dataset.collection,rec=C.extension(s)[collection]?.[recordId];
      ui.modal={kicker:'万法机关令 / 已有记录',title:rec?.名称||rec?.标题||'记录详情',kind:'record',
        collection,id:recordId,returnToPuppetRoster,body:''};
      render();
      if(returnToPuppetRoster)shadow.querySelector('#wf-dialog [data-action="close-dialog"]')?.focus({preventScroll:true});
      return;
    }
    if(a==='puppet-upgrade'){
      const offer=puppets.upgrade(s,recordId);
      if(!offer.record)throw Error(offer.issue);
      ui.modal={kicker:'宗籍 / 傀儡升阶',title:offer.record.名称||recordId,kind:'puppet-upgrade',id:recordId,
        target:offer.target,anchor:current.fingerprint,returnToPuppetRoster,body:''};
      render();
      shadow.querySelector('#wf-dialog [data-action="close-dialog"]')?.focus({preventScroll:true});
      return;
    }
    if(a==='puppet-upgrade-submit'){await submitPuppetUpgrade(el.dataset.mode,el.dataset.stamp||'');return;}
    if(a==='yan-progress'){ui.modal={kicker:'宗籍 / 私人往来',title:'嫣雨烟',kind:'yan-progress',body:''};render();return;}
    if(a==='theme'){ui.theme=ui.theme==='xuanqing'?'wood':'xuanqing';try{host.localStorage.setItem(themeKey,ui.theme);}catch{}render();shadow.querySelector('[data-action=theme]')?.focus({preventScroll:true});return;}if(a==='withdraw-draft'){await discardDraft();return;}if(['ask','save-note','accept','apply','rent','deliver','tournament-action','practice-action','experience-action','task-refresh'].includes(a))await prepareDraft();if(a==='practice-action'){const action=C.practiceAction(s,el.dataset.kind);fill(action.text,action.details);return;}if(a==='cancel-accept'){await write(data=>C.cancelAccept(data,recordId));if(ui.intent?.details?.类型==='接取任务'&&ui.intent.details.编号===recordId)await discardDraft();ui.recordFeedback['任务|'+recordId]={text:'待确认接取已撤回，未开始任务计时。',level:'success'};ui.notice='';render();return;}if(a==='page'){if(el.dataset.page==='workshop')ui.puppetOpen=false;if(el.dataset.page==='city'&&ui.page!=='city')ui.atlasDistrict=null;ui.page=el.dataset.page;ui.search='';ui.notice='';ui.modal=null;render();injectState(current);return;}if(a==='collapse'){ui.open=!ui.open;render();return;}if(a==='close-dialog'){closeDialog();return;}if(a==='atlas-view'){
      if(['panorama','map'].includes(el.dataset.view)){ui.atlasView=el.dataset.view;render();}
      return;
    }
    if(a==='atlas-district'){
      const district=Number(el.dataset.district);
      if(Number.isInteger(district)&&wanfaCityDistricts[district]){ui.atlasDistrict=district;render();}
      return;
    }
    if(a==='city-image'||a==='city-view'){
      const view=el.dataset.view;
      if(!['panorama','map'].includes(view)||view===ui.city)return;
      ui.city=view;ui.modal=null;ui.zoom=false;render();
      shadow.querySelector('#wf-city-image-scroll')?.scrollTo(0,0);
      return;
    }
    if(a==='zoom'&&ui.city){ui.zoom=!ui.zoom;render();return;}
    if(a==='profile'){ui.modal={kicker:'宗籍 / 已确认记录',title:s.主角.姓名||'名籍待核对',kind:'profile',body:''};render();return;}if(a==='tournament'){ui.modal={kicker:'临渊台 / 门内大比',title:'循期而比，以法相印',kind:'tournament',body:''};render();return;}if(a==='tournament-action'){if(isBusy())throw new Error('请等待当前回复与变量更新结束。');const fresh=read();if(fresh?.fingerprint!==current?.fingerprint)throw new Error('聊天分支已变化，请重新查看大比。');const action=C.tournamentAction(fresh.data.stat_data,el.dataset.kind);fill(action.text,action.details);return;}
    if(a==='calendar'){
      ui.modal={kicker:'万法机关令',title:'修行岁序',kind:'calendar',wide:true,body:''};setCalendarMonth('');return;
    }
    if(a==='month'){setCalendarMonth(C.shiftMonth(s,ui.month,Number(el.dataset.step)));return;}
    if(a==='calendar-today'){setCalendarMonth('');return;}
    if(a==='calendar-day'){
      ui.calendarDay={ms:Number(el.dataset.value),calendar:el.dataset.calendar};
      render();return;
    }
    if(a==='note'){
      const returnToCalendar=ui.modal?.kind==='calendar'?
        {modal:ui.modal,scrollTop:shadow.querySelector('.dialog-body').scrollTop}:null;
      ui.modal={kicker:'修行岁序',title:'修行记事',kind:'note',date:el.dataset.date||'',returnToCalendar,body:''};
      render();return;
    }
    if(a==='save-note'){
      const note=C.str(ui.note).trim(),date=ui.modal?.date;
      if(!note)throw new Error('请先写下事项。');
      const context=date?'如事项未另写日期，按所选的'+date+'登记。':'';
      fill('我想将这件事记入万法机关令岁序：'+note+'。'+context+
        '请只记录已确认内容，未知会期保留待排期，不推进时间。',{类型:'记事'});
      ui.note='';return;
    }
    if(a==='agenda'){const row=C.agenda(s).find(v=>v.id===recordId);if(row)modal('手头事务',row.标题,'<p>'+V.br(row.时间||'待排期')+'</p><p>'+V.br(row.说明)+'</p>'+V.button('核对安排','ask',{text:'我想核对「'+row.标题+'」的安排与实际进度，不自动完成或结算。'}));return;}if(a==='ask'){fill(el.dataset.text,{类型:'问询',页面:ui.page});return;}if(a==='experience'){const e=C.experiences(s).find(v=>v.id===recordId);if(!e)throw Error('事件记录已变化，请重新查看。');ui.modal={kicker:'当前经历 / 已确认进度',title:e.name,kind:'experience',id:recordId,body:''};render();return;}if(a==='experience-action'){const action=C.experienceAction(s,recordId);fill(action.text,action.details);return;}if(a==='task-offer'){const t=C.extension(s).任务?.[recordId];if(!t)throw Error('任务记录已变化。');ui.modal={kicker:'任务功德堂 / 已确认委托',title:t.名称||recordId,kind:'task-offer',id:recordId,body:''};render();return;}if(a==='task-kind'){ui.taskKind=el.dataset.value;render();return;}if(a==='task-refresh'){fill('我想向任务功德堂查看另一批适合我的可接任务，默认三条，按实际新公告与发布情况核验。只调整未接取挂牌，保留撤榜记录；不覆盖进行中、待确认接取、待结算或已完成任务，不重掷同一任务报酬。',{类型:'问询',页面:'merit',操作:'刷新任务'});return;}if(a==='task-filter'){ui.tasks=el.dataset.value;ui.taskKind='全部类型';render();return;}if(a==='merit-filter'){ui.merit=el.dataset.value;render();injectState(current);return;}if(a==='offer'){offer(recordId);return;}if(a==='apply'){await lodge(el.dataset.type,recordId,{qty:Number(ui.qty??1),days:Number(ui.days??1)});return;}if(a==='accept'){let name='';await write(data=>{const next=C.accept(data,recordId);name=next.stat_data.万法宗.任务[recordId].名称;return next;});fill('我想接取「'+name+'」这项事务，请先核验资格、工作要求、期限和报酬；确认接取成功后再记录实际接取时间并开始任务计时。',{类型:'接取任务',编号:recordId});ui.page='merit';ui.merit='任务';ui.tasks='待接取';render();return;}if(a==='cancel'){await write(data=>{const r=data.stat_data.万法宗.办理?.[recordId];if(!C.openReceipt(r)||r.结果?.实际交付===true)throw new Error('此申请已不处于可撤销状态。');r.状态='已撤销';return data;});ui.recordFeedback['办理|'+recordId]={text:'申请已撤销，未扣款。',level:'success'};ui.notice='';render();return;}if(a==='price'){
      const saved=await write(data=>{
        const receipt=C.extension(data.stat_data).办理?.[recordId];
        if(String(receipt?.结果?.报价编号||'')!==el.dataset.quote)throw new Error('报价凭据已变化，请重新查看。');
        return C.confirmPrice(data,recordId,Number(el.dataset.amount));
      });
      if(saved)ui.recordFeedback['办理|'+recordId]={text:'费用已确认。下一步可拟写领取行动，交付后结算。',level:'success'};
      ui.notice='';render();
      if(saved)[...shadow.querySelectorAll('[data-action=deliver]')].find(el=>el.dataset.id===recordId)?.focus({preventScroll:true});
      schedule();return;
    }
    if(a==='deliver'){
      const receipt=C.extension(s).办理?.[recordId],step=C.strategicStep(s,receipt);
      if(!step?.canDeliver)throw new Error('办理状态已变化，请重新核对。');
      const p=receipt._凭证;
      fill('我来按已确认的本次 '+step.price+' 点贡献费用，领取「'+p.名称+'」'+p.数量+'份。请核对领取条件与实物交接。',{类型:'界面办理',操作:'实际交付',编号:recordId});
      return;
    }if(a==='workshop'){openWorkshop(recordId);return;}if(a==='rent'){await lodge('工坊租借',recordId,{months:Number(ui.months??1)});return;}if(a==='roots'){const x=C.extension(s).后天灵根;modal('后天入道 / 条件与代价','器灵根与丹灵根','<p>无先天灵根者适用器灵根；丹灵根用于已有先天灵根者补全属性。器灵根亦可用于先天资质极劣且核验适配者。申请人须知悉命门、修行限制与契约，明确同意后才施术。</p><p>凡人施术成功即入炼气一层，经核验与正式登记后入外门。</p>'+(x?'<p>现有记录：'+V.value(x)+'</p>':'<p>目前没有已确认的施术记录。</p>')+V.button('问询适配与契约','ask',{text:'我想了解后天灵根适配、缺陷、完整契约与准备条件。先解释并等待我的选择，不替我签契、施术或改写境界。'}));return;}if(a==='update-status'){ui.modal={kicker:'万法机关令 / 当前回复',title:'变量更新',kind:'update-status',body:''};render();return;}if(a==='settings'){ui.settingsDraft={...settings};ui.modal={kicker:'万法机关令 / 更新设置',title:'记录随剧情更新',kind:'settings',body:''};render();return;}if(a==='save-settings'){const next=U.validate(ui.settingsDraft||settings);cancelUpdate();settings=next;host.localStorage.setItem(settingsKey,JSON.stringify(settings));lastUpdateFingerprint='';ui.settingsDraft=null;ui.modal=null;ui.notice='万法宗更新通道已保存。';injectState(current);render();queueUpdate(settings.mode!=='api'||settings.automatic);return;}if(a==='reroll-update'){if(isBusy()||updating)throw new Error('请等待当前回复与变量更新结束。');if(health.writeBlocked)throw new Error('写入已暂停，请检查原卡与 MVU 后重新启用脚本。');queueUpdate(true,true);ui.notice='已安排重跑当前回复的万法宗变量。';render();return;}if(a==='update-now'){if(health.writeBlocked)throw new Error('写入已暂停，请检查原卡与 MVU 后重新启用脚本。');queueUpdate(true);ui.notice='已安排核对当前回复。';render();return;}},origin).catch(()=>{});}
  async function settleReady(){if(isBusy()||health.writeBlocked||!C.member(current?.data?.stat_data))return;const adoption=C.adoptStoryTasks(current.data);if(adoption.changed)await write(()=>adoption.data);for(const [rid,r]of C.collection(C.extension(current.data.stat_data),'办理'))if(r.状态==='已批准'){const step=C.strategicStep(current.data.stat_data,r);if(step&&!step.canSettle)continue;try{let changed=false,label='';const saved=await write(data=>{const p=C.settle(data,rid);changed=p.changed;label=p.label;return p.changed?p.data:null;});if(changed&&saved){ui.recordFeedback['办理|'+rid]={text:'「'+label+'」已办妥，费用与所得已一并登记。',level:'success'};
      const type=r._凭证?.类型;if(['借阅','归还'].includes(type)){
        const u=health.update.fingerprint===current.fingerprint?health.update:{};
        health.update={...u,mode:settings.mode,fingerprint:current.fingerprint,messageId:current.last.message_id,loan:true,state:'更新成功',fields:[...new Set([...(u.fields||[]),'办理','借阅'])],loans:[...new Set([...(u.loans||[]),type==='借阅'?rid:r._凭证.对象])]};
      }
    }}catch(error){ui.recordFeedback['办理|'+rid]={text:'办理暂缓：'+error.message,level:'error'};}}
    for(const [tid,t]of C.collection(C.extension(current.data.stat_data),'任务'))if(t.状态==='待结算'&&!t._已结算){try{let kind='';await write(data=>{const p=C.settleTask(data,tid);kind=p.kind;return p.changed?p.data:null;});if(kind)ui.recordFeedback['任务|'+tid]={text:kind==='非贡献奖励'?'已兑现的任务奖励已归档。':'任务贡献已一次结算。',level:'success'};}catch(error){ui.recordFeedback['任务|'+tid]={text:'结算暂缓：'+error.message,level:'error'};}}}
  async function refresh(force=false){activity();if(stopped||writing||busy&&!force)return;const info=read();if(info?.ctx.key!==key){cancelUpdate();key=info?.ctx.key||'';lastUpdateFingerprint='';remove();stopInjection();ui=initialUi();health.writeBlocked=false;}current=info;health.chatId=info?.ctx.key||'';health.messageId=info?.last.message_id??null;health.sect=info?.data?.stat_data?.主角?.宗门||'';if(!info?.data){health.member=false;remove();stopInjection();health.phase=info?'waiting-variables':'waiting-chat';return;}health.member=C.member(info.data.stat_data);
    if(C.registration(info.data.stat_data).pending){
      if(health.phase!=='pending-registration'){
        cancelUpdate();stopInjection();ui.page='identity';ui.puppetOpen=false;ui.modal=null;ui.city=false;
      }
      health.phase='pending-registration';
      health.detail='宗籍待核对';
      render();
      injectState(info);
      if(!isBusy()&&reviewingRegistration(info)){
        queueUpdate();
        await updateOwn();
        if(C.member(current?.data?.stat_data))schedule(0);
      }
      return;
    }
    if(C.leaseHandoffs(info.data.stat_data).length){
      if(health.phase!=='lease-handoff'){
        cancelUpdate();stopInjection();ui.page='identity';ui.puppetOpen=false;ui.modal=null;ui.city=false;
      }
      health.phase='lease-handoff';health.detail='旧租约待交接';
      render();injectState(info);
      if(!isBusy()&&leaseReview(info).lease){
        queueUpdate();await updateOwn();
        if(!C.leaseHandoffs(current?.data?.stat_data).length)schedule(0);
      }
      return;
    }
    if(!health.member){remove();injectState(info);health.phase='idle';if(relevant(info)&&!isBusy()){queueUpdate();await updateOwn();}return;}if(!isBusy()&&!health.writeBlocked){const seeded=C.seed(info.data);if(seeded.changed)await write(()=>seeded.data);}injectState(current);render();health.phase='ready';health.detail='已连接当前聊天分支';if(!isBusy()){await settleReady();if(!lastUpdateFingerprint&&!pendingUpdate)queueUpdate();await updateOwn();if(!isBusy())await settleReady();current=read();render();injectState(current);}}
  for(let i=0;i<100&&!stopped;i++){if(['getChatMessages','injectPrompts','eventOn'].every(n=>api(n)))break;await new Promise(resolve=>setTimeout(resolve,250));}
  if(!['getChatMessages','injectPrompts','eventOn'].every(n=>api(n)))throw new Error('酒馆助手接口未就绪，请检查脚本日志。');
  if(api('waitGlobalInitialized')){health.phase='waiting-mvu';const value=await api('waitGlobalInitialized')('Mvu');if(value?.getMvuData&&value?.replaceMvuData)sharedMvu=value;}
  for(let i=0;i<100&&!stopped;i++){if(M()?.getMvuData&&M()?.replaceMvuData)break;await new Promise(resolve=>setTimeout(resolve,250));}
  if(!M()?.getMvuData||!M()?.replaceMvuData)throw new Error('原卡MVU未连接，请确认原MVU脚本已开启。');
  const on=api('eventOn'),events=window.tavern_events||host.tavern_events||{},hold=h=>{if(h?.stop)stops.push(()=>h.stop());else if(typeof h==='function')stops.push(h);},nativeRoots=new WeakMap();
  for(const name of ['MESSAGE_SWIPED','MESSAGE_SENT','MESSAGE_RECEIVED','MESSAGE_EDITED','MESSAGE_DELETED','MESSAGE_UPDATED','MESSAGE_SWIPE_DELETED','MORE_MESSAGES_LOADED','CHARACTER_MESSAGE_RENDERED','USER_MESSAGE_RENDERED'])if(events[name])hold(on(events[name],()=>schedule()));
  if(events.MESSAGE_SENT)hold(on(events.MESSAGE_SENT,()=>{const latest=[...(read()?.messages||[])].reverse().find(m=>m.role==='user')?.message||'';if(ui.intent){if(latest.includes(ui.intent.text)){ui.intent.sent=true;ui.notice='行动已发送，等待剧情确认。';}else ui.intent=null;}const fresh=read();if(fresh)injectState(fresh);render();}));
  if(events.CHAT_CHANGED)hold(on(events.CHAT_CHANGED,()=>{cancelUpdate();busy=false;mvuBusy=false;remove();stopInjection();current=null;key='';schedule(30);}));
  for(const name of ['MESSAGE_RECEIVED','MESSAGE_EDITED','MESSAGE_UPDATED'])if(events[name])hold(on(events[name],()=>queueUpdate()));
  if(events.MESSAGE_SWIPED)hold(on(events.MESSAGE_SWIPED,()=>{cancelUpdate();lastUpdateFingerprint=updateToken(read());ui.modal=null;ui.city=false;ui.intent=null;ui.puppetId='';ui.puppetDraft=puppets.initial();ui.feedback=null;ui.recordFeedback={};ui.notice='已切换回复分支，按本分支记录显示。';}));
  if(events.GENERATION_STARTED)hold(on(events.GENERATION_STARTED,(_type,options,dryRun)=>{if(!dryRun&&!options?.dryRun)busy=true;}));
  if(events.GENERATION_AFTER_COMMANDS)hold(on(events.GENERATION_AFTER_COMMANDS,async()=>{await queue;await refresh(true);}));
  for(const name of ['GENERATION_ENDED','GENERATION_STOPPED'])if(events[name])hold(on(events[name],()=>{busy=false;if(!M()?.isDuringExtraAnalysis?.())mvuBusy=false;schedule(160);}));
  if(M().events?.VARIABLE_UPDATE_STARTED)hold(on(M().events.VARIABLE_UPDATE_STARTED,()=>{mvuBusy=true;}));
  if(M().events?.COMMAND_PARSED){const filter=(data,commands)=>{const info=read();if(!relevant(info)&&!C.member(data?.stat_data))return;if(data&&typeof data==='object'&&!nativeRoots.has(data)){const present=info?.data?.stat_data?.万法宗||data.stat_data?.万法宗;nativeRoots.set(data,present?C.clone(present):null);}U.filter(commands);};hold(on(M().events.COMMAND_PARSED,filter));hold(on(M().events.COMMAND_PARSED+'_ended_for_zod',filter));}
  if(M().events?.VARIABLE_UPDATE_ENDED)hold(on(M().events.VARIABLE_UPDATE_ENDED,(data,previous)=>{if(!data?.stat_data||!previous?.stat_data)return;if(nativeRoots.has(data)||previous.stat_data.万法宗){const present=nativeRoots.has(data)?nativeRoots.get(data):previous.stat_data.万法宗;if(present)data.stat_data.万法宗=C.clone(present);else delete data.stat_data.万法宗;if(data.display_data){if(present)data.display_data.万法宗=C.clone(present);else delete data.display_data.万法宗;}if(data.delta_data)delete data.delta_data.万法宗;}queueUpdate();}));
  const done=new Set([M().events?.VARIABLE_UPDATE_ENDED,M().events?.BEFORE_MESSAGE_UPDATE]);if(M().events?.VARIABLE_UPDATE_ENDED)done.add(M().events.VARIABLE_UPDATE_ENDED+'_for_zod');for(const name of done)if(name)hold(on(name,()=>{mvuBusy=false;queueUpdate();schedule(160);}));
  hold(on('daoyuan_mvu_manual_updated',()=>{if(!writing)schedule();}));
  const observer=new host.MutationObserver(()=>{if(!writing&&(mount&&!mount.isConnected||!mount&&(health.member||['pending-registration','lease-handoff'].includes(health.phase))))schedule(150);});observer.observe(doc.body||doc.documentElement,{childList:true,subtree:true});
  const stateSignature=info=>JSON.stringify([info?.data?.stat_data?.主角,info?.data?.stat_data?.万法宗,
    info?.data?.stat_data?.世界?.当前时间,info?.data?.stat_data?.世界?.当前地点,
    info?.data?.stat_data?.事件?.嫣雨烟故事线,info?.data?.stat_data?.人物?.嫣雨烟?.好感,
    info?.data?.stat_data?.道侣?.嫣雨烟?.亲密,!!info?.data?.stat_data?.道侣?.嫣雨烟]);
  const reconnect=setInterval(()=>{if(stopped||writing)return;const wasBusy=busy||mvuBusy;activity();if(!busy){const fresh=read();if(wasBusy&&!mvuBusy||fresh?.fingerprint!==current?.fingerprint||stateSignature(fresh)!==stateSignature(current)||mount&&!mount.isConnected||health.phase==='starting')schedule(0);}},1800);
  function dispose(){cancelUpdate();stopped=true;clearTimeout(timer);clearInterval(reconnect);observer.disconnect();for(const stop of stops)try{stop();}catch{}remove();V.disposeCity();stopInjection();if(host[KEY]===dispose)delete host[KEY];if(host.__wanfa===debug)delete host.__wanfa;}
  const debug={context:()=>current?.data?C.clone(contextPlan(current)):null,health:()=>({...health}),snapshot:()=>current?.data?C.clone(current.data):null,refresh:()=>enqueue(()=>refresh(true)),dispose};host[KEY]=dispose;host.__wanfa=debug;window.addEventListener('pagehide',dispose,{once:true});await refresh(true);
}

await runWanfa({"css":"\n:host{--bg:#e4d8c1;--paper:#f5eddd;--raised:#eadcc1;--deep:#e8d6b5;--ink:#493827;--muted:#735e45;--faint:#746045;--line:#cbb994;--gold:#89632f;--jade:#987846;--serif:\"Noto Serif SC\",\"Source Han Serif SC\",\"STSong\",\"SimSun\",serif;--sans:\"Microsoft YaHei\",\"PingFang SC\",sans-serif}\n*{box-sizing:border-box}:host{margin:0;background:radial-gradient(ellipse at 20% 0,#b7966126,transparent 55%),var(--bg);color:var(--ink);font:14px/1.7 var(--sans);min-height:100vh;padding:27px 30px 46px}button,input,select,textarea{font:inherit}button{color:inherit;cursor:pointer}button:disabled{cursor:default;opacity:.5}a{color:inherit}button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid var(--gold);outline-offset:4px}button{touch-action:manipulation}svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round;flex:none}.icon-defs{position:absolute;width:0;height:0;overflow:hidden}.preview-bar{max-width:1150px;margin:0 auto 20px;display:flex;align-items:center;justify-content:space-between;font-size:12px;color:var(--faint);letter-spacing:1px}.preview-bar>div{display:flex;align-items:center;gap:25px}.preview-dot{display:inline-block;width:5px;height:5px;background:var(--jade);border-radius:50%;margin-right:8px;vertical-align:middle}.role-label{font-size:11px;letter-spacing:0}.role-label select{margin-left:10px;background:#f2e7d0;color:var(--muted);border:1px solid var(--line);padding:4px 9px;border-radius:3px;font-size:12px}.device{max-width:1150px;margin:auto;border:1px solid #b8a078;box-shadow:0 24px 90px #61442224;background:var(--paper);position:relative;border-radius:5px;overflow:hidden}.device:before{content:\"\";height:3px;position:absolute;inset:0 0 auto;background:linear-gradient(90deg,#b59b6d,var(--gold),#b59b6d)}.masthead{padding:25px 32px 23px;display:flex;align-items:center;justify-content:space-between;gap:20px;background:radial-gradient(ellipse at 30% -70%,#ba8f4430,transparent 65%)}.brand{display:flex;gap:16px;align-items:center}.brand-mark{width:53px;height:60px;border:1px solid #98733a;color:var(--gold);display:grid;place-items:center;clip-path:polygon(14% 0,86% 0,100% 12%,100% 88%,86% 100%,14% 100%,0 88%,0 12%);background:linear-gradient(130deg,#aa895a12,transparent)}.brand-mark svg{width:35px;height:40px;stroke-width:.85}.brand h1{font:600 26px/1.3 var(--serif);letter-spacing:5px;margin:0 0 5px}.brand p{font-size:11px;letter-spacing:3px;color:var(--gold);margin:0}.head-right{display:flex;align-items:center;gap:25px}.world-time{text-align:right}.world-time>span{display:block;font-size:12px;letter-spacing:1px;color:var(--muted)}.world-time small{color:var(--faint);font-size:11px}.icon-btn{width:35px;height:35px;border:1px solid var(--line);background:none;display:inline-grid;place-items:center;border-radius:3px}.icon-btn:hover{border-color:var(--gold);color:var(--gold)}.nav{display:grid;grid-template-columns:repeat(6,1fr);padding:0 24px;border-block:1px solid var(--line);background:#e5d5b5aa}.nav button{display:flex;align-items:center;justify-content:center;gap:10px;position:relative;padding:16px 0;border:0;background:none;color:#735d42;font-size:14px;letter-spacing:3px}.nav button svg{width:18px;height:18px;opacity:.7}.nav button.active{color:var(--gold);background:linear-gradient(0deg,#b8975d20,transparent)}.nav button.active:after{content:\"\";position:absolute;bottom:-1px;width:63px;height:2px;background:var(--gold)}.nav button.active svg{opacity:1}.nav button:hover{color:var(--ink)}.page{padding:29px 33px 32px;min-height:600px;animation:page-in .2s ease-out}.page-intro{display:flex;justify-content:space-between;align-items:center;margin-bottom:23px}.eyebrow{font-size:10px;color:var(--faint);letter-spacing:2px}.page-intro h2{font:500 26px/1.5 var(--serif);letter-spacing:3px;margin:3px 0 0}.quiet-link{border:0;background:none;color:var(--muted);padding:4px 0;font-size:12px;display:inline-flex;gap:8px;align-items:center}.quiet-link svg{width:15px;height:15px}.quiet-link:hover{color:var(--gold)}.id-card{border:1px solid #b9a17a;background:linear-gradient(110deg,#ead8b5 0%,#f0e2c7 53%,#e8d5b0 100%);padding:25px 28px;display:grid;grid-template-columns:100px 1fr 210px;gap:25px;position:relative;overflow:hidden}.id-card:before,.id-card:after{content:\"\";position:absolute;width:270px;height:270px;border:1px solid #8c66362b;border-radius:50%;right:-75px;top:-155px;pointer-events:none}.id-card:after{width:290px;height:290px;right:-85px;top:-165px;border-style:dashed}.personal-token{width:84px;height:111px;position:relative;display:grid;place-items:center;background:linear-gradient(125deg,#ad7c3440,#a77c3520);border:1px solid #9c7b44;box-shadow:inset 0 0 0 4px #e6d0a5,inset 0 0 0 5px #91704488;border-radius:13px 13px 5px 5px;align-self:center}.personal-token:before{content:\"\";position:absolute;inset:12px;border:1px solid #98703970;border-radius:50% 50% 5px 5px}.personal-token .token-name{font:400 28px var(--serif);color:#704c24;writing-mode:vertical-rl;letter-spacing:6px;z-index:1}.personal-token:after{content:\"\";position:absolute;width:4px;height:4px;border:1px solid #95713f;border-radius:50%;top:7px}.id-info h3{font:500 28px/1.3 var(--serif);letter-spacing:4px;margin:2px 0 9px}.inline-tag{font:11px var(--sans);letter-spacing:1px;color:var(--gold);display:inline-block;border:1px solid #a17d466e;padding:4px 7px;margin-left:13px;vertical-align:middle}.id-subtitle{color:#745e3f;font-size:12px;margin:0 0 15px;letter-spacing:1px}.id-facts{display:flex;gap:26px;margin:0;font-size:11px}.id-facts div{display:flex;gap:8px}.id-facts dt{color:var(--faint)}.id-facts dd{margin:0;color:#5c4932}.credit{border-left:1px solid #bba37a99;padding-left:26px;display:flex;flex-direction:column;justify-content:center;z-index:1}.credit-label{font-size:11px;letter-spacing:2px;color:#735b3c}.credit strong{font:400 33px/1.4 Georgia,serif;color:#805525;letter-spacing:1px}.credit small{font-size:10px;color:#746044}.credit .quiet-link{margin-top:8px;color:var(--gold);font-size:11px}.home-grid{display:grid;grid-template-columns:minmax(0,1.85fr) minmax(265px,1fr);gap:26px;margin-top:26px}.section-title{display:flex;align-items:center;justify-content:space-between;margin:0 0 13px}.section-title h3{font:500 17px var(--serif);letter-spacing:2px;margin:0;display:flex;align-items:center;gap:10px}.section-title h3 svg{width:17px;height:17px;color:var(--gold)}.section-title small{font-size:10px;color:var(--faint);letter-spacing:1px}.study-card{padding:23px;border:1px solid var(--line);background:#eee1c6;position:relative;overflow:hidden;min-height:210px}.study-card .study-drawing{position:absolute;right:-15px;top:6px;width:178px;height:178px;opacity:.24;color:#9b743d;stroke-width:.6;pointer-events:none}.study-kind{font-size:10px;letter-spacing:1px;color:var(--gold);display:flex;gap:10px;align-items:center}.study-kind:before{content:\"\";display:block;width:4px;height:4px;background:var(--gold);transform:rotate(45deg)}.study-card h4{font:500 23px var(--serif);letter-spacing:2px;margin:13px 0 9px}.study-card p{color:#715b41;font-size:12px;max-width:370px;line-height:1.9;margin:0}.study-actions{display:flex;align-items:center;gap:18px;margin-top:21px}.btn{border:1px solid #a58a57;background:#d9c08f;color:#553b20;border-radius:2px;padding:8px 16px;font-size:12px;display:inline-flex;gap:8px;align-items:center;justify-content:center;line-height:1.5}.btn svg{width:14px;height:14px}.btn:hover{background:#d0b47e;border-color:var(--gold)}.btn.secondary{background:transparent;color:var(--muted);border-color:var(--line)}.text-btn{background:none;border:0;color:var(--gold);font-size:12px;padding:5px 0}.text-btn:hover{color:#67451f}.task-section{margin-top:27px}.task-list{border:1px solid var(--line);background:#f4eada}.task-row {\n  display: grid;\n  grid-template-columns: 38px minmax(0, 1fr) auto;\n  gap: 13px;\n  align-items: center;\n  padding: 16px 18px;\n  border-bottom: 1px solid #c8b58e88;\n}.task-row:last-child{border:0}.task-glyph {\n  display: grid;\n  place-items: center;\n  width: 100%;\n  min-height: 34px;\n  padding: 2px 3px;\n  background: #ae8a4118;\n  border: 1px solid #ae8b4d88;\n  color: #81632e;\n  font: 14px/1.3 var(--serif);\n  text-align: center;\n  white-space: nowrap;\n}.task-glyph.borrow{background:#b4935715;color:#7a5d2e;border-color:#ab8b4f88}.task-glyph.date{background:#a48b6911;color:#876135;border-color:#a18a5c88}.task-row h4{font-size:12px;font-weight:400;margin:0 0 4px;letter-spacing:.4px}.task-row p{font-size:10px;color:var(--faint);margin:0}.task-row>button{background:none;border:0;color:var(--muted);font-size:11px;min-height:35px}.task-row>button svg{width:15px;height:15px}.status-dot{display:inline-block;width:4px;height:4px;background:#98733e;border-radius:50%;margin-right:5px;vertical-align:middle}.news-box{border:1px solid var(--line);background:#f6eddb;padding:4px 19px}.news-item{padding:15px 0;border-bottom:1px solid #c8b58e88}.news-item:last-child{border:0}.news-meta{display:flex;justify-content:space-between;align-items:center;font-size:9px;color:var(--faint);letter-spacing:.7px}.news-meta .news-type{color:#84602d}.news-item h4{font-weight:400;font-size:13px;margin:7px 0 5px}.news-item p{font-size:11px;color:#756048;margin:0;line-height:1.85}.news-item button{margin-top:7px;font-size:10px}.city-card{position:relative;border:1px solid #b9a17a;display:block;width:100%;padding:0;text-align:left;margin-top:24px;background:#e3cfaa;overflow:hidden}.city-card>img{display:block;width:100%;height:135px;object-fit:cover;object-position:center 46%;transition:transform .5s}.city-card:hover>img{transform:scale(1.04)}.city-card .city-copy{padding:13px 15px;display:flex;align-items:center;justify-content:space-between;background:#efe1c5}.city-copy small{display:block;font-size:9px;color:var(--faint);letter-spacing:1.7px}.city-copy strong{display:block;font:400 17px/1.7 var(--serif);letter-spacing:2px;color:#785329}.city-copy>span:last-child{color:var(--gold)}.city-copy svg{width:17px;height:17px}.city-note{font-size:10px;color:var(--faint);margin:9px 1px 0}.bottom-note{display:flex;align-items:center;gap:12px;padding:18px 0 0;margin-top:23px;border-top:1px solid #c4ae8588;color:var(--faint);font-size:10px;letter-spacing:.7px}.bottom-note svg{width:14px;height:14px;color:#98753e}.bottom-note span:last-child{margin-left:auto}.footer{display:flex;align-items:center;justify-content:space-between;gap:15px;border-top:1px solid var(--line);padding:12px 32px;color:#766145;font-size:10px;letter-spacing:2px;background:#e8d8b8}.footer .footer-mark{color:#84602f;font:12px var(--serif)}.page-subtitle{color:var(--muted);font-size:12px;margin:6px 0 0}.panel{border:1px solid var(--line);background:#f2e7d0;padding:23px;margin-bottom:17px}.panel h3,.panel h4{font:400 20px var(--serif);letter-spacing:1px;margin:0 0 12px}.panel p{font-size:12px;color:var(--muted)}.panel-meta{display:flex;gap:18px;font-size:11px;color:var(--faint);margin-bottom:15px;flex-wrap:wrap}.two-col{display:grid;grid-template-columns:1fr 1fr;gap:18px}.small-label{font-size:10px;color:var(--gold);letter-spacing:2px;margin-bottom:10px}.tabs{display:flex;gap:10px;margin-bottom:22px;flex-wrap:wrap}.chip{background:transparent;border:1px solid var(--line);border-radius:2px;color:var(--muted);padding:7px 14px;font-size:12px}.chip.active{color:var(--gold);border-color:#987840;background:#92744712}.catalog{display:grid;grid-template-columns:1fr 1fr;gap:18px}.book-card{display:grid;grid-template-columns:56px 1fr;gap:18px}.book-spine{min-height:106px;background:linear-gradient(120deg,#cdb47e,#e0cba2);border:1px solid #a48c59;display:grid;place-items:center;writing-mode:vertical-rl;color:#594222;font:14px var(--serif);letter-spacing:2px;box-shadow:inset 4px 0 #98764144}.book-card h3{font-size:17px}.book-card .panel-meta{gap:10px}.search-bar{display:flex;gap:12px;margin-bottom:22px;align-items:center;border-bottom:1px solid #b9a17a;padding:9px 0 12px;color:var(--faint)}.search-bar input{width:100%;background:none;border:0;outline:0;color:var(--ink);font-size:13px}.search-bar input::placeholder{color:var(--faint)}.course-row{display:grid;grid-template-columns:88px 1fr auto;gap:24px;align-items:center}.course-date{border-right:1px solid var(--line);font:22px var(--serif);color:var(--gold);padding-right:15px}.course-date small{font:10px/1.8 var(--sans);display:block;color:var(--faint);margin-top:6px}.course-row h3{font-size:20px}.course-row p{margin:0 0 10px}.ledger{width:100%;border-collapse:collapse;font-size:12px}.ledger th{text-align:left;color:var(--faint);font-weight:400;padding:13px 9px;border-bottom:1px solid var(--line)}.ledger td{padding:15px 9px;border-bottom:1px solid #c8b58f88}.ledger td:last-child{color:var(--gold)}.ledger tr:last-child td{border:0}.reward{color:var(--gold);font-size:12px;line-height:1.8;margin:14px 0}.districts{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}.districts .panel{margin:0}.districts h3{font-size:21px}.districts ul{list-style:none;padding:0;margin:12px 0 0}.districts li{padding:10px 0;border-bottom:1px solid #c8b58f77;color:var(--muted);font-size:12px}.districts li:last-child{border:0}.detail-dialog,.city-dialog{background:#efe1c5;color:var(--ink);border:1px solid #b49b6d;border-radius:4px;padding:0;max-height:90vh}.detail-dialog{width:540px;max-width:calc(100vw - 30px)}dialog::backdrop{background:#2d2116b8;backdrop-filter:blur(7px)}.dialog-header{display:flex;justify-content:space-between;align-items:start;padding:25px 27px 17px;border-bottom:1px solid var(--line)}.dialog-header h2{font:400 24px var(--serif);letter-spacing:2px;margin:5px 0}.dialog-body{padding:23px 27px 27px}.dialog-body p{font-size:13px;color:var(--muted);line-height:1.9}.dialog-body textarea{width:100%;resize:vertical;min-height:130px;padding:13px;background:#faf3e5;border:1px solid var(--line);color:var(--ink);line-height:1.9;font-size:13px;margin:10px 0}.dialog-actions{display:flex;gap:12px;margin-top:20px}.dialog-facts{display:grid;grid-template-columns:85px 1fr;gap:11px 15px;margin:0;font-size:13px}.dialog-facts dt{color:var(--faint)}.dialog-facts dd{margin:0;color:var(--ink)}.dialog-note{font-size:10px!important;color:var(--faint)!important}.city-dialog{width:1100px;max-width:calc(100vw - 30px)}.city-dialog-head{display:flex;justify-content:space-between;align-items:center;padding:18px 23px}.city-dialog-head h2{font:400 25px var(--serif);letter-spacing:4px;margin:3px 0 0}.city-controls{display:flex;gap:20px;align-items:center}.city-image-scroll{overflow:auto;max-height:69vh;background:#d7c29c}.city-image-scroll img{display:block;width:100%;height:auto}.city-image-scroll.zoomed img{width:170%;max-width:none}.city-caption{display:flex;justify-content:space-between;gap:15px;margin:0;padding:14px 23px;font-size:11px;color:var(--muted)}.city-caption span{color:var(--faint);flex-shrink:0}#toast{position:fixed;bottom:30px;left:50%;transform:translate(-50%,15px);padding:12px 22px;background:#eee0c3;border:1px solid #a58954;color:#5b4022;box-shadow:0 10px 35px #65472533;z-index:10;opacity:0;pointer-events:none;transition:opacity .2s,transform .2s;font-size:12px;max-width:90vw;text-align:center}#toast.show{opacity:1;transform:translate(-50%,0)}.empty{padding:30px;text-align:center;color:var(--faint)}@keyframes page-in{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:translateY(0)}}\n@container(min-width:1500px){:host{padding-top:36px}.page{padding:32px 38px 35px}.device,.preview-bar{max-width:1200px}.study-card{min-height:220px}.city-card>img{height:143px}}\n@container(max-width:850px){:host{padding:18px 18px 30px}.preview-bar>div{gap:15px}.masthead{padding:22px}.page{padding:24px}.home-grid{grid-template-columns:1.5fr 1fr;gap:20px}.id-card{grid-template-columns:80px 1fr 150px;padding:21px;gap:17px}.personal-token{width:70px;height:100px}.id-facts{gap:15px;flex-wrap:wrap}.credit{padding-left:20px}.id-info h3{font-size:25px}.inline-tag{margin-left:7px}.study-card{padding:19px}.task-row{padding:14px 13px;gap:9px}.news-box{padding-inline:15px}.course-row{grid-template-columns:65px 1fr;gap:20px}.course-row>.btn{grid-column:2;justify-self:start}.districts{gap:12px}.districts .panel{padding:18px}}\n@container(max-width:650px){:host{padding:12px 10px 24px}.preview-bar{font-size:10px;letter-spacing:0;margin-bottom:13px;gap:12px}.demo-label{display:none}.role-label{font-size:10px}.role-label select{margin-left:5px;max-width:115px}.masthead{padding:21px 18px;gap:12px}.brand{gap:12px}.brand-mark{width:39px;height:48px}.brand-mark svg{width:28px;height:33px}.brand h1{font-size:23px;letter-spacing:3px}.brand p{font-size:9px;letter-spacing:1.7px}.head-right{gap:11px}.world-time>span{font-size:10px;letter-spacing:0}.world-time small{font-size:9px}.head-right>.icon-btn{width:31px;height:31px}.nav{padding:0 10px;grid-template-columns:repeat(3,1fr)}.nav button{font-size:13px;padding:11px 0;letter-spacing:2px;gap:8px}.nav button svg{width:16px;height:16px}.nav button.active:after{width:50px}.page{padding:22px 17px}.page-intro{margin-bottom:18px}.page-intro h2{font-size:24px}.page-intro .quiet-link{font-size:10px}.eyebrow{font-size:9px}.id-card{padding:20px 16px;grid-template-columns:61px 1fr;gap:17px}.personal-token{width:58px;height:85px}.personal-token .token-name{font-size:23px;letter-spacing:4px}.id-info h3{font-size:24px;letter-spacing:2px;margin-top:0}.inline-tag{font-size:9px;padding:3px 5px;margin-left:6px}.id-subtitle{font-size:10px;margin-bottom:10px;letter-spacing:.4px}.id-facts{gap:6px 15px;font-size:10px}.id-facts div{gap:6px}.credit{grid-column:1/-1;border-left:0;border-top:1px solid #bba37a99;padding:12px 0 0;display:grid;grid-template-columns:1fr auto;align-items:center}.credit-label{font-size:10px}.credit strong{font-size:29px;grid-row:1/3;grid-column:2}.credit small{font-size:9px}.credit .quiet-link{display:none}.home-grid{display:flex;flex-direction:column;gap:25px;margin-top:23px}.study-card{min-height:209px;padding:20px}.study-card p{max-width:82%;font-size:11px}.study-card .study-drawing{width:150px;height:150px;right:-20px;top:22px}.study-card h4{font-size:22px}.section-title h3{font-size:17px}.task-section{margin-top:23px}.task-row h4{font-size:12px}.task-row p{font-size:10px}.right-rail{display:grid;grid-template-columns:1fr;gap:0}.city-card{margin-top:21px}.city-card>img{height:160px}.city-copy{padding:14px 17px!important}.bottom-note{font-size:9px;gap:7px;align-items:start}.bottom-note span:last-child{display:none}.footer{font-size:9px;padding:12px 17px;letter-spacing:1px}.footer .footer-mark{font-size:11px}.footer span:last-child{font-size:8px}.two-col,.catalog,.districts{grid-template-columns:1fr}.panel{padding:19px}.course-date{font-size:20px}.panel h3{font-size:19px}.course-row{gap:18px}.course-row>.btn{grid-column:2}.tabs{gap:7px}.chip{padding:7px 12px;font-size:11px}.book-card{grid-template-columns:48px 1fr;gap:14px}.book-spine{min-height:100px}.book-card h3{font-size:18px}.city-caption{font-size:10px;padding:12px 17px;display:block}.city-caption span{display:block;margin-top:5px}.city-dialog-head{padding:16px 17px}.city-controls{gap:13px}.city-dialog-head h2{font-size:23px}.dialog-header{padding:22px}.dialog-body{padding:21px}.dialog-facts{font-size:12px;grid-template-columns:75px 1fr}.ledger{font-size:11px}.ledger td,.ledger th{padding:13px 5px}.task-row>button,.quiet-link,.text-btn{min-height:36px}}\n@container(max-width:650px){.page-intro{display:block;position:relative}.page-intro h2{margin-top:8px;font-size:23px;letter-spacing:2px}.page-intro>.quiet-link{position:absolute;top:-5px;right:0;min-height:23px;white-space:nowrap}.study-card p{font-size:12px}.news-item p{font-size:12px}.news-item h4{font-size:14px}.task-row p{line-height:1.8}}\n@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}\n\n/* 原木主题：淡木纹只用于面板材质，保持文字区清楚。 */\n:host{color-scheme:light}\n:host{background-image:radial-gradient(ellipse at 12% 0,#fffaf070,transparent 60%),repeating-linear-gradient(3deg,#98723e04 0px,#98723e04 1px,transparent 2px,transparent 71px);background-color:var(--bg)}\n.device{box-shadow:0 22px 70px #67451e1a,0 2px 8px #67451e12}\n.masthead{background:radial-gradient(ellipse at 25% -30%,#fffbef99,transparent 65%),repeating-linear-gradient(2deg,#95652d08 0px,#95652d08 1px,transparent 2px,transparent 47px),linear-gradient(105deg,#e8d6b2,#f2e5c9 55%,#e5d1a9)}\n.id-card{background:repeating-linear-gradient(3deg,#8d622b08 0px,#8d622b08 1px,transparent 2px,transparent 41px),linear-gradient(110deg,#e8d3a9,#f1e1c1 53%,#e6cfa5)}\n.personal-token{box-shadow:inset 0 0 0 4px #e5cfa5,inset 0 0 0 5px #96744388,0 3px 9px #80571e14}\n.study-card{background:radial-gradient(ellipse at 100% 0,#c5a46813,transparent 70%),#f0e4cc}\n.task-list,.news-box{background:#f7efdf}\n.nav button.active{background:linear-gradient(0deg,#b6914f18,transparent);color:#775021}\n.role-label select{color:#675034}\n.city-copy strong{color:#6d4a22}\n.footer{background:repeating-linear-gradient(2deg,#91632e06 0px,#91632e06 1px,transparent 2px,transparent 40px),#e8d8b8}\n::selection{background:#d5b576;color:#3d2b17}\n.id-card .id-subtitle,.id-card .id-facts dt,.credit-label,.credit small{color:#6b5335}\n.id-card .inline-tag,.id-card .quiet-link{color:#775021}\n.study-kind{color:#805a29}\n\n:host{display:block;container-type:inline-size;min-height:0;padding:0;background:none;font:14px/1.75 \"Microsoft YaHei\",\"PingFang SC\",sans-serif;color-scheme:light;color:var(--ink)}\n.device{width:100%;max-width:1150px;margin:0 auto;box-shadow:0 5px 20px #77522112}.page{min-height:0}.device *{box-sizing:border-box;min-width:0}.head-right{gap:10px}.world-time small{max-width:330px;overflow-wrap:anywhere}.wf-feedback{padding:12px 25px;border-top:1px solid var(--line);font-size:12px;color:#6b4b27;background:#ecddba}.wf-empty p{margin-top:0}.wf-settings{font:13px var(--serif)}.wf-line{display:flex;justify-content:space-between;align-items:center;gap:15px;padding:13px 0;border-bottom:1px solid var(--line)}.wf-line:last-child{border:0}.wf-line strong{font-size:13px;font-weight:400}.wf-line p{font-size:11px;color:var(--faint);margin:5px 0}.wf-form{display:grid;grid-template-columns:1fr 1fr;gap:15px;margin:20px 0}.wf-form label{display:flex;flex-direction:column;gap:7px;font-size:12px;color:var(--muted)}.wf-form label.wide{grid-column:1/-1}.wf-form input:not([type=checkbox]),.wf-form select,.dialog-body textarea{background:#faf3e5;border:1px solid #bea579;border-radius:2px;padding:9px 10px;color:#493827;width:100%;font:inherit}.wf-form input[type=checkbox]{align-self:start}.dialog-actions,.study-actions{flex-wrap:wrap}.dialog-facts dd{overflow-wrap:anywhere}.wf-wide{width:820px}.wf-calendar-tools{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:15px;font-size:13px}.wf-calendar-week,.wf-calendar{display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}.wf-calendar-week span{text-align:center;padding:9px;color:#746045;font-size:12px}.wf-calendar{border:1px solid var(--line)}.wf-day{background:#f4ead5;min-height:78px;border:0;border-right:1px solid #cbb99488;border-bottom:1px solid #cbb99488;color:#5c4226;padding:8px;text-align:left;overflow:hidden}.wf-day b{font-size:12px;font-weight:400}.wf-day small{display:block;font-size:9px;overflow:hidden;line-height:1.6;color:#765b33;margin-top:5px}.wf-day.other{opacity:.55}.wf-day.today{box-shadow:inset 0 0 0 2px #96733e}.wf-districts{margin-top:25px;margin-bottom:25px}.districts li .quiet-link{font-size:12px;letter-spacing:0;text-align:left}.bottom-note{overflow:hidden}.bottom-note span:last-child{max-width:40%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.city-dialog{width:1100px}.dialog-body .task-list{margin-top:10px}.wf-calendar-list{margin:15px 0}.icon-btn{flex-shrink:0}.task-row>.quiet-link{font-size:10px}.dialog-body{overflow-wrap:anywhere}\n@container(max-width:650px){.masthead{flex-wrap:wrap}.head-right{width:100%;justify-content:flex-end;gap:8px}.world-time{margin-right:auto;text-align:left;flex:1}.world-time small{max-width:none;font-size:10px}.wf-form{grid-template-columns:1fr}.wf-form label.wide{grid-column:auto}.wf-day{min-height:58px;padding:5px}.wf-day small{font-size:8px}.wf-calendar-tools strong{font-size:12px}.wf-calendar-tools .btn{font-size:11px;padding:7px 9px}.task-row>button{font-size:10px}.city-controls{gap:8px}.city-controls .btn{padding:7px 10px}.ledger{font-size:10px}.ledger td,.ledger th{overflow-wrap:anywhere}.brand p{letter-spacing:1.7px}}\n\n/* 嵌入酒馆后的布局边界。页面跟随聊天栏宽度，顶层弹窗跟随视口宽度。 */\n:host{min-width:0;max-width:100%;box-sizing:border-box}\n.device,#wf-dialog{\n  text-align:left;text-indent:0;white-space:normal;letter-spacing:normal;\n  word-spacing:normal;overflow-wrap:anywhere;word-break:normal;\n  direction:ltr;writing-mode:horizontal-tb;font-style:normal;font-weight:400;\n  line-height:1.75;\n}\n#wf-dialog,#wf-dialog *{box-sizing:border-box;min-width:0}\n.masthead{flex-wrap:wrap}\n.brand{flex-shrink:0}\n.head-right{flex:1 1 330px;justify-content:flex-end;margin-left:auto}\n.world-time{min-width:0}\n.world-time small{display:block}\n.page-intro{gap:16px;align-items:flex-start}\n.page-intro>.study-actions{margin:0;justify-content:flex-end;flex-shrink:0;gap:8px 16px}\n.id-card{grid-template-columns:100px minmax(0,1fr) minmax(180px,210px)}\n.id-info h3{display:flex;flex-wrap:wrap;align-items:center;gap:7px 12px}\n.id-info .inline-tag{margin-left:0;flex-shrink:0;white-space:nowrap}\n.id-facts{flex-wrap:wrap;gap:8px 22px}\n.id-facts div{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:baseline}\n.id-facts dt{white-space:nowrap}\n.credit strong{overflow-wrap:anywhere}\n.section-title{gap:8px 12px;flex-wrap:wrap}\n.section-title small{line-height:1.75}\n.two-col,.catalog{grid-template-columns:repeat(2,minmax(0,1fr))}\n.book-card{grid-template-columns:56px minmax(0,1fr)}\n.districts{grid-template-columns:repeat(3,minmax(0,1fr))}\n.course-row{grid-template-columns:88px minmax(0,1fr) auto}\n.study-card+.panel{margin-top:16px}\n.footer{flex-wrap:wrap;gap:6px 12px}\n.wf-line>div{flex:1 1 0;min-width:0}\n.wf-line>.btn,.wf-line>.quiet-link{flex-shrink:0}\n.wf-feedback{padding:16px 24px;overflow-wrap:anywhere}\n\n/* 所有详情共用正文留白，名籍、任务、课业、藏经、工坊等一并生效。 */\n#wf-dialog{margin:auto;max-height:90vh;max-height:90dvh;overflow:auto}\n#wf-dialog.detail-dialog{width:540px;max-width:calc(100vw - 32px)}\n#wf-dialog.wf-wide{width:820px}\n#wf-dialog.city-dialog{width:1100px;max-width:calc(100vw - 32px)}\n#wf-dialog .dialog-header{padding:24px 28px 20px;gap:16px;align-items:flex-start}\n#wf-dialog .dialog-header>div{min-width:0;flex:1}\n#wf-dialog .dialog-header .icon-btn{flex:none}\n#wf-dialog .dialog-header h2{line-height:1.5;margin:6px 0 0}\n#wf-dialog .dialog-body{padding:24px 28px 28px;overflow-wrap:anywhere}\n#wf-dialog .dialog-body>p:first-child{margin-top:0}\n#wf-dialog .dialog-body>:last-child{margin-bottom:0}\n#wf-dialog .dialog-facts{grid-template-columns:85px minmax(0,1fr);gap:12px 18px;line-height:1.9}\n#wf-dialog .dialog-facts dt,#wf-dialog .dialog-facts dd{margin:0}\n#wf-dialog .dialog-actions{gap:10px 12px;flex-wrap:wrap}\n#wf-dialog .dialog-actions .btn{max-width:100%}\n#wf-dialog .wf-form{grid-template-columns:repeat(2,minmax(0,1fr))}\n#wf-dialog .wf-form label.wide{grid-column:1/-1}\n#wf-dialog .wf-calendar-tools{gap:8px;flex-wrap:wrap}\n#wf-dialog .wf-calendar-tools strong{text-align:center;flex:1 1 auto}\n#wf-dialog .ledger{table-layout:fixed;width:100%}\n#wf-dialog .wf-day{min-height:78px;padding:8px}\n#wf-dialog .city-dialog-head{gap:16px;flex-wrap:wrap;padding:20px 24px}\n#wf-dialog .city-controls{gap:10px;flex-shrink:0}\n\n@container(max-width:850px){\n  .id-card{grid-template-columns:80px minmax(0,1fr) 150px}\n  .course-row{grid-template-columns:65px minmax(0,1fr)}\n  .course-row>.btn{grid-column:2;justify-self:start}\n}\n@container(max-width:650px){\n  .head-right{flex-basis:100%;width:100%;margin-left:0}\n  .page-intro>.study-actions{justify-content:flex-start;margin-top:10px}\n  .id-card{grid-template-columns:61px minmax(0,1fr)}\n  .credit{grid-template-columns:minmax(0,1fr) minmax(0,1.4fr);gap:4px 10px}\n  .credit strong{text-align:right}\n  .credit .quiet-link{display:inline-flex;grid-column:1/-1;grid-row:3;justify-self:start;margin-top:6px}\n  .two-col,.catalog,.districts{grid-template-columns:minmax(0,1fr)}\n  .book-card{grid-template-columns:48px minmax(0,1fr)}\n  .wf-feedback{padding:14px 17px}\n}\n@container(max-width:380px){\n  .head-right{flex-wrap:wrap}\n  .world-time{flex-basis:100%}\n  .credit{grid-template-columns:minmax(0,1fr)}\n  .credit strong{grid-column:1;grid-row:2;text-align:left}\n  .credit small{grid-column:1;grid-row:3}\n  .credit .quiet-link{grid-row:4}\n  .course-row{grid-template-columns:minmax(0,1fr);gap:14px}\n  .course-date{border-right:0;border-bottom:1px solid var(--line);padding:0 0 12px}\n  .course-row>.btn{grid-column:1}\n  .study-actions{gap:10px 12px}\n  .page{padding-inline:16px}\n}\n\n/* dialog进入浏览器顶层后使用视口断点，避免被窄聊天栏误判。 */\n@media(max-width:650px){\n  #wf-dialog .dialog-header{padding:20px 20px 16px;gap:12px}\n  #wf-dialog .dialog-header h2{font-size:22px}\n  #wf-dialog .dialog-body{padding:20px}\n  #wf-dialog .dialog-facts{grid-template-columns:72px minmax(0,1fr);gap:11px 12px;font-size:12px}\n  #wf-dialog .wf-form{grid-template-columns:minmax(0,1fr)}\n  #wf-dialog .wf-day{min-height:58px;padding:5px}\n  #wf-dialog .wf-calendar-tools .btn{padding:7px 9px;font-size:11px}\n  #wf-dialog .city-dialog-head{padding:18px 20px}\n}\n@media(min-width:651px){\n  #wf-dialog .dialog-facts{font-size:13px}\n  #wf-dialog .wf-form label.wide{grid-column:1/-1}\n}\n\n/* 玄青主题：沿用第一版配色，只覆盖颜色与材质，保留当前布局和弹窗留白。 */\n:host([data-wanfa-theme=\"xuanqing\"]),:root[data-wanfa-theme=\"xuanqing\"]{--bg:#091315;--paper:#112125;--raised:#172a2d;--deep:#0e1c1f;--ink:#e9e5d9;--muted:#9baea9;--faint:#708a86;--line:#2d4343;--gold:#c9ac75;--jade:#91b9ac;--serif:\"Noto Serif SC\",\"Source Han Serif SC\",\"STSong\",\"SimSun\",serif;--sans:\"Microsoft YaHei\",\"PingFang SC\",sans-serif}\n:host([data-wanfa-theme=\"xuanqing\"]),:root[data-wanfa-theme=\"xuanqing\"]{background:radial-gradient(ellipse at 20% 0,#1a2b2b55,transparent 55%),var(--bg);color:var(--ink)}\n:host([data-wanfa-theme=\"xuanqing\"]) button,:root[data-wanfa-theme=\"xuanqing\"] button{color:inherit}\n:host([data-wanfa-theme=\"xuanqing\"]) a,:root[data-wanfa-theme=\"xuanqing\"] a{color:inherit}\n:host([data-wanfa-theme=\"xuanqing\"]) button:focus-visible,:root[data-wanfa-theme=\"xuanqing\"] button:focus-visible,:host([data-wanfa-theme=\"xuanqing\"]) input:focus-visible,:root[data-wanfa-theme=\"xuanqing\"] input:focus-visible,:host([data-wanfa-theme=\"xuanqing\"]) select:focus-visible,:root[data-wanfa-theme=\"xuanqing\"] select:focus-visible,:host([data-wanfa-theme=\"xuanqing\"]) textarea:focus-visible,:root[data-wanfa-theme=\"xuanqing\"] textarea:focus-visible{outline-color:var(--gold)}\n:host([data-wanfa-theme=\"xuanqing\"]) svg,:root[data-wanfa-theme=\"xuanqing\"] svg{fill:none;stroke:currentColor}\n:host([data-wanfa-theme=\"xuanqing\"]) .preview-bar,:root[data-wanfa-theme=\"xuanqing\"] .preview-bar{color:var(--faint)}\n:host([data-wanfa-theme=\"xuanqing\"]) .preview-dot,:root[data-wanfa-theme=\"xuanqing\"] .preview-dot{background:var(--jade)}\n:host([data-wanfa-theme=\"xuanqing\"]) .role-label select,:root[data-wanfa-theme=\"xuanqing\"] .role-label select{background:#122125;color:var(--muted);border-color:var(--line)}\n:host([data-wanfa-theme=\"xuanqing\"]) .device,:root[data-wanfa-theme=\"xuanqing\"] .device{border-color:#4c5549;box-shadow:0 24px 90px #0004;background:var(--paper)}\n:host([data-wanfa-theme=\"xuanqing\"]) .device:before,:root[data-wanfa-theme=\"xuanqing\"] .device:before{background:linear-gradient(90deg,#526057,var(--gold),#526057)}\n:host([data-wanfa-theme=\"xuanqing\"]) .masthead,:root[data-wanfa-theme=\"xuanqing\"] .masthead{background:radial-gradient(ellipse at 30% -70%,#69836b25,transparent 65%)}\n:host([data-wanfa-theme=\"xuanqing\"]) .brand-mark,:root[data-wanfa-theme=\"xuanqing\"] .brand-mark{border-color:#a28b5c;color:var(--gold);background:linear-gradient(130deg,#aa895a12,transparent)}\n:host([data-wanfa-theme=\"xuanqing\"]) .brand p,:root[data-wanfa-theme=\"xuanqing\"] .brand p{color:var(--gold)}\n:host([data-wanfa-theme=\"xuanqing\"]) .world-time>span,:root[data-wanfa-theme=\"xuanqing\"] .world-time>span{color:var(--muted)}\n:host([data-wanfa-theme=\"xuanqing\"]) .world-time small,:root[data-wanfa-theme=\"xuanqing\"] .world-time small{color:var(--faint)}\n:host([data-wanfa-theme=\"xuanqing\"]) .icon-btn,:root[data-wanfa-theme=\"xuanqing\"] .icon-btn{border-color:var(--line);background:none}\n:host([data-wanfa-theme=\"xuanqing\"]) .icon-btn:hover,:root[data-wanfa-theme=\"xuanqing\"] .icon-btn:hover{border-color:var(--gold);color:var(--gold)}\n:host([data-wanfa-theme=\"xuanqing\"]) .nav,:root[data-wanfa-theme=\"xuanqing\"] .nav{border-block-color:var(--line);background:#0d1b1d88}\n:host([data-wanfa-theme=\"xuanqing\"]) .nav button,:root[data-wanfa-theme=\"xuanqing\"] .nav button{background:none;color:#9caeaa}\n:host([data-wanfa-theme=\"xuanqing\"]) .nav button.active,:root[data-wanfa-theme=\"xuanqing\"] .nav button.active{color:var(--gold);background:linear-gradient(0deg,#b8975d0c,transparent)}\n:host([data-wanfa-theme=\"xuanqing\"]) .nav button.active:after,:root[data-wanfa-theme=\"xuanqing\"] .nav button.active:after{background:var(--gold)}\n:host([data-wanfa-theme=\"xuanqing\"]) .nav button:hover,:root[data-wanfa-theme=\"xuanqing\"] .nav button:hover{color:var(--ink)}\n:host([data-wanfa-theme=\"xuanqing\"]) .eyebrow,:root[data-wanfa-theme=\"xuanqing\"] .eyebrow{color:var(--faint)}\n:host([data-wanfa-theme=\"xuanqing\"]) .quiet-link,:root[data-wanfa-theme=\"xuanqing\"] .quiet-link{background:none;color:var(--muted)}\n:host([data-wanfa-theme=\"xuanqing\"]) .quiet-link:hover,:root[data-wanfa-theme=\"xuanqing\"] .quiet-link:hover{color:var(--gold)}\n:host([data-wanfa-theme=\"xuanqing\"]) .id-card,:root[data-wanfa-theme=\"xuanqing\"] .id-card{border-color:#536054;background:linear-gradient(110deg,#1d3331 0%,#192d2d 53%,#16272a 100%)}\n:host([data-wanfa-theme=\"xuanqing\"]) .id-card:before,:root[data-wanfa-theme=\"xuanqing\"] .id-card:before,:host([data-wanfa-theme=\"xuanqing\"]) .id-card:after,:root[data-wanfa-theme=\"xuanqing\"] .id-card:after{border-color:#9c89531c}\n:host([data-wanfa-theme=\"xuanqing\"]) .personal-token,:root[data-wanfa-theme=\"xuanqing\"] .personal-token{background:linear-gradient(125deg,#be9e6033,#8a724a10);border-color:#9c8657;box-shadow:inset 0 0 0 4px #233834,inset 0 0 0 5px #917c4f88}\n:host([data-wanfa-theme=\"xuanqing\"]) .personal-token:before,:root[data-wanfa-theme=\"xuanqing\"] .personal-token:before{border-color:#c2a76c55}\n:host([data-wanfa-theme=\"xuanqing\"]) .personal-token .token-name,:root[data-wanfa-theme=\"xuanqing\"] .personal-token .token-name{color:#d6bb82}\n:host([data-wanfa-theme=\"xuanqing\"]) .personal-token:after,:root[data-wanfa-theme=\"xuanqing\"] .personal-token:after{border-color:#b69d68}\n:host([data-wanfa-theme=\"xuanqing\"]) .inline-tag,:root[data-wanfa-theme=\"xuanqing\"] .inline-tag{color:var(--gold);border-color:#ac955a66}\n:host([data-wanfa-theme=\"xuanqing\"]) .id-subtitle,:root[data-wanfa-theme=\"xuanqing\"] .id-subtitle{color:#b0bdb0}\n:host([data-wanfa-theme=\"xuanqing\"]) .id-facts dt,:root[data-wanfa-theme=\"xuanqing\"] .id-facts dt{color:var(--faint)}\n:host([data-wanfa-theme=\"xuanqing\"]) .id-facts dd,:root[data-wanfa-theme=\"xuanqing\"] .id-facts dd{color:#c2cec2}\n:host([data-wanfa-theme=\"xuanqing\"]) .credit,:root[data-wanfa-theme=\"xuanqing\"] .credit{border-left-color:#52615488}\n:host([data-wanfa-theme=\"xuanqing\"]) .credit-label,:root[data-wanfa-theme=\"xuanqing\"] .credit-label{color:#aebba9}\n:host([data-wanfa-theme=\"xuanqing\"]) .credit strong,:root[data-wanfa-theme=\"xuanqing\"] .credit strong{color:#e2c78e}\n:host([data-wanfa-theme=\"xuanqing\"]) .credit small,:root[data-wanfa-theme=\"xuanqing\"] .credit small{color:#8c9d92}\n:host([data-wanfa-theme=\"xuanqing\"]) .credit .quiet-link,:root[data-wanfa-theme=\"xuanqing\"] .credit .quiet-link{color:var(--gold)}\n:host([data-wanfa-theme=\"xuanqing\"]) .section-title h3 svg,:root[data-wanfa-theme=\"xuanqing\"] .section-title h3 svg{color:var(--gold)}\n:host([data-wanfa-theme=\"xuanqing\"]) .section-title small,:root[data-wanfa-theme=\"xuanqing\"] .section-title small{color:var(--faint)}\n:host([data-wanfa-theme=\"xuanqing\"]) .study-card,:root[data-wanfa-theme=\"xuanqing\"] .study-card{border-color:var(--line);background:#15282a}\n:host([data-wanfa-theme=\"xuanqing\"]) .study-card .study-drawing,:root[data-wanfa-theme=\"xuanqing\"] .study-card .study-drawing{color:#a99464}\n:host([data-wanfa-theme=\"xuanqing\"]) .study-kind,:root[data-wanfa-theme=\"xuanqing\"] .study-kind{color:var(--gold)}\n:host([data-wanfa-theme=\"xuanqing\"]) .study-kind:before,:root[data-wanfa-theme=\"xuanqing\"] .study-kind:before{background:var(--gold)}\n:host([data-wanfa-theme=\"xuanqing\"]) .study-card p,:root[data-wanfa-theme=\"xuanqing\"] .study-card p{color:#9eb2aa}\n:host([data-wanfa-theme=\"xuanqing\"]) .btn,:root[data-wanfa-theme=\"xuanqing\"] .btn{border-color:#59624e;background:#263d36;color:#dcc794}\n:host([data-wanfa-theme=\"xuanqing\"]) .btn:hover,:root[data-wanfa-theme=\"xuanqing\"] .btn:hover{background:#304b40;border-color:var(--gold)}\n:host([data-wanfa-theme=\"xuanqing\"]) .btn.secondary,:root[data-wanfa-theme=\"xuanqing\"] .btn.secondary{background:transparent;color:var(--muted);border-color:var(--line)}\n:host([data-wanfa-theme=\"xuanqing\"]) .text-btn,:root[data-wanfa-theme=\"xuanqing\"] .text-btn{background:none;color:var(--gold)}\n:host([data-wanfa-theme=\"xuanqing\"]) .text-btn:hover,:root[data-wanfa-theme=\"xuanqing\"] .text-btn:hover{color:#e8d6ad}\n:host([data-wanfa-theme=\"xuanqing\"]) .task-list,:root[data-wanfa-theme=\"xuanqing\"] .task-list{border-color:var(--line);background:#102023}\n:host([data-wanfa-theme=\"xuanqing\"]) .task-row,:root[data-wanfa-theme=\"xuanqing\"] .task-row{border-bottom-color:#2c414066}\n:host([data-wanfa-theme=\"xuanqing\"]) .task-glyph,:root[data-wanfa-theme=\"xuanqing\"] .task-glyph{background:#7d805e13;border-color:#63715977;color:#a9b89a}\n:host([data-wanfa-theme=\"xuanqing\"]) .task-glyph.borrow,:root[data-wanfa-theme=\"xuanqing\"] .task-glyph.borrow{background:#678b9911;color:#91b3bd;border-color:#57777b66}\n:host([data-wanfa-theme=\"xuanqing\"]) .task-glyph.date,:root[data-wanfa-theme=\"xuanqing\"] .task-glyph.date{background:#a48b6911;color:#baa37d;border-color:#85735566}\n:host([data-wanfa-theme=\"xuanqing\"]) .task-row p,:root[data-wanfa-theme=\"xuanqing\"] .task-row p{color:var(--faint)}\n:host([data-wanfa-theme=\"xuanqing\"]) .task-row>button,:root[data-wanfa-theme=\"xuanqing\"] .task-row>button{background:none;color:var(--muted)}\n:host([data-wanfa-theme=\"xuanqing\"]) .status-dot,:root[data-wanfa-theme=\"xuanqing\"] .status-dot{background:#8da793}\n:host([data-wanfa-theme=\"xuanqing\"]) .news-box,:root[data-wanfa-theme=\"xuanqing\"] .news-box{border-color:var(--line);background:#112225}\n:host([data-wanfa-theme=\"xuanqing\"]) .news-item,:root[data-wanfa-theme=\"xuanqing\"] .news-item{border-bottom-color:#2c414066}\n:host([data-wanfa-theme=\"xuanqing\"]) .news-meta,:root[data-wanfa-theme=\"xuanqing\"] .news-meta{color:var(--faint)}\n:host([data-wanfa-theme=\"xuanqing\"]) .news-meta .news-type,:root[data-wanfa-theme=\"xuanqing\"] .news-meta .news-type{color:#bda779}\n:host([data-wanfa-theme=\"xuanqing\"]) .news-item p,:root[data-wanfa-theme=\"xuanqing\"] .news-item p{color:#8fa59e}\n:host([data-wanfa-theme=\"xuanqing\"]) .city-card,:root[data-wanfa-theme=\"xuanqing\"] .city-card{border-color:#536054;background:#172c2c}\n:host([data-wanfa-theme=\"xuanqing\"]) .city-card .city-copy,:root[data-wanfa-theme=\"xuanqing\"] .city-card .city-copy{background:#132528}\n:host([data-wanfa-theme=\"xuanqing\"]) .city-copy small,:root[data-wanfa-theme=\"xuanqing\"] .city-copy small{color:var(--faint)}\n:host([data-wanfa-theme=\"xuanqing\"]) .city-copy strong,:root[data-wanfa-theme=\"xuanqing\"] .city-copy strong{color:#d6c79f}\n:host([data-wanfa-theme=\"xuanqing\"]) .city-copy>span:last-child,:root[data-wanfa-theme=\"xuanqing\"] .city-copy>span:last-child{color:var(--gold)}\n:host([data-wanfa-theme=\"xuanqing\"]) .city-note,:root[data-wanfa-theme=\"xuanqing\"] .city-note{color:var(--faint)}\n:host([data-wanfa-theme=\"xuanqing\"]) .bottom-note,:root[data-wanfa-theme=\"xuanqing\"] .bottom-note{border-top-color:#2c414077;color:var(--faint)}\n:host([data-wanfa-theme=\"xuanqing\"]) .bottom-note svg,:root[data-wanfa-theme=\"xuanqing\"] .bottom-note svg{color:#a48f63}\n:host([data-wanfa-theme=\"xuanqing\"]) .footer,:root[data-wanfa-theme=\"xuanqing\"] .footer{border-top-color:var(--line);color:#728c81;background:#0d1b1d}\n:host([data-wanfa-theme=\"xuanqing\"]) .footer .footer-mark,:root[data-wanfa-theme=\"xuanqing\"] .footer .footer-mark{color:#ab9466}\n:host([data-wanfa-theme=\"xuanqing\"]) .page-subtitle,:root[data-wanfa-theme=\"xuanqing\"] .page-subtitle{color:var(--muted)}\n:host([data-wanfa-theme=\"xuanqing\"]) .panel,:root[data-wanfa-theme=\"xuanqing\"] .panel{border-color:var(--line);background:#142629}\n:host([data-wanfa-theme=\"xuanqing\"]) .panel p,:root[data-wanfa-theme=\"xuanqing\"] .panel p{color:var(--muted)}\n:host([data-wanfa-theme=\"xuanqing\"]) .panel-meta,:root[data-wanfa-theme=\"xuanqing\"] .panel-meta{color:var(--faint)}\n:host([data-wanfa-theme=\"xuanqing\"]) .small-label,:root[data-wanfa-theme=\"xuanqing\"] .small-label{color:var(--gold)}\n:host([data-wanfa-theme=\"xuanqing\"]) .chip,:root[data-wanfa-theme=\"xuanqing\"] .chip{background:transparent;border-color:var(--line);color:var(--muted)}\n:host([data-wanfa-theme=\"xuanqing\"]) .chip.active,:root[data-wanfa-theme=\"xuanqing\"] .chip.active{color:var(--gold);border-color:#9b8859;background:#92744710}\n:host([data-wanfa-theme=\"xuanqing\"]) .book-spine,:root[data-wanfa-theme=\"xuanqing\"] .book-spine{background:linear-gradient(120deg,#3a5042,#223c35);border-color:#687459;color:#c7bd95;box-shadow:inset 4px 0 #7f8d6844}\n:host([data-wanfa-theme=\"xuanqing\"]) .search-bar,:root[data-wanfa-theme=\"xuanqing\"] .search-bar{border-bottom-color:#536054;color:var(--faint)}\n:host([data-wanfa-theme=\"xuanqing\"]) .search-bar input,:root[data-wanfa-theme=\"xuanqing\"] .search-bar input{background:none;color:var(--ink)}\n:host([data-wanfa-theme=\"xuanqing\"]) .search-bar input::placeholder,:root[data-wanfa-theme=\"xuanqing\"] .search-bar input::placeholder{color:var(--faint)}\n:host([data-wanfa-theme=\"xuanqing\"]) .course-date,:root[data-wanfa-theme=\"xuanqing\"] .course-date{border-right-color:var(--line);color:var(--gold)}\n:host([data-wanfa-theme=\"xuanqing\"]) .course-date small,:root[data-wanfa-theme=\"xuanqing\"] .course-date small{color:var(--faint)}\n:host([data-wanfa-theme=\"xuanqing\"]) .ledger th,:root[data-wanfa-theme=\"xuanqing\"] .ledger th{color:var(--faint);border-bottom-color:var(--line)}\n:host([data-wanfa-theme=\"xuanqing\"]) .ledger td,:root[data-wanfa-theme=\"xuanqing\"] .ledger td{border-bottom-color:#2d434366}\n:host([data-wanfa-theme=\"xuanqing\"]) .ledger td:last-child,:root[data-wanfa-theme=\"xuanqing\"] .ledger td:last-child{color:var(--gold)}\n:host([data-wanfa-theme=\"xuanqing\"]) .reward,:root[data-wanfa-theme=\"xuanqing\"] .reward{color:var(--gold)}\n:host([data-wanfa-theme=\"xuanqing\"]) .districts li,:root[data-wanfa-theme=\"xuanqing\"] .districts li{border-bottom-color:#2d434355;color:var(--muted)}\n:host([data-wanfa-theme=\"xuanqing\"]) .detail-dialog,:root[data-wanfa-theme=\"xuanqing\"] .detail-dialog,:host([data-wanfa-theme=\"xuanqing\"]) .city-dialog,:root[data-wanfa-theme=\"xuanqing\"] .city-dialog{background:#132528;color:var(--ink);border-color:#6e7358}\n:host([data-wanfa-theme=\"xuanqing\"]) dialog::backdrop,:root[data-wanfa-theme=\"xuanqing\"] dialog::backdrop{background:#030c10d9}\n:host([data-wanfa-theme=\"xuanqing\"]) .dialog-header,:root[data-wanfa-theme=\"xuanqing\"] .dialog-header{border-bottom-color:var(--line)}\n:host([data-wanfa-theme=\"xuanqing\"]) .dialog-body p,:root[data-wanfa-theme=\"xuanqing\"] .dialog-body p{color:var(--muted)}\n:host([data-wanfa-theme=\"xuanqing\"]) .dialog-body textarea,:root[data-wanfa-theme=\"xuanqing\"] .dialog-body textarea{background:#0d1c1f;border-color:var(--line);color:var(--ink)}\n:host([data-wanfa-theme=\"xuanqing\"]) .dialog-facts dt,:root[data-wanfa-theme=\"xuanqing\"] .dialog-facts dt{color:var(--faint)}\n:host([data-wanfa-theme=\"xuanqing\"]) .dialog-facts dd,:root[data-wanfa-theme=\"xuanqing\"] .dialog-facts dd{color:var(--ink)}\n:host([data-wanfa-theme=\"xuanqing\"]) .dialog-note,:root[data-wanfa-theme=\"xuanqing\"] .dialog-note{color:var(--faint)!important}\n:host([data-wanfa-theme=\"xuanqing\"]) .city-image-scroll,:root[data-wanfa-theme=\"xuanqing\"] .city-image-scroll{background:#0a171a}\n:host([data-wanfa-theme=\"xuanqing\"]) .city-caption,:root[data-wanfa-theme=\"xuanqing\"] .city-caption{color:var(--muted)}\n:host([data-wanfa-theme=\"xuanqing\"]) .city-caption span,:root[data-wanfa-theme=\"xuanqing\"] .city-caption span{color:var(--faint)}\n:host([data-wanfa-theme=\"xuanqing\"]) #toast,:root[data-wanfa-theme=\"xuanqing\"] #toast{background:#253d36;border-color:#8d845a;color:#e1d5b7;box-shadow:0 10px 35px #0005}\n:host([data-wanfa-theme=\"xuanqing\"]) .empty,:root[data-wanfa-theme=\"xuanqing\"] .empty{color:var(--faint)}\n:host([data-wanfa-theme=\"xuanqing\"]) .credit,:root[data-wanfa-theme=\"xuanqing\"] .credit{border-top-color:#52615488}\n:host([data-wanfa-theme=\"xuanqing\"]),:root[data-wanfa-theme=\"xuanqing\"]{color-scheme:dark}\n:host([data-wanfa-theme=\"xuanqing\"]) .wf-feedback,:root[data-wanfa-theme=\"xuanqing\"] .wf-feedback{background:#172a2d;color:#c9ac75}\n:host([data-wanfa-theme=\"xuanqing\"]) .wf-line,:root[data-wanfa-theme=\"xuanqing\"] .wf-line{border-bottom-color:var(--line)}\n:host([data-wanfa-theme=\"xuanqing\"]) .wf-form input:not([type=checkbox]),:root[data-wanfa-theme=\"xuanqing\"] .wf-form input:not([type=checkbox]),:host([data-wanfa-theme=\"xuanqing\"]) .wf-form select,:root[data-wanfa-theme=\"xuanqing\"] .wf-form select,:host([data-wanfa-theme=\"xuanqing\"]) .dialog-body textarea,:root[data-wanfa-theme=\"xuanqing\"] .dialog-body textarea{background:#0d1c1f;border-color:var(--line);color:var(--ink)}\n:host([data-wanfa-theme=\"xuanqing\"]) .wf-calendar-week span,:root[data-wanfa-theme=\"xuanqing\"] .wf-calendar-week span{color:var(--muted)}\n:host([data-wanfa-theme=\"xuanqing\"]) .wf-day,:root[data-wanfa-theme=\"xuanqing\"] .wf-day{background:#132528;color:var(--ink);border-color:var(--line)}\n:host([data-wanfa-theme=\"xuanqing\"]) .wf-day small,:root[data-wanfa-theme=\"xuanqing\"] .wf-day small{color:var(--muted)}\n:host([data-wanfa-theme=\"xuanqing\"]) .wf-day.today,:root[data-wanfa-theme=\"xuanqing\"] .wf-day.today{box-shadow:inset 0 0 0 2px var(--gold)}\n:host([data-wanfa-theme=\"xuanqing\"]) .wf-calendar-tools,:root[data-wanfa-theme=\"xuanqing\"] .wf-calendar-tools,:host([data-wanfa-theme=\"xuanqing\"]) .wf-calendar-list,:root[data-wanfa-theme=\"xuanqing\"] .wf-calendar-list{color:var(--ink)}\n:host([data-wanfa-theme=\"xuanqing\"]) .city-image-scroll,:root[data-wanfa-theme=\"xuanqing\"] .city-image-scroll{background:#0d1c1f}\n:host([data-wanfa-theme=\"xuanqing\"]) ::selection,:root[data-wanfa-theme=\"xuanqing\"] ::selection{background:#546b59;color:#fff5db}\n\n/* 阅读与交互规范：只在机关令内部使用，宿主聊天与原卡保持各自样式。 */\n:host{--paper:#f7f1e5;--surface:#f7f1e5;--raised:#f0e7d6;--surface-raised:#fbf7ef;--ink:#3f3428;--muted:#675b4b;--faint:#796c59;--line:#cfc1aa;--line-soft:#e0d5c3;--gold:#866338;--active:#44372a;--on-active:#fff9ed;--hover:#e9decc;--positive:#44634c;--positive-bg:#e6eadc;--warning:#79551e;--warning-bg:#eee1c6;--danger:#964e42;--space1:4px;--space2:8px;--space3:12px;--space4:16px;--space5:20px;--space6:24px;--space8:32px;font:15px/1.75 var(--sans);color:var(--ink);color-scheme:light}\n:host([data-wanfa-theme=xuanqing]){--paper:#112125;--surface:#112125;--raised:#182c2d;--surface-raised:#15282b;--ink:#e9e5d9;--muted:#b0bfb7;--faint:#95aaa4;--line:#3b5150;--line-soft:#2a4141;--gold:#c9ac75;--active:#dfd7bf;--on-active:#152427;--hover:#203738;--positive:#b3c6a7;--positive-bg:#263e34;--warning:#e0c58f;--warning-bg:#3c3527;--danger:#edaa9c;color-scheme:dark}\n.device,#wf-dialog{font:15px/1.75 var(--sans);color:var(--ink);text-align:left;letter-spacing:normal;overflow-wrap:anywhere}\n.device{max-width:1100px;border:1px solid var(--line);border-radius:12px;background:var(--surface);box-shadow:0 8px 28px #0000000a}\n.device:before,.id-card:before,.id-card:after{display:none}\n.device *,.device *:before,.device *:after,#wf-dialog *{min-width:0;box-sizing:border-box}\n.device h1,.device h2,.device h3,.device h4,#wf-dialog h2,#wf-dialog h3{font-weight:500}\n.masthead{padding:24px 32px;gap:24px;border-top:3px solid var(--gold);background:var(--raised)}\n.brand{gap:16px}.brand-mark{width:44px;height:52px;border:1px solid var(--gold);border-radius:8px;clip-path:none;background:transparent}.brand-mark svg{width:24px;height:24px}.brand h1{font:500 24px/1.4 var(--serif);letter-spacing:3px;margin-bottom:4px}.brand p{font-size:12px;letter-spacing:1px;color:var(--muted)}\n.head-right{gap:8px;flex-basis:380px}.world-time{margin-right:8px;font-size:12px;color:var(--muted)}.world-time>span{font-size:14px;letter-spacing:0;color:var(--ink)}.world-time small{font-size:12px;color:var(--muted);max-width:330px}\n.icon-btn,.head-right>.icon-btn{width:40px;height:40px;border:1px solid var(--line);border-radius:8px;background:transparent;color:var(--ink);padding:8px;flex:none}.icon-btn svg{width:20px;height:20px}.icon-btn:hover{background:var(--hover);border-color:var(--line);color:var(--ink)}\n.nav{padding:0 24px;background:var(--surface);border-color:var(--line)}.nav button{padding:16px 8px;gap:8px;font-size:14px;letter-spacing:0;color:var(--muted)}.nav button svg{width:18px;height:18px;opacity:1}.nav button:hover{background:var(--raised);color:var(--ink)}.nav button.active{color:var(--ink);background:var(--raised);font-weight:500}.nav button.active:after{background:var(--ink);width:40px;bottom:0}\n.page{padding:24px 32px 32px;min-height:0;animation:none}.page-intro{margin-bottom:24px;gap:16px}.page-intro h2{font:500 22px/1.6 var(--serif);letter-spacing:1px;margin-top:4px}.eyebrow{font-size:12px;color:var(--faint);letter-spacing:1px}.page-subtitle{font-size:14px;line-height:1.75;color:var(--muted);margin-top:8px}.page-intro>.study-actions{margin:0;gap:8px 16px}\n.btn{font:400 14px/1.6 var(--sans);min-height:40px;padding:8px 16px;border:1px solid var(--active);border-radius:6px;background:var(--active);color:var(--on-active);gap:8px;transition:background .15s,color .15s,border-color .15s}.btn:hover{background:var(--active);border-color:var(--active);color:var(--on-active);opacity:.9}.btn.secondary{background:transparent;color:var(--ink);border-color:var(--line)}.btn.secondary:hover{background:var(--hover);color:var(--ink);border-color:var(--line)}.btn svg{width:18px;height:18px}.quiet-link,.text-btn{font:400 14px/1.6 var(--sans);min-height:40px;gap:8px;padding:8px 0;color:var(--muted)}.quiet-link:hover,.text-btn:hover{color:var(--ink);text-decoration:underline;text-underline-offset:4px}.quiet-link svg{width:16px;height:16px}\n.device button:focus-visible,#wf-dialog button:focus-visible,.device input:focus-visible,#wf-dialog input:focus-visible,#wf-dialog textarea:focus-visible,#wf-dialog select:focus-visible,.wf-more summary:focus-visible{outline:2px solid var(--gold);outline-offset:3px}\n.id-card{padding:24px;gap:24px;border:1px solid var(--line);border-radius:8px;background:var(--raised);grid-template-columns:56px minmax(0,1fr) 220px}.personal-token{width:52px;height:84px;border:1px solid var(--gold);border-radius:12px 12px 6px 6px;background:transparent;box-shadow:none}.personal-token:before,.personal-token:after{display:none}.personal-token .token-name{font:400 24px var(--serif);letter-spacing:4px;color:var(--gold)}.id-info h3{font:500 24px/1.5 var(--serif);letter-spacing:1px;gap:8px 12px;margin:0}.inline-tag{font:400 12px/1.5 var(--sans);padding:4px 8px;border:1px solid var(--line);border-radius:6px;color:var(--muted)!important;letter-spacing:0}.id-subtitle,.id-card .id-subtitle{font-size:14px;color:var(--muted);letter-spacing:0;margin:4px 0 12px}.id-facts{font-size:12px;gap:4px 20px}.id-facts dt,.id-card .id-facts dt{color:var(--faint)}.id-facts dd{color:var(--ink)}.credit{padding-left:24px;border-color:var(--line)}.credit-label{font-size:12px;letter-spacing:0;color:var(--muted)}.credit strong{font:500 32px/1.5 var(--sans);letter-spacing:0;color:var(--ink);font-variant-numeric:tabular-nums}.credit small{font-size:12px;color:var(--muted)}.credit .quiet-link,.id-card .quiet-link{font-size:12px;margin-top:4px;display:inline-flex;color:var(--muted)!important}\n.home-grid{grid-template-columns:minmax(0,1.65fr) minmax(280px,1fr);gap:24px;margin-top:24px}.section-title{gap:8px 12px;margin-bottom:12px}.section-title h3{font:500 16px/1.75 var(--sans);gap:8px;letter-spacing:0}.section-title h3 svg{width:18px;height:18px;color:var(--muted)}.section-title small{font-size:12px;color:var(--faint);letter-spacing:0}.section-title .quiet-link{font-size:12px;min-height:24px;padding:0}\n.panel,.study-card,.task-list,.news-box{border:1px solid var(--line);border-radius:8px;background:var(--surface-raised)}.panel{padding:20px;margin-bottom:16px}.panel h3,.panel h4{font:500 20px/1.6 var(--serif);letter-spacing:0;margin:0 0 12px}.panel p{font-size:15px;line-height:1.75;color:var(--muted)}.study-card{padding:20px;min-height:0}.study-drawing{display:none}.study-kind{font-size:12px;letter-spacing:0;color:var(--faint)}.study-kind:before{display:none}.study-card h4{font:500 21px/1.6 var(--serif);letter-spacing:0;margin:8px 0}.study-card p{font-size:15px;line-height:1.75;color:var(--muted);max-width:none}.study-actions,.dialog-actions{gap:8px 12px;flex-wrap:wrap;margin-top:16px}.wf-practice{border-top:1px solid var(--line-soft);padding-top:16px;margin-top:20px}.wf-practice>p{font-size:12px;color:var(--faint);margin:12px 0 0}.wf-more{margin-top:12px}.wf-more summary{cursor:pointer;display:inline-flex;gap:8px;align-items:center;font-size:14px;min-height:36px;color:var(--muted);list-style:none}.wf-more summary::-webkit-details-marker{display:none}.wf-more summary svg{width:16px;height:16px}.wf-more[open] summary svg{transform:rotate(180deg)}.wf-more .study-actions{margin-top:8px}\n.task-section{margin-top:24px}.task-list{overflow:hidden}.task-row{padding:16px 20px;gap:12px;border-color:var(--line-soft)}.task-glyph{min-height:36px;border:0;border-radius:6px;background:var(--raised);color:var(--muted)}.task-row h4{font-size:14px;line-height:1.75;font-weight:500;letter-spacing:0;margin-bottom:4px}.task-row p{font-size:12px;line-height:1.75;color:var(--muted)}.task-row>.quiet-link{font-size:12px}.news-box{padding:0 20px}.news-item{padding:16px 0;border-color:var(--line-soft)}.news-meta{font-size:12px;letter-spacing:0;color:var(--faint);gap:12px;flex-wrap:wrap}.news-meta .news-type{color:var(--faint)}.news-item h4{font-size:15px;line-height:1.75;font-weight:500;margin:8px 0 4px}.news-item p{font-size:14px;color:var(--muted)}.news-item button{font-size:12px}.city-card{border:1px solid var(--line);border-radius:8px;background:var(--surface-raised);margin-top:20px}.city-card>img{height:140px;transition:none}.city-card:hover>img{transform:none}.city-card .city-copy{padding:12px 16px!important;background:var(--surface-raised)}.city-copy small{font-size:12px;letter-spacing:0;color:var(--faint)}.city-copy strong{font:500 17px/1.6 var(--serif);letter-spacing:0;color:var(--ink)}.city-note{font-size:12px;color:var(--faint);margin-top:8px}.bottom-note{font-size:12px;letter-spacing:0;color:var(--faint);padding-top:16px;margin-top:24px;border-color:var(--line-soft)}.footer{padding:16px 32px;font-size:12px;letter-spacing:0;color:var(--faint);background:var(--surface);border-color:var(--line)}.footer .footer-mark{font:400 12px var(--sans);color:var(--muted)}\n.chip{font-size:14px;min-height:40px;padding:8px 16px;border-radius:6px;color:var(--muted);border-color:var(--line)}.chip.active{color:var(--on-active);background:var(--active);border-color:var(--active)}.tabs{gap:8px;margin-bottom:20px}.small-label{font-size:12px;letter-spacing:0;color:var(--faint);margin-bottom:12px}.panel-meta{font-size:12px;color:var(--muted);gap:8px 16px;margin-bottom:16px}.reward{font-size:14px;color:var(--ink);margin:12px 0}.two-col,.catalog{gap:16px}.book-card{grid-template-columns:minmax(0,1fr)}.book-spine{display:none}.search-bar{border:1px solid var(--line);border-radius:8px;padding:8px 12px;background:var(--surface-raised);gap:12px;margin-bottom:20px}.search-bar input{font-size:15px;min-height:28px}.search-bar:focus-within{outline:2px solid var(--gold);outline-offset:2px}.search-bar input:focus-visible{outline:0}.course-date{font:500 20px/1.6 var(--sans);color:var(--ink);padding-right:16px}.course-date small{font:400 12px/1.75 var(--sans);color:var(--muted);margin-top:4px}.course-row{gap:24px}.ledger{font-size:14px}.ledger th{font-size:12px;color:var(--faint);padding:12px 8px;border-color:var(--line-soft)}.ledger td{padding:12px 8px;border-color:var(--line-soft)}.ledger td:last-child{color:var(--ink);font-variant-numeric:tabular-nums}.districts{gap:16px}.districts .panel{padding:20px}.districts h3{font-size:20px}.districts li{font-size:14px;border-color:var(--line-soft)}.districts li .quiet-link{font-size:14px;letter-spacing:0}.wf-districts{margin-block:24px}\n.wf-status{display:inline-flex;align-items:center;padding:4px 8px;border:1px solid var(--line);border-radius:6px;background:var(--raised);font:400 12px/1.5 var(--sans);color:var(--muted);white-space:normal}.wf-status.success{background:var(--positive-bg);color:var(--positive);border-color:transparent}.wf-status.pending{background:var(--warning-bg);color:var(--warning);border-color:transparent}.wf-receipt-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px}.wf-receipt-head h3{font:500 17px/1.6 var(--sans);margin:0}.wf-flow{display:flex;flex-wrap:wrap;gap:8px;color:var(--faint);font-size:12px;margin-top:16px}.wf-flow .reached{color:var(--ink)}\n#wf-dialog{border:1px solid var(--line);border-radius:12px;background:var(--surface);color:var(--ink);overflow:hidden;max-height:90vh;max-height:90dvh;box-shadow:0 16px 48px #00000020}#wf-dialog[open]{display:flex;flex-direction:column}#wf-dialog.detail-dialog{width:560px}#wf-dialog.wf-wide{width:820px}#wf-dialog::backdrop{background:#10151499;backdrop-filter:none}#wf-dialog .dialog-header{padding:24px;gap:16px;border-color:var(--line);flex:none}#wf-dialog .dialog-header h2{font:500 22px/1.5 var(--serif);letter-spacing:0;margin-top:4px}#wf-dialog .dialog-body{padding:24px;overflow:auto;overscroll-behavior:contain;min-height:0}#wf-dialog .dialog-body p{font-size:15px;line-height:1.75;color:var(--muted)}#wf-dialog .dialog-facts{grid-template-columns:88px minmax(0,1fr);font-size:14px;line-height:1.8;gap:12px 16px}#wf-dialog .dialog-facts dt{color:var(--faint)}#wf-dialog .dialog-facts dd{color:var(--ink)}.dialog-section+.dialog-section{margin-top:24px;padding-top:20px;border-top:1px solid var(--line-soft)}.dialog-section>h3{font:500 14px/1.75 var(--sans);margin:0 0 12px}.wf-nested-facts{display:grid;grid-template-columns:minmax(64px,.35fr) minmax(0,1fr);gap:8px 12px;margin:0}.wf-nested-facts dt{color:var(--faint)}.wf-nested-facts dd{margin:0}.wf-value-list{padding-left:20px;margin:0}.dialog-note,#wf-dialog .dialog-note{font-size:12px!important;color:var(--faint)!important;line-height:1.75}.wf-summary-total{display:flex;align-items:baseline;justify-content:space-between;gap:16px;padding:16px 0;margin-top:20px;border-block:1px solid var(--line-soft);font-size:14px}.wf-summary-total strong{font:500 24px/1.6 var(--sans);font-variant-numeric:tabular-nums}.wf-form{gap:16px;margin-block:20px}.wf-form label{font-size:14px;gap:8px}.wf-form input:not([type=checkbox]),.wf-form select,#wf-dialog .dialog-body textarea{font:400 15px/1.75 var(--sans);background:var(--surface-raised);border:1px solid var(--line);border-radius:8px;color:var(--ink);padding:12px}.wf-form input[type=checkbox]{accent-color:var(--active)}.wf-form input[aria-invalid=true]{border-color:var(--danger)}.wf-field-message{font-size:12px;color:var(--danger);grid-column:1/-1;margin:0}.wf-form-help{font-size:12px;color:var(--faint);grid-column:1/-1;margin:0}\n.wf-local-feedback{padding:12px 16px;margin:12px 0 0;border:1px solid var(--line);border-radius:6px;background:var(--raised);font-size:14px;line-height:1.75;color:var(--muted);overflow-wrap:anywhere}.wf-local-feedback.error{color:var(--danger)}.wf-local-feedback.success{color:var(--positive)}.wf-local-feedback:empty{display:none}.wf-feedback{padding:12px 24px;background:var(--raised);color:var(--muted);font-size:14px;border-color:var(--line)}.wf-draft-strip{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}.wf-draft-strip small{display:block;font-size:12px;color:var(--faint)}.wf-line{gap:16px;padding:12px 0;border-color:var(--line-soft)}.wf-line strong{font-size:14px;font-weight:500}.wf-line p{font-size:12px;color:var(--muted);margin-top:4px}.wf-calendar-tools{gap:8px;margin-bottom:16px;font-size:14px}.wf-calendar-week span{font-size:12px;padding:8px;color:var(--muted)}#wf-dialog .wf-day{padding:8px;min-height:72px;background:var(--surface-raised);color:var(--ink);border-color:var(--line)}.wf-day b{font-size:12px}.wf-day small{font-size:12px;color:var(--muted);line-height:1.5}.wf-day.today{box-shadow:inset 0 0 0 2px var(--gold)}.city-dialog-head{padding:24px}.city-dialog-head h2{font:500 22px/1.5 var(--serif);letter-spacing:0}.city-caption{font-size:12px;padding:16px 24px;color:var(--muted)}.city-image-scroll{background:var(--raised);min-height:0;flex:1}.city-image-scroll img{max-width:none}\n@container(max-width:850px){.masthead{padding:24px;gap:20px}.page{padding:24px}.id-card{grid-template-columns:52px minmax(0,1fr);gap:20px}.credit{grid-column:1/-1;border-left:0;border-top:1px solid var(--line);padding:16px 0 0;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 16px}.credit strong{grid-column:2;grid-row:1/3;text-align:right}.credit .quiet-link{grid-column:1/-1;grid-row:3;justify-self:start}.home-grid{grid-template-columns:minmax(0,1fr)}.right-rail{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}.right-rail>div:nth-child(2){padding-top:36px}.city-card{margin-top:0}}\n@container(max-width:650px){.masthead{padding:20px}.head-right{flex-basis:100%;width:100%;gap:8px}.world-time{margin:0 auto 0 0;text-align:left}.world-time small{font-size:12px}.brand h1{font-size:22px}.nav{padding:0 12px}.nav button{padding:12px 4px}.page{padding:20px}.page-intro{margin-bottom:20px}.page-intro h2{font-size:21px;letter-spacing:0}.page-intro>.study-actions{margin-top:12px;gap:20px}.page-intro .quiet-link{font-size:14px}.id-card{padding:20px;gap:16px;grid-template-columns:44px minmax(0,1fr)}.personal-token{width:40px;height:72px}.personal-token .token-name{font-size:20px}.id-info h3{font-size:22px;letter-spacing:0}.id-subtitle{font-size:14px}.id-facts{font-size:12px;display:grid;gap:8px}.id-facts div{grid-template-columns:28px minmax(0,1fr);gap:8px}.credit strong{font-size:28px}.credit small,.credit-label{font-size:12px}.credit .quiet-link{display:inline-flex}.right-rail{display:block}.right-rail>div:nth-child(2){padding-top:0;margin-top:20px}.two-col,.catalog,.districts{grid-template-columns:minmax(0,1fr)}.panel,.study-card{padding:20px}.study-card p{font-size:15px;max-width:none}.book-card{grid-template-columns:minmax(0,1fr)}.task-row{padding:16px;grid-template-columns:minmax(0,1fr) auto}.task-row .task-glyph{display:none}.task-row h4{font-size:14px}.task-row p{font-size:12px}.task-row>.quiet-link{font-size:12px}.section-title h3{font:500 16px/1.75 var(--sans)}.news-box{padding-inline:16px}.news-item p{font-size:14px}.news-item h4{font-size:15px}.ledger{font-size:14px}.ledger td,.ledger th{padding:12px 4px}.footer{padding:16px 20px;font-size:12px}.footer span:last-child{display:none}.wf-feedback{padding:16px 20px}.bottom-note{font-size:12px}.wf-form{grid-template-columns:minmax(0,1fr)}}\n@container(max-width:380px){.head-right{flex-wrap:wrap}.world-time{flex-basis:100%;margin-bottom:4px}.credit{grid-template-columns:minmax(0,1fr)}.credit strong{grid-column:1;grid-row:2;text-align:left}.credit small{grid-row:3}.credit .quiet-link{grid-row:4}.id-card{grid-template-columns:minmax(0,1fr)}.personal-token{display:none}.page{padding-inline:16px}.course-row{grid-template-columns:minmax(0,1fr);gap:16px}.course-row>.btn{grid-column:1}}\n@media(max-width:650px){#wf-dialog .dialog-header,#wf-dialog .dialog-body{padding:20px}#wf-dialog .dialog-header h2{font-size:21px}#wf-dialog .dialog-facts{grid-template-columns:72px minmax(0,1fr);font-size:14px;gap:12px}#wf-dialog .wf-form{grid-template-columns:minmax(0,1fr)}#wf-dialog .wf-calendar-tools .btn{font-size:12px;padding:8px}#wf-dialog .wf-day{min-height:56px;padding:4px}.wf-day small{font-size:12px}.city-dialog-head{padding:20px}.city-caption{padding:16px 20px}.wf-nested-facts{grid-template-columns:minmax(0,1fr)}.wf-nested-facts dd{margin-bottom:8px}}\n.head-right>.wf-update-status{display:grid;gap:2px;flex:none;min-height:40px;padding:4px 9px;font-size:12px;line-height:1.15;letter-spacing:0;text-align:center}\n.wf-update-status small{font-size:11px;color:var(--muted)}\n@container(max-width:450px){.head-right{flex-wrap:wrap}.world-time{flex-basis:100%}}\n\n.wf-elective-list {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 16px;\n}\n\n.wf-elective-list > div {\n  flex: 1 1 220px;\n}\n\n/* 独立预览纹饰层；不改变正式脚本或原有交互布局。 */\n:host([data-ornaments=on]){--ornament-gold:#947041;--ornament-weak:.22;--ornament-mid:.36}\n:host([data-ornaments=on][data-wanfa-theme=xuanqing]){--ornament-gold:#c6a575;--ornament-weak:.3;--ornament-mid:.46}\n:host([data-ornaments=on]) .device{border-color:color-mix(in srgb,var(--gold) 55%,var(--line));box-shadow:0 16px 50px #65471e14,inset 0 0 0 4px var(--surface),inset 0 0 0 5px color-mix(in srgb,var(--gold) 22%,transparent);background-image:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20160%20160%22%20fill%3D%22none%22%20stroke%3D%22%23987240%22%20stroke-width%3D%221%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cg%20opacity%3D%22.035%22%3E%3Cpath%20d%3D%22M0%2012c53-7%2094%206%20160-3M0%2048c48%209%20107-4%20160%201M0%2082c56-9%2088%2011%20160%200M0%20118c56%2010%2097-4%20160%201M0%20152c46-4%20102%208%20160-1%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E\");background-size:240px 240px}\n:host([data-ornaments=on]) .masthead{position:relative;isolation:isolate;background:linear-gradient(105deg,color-mix(in srgb,var(--gold) 12%,var(--raised)),var(--raised));border-bottom:1px solid var(--line)}\n:host([data-ornaments=on]) .masthead:before{content:\"\";position:absolute;z-index:-1;inset:0 20% 0 20%;background-image:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20320%2070%22%20fill%3D%22none%22%20stroke%3D%22%23987240%22%20stroke-width%3D%221%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cg%20opacity%3D%22.6%22%3E%3Cpath%20d%3D%22M0%2052h58c28%200%2028-26%208-26-14%200-16%2018-2%2018h56c18%200%2018-18%204-18-8%200-10%2010-2%2010h37c27%200%2027-30%205-30-17%200-18%2022-2%2022h62c16%200%2018-20%204-20-10%200-11%2013-2%2013h40c16%200%2016-16%203-16h51%22%2F%3E%3Cpath%20d%3D%22M0%2059h66c30%200%2030-9%2050-9h78c23%200%2023-14%2045-14h81M0%2066h90c20%200%2024-10%2048-10h54c21%200%2024-12%2045-12h83%22%2F%3E%3Cpath%20d%3D%22M20%2015h18c13%200%2013-13%203-13-7%200-7%209-1%209h24M248%2062h20c13%200%2013-13%203-13-7%200-7%209-1%209h28%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E\");background-position:center 78%;background-repeat:repeat-x;background-size:360px auto;opacity:.34;pointer-events:none}\n:host([data-ornaments=on]) .masthead:after{content:\"\";position:absolute;z-index:-1;inset:0 32% 0 auto;width:210px;background:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20360%20360%22%20fill%3D%22none%22%20stroke%3D%22%23987240%22%20stroke-width%3D%221%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cg%20opacity%3D%22.7%22%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%22180%22%20r%3D%22161%22%2F%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%22180%22%20r%3D%22153%22%20stroke-dasharray%3D%223%207%22%2F%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%22180%22%20r%3D%22141%22%2F%3E%3Cpath%20d%3D%22M304%20180L320%20180%22%2F%3E%3Cpath%20d%3D%22M310.870721701343%20197.2294573730468L318.80228059233343%20198.2736669108072%22%2F%3E%3Cpath%20d%3D%22M307.50220907015705%20214.16411395353273L315.2296156804696%20216.23466631435292%22%2F%3E%3Cpath%20d%3D%22M301.95209829148985%20230.51421307219186L309.34313455158014%20233.57568053111257%22%2F%3E%3Cpath%20d%3D%22M287.38715006927043%20242L301.24355652982143%20250%22%2F%3E%3Cpath%20d%3D%22M284.72264091844306%20260.3565086291511L291.0694676407729%20265.2266000612209%22%2F%3E%3Cpath%20d%3D%22M273.3380951166243%20273.33809511662423L278.99494936611666%20278.99494936611666%22%2F%3E%3Cpath%20d%3D%22M260.3565086291511%20284.72264091844306L265.2266000612209%20291.0694676407729%22%2F%3E%3Cpath%20d%3D%22M242%20287.3871500692704L250%20301.2435565298214%22%2F%3E%3Cpath%20d%3D%22M230.51421307219186%20301.95209829148985L233.57568053111257%20309.34313455158014%22%2F%3E%3Cpath%20d%3D%22M214.16411395353273%20307.50220907015705L216.23466631435292%20315.2296156804696%22%2F%3E%3Cpath%20d%3D%22M197.22945737304684%20310.870721701343L198.27366691080724%20318.80228059233343%22%2F%3E%3Cpath%20d%3D%22M180%20304L180%20320%22%2F%3E%3Cpath%20d%3D%22M162.7705426269532%20310.870721701343L161.72633308919276%20318.80228059233343%22%2F%3E%3Cpath%20d%3D%22M145.8358860464673%20307.50220907015705L143.7653336856471%20315.2296156804696%22%2F%3E%3Cpath%20d%3D%22M129.4857869278082%20301.95209829148985L126.42431946888746%20309.3431345515802%22%2F%3E%3Cpath%20d%3D%22M118.00000000000003%20287.38715006927043L110.00000000000003%20301.24355652982143%22%2F%3E%3Cpath%20d%3D%22M99.64349137084888%20284.72264091844306L94.77339993877911%20291.0694676407729%22%2F%3E%3Cpath%20d%3D%22M86.66190488337574%20273.3380951166243L81.00505063388336%20278.99494936611666%22%2F%3E%3Cpath%20d%3D%22M75.27735908155697%20260.35650862915116L68.93053235922709%20265.2266000612209%22%2F%3E%3Cpath%20d%3D%22M72.6128499307296%20242L58.75644347017858%20250%22%2F%3E%3Cpath%20d%3D%22M58.04790170851015%20230.51421307219186L50.656865448419865%20233.5756805311126%22%2F%3E%3Cpath%20d%3D%22M52.49779092984299%20214.16411395353276L44.77038431953045%20216.23466631435295%22%2F%3E%3Cpath%20d%3D%22M49.12927829865703%20197.22945737304687L41.19771940766654%20198.27366691080726%22%2F%3E%3Cpath%20d%3D%22M56%20180.00000000000003L40%20180.00000000000003%22%2F%3E%3Cpath%20d%3D%22M49.12927829865703%20162.77054262695316L41.19771940766654%20161.72633308919276%22%2F%3E%3Cpath%20d%3D%22M52.49779092984298%20145.83588604646724L44.77038431953045%20143.76533368564708%22%2F%3E%3Cpath%20d%3D%22M58.04790170851014%20129.48578692780816L50.656865448419836%20126.42431946888745%22%2F%3E%3Cpath%20d%3D%22M72.61284993072958%20118.00000000000003L58.75644347017857%20110.00000000000004%22%2F%3E%3Cpath%20d%3D%22M75.27735908155695%2099.64349137084888L68.93053235922707%2094.77339993877911%22%2F%3E%3Cpath%20d%3D%22M86.66190488337568%2086.66190488337578L81.00505063388329%2081.0050506338834%22%2F%3E%3Cpath%20d%3D%22M99.64349137084885%2075.277359081557L94.77339993877908%2068.9305323592271%22%2F%3E%3Cpath%20d%3D%22M117.99999999999994%2072.61284993072962L109.99999999999994%2058.75644347017861%22%2F%3E%3Cpath%20d%3D%22M129.4857869278082%2058.04790170851014L126.42431946888746%2050.656865448419836%22%2F%3E%3Cpath%20d%3D%22M145.8358860464673%2052.49779092984298L143.7653336856471%2044.77038431953045%22%2F%3E%3Cpath%20d%3D%22M162.7705426269532%2049.12927829865703L161.72633308919276%2041.19771940766654%22%2F%3E%3Cpath%20d%3D%22M179.99999999999997%2056L179.99999999999997%2040%22%2F%3E%3Cpath%20d%3D%22M197.22945737304676%2049.12927829865703L198.27366691080718%2041.19771940766654%22%2F%3E%3Cpath%20d%3D%22M214.16411395353268%2052.497790929842964L216.23466631435284%2044.77038431953042%22%2F%3E%3Cpath%20d%3D%22M230.51421307219178%2058.047901708510125L233.57568053111248%2050.656865448419836%22%2F%3E%3Cpath%20d%3D%22M242%2072.61284993072961L250%2058.756443470178596%22%2F%3E%3Cpath%20d%3D%22M260.356508629151%2075.27735908155688L265.2266000612208%2068.930532359227%22%2F%3E%3Cpath%20d%3D%22M273.33809511662423%2086.66190488337571L278.99494936611666%2081.00505063388333%22%2F%3E%3Cpath%20d%3D%22M284.722640918443%2099.64349137084885L291.0694676407729%2094.77339993877908%22%2F%3E%3Cpath%20d%3D%22M287.3871500692704%20117.99999999999994L301.2435565298214%20109.99999999999994%22%2F%3E%3Cpath%20d%3D%22M301.95209829148985%20129.4857869278082L309.3431345515802%20126.42431946888746%22%2F%3E%3Cpath%20d%3D%22M307.502209070157%20145.83588604646715L315.2296156804695%20143.76533368564697%22%2F%3E%3Cpath%20d%3D%22M310.870721701343%20162.7705426269532L318.80228059233343%20161.72633308919276%22%2F%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%22180%22%20r%3D%22116%22%2F%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%22180%22%20r%3D%22105%22%20stroke-dasharray%3D%222%206%22%2F%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%22180%22%20r%3D%2274%22%2F%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%22180%22%20r%3D%2232%22%2F%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%22180%22%20r%3D%2210%22%2F%3E%3Cpath%20d%3D%22m180%2047%20115%20199H65Zm0%20266L65%20114h230ZM19%20180h322M180%2019v322%22%2F%3E%3Cpath%20d%3D%22m180%20145%2035%2035-35%2035-35-35Z%22%2F%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%2264%22%20r%3D%224%22%2F%3E%3Ccircle%20cx%3D%22280%22%20cy%3D%22238%22%20r%3D%224%22%2F%3E%3Ccircle%20cx%3D%2280%22%20cy%3D%22238%22%20r%3D%224%22%2F%3E%3Cellipse%20cx%3D%22180%22%20cy%3D%22180%22%20rx%3D%22170%22%20ry%3D%2257%22%20transform%3D%22rotate(-28%20180%20180)%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E\") center 44%/240px no-repeat;opacity:var(--ornament-weak);pointer-events:none}\n:host([data-ornaments=on]) .brand-mark{position:relative;border-radius:4px;background:linear-gradient(140deg,color-mix(in srgb,var(--gold) 17%,transparent),transparent);box-shadow:inset 0 0 0 3px var(--raised),inset 0 0 0 4px color-mix(in srgb,var(--gold) 45%,transparent)}\n:host([data-ornaments=on]) .brand h1{letter-spacing:4px}\n:host([data-ornaments=on]) .nav{position:relative;background-color:color-mix(in srgb,var(--raised) 60%,var(--surface));background-image:linear-gradient(0deg,transparent 5px,color-mix(in srgb,var(--gold) 14%,transparent) 5px 6px,transparent 6px)}\n:host([data-ornaments=on]) .nav button.active{color:var(--gold);background:linear-gradient(0deg,color-mix(in srgb,var(--gold) 13%,transparent),transparent)}\n:host([data-ornaments=on]) .nav button.active:after{height:6px;width:64px;bottom:1px;background:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20100%2024%22%20fill%3D%22none%22%20stroke%3D%22%23987240%22%20stroke-width%3D%221%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M0%2012h30l12-8%208%208-8%208-12-8m20%200%208-8%2012%208-12%208-8-8h50%22%2F%3E%3Ccircle%20cx%3D%2250%22%20cy%3D%2212%22%20r%3D%223%22%2F%3E%3C%2Fsvg%3E\") center/64px 15px no-repeat}\n:host([data-ornaments=on]) .id-card{position:relative;isolation:isolate;border-radius:7px;border-color:color-mix(in srgb,var(--gold) 55%,var(--line));background:linear-gradient(110deg,color-mix(in srgb,var(--gold) 15%,var(--surface)),color-mix(in srgb,var(--gold) 5%,var(--surface)) 55%,color-mix(in srgb,var(--gold) 12%,var(--surface)));padding:28px}\n:host([data-ornaments=on]) .id-card:before{display:block;content:\"\";position:absolute;inset:6px;z-index:-1;width:auto;height:auto;top:6px;right:6px;border:1px solid color-mix(in srgb,var(--gold) 22%,transparent);border-radius:3px;pointer-events:none;background:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%20fill%3D%22none%22%20stroke%3D%22%23987240%22%20stroke-width%3D%221%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M5%2057V5h52M12%2045V12h33M19%2036V19h17M5%2029h7M29%205v7M19%2029h10V19M42%205v8h10v10M5%2042h8v10h10%22%2F%3E%3Cpath%20d%3D%22m49%2031%205%205-5%205-5-5Zm-13%2013%205%205-5%205-5-5Z%22%2F%3E%3C%2Fsvg%3E\") left top/43px 43px no-repeat;opacity:.76}\n:host([data-ornaments=on]) .id-card:after{display:block;content:\"\";position:absolute;width:235px;height:235px;right:19%;top:-31px;border:0;border-radius:0;background:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20360%20360%22%20fill%3D%22none%22%20stroke%3D%22%23987240%22%20stroke-width%3D%221%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cg%20opacity%3D%22.7%22%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%22180%22%20r%3D%22161%22%2F%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%22180%22%20r%3D%22153%22%20stroke-dasharray%3D%223%207%22%2F%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%22180%22%20r%3D%22141%22%2F%3E%3Cpath%20d%3D%22M304%20180L320%20180%22%2F%3E%3Cpath%20d%3D%22M310.870721701343%20197.2294573730468L318.80228059233343%20198.2736669108072%22%2F%3E%3Cpath%20d%3D%22M307.50220907015705%20214.16411395353273L315.2296156804696%20216.23466631435292%22%2F%3E%3Cpath%20d%3D%22M301.95209829148985%20230.51421307219186L309.34313455158014%20233.57568053111257%22%2F%3E%3Cpath%20d%3D%22M287.38715006927043%20242L301.24355652982143%20250%22%2F%3E%3Cpath%20d%3D%22M284.72264091844306%20260.3565086291511L291.0694676407729%20265.2266000612209%22%2F%3E%3Cpath%20d%3D%22M273.3380951166243%20273.33809511662423L278.99494936611666%20278.99494936611666%22%2F%3E%3Cpath%20d%3D%22M260.3565086291511%20284.72264091844306L265.2266000612209%20291.0694676407729%22%2F%3E%3Cpath%20d%3D%22M242%20287.3871500692704L250%20301.2435565298214%22%2F%3E%3Cpath%20d%3D%22M230.51421307219186%20301.95209829148985L233.57568053111257%20309.34313455158014%22%2F%3E%3Cpath%20d%3D%22M214.16411395353273%20307.50220907015705L216.23466631435292%20315.2296156804696%22%2F%3E%3Cpath%20d%3D%22M197.22945737304684%20310.870721701343L198.27366691080724%20318.80228059233343%22%2F%3E%3Cpath%20d%3D%22M180%20304L180%20320%22%2F%3E%3Cpath%20d%3D%22M162.7705426269532%20310.870721701343L161.72633308919276%20318.80228059233343%22%2F%3E%3Cpath%20d%3D%22M145.8358860464673%20307.50220907015705L143.7653336856471%20315.2296156804696%22%2F%3E%3Cpath%20d%3D%22M129.4857869278082%20301.95209829148985L126.42431946888746%20309.3431345515802%22%2F%3E%3Cpath%20d%3D%22M118.00000000000003%20287.38715006927043L110.00000000000003%20301.24355652982143%22%2F%3E%3Cpath%20d%3D%22M99.64349137084888%20284.72264091844306L94.77339993877911%20291.0694676407729%22%2F%3E%3Cpath%20d%3D%22M86.66190488337574%20273.3380951166243L81.00505063388336%20278.99494936611666%22%2F%3E%3Cpath%20d%3D%22M75.27735908155697%20260.35650862915116L68.93053235922709%20265.2266000612209%22%2F%3E%3Cpath%20d%3D%22M72.6128499307296%20242L58.75644347017858%20250%22%2F%3E%3Cpath%20d%3D%22M58.04790170851015%20230.51421307219186L50.656865448419865%20233.5756805311126%22%2F%3E%3Cpath%20d%3D%22M52.49779092984299%20214.16411395353276L44.77038431953045%20216.23466631435295%22%2F%3E%3Cpath%20d%3D%22M49.12927829865703%20197.22945737304687L41.19771940766654%20198.27366691080726%22%2F%3E%3Cpath%20d%3D%22M56%20180.00000000000003L40%20180.00000000000003%22%2F%3E%3Cpath%20d%3D%22M49.12927829865703%20162.77054262695316L41.19771940766654%20161.72633308919276%22%2F%3E%3Cpath%20d%3D%22M52.49779092984298%20145.83588604646724L44.77038431953045%20143.76533368564708%22%2F%3E%3Cpath%20d%3D%22M58.04790170851014%20129.48578692780816L50.656865448419836%20126.42431946888745%22%2F%3E%3Cpath%20d%3D%22M72.61284993072958%20118.00000000000003L58.75644347017857%20110.00000000000004%22%2F%3E%3Cpath%20d%3D%22M75.27735908155695%2099.64349137084888L68.93053235922707%2094.77339993877911%22%2F%3E%3Cpath%20d%3D%22M86.66190488337568%2086.66190488337578L81.00505063388329%2081.0050506338834%22%2F%3E%3Cpath%20d%3D%22M99.64349137084885%2075.277359081557L94.77339993877908%2068.9305323592271%22%2F%3E%3Cpath%20d%3D%22M117.99999999999994%2072.61284993072962L109.99999999999994%2058.75644347017861%22%2F%3E%3Cpath%20d%3D%22M129.4857869278082%2058.04790170851014L126.42431946888746%2050.656865448419836%22%2F%3E%3Cpath%20d%3D%22M145.8358860464673%2052.49779092984298L143.7653336856471%2044.77038431953045%22%2F%3E%3Cpath%20d%3D%22M162.7705426269532%2049.12927829865703L161.72633308919276%2041.19771940766654%22%2F%3E%3Cpath%20d%3D%22M179.99999999999997%2056L179.99999999999997%2040%22%2F%3E%3Cpath%20d%3D%22M197.22945737304676%2049.12927829865703L198.27366691080718%2041.19771940766654%22%2F%3E%3Cpath%20d%3D%22M214.16411395353268%2052.497790929842964L216.23466631435284%2044.77038431953042%22%2F%3E%3Cpath%20d%3D%22M230.51421307219178%2058.047901708510125L233.57568053111248%2050.656865448419836%22%2F%3E%3Cpath%20d%3D%22M242%2072.61284993072961L250%2058.756443470178596%22%2F%3E%3Cpath%20d%3D%22M260.356508629151%2075.27735908155688L265.2266000612208%2068.930532359227%22%2F%3E%3Cpath%20d%3D%22M273.33809511662423%2086.66190488337571L278.99494936611666%2081.00505063388333%22%2F%3E%3Cpath%20d%3D%22M284.722640918443%2099.64349137084885L291.0694676407729%2094.77339993877908%22%2F%3E%3Cpath%20d%3D%22M287.3871500692704%20117.99999999999994L301.2435565298214%20109.99999999999994%22%2F%3E%3Cpath%20d%3D%22M301.95209829148985%20129.4857869278082L309.3431345515802%20126.42431946888746%22%2F%3E%3Cpath%20d%3D%22M307.502209070157%20145.83588604646715L315.2296156804695%20143.76533368564697%22%2F%3E%3Cpath%20d%3D%22M310.870721701343%20162.7705426269532L318.80228059233343%20161.72633308919276%22%2F%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%22180%22%20r%3D%22116%22%2F%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%22180%22%20r%3D%22105%22%20stroke-dasharray%3D%222%206%22%2F%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%22180%22%20r%3D%2274%22%2F%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%22180%22%20r%3D%2232%22%2F%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%22180%22%20r%3D%2210%22%2F%3E%3Cpath%20d%3D%22m180%2047%20115%20199H65Zm0%20266L65%20114h230ZM19%20180h322M180%2019v322%22%2F%3E%3Cpath%20d%3D%22m180%20145%2035%2035-35%2035-35-35Z%22%2F%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%2264%22%20r%3D%224%22%2F%3E%3Ccircle%20cx%3D%22280%22%20cy%3D%22238%22%20r%3D%224%22%2F%3E%3Ccircle%20cx%3D%2280%22%20cy%3D%22238%22%20r%3D%224%22%2F%3E%3Cellipse%20cx%3D%22180%22%20cy%3D%22180%22%20rx%3D%22170%22%20ry%3D%2257%22%20transform%3D%22rotate(-28%20180%20180)%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E\") center/contain no-repeat;opacity:var(--ornament-weak);z-index:-1;pointer-events:none}\n:host([data-ornaments=on]) .wf-corner{position:absolute;inset:6px;z-index:-1;pointer-events:none;overflow:hidden;border-radius:3px}\n:host([data-ornaments=on]) .wf-corner i{position:absolute;width:43px;height:43px;right:0;top:0;background:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%20fill%3D%22none%22%20stroke%3D%22%23987240%22%20stroke-width%3D%221%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M5%2057V5h52M12%2045V12h33M19%2036V19h17M5%2029h7M29%205v7M19%2029h10V19M42%205v8h10v10M5%2042h8v10h10%22%2F%3E%3Cpath%20d%3D%22m49%2031%205%205-5%205-5-5Zm-13%2013%205%205-5%205-5-5Z%22%2F%3E%3C%2Fsvg%3E\") center/contain no-repeat;transform:rotate(90deg);opacity:.76}\n:host([data-ornaments=on]) .wf-corner i:nth-child(2){top:auto;bottom:0;transform:rotate(180deg)}\n:host([data-ornaments=on]) .wf-corner i:nth-child(3){right:auto;left:0;top:auto;bottom:0;transform:rotate(270deg)}\n:host([data-ornaments=on]) .personal-token{border-radius:12px 12px 4px 4px;background:linear-gradient(115deg,color-mix(in srgb,var(--gold) 24%,var(--raised)),var(--raised));box-shadow:inset 0 0 0 3px var(--raised),inset 0 0 0 4px color-mix(in srgb,var(--gold) 55%,transparent),0 3px 7px #58401e0d}\n:host([data-ornaments=on]) .personal-token:before{display:block;inset:7px;border-color:color-mix(in srgb,var(--gold) 34%,transparent);border-radius:6px 6px 0 0}\n:host([data-ornaments=on]) .credit strong{font-family:Georgia,\"Times New Roman\",serif;color:var(--gold)}\n:host([data-ornaments=on]) .section-title h3:after{content:\"\";width:57px;height:18px;flex:none;background:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20100%2024%22%20fill%3D%22none%22%20stroke%3D%22%23987240%22%20stroke-width%3D%221%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M0%2012h30l12-8%208%208-8%208-12-8m20%200%208-8%2012%208-12%208-8-8h50%22%2F%3E%3Ccircle%20cx%3D%2250%22%20cy%3D%2212%22%20r%3D%223%22%2F%3E%3C%2Fsvg%3E\") center/contain no-repeat;opacity:.66;margin-left:5px}\n:host([data-ornaments=on]) .study-card{position:relative;isolation:isolate;overflow:hidden;border-radius:7px;background-image:linear-gradient(120deg,color-mix(in srgb,var(--gold) 5%,transparent),transparent 65%)}\n:host([data-ornaments=on]) .study-card:before{content:\"\";position:absolute;z-index:-1;width:260px;height:260px;right:-70px;top:-70px;background:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20360%20360%22%20fill%3D%22none%22%20stroke%3D%22%23987240%22%20stroke-width%3D%221%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cg%20opacity%3D%22.7%22%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%22180%22%20r%3D%22161%22%2F%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%22180%22%20r%3D%22153%22%20stroke-dasharray%3D%223%207%22%2F%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%22180%22%20r%3D%22141%22%2F%3E%3Cpath%20d%3D%22M304%20180L320%20180%22%2F%3E%3Cpath%20d%3D%22M310.870721701343%20197.2294573730468L318.80228059233343%20198.2736669108072%22%2F%3E%3Cpath%20d%3D%22M307.50220907015705%20214.16411395353273L315.2296156804696%20216.23466631435292%22%2F%3E%3Cpath%20d%3D%22M301.95209829148985%20230.51421307219186L309.34313455158014%20233.57568053111257%22%2F%3E%3Cpath%20d%3D%22M287.38715006927043%20242L301.24355652982143%20250%22%2F%3E%3Cpath%20d%3D%22M284.72264091844306%20260.3565086291511L291.0694676407729%20265.2266000612209%22%2F%3E%3Cpath%20d%3D%22M273.3380951166243%20273.33809511662423L278.99494936611666%20278.99494936611666%22%2F%3E%3Cpath%20d%3D%22M260.3565086291511%20284.72264091844306L265.2266000612209%20291.0694676407729%22%2F%3E%3Cpath%20d%3D%22M242%20287.3871500692704L250%20301.2435565298214%22%2F%3E%3Cpath%20d%3D%22M230.51421307219186%20301.95209829148985L233.57568053111257%20309.34313455158014%22%2F%3E%3Cpath%20d%3D%22M214.16411395353273%20307.50220907015705L216.23466631435292%20315.2296156804696%22%2F%3E%3Cpath%20d%3D%22M197.22945737304684%20310.870721701343L198.27366691080724%20318.80228059233343%22%2F%3E%3Cpath%20d%3D%22M180%20304L180%20320%22%2F%3E%3Cpath%20d%3D%22M162.7705426269532%20310.870721701343L161.72633308919276%20318.80228059233343%22%2F%3E%3Cpath%20d%3D%22M145.8358860464673%20307.50220907015705L143.7653336856471%20315.2296156804696%22%2F%3E%3Cpath%20d%3D%22M129.4857869278082%20301.95209829148985L126.42431946888746%20309.3431345515802%22%2F%3E%3Cpath%20d%3D%22M118.00000000000003%20287.38715006927043L110.00000000000003%20301.24355652982143%22%2F%3E%3Cpath%20d%3D%22M99.64349137084888%20284.72264091844306L94.77339993877911%20291.0694676407729%22%2F%3E%3Cpath%20d%3D%22M86.66190488337574%20273.3380951166243L81.00505063388336%20278.99494936611666%22%2F%3E%3Cpath%20d%3D%22M75.27735908155697%20260.35650862915116L68.93053235922709%20265.2266000612209%22%2F%3E%3Cpath%20d%3D%22M72.6128499307296%20242L58.75644347017858%20250%22%2F%3E%3Cpath%20d%3D%22M58.04790170851015%20230.51421307219186L50.656865448419865%20233.5756805311126%22%2F%3E%3Cpath%20d%3D%22M52.49779092984299%20214.16411395353276L44.77038431953045%20216.23466631435295%22%2F%3E%3Cpath%20d%3D%22M49.12927829865703%20197.22945737304687L41.19771940766654%20198.27366691080726%22%2F%3E%3Cpath%20d%3D%22M56%20180.00000000000003L40%20180.00000000000003%22%2F%3E%3Cpath%20d%3D%22M49.12927829865703%20162.77054262695316L41.19771940766654%20161.72633308919276%22%2F%3E%3Cpath%20d%3D%22M52.49779092984298%20145.83588604646724L44.77038431953045%20143.76533368564708%22%2F%3E%3Cpath%20d%3D%22M58.04790170851014%20129.48578692780816L50.656865448419836%20126.42431946888745%22%2F%3E%3Cpath%20d%3D%22M72.61284993072958%20118.00000000000003L58.75644347017857%20110.00000000000004%22%2F%3E%3Cpath%20d%3D%22M75.27735908155695%2099.64349137084888L68.93053235922707%2094.77339993877911%22%2F%3E%3Cpath%20d%3D%22M86.66190488337568%2086.66190488337578L81.00505063388329%2081.0050506338834%22%2F%3E%3Cpath%20d%3D%22M99.64349137084885%2075.277359081557L94.77339993877908%2068.9305323592271%22%2F%3E%3Cpath%20d%3D%22M117.99999999999994%2072.61284993072962L109.99999999999994%2058.75644347017861%22%2F%3E%3Cpath%20d%3D%22M129.4857869278082%2058.04790170851014L126.42431946888746%2050.656865448419836%22%2F%3E%3Cpath%20d%3D%22M145.8358860464673%2052.49779092984298L143.7653336856471%2044.77038431953045%22%2F%3E%3Cpath%20d%3D%22M162.7705426269532%2049.12927829865703L161.72633308919276%2041.19771940766654%22%2F%3E%3Cpath%20d%3D%22M179.99999999999997%2056L179.99999999999997%2040%22%2F%3E%3Cpath%20d%3D%22M197.22945737304676%2049.12927829865703L198.27366691080718%2041.19771940766654%22%2F%3E%3Cpath%20d%3D%22M214.16411395353268%2052.497790929842964L216.23466631435284%2044.77038431953042%22%2F%3E%3Cpath%20d%3D%22M230.51421307219178%2058.047901708510125L233.57568053111248%2050.656865448419836%22%2F%3E%3Cpath%20d%3D%22M242%2072.61284993072961L250%2058.756443470178596%22%2F%3E%3Cpath%20d%3D%22M260.356508629151%2075.27735908155688L265.2266000612208%2068.930532359227%22%2F%3E%3Cpath%20d%3D%22M273.33809511662423%2086.66190488337571L278.99494936611666%2081.00505063388333%22%2F%3E%3Cpath%20d%3D%22M284.722640918443%2099.64349137084885L291.0694676407729%2094.77339993877908%22%2F%3E%3Cpath%20d%3D%22M287.3871500692704%20117.99999999999994L301.2435565298214%20109.99999999999994%22%2F%3E%3Cpath%20d%3D%22M301.95209829148985%20129.4857869278082L309.3431345515802%20126.42431946888746%22%2F%3E%3Cpath%20d%3D%22M307.502209070157%20145.83588604646715L315.2296156804695%20143.76533368564697%22%2F%3E%3Cpath%20d%3D%22M310.870721701343%20162.7705426269532L318.80228059233343%20161.72633308919276%22%2F%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%22180%22%20r%3D%22116%22%2F%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%22180%22%20r%3D%22105%22%20stroke-dasharray%3D%222%206%22%2F%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%22180%22%20r%3D%2274%22%2F%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%22180%22%20r%3D%2232%22%2F%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%22180%22%20r%3D%2210%22%2F%3E%3Cpath%20d%3D%22m180%2047%20115%20199H65Zm0%20266L65%20114h230ZM19%20180h322M180%2019v322%22%2F%3E%3Cpath%20d%3D%22m180%20145%2035%2035-35%2035-35-35Z%22%2F%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%2264%22%20r%3D%224%22%2F%3E%3Ccircle%20cx%3D%22280%22%20cy%3D%22238%22%20r%3D%224%22%2F%3E%3Ccircle%20cx%3D%2280%22%20cy%3D%22238%22%20r%3D%224%22%2F%3E%3Cellipse%20cx%3D%22180%22%20cy%3D%22180%22%20rx%3D%22170%22%20ry%3D%2257%22%20transform%3D%22rotate(-28%20180%20180)%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E\") center/contain no-repeat;opacity:.19;pointer-events:none}\n:host([data-ornaments=on]) .study-card:after{content:\"\";position:absolute;z-index:-1;left:0;right:0;bottom:0;height:50px;background:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20320%2070%22%20fill%3D%22none%22%20stroke%3D%22%23987240%22%20stroke-width%3D%221%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cg%20opacity%3D%22.6%22%3E%3Cpath%20d%3D%22M0%2052h58c28%200%2028-26%208-26-14%200-16%2018-2%2018h56c18%200%2018-18%204-18-8%200-10%2010-2%2010h37c27%200%2027-30%205-30-17%200-18%2022-2%2022h62c16%200%2018-20%204-20-10%200-11%2013-2%2013h40c16%200%2016-16%203-16h51%22%2F%3E%3Cpath%20d%3D%22M0%2059h66c30%200%2030-9%2050-9h78c23%200%2023-14%2045-14h81M0%2066h90c20%200%2024-10%2048-10h54c21%200%2024-12%2045-12h83%22%2F%3E%3Cpath%20d%3D%22M20%2015h18c13%200%2013-13%203-13-7%200-7%209-1%209h24M248%2062h20c13%200%2013-13%203-13-7%200-7%209-1%209h28%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E\") right bottom/270px auto repeat-x;opacity:.13;pointer-events:none}\n:host([data-ornaments=on]) .news-box{position:relative;isolation:isolate;background-image:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%20fill%3D%22none%22%20stroke%3D%22%23987240%22%20stroke-width%3D%221%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M5%2057V5h52M12%2045V12h33M19%2036V19h17M5%2029h7M29%205v7M19%2029h10V19M42%205v8h10v10M5%2042h8v10h10%22%2F%3E%3Cpath%20d%3D%22m49%2031%205%205-5%205-5-5Zm-13%2013%205%205-5%205-5-5Z%22%2F%3E%3C%2Fsvg%3E\");background-size:16px;background-repeat:no-repeat;background-position:4px 4px}\n:host([data-ornaments=on]) .news-item{position:relative;z-index:0}\n:host([data-ornaments=on]) .city-card{padding:3px;border-color:color-mix(in srgb,var(--gold) 50%,var(--line));background:var(--raised);border-radius:7px}\n:host([data-ornaments=on]) .city-card>img{border-radius:3px 3px 0 0}\n:host([data-ornaments=on]) .city-copy{background:transparent}\n:host([data-ornaments=on]) .task-glyph{border-radius:3px;border:1px solid color-mix(in srgb,var(--gold) 35%,var(--line));color:var(--gold);background-color:color-mix(in srgb,var(--gold) 7%,var(--raised))}\n:host([data-ornaments=on]) .footer{position:relative;background:linear-gradient(90deg,var(--raised),var(--surface),var(--raised))}\n:host([data-ornaments=on]) .footer:before{content:\"\";position:absolute;inset:auto 35% -4px;height:40px;background:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20320%2070%22%20fill%3D%22none%22%20stroke%3D%22%23987240%22%20stroke-width%3D%221%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cg%20opacity%3D%22.6%22%3E%3Cpath%20d%3D%22M0%2052h58c28%200%2028-26%208-26-14%200-16%2018-2%2018h56c18%200%2018-18%204-18-8%200-10%2010-2%2010h37c27%200%2027-30%205-30-17%200-18%2022-2%2022h62c16%200%2018-20%204-20-10%200-11%2013-2%2013h40c16%200%2016-16%203-16h51%22%2F%3E%3Cpath%20d%3D%22M0%2059h66c30%200%2030-9%2050-9h78c23%200%2023-14%2045-14h81M0%2066h90c20%200%2024-10%2048-10h54c21%200%2024-12%2045-12h83%22%2F%3E%3Cpath%20d%3D%22M20%2015h18c13%200%2013-13%203-13-7%200-7%209-1%209h24M248%2062h20c13%200%2013-13%203-13-7%200-7%209-1%209h28%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E\") center/250px auto no-repeat;opacity:.13;pointer-events:none}\n:host([data-ornaments=on]) #wf-dialog .dialog-header{position:relative;isolation:isolate;background:var(--raised)}\n:host([data-ornaments=on]) #wf-dialog .dialog-header:after{content:\"\";position:absolute;z-index:-1;width:210px;right:40px;inset-block:0;background:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20320%2070%22%20fill%3D%22none%22%20stroke%3D%22%23987240%22%20stroke-width%3D%221%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cg%20opacity%3D%22.6%22%3E%3Cpath%20d%3D%22M0%2052h58c28%200%2028-26%208-26-14%200-16%2018-2%2018h56c18%200%2018-18%204-18-8%200-10%2010-2%2010h37c27%200%2027-30%205-30-17%200-18%2022-2%2022h62c16%200%2018-20%204-20-10%200-11%2013-2%2013h40c16%200%2016-16%203-16h51%22%2F%3E%3Cpath%20d%3D%22M0%2059h66c30%200%2030-9%2050-9h78c23%200%2023-14%2045-14h81M0%2066h90c20%200%2024-10%2048-10h54c21%200%2024-12%2045-12h83%22%2F%3E%3Cpath%20d%3D%22M20%2015h18c13%200%2013-13%203-13-7%200-7%209-1%209h24M248%2062h20c13%200%2013-13%203-13-7%200-7%209-1%209h28%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E\") center/210px auto no-repeat;opacity:.25;pointer-events:none}\n:host([data-ornaments=on][data-wanfa-theme=xuanqing]) .masthead:before,:host([data-ornaments=on][data-wanfa-theme=xuanqing]) .id-card:before,:host([data-ornaments=on][data-wanfa-theme=xuanqing]) .wf-corner,:host([data-ornaments=on][data-wanfa-theme=xuanqing]) .study-card:before{filter:brightness(1.6) saturate(.7)}\n:host([data-ornaments=off]) .wf-corner{display:none}\n@container(max-width:650px){:host([data-ornaments=on]) .id-card{padding:24px}:host([data-ornaments=on]) .id-card:after{right:-65px;top:30px;width:230px;height:230px;opacity:.15}:host([data-ornaments=on]) .masthead:before{inset:0;background-size:310px auto;opacity:.24}:host([data-ornaments=on]) .masthead:after{right:-40px;opacity:.14}:host([data-ornaments=on]) .section-title h3:after{width:34px;margin-left:0}:host([data-ornaments=on]) .id-card:before,:host([data-ornaments=on]) .wf-corner{inset:5px}:host([data-ornaments=on]) .credit{position:relative}:host([data-ornaments=on]) .study-card:before{width:210px;height:210px;right:-90px;top:-50px;opacity:.15}}\n@media(prefers-reduced-motion:reduce){:host([data-ornaments=on]) *{animation:none!important;scroll-behavior:auto!important}}\n@container(max-width:650px){:host([data-ornaments=on]) .id-card:before{background-size:26px 26px}:host([data-ornaments=on]) .wf-corner i{width:26px;height:26px}}\n\n.xp-region{margin:25px 0 0}.xp-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}.xp-heading h3{display:flex;align-items:center;gap:9px;font:500 17px/1.6 var(--serif);margin:0}.xp-heading svg{color:var(--gold);width:18px;height:18px}.xp-heading>span{font-size:12px;color:var(--faint)}.xp-card{position:relative;display:grid;grid-template-columns:46px minmax(0,1fr) auto;gap:18px;align-items:center;padding:22px 24px;border:1px solid var(--line);border-radius:7px;background:var(--surface-raised)}.xp-symbol{width:42px;height:52px;border:1px solid color-mix(in srgb,var(--gold) 50%,var(--line));border-radius:4px;color:var(--gold);background:var(--raised);display:grid;place-items:center;font:23px var(--serif);box-shadow:inset 0 0 0 3px var(--surface-raised),inset 0 0 0 4px color-mix(in srgb,var(--gold) 20%,transparent)}.xp-title{display:flex;align-items:center;flex-wrap:wrap;gap:10px}.xp-title h4{font:500 18px/1.6 var(--serif);margin:0}.xp-pill{display:inline-flex;align-items:center;gap:6px;color:var(--gold);font-size:12px;line-height:1.4;padding:4px 8px;border:1px solid var(--line);border-radius:4px;white-space:nowrap;background:var(--raised)}.xp-pill:before{content:\"\";width:4px;height:4px;border-radius:50%;background:currentColor}.xp-current{font-size:14px;color:var(--ink);margin:7px 0 4px}.xp-current span{color:var(--faint);margin-right:10px}.xp-note{font-size:13px;color:var(--muted);margin:0;line-height:1.8}.xp-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.xp-actions button{white-space:nowrap}.wf-live-btn{display:inline-flex;justify-content:center;align-items:center;gap:7px;min-height:40px;border:1px solid var(--line);border-radius:5px;padding:8px 15px;background:transparent;color:var(--ink);font:14px/1.5 var(--sans);cursor:pointer;touch-action:manipulation}.wf-live-btn:hover{background:var(--hover)}.wf-live-btn.primary{background:var(--active);border-color:var(--active);color:var(--on-active)}.wf-live-btn:disabled{cursor:default;opacity:.55}.wf-live-btn:focus-visible,.wf-live-tabs button:focus-visible,.wf-live-filters button:focus-visible,.wf-live-close:focus-visible{outline:2px solid var(--gold);outline-offset:4px}.wf-live-link{background:none;border:0;color:var(--gold);padding:8px 0;min-height:40px;font:14px var(--sans);cursor:pointer;text-underline-offset:4px}.wf-live-link:hover{text-decoration:underline}.xp-empty{padding:20px 24px;border:1px dashed var(--line);border-radius:7px;color:var(--muted);font-size:14px;line-height:1.8}.xp-empty strong{display:block;color:var(--ink);font-weight:500;margin-bottom:5px}\n.wf-live-board-head{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;margin-bottom:22px}.wf-live-board-head h2{font:500 26px/1.6 var(--serif);margin:4px 0}.wf-live-board-head p{font-size:14px;color:var(--muted);margin:7px 0 0}.wf-live-eyebrow{font-size:12px;letter-spacing:1px;color:var(--faint)}.wf-live-board-head>.wf-live-btn{margin-top:9px}.wf-live-account{display:flex;justify-content:space-between;flex-wrap:wrap;align-items:center;gap:16px;padding:16px 20px;background:var(--raised);border:1px solid var(--line);border-radius:7px;margin-bottom:22px}.wf-live-account>div{display:flex;gap:18px;flex-wrap:wrap;font-size:13px;color:var(--muted)}.wf-live-account b{color:var(--ink);font-weight:500;margin-right:7px}.wf-live-account .balance{font:23px Georgia,serif;color:var(--gold);margin-left:10px}.wf-live-tabs{display:flex;gap:24px;border-bottom:1px solid var(--line);margin-bottom:18px}.wf-live-tabs button {\n  position: relative;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  min-height: 40px;\n  padding: 8px 0;\n  border: 0;\n  background: none;\n  color: var(--muted);\n  font: 14px/1.6 var(--sans);\n  text-align: center;\n  cursor: pointer;\n}.wf-live-tabs button.active{color:var(--ink);font-weight:500}.wf-live-tabs button.active:after{content:\"\";position:absolute;inset:auto 0 -1px;height:2px;background:var(--gold)}.wf-live-tabs small{font-size:12px;margin-left:6px;color:var(--faint)}.wf-live-filters{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:18px}.wf-live-filters button{background:transparent;color:var(--muted);border:1px solid var(--line);border-radius:5px;padding:7px 11px;min-height:36px;font:12px var(--sans);cursor:pointer}.wf-live-filters button.active{background:var(--raised);color:var(--ink);border-color:var(--gold)}.wf-live-filters>span{margin-left:auto;font-size:12px;color:var(--faint)}.wf-live-task-list{display:grid;gap:14px}.wf-live-task{padding:22px 24px;border:1px solid var(--line);border-radius:7px;background:var(--surface-raised);position:relative}.wf-live-task-top {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr) fit-content(42%);\n  gap: 16px;\n  align-items: start;\n}.wf-live-task-kicker{display:flex;gap:9px;align-items:center;font-size:12px;color:var(--faint);margin-bottom:7px}.wf-live-task h3{font:500 21px/1.6 var(--serif);margin:0}.wf-live-task .reward {\n  max-inline-size: 14rem;\n  padding-inline-start: 20px;\n  border-inline-start: 1px solid var(--line-soft);\n  color: var(--muted);\n  font-size: 12px;\n  text-align: end;\n  overflow-wrap: anywhere;\n}.wf-live-task .reward strong{display:block;font:30px/1.3 Georgia,serif;color:var(--gold);margin-bottom:3px}.wf-live-task p{font-size:14px;line-height:1.8;color:var(--muted);margin:12px 0}.wf-live-task-meta{display:flex;flex-wrap:wrap;gap:8px 24px;font-size:12px;color:var(--faint);margin:14px 0 18px}.wf-live-task-meta b{font-weight:400;color:var(--muted);margin-right:7px}.wf-live-task-bottom{border-top:1px solid var(--line-soft);padding-top:15px;display:flex;justify-content:space-between;align-items:center;gap:16px}.wf-live-task-bottom>.xp-pill{font-size:12px}.wf-live-task-bottom .xp-actions{gap:16px}.wf-live-quiet-note{font-size:12px;color:var(--faint);margin:16px 0 0;line-height:1.8}.wf-live-notice{background:var(--raised);border:1px solid var(--line);border-radius:6px;padding:12px 16px;color:var(--muted);font-size:14px;line-height:1.8;margin-bottom:18px}.wf-live-notice:empty{display:none}.wf-live-notice.success{color:var(--positive)}\n.prototype-dialog{padding:0;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink);width:650px;max-width:calc(100vw - 32px);max-height:90vh;max-height:90dvh;font:15px/1.8 var(--sans);overflow:hidden;box-shadow:0 18px 70px #0004}.prototype-dialog[open]{display:flex;flex-direction:column}.prototype-dialog::backdrop{background:#101514a3}.wf-live-dialog-head{padding:22px 24px;border-bottom:1px solid var(--line);background-color:var(--raised);position:relative;display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex:none}.wf-live-dialog-head h2{font:500 23px/1.6 var(--serif);margin:4px 0 0}.wf-live-close{background:transparent;border:1px solid var(--line);color:var(--ink);width:40px;height:40px;border-radius:5px;cursor:pointer;flex:none;font:24px/1 var(--sans)}.wf-live-dialog-body{padding:24px;overflow:auto;overscroll-behavior:contain;min-height:0}.wf-live-dialog-body p{margin:0 0 16px;color:var(--muted);line-height:1.8}.wf-live-section+.wf-live-section{border-top:1px solid var(--line-soft);padding-top:20px;margin-top:22px}.wf-live-section h3{font-size:14px;font-weight:500;margin:0 0 12px;color:var(--ink)}.wf-live-facts{margin:0;display:grid;grid-template-columns:84px minmax(0,1fr);gap:12px 18px;font-size:14px}.wf-live-facts dt{color:var(--faint)}.wf-live-facts dd{margin:0;color:var(--ink);overflow-wrap:anywhere}.wf-live-reward-banner{display:flex;justify-content:space-between;align-items:center;gap:14px;padding:16px 18px;background:var(--raised);border:1px solid var(--line);border-radius:6px;margin-bottom:22px}.wf-live-reward-banner>span{color:var(--muted);font-size:13px}.wf-live-reward-banner strong{font:30px/1.4 Georgia,serif;color:var(--gold)}.wf-live-reward-banner strong small{font:12px var(--sans);color:var(--muted);margin-left:7px}.wf-live-dialog-actions{display:flex;flex-wrap:wrap;gap:12px;justify-content:flex-end;margin-top:24px;padding-top:20px;border-top:1px solid var(--line-soft)}.wf-live-timeline{padding:0;margin:0;list-style:none}.wf-live-timeline li{position:relative;padding:0 0 22px 25px;margin-left:4px;border-left:1px solid var(--line)}.wf-live-timeline li:last-child{padding-bottom:0;border-left-color:transparent}.wf-live-timeline li:before{content:\"\";position:absolute;left:-4px;top:7px;width:7px;height:7px;border-radius:50%;background:var(--gold)}.wf-live-timeline li.current:before{box-shadow:0 0 0 4px var(--raised)}.wf-live-timeline strong{font-size:14px;font-weight:500}.wf-live-timeline time{float:right;font-size:12px;color:var(--faint)}.wf-live-timeline p{font-size:13px;line-height:1.8;margin:6px 0 0}.wf-live-todo{border-left:2px solid var(--gold);padding:12px 16px;background:var(--raised);font-size:14px;color:var(--ink)}.wf-live-draft{margin-top:22px}.wf-live-draft label{display:block;font-size:14px;margin-bottom:8px}.wf-live-draft textarea{display:block;width:100%;min-height:150px;resize:vertical;border:1px solid var(--line);border-radius:5px;padding:14px;background:var(--surface-raised);color:var(--ink);font:14px/1.8 var(--sans)}.wf-live-draft textarea:focus-visible{outline:2px solid var(--gold);outline-offset:3px}.wf-live-draft .wf-live-notice{margin:12px 0 0}.wf-live-draft .xp-actions{margin-top:12px}.wf-live-small{font-size:12px!important;color:var(--faint)!important;margin-top:10px!important}\n:host([data-ornaments=on]) .xp-card,:host([data-ornaments=on]) .wf-live-task{background-image:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%20fill%3D%22none%22%20stroke%3D%22%23987240%22%20stroke-width%3D%221%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M5%2057V5h52M12%2045V12h33M19%2036V19h17M5%2029h7M29%205v7M19%2029h10V19M42%205v8h10v10M5%2042h8v10h10%22%2F%3E%3Cpath%20d%3D%22m49%2031%205%205-5%205-5-5Zm-13%2013%205%205-5%205-5-5Z%22%2F%3E%3C%2Fsvg%3E\");background-position:5px 5px;background-repeat:no-repeat;background-size:21px}:host([data-ornaments=on]) .wf-live-dialog-head{background-image:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20320%2070%22%20fill%3D%22none%22%20stroke%3D%22%23987240%22%20stroke-width%3D%221%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cg%20opacity%3D%22.6%22%3E%3Cpath%20d%3D%22M0%2052h58c28%200%2028-26%208-26-14%200-16%2018-2%2018h56c18%200%2018-18%204-18-8%200-10%2010-2%2010h37c27%200%2027-30%205-30-17%200-18%2022-2%2022h62c16%200%2018-20%204-20-10%200-11%2013-2%2013h40c16%200%2016-16%203-16h51%22%2F%3E%3Cpath%20d%3D%22M0%2059h66c30%200%2030-9%2050-9h78c23%200%2023-14%2045-14h81M0%2066h90c20%200%2024-10%2048-10h54c21%200%2024-12%2045-12h83%22%2F%3E%3Cpath%20d%3D%22M20%2015h18c13%200%2013-13%203-13-7%200-7%209-1%209h24M248%2062h20c13%200%2013-13%203-13-7%200-7%209-1%209h28%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E\");background-size:260px auto;background-repeat:no-repeat;background-position:80% center}\n@container(max-width:850px){.xp-card{grid-template-columns:42px minmax(0,1fr)}.xp-card>.xp-actions{grid-column:2}.wf-live-task-top{gap:10px}.wf-live-task .reward{padding-left:14px}}\n@container(max-width:650px){.xp-region{margin-top:22px}.xp-heading h3{font-size:16px}.xp-heading>span{font-size:11px}.xp-card{padding:20px;gap:12px;grid-template-columns:32px minmax(0,1fr)}.xp-symbol{width:30px;height:40px;font-size:18px}.xp-title{gap:6px}.xp-title h4{font-size:17px}.xp-current{font-size:14px;margin-top:8px}.xp-note{font-size:13px}.xp-card>.xp-actions{grid-column:1/-1;justify-content:flex-end;border-top:1px solid var(--line-soft);padding-top:14px;margin-top:4px}.wf-live-board-head{flex-wrap:wrap;gap:12px}.wf-live-board-head h2{font-size:23px}.wf-live-board-head>.wf-live-btn{margin:0}.wf-live-account{padding:14px 16px;gap:12px}.wf-live-account>div{gap:10px}.wf-live-tabs{gap:19px}.wf-live-tabs button{font-size:13px}.wf-live-filters>span{flex-basis:100%;margin-top:2px}.wf-live-task{padding:20px 16px}.wf-live-task h3{font-size:18px}.wf-live-task .reward{padding-left:12px}.wf-live-task .reward strong{font-size:27px}.wf-live-task-meta{gap:8px 14px}.wf-live-task-bottom{align-items:flex-start;flex-wrap:wrap;gap:10px}.wf-live-task-bottom .xp-actions{margin-left:auto;gap:12px}.wf-live-task-bottom .wf-live-btn{padding:8px 12px;font-size:13px}.wf-live-task-bottom .wf-live-link{font-size:13px}}\n@media(max-width:650px){.prototype-dialog{max-width:calc(100vw - 24px);max-height:91dvh}.wf-live-dialog-head,.wf-live-dialog-body{padding:20px}.wf-live-dialog-head h2{font-size:21px}.wf-live-facts{grid-template-columns:72px minmax(0,1fr);gap:12px}.wf-live-timeline time{float:none;display:block}.wf-live-dialog-actions{justify-content:stretch}.wf-live-dialog-actions>.wf-live-btn{flex:1}.wf-live-reward-banner{padding:14px;align-items:flex-start}.wf-live-reward-banner strong{font-size:27px}.wf-live-section h3{margin-bottom:10px}}\n.wf-live-task .reward{margin:0;line-height:1.5}\n:host([data-wanfa-theme=xuanqing]) .wf-live-btn.primary{background:#dcd3b9;border-color:#dcd3b9;color:#15282b}\n@media(max-width:650px){:host([data-ornaments=on]) .wf-live-dialog-head{background-size:135px auto;background-position:right center}}\n\n.wf-live-btn.primary{background:var(--active);color:var(--on-active)}:host([data-wanfa-theme=xuanqing]) .wf-live-btn.primary{background:#dcd3b9;border-color:#dcd3b9;color:#15282b}.xp-region+.home-grid{margin-top:25px}.xp-card+.xp-card{margin-top:12px}.dialog-actions{display:flex;gap:12px;margin-top:24px}.wf-live-reward-banner strong{font:500 20px/1.6 var(--serif)}\n\n@container(max-width:450px) {\n  .wf-live-task-top {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .wf-live-task .reward {\n    max-inline-size: none;\n    padding: 8px 0 0;\n    border-inline-start: 0;\n    border-block-start: 1px solid var(--line-soft);\n    text-align: start;\n  }\n\n  .wf-live-task .reward strong {\n    display: inline;\n    margin: 0 0.4em 0 0;\n    white-space: nowrap;\n  }\n}\n\n#wf-dialog.wf-calendar-dialog {\n  --cal-gold: #8c602a;\n  --cal-jade: #306761;\n  --cal-selected: #855b27;\n  --cal-on-selected: #fff8e8;\n  --cal-paper: #f5eddf;\n  --cal-panel: #fbf5e9;\n  --cal-hero: #eadbc1;\n  --cal-weekend: #825f55;\n  --cal-trace: color-mix(in srgb, var(--cal-gold) 27%, transparent);\n  --cal-line: color-mix(in srgb, var(--cal-gold) 43%, var(--line));\n  --cal-quiet: color-mix(in srgb, var(--cal-paper) 80%, var(--cal-panel));\n  --cal-sect-wash: color-mix(in srgb, var(--cal-gold) 9%, transparent);\n  --cal-personal-wash: color-mix(in srgb, var(--cal-jade) 9%, transparent);\n  width: 1180px;\n  max-height: 94vh;\n  max-height: 94dvh;\n  border-color: var(--cal-line);\n  border-radius: 16px;\n  background: var(--cal-paper);\n  box-shadow: 0 24px 75px #080d114d;\n}\n\n:host([data-wanfa-theme=xuanqing]) #wf-dialog.wf-calendar-dialog {\n  --cal-gold: #e0bc7e;\n  --cal-jade: #a2d0c3;\n  --cal-selected: #e5c587;\n  --cal-on-selected: #22271e;\n  --cal-paper: #101f24;\n  --cal-panel: #14282b;\n  --cal-hero: #1c3638;\n  --cal-weekend: #b7a09b;\n  box-shadow: 0 24px 90px #03090cd9;\n}\n\n#wf-dialog.wf-calendar-dialog::backdrop {\n  background: #070f16b8;\n  backdrop-filter: blur(3px);\n}\n\n/* 浑天仪的刻线收在卷首，给月格留出完整的阅读空间。 */\n:host #wf-dialog.wf-calendar-dialog .dialog-header {\n  position: relative;\n  isolation: isolate;\n  overflow: hidden;\n  align-items: center;\n  padding: 20px 26px;\n  border-color: var(--cal-line);\n  background:\n    radial-gradient(ellipse at 75% 100%, var(--cal-trace), transparent 61%),\n    linear-gradient(114deg, var(--cal-hero), var(--cal-panel) 58%, var(--cal-paper));\n}\n\n:host #wf-dialog.wf-calendar-dialog .dialog-header::before {\n  content: \"\";\n  position: absolute;\n  inset: 5px 8px auto;\n  z-index: -1;\n  height: 1px;\n  background: linear-gradient(90deg, var(--cal-trace), transparent 22%, var(--cal-trace) 74%, transparent);\n}\n\n:host #wf-dialog.wf-calendar-dialog .dialog-header::after {\n  z-index: -1;\n  width: 300px;\n  height: 300px;\n  inset: auto 12% -126px auto;\n  transform: rotate(-16deg);\n  opacity: .7;\n  background:\n    radial-gradient(circle at 50% 50%, var(--cal-gold) 0 2px, transparent 3px),\n    radial-gradient(circle at 74% 53%, var(--cal-gold) 0 2px, transparent 3px),\n    radial-gradient(circle at 22% 43%, var(--cal-jade) 0 1px, transparent 2px),\n    radial-gradient(ellipse 41% 15% at center, transparent 98%, var(--cal-trace) 99%, transparent 100%),\n    radial-gradient(ellipse 29% 42% at center, transparent 98%, var(--cal-trace) 99%, transparent 100%),\n    radial-gradient(circle at center, transparent 22%, var(--cal-trace) 22.2% 22.6%, transparent 23% 33%,\n      var(--cal-trace) 33.2% 33.6%, transparent 34% 42%, var(--cal-trace) 42.2% 42.6%, transparent 43%),\n    repeating-conic-gradient(from 7.5deg, var(--cal-trace) 0deg .45deg, transparent .55deg 15deg);\n  mask-image: radial-gradient(circle, transparent 7%, #000 12% 53%, transparent 58%);\n  pointer-events: none;\n}\n\n#wf-dialog .wf-calendar-heading {\n  display: flex;\n  align-items: center;\n  gap: 17px;\n}\n\n.wf-calendar-seal {\n  position: relative;\n  display: grid;\n  flex: none;\n  place-items: center;\n  width: 55px;\n  height: 55px;\n  border: 1px solid var(--cal-line);\n  border-radius: 14px 14px 14px 4px;\n  background: linear-gradient(145deg, var(--cal-sect-wash), var(--cal-paper));\n  color: var(--cal-gold);\n  box-shadow: inset 0 0 0 3px var(--cal-panel);\n}\n\n.wf-calendar-seal::after {\n  content: \"\";\n  position: absolute;\n  right: 2px;\n  bottom: 2px;\n  width: 6px;\n  height: 6px;\n  transform: rotate(45deg);\n  border: 1px solid var(--cal-line);\n  background: var(--cal-panel);\n}\n\n.wf-calendar-seal i {\n  position: relative;\n  width: 25px;\n  aspect-ratio: 1;\n  border: 1px solid currentColor;\n  border-radius: 50%;\n  background: radial-gradient(circle, currentColor 0 1.5px, transparent 2px);\n}\n\n.wf-calendar-seal i::before, .wf-calendar-seal i::after {\n  content: \"\";\n  position: absolute;\n  inset: 6px -3px;\n  border: 1px solid currentColor;\n  border-radius: 50%;\n  transform: rotate(-34deg);\n}\n\n.wf-calendar-seal i::after { transform: rotate(44deg); opacity: .66; }\n\n#wf-dialog .wf-calendar-heading .eyebrow {\n  display: block;\n  color: var(--cal-gold);\n  font-size: 11px;\n  line-height: 1.65;\n  letter-spacing: .24em;\n}\n\n#wf-dialog .wf-calendar-heading h2 {\n  margin: 3px 0 0;\n  font: 500 clamp(25px, 3.1vw, 36px)/1.15 var(--serif);\n  letter-spacing: .11em;\n}\n\n#wf-dialog .wf-calendar-heading h2:focus-visible { outline: none; }\n\n#wf-dialog.wf-calendar-dialog .dialog-body {\n  padding: 18px 24px 20px;\n  overflow-anchor: none;\n  scrollbar-width: thin;\n  scrollbar-color: var(--cal-line) transparent;\n  scrollbar-gutter: stable;\n}\n\n.wf-schedule {\n  display: grid;\n  grid-template-columns: minmax(0, 1.93fr) minmax(274px, 1fr);\n  align-items: start;\n  gap: 18px 22px;\n}\n\n.wf-schedule-main, .wf-calendar-rail { min-width: 0; }\n\n.wf-calendar-context {\n  display: grid;\n  grid-column: 1 / -1;\n  grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr);\n  margin: 0;\n  overflow: hidden;\n  border: 1px solid var(--line);\n  border-radius: 10px;\n  background: linear-gradient(113deg, var(--cal-panel), var(--cal-quiet));\n}\n\n.wf-calendar-context > div { padding: 10px 15px 11px; }\n.wf-calendar-context > div + div { border-inline-start: 1px solid var(--line-soft); }\n.wf-calendar-context dt, .wf-calendar-context dd { margin: 0; }\n\n.wf-calendar-context dt {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  margin-bottom: 2px;\n  color: var(--cal-gold);\n  font-size: 11px;\n  line-height: 1.45;\n  letter-spacing: .08em;\n}\n\n.wf-calendar-context dt svg, .wf-calendar-place svg {\n  width: 14px;\n  height: 14px;\n  flex: none;\n  color: var(--cal-gold);\n}\n\n.wf-calendar-context dd strong {\n  display: block;\n  font-size: 14px;\n  font-weight: 650;\n  font-variant-numeric: tabular-nums;\n  line-height: 1.48;\n}\n\n.wf-calendar-context dd small {\n  display: block;\n  margin-top: 1px;\n  color: var(--muted);\n  font-size: 12px;\n  line-height: 1.38;\n}\n\n.wf-calendar-nav, .wf-calendar-controls, .wf-calendar-arrows {\n  display: flex;\n  align-items: center;\n}\n\n.wf-calendar-nav {\n  justify-content: space-between;\n  gap: 8px;\n  min-height: 65px;\n  margin-bottom: 10px;\n}\n\n.wf-calendar-controls { gap: 10px; flex: none; }\n.wf-calendar-arrows { gap: 5px; }\n.wf-calendar-picker { position: relative; }\n\n.wf-calendar-picker summary {\n  display: grid;\n  justify-items: start;\n  gap: 2px;\n  width: fit-content;\n  padding: 2px 2px 4px;\n  color: var(--ink);\n  cursor: pointer;\n  list-style: none;\n}\n\n.wf-calendar-picker summary::-webkit-details-marker { display: none; }\n.wf-calendar-month-meta { color: var(--cal-gold); font-size: 11px; line-height: 1.42; }\n\n.wf-calendar-month-label {\n  display: flex;\n  align-items: baseline;\n  gap: 7px;\n  font: 500 17px/1 var(--serif);\n}\n\n.wf-calendar-month-label b {\n  font: 500 49px/.95 \"Georgia\", var(--serif);\n  font-variant-numeric: lining-nums tabular-nums;\n  letter-spacing: -.05em;\n}\n\n.wf-calendar-month-label::after {\n  content: \"\";\n  align-self: center;\n  width: 7px;\n  height: 7px;\n  margin: 0 3px 2px 4px;\n  border: solid currentColor;\n  border-width: 0 1.5px 1.5px 0;\n  color: var(--cal-gold);\n  transform: rotate(45deg);\n  transition: transform .16s ease;\n}\n\n.wf-calendar-picker[open] .wf-calendar-month-label::after { transform: rotate(225deg); }\n.wf-calendar-picker summary:focus-visible { outline: 2px solid var(--cal-gold); outline-offset: 3px; border-radius: 4px; }\n\n.wf-calendar-arrow, .wf-calendar-controls .btn, .wf-calendar-day-head .btn {\n  display: inline-flex;\n  min-height: 42px;\n  align-items: center;\n  justify-content: center;\n  margin: 0;\n  border: 1px solid var(--line);\n  border-radius: 8px;\n  background: var(--cal-panel);\n  color: var(--ink);\n  font: 500 12px/1.35 var(--sans);\n  white-space: nowrap;\n}\n\n.wf-calendar-controls .btn, .wf-calendar-day-head .btn { padding: 7px 12px; }\n.wf-calendar-arrow { width: 42px; padding: 0; cursor: pointer; }\n\n.wf-calendar-arrow::before {\n  content: \"\";\n  width: 7px;\n  height: 7px;\n  border: solid currentColor;\n  border-width: 1.5px 1.5px 0 0;\n  transform: translateX(-2px) rotate(45deg);\n}\n\n.wf-calendar-arrow.previous::before { transform: translateX(2px) rotate(-135deg); }\n\n.wf-calendar-arrow:hover, .wf-calendar-controls .btn:hover, .wf-calendar-day-head .btn:hover,\n.wf-calendar-picker summary:hover {\n  color: var(--cal-gold);\n}\n\n.wf-calendar-picker-form {\n  position: absolute;\n  z-index: 2;\n  top: calc(100% + 8px);\n  inset-inline-start: 0;\n  display: flex;\n  flex-wrap: wrap;\n  align-items: end;\n  gap: 8px;\n  width: max-content;\n  max-width: min(355px, calc(100vw - 45px));\n  padding: 12px;\n  border: 1px solid var(--cal-line);\n  border-radius: 10px;\n  background: var(--cal-panel);\n  box-shadow: 0 12px 28px #080b1055;\n}\n\n.wf-calendar-picker-form label {\n  display: flex;\n  flex: 1 1 56px;\n  flex-direction: column;\n  gap: 4px;\n  color: var(--muted);\n  font-size: 12px;\n}\n\n.wf-calendar-picker-form input, .wf-calendar-picker-form select {\n  width: 100%;\n  min-height: 38px;\n  padding: 5px 7px;\n  border: 1px solid var(--line);\n  border-radius: 6px;\n  background: var(--cal-paper);\n  color: var(--ink);\n  font: 14px var(--sans);\n}\n\n.wf-calendar-picker-form .btn { min-height: 38px; padding: 6px 10px; border-radius: 6px; }\n\n.wf-calendar-board {\n  overflow: hidden;\n  border: 1px solid var(--cal-line);\n  border-radius: 11px;\n  background: var(--cal-panel);\n}\n\n.wf-calendar-week {\n  background: linear-gradient(96deg, var(--cal-sect-wash), transparent 64%);\n  border-bottom: 1px solid var(--cal-line);\n}\n\n.wf-calendar-week span {\n  padding: 7px 0;\n  color: var(--cal-gold);\n  font: 500 12px/1.45 var(--sans);\n}\n\n.wf-calendar-week span:nth-last-child(-n+2) { color: var(--cal-weekend); }\n\n.wf-calendar-row { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); }\n.wf-calendar-row + .wf-calendar-row { border-top: 1px solid var(--line-soft); }\n\n#wf-dialog .wf-month-grid .wf-day, .wf-calendar-blank {\n  display: flex;\n  width: 100%;\n  min-height: 82px;\n  flex-direction: column;\n  align-items: stretch;\n  gap: 2px;\n  margin: 0;\n  padding: 6px 5px 4px;\n  border: 0;\n  border-inline-end: 1px solid var(--line-soft);\n  border-radius: 0;\n  background: transparent;\n  color: var(--ink);\n  font-family: var(--sans);\n  text-align: start;\n}\n\n#wf-dialog .wf-month-grid .wf-day:last-child, .wf-calendar-blank:last-child { border-inline-end: 0; }\n#wf-dialog .wf-month-grid .wf-day { opacity: 1; cursor: pointer; }\n#wf-dialog .wf-month-grid .wf-day.weekend { background: var(--cal-quiet); }\n#wf-dialog .wf-month-grid .wf-day.weekend .wf-day-number { color: var(--cal-weekend); }\n#wf-dialog .wf-month-grid .wf-day.other, .wf-calendar-blank { background: var(--cal-paper); }\n#wf-dialog .wf-month-grid .wf-day.other .wf-day-number { color: var(--faint); }\n#wf-dialog .wf-month-grid .wf-day.today { box-shadow: none; }\n\n#wf-dialog .wf-month-grid .wf-day:hover {\n  background: color-mix(in srgb, var(--cal-gold) 7%, var(--cal-panel));\n}\n\n#wf-dialog .wf-month-grid .wf-day.selected {\n  background: linear-gradient(155deg, var(--cal-sect-wash), var(--cal-panel));\n  box-shadow: inset 0 0 0 1px var(--cal-trace);\n}\n\n#wf-dialog .wf-month-grid .wf-day:focus-visible { outline-offset: -2px; }\n\n#wf-dialog .wf-month-grid .wf-day-number {\n  align-self: center;\n  display: grid;\n  flex: none;\n  place-items: center;\n  width: 30px;\n  height: 30px;\n  margin-bottom: 1px;\n  border-radius: 50%;\n  color: var(--ink);\n  font: 550 15px/1 var(--sans);\n  font-variant-numeric: tabular-nums;\n  text-align: center;\n}\n\n#wf-dialog .wf-month-grid .wf-day.today .wf-day-number {\n  color: var(--cal-gold);\n  box-shadow: inset 0 0 0 1px var(--cal-gold);\n}\n\n#wf-dialog .wf-month-grid .wf-day.selected .wf-day-number {\n  background: var(--cal-selected);\n  color: var(--cal-on-selected);\n  font-weight: 750;\n}\n\n#wf-dialog .wf-month-grid .wf-day.selected.today .wf-day-number {\n  box-shadow: 0 0 0 1px var(--cal-panel), 0 0 0 2px var(--cal-gold);\n}\n\n.wf-calendar-entry {\n  --cal-entry-ink: var(--cal-gold);\n  display: grid;\n  flex: none;\n  grid-template-columns: 4px minmax(0, 1fr);\n  column-gap: 3px;\n  padding: 1px 2px 1px 3px;\n  border-radius: 3px;\n  background: var(--cal-sect-wash);\n  color: var(--cal-entry-ink);\n  font-size: 12px;\n  line-height: 1.2;\n}\n\n.wf-calendar-entry > span {\n  display: -webkit-box;\n  -webkit-box-orient: vertical;\n  -webkit-line-clamp: 2;\n  overflow: hidden;\n  overflow-wrap: anywhere;\n}\n\n.wf-calendar-entry::before {\n  width: 4px;\n  height: 4px;\n  margin-top: .39em;\n  border-radius: 50%;\n  background: var(--cal-entry-ink);\n  content: \"\";\n}\n\n.wf-calendar-entry.personal {\n  --cal-entry-ink: var(--cal-jade);\n  background: var(--cal-personal-wash);\n}\n\n.wf-calendar-entry.own { font-weight: 700; }\n.wf-calendar-entry.canceled { text-decoration: line-through; color: var(--muted); }\n\n.wf-calendar-more {\n  flex: none;\n  overflow: hidden;\n  padding-inline: 2px;\n  color: var(--muted);\n  font-size: 10px;\n  line-height: 1.1;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.wf-calendar-legend {\n  display: flex;\n  flex-wrap: wrap;\n  justify-content: center;\n  gap: 5px 17px;\n  padding-top: 9px;\n  color: var(--muted);\n  font-size: 11px;\n  line-height: 1.5;\n}\n\n.wf-calendar-legend span { display: inline-flex; align-items: center; gap: 5px; }\n\n.wf-calendar-legend span::before {\n  content: \"\";\n  width: 6px;\n  height: 6px;\n  border-radius: 50%;\n  background: var(--cal-gold);\n}\n\n.wf-calendar-legend .personal::before { background: var(--cal-jade); }\n.wf-calendar-legend .today::before { border: 1px solid var(--cal-gold); background: transparent; }\n\n.wf-calendar-rail {\n  display: grid;\n  gap: 13px;\n}\n\n.wf-calendar-day-panel, .wf-calendar-next, .wf-calendar-pending {\n  border: 1px solid var(--line);\n  border-radius: 11px;\n  background: var(--cal-panel);\n}\n\n.wf-calendar-day-panel {\n  padding: 15px 15px 3px;\n  border-top-color: var(--cal-line);\n  background: linear-gradient(170deg, var(--cal-sect-wash), transparent 120px), var(--cal-panel);\n}\n\n.wf-calendar-day-head, .wf-calendar-item-head, .wf-calendar-item-foot, .wf-calendar-next {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n}\n\n.wf-calendar-day-head { margin-bottom: 11px; }\n#wf-dialog .wf-calendar-day-head h3 {\n  margin: 0;\n  font: 500 25px/1.25 var(--serif);\n  font-variant-numeric: lining-nums tabular-nums;\n}\n\n.wf-calendar-day-head span { color: var(--muted); font-size: 12px; line-height: 1.42; }\n.wf-calendar-day-head .btn { border-color: var(--cal-line); color: var(--cal-gold); flex: none; }\n.wf-calendar-day-head .btn:hover { background: var(--cal-sect-wash); }\n\n.wf-calendar-item {\n  --cal-item-accent: var(--cal-gold);\n  position: relative;\n  padding: 11px 0 8px 12px;\n  border-top: 1px solid var(--line-soft);\n}\n\n.wf-calendar-item.personal { --cal-item-accent: var(--cal-jade); }\n\n.wf-calendar-item::before {\n  content: \"\";\n  position: absolute;\n  inset: 17px auto 12px 0;\n  width: 2px;\n  border-radius: 2px;\n  background: linear-gradient(var(--cal-item-accent), transparent);\n}\n\n.wf-calendar-item-head { align-items: baseline; justify-content: flex-start; gap: 4px 8px; flex-wrap: wrap; }\n\n.wf-calendar-period {\n  color: var(--cal-item-accent);\n  font-size: 12px;\n  font-variant-numeric: tabular-nums;\n  line-height: 1.35;\n}\n\n.wf-calendar-status {\n  padding: 1px 6px;\n  border: 1px solid var(--line-soft);\n  border-radius: 9px;\n  color: var(--muted);\n  font-size: 10px;\n  line-height: 1.4;\n}\n\n.wf-calendar-item h4 {\n  margin: 5px 0 2px;\n  color: var(--ink);\n  font: 600 17px/1.45 var(--serif);\n}\n\n#wf-dialog .wf-calendar-item p {\n  margin: 2px 0 0;\n  font-size: 13px;\n  line-height: 1.6;\n}\n\n#wf-dialog .wf-calendar-item .wf-calendar-place {\n  display: flex;\n  align-items: baseline;\n  gap: 6px;\n  color: var(--ink);\n}\n\n.wf-calendar-place svg { align-self: start; margin-top: .27em; }\n.wf-calendar-item-foot { margin-top: 1px; }\n.wf-calendar-item-foot > span { color: var(--muted); font-size: 12px; }\n\n.wf-calendar-item-foot .quiet-link, .wf-calendar-next .quiet-link {\n  min-height: 36px;\n  margin-inline-start: auto;\n  color: var(--cal-gold);\n  font-size: 12px;\n}\n\n#wf-dialog .wf-calendar-conflict {\n  margin: 5px 0 9px;\n  padding: 6px 8px;\n  border-inline-start: 2px solid var(--cal-gold);\n  border-radius: 4px;\n  background: var(--cal-sect-wash);\n  color: var(--cal-gold);\n  font-size: 12px;\n}\n\n#wf-dialog .wf-calendar-empty {\n  margin: 0;\n  padding: 12px 0 14px;\n  border-top: 1px solid var(--line-soft);\n  font-size: 13px;\n}\n\n.wf-calendar-next {\n  flex-wrap: wrap;\n  padding: 12px 14px 10px;\n  background: linear-gradient(105deg, var(--cal-sect-wash), transparent 65%), var(--cal-panel);\n}\n\n.wf-calendar-next > div { display: grid; gap: 2px; }\n.wf-calendar-next > div + div { justify-items: end; margin-inline-start: auto; }\n.wf-calendar-next span, .wf-calendar-next small { color: var(--muted); font-size: 11px; line-height: 1.5; }\n.wf-calendar-next strong { color: var(--cal-gold); font: 600 16px/1.5 var(--serif); }\n.wf-calendar-next .quiet-link { min-height: 29px; }\n\n.wf-calendar-pending { padding: 10px 14px; color: var(--muted); font-size: 13px; }\n.wf-calendar-pending summary { cursor: pointer; }\n.wf-calendar-pending .wf-line:last-child { padding-bottom: 0; }\n\n@media (max-width: 820px) {\n  .wf-schedule { grid-template-columns: minmax(0, 1fr); gap: 14px; }\n  .wf-calendar-rail { gap: 11px; }\n  .wf-month-grid {\n    display: grid;\n    grid-auto-rows: 1fr;\n    row-gap: 1px;\n    background: var(--line-soft);\n  }\n  .wf-calendar-row { background: var(--cal-panel); }\n  .wf-calendar-row + .wf-calendar-row { border-top: 0; }\n  #wf-dialog .wf-month-grid .wf-day, .wf-calendar-blank { padding-block: 3px; gap: 1px; }\n  #wf-dialog .wf-month-grid .wf-day { position: relative; }\n  #wf-dialog .wf-month-grid .wf-day-number { width: 24px; height: 24px; margin-bottom: 0; font-size: 14px; }\n  .wf-calendar-entry { padding-block: 0; font-size: 11px; line-height: 1.25; }\n  .wf-calendar-more { margin-block-start: auto; }\n}\n\n@media (375px <= width <= 820px) {\n  .wf-calendar-more[data-count] {\n    position: absolute;\n    inset-block-start: 1px;\n    inset-inline-end: 1px;\n    margin: 0;\n    padding: 0;\n    font-size: 8.5px;\n    line-height: 1;\n  }\n  .wf-calendar-more[data-count] > span { display: none; }\n  .wf-calendar-more[data-count]::before { content: \"+\" attr(data-count); }\n}\n\n@media (max-width: 530px) {\n  #wf-dialog.wf-calendar-dialog { max-width: calc(100vw - 14px); border-radius: 12px; }\n  :host #wf-dialog.wf-calendar-dialog .dialog-header { padding: 12px 13px; }\n  :host #wf-dialog.wf-calendar-dialog .dialog-header::after { width: 215px; height: 215px; inset: auto -20px -91px auto; }\n  #wf-dialog.wf-calendar-dialog .dialog-body { padding: 10px; scrollbar-gutter: auto; }\n  #wf-dialog .wf-calendar-heading { gap: 10px; }\n  #wf-dialog .wf-calendar-heading h2 { font-size: 25px; }\n  #wf-dialog .wf-calendar-heading .eyebrow { font-size: 10px; }\n  .wf-calendar-seal { width: 41px; height: 41px; border-radius: 10px 10px 10px 4px; }\n  .wf-calendar-seal i { width: 19px; }\n  .wf-calendar-seal i::before, .wf-calendar-seal i::after { inset: 4px -3px; }\n  .wf-calendar-context { border-radius: 8px; }\n  .wf-calendar-context > div { padding: 7px 8px; }\n  .wf-calendar-context dt { gap: 4px; font-size: 10px; }\n  .wf-calendar-context dt svg { width: 12px; height: 12px; }\n  .wf-calendar-context dd strong { font-size: 12px; }\n  .wf-calendar-context dd small { font-size: 10.5px; }\n  .wf-schedule { gap: 10px; }\n  .wf-calendar-nav { min-height: 53px; margin-bottom: 6px; }\n  .wf-calendar-month-meta { font-size: 10px; }\n  .wf-calendar-month-label b { font-size: 40px; }\n  .wf-calendar-controls { gap: 6px; }\n  .wf-calendar-controls .btn, .wf-calendar-day-head .btn { padding-inline: 8px; }\n  .wf-calendar-arrow { width: 36px; }\n  .wf-calendar-board { border-radius: 8px; }\n  .wf-calendar-week span { padding: 5px 0; }\n  #wf-dialog .wf-month-grid .wf-day, .wf-calendar-blank { min-height: 64px; padding-inline: 2px; }\n  #wf-dialog .wf-month-grid .wf-day-number { width: 22px; height: 22px; font-size: 13px; }\n  .wf-calendar-entry { position: relative; display: block; padding-inline: 1px; }\n  .wf-calendar-entry > span { text-indent: 5px; }\n  .wf-calendar-entry::before { position: absolute; inset-inline-start: 2px; inset-block-start: 1px; width: 3px; height: 3px; }\n  .wf-calendar-more { padding-inline: 1px; font-size: 9px; }\n  .wf-calendar-legend { padding-top: 7px; }\n  .wf-calendar-day-panel { padding: 12px 12px 3px; }\n  #wf-dialog .wf-calendar-day-head h3 { font-size: 23px; }\n}\n\n@media (max-width: 360px) {\n  .wf-calendar-entry { font-size: 10.5px; }\n}\n\n.city-card--map {\n  margin: 0 0 24px;\n}\n\n.city-card--map > img {\n  height: auto;\n  max-height: 520px;\n  object-fit: contain;\n  background: var(--deep);\n}\n\n.city-card--map:hover > img {\n  transform: none;\n}\n\n.city-card--map .city-copy {\n  border-bottom: 1px solid var(--line);\n}\n\n.city-dialog[open] {\n  display: flex;\n  flex-direction: column;\n  max-height: min(90vh, 90dvh);\n}\n\n:is(#wf-dialog, #city-dialog) .city-dialog-head {\n  flex: none;\n  flex-wrap: nowrap;\n  padding-block: 12px;\n}\n\n.city-dialog .city-dialog-head h2 {\n  margin: 0;\n}\n\n.wf-city-tools {\n  display: flex;\n  flex: none;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  padding: 0 16px 12px;\n}\n\n.wf-city-views {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 4px;\n}\n\n.wf-city-toggle,\n.wf-city-zoom {\n  min-height: 36px;\n  padding: 5px 10px;\n  border: 1px solid var(--line);\n  border-radius: 4px;\n  background: var(--paper);\n  color: var(--ink);\n  font: inherit;\n  font-size: 13px;\n  white-space: nowrap;\n}\n\n.wf-city-toggle[aria-pressed=\"true\"],\n.wf-city-zoom[aria-pressed=\"true\"] {\n  background: var(--raised);\n  border-color: var(--gold);\n  font-weight: 600;\n}\n\n.city-image-scroll {\n  position: relative;\n  flex: 0 1 auto;\n  width: 100%;\n  min-height: 0;\n  max-height: none;\n  /* At the same width, the map needs the taller frame. */\n  aspect-ratio: 3920 / 2440;\n  overflow: hidden;\n  overscroll-behavior: contain;\n}\n\n.city-image-scroll:focus-visible {\n  outline: 2px solid var(--gold);\n  outline-offset: -2px;\n}\n\n.city-image-scroll img {\n  position: absolute;\n  top: 0;\n  left: 0;\n}\n\n.city-image-scroll:not(.zoomed) img {\n  width: 100%;\n  height: 100%;\n  object-fit: contain;\n}\n\n.city-image-scroll.zoomed {\n  overflow: auto;\n  touch-action: pan-x pan-y;\n}\n\n.city-image-scroll.zoomed img {\n  width: max(170%, 960px);\n  max-height: none;\n  cursor: grab;\n  user-select: none;\n}\n\n.city-image-scroll.wf-city-image--map.zoomed img {\n  width: max(170%, 1500px);\n}\n\n.city-image-scroll.zoomed:active img {\n  cursor: grabbing;\n}\n\n/* Shared finish for both themes, after the dialog and calendar styles. */\n:host {\n  --wf-border-gold: color-mix(in srgb, var(--gold) 45%, var(--line));\n  --wf-gold-wash: color-mix(in srgb, var(--gold) 11%, var(--raised));\n  --wf-jade-wash: color-mix(in srgb, var(--positive) 8%, var(--surface));\n}\n\n.device {\n  border-radius: 15px;\n}\n\n:host([data-ornaments=on]) .masthead {\n  background:\n    radial-gradient(ellipse at 13% 0%, var(--wf-gold-wash), transparent 57%),\n    linear-gradient(110deg, var(--raised), var(--surface-raised));\n}\n\n.masthead .brand h1, .page-intro h2 {\n  font-family: var(--serif);\n  font-weight: 600;\n}\n\n.masthead .brand h1 { font-size: 30px; line-height: 1.2; }\n.masthead .brand p { color: var(--muted); }\n.masthead .head-right > [data-action=\"calendar\"] { color: #fff; }\n.masthead .head-right > [data-action=\"calendar\"] svg { width: 22px; height: 22px; }\n:host([data-wanfa-theme=\"wood\"]) .masthead .head-right > [data-action=\"calendar\"] {\n  background-color: var(--ink);\n}\n@media (hover: hover) {\n  .masthead .head-right > [data-action=\"calendar\"]:hover { color: var(--gold); }\n  :host([data-wanfa-theme=\"wood\"]) .masthead .head-right > [data-action=\"calendar\"]:hover {\n    background-color: var(--surface-raised);\n  }\n}\n.page .page-intro h2 { font-size: clamp(24px, 3.4cqi, 36px); line-height: 1.36; }\n.page .page-intro .eyebrow { color: var(--gold); }\n.page .section-title h3 { font: 600 18px/1.5 var(--serif); }\n\n.wf-hero-grid {\n  display: grid;\n  grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr);\n  gap: 18px;\n  align-items: stretch;\n}\n\n:host .wf-hero-grid .id-card {\n  display: grid;\n  grid-template-columns: 56px minmax(0, 1fr);\n  align-content: center;\n  align-items: start;\n  gap: 17px 19px;\n  min-width: 0;\n  margin: 0;\n  padding: 26px 28px;\n  overflow: hidden;\n  border-color: var(--wf-border-gold);\n  border-radius: 9px;\n  background:\n    radial-gradient(ellipse at 81% 0%, var(--wf-jade-wash), transparent 65%),\n    linear-gradient(152deg, var(--wf-gold-wash), var(--surface) 76%);\n}\n\n:host .wf-hero-grid .id-info { grid-column: 2; }\n:host .wf-hero-grid .id-info h3 { font-size: 27px; }\n:host .wf-hero-grid .id-facts dd { margin: 0; }\n:host .wf-hero-grid .personal-token { margin: 2px 0 0; width: 48px; }\n:host .wf-hero-grid .credit {\n  grid-column: 1 / -1;\n  display: grid;\n  grid-template-columns: minmax(0, 1fr) auto;\n  align-items: end;\n  padding: 11px 0 0;\n  border: 0;\n  border-block-start: 1px solid var(--wf-border-gold);\n  text-align: start;\n}\n\n:host .wf-hero-grid .credit > :is(span, strong, small) { grid-column: 1; }\n:host .wf-hero-grid .credit .quiet-link { grid-column: 2; grid-row: 1 / span 3; margin: 0; }\n:host .wf-hero-grid .credit strong,\n.wf-live-account .balance {\n  font-family: \"Segoe UI\", \"Helvetica Neue\", Arial, var(--sans);\n  font-variant-numeric: lining-nums tabular-nums;\n}\n:host .wf-hero-grid .credit strong {\n  font-size: clamp(26px, 4cqi, 35px);\n  line-height: 1.18;\n}\n\n.wf-hero-atlas {\n  display: flex;\n  flex-direction: column;\n  overflow: hidden;\n  min-width: 0;\n  border: 1px solid var(--wf-border-gold);\n  border-radius: 9px;\n  background: var(--surface-raised);\n}\n\n:host .wf-hero-atlas .city-card {\n  position: relative;\n  display: block;\n  width: 100%;\n  min-height: 176px;\n  flex: 1 0 auto;\n  border-color: var(--wf-border-gold);\n  overflow: hidden;\n  background: var(--deep);\n}\n\n:host .wf-hero-atlas .city-card { border: 0; border-radius: 0; }\n:host .wf-hero-atlas .city-card > img {\n  position: absolute;\n  inset: 0;\n  width: 100%;\n  height: 100%;\n  max-height: none;\n  margin: 0;\n  border-radius: 0;\n  object-fit: cover;\n  object-position: center 53%;\n}\n\n:host .wf-hero-atlas .city-card .city-copy {\n  position: absolute;\n  inset: auto 0 0;\n  min-height: 66px;\n  padding: 15px 17px 11px;\n  background: linear-gradient(transparent, #0a1b21f2 60%);\n  border: 0;\n}\n\n:host .wf-hero-atlas .city-copy :is(strong, small, svg) { color: #fff0d0; }\n:host .wf-hero-atlas .city-copy strong { font: 600 18px/1.32 var(--serif); }\n\n\n.wf-atlas-heading {\n  display: flex;\n  justify-content: space-between;\n  align-items: baseline;\n  flex-wrap: wrap;\n  gap: 6px 18px;\n  margin-bottom: 14px;\n}\n\n.page .wf-atlas-heading h2 { margin: 0; font: 600 clamp(24px, 3cqi, 34px)/1.28 var(--serif); }\n.wf-atlas-location { margin: 0; display: flex; align-items: baseline; gap: 7px; color: var(--muted); font-size: 13px; }\n.wf-atlas-location span { flex: none; }\n.wf-atlas-location strong { color: var(--ink); font-weight: 600; }\n\n.wf-city-atlas {\n  display: grid;\n  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);\n  align-items: stretch;\n  border: 1px solid var(--wf-border-gold);\n  border-radius: 9px;\n  background: var(--surface-raised);\n}\n\n.wf-atlas-visual, .wf-atlas-directory { padding: 12px; }\n.wf-atlas-directory { border-inline-start: 1px solid var(--line); }\n.wf-atlas-tabs { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 9px; }\n.wf-atlas-tab {\n  min-height: 38px;\n  padding: 5px 9px;\n  border: 1px solid var(--line);\n  border-radius: 4px;\n  background: transparent;\n  color: var(--muted);\n  font: 14px/1.35 var(--sans);\n  cursor: pointer;\n}\n.wf-atlas-tab:hover { background: var(--hover); color: var(--ink); }\n.wf-atlas-tab[aria-pressed=true] { border-color: var(--wf-border-gold); background: var(--wf-gold-wash); color: var(--gold); }\n.wf-atlas-image {\n  display: block;\n  width: 100%;\n  padding: 0;\n  border: 1px solid var(--wf-border-gold);\n  border-radius: 5px;\n  overflow: hidden;\n  background: var(--surface);\n  color: var(--ink);\n  text-align: start;\n  cursor: pointer;\n}\n.wf-atlas-frame { display: block; position: relative; aspect-ratio: 16 / 9; background: var(--deep); }\n.wf-atlas-frame img { display: block; position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }\n.wf-atlas-image--map .wf-atlas-frame { background: #c7ad81; }\n.wf-atlas-image--map img { object-fit: contain; }\n.wf-atlas-open { display: flex; justify-content: space-between; align-items: center; padding: 6px 10px; color: var(--gold); font-size: 12px; }\n.wf-atlas-open svg, .wf-atlas-place-link svg, .wf-city-news svg { flex: none; width: 15px; height: 15px; }\n.page .wf-atlas-directory h3 { margin: 0; padding: 1px 2px 6px; font: 600 18px/1.4 var(--serif); }\n.wf-atlas-directory ul, .wf-city-news ul { list-style: none; margin: 0; padding: 0; }\n.wf-atlas-directory ul { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 12px; }\n.wf-atlas-place { border-top: 1px solid var(--line-soft); min-width: 0; }\n.wf-atlas-place-link {\n  position: relative;\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  gap: 6px;\n  width: 100%;\n  min-height: 38px;\n  padding: 5px 3px 5px 12px;\n  border: 0;\n  background: transparent;\n  color: var(--ink);\n  text-align: start;\n  font: 14px/1.45 var(--sans);\n  cursor: pointer;\n}\n.wf-atlas-place-link:hover { background: var(--hover); }\n.wf-atlas-place-link svg { color: var(--muted); }\n.wf-atlas-place.is-here .wf-atlas-place-link { font-weight: 700; background: var(--wf-gold-wash); }\n.wf-atlas-place.is-here .wf-atlas-place-link::before {\n  content: \"\"; position: absolute; left: 3px; width: 6px; height: 6px;\n  border-radius: 50%; background: var(--danger);\n}\n\n.wf-city-news { margin-top: 12px; border: 1px solid var(--line); border-radius: 6px; background: var(--surface-raised); }\n.wf-city-news summary { display: flex; align-items: center; gap: 8px; padding: 8px 12px; cursor: pointer; }\n.wf-city-news summary::-webkit-details-marker { display: none; }\n.wf-city-news summary small { margin-inline-start: auto; color: var(--muted); }\n.wf-city-news[open] summary svg:last-child { rotate: 180deg; }\n.wf-city-news li { display: flex; justify-content: space-between; align-items: center; gap: 9px; padding: 8px 12px; border-top: 1px solid var(--line-soft); }\n.wf-city-news li h3, .wf-city-news li p { margin: 0; font-size: 14px; }\n.wf-city-news li small { color: var(--muted); }\n.wf-city-news li button { flex: none; }\n\n.wf-hero-grid + .xp-region { margin-top: 21px; }\n.xp-heading h3, .wf-receipt-head h3 { font-family: var(--serif); }\n.right-rail > div:only-child { grid-column: 1 / -1; }\n\n#wf-dialog.city-dialog {\n  border-color: var(--wf-border-gold);\n  border-radius: 12px;\n  background: var(--surface);\n}\n\n.city-dialog .city-dialog-head { border-bottom: 1px solid var(--line); }\n.city-dialog .wf-city-tools { padding-block: 9px; }\n.city-dialog .city-image-scroll { background: var(--deep); }\n\n.wf-use-steps {\n  display: grid;\n  grid-auto-columns: minmax(0, 1fr);\n  grid-auto-flow: column;\n  gap: 6px;\n  margin: 12px 0 15px;\n  padding: 0;\n  list-style: none;\n}\n\n.wf-use-steps li {\n  display: grid;\n  grid-template-rows: 2px auto;\n  gap: 5px;\n  color: var(--muted);\n  line-height: 1.45;\n  font-size: 12px;\n}\n\n.wf-use-steps li > span { border-radius: 1px; background: var(--line); }\n.wf-use-steps .done > span { background: var(--positive); }\n.wf-use-steps .current { color: var(--gold); font-weight: 700; }\n.wf-use-steps .current > span { background: var(--gold); }\n\n@container (max-width: 710px) {\n  .wf-hero-grid { grid-template-columns: 1fr; gap: 12px; }\n  :host .wf-hero-atlas .city-card { aspect-ratio: 2.15; }\n  :host .wf-hero-grid .id-card { padding: 19px 21px; }\n  .masthead .brand h1 { font-size: 25px; }\n}\n\n@container (max-width: 660px) {\n  .wf-atlas-directory .wf-atlas-tabs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }\n  .wf-atlas-visual, .wf-atlas-directory { padding: 9px; }\n  .wf-atlas-place-link { font-size: 13px; }\n}\n\n@container (max-width: 550px) {\n  .wf-city-atlas { grid-template-columns: 1fr; }\n  .wf-atlas-directory { border-inline-start: 0; border-top: 1px solid var(--line); }\n}\n\n@container (max-width: 530px) {\n  :host .wf-hero-atlas .city-card { min-height: 138px; }\n  :host .wf-hero-grid .id-info h3 { font-size: 23px; }\n  :host .wf-hero-grid .personal-token { width: 41px; }\n  :host .wf-hero-grid .credit small { font-size: 10px; }\n}\n\n@media (max-width: 820px) {\n  #wf-dialog .wf-month-grid .wf-day, #wf-dialog .wf-calendar-blank {\n    block-size: 84px;\n    min-block-size: 84px;\n    overflow: hidden;\n  }\n  #wf-dialog .wf-month-grid .wf-day .wf-calendar-entry { max-block-size: 2.5em; }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .wf-hero-atlas .city-card > img { transition: none; }\n}\n\n/* The shell is sized against the chat column; only the reading area scrolls. */\n.device:has(> .page) {\n  --wf-shell-height: 960px;\n  display: flex;\n  flex-direction: column;\n  max-inline-size: 1100px;\n  block-size: min(var(--wf-shell-height), calc(100svh - 24px));\n  box-sizing: border-box;\n  overflow: hidden;\n}\n.device > :is(.masthead, .nav, .footer, .wf-draft-strip) { flex: none; }\n.device > .page {\n  flex: 1 1 0;\n  min-block-size: 0;\n  overflow-y: auto;\n  scrollbar-gutter: stable;\n  scrollbar-width: thin;\n  scrollbar-color: var(--line) transparent;\n}\n.device > .page:focus-visible { outline: 1px solid var(--gold); outline-offset: -3px; }\n.device .footer { padding-block: 5px; }\n.device .masthead { overflow: hidden; padding-block: 15px; }\n:host([data-ornaments=on]) .masthead::after {\n  inset: 0 auto 0 0;\n  width: 140px;\n  background-size: 145px;\n  opacity: .18;\n}\n:host([data-ornaments=on]) .masthead::before {\n  inset: 0 auto 0 48px;\n  width: 48%;\n  mask-image: linear-gradient(90deg, transparent, black 20%, black 55%, transparent);\n}\n:host([data-ornaments=on]) .nav button.active::after {\n  content: \"\";\n  inset: auto 0 2px;\n  width: 100%;\n  height: 6px;\n  margin: 0;\n  transform: none;\n  background: linear-gradient(var(--gold),var(--gold)) center / 66% 1px no-repeat;\n}\n:host([data-ornaments=on]) .nav button.active::before {\n  content: \"\";\n  position: absolute;\n  z-index: 1;\n  bottom: 3px;\n  left: calc(50% - 2.5px);\n  width: 5px;\n  height: 5px;\n  border: 1px solid var(--gold);\n  background: var(--surface);\n  transform: rotate(45deg);\n}\n.wf-hero-grid { grid-template-columns: minmax(0, .94fr) minmax(0, 1.2fr); align-items: start; }\n.wf-hero-grid > .xp-region { margin: 0; }\n.wf-hero-grid .xp-card { grid-template-columns: auto minmax(0,1fr); }\n.wf-hero-grid .xp-actions { grid-column: 2; justify-content: flex-start; }\n.right-rail > .wf-hero-atlas { align-self: start; }\n.page[data-panel=library] .book-card { padding-block: 12px; }\n.wf-day-marks { display: none; }\n.wf-paths { margin-block: 18px; }\n.wf-path-grid { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 10px; align-items: start; }\n.wf-study-path { border: 1px solid var(--line); border-radius: 6px; background: var(--surface-raised); }\n.wf-study-path[open] { border-color: var(--wf-border-gold); }\n.wf-study-path summary { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 13px 15px; cursor: pointer; }\n.wf-study-path summary::-webkit-details-marker { display: none; }\n.wf-study-path summary::after { content: \"\"; flex: none; width: 6px; height: 6px; border: solid var(--gold); border-width: 0 1px 1px 0; transform: rotate(45deg); }\n.wf-study-path[open] summary::after { transform: rotate(225deg); }\n.wf-study-path summary strong { display: block; font: 600 18px/1.5 var(--serif); }\n.wf-study-path summary small { display: block; color: var(--muted); font-size: 13px; }\n.wf-study-path summary:focus-visible { outline: 2px solid var(--gold); outline-offset: -2px; }\n.wf-study-detail { padding: 8px 15px 12px; border-top: 1px solid var(--line-soft); }\n.wf-study-detail p { margin: 0 0 5px; }\n.wf-study-detail .quiet-link { margin-inline-end: 9px; }\n@container (max-width: 760px) { .wf-path-grid { grid-template-columns: repeat(2,minmax(0,1fr)); } }\n@container (max-width: 480px) { .wf-path-grid { grid-template-columns: 1fr; } }\n#wf-dialog .wf-month-grid :is(.wf-day, .wf-calendar-blank) {\n  block-size: 86px;\n  min-block-size: 86px;\n  overflow: hidden;\n}\n@container (max-width: 760px) {\n  .device:has(> .page) { --wf-shell-height: 880px; }\n  .wf-hero-grid { grid-template-columns: 1fr; }\n  .masthead .head-right { gap: 5px; }\n  .device .masthead { padding: 10px 16px; gap: 7px 12px; }\n  .device .nav { grid-template-columns: repeat(6,minmax(0,1fr)); }\n  .device .nav button { padding-block: 9px; }\n  .right-rail .wf-hero-atlas .city-card { min-height: 0; aspect-ratio: 2.8; }\n}\n@container (max-width: 500px) {\n  .device:has(> .page) { --wf-shell-height: 860px; }\n  .device .masthead { display: grid; grid-template-columns: auto minmax(0,1fr) repeat(3,auto); padding: 10px 12px; gap: 7px; }\n  .device .masthead .brand { grid-column: 1 / 3; grid-row: 1; }\n  .device .masthead .brand-mark { width: 32px; height: 38px; }\n  .device .masthead .brand h1 { font-size: 22px; }\n  .device .masthead .brand p { font-size: 11px; }\n  .device .head-right { display: contents; }\n  .device .world-time { grid-column: 3 / 6; grid-row: 1; max-width: 155px; text-align: end; align-self: center; }\n  .device .world-time small { line-height: 1.3; }\n  .device .wf-update-status { justify-self: start; }\n  .device .head-right > [data-action=calendar] { justify-self: end; }\n  .device .head-right .icon-btn { width: 36px; height: 36px; }\n  .device .footer { font-size: 10px; gap: 2px 6px; }\n  .device .nav { padding-inline: 3px; }\n  .device .nav button { flex-direction: column; gap: 1px; padding: 5px 1px 7px; font-size: 12px; }\n  .device .nav button svg { width: 16px; height: 16px; }\n  .device .page-intro { margin-bottom: 12px; }\n  .device .page-intro > .study-actions { gap: 12px; margin-top: 2px; }\n  :host .wf-hero-grid .id-card { grid-template-columns: 34px minmax(0,1fr); padding: 15px 17px; gap: 9px 12px; }\n  :host .wf-hero-grid .personal-token { display: grid; width: 34px; height: 62px; }\n  :host .wf-hero-grid .personal-token .token-name { font-size: 17px; }\n  :host .wf-hero-grid .id-facts { display: flex; flex-wrap: wrap; gap: 2px 10px; }\n  :host .wf-hero-grid .credit { padding-top: 7px; }\n}\n@media (max-width: 650px) {\n  #wf-dialog .wf-month-grid :is(.wf-day, .wf-calendar-blank) {\n    block-size: 42px;\n    min-block-size: 42px;\n    align-items: center;\n    justify-content: center;\n    padding: 2px;\n    gap: 2px;\n  }\n  .wf-day-marks { display: flex; height: 5px; justify-content: center; gap: 3px; }\n  .wf-day-marks i { width: 5px; height: 5px; border-radius: 50%; background: var(--cal-gold); }\n  .wf-day-marks .personal { background: var(--cal-jade); }\n  .wf-day .wf-calendar-entry, .wf-day .wf-calendar-more { display: none; }\n}\n@media (max-height: 440px) {\n  .device .masthead { padding-block: 4px; }\n  .device .footer { display: none; }\n}\n\n.wf-hero-grid.wf-register { display: block; }\n.wf-daily-columns {\n  display: grid;\n  grid-template-columns: minmax(0, 1.16fr) minmax(0, 1fr);\n  align-items: start;\n  gap: 18px;\n  margin-top: 20px;\n}\n.wf-daily-columns .xp-region, .wf-daily-columns .section-title:first-child { margin-top: 0; }\n.wf-daily-columns .xp-card { grid-template-columns: auto minmax(0,1fr); gap: 8px 14px; padding: 16px 19px; }\n.wf-daily-columns .xp-card > .xp-actions { grid-column: 2; justify-content: flex-start; }\n.wf-daily-columns .xp-note { margin-bottom: 0; }\n.wf-home-column {\n  display: grid;\n  align-content: start;\n  gap: 18px;\n}\n.wf-home-column > :is(.task-section,.xp-region) { margin-block: 0; }\n.wf-home-column.wf-home-personal {\n  display: flex;\n  flex-direction: column;\n  align-self: stretch;\n}\n.wf-home-panorama {\n  position: relative;\n  flex: 1 0 104px;\n}\n:host .wf-home-column .wf-home-panorama .city-card {\n  position: absolute;\n  inset: 0;\n  height: 100%;\n  min-height: 0;\n  margin: 0;\n  padding: 0;\n  aspect-ratio: auto;\n}\n:host .wf-home-column .wf-home-panorama .city-card > img { object-position: center 32%; }\n.wf-home-column .city-copy { z-index: 1; }\n:host .wf-home-panorama .city-card .city-copy {\n  min-height: 0;\n  padding: 18px 15px 9px;\n  background: linear-gradient(transparent, #0a1b21eb);\n}\n.wf-home-panorama .city-copy small { display: none; }\n.wf-home-panorama .city-card:focus-visible { outline: 2px solid var(--gold); outline-offset: -3px; }\n.wf-compact-map {\n  display: flex;\n  width: 100%;\n  min-height: 43px;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  padding: 8px 16px;\n  border: 0;\n  border-top: 1px solid var(--wf-border-gold);\n  background: transparent;\n  color: var(--muted);\n  font: inherit;\n  cursor: pointer;\n  text-align: start;\n}\n.wf-compact-map svg { width: 16px; height: 16px; flex: none; }\n.wf-compact-map:hover { color: var(--gold); background: var(--raised); }\n.wf-compact-atlas :is(.wf-compact-map,.city-card):focus-visible { outline: 2px solid var(--gold); outline-offset: -3px; }\n.yan-card {\n  position: relative;\n  overflow: clip;\n  padding: 20px 24px 14px;\n  border: 1px solid var(--wf-border-gold,var(--line));\n  border-radius: 9px;\n  background: radial-gradient(ellipse at 90% 0%,color-mix(in srgb,var(--gold) 14%,transparent),transparent 62%),var(--raised);\n  isolation: isolate;\n}\n.yan-card::after {\n  content: \"\";\n  position: absolute;\n  z-index: -1;\n  pointer-events: none;\n  inset: 0 0 0 auto;\n  inline-size: 61%;\n  mask-image: linear-gradient(90deg,transparent,#000 27%);\n  background:\n    linear-gradient(90deg,var(--raised),color-mix(in srgb,var(--raised) 76%,transparent) 18%,color-mix(in srgb,var(--raised) 19%,transparent) 55%,transparent 80%),\n    linear-gradient(0deg,var(--raised),color-mix(in srgb,var(--raised) 70%,transparent) 13%,transparent 42%),\n    var(--wf-yan-portrait,none) 62% 19% / 111% auto no-repeat;\n}\n.yan-body { width: min(100%,340px); max-width: 73%; padding-block-end: 9px; }\n.yan-header { display: flex; align-items: center; gap: 11px; }\n.yan-seal {\n  display: grid;\n  place-items: center;\n  flex: none;\n  inline-size: 36px;\n  block-size: 38px;\n  border: 1px solid var(--wf-border-gold,var(--line));\n  border-radius: 5px;\n  box-shadow: inset 0 0 0 2px var(--raised),inset 0 0 0 3px var(--line);\n  font: 21px/1 var(--serif);\n  color: var(--gold);\n}\n.yan-card .yan-header h3 {\n  display: flex;\n  align-items: baseline;\n  flex-wrap: wrap;\n  gap: 4px 10px;\n  margin: 0;\n  font: 600 22px/1.35 var(--serif);\n  letter-spacing: .05em;\n  color: var(--ink);\n}\n.yan-header h3 span { font: 400 12px/1.4 var(--sans); letter-spacing: .07em; color: var(--muted); }\n.yan-card .yan-stage { margin: 12px 0 8px; color: var(--gold); font: 600 19px/1.4 var(--serif); letter-spacing: .04em; }\n.yan-affinity {\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  margin: 1px 0 0;\n  padding: 2px 9px;\n  border: 1px solid var(--line);\n  border-radius: 5px;\n  background: var(--raised);\n  color: var(--muted);\n  font-size: 12px;\n  line-height: 1.7;\n}\n.yan-affinity dd { margin: 0; color: var(--gold); font-weight: 600; font-variant-numeric: tabular-nums; }\n.yan-milestones { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 13px; margin: 9px 0 3px; padding: 0; list-style: none; color: var(--muted); font-size: 13px; }\n.yan-milestones li { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }\n.yan-milestones li + li::before { content: \"\"; inline-size: 13px; border-top: 1px solid var(--line); margin-right: 4px; }\n.yan-milestones li span { display: grid; place-items: center; inline-size: 23px; block-size: 23px; border: 1px solid var(--line); border-radius: 50%; font: 12px/1 var(--serif); }\n.yan-milestones .latest { color: var(--ink); }\n.yan-milestones .latest span { border-color: var(--gold); color: var(--gold); }\n.yan-footer { display: flex; align-items: center; justify-content: space-between; gap: 6px 12px; min-block-size: 38px; border-top: 1px solid var(--line); }\n.yan-footer .quiet-link { margin-inline-start: auto; white-space: nowrap; color: var(--ink); }\n.yan-footer .quiet-link:hover { color: var(--gold); }\n.yan-meeting { display: inline-flex; align-items: center; gap: 7px; color: var(--muted); font-size: 12px; }\n.yan-meeting i,.yan-history li::before { inline-size: 6px; block-size: 6px; border-radius: 50%; background: var(--gold); flex: none; }\n#wf-dialog .yan-history { padding: 0; margin: 0; list-style: none; font-size: 14px; }\n.yan-history li { display: flex; align-items: center; gap: 10px; padding: 8px 0; border-bottom: 1px solid var(--line); }\n.yan-history li:last-child { border-bottom: 0; }\n.yan-history li::before { content: \"\"; opacity: .55; }\n.yan-history .latest::before { opacity: 1; }\n@container (min-width: 761px) {\n  :host .wf-register .id-card {\n    grid-template-columns: 50px minmax(0,1fr) minmax(190px,.48fr);\n    align-items: center;\n    padding: 20px 28px;\n  }\n  :host .wf-register .credit {\n    grid-column: 3;\n    padding: 0 0 0 20px;\n    border: 0;\n    border-inline-start: 1px solid var(--wf-border-gold);\n  }\n  :host .wf-register .credit .quiet-link { grid-column: 1/-1; grid-row: 4; justify-self: start; }\n}\n@container (max-width: 760px) {\n  .wf-daily-columns {\n    grid-template-columns: 1fr;\n    grid-template-areas: \"experience\" \"yan\" \"study\" \"recent\" \"puppets\" \"atlas\" \"news\";\n    gap: 14px;\n    margin-top: 14px;\n    reading-flow: grid-rows;\n  }\n  .wf-daily-columns:not(:has(.yan-card)) { grid-template-areas: \"experience\" \"study\" \"recent\" \"puppets\" \"atlas\" \"news\"; }\n  .wf-home-column, .wf-home-column.wf-home-personal { display: contents; }\n  .wf-home-column > .xp-region { grid-area: experience; }\n  .wf-home-column > .yan-card { grid-area: yan; }\n  .wf-home-study { grid-area: study; }\n  .wf-home-column > .task-section { grid-area: recent; }\n  .wf-home-column > .wf-owned-summary { grid-area: puppets; }\n  .wf-home-panorama { grid-area: atlas; aspect-ratio: 2.5; }\n  .wf-home-news { grid-area: news; }\n  .yan-card { padding: 15px 16px 10px; }\n  .yan-card::after { inline-size: 58%; background-size: auto,auto,auto 164%; background-position: center,center,63% 22%; }\n  .yan-body { max-width: 74%; }\n  .yan-card .yan-stage { font-size: 18px; }\n  .yan-milestones { gap: 6px 9px; }\n  .yan-milestones li + li::before { inline-size: 9px; margin-right: 1px; }\n}\n\n/* 写实仙城令首及窄屏排版 */\n:host([data-ornaments=on]) .masthead{background:linear-gradient(90deg,#0b1d22e8 0%,#0b1d22b3 18%,#10212608 36%,#10212608 51%,#102126d6 68%,#0e2025ed 100%),var(--wf-header-art) center 46%/cover no-repeat}:host([data-ornaments=on]) .masthead::before,:host([data-ornaments=on]) .masthead::after{display:none}:host([data-wanfa-theme=wood]) .masthead{background-image:linear-gradient(90deg,#f3e5ccea 0%,#f3e5ccbc 18%,transparent 38%,transparent 51%,#f3e5ccdc 69%,#f3e5ccf0 100%),var(--wf-header-art)}@container(max-width:650px){:host([data-ornaments=on]) .masthead{background-position:center 45%}}\n@container(max-width:500px){\n  .device .masthead{grid-template-columns:minmax(0,1fr) repeat(4,36px);column-gap:6px}\n  .device .masthead .brand{gap:7px}\n  .device .masthead .brand h1{white-space:nowrap;letter-spacing:1px}\n  .device .masthead .brand p{white-space:nowrap;font-size:10px;letter-spacing:0}\n  .device .world-time{justify-self:end;width:100%;margin:0;font-size:12px;line-height:1.45}\n  .device .world-time small{font-size:10px;text-wrap:pretty}\n  .device .wf-update-status{grid-column:1;grid-row:2}\n  .device .head-right .icon-btn{grid-row:2;margin:0}\n  :host([data-ornaments=on]) .masthead{\n    background-image:linear-gradient(90deg,#0e2025e3 0%,#0e20256e 45%,#0e2025d6 78%,#0e2025ec 100%),var(--wf-header-art)\n  }\n  :host([data-wanfa-theme=wood]) .masthead{\n    background-image:linear-gradient(90deg,#f3e5ccf4 0%,#f3e5cc91 44%,#f3e5cce2 76%,#f3e5ccf5 100%),var(--wf-header-art)\n  }\n}\n\n.wf-pending {display:grid;gap:16px}\n.wf-pending-summary,.wf-pending-records {background:var(--raised);border:1px solid var(--line);border-radius:9px;padding:17px 21px;min-width:0}\n.wf-pending-summary {border-color:var(--wf-border-gold,var(--line))}\n.wf-pending-summary h3,.wf-pending-records h3 {margin:0;color:var(--ink);font:600 21px/1.4 var(--serif)}\n.wf-pending-summary p,.wf-pending-records p {margin:4px 0 0;color:var(--muted)}\n.wf-pending-facts {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));margin:14px 0;gap:10px 16px}\n.wf-pending-facts div {min-width:0}\n.wf-pending-facts dt {font-size:12px;color:var(--muted)}\n.wf-pending-facts dd {margin:3px 0 0;color:var(--ink);overflow-wrap:anywhere}\n.wf-pending .wf-pending-records ul {list-style:none;padding:0;margin:10px 0 0}\n.wf-pending-records li {display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:1px 13px;border-top:1px solid var(--line);padding:8px 0;color:var(--ink);overflow-wrap:anywhere}\n.wf-pending-records li small {color:var(--muted)}\n.wf-pending-columns {display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:start;gap:16px}\n.nav button:disabled,.head-right button:disabled {opacity:.52;cursor:default}\n@container(max-width:690px){.wf-pending-columns{grid-template-columns:1fr}.wf-pending-summary,.wf-pending-records{padding:15px 14px}.wf-pending-facts{grid-template-columns:1fr 1fr}.wf-pending-facts>div:first-child{grid-column:1/-1}}\n\n.puppet-entry {\n  display: grid;\n  grid-template-columns: auto minmax(0,1fr) auto;\n  align-items: center;\n  gap: 12px 16px;\n  margin: 0 0 21px;\n  padding: 17px 20px;\n  border: 1px solid var(--wf-border-gold);\n  border-radius: 9px;\n  background: linear-gradient(115deg,color-mix(in srgb,var(--gold) 10%,transparent),transparent 55%),var(--surface-raised);\n}\n.puppet-entry h3 { margin: 0; font: 600 23px/1.4 var(--serif); color: var(--ink); }\n.puppet-entry p { margin: 2px 0 0; color: var(--muted); font-size: 13px; }\n.puppet-entry-icon {\n  display: grid;\n  place-items: center;\n  width: 39px;\n  height: 43px;\n  border: 1px solid var(--wf-border-gold);\n  border-radius: 5px;\n  color: var(--gold);\n}\n.puppet-entry-icon svg { width: 20px; height: 20px; }\n.puppet-heading { display: flex; align-items: end; justify-content: space-between; gap: 12px; margin: 0 0 18px; }\n.puppet-heading [data-action=puppet-back] {\n  display: inline-flex;\n  flex-direction: row-reverse;\n  justify-content: flex-end;\n  padding: 0;\n  min-height: 31px;\n  color: var(--muted);\n}\n.puppet-heading [data-action=puppet-back] svg { transform: rotate(180deg); }\n.puppet-heading h2 {\n  margin: 4px 0 0;\n  font: 600 clamp(30px,4.1cqi,46px)/1.22 var(--serif);\n  letter-spacing: .045em;\n  color: var(--ink);\n}\n.puppet-heading h2:focus { outline: none; }\n.puppet-atelier,.puppet-tier {\n  border: 1px solid var(--wf-border-gold);\n  border-radius: 5px;\n  padding: 4px 9px;\n  color: var(--gold);\n  font-size: 12px;\n  white-space: nowrap;\n}\n.puppet-bench-grid { display: grid; grid-template-columns: minmax(0,1.48fr) minmax(245px,1fr); gap: 17px; align-items: start; }\n.puppet-config,.puppet-plan {\n  min-width: 0;\n  border: 1px solid var(--line);\n  border-radius: 10px;\n  background: var(--surface-raised);\n  padding: 16px 19px;\n}\n.puppet-config { display: grid; gap: 13px; }\n.puppet-config-section {\n  display: grid;\n  gap: 12px;\n  min-width: 0;\n  padding-top: 14px;\n  border-top: 1px solid var(--line);\n}\n.puppet-config-section:first-child { padding-top: 0; border-top: 0; }\n.puppet-config-section h3 {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n  margin: 0;\n  color: var(--gold);\n  font: 600 19px/1.35 var(--serif);\n}\n.puppet-config-section h3::after {\n  content: '';\n  width: 30px;\n  border-top: 1px solid var(--wf-border-gold);\n}\n.puppet-config-section .puppet-hint { margin: 0; }\n.puppet-readouts {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 4px 19px;\n  padding: 5px 9px;\n  border-radius: 4px;\n  background: var(--surface);\n  color: var(--muted);\n  font-size: 12px;\n}\n.puppet-readouts b { margin-inline-start: 3px; color: var(--ink); font-weight: 500; }\n.puppet-group { min-width: 0; margin: 0; padding: 0; border: 0; }\n.puppet-group legend,.puppet-fields label {\n  padding: 0;\n  margin: 0 0 6px;\n  font: 600 15px/1.45 var(--serif);\n  color: var(--ink);\n}\n.puppet-options { display: flex; flex-wrap: wrap; gap: 7px; }\n.puppet-option {\n  appearance: none;\n  display: flex;\n  flex: 1 1 0;\n  gap: 7px;\n  align-items: start;\n  min-width: 0;\n  min-height: 50px;\n  padding: 7px 9px;\n  border: 1px solid var(--line);\n  border-radius: 5px;\n  background: var(--surface);\n  color: var(--ink);\n  text-align: start;\n  font: inherit;\n  cursor: pointer;\n}\n.puppet-options.compact .puppet-option { align-items: center; min-height: 40px; }\n.puppet-option span:nth-child(2) { display: grid; gap: 1px; min-width: 0; }\n.puppet-option strong { font-size: 13px; line-height: 1.35; font-weight: 600; overflow-wrap: anywhere; }\n.puppet-option small { color: var(--muted); font-size: 11px; line-height: 1.36; overflow-wrap: anywhere; }\n.puppet-option:hover { border-color: var(--gold); }\n.puppet-option[aria-pressed=true] { border-color: var(--gold); background: color-mix(in srgb,var(--gold) 13%,var(--surface)); }\n.puppet-indicator {\n  flex: none;\n  width: 8px;\n  height: 8px;\n  margin: 4px 1px 0;\n  border: 1px solid var(--muted);\n  transform: rotate(45deg);\n  border-radius: 1px;\n}\n.puppet-options.compact .puppet-indicator { margin-top: 0; }\n.puppet-option[aria-pressed=true] .puppet-indicator {\n  border-color: var(--gold);\n  background: var(--gold);\n  box-shadow: inset 0 0 0 1px var(--surface);\n}\n.puppet-fields { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 9px 12px; }\n.puppet-personality { grid-template-columns: minmax(0,1fr); }\n.puppet-fields label { display: grid; align-content: start; gap: 6px; margin: 0; }\n.puppet-fields label:only-child { grid-column: 1/-1; }\n.puppet-fields small { color: var(--muted); font: 400 11px/1.4 var(--sans); }\n.puppet-fields :is(input,select,textarea) {\n  width: 100%;\n  min-height: 41px;\n  padding: 6px 10px;\n  border: 1px solid var(--line);\n  border-radius: 5px;\n  background: var(--surface);\n  color: var(--ink);\n  font: 400 14px/1.4 var(--sans);\n}\n.puppet-fields textarea { min-height: 64px; resize: vertical; }\n.puppet-fields :is(input,textarea)::placeholder { color: var(--muted); }\n.puppet-workbench :is(input,select,textarea,button):focus-visible { outline: 2px solid var(--gold); outline-offset: 2px; }\n.puppet-plan {\n  border-color: var(--wf-border-gold);\n  background: radial-gradient(ellipse at 98% 0%,color-mix(in srgb,var(--gold) 12%,transparent),transparent 58%),var(--surface-raised);\n}\n.puppet-plan-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }\n.puppet-plan-head p { margin: 0 0 2px; color: var(--muted); font-size: 12px; }\n.puppet-plan-head h3 { margin: 0; color: var(--ink); font: 600 24px/1.4 var(--serif); overflow-wrap: anywhere; }\n.puppet-spec { display: grid; gap: 4px; margin: 0; padding: 9px 0 10px; border-block: 1px solid var(--line); }\n.puppet-spec div { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; font-size: 13px; }\n.puppet-spec dt { color: var(--muted); flex: 0 0 auto; }\n.puppet-spec dd { margin: 0; text-align: end; white-space: pre-wrap; overflow-wrap: anywhere; }\n.puppet-materials { margin: 12px 0 10px; }\n.puppet-materials h4 { margin: 0 0 4px; color: var(--ink); font: 600 15px/1.45 var(--serif); }\n.puppet-materials .puppet-spec { padding-top: 0; border-top: 0; }\n.puppet-fees {\n  margin: 14px 0 10px;\n  padding: 10px 12px 9px;\n  border: 1px solid var(--wf-border-gold);\n  border-radius: 6px;\n  background: var(--surface);\n}\n.puppet-fee-head { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 2px 10px; }\n.puppet-fee-status { color: var(--gold); font-size: 12px; }\n.puppet-total { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; padding-top: 6px; }\n.puppet-total span { color: var(--muted); font-size: 13px; }\n.puppet-total strong { color: var(--gold); font: 600 17px/1.4 var(--sans); font-variant-numeric: lining-nums tabular-nums; }\n.puppet-wallet { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; font-size: 13px; }\n.puppet-wallet span { color: var(--muted); }\n.puppet-wallet strong { color: var(--ink); font-weight: 500; font-variant-numeric: lining-nums tabular-nums; }\n.puppet-budget-status,.puppet-fee-note,#wf-dialog .dialog-body :is(.puppet-budget-status,.puppet-fee-note) {\n  margin: 4px 0 0;\n  color: var(--muted);\n  font-size: 12px;\n}\n.puppet-shortfall,#wf-dialog .dialog-body .puppet-shortfall { color: var(--danger); }\n.puppet-quick-price { display: none; }\n.puppet-actions { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin: 4px 0 0; }\n.puppet-actions .btn { flex: 1 1 auto; min-height: 41px; white-space: nowrap; }\n.puppet-actions .quiet-link { font-size: 12px; white-space: nowrap; }\n.puppet-hint { margin: 8px 0 0; color: var(--gold); font-size: 12px; }\n.puppet-roster { margin-top: 20px; }\n.wf-owned-summary {\n  display: grid;\n  grid-template-columns: auto minmax(0,1fr) auto;\n  align-items: center;\n  gap: 10px;\n  width: 100%;\n  min-height: 68px;\n  padding: 10px 14px;\n  border: 1px solid var(--wf-border-gold);\n  border-radius: 8px;\n  background: var(--surface-raised);\n  color: var(--ink);\n  text-align: start;\n  cursor: pointer;\n}\n.wf-owned-summary:hover { border-color: var(--gold); }\n.wf-owned-summary:focus-visible { outline: 2px solid var(--gold); outline-offset: 2px; }\n.wf-owned-summary-icon, .wf-owned-summary-count { color: var(--gold); }\n.wf-owned-summary-icon svg { display: block; width: 18px; height: 18px; }\n.wf-owned-summary-copy { display: grid; gap: 2px; }\n.wf-owned-summary-copy strong { font: 600 17px/1.4 var(--serif); }\n.wf-owned-summary-copy small { color: var(--muted); font: 400 12px/1.45 var(--sans); overflow-wrap: anywhere; }\n.wf-owned-summary-count { display: flex; align-items: center; gap: 7px; font: 500 12px/1.4 var(--sans); white-space: nowrap; }\n.wf-owned-summary-count svg { width: 15px; height: 15px; }\n.wf-owned-puppets {\n  min-width: 0;\n  border: 1px solid var(--wf-border-gold);\n  border-radius: 8px;\n  background: var(--surface-raised);\n}\n.wf-owned-puppet-name {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 8px;\n  margin: 0;\n}\n.wf-owned-puppet-name > span {\n  flex: none;\n  color: var(--gold);\n  font: 500 12px/1.4 var(--sans);\n}\n.wf-owned-puppets ul { list-style: none; padding: 0; margin: 0; }\n.wf-owned-puppet { padding: 11px 16px 12px; overflow-wrap: anywhere; }\n.wf-owned-puppet + .wf-owned-puppet { border-top: 1px solid var(--line); }\n.wf-owned-puppet-name strong { color: var(--ink); font: 600 16px/1.45 var(--serif); }\n.wf-owned-puppet p, .wf-puppet-empty { margin: 4px 0 0; color: var(--muted); font: 400 12px/1.55 var(--sans); }\n.wf-owned-puppet p.wf-puppet-progress { color: var(--gold); }\n.wf-puppet-empty { margin: 0; padding: 14px 16px 16px; }\n.wf-owned-puppet-actions { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 9px; }\n.wf-owned-puppet-actions .btn { min-height: 38px; padding-inline: 10px; }\n.wf-puppet-upgrade-form { grid-template-columns: minmax(0,1fr); }\n@container (max-width: 760px) {\n  .puppet-bench-grid { grid-template-columns: minmax(0,1fr); gap: 13px; }\n  .puppet-heading { margin-bottom: 12px; }\n  .puppet-heading h2 { font-size: 30px; }\n  .puppet-config,.puppet-plan { padding: 13px; }\n  .puppet-quick-price {\n    position: sticky;\n    top: 0;\n    z-index: 2;\n    display: grid;\n    grid-template-columns: repeat(2,minmax(0,1fr));\n    align-items: start;\n    gap: 10px;\n    margin: 0 0 12px;\n    padding: 7px 11px;\n    border: 1px solid var(--wf-border-gold);\n    border-radius: 7px;\n    background: var(--surface-raised);\n  }\n  .puppet-quick-price > div { display: grid; gap: 0; }\n  .puppet-quick-price > div + div { padding-left: 10px; border-left: 1px solid var(--line); }\n  .puppet-quick-price :is(span,small) { color: var(--muted); font: 400 11px/1.4 var(--sans); overflow-wrap: anywhere; }\n  .puppet-quick-price strong { color: var(--gold); font: 600 15px/1.45 var(--sans); font-variant-numeric: tabular-nums; }\n  .puppet-quick-price .puppet-shortfall { color: var(--danger); }\n}\n@container (max-width: 405px) {\n  .puppet-config { gap: 10px; }\n  .puppet-config-section { gap: 9px; padding-top: 11px; }\n  .puppet-options { gap: 5px; }\n  .puppet-options:has(> :nth-child(4)) .puppet-option { flex: 0 1 calc((100% - 5px) / 2); }\n  .puppet-option { gap: 4px; padding: 7px 6px; }\n  .puppet-option strong { font-size: 12px; }\n  .puppet-option small { font-size: 10px; }\n  .puppet-entry { grid-template-columns: 33px minmax(0,1fr); padding: 13px 14px; }\n  .puppet-entry-icon { width: 33px; height: 37px; }\n  .puppet-entry .btn { grid-column: 2; justify-self: start; }\n}\n","icons":{"sun":"<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5\"/>","moon":"<path d=\"M20.8 14.2A9 9 0 0 1 9.8 3.2a9 9 0 1 0 11 11Z\"/>","seal":"<path d=\"m12 2 8 4v12l-8 4-8-4V6Z M8 8h8M8 12h8m-8 4h8M12 8v8\"/>","book":"<path d=\"M12 5c-3-2-6-2-10-1v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1Zm0 0v15M5 8h4M5 12h4m6-4h4m-4 4h4\"/>","lamp":"<path d=\"M7 19h10m-5 0v-5M7 7l5-4 5 4-2 7H9ZM4 7h16M9 22h6M12 1v2\"/>","work":"<path d=\"m14 3 6 6m-5-7 7 7-4 4-7-7ZM13 8 3 18l3 3L16 11M3 21l-1 1\"/>","scroll":"<path d=\"M5 5a3 3 0 0 0-3 3h5V5h11v13M5 5V3h14a3 3 0 0 1 3 3v12M5 8v11a3 3 0 0 0 3 3h12a3 3 0 0 0 0-6H8v3a3 3 0 0 1-3 3M9 7h6m-6 4h6\"/>","city":"<path d=\"m2 10 5-4 5 4m-9 0h8M4 10v8h6v-8m2 8h10M15 18V8h5v10m-8-10h11M14 5l4-3 4 3M17 8V5M1 21h22\"/>","arrow":"<path d=\"M4 12h16m-6-6 6 6-6 6\"/>","calendar":"<rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M7 2v6m10-6v6M3 11h18M7 15h2m3 0h2m3 0h1M7 18h2m3 0h2\"/>","clock":"<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 7v5l3 2\"/>","close":"<path d=\"m6 6 12 12M6 18 18 6\"/>","spark":"<path d=\"m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z\"/>","search":"<circle cx=\"10.5\" cy=\"10.5\" r=\"6.5\"/><path d=\"m16 16 5 5\"/>"},"toolIcons":{"setting":"<svg aria-hidden=\"true\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n<path d=\"M16.0404 12C16.0404 9.76874 14.2313 7.9596 12.0001 7.9596C9.76883 7.9596 7.95972 9.76874 7.95972 12C7.95972 14.2313 9.76883 16.0404 12.0001 16.0404C14.2313 16.0404 16.0404 14.2313 16.0404 12ZM14.2222 12C14.2222 13.2271 13.2271 14.2222 12 14.2222C10.7729 14.2222 9.77783 13.2271 9.77783 12C9.77783 10.7729 10.7729 9.77778 12 9.77778C13.2271 9.77778 14.2222 10.7729 14.2222 12Z\" fill=\"currentColor\"/>\n<path d=\"M9.91145 21.8009C9.29001 21.6797 8.76914 21.2612 8.50632 20.6922L8.07372 19.7556C7.88838 19.3544 7.43553 19.1048 6.95371 19.1549L5.89572 19.2647C5.2733 19.3293 4.64823 19.114 4.22298 18.6611C3.74343 18.1504 3.32454 17.6037 2.97033 17.0181C2.61571 16.4318 2.32839 15.8106 2.10407 15.1566C1.89769 14.5549 2.02148 13.8954 2.4089 13.3902L3.0376 12.5704C3.30043 12.2277 3.30042 11.7722 3.03758 11.4295L2.40413 10.6035C2.01474 10.0958 1.891 9.43198 2.10208 8.82826C2.55037 7.54612 3.27017 6.35997 4.22 5.34259C4.64518 4.8872 5.27275 4.67067 5.89701 4.73544L6.95383 4.84514C7.43561 4.89515 7.88844 4.6456 8.07377 4.24441L8.50266 3.31593C8.76494 2.74818 9.28448 2.33019 9.90423 2.20761C11.2916 1.9332 12.7148 1.93127 14.0885 2.19913C14.7099 2.32029 15.2308 2.73881 15.4937 3.3078L15.9263 4.24441C16.1116 4.6456 16.5644 4.89514 17.0462 4.84514L18.1043 4.73532C18.7267 4.67072 19.3518 4.88603 19.777 5.33886C20.2566 5.84953 20.6755 6.3963 21.0297 6.98193C21.3843 7.56823 21.6716 8.18942 21.8959 8.84339C22.1023 9.44509 21.9785 10.1046 21.5911 10.6098L20.9624 11.4295C20.6996 11.7722 20.6996 12.2278 20.9624 12.5705L21.5959 13.3964C21.9853 13.9042 22.109 14.568 21.8979 15.1717C21.4497 16.4538 20.7299 17.6399 19.7801 18.6573C19.3549 19.1128 18.7273 19.3294 18.103 19.2646L17.0462 19.1549C16.5645 19.1049 16.1116 19.3544 15.9263 19.7556L15.4974 20.6841C15.2351 21.2518 14.7156 21.6698 14.0958 21.7924C12.7083 22.0668 11.2852 22.0687 9.91145 21.8009ZM13.7432 20.0088C13.7844 20.0006 13.8259 19.9673 13.847 19.9216L14.2758 18.9931C14.7915 17.8768 15.9886 17.2171 17.2341 17.3464L18.2909 17.4561C18.3649 17.4638 18.4272 17.4423 18.4512 17.4166C19.2296 16.5828 19.8171 15.6146 20.1817 14.5716C20.1845 14.5636 20.1796 14.5373 20.1532 14.5029L19.5198 13.677C18.7564 12.6815 18.7564 11.3185 19.5198 10.323L20.1485 9.5033C20.1746 9.46927 20.1795 9.4429 20.1762 9.43327C19.9932 8.89965 19.7603 8.39623 19.4741 7.92293C19.1873 7.4489 18.846 7.00333 18.4517 6.58351C18.4272 6.55739 18.3656 6.53616 18.2921 6.54378L17.234 6.65361C15.9886 6.78287 14.7915 6.12317 14.2758 5.00689L13.8432 4.07027C13.822 4.02448 13.7811 3.9916 13.7406 3.98371C12.5983 3.76097 11.4132 3.76258 10.2571 3.99124C10.2158 3.99941 10.1744 4.03271 10.1533 4.07842L9.72441 5.00689C9.20875 6.12317 8.01164 6.7829 6.76619 6.6536L5.70942 6.54391C5.63535 6.53623 5.573 6.55774 5.54905 6.5834C4.77067 7.41713 4.18312 8.38534 3.81845 9.42835C3.81564 9.43637 3.82054 9.46265 3.84693 9.49706L4.48038 10.323C5.24381 11.3185 5.24383 12.6815 4.48041 13.6769L3.85171 14.4967C3.82561 14.5307 3.82066 14.5571 3.82396 14.5667C4.00701 15.1004 4.23986 15.6038 4.52613 16.0771C4.81284 16.5511 5.15421 16.9967 5.54845 17.4165C5.57298 17.4426 5.63461 17.4638 5.70811 17.4562L6.76608 17.3464C8.01157 17.2171 9.20871 17.8768 9.72438 18.9932L10.157 19.9297C10.1781 19.9755 10.2191 20.0084 10.2595 20.0163C11.4018 20.239 12.587 20.2374 13.7432 20.0088Z\" fill=\"currentColor\"/>\n</svg>\n","sun":"<svg aria-hidden=\"true\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n<g clip-path=\"url(#wf-sun-clip0_4395_2246)\">\n<path d=\"M12.9 1.7999C12.9 1.30285 12.4971 0.899902 12 0.899902C11.5029 0.899902 11.1 1.30285 11.1 1.7999V2.7999C11.1 3.29696 11.5029 3.6999 12 3.6999C12.4971 3.6999 12.9 3.29696 12.9 2.7999V1.7999Z\" fill=\"currentColor\"/>\n<path fill-rule=\"evenodd\" clip-rule=\"evenodd\" d=\"M6.1 11.9999C6.1 8.7414 8.74152 6.09988 12 6.09988C15.2585 6.09988 17.9 8.7414 17.9 11.9999C17.9 15.2584 15.2585 17.8999 12 17.8999C8.74152 17.8999 6.1 15.2584 6.1 11.9999ZM12 7.89988C9.73563 7.89988 7.9 9.73551 7.9 11.9999C7.9 14.2642 9.73563 16.0999 12 16.0999C14.2644 16.0999 16.1 14.2642 16.1 11.9999C16.1 9.73551 14.2644 7.89988 12 7.89988Z\" fill=\"currentColor\"/>\n<path d=\"M0.899994 11.9999C0.899994 11.5028 1.30294 11.0999 1.79999 11.0999H2.79999C3.29705 11.0999 3.69999 11.5028 3.69999 11.9999C3.69999 12.4969 3.29705 12.8999 2.79999 12.8999H1.79999C1.30294 12.8999 0.899994 12.4969 0.899994 11.9999Z\" fill=\"currentColor\"/>\n<path d=\"M12 20.2991C12.4971 20.2991 12.9 20.702 12.9 21.1991V22.1991C12.9 22.6961 12.4971 23.0991 12 23.0991C11.5029 23.0991 11.1 22.6961 11.1 22.1991V21.1991C11.1 20.702 11.5029 20.2991 12 20.2991Z\" fill=\"currentColor\"/>\n<path d=\"M21.2016 11.0999C20.7045 11.0999 20.3016 11.5028 20.3016 11.9999C20.3016 12.4969 20.7045 12.8999 21.2016 12.8999H22.2016C22.6986 12.8999 23.1016 12.4969 23.1016 11.9999C23.1016 11.5028 22.6986 11.0999 22.2016 11.0999H21.2016Z\" fill=\"currentColor\"/>\n<path d=\"M20.1995 3.79903C20.551 4.1505 20.551 4.72035 20.1995 5.07182L19.4924 5.77893C19.141 6.1304 18.5711 6.1304 18.2196 5.77893C17.8682 5.42746 17.8682 4.85761 18.2196 4.50614L18.9268 3.79903C19.2782 3.44756 19.8481 3.44756 20.1995 3.79903Z\" fill=\"currentColor\"/>\n<path d=\"M19.4942 18.2215C19.1427 17.87 18.5729 17.87 18.2214 18.2215C17.87 18.573 17.87 19.1428 18.2214 19.4943L18.9285 20.2014C19.28 20.5529 19.8498 20.5529 20.2013 20.2014C20.5528 19.8499 20.5528 19.2801 20.2013 18.9286L19.4942 18.2215Z\" fill=\"currentColor\"/>\n<path d=\"M5.78079 18.2213C6.13227 18.5727 6.13227 19.1426 5.78079 19.4941L5.07369 20.2012C4.72222 20.5526 4.15237 20.5526 3.8009 20.2012C3.44942 19.8497 3.44942 19.2798 3.8009 18.9284L4.508 18.2213C4.85947 17.8698 5.42932 17.8698 5.78079 18.2213Z\" fill=\"currentColor\"/>\n<path d=\"M5.07077 3.79912C4.7193 3.44764 4.14945 3.44764 3.79798 3.79912C3.4465 4.15059 3.4465 4.72044 3.79798 5.07191L4.50508 5.77901C4.85655 6.13049 5.4264 6.13049 5.77787 5.77902C6.12935 5.42754 6.12935 4.85769 5.77787 4.50622L5.07077 3.79912Z\" fill=\"currentColor\"/>\n</g>\n<defs>\n<clipPath id=\"wf-sun-clip0_4395_2246\">\n<rect width=\"24\" height=\"24\" fill=\"white\"/>\n</clipPath>\n</defs>\n</svg>\n","moon":"<svg aria-hidden=\"true\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n<path d=\"M10.2441 3.1709C11.0067 3.02014 11.4972 3.8589 11.1953 4.5752C8.57859 10.7854 13.2146 15.4214 19.4248 12.8047C20.1411 12.5028 20.9799 12.9933 20.8291 13.7559C20.0124 17.8859 16.3697 21 12 21C7.02945 21 3.00001 16.9706 3 12C3 7.63028 6.11411 3.98763 10.2441 3.1709ZM8.99609 5.4541C6.51967 6.59266 4.7998 9.09697 4.7998 12C4.79982 15.9764 8.02356 19.2002 12 19.2002C14.903 19.2002 17.4073 17.4803 18.5459 15.0039C15.5117 15.8069 12.6488 15.1937 10.7275 13.2725C8.8063 11.3512 8.19311 8.48829 8.99609 5.4541ZM16.5 5.09961C16.9968 5.09982 17.3992 5.50324 17.3994 6V6.59961H18C18.4968 6.59982 18.8992 7.00324 18.8994 7.5C18.8992 7.99672 18.4967 8.3992 18 8.39941H17.3994V9C17.3992 9.49675 16.9967 9.8992 16.5 9.89941C16.0033 9.8992 15.5998 9.49674 15.5996 9V8.39941H15C14.5033 8.3992 14.0998 7.99672 14.0996 7.5C14.0998 7.00324 14.5032 6.59982 15 6.59961H15.5996V6C15.5998 5.50324 16.0032 5.09982 16.5 5.09961Z\" fill=\"currentColor\"/>\n</svg>\n","close":"<svg aria-hidden=\"true\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n<path d=\"M17.9542 4.77253C18.3056 4.42106 18.8761 4.42106 19.2276 4.77253C19.579 5.12401 19.579 5.69452 19.2276 6.04597L13.2735 12.0001L19.2276 17.9542C19.5791 18.3056 19.5791 18.8761 19.2276 19.2276C18.8761 19.5791 18.3056 19.5791 17.9542 19.2276L12.0001 13.2735L6.04595 19.2276C5.69451 19.5791 5.12399 19.579 4.77252 19.2276C4.42104 18.8761 4.42104 18.3056 4.77252 17.9542L10.7266 12.0001L4.77252 6.04597C4.42104 5.6945 4.42104 5.124 4.77252 4.77253C5.12399 4.42107 5.69448 4.42106 6.04595 4.77253L12.0001 10.7266L17.9542 4.77253Z\" fill=\"currentColor\"/>\n</svg>\n","arrow":"<svg aria-hidden=\"true\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n<path fill-rule=\"evenodd\" clip-rule=\"evenodd\" d=\"M21.4387 12.814C21.788 12.4622 21.787 11.8941 21.4364 11.5436L15.8979 6.0051C15.5464 5.65363 14.9766 5.65363 14.6251 6.0051C14.2737 6.35657 14.2737 6.92642 14.6251 7.27789L18.6272 11.28H2.79998C2.30293 11.28 1.89998 11.6829 1.89998 12.18C1.89998 12.677 2.30293 13.08 2.79998 13.08H18.6382L14.6228 17.1245C14.2726 17.4772 14.2747 18.0471 14.6274 18.3973C14.9802 18.7475 15.55 18.7454 15.9002 18.3927L21.4387 12.814Z\" fill=\"currentColor\"/>\n</svg>\n","collapse":"<svg aria-hidden=\"true\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n<path d=\"M9.85815 11.957C10.9074 11.957 11.7583 12.8083 11.7585 13.8574V19.8574C11.7585 20.3545 11.3552 20.7578 10.8582 20.7578C10.3611 20.7578 9.95776 20.3545 9.95776 19.8574V13.8574C9.95755 13.8024 9.91325 13.7578 9.85815 13.7578H3.85815C3.3611 13.7578 2.95776 13.3545 2.95776 12.8574C2.95798 12.3605 3.36123 11.957 3.85815 11.957H9.85815Z\" fill=\"currentColor\"/>\n<path d=\"M12.8582 2.95703C13.3551 2.95703 13.7583 3.36054 13.7585 3.85742V9.85742C13.7585 9.91265 13.8029 9.95703 13.8582 9.95703H19.8582C20.3551 9.95703 20.7583 10.3605 20.7585 10.8574C20.7585 11.3545 20.3552 11.7578 19.8582 11.7578H13.8582C12.8088 11.7578 11.9578 10.9068 11.9578 9.85742V3.85742C11.958 3.36054 12.3612 2.95703 12.8582 2.95703Z\" fill=\"currentColor\"/>\n</svg>\n","expand":"<svg aria-hidden=\"true\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n<path fill-rule=\"evenodd\" clip-rule=\"evenodd\" d=\"M5.80482 17.0975C5.45382 16.7461 5.45372 16.1764 5.80482 15.8251C6.1563 15.4738 6.72684 15.4737 7.07826 15.8251L11.2072 19.954C11.6356 20.3824 12.3299 20.3838 12.7599 19.9569L16.9249 15.8231C17.2776 15.4731 17.8472 15.4745 18.1974 15.827C18.5475 16.1797 18.5451 16.7503 18.1925 17.1005L14.0285 21.2342C12.8948 22.3597 11.0644 22.3568 9.93471 21.2274L5.80482 17.0975ZM5.80482 8.17468C5.45374 7.8233 5.4538 7.25363 5.80482 6.90222L9.93471 2.77234C11.0644 1.64305 12.8949 1.6401 14.0285 2.7655L18.1925 6.89929C18.5452 7.24944 18.5474 7.81999 18.1974 8.17272C17.8472 8.52529 17.2776 8.52674 16.9249 8.17663L12.7599 4.04284C12.3299 3.61602 11.6356 3.61746 11.2072 4.04577L7.07826 8.17468C6.7268 8.52614 6.1563 8.52612 5.80482 8.17468Z\" fill=\"currentColor\"/>\n</svg>\n","down":"<svg aria-hidden=\"true\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n<path fill-rule=\"evenodd\" clip-rule=\"evenodd\" d=\"M11.386 21.6387C11.7378 21.988 12.3059 21.987 12.6565 21.6364L18.1949 16.098C18.5464 15.7465 18.5464 15.1766 18.1949 14.8252C17.8434 14.4737 17.2736 14.4737 16.9221 14.8252L12.9201 18.8272V3.00002C12.9201 2.50297 12.5171 2.10003 12.0201 2.10003C11.523 2.10003 11.1201 2.50297 11.1201 3.00002V18.8383L7.07554 14.8229C6.7228 14.4727 6.15295 14.4747 5.80275 14.8275C5.45255 15.1802 5.45461 15.7501 5.80735 16.1003L11.386 21.6387Z\" fill=\"currentColor\"/>\n</svg>\n"},"citySize":{"panorama":{"width":1672,"height":941},"map":{"width":3920,"height":2440}},"image":new URL("wanfa-city.png", base).href,"map":new URL("wanfa-city-map.png", base).href,"header":new URL("wanfa-city-header.png", base).href,"portrait":new URL("wanfa-yan-portrait.png", base).href},{"context":{"topics":{"intro":"入门","task":"任务","trade":"资源","library":"藏经","workshop":"百工","puppet":"傀儡定制","teaching":"课业","calendar":"岁序","lodging":"迎云坊","guestAccess":"万法宗凭证","tournament":"大比","cultivation":"修行","roots":"后天入道","saint":"圣位晋升","east":"东境争脉","yan":"嫣雨烟"},"entryPhase":["问询中","待身份核对","待玩家确认","核验中","器灵根准备中","器灵根施术中","待登记","登记中","待补齐"],"base":"万法机关令：原卡仍管主角与世界；本通道仅维护/万法宗。逐字段记录真实变化、父对象缺失先补建，不清空未展示记录，不改下划线凭据。界面交易与任务奖励由脚本一次结算，不重复扣发；未知待核对。","loan":"藏经借还：若有对应界面办理凭据，实际交接后只更新同一办理记录的状态与结果，借书结果填已确认的应还时间，由脚本登记并结算。若无界面凭据，剧情实际交付后在/万法宗/借阅下用稳定编号登记名称、起借时间、应还时间、层数、费用和状态「借阅中」，归还后在同条改为「已归还」。日期沿用世界完整剧情历法，未知留空；问价、申请与阅览均不登记为已借出。补登前先核对在借记录，沿用既有编号，不重新交付或重复扣费。","sceneEntries":{"task":4,"trade":44,"library":1,"teaching":64,"calendar":42,"tournament":15},"sources":{"carry":94,"effects":95,"intro":96,"task":97,"trade":98,"library":99,"workshop":100,"puppet":159,"puppetCore":157,"puppetAccess":158,"puppetCare":160,"puppetBuild":161,"puppetRoster":162,"teaching":101,"calendar":102,"lodging":155,"guestAccess":43,"tournament":103,"cultivation":104,"roots":105,"taskGenerator":116,"hunt":107,"festival":114,"tower":115,"tournamentCarry":113,"saint":89,"east":117,"eastCarry":118,"exchangeMeeting":142,"exchangeMatch":143,"craftFestival":166,"debate":152,"newYear":148,"yan":88},"strategic":"战略申领：先核验资格、明镜阁与宗主审批。天罡合体丹按本次有表决权的明镜阁长老名册核计，记录结果.长老会议名册、长老会议总人数、长老会议赞成人数与长老会议记录；赞成须至少半数。虚灵丹用于实际修为达到合体的已登记宗门成员，按目录原条目的库存整数核查，不套用六丹免费待遇。需核价的申领在结果登记核定费用（本次总价）并保留待确认或待核价；正数由玩家确认后再按剧情实际交付。无论宗内外，实际交付时写状态已批准、实际交付=true、交付方式与完整交付时间，名称和描述随实物记录。只能改该笔公开结果或状态，脚本最后一次扣发，不同时改余额、库存或重复发物。","text":{"carry":"万法宗为中立宗门，奉行有教无类。出宗保留正式宗籍、师承、已接任务、有效契约及既有圣位终态。远程通讯、递交与实物交付按实际条件办理；查看令牌不推进时间或发放资源，已结算事项仅承接记录。\n\n宗籍核对:\n  - 万法宗.名籍.宗籍状态为「在籍」「待核对」「离籍」。在籍时，万法宗.名籍.正式宗籍只填外门弟子、内门弟子、真传弟子、长老亲传、圣子、圣女、长老、大长老或宗主。客卿长老归长老档，传法大长老归大长老档。万法宗.名籍.称谓可留实际称呼，师承另记名籍.师承，修为沿用主角.境界。宗主实际收徒属亲传，已登亲传者归长老亲传档；化神至炼虚是常规真传的入籍修为。候选、首席、堂口称谓、已拜师或灵根资质均不单独授予正式位阶。\n  - 开启机关令时，名籍未核实者显示「宗籍待核对」，可查个人已有记录及发起核对。接任务、借阅、申领与兑换、工坊等依有效正式宗籍及实际修为核验。外宾、明确离籍或转入他宗者不沿用原权限。\n  - 旧档按已确认的宗籍、有效令牌及实际登记经过核对，旧令、称谓或师承单独出现只作线索。有冲突先核对，暂记「待核对」，已留名籍资料不删除。只补已核实漏项，不重测、重发令牌、重领报酬或重置入门日期。\n  - 首次入门登记、晋升、册封和任命实际生效时，在同一变量区记「在籍」和正式宗籍，主角.宗门同步填写对应的正式名称；称谓保留已确认用法。正式退宗、除籍或转出时记「离籍」，正式宗籍清空并依实更新主角.宗门。缺少万法宗或名籍对象时逐层补建，沿用同表其他记录。\n\n正式退宗或除籍办理时，由功德堂核对未结委托和未还典籍，主管堂口核对未结工坊租约，分别按原编号登记待交接事项。宗籍解除后停用原身份令牌及对应的宗门设施权限，留存已完成的记录。器灵根契约依既有条款执行。\n晋升须核验实际修为或已获资格，登记后按实交接宗籍、有效令牌、名籍居所和新待遇。内门、真传按修为核验。亲传与真传突破合体后，正式获任前沿用原宗籍、令牌、居所和待遇，依原宗籍核验任务。明镜阁审议、宗主与传法大长老核准后正式任命，任命实际生效才登记为万法明镜阁长老，换发一枚明镜阁长老令并停用旧弟子令。依实交接已有任务、借阅及工坊租约；接收新道场后才更新名籍居所。圣位宗籍及既有师承不因破境自行解除。月俸按实际任职期间与已领记录核发。\n","effects":"后天灵根：器灵根本命器物受重创即失修为，碎毁即身陨。丹灵根妖煞持续侵扰修行，加重心魔及大境界反噬，保留既有先天资质。\n器灵根修士不得以自身灵力或神识催动、御使本命法器以外的法器；可使用无需本人御使的公用设施，或在执事、自律机关操控器械时参与作业。\n器灵根等效档位用于修为增长，不改变先天资质与身份待遇；小境界须主动冲关并检定。丹灵根受术者先天天品小境界圆满自然突破。\n已签有效的器灵根生死契约不可逆，终生效忠义务持续有效，叛宗欺师之念引动本命器物自毁、神魂俱灭；离宗、身份变化或关闭界面均不解除。正式取得须完成实际签约、施术与核验。\n后天灵根取得以施术成功记录或已核实的旧档灵根为据；签署、器物祭炼绑定、施术及契约生效分别核验。契约义务按确认有效的器灵根契约承接。\n器灵根本命器物重创造成实际失修时，暂停须按修为核验的课业、作业、工坊实操和任务权限。宗籍、师承、已有契约与身份凭证按已确认事实承接，依实际恢复核验重开对应修行权限。\n","intro":"万法宗入门问询：万法宗为中立宗门，奉行有教无类、以术证道。未到接引登记殿只介绍条件及天仪下坊公开接引路线，不异地招生、不代替玩家同意。天仪下坊设公开接引码头，按公示条件核验来意后，可乘接引升降台或接引灵舟登城。正式登记须到场并明确接受测试与拜入；先天资质天品玩家圣位、地品经长老认可拜师亲传，其余按实际修为。凡人成功植入器灵根后即入炼气一层，经入门核验并正式登记后，成为万法宗外门弟子。已有宗籍或旧档称谓待核对时，先核验原名籍、有效令牌和经过，只补已确认项。已有有效令牌、居所及已完成入门手续的旧档，缺宗籍状态或正式宗籍时同样可赴接引登记殿补录。未核实已入宗的玩家可继续问询，正式入门须本人明确同意。新记录仅在万法宗.入门、名籍；问询未完成不写正式入宗。\n外宗来客可咨询原宗交接、放行凭证及本宗核验条件，原归属办妥且本人同意后才进入正式登记。\n","task":"万法宗任务：外门凡、内门黄、真传玄、亲传地、圣位天；长老只处理职事。外门与内门越一阶分别止于黄级与玄级，须执事验资、批准并签免责灵契。真传可受邀协作地级课题，按实际分工另核报酬。凡级基础50—300、熟练500—2000、骨干3000—10000，零散10—49；黄2万—8万、玄10万—50万；地天为已约定的非贡献奖励。接取实际确认后写任务[id].状态=进行中及剧情接取时间，再开始计时；一次付清的委托完成后写待结算与完成依据，由脚本按冻结凭证一次结算，同笔贡献不另行入账。地天实际兑现后记奖励已兑现、奖励记录，不二次发物。\n无故逾期有贡献赏金者按赏金三成核定扣罚；地天无贡献罚金，由师尊或主事核定延期、调整或撤回未兑现奖励。逾期扣罚由主事核验。\n宗门委托与外界雇佣、悬赏分别登记结算。\n分期项目在万法宗.任务的原编号下建立「验收节点」，以稳定节点编号分别记录验收条件、核定贡献、核定实物、实际验收依据、状态及兑现日期，状态按实记为「待验收」「待兑现」或「已兑现」。节点总额对应约定总赏。首期、后续各期及尾款由功德堂按实际兑现逐笔入账，同轮记录主角贡献或所得、节点状态=已兑现及万法宗.成果对应凭据；原任务在项目执行期间保持「进行中」，各项均办结后记「已完成」。整项「待结算」用于一次付清的委托。旧档已有整单或阶段兑现的，核对原账后仅处理剩余。\n已任长老或已退宗者沿用已接委托，凭凭据由功德堂负责验收、移交、归还与应付报酬。实际结清后在原记录写结果、日期，核对成果并登记已完成；该交接不授予新的接取资格。\n","trade":"万法宗资源申领：筑基丹1500、凝金丹15000、化婴丹8万（外门），相生神游丹50万（内门，经功德堂执事核验实绩、用途与配额），虚合破元丹300万（真传，宗主核定批次及名册、明镜阁审核）。圣位、亲传指定六种含天罡合体丹，明镜阁审批免费；天罡合体丹与虚灵丹为战略物资，宗主及明镜阁双审；天罡合体丹另须长老会议至少半数赞成，虚灵丹不属免费六种。办理[id]只补状态、说明、结果，脚本冻结费用与数量并一次扣发；丹药结果含名称、描述，免费须明镜阁审批及批准人，战略另须宗主审批及批准人，非免费战略填核定费用，正数待玩家确认。服用突破另行办理，远程审批与交付分别确认。\n实物或玉简未交接时仅记录审批结果、保持待确认；实际交接才写已批准。宗外办理结果另填实际交付=true、交付方式及交付时间（完整剧情日期，不晚于当前时间），不把审批传讯当作物资到手。\n宗门申领、宗门交易与外界市场、机缘所得、个人炼制分别核算。\n丹药核验结果：筑基丹、凝金丹、化婴丹填身份核验=true、用途核验=true、登记编号。非免费相生神游丹填执事审批=true、执事批准人、配额核验=true。虚合破元丹填宗主批次核定=true、出丹批次、配给名册、明镜阁审批=true、明镜阁批准人。天罡合体丹填长老会议名册、长老会议总人数、长老会议赞成人数、长老会议记录。总人数按本次有表决权的长老名册核定，名册逐人记名且不得重复；赞成人数达到名册人数的一半后由宗主核准。虚灵丹限实际修为达到合体的已登记宗门成员，先核查战略库存，库存不足时由宗门组织合体长老筹药炼制，实际有库存才登记发放。\n宗外查询先核实可用通讯、功德堂答复或已有正式公告。\n","library":"万法藏经：外门按炼气1、筑基2、金丹3层；内门4、化神真传5、炼虚及已破合体仍留真传宗籍者6、亲传7、圣位及长老9。圣位可通行至第九层并查阅各层开放典籍，第七层师承密卷凭相应师承资格或该卷所属长老许可按卷查阅。第10层宗主与白岐专属、玄清特许。目录只记实际已知典籍的名称、方式、层数及已核价单价。第七层师承密卷在万法宗.目录按卷登记，层数=7、需特许=true。核实相应师承资格或取得该卷所属长老许可后，才登记已获特许=true，注明授权依据，并按实际许可填写方式。只获准查阅时，方式记为「查阅」。第五层化神真传免费研读，借阅与实际研习分别记录。远程查询、玉简交接及传授分别核验，保密与个人封印持续有效。\n办理结果：借阅填晚于当前剧情时间的应还时间；拓印填拓印完成及描述；实际传承才填已习得、类型、境界、完整描述，归还须实际交接。脚本一次扣费登记，不同时改同笔主角物资。\n实物或玉简未交接时仅记录审批结果、保持待确认；实际交接才写已批准。宗外办理结果另填实际交付=true、交付方式及交付时间（完整剧情日期，不晚于当前时间），不把审批传讯当作物资到手。\n经藏经阁执事批准续借后，更新原借阅记录的应还时间，沿用原编号和起借时间。到期先提醒归还，遗失或损毁由执事查明实际情况后核定。\n已任长老或已退宗者凭原借阅记录由藏经阁执事验收归还。实际交还后在原编号记「已归还」及归还时间，办理续限或损毁依实核定。\n","workshop":"万法工坊：圣位与亲传常规自用免场租，真传按已核定免租剩余月数办理；未知先核对，专项设备、材料、代工另计。工坊[id]记录名称、单价/月、场地类型、配额周期、免租剩余月数及准入身份。高阶工坊依各秘苑已定名单填写准入身份数组，报价及租借时核验名单。天工秘苑、天阵秘苑填真传弟子、长老亲传、圣子、圣女。天火秘苑另列明镜阁的长老及大长老，并登记明镜阁长老（含客卿）的独立调用权限。租借实际批准才在办理结果写开始、结束，脚本结算场租和配额。报价变动先重审，开工、生产及材料交接按实际进度分别记录。\n升任长老、退宗、除籍或转出后，凭原办理编号向主管堂口核对未结租约。仍符合准入者可按原约履行；已离籍或准入改变者只办理交接，核对已付租期及余期、归还借用器材、清点自备材料与在制品，并依原约核定交还、代领、结清或退款。需要进场时由主管堂口核准本次交接的路线和时限。\n按工坊原条目的「我的租借」及其办理编号承接；已约定交接待办时据实记「待交接」或「待结清」，逐项登记归还、取回和结清结果。办结后在原租约记「已结清」及办结日期，原租约及关联办理的交接已办结均记为 true，同一笔费用或物资不得重复扣付。","puppet":"万法宗傀儡定制:\n  核验立项:\n    一至六阶: 自制与私人委托均核对拟制阶位、宗籍、实际修为、图谱、主材、同阶灵智核心及可用场地。\n    弟子自制: 自备主材及同阶灵智核心，由机关傀儡堂执事核验方案并登记工坊。场租、设备及代工按实际使用核定，试机合格后统一验收入册。\n    私人委托: 执事核实方案并出具分项报价后，可先登记待确认委托。余额达到应付总额、委托人确认方案与有效报价且工坊实际受理后，沿原案卷正式立项。\n    七阶、八阶: 由天斗研究院内院按《万法宗物价与贡献兑换参考》的专项规则申报预算及办理立项，依核准预算及获拨物资开展研造。\n  既有傀儡升阶: 以原成品编号申请，核对权属、当前阶位、目标阶位、持有上限和目标工坊。可直接跨阶改造，私人傀儡最高六阶，七阶与八阶沿宗门专项办理。机关傀儡堂依目标阶位安排千机下院、千机内苑或天工秘苑，核验骨架、供灵回路和配件的可复用范围。按升阶清单核价，由主人确认并经工坊受理后开工。换核、试机及返修按操控与维保规则办理。\n  定式选材: 依次定名称、男性或女性外形、发色、瞳色、拟定阶位、机体制式、主材与同阶灵智核心，再选择战斗型、伴侣型或兼具两种用途，按已选用途定制配件。男女外形均可选择短发或长发，未选时男性外形默认短发、女性外形默认长发；发色和瞳色依玩家所选定式。灵木适合轻型机体，玄铜、沉银可作机架，云绡可作护覆或感应部件。按材质核定承载与修补方式；每件配件均须符合灵纹接口、供灵余量及机体承载。可选一件兼容异材嵌件，或在验机前亲手留下制作者印记。\n  类型及专用配置:\n    战斗型: 作战定位从强攻、控制、防御、敏捷中选一。强攻主攻坚破防，控制主束缚扰敌，防御主挡击掩护，敏捷主机动侦察。机关傀儡堂按所选定位和确认的图谱核定装配。弟子自制也依核定图谱装配。实战表现与消耗依实际装配、灵智核心及供灵状态裁定。\n    伴侣型:\n      男性外形: 定式时可选身高、阴茎长度、阴茎宽度。\n      女性外形: 定式时可选身高、乳房大小、外阴形态、阴道长度；可另行启用阴茎定制，长度与宽度均以厘米登记。\n      通用: 尺寸按所选预设或自定值研造，外阴形态按已确认的形态定式。按陪伴与日常协助用途选装配件。\n      可选性格:\n        温柔体贴: 留意玩家的情绪和习惯，察觉疲惫时轻声问候。\n        热情开朗: 乐于主动开口，见到新鲜事便与玩家分享。\n        冷静理性: 遇事先理清情况，再给出判断与处理办法。\n        清冷寡言: 平日安静随行，有问简短作答，情绪少外露。\n        率直爽快: 有话直说，把偏好与顾虑表达清楚。\n        俏皮机灵: 擅长接话和打趣，场合严肃时收住玩笑。\n        端方守礼: 讲究称谓、礼数和分寸，相熟后仍以礼相待。\n        自定义: 玩家可自拟一段简短的性格描述，按确认的文字定式。未选性格时以平实、简洁的方式回应。\n      性格适用: 性格用于言语及授权范围内的日常互动。傀儡行动依有效指令与实际授权执行。兼具两种用途者的战斗表现按作战定位、装配与指令裁定。\n    战斗＋伴侣: 两组配置均须验收，合用一具机体与一枚同阶灵智核心。按整体承载与供灵核定配置。\n  命名: 每具傀儡可自定名称。在同一存档内核对傀儡名册与在办研造案卷中的自定名，重名时由玩家另选。验收后以同一名称及唯一成品编号登记。\n  报价装配: 一至六阶私人委托按《万法宗物价与贡献兑换参考》的分项基准估价。执事依图谱、材料、工序与已核实的场租出具核定报价，兼用两组配置时共用机体与灵智核心各计一次。已有报价适用时沿用原案卷。影响核价的配置、供料或场地条件变更后，执事重新核价并请委托人确认。机关傀儡堂依阶在千机下院、千机内苑或天工秘苑完成一至六阶傀儡的装配、嵌核与调试。天斗研究院内院按《万法宗物价与贡献兑换参考》的宗门专项规则核价，承担七阶、八阶的整机研造和验收。\n  试机交付: 试机核对供灵、停机、指令执行及实际用途表现。未达标准者返修复验。验收合格后登记成品编号、阶位、所属及操控权限，实际交付后结案。拟在宗门坊市流通的一至六阶成品须经机关傀儡堂核验并加盖天工灵印。","puppetCore":"万法宗灵智傀儡:\n  构成: 机体、灵智核心、供灵回路与配件。一具傀儡装配一枚与整机同阶的灵智核心；一阶傀儡配一阶核心，逐阶对应。万法宗制傀严禁摄魂、移魂或拘魂入核。\n  玩家研造: 玩家自制或委托定制的傀儡可选择战斗型、伴侣型，也可兼具两种用途。兼用时两类配置共用同一机体与一枚同阶灵智核心。每具成品可由玩家命名，沿用唯一成品编号。\n  灵智与供能: 灵智核心依炼制时刻入的灵纹识别指令、辨认环境并调度机件。高阶核心可在获准职责内自主判断与应变。行动依灵石、供灵阵或经核验的本源供能装置维持。八阶核心可承接天斗幻境输送的生命本源。\n  定阶: 以同阶核心、机体承载、供能与试机验收共同核定。未达到对应阶位标准的整机暂缓交付。傀儡能力从实装阵纹及配件取得，按验收规格、供能和当前完损结算。升阶可按核准方案直接改至目标阶位，须更换与目标阶位相同的核心、改造机体与供灵回路并重新验收。原机体承载不足时，按目标阶位更换骨架。","puppetAccess":"万法宗傀儡定阶与持有:\n  阶位与完成场所:\n    一阶: 炼气级，机关傀儡堂千机下院。\n    二阶: 筑基级，机关傀儡堂千机下院。\n    三阶: 金丹级，机关傀儡堂千机下院。\n    四阶: 元婴级，机关傀儡堂千机内苑。\n    五阶: 化神级，机关傀儡堂天工秘苑。\n    六阶: 炼虚级，机关傀儡堂天工秘苑。\n    七阶: 合体级，天斗研究院内院。\n    八阶: 分大乘级与渡劫级，均在天斗研究院内院完成，配八阶灵智核心；按实际验收结果登记战力规格。\n  私人持有:\n    - 弟子同时核验宗籍与当前实际修为，按两者准许的较低阶位定上限。外门最高三阶，炼气一阶、筑基二阶、金丹三阶；内门最高四阶，元婴可持四阶；真传最高六阶，化神可持五阶、炼虚可持六阶，已入合体仍留真传宗籍者最高六阶。\n    - 长老亲传与圣位均按当前实际修为定上限，炼气一阶、筑基二阶、金丹三阶、元婴四阶、化神五阶、炼虚及以上六阶。研造按拟制阶位及当前实际修为核验工坊准入，一至三阶在千机下院，四阶在千机内苑，五至六阶在天工秘苑。研习、获准协作与私人持有分别核验。\n    - 自制、委托、升阶、买卖、受赠与转让均按同一上限办理。私人持有、个人御使、宗门授权分别登记。器灵根弟子依其本命法器御使限制行事，可由合规自律机关或执事承担实际操控。\n    - 自律护道傀儡依登记授权随行时，权属仍归原主。获准随行者可发出护道与日常协助范围内的口令，需神识或灵力的直接御使按实际修为与权限核验。\n    - 宗主及明镜阁长老（含客卿、传法大长老）私人持有最高六阶，仍核验实际修为与操控条件。升任长老时，原有合法私人傀儡按原编号和权属承接。\n    - 主人暂时失修或操控资格下降时，已合法持有的傀儡保留原权属与实际阶位。超出当前能力的直接御使暂停；依仍有效的授权可由傀儡在原授权范围内自律待命，或按实际交接交工坊保管。恢复后重新核验操控条件；添置、受赠与升阶仍按当前资格办理。\n  宗门战备:\n    - 七阶与八阶傀儡归宗门公有。七阶镇宗机关巨神兵由明镜阁按调令核定操控人、职责、范围及时限。圣位凭获授符节调遣指定巨神兵。长老亲传随师尊领受职责，在授权范围内协同。\n    - 八阶傀儡依专项调用，须经明镜阁议决、宗主核准，获准者依调令履职。参与研造、共鸣、观摩或受命统御者按实际授权登记。七阶成品依宗门安排入巨神兵坞停泊、温养与战备核验。","puppetCare":"万法宗傀儡操控与维保:\n  指令与待命: 依授权设定指令范围和结束条件。到期、完成或撤回后回归待命。授权范围外、供能不足或机件受损时，依指令及实际状况停机、返航或回传异常。操控人、共鸣条件及可执行行动以实际操控权限和整机状态为准。\n  损伤与修补: 机体与核心分别记载完损。机体受损按原材质与接口修补；核心失效则停止自主行动。机体毁坏而核心完好时，可将核心回收，经检验后装入符合标准的同阶机体。大修、换核和改造依实际重新调试或验收。维修按实际权属、定阶及授权办理。\n  升阶换核与试机: 工坊将主人确认的性格、称呼、日常习惯与常用指令以灵纹记录录入新核心。战斗指令依新机体承载与供灵重新试机。随行、护道等持续授权在改造期间暂停，由主人复核后启用。改造期间登记在修，试机未达标准则返修复验。验收合格后沿用原名称和成品编号，记入新阶位。\n  暂停与保管: 因主人失修暂停御使时，保留原成品编号、阶位及权属，区分机体完损与操控暂停。工坊接管保管时据实改记所在，保存交接人与取回记录；恢复使用须经操控复核。\n","puppetBuild":"---\n变量更新规则:\n  万法宗:\n    研造:\n      type: object\n      check:\n        - 一至六阶私人委托经执事实核方案并出具分项报价后，可按稳定项目编号补建同一研造案卷，阶段记「核验」，状态记「待确认」。核实当前贡献余额达到应付总额、委托人确认且工坊实际受理后沿原编号正式立项；此前无报价案卷的，按实际受理结果建档。\n        - 一至六阶弟子自制经执事核验拟制阶位、宗籍、实际修为、自备主材、同阶灵智核心及工坊准入后，依实际登记结果建立或承接同一研造案卷。场租、设备及代工按实际使用核定，缴付前核对余额，已缴费用按凭证记账。完成试机及验收后，按统一规则登记成品。\n        - 保留同表其余研造案卷。按实际核验或受理结果写入名称、外形、发色、瞳色、发长、方向「机关偃术」、用途、拟定阶位、机体、灵智核心、配件、场地、材料和已核定报价。外形、发色、瞳色与发长为共用字段。发长依玩家确认的长发或短发登记；新案未选时男性记短发、女性记长发。已有核定发长在玩家未调整时沿用。发色与瞳色按已确认的选择登记。首次需要且对象缺失时沿原路径补建。\n        - 玩家自制或委托定制时，类型按实际核价或受理的方案取「战斗型」「伴侣型」或「战斗＋伴侣」。依实际用途记录战斗配置、伴侣配置或两组配置，并承接同一项目编号。获准改定后以本次实际确认的配置为准。\n        - 战斗配置记录玩家确认的作战定位「强攻」「控制」「防御」「敏捷」之一。实际装配经图谱核定并完成后记入配件，既有案卷和成品的装配沿用原记录。伴侣配置中的男性外形记录身高、阴茎长度、阴茎宽度；女性外形记录身高、乳房大小、外阴形态、阴道长度。女性另选阴茎定制时，将伴侣配置.阴茎配置记为「启用」，尺寸分别记入阴茎长度、阴茎宽度；选择不启用时将阴茎配置记为「不启用」，取消案卷里原有的该两项尺寸。按已确认的外形和参数逐项登记。伴侣配置的性格为可选字符串，预设写选定的名称，自定义写玩家确认的描述。未选或未知时留缺。既有案卷按原记录承接，后续核实新字段时据实补记。\n        - 自定名经玩家确认并查重后写入原项目的名称，标记自定名为 true。查重时去除首尾空白，核对同一存档的傀儡名册与其他在办研造案卷。原项目及其成品按同一具傀儡处理。未命名时采用制式名或描述，按编号区分。\n        - 一至六阶私人委托由执事出具报价时，按实际记入报价状态「待确认」及共用费用、战斗配置费、伴侣配置费、代工、场租和核定总价，兼用时共用部分只计一次。报价对象只登记实际核定的金额。余额足额且玩家明确认可当次有效报价后，报价状态记「已确认」；余额不足保留「待确认」。影响费用的配置、供料或场地条件改变时，原报价状态记「待重核」，据实核出新报价后再确认。询价及确认报价均不扣发费用或材料。\n        - 私人升阶按原成品编号核对名册，为本次改造建立或沿用同一研造案卷，记成品编号、拟定阶位及场地。沿用原成品的名称和用途配置。进展记录核定改造清单、工料与场租、旧件返还或折抵约定，本次核价的金额写入报价对象的核定总价。余额足额、主人确认有效报价且工坊实际受理后开始办理，实际缴付前复核余额。实际缴付及旧件返还或折抵沿用本次案卷及原结算凭证，同一旧件只登记一项实际处置。完成试机验收后登记结果，交付后结案。\n        - 七阶、八阶由天斗研究院内院按宗门专项立项，沿用稳定研造编号，登记拟定阶位、规格、机体、同阶灵智核心、阶段及实际进展。\n        - 原专项案卷下以对象登记专项经费。核准预算填写正式核准的预算，获拨物资填写实际拨到的物资，实际支出填写已发生的经费与物资支出，核准依据依实际批复记录。七阶预算核准依据记录明镜阁核准，八阶预算核准依据记录明镜阁议决与宗主核准。预计超出核准预算时，依原审批程序核准追加经费后，在同一案卷更新核准预算并补记批复依据。各字段有对应事实后逐项登记，结算按原凭证去重。\n        - 阶段依实际办理登记为「核验」「备料」「装配」「调试」「待交付」；试机返修、暂缓或取消按实际记入状态及进展。完成验收时记录实际定阶、成品编号和验收结果，八阶另记实际规格「大乘级」或「渡劫级」。确认实际交付后，状态记「已完成」。\n        - 私人委托实际缴付前复核当前宗门贡献余额，低于当次应付金额时暂缓缴付。实际缴付、供料、耗材和返还逐项记入原项目，扣发与对应凭证记账同轮处理。已在办理记录中结算的，同一项费用与材料沿用原凭证。问询、选件、查看报价、开启面板时保留现有账与阶段。","puppetRoster":"---\n变量更新规则:\n  万法宗:\n    傀儡名册:\n      type: object\n      check:\n        - 整机验收后按稳定成品编号登记，并关联原研造编号。首次需要且对象缺失时补建。记录名称、实际阶位、核心阶位、机体状态、核心状态、配件、所在、所属及获准操控者，八阶另记实际战力规格。新制傀儡验收后尚待交付的，留在工坊或宗门名下，实际交付时按核定权属及结果更新。\n        - 玩家制造的成品沿用原案卷已确认的名称、自定名标记、外形、发色、瞳色、发长、类型及适用配置。兼用者在同一成品编号下保留战斗配置与伴侣配置。已确认的预设或自定义性格随伴侣配置原样入册。成品编号在同一存档内唯一。返修、改名或补记沿用原编号。\n        - 玩家确认改名时按傀儡研造的同档规则查重，改名成功后更新原名册及有关案卷的名称。旧档沿用已核实的名称、用途和配置；已有重名各按原编号承接，补记或更名时依实际核验。\n        - 所有傀儡的成品身份与状态均登记在万法宗傀儡名册。禁止把傀儡注入人物栏或道侣栏，禁止为其在「人物」或「道侣」变量中增建记录。命名、对话或使用人形机体不改变这一归属。同名既有人物及道侣照原记录承接。\n        - 持续指令按实际下达、完成、到期或撤回更新；宗门傀儡另记调令、获准操控者、职责范围、时限与实际归还结果。调用期间沿用宗门权属。\n        - 实际维修、换核、移交或毁坏均按原成品编号更新。机体毁坏与核心失效分别记录。升阶实际开工后在原成品登记机体状态为「在修」并更新所在，返修期间沿用原登记阶位。升阶验收合格后，沿用名称、成品编号及原权属，就地更新整机阶位、核心阶位、实际配件和验收记录，并承接已迁移的性格和经复核的授权。交付及恢复使用状态依实际登记。既有傀儡只依据已确认的剧情补记，未知字段留待核验。\n        - 主人暂时失修造成超限时，按原编号记录操控暂停及其原因；工坊实际接管后才更新所在与保管交接情况，所属与机体完损沿原记录。恢复后按已核实授权解除暂停。\n","teaching":"万法讲席资格依身份核验，课业内容与演练强度按当前实际修为安排。长老亲传与圣位中的低境界弟子从对应阶段的基础课业学起。课业[id]记名称、日期或开始、时辰、地点、条件、说明；未知日期留空。出宗可查询课程，依实际通讯请教；到场、听讲与修行成果分别核实。\n剑法课由乌冷霜在问剑林带练，体术课由徐舞在武院带练，符道课由张继玉传授，外门、内门、真传课分别在初符下院、玄符内阁和天符秘苑举行。各课时段依传道大殿公告。","calendar":"万法岁序沿用世界.当前时间的完整纪元与真实日期；无纪元旧录暂承当前已确认纪元，保留原文，存疑先核对。已确认课业、活动、日程、期限、归还及租期关联去重，未知留待排期。常规会期按万法宗特殊活动赛历，已确认的同届公告优先。同日并列不同活动与个人期限。改期保留原定开始，按实际日期显示。需本人到场的日程可登记需到场=true，只有已确认时辰重叠才提示安排冲突。月历展示不推进世界时间，也不代替报名、到场和结算。月俸按真实流逝月份、期间身份与已领记录核发，圣位十万/月；查询不发俸，脚本不自行增加余额。\n常规会期：每月15日机巧百宝集，7月7日入夜结缘大会。每年1月1日至3日为万法启岁礼。每年4月1日至7日为宗门交流大会，4月8日至14日为宗门交流大比。冲榜赛每年2月23日至27日、8月23日至27日，万法辩经大会每年2、5、8、11月5日至7日，天工造物祭每年10月13日至17日，例行灵狩每年6月8日至12日、12月8日至12日集结启航，星轨参天会在元会内年号除以3余1的年份，12月21日入夜至22日拂晓。\n实际发俸时更新主角贡献，在万法宗.成果以月俸-纪元-年月的稳定编号记录纪元、月份、期间身份、金额及领取时间；先查月俸-年月旧录和已领记录，同一实际月份只领取一次，旧账未知先核对。\n宗外查询只承接已有公告或实际收到的宗门答复。\n","lodging":"迎云坊:\n  基本信息:\n    类型: 万法天仪仙城接待外宗来宾的临时居住区。\n    位置: 外城玄机坊区，靠近接引登记殿，外城主街连通玄机坊市，与玄机舍区分开。\n  坊内布局:\n    使团院落: 正式使团可按团分院，院内设议事厅与存放展品的库房。\n    客舍: 供参赛、参展、观礼及其他获准短住的来宾起居静修，房舍按接待名册与实到人数分配。\n  入住与退舍:\n    会务接待: 交流大会与交流大比共用同一张会务凭证。获准提前入城的来宾可按凭证日期入住，赛后于核准的离城期限前退舍，续留另行核准。\n    日常接待: 通商、拜访或议事的外宗修士可凭日常通行许可获准短住。各宗来宾一体适用同一住宿规制。\n  坊内规矩: 可歇息、静修、议事及整理展品。正式约战在临渊台办理；住宿期间仍按原凭证核准的路线与场地通行。\n  来宾接待记载: 会务来宾凭同届编号在接待档案登记实际入住、退舍。提前住宿与赛后获准续留只承接核准通行，活动报名和到场另行确认。\n","guestAccess":"万法宗道具与凭证:\n  身份与通关凭证:\n    弟子令牌:\n      材质: 黄铜鎏金机关令牌，刻万机归源徽记，嵌微型玄光阵盘。\n      功能: 记录弟子修为、灵根、贡献点余额与任务权限，神魂绑定，为弟子出入阵门与设施的身份凭据。外门呈暗黄铜色，内门呈秘银流光色，真传呈紫金星纹色，长老亲传为紫金镂空阵盘。\n    明镜阁长老令: 正式任命生效时换发一枚，旧弟子令随之停用。长老令为宗籍、职事与通行凭证，机密设施与专项调度仍凭另行授权。\n    外宾会务凭证:\n      签发与核验: 宗门交流大会与宗门交流大比共用同一张当届会务凭证。接引登记殿依请帖或核准名册查验来宾，凭证分别载明参会、参赛、观赛权限及开放路线、场地、最早报到与最晚离城日期。\n      提前接待: 获准的使团、参展者与选手可依凭证提前入城报到、布展或备赛；未到许可日期者可在天仪下坊候接。正式会谈、赛区和机密设施仍各依核准权限。\n      赛后离城: 来宾可于核准期限内撤展、交接器物或候乘返程灵舟，须在凭证所载期限前离城。因伤病、交通延误或另有公务需要续留者须另行核准；未领取的奖酬不自动延长通行。平日通商、拜访等来访另依日常通行许可。\n      登记: 共用凭证在本届宗门交流大会原场次下登记「会务凭证」，以唯一凭证编号关联大会与大比。按核准内容记录最早报到、最晚离城、获准事项（参会、参赛或观赛）、开放路线及场地；实际报到、入住、退舍及离城各记确认时间。提前报到或入住只记接待进度，大会和大比的报名、到场及比赛状态按实分别登记。获准续留在原凭证补录新的最晚离城、核准依据与时间，旧期限留档。\n    万法宗圣子圣女机关令:\n      材质: 星沉沉香木与九天玄铁铸造，嵌星髓阵眼。\n      功能: 圣位继承人专属，可在核定配额内调用常规公库资源，享藏经阁一至九层通行权，依调令行使巨神兵次级权限；第十层不因圣位身份开放，专项物资、机密设施及战略破境丹药仍须依规审批。\n    万法玄金令:\n      材质: 九天玄金雕琢，蕴含大乘法则。\n      功能: 宗门最高裁决与战备调度法令，由宗主与传法大长老联名签发，见令如见宗主法驾。废立册封时称万法玄金敕令，沿用同一法令权限。\n    宗籍交接: 升任长老、退宗或除籍时，按原任务、借阅及工坊租约编号登记交接事项。功德堂核对既有契约、已验收工作、经费、应归还器物与未兑报酬；藏经阁办理归还、续限或损毁核定。工坊租约由主管堂口按原约核验交接或结清。本人可凭原凭据通过执事当面或核实渠道交接。已领部分只核帐，未发部分核实后逐笔兑现。退宗或除籍生效后停用原身份令牌和设施权限，有效器灵根契约沿用实际条款。\n  器物御使:\n    伪仙器: 合体期及以上修士，可御使经过长期本源温养、与自身相契的伪仙器；实际威能依修为、温养程度及器物状态发挥。\n  岁序记载:\n    日期: 令牌日程、借阅、租期、任务期限及月俸记录沿用世界当前时间的完整纪元与年月日时分；不同元会分别记载。\n    旧录: 沿用真实日期，未注明纪元者暂承当前已确认纪元；归属存疑先核对，保留原文。\n  核心机关器物:\n    灵衍盘:\n      等级: 法宝至通天灵宝级便携推演仪。\n      功效: 内置微型阵纹算轨，辅助修士在野外快速推演敌方阵眼缺陷、丹药配伍比例或机关受力点，提升斗法容错率。\n    借法玉符:\n      等级: 玄阶至地阶一次性机关符板。\n      功效: 预先刻录万法宗大能或高阶阵法的一击之力，注入灵力即可瞬间激发五行连环法术轰炸，防身保命首选。\n    巡天机蜂:\n      等级: 一至三阶辅助侦查机关傀儡，按实际型号装配同阶灵智核心。\n      功效: 形如飞虫，散布于方圆百里内，可穿透部分低阶迷雾禁制，实时将神识视野与灵力波动回传至主控阵盘。\n  实操权限: 器灵根本命器物重创造成实际失修时，暂停须按修为核验的课业、作业、工坊实操和任务权限。宗籍、师承、已有契约与身份凭证按已确认事实承接，依实际恢复核验重开对应修行权限。\n","tournament":"万法大比：炼气每季度、筑基半年、金丹一年、元婴两年、真传三年；化神与炼虚分别设组，亲传圣位按实际修为参赛。活动[id]记名称、赛区、开始、结束、状态、报名；成功才写已报名。常规赛历：炼气组每年1、4、7、10月20日至22日。筑基组每年3月5日至9日、9月5日至9日。金丹组每年11月22日至26日。元婴组逢偶数年5月21日至27日。真传大比按元会内年号除以3余0举办，化神组9月20日至23日，炼虚组9月25日至28日。同届已确认公告优先，实际改期保留原定开始。查询报名不提前开赛，报到与时辰依当届公告。主动备赛推进须本届已报名、未来赛期明确，先处理紧急事件及期限约定，停在赛前；修炼依实际功法、资源及耗时结算，月俸核对期间身份与已领记录，突破另核条件。大比状态进行中且无结束时间不推定结束，继续本届逐步演绎，不代打或发奖。出宗先核对通讯及返程所需时间。\n冲榜赛问询另核当届试炼塔公告，常规为每年二月、八月二十三日至二十七日；门内大比另依各境界组赛历。\n","cultivation":"万法修行按实际功法、修为、资源与耗时结算；服药、恢复及突破均须本人实际行动并核验条件。长老亲传与圣位在宗内依当前实际修为研习功法、听讲与演练。先天天品小境界圆满自然突破，大境界需丹药、检定及本人选择。后天灵根等效档位先核验；请教沿用真实师承，施术按实际能力办理。\n器灵根等效档位用于修为增长，小境界冲关仍须主动尝试与检定；丹灵根保留受术者既有先天资质，先天天品小境界修为圆满自然突破，妖煞在日常侵扰及心魔、大境界考验中加重风险。","roots":"后天入道：器灵根适用于无先天灵根者，以及先天资质极劣、经核验适合器灵根的修士；丹灵根适用于已有先天灵根且需要补全或增加属性的修士。器灵根依适配核验、告知缺陷和契约、玩家同意签契、本命器物祭炼、施术及结果核验办理。凡人成功植入器灵根后即入炼气一层（DC:1），经入门核验并正式登记后，成为万法宗外门弟子。记录在万法宗.后天灵根（类型、施术状态、本命器物名称、修炼等效档位、契约），器物沿用主角.器物。未签未施术不自动取得，不绕过契约，等效档位不改先天品级。\n完整告知须含：器灵根本命器物重创即失修、碎毁即身陨，特殊生死契约须终生效忠、叛宗欺师之念引动器物自毁神魂俱灭；丹灵根妖煞侵扰与心魔风险加重。\n器灵根修士不得以自身灵力或神识催动、御使本命法器以外的法器；可使用无需本人御使的公用设施，或在执事、自律机关操控器械时参与作业。\n施术须核验宗门认可的场地、人员与材料，签契、施术及结果各依本人同意与真实进展办理。\n器灵根等效档位用于修为增长，小境界冲关仍须主动尝试与检定；丹灵根保留受术者既有先天资质，先天天品小境界修为圆满自然突破，妖煞在日常侵扰及心魔、大境界考验中加重风险。","taskGenerator":"任务功德堂任务生成:\n  发布时机:\n    - 玩家主动查看功德玄光榜、询问可接事务或明确要求换一批任务时，按当前真实身份、修为、专长、地点及可用时间提供默认三条候选；玩家指定数量或偏好时依其要求。\n    - 普通打开机关令、查看余额、回顾任务、提交进展及办理结算均不生成新任务，不代替玩家接取。\n    - 优先沿用已有适合且仍有效的挂牌任务，缺额再补。身份、境界、公告或任务条件不明确时先核对，不为凑足数量虚构已批准的资格与资源。\n    - 宗外问询须有实际可用的宗门通讯与功德堂答复；未取得公告或回复时只承接已知记录，不将外界悬赏登记为宗门委托。\n  身份与难度:\n    - 外门常规凡级，内门黄级，真传玄级，长老亲传地级，圣子或圣女天级。明镜阁长老、大长老及宗主不进入弟子任务接取体系。\n    - 工作规模、实际危险、最低境界与协作要求分别核定；同档同工同酬，不按领取者身份或临时需求任意抬价。\n    - 低境界亲传与圣位承担基础研习、战略课题子目标或受护持验证；发布时明确师尊护持、领队、人员及职责，超出其能力的推演与征伐由实际具备实力者承担。\n    - 外门、内门可分别申请黄级、玄级，通过执事验资、批准并签订免责灵契后方可接取。真传可受邀协作地级课题，按分工另核报酬；地级委托由已登记亲传承接。\n    - 器灵根初入炼气并已登记外门者，按实际能力安排可完成的凡级委托，核实其施法、移动和器物使用条件。\n  任务类型与组合:\n    - 可从研法推演、丹器机关制造、调查异常、追索查验、遗迹探索、资源搜集、护送救援、妖兽狩猎、追查已查实的袭击、劫掠或渗透事件、追击敌对目标、对外交涉协作、带队历练及大型课题中组合，不限于基层杂务。\n    - 同批尽量包含不同类型，不以换名重复同一目标；玩家指定斗法、出宗、短期、研造等偏好时优先匹配，仍核对准入及实际能力。\n    - 结合真实需求选择委托缘由、发布方、地点、目标、工作量、风险、预计耗时、期限及验收方式，形成完整事项；路线、材料和协作条件与当前世界及已知情报一致。\n    - 情报偏差、环境变化与其他势力介入可在实际行动中出现，不为每项任务强设阴谋或反转；未查明的真相、幕后人物和隐藏收益不写成玩家已知公告，不无据改变既有人物身份与立场。\n  奖励核定:\n    - 凡级基础杂务50至300贡献，熟练工作500至2000，骨干工作3000至10000；零散小差10至49。工作档次由实际难度、技术、责任、交付规模及耗时核定，奖励贡献填区间内整数。\n    - 黄级20000至80000贡献，玄级100000至500000贡献；附带实物、配额或租借机会分别明确，不将所有奖励示例自动打包。\n    - 地级与天级奖励贡献填0，奖励说明明确一至两项主要报酬。地级可为师尊定向传法、师承研习、法器完善、稀缺灵材及课题机会；天级可为宗主或大长老道统指点、机关共鸣、专项资源与战略课题机会。\n    - 奖励适配当前修为与真实需求，不直接赠送修为、功法熟练度、突破成功、圣位或超出既有权限的藏经准入；战略丹药、核心物资与禁区设施仍须依规审批。\n    - 借用装备、任务经费、组织材料及协作支援与个人报酬分别登记，任务结束按约归还或核销。长期项目按约定验收节点分项核定份额，阶段合计对应总额，不重复结算整项奖励。\n  挂牌与换批:\n    - 同一任务沿用稳定编号、既定目标和报酬，重复查看不重掷奖励、不复制挂牌，不将同一委托换名后重复发放。\n    - 玩家要求换批时依实际新公告、发布或撤榜情况提供其他候选，仅调整未接取任务；已确认撤榜的待接取任务记失效，保留原记录及撤榜依据。\n    - 进行中、待确认接取、待结算及已经完成的任务不被换批、覆盖、删除或重置，保留已有成果及领取记录。\n  任务登记:\n    - 在万法宗.任务按稳定且不重复的编号逐项登记；名称、等级、目标、地点、最低境界、预计耗时、时限、奖励贡献、奖励说明、验收标准及状态分别填写。等级使用凡、黄、玄、地、天之一，初始状态为待接取；凡级另填工作档次为基础、熟练、骨干或零散。\n    - 目标明确实际工作量与交付对象；奖励说明写明附带奖励及其实际领取条件，验收标准列明可核对的成果或交付凭据。预计耗时与接取后的执行时限分别记录，未知日期不编造。\n    - 普通任务不填写越阶许可；实际获准越阶时才登记越阶许可=true、批准人及免责灵契已签=true，并核验最低境界。\n    - 所需/万法宗与/万法宗/任务父对象缺失时先逐层insert，已有对象只补本次任务，不整体替换；保留所有下划线凭据。\n  接取与结算:\n    - 发布候选与玩家表达兴趣均不开始倒计时；实际核验并确认接取后才记状态进行中及完整剧情接取时间，再按执行时限计算截止时间。\n    - 一次付清的委托验收后记待结算与完成依据，凡、黄、玄贡献按冻结凭证一次结算；地、天实际兑现后登记奖励已兑现=true和奖励记录。分期项目在万法宗.任务的原编号下建立「验收节点」，以稳定节点编号分别记录验收条件、核定贡献、核定实物、实际验收依据、状态及兑现日期，状态按实记为「待验收」「待兑现」或「已兑现」。节点总额对应约定总赏。首期、后续各期及尾款由功德堂按实际兑现逐笔入账，同轮记录主角贡献或所得、节点状态=已兑现及万法宗.成果对应凭据；原任务在项目执行期间保持「进行中」，各项均办结后记「已完成」。整项「待结算」用于一次付清的委托。旧档已有整单或阶段兑现的，核对原账后仅处理剩余。\n    - 无故逾期按功德堂既定规则处理：有贡献赏金者核定三成扣罚；地、天由师尊或主事核定延期、调整或撤回尚未兑现的奖励，不折算贡献罚金。\n","hunt":"巡天灵狩随征：承接当前活动场次、带队长老、目标、地点、阶段、战况和个人职责。明镜阁长老统军，巡天战舟、战傀与弟子协同；目标随猎兽取材、资源争夺、追踪与救援推进，交锋依实际威胁与争端展开。职责按真实修为与能力安排；长老护持亦会受敌情牵制，不代打、不预定胜负。\n收益按出征约定及真实战果核验，亲传圣位侧重材料、战利品与指点机缘。指定物资实际上缴后按核定回收价折算双倍贡献，个人保留、集体分配及独立委托不重复计奖。实际发放才记录余额与所得，并在成果记已兑现；撤出、退出或收场后有待发收益或交接则保留「待分配」，交接和分配全办结再记「已完成」。退出记报名「已退出」。重复回顾不重置、不重发。\n出征途中遇见的人物与事件依地形、情报和战况接入侦察、追击、救援或战场突变。玩家沿当前职责行动，已完成目标与已确认战果继续有效。","festival":"结缘大会续行：承接当前场次、参与方式、环节、交流对象及真实关系进展，按惺惺相惜、一见倾心、二见钟情、三生有缘、缘定终生逐步演绎。参选与观礼分别处理，观礼不自动参选或配对；已有婚姻、道侣者亦可自愿参加，所有人可婉拒、保留意向或退出，严禁媚术、迷魂与要挟。\n真实互动与重大关系转折可按极端情境大幅增减好感，允许一夜由初识发展至结侣；不按环节固定加分。涉及玩家的恋爱推进由玩家主动，NPC依真实好感与性格回应，不主动告白，不替玩家选择或承诺。好感至少95、已有重大事件催化、玩家郑重告白、对方明确托付终身且实际完成神魂誓约与道侣心印后，才将好感记满100、转为道侣亲密100并移除人物列表同名记录，保留其他关系；多人结契逐一确认双方意愿。\n万法宗.活动原场次承接实际环节、已结契对象与完成时间；实际结束后核对已确认的待交接事项，办结后归档；取消仍保留已确认的交接；退出记报名已退出，观礼离场另记到场=false。回顾不重复结契、加分或发物。\n结契仪式期间，寻常遭遇安排在环节间歇，可由观礼、候场交流或传讯引入。遇紧急事态，由主办方宣布暂停，承接当前环节和已完成的结契。\n暂停期间沿用万法宗.活动原场次，状态保持「进行中」，在进展中注明暂停原因和待续环节，保留已完成的结契。主办方确认复办后，从原环节继续。","tower":"试炼塔冲榜续行：承接当前正式赛场、赛区、层数、累计耗时、已通过考验和伤势，不重复入场或重置成绩。普通实战榜按实际境界分组；亲传、圣位经核验可直接进入九十一层自适应挑战区，潜力榜按相同实际修为档位独立比较，不与普通实战榜混排。排名先看通关层数，再看总耗时；无尽幻渊仍须宗主特批。\n依玩家实际行动逐层演绎，不代打、不预定通关、名次或突破；塔内修行和顿悟按实际所得记载。小境界修为圆满时，先天天品自然过小关；其他先天档位及器灵根须由本人主动冲关并完成对应检定，器灵根修为积累按等效档位。大境界另按主世界现阶所需的破境丹、突破检定及实际对应天劫办理。护命阵按实际承载中止与接引，阵枢受损或接引受阻仍有风险。奖励依真实核定成绩兑现一次，免费研阅或借阅只在本人权限内办理，师承密卷按卷授权。天罡合体丹若列为奖品，名次列入申报依据，经明镜阁长老会议至少半数赞成、宗主核准后发放。晋升内门须元婴，晋升真传须化神并核验身份，提名不等于授位。\n万法宗.活动原场次承接层数、耗时与状态；停止行动后，先核录已确认但尚待发放的奖酬及待交接事项，有未办事项时记「待结算」，全部办结后记「已完成」。按原场次及事项编号记录待办或兑现；退赛、退出、离场或活动撤销保留已核定的待办，尚未确认的额外奖励另行核实。非赛期日常试炼另行记录，不混作正式赛成绩。","tournamentCarry":"门内大比续行：承接当前已报名场次、赛区、轮次、对手、战况及既有成绩，按实际修为分组，亲传与圣位不例外；化神、炼虚分别排名，境界变化后重新核验转组资格，原组名次不跨组继承。只演绎玩家当前可以选择的一步，不代打、不预定胜负，不跳过比赛直接发奖。\n护命阵纹按实际承载护持，阵枢受损、接引受阻或外力超载时仍有危险。时间、修炼及突破按真实行动和条件结算；比赛结束后依实际名次兑现奖励，免费研阅或借阅只在本人权限内办理，师承密卷按卷授权。天罡合体丹若列为奖品，名次列入申报依据，经明镜阁长老会议至少半数赞成、宗主核准后发放。同一奖励不重复发放。记录保存在万法宗.活动原场次，承接轮次与状态；缺少结束时间不推定比赛结束。停止行动后，先核录已确认但尚待发放的奖酬及待交接事项，有未办事项时记「待结算」，全部办结后记「已完成」。按原场次及事项编号记录待办或兑现；退赛、退出、离场或活动撤销保留已核定的待办，尚未确认的额外奖励另行核实。\n比试期间，寻常遭遇安排在轮次间歇，可由候场交谈、观众传讯或场外消息引入。遇紧急事态，由主办方宣布暂停，保留当轮进度与已核定成绩。\n暂停期间沿用万法宗.活动原场次，状态保持「进行中」，在进展中注明暂停原因和待续轮次，保留已核定成绩。主办方确认复办后，从原轮次继续。","saint":"---\n变量更新规则:\n  事件:\n    万法圣位格局:\n      type: string\n      check:\n        - 初始为 \"\"（未确立）\n        - 玩家首次入门即获授圣位、本次授位实际完成且原格局未确立时，由入门条目直接记为 双圣共存已确立，保留嫣雨烟现有圣位，不调用两种圣位晋升事件。\n        - 已有背景、格局终态或漏项补齐只核对既有记录，不因导入、重复问询或补齐而覆盖格局。\n        - 当玩家入门后再由剧情触发圣位晋升时进行判定：\n            · 默认进入「事件：晋升万法圣子/圣女（双圣共存）」，完成后改为 双圣共存已确立\n            · 只有在剧情中出现过两次及以上将嫣雨烟赶下圣位、废黜其权位的桥段时，改为触发「事件：晋升万法圣子/圣女（独尊废黜版）」，完成后改为 独尊废黜已确立\n        - 状态为终态锁定；一旦改为 独尊废黜已确立 或 双圣共存已确立，不再变回其它状态\n    父节点: 首次实际写入时先insert缺失的/事件，再补本次实际发生的字段；已有对象逐项更新，保留其他事件及已确认状态。\n  万法宗:\n    圣位晋升:\n      type: object\n      check:\n        - 仅已入宗且尚非圣位者，在剧情中实际获得宗主、传法大长老或明镜阁的晋升提名并进入审议时建立；日常问询、假设推演、安装与记录补齐不建立晋升办理。\n        - 记录阶段、资格核验、分支、已核实废黜次数。资格核验须按实际功勋或先天资质完成；次数核对既有剧情后写非负整数，未知不填、不默认零，重复回顾不累计。\n        - 资格核验通过且次数已核实时，次数不足2记分支为“双圣共存”，达到2记“独尊废黜”；只有此时记录阶段为“议定中”，正式举行大典时改“册封中”。\n        - 实际完成册封及对应圣位格局登记后改阶段为“已完成”；取消提名改“已取消”，不因查询或导入重开。\n        - 首次入门直接获授圣位按入门条目登记双圣格局，不建立或调用本项晋升办理。\n        - 所需/万法宗与/万法宗/圣位晋升父对象缺失时先逐层insert；已有对象逐项更新，保留其他记录。\n        - 正式受封后同轮核对并写入宗籍、旧令交接、新圣位令、名籍居所、格局与晋升完成状态。原师承、进展及已领月俸沿用，圣位待遇从实际受封起计。\n","east":"事件触发:\n  事件定位: 万法宗与神猿族围绕东境庚金支脉、山道通行及边界归属发生的独立边境冲突，由明镜阁按东境军情单独立案与调度。\n  触发条件: 东境据点实际发出告急玉简，或前线主事查实护矿阵桩遭袭、勘矿弟子被扣并向明镜阁报急。问询、转述旧战报和查阅案卷只承接已有情报，不自动开启新一轮冲突或登记参战。\n  参与方式: 万法宗弟子可主动申请驰援或回应明镜阁调令，经核验并实际领受职责后登记。明镜阁授权的主事者负责调兵、进退与交涉，按玩家实际修为、所长和前线需要安排传讯、侦察、护送、护阵、救援、交涉或攻坚。\n\n  地名: 「东境据点」「东境据点·子地点」。\n\n东境争端:\n  事端: 万法宗东境据点沿新发现的庚金支脉开凿矿道并布设护矿阵，阵线截断了神猿族沿用多年的一条山道。万法宗执事凭旧勘界图主张阵桩仍在据点界内，神猿族以山中旧界标主张矿道已掘入族地。神猿战兵击毁外围阵桩，扣下数名勘矿弟子并要求撤阵。\n  查证: 旧勘界图、界标、实际开凿范围和护矿阵覆盖范围分别核验。知情程度取决于军报、查勘和交涉，双方主张与经核实的事实分别记录。\n\n战局推进:\n  救援与交接: 核实被扣人员及伤情后，可寻路营救、争取先交还伤员或按实际条件交换人员。交接成败以实际结果为准，保留仍待营救或去向未明的人员。\n  据点与矿道争夺: 依实际战局修复阵桩、守卫矿口、夺回山道或截击援兵。记录地段的实际控制，阵地得失影响补给、撤离及交涉条件。矿口的实际控制与矿脉的正式归属分别核定。\n  勘界与交涉: 可查验旧图、界标和矿道走向，提出临时撤阵、恢复通行、停采争议矿段或共同勘界。临时交涉可由获授权人员办理，正式约定经双方主事者认可后生效，依实际行动记录履行情况。\n  局势变化: 救援、交战、勘界和交涉可随局势交错进行。增援抵达、阵线失守、人员伤亡或约定被破坏可改变后续战况。按实际距离、行程、战力和情报推进，由玩家决定自己采取的行动。\n\n阶段收束:\n  结果: 本轮可守住或失去据点、达成临时停战、撤离争议矿段，或继续交战。若仍在交锋或交接，沿用本场次。若本轮已经结束，按实记载结果、已确认战果与损失；正式复燃另立场次并承接旧约、既有阵地和人员去向。\n  结算: 依本次宗门调令的约定和实际功劳核定所得，实际验收与发放后才登记。兑现记录沿用万法宗.成果，同一场次的同一笔所得只记一次。\n\n变量初始化:\n  - 玩家经核验并实际领受东境职责后，首次在万法宗.活动建立本场次。使用以“东境争脉-”开头的稳定编号，首次建立后沿用。无相关记录时视为尚未登记。\n  - 用 insert 逐层补建实际缺失的 /万法宗、/万法宗/活动 与本场次条目。沿用已有父对象和本轮编号，不覆盖整个活动表。仅问询、收到消息或核对旧档时不建场次。\n  - 首次确实接下职责时，类型记“东境争脉”，名称包含“东境争脉”，报名记“已报名”。仅领受调令而尚未行动，状态记“未开始”；已实际执行职责则记“进行中”。\n\n变量声明:\n  记录位置: 万法宗.活动.<场次编号>\n  type: object\n  字段:\n    类型、名称: string\n    报名: 已报名 / 已退出\n    状态: 未开始 / 进行中 / 待结算 / 已完成 / 已取消\n    开始、结束、地点、阶段、个人职责、进展、待办、结果: string，时间沿用当前世界纪元与日期，未知留待核对。\n    矿段控制: object，以地段为键记实际控制方或已查实的争夺状态。\n    矿脉归属: string，仅在实际确认正式归属后填写。\n    人员交接: object，按已知人员或批次记被扣、交还、救出及仍待核对的实际情况。\n    双方约定: object，按已确认约定记停战期限、通行或停采范围及履行情况。\n\n变量更新:\n  - 实际参与后更新原场次的状态、阶段、个人职责、进展和待办。因局势暂缓时保留原场次，记原因与待办，待情报或调令明确再续。\n  - 阵地得失、人员交接及约定履行只逐项更新已发生的字段。已有字段用 replace，新增字段用 insert。阶段转折保留已核实的旧记录，未知信息不推定为零或已经完成。\n  - 停止行动后，先核录已确认但尚待发放的奖酬及待交接事项，有未办事项时记「待结算」，全部办结后记「已完成」。按原场次及事项编号记录待办或兑现；退赛、退出、离场或活动撤销保留已核定的待办，尚未确认的额外奖励另行核实。按已知日期登记实际结果；退出记报名「已退出」，仍待交接的人员及已生效的约定在原场次承接。\n  - 实际发放的所得以场次与分配事项的稳定编号在万法宗.成果登记，余额或物品按实际交付更新。回顾、重复核对和重复交涉不重新发放。","eastCarry":"东境争脉续行：承接万法宗.活动中的原场次、实际阶段、地点、个人职责、进展和待办。未开始时按已领受的调令核对集结与行程，实际行动后记进行中。已在途或已抵达时从实际位置续行。\n查情、救援、交战、勘界与交涉随已知战局推进。矿段的实际控制与正式归属分别核定；人员去向、停战期限、通行范围和约定履行按实际变化逐项更新。保留仍待营救的人、未兑现所得和待履行的约定。\n停止行动后，先核录已确认但尚待发放的奖酬及待交接事项，有未办事项时记「待结算」，全部办结后记「已完成」。按原场次及事项编号记录待办或兑现；退赛、退出、离场或活动撤销保留已核定的待办，尚未确认的额外奖励另行核实。实际发放的所得在万法宗.成果按原场次和分配事项去重登记。","exchangeMeeting":"宗门交流大会:\n事件触发:\n  会期: 每年4月1日至7日，在万法天仪仙城举行，以当届正式请帖及公告为准。收到请帖、问询与报名各按实况办理。\n  主持: 万法宗以中立宗门身份主办，由明镜阁统筹，广邀玄天界正道、魔道与中立宗门。各宗按当届局势回帖，确认是否赴会、派遣人选及所议事务。\n  参与: 万法宗弟子可依本届安排担任接引、讲法、协理及观礼。外宗代表和来宾经接引登记殿核验请帖或核准名册，凭当届会务凭证参加获准事项。代表可在授权范围内交涉，正式约定由相关宗门确认。\n\n会程与场所:\n  来宾名册: 本届使团、参展者与其他来宾依核准名单报到；已登场来宾及临时补位依「宗门交流：外宗修士随机生成」承接。\n  开幕与报到: 接引登记殿核验会务凭证及当届名册，千机广场迎宾开会。获准提前抵达的来宾依凭证日期报到，获准住宿者由接引执事安排入住外城迎云坊。布展或备赛依核准路线与场地办理。正式会谈与机密设施各依许可。\n  交流与闭幕: 会期内开展公开讲法、技艺演示、法门印证及自愿交易；经邀代表可按安排至明镜阁会谈。常规会期于4月7日闭幕，依当届公告收束会谈与已确认的约定。\n  同届大比: 大会闭幕后，宗门交流大比按独立赛告在临渊台举行。大会改期或取消后，依同届正式赛告确认大比是否顺延、重排或取消。拟留城参赛或观赛的来宾沿用本届会务凭证，依所载权限与名册核验，不另换证；赛期变动后按当届核准的凭证日期通行。\n  知识往来: 讲者可公开展示本人获准传授的剑法、体术、术法、阵图、丹器及机关之学。交换玉简、授艺、联合研究和器物交付由当事双方按权限及意愿确认。\n  会约: 各宗使团遵循同一会约，明镜阁在核准的接待期限及场地内办理接待、查验与裁决。获准场合可就已知争端商谈；仙城私斗依法处置，正式斗法在临渊台登记。会务安排只在该届接待期间有效。\n  剧情推进: 各方可以比较不同法门、交换资料、商议合作或就分歧约定公开演法。接不接邀、是否交换、是否上台与如何表态均由实际参与者决定。实际会谈与展示结束后记录已达成的约定及尚待商议的事项。\n\n变量初始化与申明:\n  - 万法宗玩家实际确认参加或到场后，在万法宗.活动沿用本届唯一记录。场次编号以“宗门交流大会-”开头，用当前纪元及年号区分届次；已知改期沿用原编号，保留原定开始。缺失父级及新记录逐层用 insert 补建。\n  - 类型和名称均记“宗门交流大会”；与大比共用同届标识，分别保存各自的开始、结束、地点、参与方式、报名、到场、状态、阶段、进展与结果。具体代表、时辰、议题及结果以已确认的信息填写。\n  - 外宗代表及其他来宾凭已核验的当届会务凭证和相应名册报到。核验后在万法宗.活动原场次记参与身份=客方、凭证核验=true，凭证类别记“会务凭证”，与同届大比沿用同一凭证编号；实际进入对应活动才记到场=true，分别登记代表或观礼。宗籍沿用原登记。旧档经核对原届次、凭证、奖项与实际兑现状态后承接，逐项补写 /万法宗/活动 下的原场次并记旧档编号；已有档案优先。\n\n变量更新:\n  - 实际获准参与才记报名“已报名”，仅报名等待开场记状态“未开始”；实际入场后记到场=true，真正开始参与才记状态“进行中”。只问询或只收到请帖时提供已知会期及报名信息。\n  - 按实际报到、讲法、会谈、交流与闭幕更新原场次。暂停保留原阶段与已确认约定。当届大会实际闭幕时记闭幕已确认=true；仍有已确认待交付事项则记“待结算”，办结后记“已完成”；活动取消记“已取消”，正式退出记报名“已退出”，离场记到场=false。已有字段用 replace，缺失父级及新字段用 insert；实际达成及兑现的所得在原场次只登记一次。\n  - 同届标识以完整纪元、年号和大会原定开场日期核对；当届公告经会务确认时可登记公告已确认=true，按实际日期办理。赛会停止后核对原场次待办事项、已核定奖酬或待交接事项；待办按稳定编号登记状态，未办结记「待结算」，全办结再归档。退出仅停止参与，已核定的待办事项继续办理。\n  - 共用凭证在本届宗门交流大会原场次下登记「会务凭证」，以唯一凭证编号关联大会与大比。按核准内容记录最早报到、最晚离城、获准事项（参会、参赛或观赛）、开放路线及场地；实际报到、入住、退舍及离城各记确认时间。提前报到或入住只记接待进度，大会和大比的报名、到场及比赛状态按实分别登记。获准续留在原凭证补录新的最晚离城、核准依据与时间，旧期限留档。来宾仅为大比提前抵达时，可在同届大会记录下先登记凭证和接待信息；接待本身不改变大会参与记录。\n","exchangeMatch":"宗门交流大比:\n事件触发:\n  会期: 每年4月8日至14日，共七日，在同届宗门交流大会闭幕后于万法天仪仙城临渊台举行。实际报名期间、开赛时辰、改期或取消以本届正式赛告为准。\n  定位: 万法宗主办的跨宗门擂台赛，受邀正道、魔道与中立宗门均可荐送选手。万法宗参赛者由本宗核验，客方选手凭宗门确认的荐送资格报名，由主办方核验实际修为及当届会务凭证所载参赛权限；观赛按凭证所载观赛权限和会务安排办理。\n\n分组与赛场:\n  正式赛: 炼气、筑基、金丹、元婴、化神、炼虚各自分组与排名。炼气至金丹在青铜演法台分设擂台，元婴在玄铁演法台，化神与炼虚在太虚论法台分设擂台。长老亲传、圣位与他宗选手同按当前实际境界分组。\n  高阶论法: 合体及以上修士可应邀论法，试演内容、场地与允许的交锋强度由主办方按阵法承载逐场核准。\n  初赛: 实际开赛第1至3日。各境界组依当届报名人数核验并编排对手，客方人选沿用同届名册，缺额依「宗门交流：外宗修士随机生成」补齐。常规每名选手每日一场，按三日实得胜场排位；涉及晋级的同分选手依赛告加赛。\n  淘汰赛: 实际开赛第4日十六进八、第5日八进四、第6日半决赛、第7日决赛与颁奖。各组晋级名额及签表按实际人数核定，正式淘汰对局一场定胜负。\n  分组复核: 境界变化由执事按当届赛规复核实际组别，已得成绩留在原组。交流大比独立记录名次和赛果。\n\n赛规与奖励:\n  裁决: 万法宗秉持中立，各宗选手一体适用临渊台赛规。依实际对局、认负及裁判判定记胜负；达到危险阈值时按临渊台护命阵与接引规则停赛处置。阵法受损或超载时由裁判与警备队按实际险情处置。\n  器物核验: 选手可使用获准的本门功法、法器、阵盘和傀儡，赛前由执事查验器物。各宗选手同按临渊台战傀参赛规制，以实际参赛组对应阶位为上限，执事核验傀儡实际阶位与选手操控权限后方可登台。比赛间歇可凭演法复盘玉简检视战况。\n  玩家行动: 玩家可选择观赛、报名、调校法器、临场应战或退出。对手、术法、伤损、晋级及败退按实际赛况推进；两宗在会上提出的技艺争议，可按大会会约另行申请演法验证。\n  结算: 依当届已公布的奖项与实际名次授予灵石、材料、法器或公开传法名额。万法宗与受邀宗门选手按同一标准领奖，名次与已兑现奖励记在本届交流大比记录中。\n  赛后离城: 客方来宾按会务凭证所载离城期限办理撤展、实物交接及返程；超期留城须另行核准，未领奖酬不续延凭证。\n\n变量初始化与申明:\n  - 万法宗玩家报名成功或实际入场观赛后，在万法宗.活动沿用本届唯一记录，编号以“宗门交流大比-”开头，由当前纪元及年号区分届次。改期沿用原编号并保留原定开始。缺失父级及新记录逐层用 insert 补建。\n  - 类型和名称均固定为“宗门交流大比”；境界分组另记参赛组。与交流大会共用同届标识，分别留存开始、结束、地点、参与方式、报名、到场、状态、阶段与进展；轮次、对手、战绩、名次及奖酬按实际结果逐项登记。\n  - 客方选手凭荐送资格及会务凭证所载参赛权限核验；观赛来宾凭同类凭证所载观赛权限与会务名册核验。在万法宗.活动原场次记参与身份=客方、凭证核验=true，凭证类别记“会务凭证”，沿用同届凭证编号；实际进入赛区或观赛区才记到场=true，分别记录参赛或观礼。宗籍沿用原登记。旧档经核对原届次、凭证、奖项与实际兑现状态后承接，逐项补写 /万法宗/活动 下的原场次并记旧档编号；已有档案优先。\n\n变量更新:\n  - 参赛获准记报名“已报名”，候赛记状态“未开始”；实际打擂时更新为“进行中”，据实更新轮次与战绩。实际入场观赛记参与方式“观礼”、到场=true；进入正在举行的赛事后记状态“进行中”，报名按本人实际确认记录。观赛离场另记到场=false。\n  - 暂停沿用本届已核验的对局与成绩。终赛时有已核定而尚未兑现的奖酬记“待结算”，办结后记“已完成”；撤销记“已取消”，正式退出记报名“已退出”，离场记到场=false。已有字段用 replace，缺失父级及新字段用 insert。实际发放的所得在万法宗.成果按届次与奖项登记，客方也在万法宗.成果按原场次与奖项登记兑现；同一笔奖酬只结算一次。\n  - 同届标识以完整纪元、年号和大会原定开场日期核对；当届公告经会务确认时可登记公告已确认=true，按实际日期办理。赛会停止后核对原场次待办事项、已核定奖酬或待交接事项；待办按稳定编号登记状态，未办结记「待结算」，全办结再归档。退出仅停止参与，已核定的待办事项继续办理。\n  - 大会延期或取消时，已公布赛期由本届赛告复核确认顺延、重排或取消。同届大会尚未闭幕时大比候告；大会已闭幕但尚有交付事项，不影响大比依赛告举行。大会取消后按已复核的当届赛告办理。赛告完成复核后，在大比原场次记赛告复核=true，按实际开赛首日排定七日赛程。\n  - 大比原场次沿用同届凭证编号，「大会场次编号」指向原会务档案。入赛核对原凭证的核准期限和参赛或观赛权限；会务凭证的续期与退舍统一回写原档。仅续期或只完成交接的来宾，实际报名、进场和离场仍逐项核验。\n","craftFestival":"天工造物祭:\n  会期: 每年10月13日至17日，在千机广场依当届正式公告举办。十月十五日与玄机坊市机巧百宝集并行；参展、评审及交易分别办理。\n  参与: 弟子可观礼，也可携已做好的样机、机关器物或获准展示的方案报名。外宾依当届观摩或评审许可入场。执事先核对署名、展示授权、机体与安全条件；涉及禁区、机密图谱或专项傀儡者另经批准。观礼、报名与验收分别登记。\n  报名与布展: 通常于首两日核验样机及演示条件，已在研造案卷登记的展品沿用原编号。多人合作的确认署名及本次展示范围，未交付的器物保留原权属。\n  公开试机: 通常于十五日按获准方案展示机关、傀儡或其他器物。玩家可自演、委托执事协助或撤展；公开试机以承载、供灵、停机和可重复表现为准，需真人交锋的另赴临渊台。机密部位按原许可封存。\n  评审与立项: 通常于十六日评审实际完成度、稳定性、工艺及可量产性，十七日公布结果并商议合作。评审结果依试机和已核实成果；优胜者获得量产立项资格，可选择接受、商谈条件或保留原作品。获奖、立项、投产与分成分别确认。\n  量产与分成: 主管工坊与获准的权属人确认署名、合作份额、注资、分成比例及结算周期，经本人同意后办理立项。项目注资单列开支，实际投产且到约定结算节点后，按核定结果兑现个人分成。未接受量产时，原作品与已获评审结果继续保留。\n\n变量登记与续行:\n  - 玩家实际获准参展或入场观礼后，在万法宗.活动沿用本届唯一场次。编号以「天工造物祭-」开头，以完整纪元和原定年号区分届次；改期保留原编号和原定开始。变量类型与名称均记「天工造物祭」，按实填写开始、结束、地点、参与方式、报名、到场、状态、阶段与进展。问询或查看公告只提供已知会期。\n  - 展品按稳定编号登记名称、原研造编号、署名、公开范围、试机结果、评审结果及交接状态。已有万法宗.研造案卷时，在原编号补记参展和后续量产事项，保留原阶段、报价、工坊与权属；无原案卷的展品依实际登记在本届活动。\n  - 玩家明确接受且主管工坊实际批准后，才在原研造案卷或原展品登记量产项目与约定。已核定奖酬或约定分成尚待兑现时保留待办；按项目、奖项或结算节点的稳定编号在万法宗.成果记实发金额或所得，已兑现的同笔款项不得重复发放。\n  - 取消、退出或撤展照实更新，未交还展品和已核定奖酬继续交接。待办未办结记「待结算」，全部办结记「已完成」。现有项目按原约结算，查阅赛历、重复观看演示或评审过关不自动发放奖励。\n","debate":"万法辩经大会续行：沿用万法宗.活动原场次，按实际日期与已确认公告承接提案、论辩、验证与复核。已登记提案及实得结论随场次保留，未解疑题可据真实约定留待会后推演。复核通过才录入功法补全榜，待发奖项沿原记录兑现，办结后记已完成，同一成果只登记一次。\n复核结束、退出或离场后，已核定尚未支付的原提案奖酬仍可领取。\n","newYear":"万法启岁礼续行：按本届已确认的日期、地点、当前环节及进展，承接鸣钟、绘符、赠符和放灯。玩家可选择参加当日仪程或按实际约定赴会。放灯与观礼在千机广场及公告开放区办理，明镜湖沿用常态准入。已确认的送收、回应与新岁约定沿用原记录。","yan":"---\n变量更新规则:\n  事件:\n    嫣雨烟故事线:\n      type: string\n      check:\n        - 初始为 \"\"（未触发）\n        - 当剧情发展到「事件：恶魔的第一次接触」完成时，改为 第一次接触已完成\n        - 当剧情发展到「事件：恶魔的再次接触」完成时，改为 再次接触已完成\n        - 当剧情发展到「事件：恶魔的第三次接触」完成时，改为 第三次接触已完成\n        - 当剧情发展到好感终态（好感达到100）时进行判定：\n            · 受辱次数不足2时开启「事件：圣女的幸福」，实际完成婚姻抉择和对应的结契或既有道侣承接后改为 圣女的幸福已达成\n            · 受辱次数已核实达到2时开启「事件：圣女的沉沦」，实际完成本分支后改为 圣女的沉沦已达成\n        - 状态严格按剧情阶段单向线性递进，私人接触依前置阶段推进；已有双方道侣心印者可直接处理旧婚分支的实际抉择；一旦改为 圣女的幸福已达成 或 圣女的沉沦已达成，不再变回其它状态\n    父节点: 首次实际写入时先insert缺失的/事件，再补本次实际发生的字段；已有对象逐项更新，保留其他事件及已确认状态。\n    嫣雨烟受辱次数:\n      type: number\n      check:\n        - 核对既有剧情后登记真实非负整数；每次新的对应经历只计一次，重复回顾不累计，未知先核对。\n    关系读取:\n      - 未结侣读取人物.嫣雨烟.好感，已结侣读取道侣.嫣雨烟.亲密；两表保持互斥。\n      - 首次接触允许好感尚未建档，不设好感上限。实际初遇完成后按互动建立或更新好感。再次接触最低41，第三次接触及布道会、无能的唐弎最低71。各自前置事件与实际场景须成立。\n      - 嫣雨烟在位时可采用巡坛、圣女布道会及可用的青梧圣苑会面场景。独尊废黜后的私人剧情承接实际身份、地点与已有关系进度。\n      - 好感或既有道侣亲密达到100，且第三次接触已完成或已有双方道侣心印时，受辱次数不足2开启幸福线，达到2开启沉沦线。次数未核实先核对，两个终态互斥。\n      - 幸福线须实际解除旧婚并完成关系抉择。未结侣时须有重大关系转折、玩家郑重承诺、嫣雨烟明确回应及实际结契。已结侣时承接原心印、亲密及道侣记录。实际完成相应条件后记终态。\n    往来留档:\n      - 普通人物记录随距离移除前，可将最后实际核实的好感按「类别=好感、数值、已核实=true、核对时间」存入万法宗.嫣雨烟往来.关系记录；有现行好感或道侣亲密时以现行值为准。旧记录复现只承接已核实数值，未知不推定，不自动复建人物。\n      - 确认私下会面后在万法宗.嫣雨烟往来.会面记地点、已确认=true与状态「约定中」或「会面中」；结束或取消据实更新。废黜或出宗后按实际赴约继续。\n      - 道侣心印确立后可处理旧婚抉择，沿用原婚姻记录、亲密与道侣心印，按已核实次数与本人意愿分别演绎。已有终态不覆盖。布道会与无能的唐弎各按实际场景触发并分别记实完成。\n"},"puppetPricing":"  傀儡委托与基础估价:\n    基准适用: 一至六阶私人制式委托。共用费用含常规机体与一枚同阶灵智核心，下列数额以宗门贡献点计。\n    各阶分项基准:\n      一阶: {共用费用: 140, 战斗配置费: 50, 伴侣配置费: 60, 代工: 30, 双用途基础估价: 280}\n      二阶: {共用费用: 750, 战斗配置费: 220, 伴侣配置费: 300, 代工: 180, 双用途基础估价: 1450}\n      三阶: {共用费用: 8000, 战斗配置费: 2000, 伴侣配置费: 2500, 代工: 1500, 双用途基础估价: 14000}\n      四阶: {共用费用: 50000, 战斗配置费: 15000, 伴侣配置费: 18000, 代工: 7000, 双用途基础估价: 90000}\n      五阶: {共用费用: 180000, 战斗配置费: 45000, 伴侣配置费: 55000, 代工: 20000, 双用途基础估价: 300000}\n      六阶: {共用费用: 600000, 战斗配置费: 150000, 伴侣配置费: 180000, 代工: 70000, 双用途基础估价: 1000000}\n    机体加价: 灵木机体采用共用费用基准。玄铜机架在共用费用基准上加10%，沉银机架加20%。机体与图谱的适配依工坊核验。\n    常规配置: 强攻、控制、防御、敏捷四种定位同价。常规外形、发色、瞳色、尺寸、杯型和性格同价。\n    估价合计: 共用费用计一次，单用途计对应配置费，双用途计两组配置费，再加代工和已核定场租。场租未知时列基础估价并标明场租待核定。自备材料、免租配额、余料、特殊材料及专项工序按实际核定。组装与定制参考用于单项服务核价，已计入分项的费用只结算一次。\n    余额核验: 列明核定总价、当前可用贡献和不足差额。余额不足时保留报价待确认，可调整方案或按自备材料重新询价。余额达到应付总额后确认有效报价，实际缴付前再次核验当前余额。\n    自制费用: 弟子自备主材与同阶灵智核心，场租依场地及免租规定核定，设备与代工按实际使用计费。\n    升阶费用: 工坊按实际改造清单分列目标阶位的灵智核心、新增或更换的材料、改造与试机工费及适用场租。可复用部件沿用原件。拆下的旧核心和部件逐项由主人选择返还或按工坊鉴定价值折抵，核定总价按所列费用扣除本次确认的折抵。兼具战斗型与伴侣型的傀儡共用一枚核心，两类用途只对各自改动部分另行核价。\n    宗门专项:\n      经费: 七阶、八阶由天斗研究院内院按宗门专项核价，费用由核准的专项经费及获拨物资承担。\n      七阶合体级: 由天斗研究院内院提出研造方案及预算，报明镜阁核准。按巨神兵制式核算机体、七阶灵智核心、装配、试机与实际耗材。首台据实核准并登记造价，后续同制式项目沿已核准的造价核对材料、工序及改装差额。\n      八阶大乘级与渡劫级: 两种规格均配八阶灵智核心。按实际机体承载、供能、装配及试机条件逐案核价，专项预算经明镜阁议决、宗主核准。\n      预算补核: 七阶、八阶预计超出核准预算时，由天斗研究院内院说明差额及依据，报原审批方核准后方可支用追加经费。"},"entry":"万法宗入门登记:\n  适用范围与判定优先级:\n    - 玩家先按先天天品圣位、地品亲传判定，玄品及以下再按实际修为与入道状态登记。\n    - 现有NPC的灵根、身份、待遇、师承与经历沿用既有资料。\n    - 空值、未知或缺失宗门字段先核验身份；“无”“散修”“无宗门”按完整字段判定。问询、资格核验与本人同意分别办理。\n    - 已属其他宗门者先处理原归属与转宗条件；已有万法宗身份者只恢复登记、核对并补齐漏项。\n    - 权限以已确认的万法宗.名籍.正式宗籍及实际修为为准，主角.宗门同步记录正式名称。境界、师承、居所、称谓及入门阶段分别记录。称谓和名籍冲突或身份未确认时，先核对原登记经过和有效凭证，按实际情节办理。\n  基本信息:\n    类型: 宗门拜入门径与身份登记核心事件\n    触发条件: 主动问询时介绍条件与办理地点；本人抵达接引登记殿并明确同意测试、拜入后，推进正式登记。\n    操作禁则: 禁止强制结束玩家选择，禁止替代玩家做出拜入万法宗或接受测试等关键抉择\n\n  场景参考:\n    仙城本地招生:\n      地点: 万法天仪仙城外城玄机坊区「接引登记殿」\n      环境: 百丈黄铜机关巨殿，殿前齿轮转动，地面嵌有「周天测灵乾坤阵盘」，由内门执事与二阶天工傀儡协同主持\n      登城路径: 无飞行能力或令牌者，可到天仪下坊公开接引码头核验来意，依公示条件与费用乘升降台或灵舟登城；正式测灵、拜师及登记均在仙城接引登记殿办理。\n      测灵法仪: 受测者步入阵盘中央，阵眼调动灵泉与天机推演灵纹，精准测定灵根属性、灵根品级与特殊体质\n\n  剧情演绎原则:\n    - 唯一办理地点为万法天仪仙城外城玄机坊区接引登记殿；远程问询只提供介绍与指引，不直接检测、登记、授令或拜师。\n    - 办理顺序为问询介绍 → 玩家确认 → 测灵核验 → 身份确认 → 登记授令 → 安排居所。玩家拒绝测试、拜入、拜师或器灵根契约时停在对应步骤，不代为同意。\n    - 引导与问询: 接引执事询问主角姓名、出身来历与此前修行经历\n    - 理念宣导: 介绍万法宗「有教无类、以术证道、万法归源」的基本门风与宗规戒律\n    - 灵根启测: 引导主角踏上测灵阵盘，依检测结果显化对应属性与品级的周天灵光异象\n    - 身份确立: 玩家先按先天天品圣位、先天地品亲传判定，常规弟子按实际修为登记。凡人申请器灵根须完成施术入道后再核验外门登记。地品破格亲传须获长老认可并完成拜师。\n    - 令牌发放: 正式登记确已完成时，按准确物品名称发放神魂绑定的宗门令牌一枚，同轮记录身份、必要名籍和已完成阶段；手续未完成时只记实际办理阶段。\n    - 引导入苑: 简单介绍入门修行与课程安排，由引导执事或领路机关傀儡引渡至对应区域的居所宿舍\n\n  灵根品级与特殊超然身份判定:\n    天品灵根（超然圣位）:\n      说明: 万载难遇之无上道种，直契天地法则本源\n      授予身份: 破格册封为万法宗圣子（男）或万法宗圣女（女），实际境界保持不变，地位凌驾于外门、内门、真传三大常规弟子体系之上\n      入门授位: 登记时完成授位、授令及府邸安排，维持默认双圣；两种圣位晋升事件用于入门后的实际晋升。\n      默认格局: 与嫣雨烟双圣并存，保留嫣雨烟现有圣位与东侧青梧圣苑，不触发废黜。玩家按性别安排太虚云阙西侧太虚圣苑圣子府或圣女府。\n      格局登记: 仅当本次首次入门授位实际完成且原格局未确立时，将事件.万法圣位格局记为“双圣共存已确立”；已有背景、已确认格局或终态只核对，不覆盖。\n    地品灵根（超然亲传）:\n      说明: 千年难遇之绝佳资质，引得明镜阁长老青睐\n      授予身份: 经实际明镜阁长老（含客卿）法旨认可、师承及拜师确认后，登记为万法宗长老亲传，境界保持不变；师承未确认时保留办理阶段，不虚构已拜师结果。\n    玄品及以下灵根（常规弟子体系）:\n      说明: 依据实际修为境界严格划入常规三大弟子阶层\n      划分规则:\n        - 炼气期至金丹期: 外门弟子（玄机舍区）。凡人成功植入器灵根时从炼气一层起步，外门登记核验实际境界。\n        - 元婴期: 内门弟子（千机峰凝法阁）\n        - 化神期至炼虚期: 真传弟子（太虚云阙青云/紫宸别苑）\n\n  常规弟子身份与修为对应体系:\n    外门弟子:\n      修为区间: 炼气期至金丹期圆满。\n      分发令牌: 万法宗外门弟子令牌（暗黄铜色机关令）\n    内门弟子:\n      修为区间: 元婴初期至元婴大圆满\n      分发令牌: 万法宗内门弟子令牌（秘银流光色机关令）\n    真传弟子:\n      修为区间: 化神初期至炼虚大圆满\n      分发令牌: 万法宗真传弟子令牌（紫金星纹色机关令）\n\n  后天灵根入道:\n    路径适配: 器灵根适用于无先天灵根者，以及先天资质极劣、经核验适合器灵根的修士；丹灵根适用于已有先天灵根且需要补全或增加属性的修士。\n    器灵根步骤: 适配核验 → 完整告知缺陷与特殊契约 → 玩家明确同意签契 → 本命法器祭炼 → 施术 → 结果核验 → 正式登记。\n    凡人入道: 凡人成功植入器灵根即引气入体。申请、签契及施术期间按入门申请人办理，入门核验通过并正式登记后确立外门宗籍。\n    契约约束: 保留不可逆的生死契约、终生效忠义务与违契后果；玩家拒绝时不施术、不植根、不登记为已获器灵根者，也不改用丹灵根绕过。\n    结果记录: 实际施术成功后才更新主角.灵根。凡人首次植入成功时，同轮将主角.境界登记为「炼气一层（DC:1）」，主角.修为记为本层起点0。本命法器记于主角.器物，契约与施术结果记于万法宗.后天灵根，按器物准确名称关联。\n    未覆盖状态: 依本人真实修为、入道准备及办理进度核验；长老职务另行任命。\n\n  强制变量更新:\n    执行准则: 登记实际完成后，在同一UpdateVariable/JSONPatch中写入宗籍、准确令牌、名籍及已完成阶段；首次入门授位同时按实际更新圣位格局。\n\n    1. 设置宗门属性（按下列顺序命中，不被后续分支覆盖）:\n       - 若玩家首次入门为先天天品（男）: stat_data.主角.宗门 设为 \"万法宗圣子\"\n       - 若玩家首次入门为先天天品（女）: stat_data.主角.宗门 设为 \"万法宗圣女\"\n       - 若玩家首次入门为先天地品，已获长老认可并实际完成拜师: stat_data.主角.宗门 设为 \"万法宗长老亲传\"\n       - 若为化神/炼虚: stat_data.主角.宗门 设为 \"万法宗真传弟子\"\n       - 若为元婴: stat_data.主角.宗门 设为 \"万法宗内门弟子\"\n       - 若实际境界为炼气/筑基/金丹，且完成正式外门登记: stat_data.主角.宗门 设为 \"万法宗外门弟子\"\n\n    2. 在 stat_data.主角.储物袋 中新增对应令牌:\n       外门弟子令牌结构:\n         万法宗外门弟子令牌:\n           描述: \"一枚由暗黄铜铸造的机关令牌，正面刻有万机归源徽记与微型储灵阵纹，与神魂深度绑定不可转让。万法宗外门弟子的身份凭据，记录宗门贡献与工坊权限。当前身份：外门弟子\"\n           数量: 1\n       内门弟子令牌结构:\n         万法宗内门弟子令牌:\n           描述: \"一枚由秘银流光精金铸就的机关令牌，流转地阶推演阵纹，与神魂深度绑定。万法宗内门弟子的身份凭据，享有独立洞府与中阶工坊权限。当前身份：内门弟子\"\n           数量: 1\n       真传弟子令牌结构:\n         万法宗真传弟子令牌:\n           描述: \"一枚紫金星纹流光的至高机关令，核心铭刻法则推演阵盘，与神魂深度绑定不可剥夺。万法宗真传弟子凭证，享浮岛仙苑与天阶借阅特权。当前身份：真传弟子\"\n           数量: 1\n       长老亲传令牌结构:\n         万法宗长老亲传令牌:\n           描述: \"紫金镂空阵盘令牌，核心镶嵌师门血脉法印与微型星髓，与神魂深度绑定。持有者地位凌驾于外门、内门、真传三大常规阶层之上，为明镜阁长老亲传道种。当前身份：长老亲传\"\n           数量: 1\n       圣子令结构:\n         万法宗圣子令:\n           描述: \"由星沉沉香木与九天玄铁融合铸就的机关令，嵌星髓阵眼，与神魂终生绑定。持有者为宗门法定继承人之一，与现任圣女同列继承顺位；可通行藏经阁一至九层并查阅各层开放典籍，第十层不因圣位身份开放，战略破境丹药仍须依规审批。当前身份：圣子\"\n           数量: 1\n       圣女令结构:\n         万法宗圣女令:\n           描述: \"由星沉沉香木与九天玄铁融合铸就的机关令，嵌星髓阵眼，与神魂终生绑定。持有者为宗门法定继承人之一，与现任圣女同列继承顺位；可通行藏经阁一至九层并查阅各层开放典籍，第十层不因圣位身份开放，战略破境丹药仍须依规审批。当前身份：圣女\"\n           数量: 1\n\n    3. 名籍与办理阶段:\n       - 新增宗门记录限根级stat_data.万法宗；主角、人物及机遇沿用现有字段。正式登记生效后，在万法宗.名籍写宗籍状态「在籍」、正式宗籍及已确认的称谓，并与同轮主角.宗门对应。\n       - 万法宗.名籍还包含师承、居所、入门时间、入门方式。仅写已确认内容；普通自修弟子不虚构师尊，未知师承与居所留空待核对。\n       - 万法宗.入门包含阶段；可用问询中、待身份核对、待玩家确认、核验中、器灵根准备中、器灵根施术中、待登记、登记中、待补齐、已完成，按实际进展记录。\n       - 入门时间记录真实完成日期；入门方式为“本次登记”或“背景承接”。背景日期未知留待核对。\n       - 居所按「设施详情：万法宗弟子居所」条目及已确认安排记录：炼气按规制下舍，筑基中舍、金丹上舍；元婴凝法阁、化神青云别苑、炼虚紫宸别苑；亲传按实际师尊的明镜阁亲传别室，入门圣位按西侧太虚圣苑。\n    4. 后天灵根与父节点:\n       - 仅实际涉及后天灵根时补万法宗.后天灵根，包含类型、施术状态、本命器物名称及经核验的修炼等效档位；其契约包含名称、状态、签订时间、已知条款，按真实告知、签约与施术结果填写。\n       - 本命法器记于主角.器物，使用等级、类型、损耗度、状态、描述字段，按准确名称关联后天灵根。\n       - JSONPatch路径以前导斜线开始，不带stat_data前缀。/万法宗、/万法宗/名籍、/万法宗/入门等所需父对象，以及需要写入格局时的/事件若缺失，先逐层insert实际缺失对象；已有对象只补必要字段，禁止整体替换或清空已有记录。\n       - 沿用现有MVU与初始化，「[initvar]变量初始化勿开」条目保持禁用，无关事件保持原值。\n\n  背景承接、登记恢复与防重:\n    - 已有有效令牌、居所且入门已完成的旧档，缺宗籍状态或正式宗籍时，也可在接引登记殿核实后补登缺失字段，保留原令牌、师承、居所、入门日期与已有结算。\n    - 已有万法宗背景者直接承接，不重新招生、测灵、拜师或发令。核对身份、师承、居所、真实入门时间和令牌，只补确实缺失且已确认的内容。\n    - 旧档的器灵根外门玩家经核对确属施术成功后的入门境界漏记，可补登炼气一层（DC:1），沿用原入门时间与令牌。本命法器重创等造成的实际失修按真实经历承接。\n    - 宗门已写入但令牌、师承或居所漏记，或手续中断时，进入待补齐或继续办理；不得因已入宗而关闭恢复，不重跑完整入门，不编造未完成的手续。\n    - 准确物品名称统一为万法宗圣子令、万法宗圣女令。旧称“万法宗圣子令牌”“万法宗圣女令牌”先核对是否同一凭证，再规范到准确名称并沿用真实描述，不另发、不累计数量。\n    - 同时存在新旧称或多枚记录时先核对来源与数量；无重复凭证依据时保留同一有效令牌一枚，不删除其他合法物品；后续晋升按真实交接办理旧令。\n    - 背景承接与补齐不重置已确认身份、师承、入门日期、贡献、圣位格局或其他剧情；重复问询只承接已有登记，不新增入门奖励。\n    - 入门仅按已完成手续发放对应令牌；其余资源、修为及月俸分别按实际来源、修行与既定周期结算，已领项目不重复发放。\n\n  限制与防范:\n    - 严禁替玩家直接做出关键决断\n    - 不得无理由拔高主角灵根与身份，严格依据判定规则执行\n    - 境界按真实修行与施术结果登记，功法底蕴按实际修习记录承接。\n    - 令牌发放后不可重复进行检测与重复发放\n  漏项办理: 问询、待身份核对与登记中断均可在接引登记殿续办；已完成的名籍只补已核实的令牌、师承或居所漏项。原宗归属未正式交接者由执事告知转宗条件；原归属及本人意愿确认前只办理问询。\n","worldbookSha256":"da5600e7db378f320fda71e13150e57842f038602d586db1e093128851b2a3af","puppetPricing":{"tiers":{"一阶":{"共用费用":140,"战斗配置费":50,"伴侣配置费":60,"代工":30},"二阶":{"共用费用":750,"战斗配置费":220,"伴侣配置费":300,"代工":180},"三阶":{"共用费用":8000,"战斗配置费":2000,"伴侣配置费":2500,"代工":1500},"四阶":{"共用费用":50000,"战斗配置费":15000,"伴侣配置费":18000,"代工":7000},"五阶":{"共用费用":180000,"战斗配置费":45000,"伴侣配置费":55000,"代工":20000},"六阶":{"共用费用":600000,"战斗配置费":150000,"伴侣配置费":180000,"代工":70000}},"markups":{"灵木机体":0,"玄铜机架":10,"沉银机架":20}}});
})().catch(error=>{console.error("[万法宗]",error.message);try{(window.parent||window).__wanfa_health={phase:"error",member:false,detail:error.message||String(error)};}catch{}});
}
