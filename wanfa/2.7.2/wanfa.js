/* 万法机关令 2.7.2 · 托管运行模块 */
export default function start() {
/* 万法机关令 · 月映天仪。道渊 v5.7.1 / 万法宗拓展 / Tavern Helper。 */
return (async()=>{
'use strict';
// 聊天与 MVU 的宿主访问集中在此。每次操作重新定位可见回复及其分支。
function createWanfaTavern(frame, host) {
  let sharedMvu = null;
  function bindMvu(value) {
    if (value?.getMvuData && value?.replaceMvuData) sharedMvu = value;
  }
  const api = (name) => {
    for (const owner of [frame, frame.TavernHelper, host.TavernHelper])
      if (typeof owner?.[name] === 'function') return owner[name].bind(owner);
    const f = host.TavernHelper?._bind?.['_' + name];
    return typeof f === 'function' ? f.bind(frame) : undefined;
  };
  const hash = (value) => {
    let h = 2166136261;
    for (const ch of String(value)) {
      h ^= ch.codePointAt(0);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36);
  };
  const context = () => {
    const ctx = (frame.SillyTavern || host.SillyTavern)?.getContext?.();
    return {
      ctx,
      key: String(
        ctx?.getCurrentChatId?.() ?? ctx?.chatId ?? ctx?.characters?.[ctx?.characterId]?.chat ?? ''
      ),
    };
  };
  const M = () => sharedMvu || frame.Mvu || host.Mvu;
  function nativeMode() {
    return (context().ctx?.extensionSettings || host.SillyTavern?.extensionSettings)?.mvu_settings?.更新方式;
  }
  function read() {
    const ctx = context();
    if (!ctx.key || !api('getChatMessages')) return null;
    const messages = api('getChatMessages')('0-{{lastMessageId}}', { hide_state: 'all' });
    if (!Array.isArray(messages)) return null;
    const last = [...messages].reverse().find((m) => m.role === 'assistant' && !m.is_hidden);
    if (!last) return null;
    const full = api('getChatMessages')(last.message_id, { include_swipes: true })?.[0] || last;
    const data = M()?.getMvuData?.({ type: 'message', message_id: last.message_id });
    return {
      ctx,
      messages,
      last,
      data: data?.stat_data?.主角 ? data : null,
      fingerprint: ctx.key + '|' + last.message_id + '|' + (full.swipe_id ?? '') + '|' + hash(last.message),
    };
  }
  async function changeTitle(scope, replaceTitle) {
    const update = api('updateVariablesWith');
    if (update) await update(replaceTitle, scope);
    else await M().replaceMvuData(replaceTitle(M().getMvuData(scope)), scope);
  }
  // 写入后复读同一条消息。分支已切换时不能向新分支回滚。
  async function commit(fresh, before, after, health) {
    if (read()?.fingerprint !== fresh.fingerprint) throw new Error('聊天或回复分支已切换，本次操作未写入。');
    const scope = { type: 'message', message_id: fresh.last.message_id };
    await M().replaceMvuData(after, scope);
    const saved = read();
    if (saved?.fingerprint !== fresh.fingerprint) return null;
    const matches = (key) =>
      JSON.stringify(saved.data?.stat_data?.[key]) === JSON.stringify(after.stat_data[key]);
    if (!matches('万法宗') || !matches('主角')) {
      health.writeBlocked = true;
      try {
        await M().replaceMvuData(before, scope);
      } catch {}
      throw new Error('原卡校验器未完整保留万法宗记录，已停止继续结算并尝试还原，请检查MVU日志。');
    }
    return saved;
  }
  return { api, hash, context, M, nativeMode, read, bindMvu, commit, changeTitle };
}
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

function createWanfaCityView(assets, icon, escape, assetHost, onPictureChange) {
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
  const remoteImages = new Map();
  const pngPrefix = 'data:image/png;base64,';

  function imageUrl(source) {
    const fallback = assets.imageFallbacks?.[source];
    if (fallback && typeof assetHost?.Image === 'function') {
      if (!remoteImages.has(source)) {
        const probe = new assetHost.Image();
        const record = {url:source, probe};
        remoteImages.set(source,record);
        const finished = () => { probe.onload = probe.onerror = null; record.probe = null; };
        probe.onload = finished;
        probe.onerror = () => {
          finished();
          record.url = fallback;
          onPictureChange?.();
        };
        probe.src = source;
      }
      return remoteImages.get(source).url;
    }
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
    for (const {probe} of remoteImages.values()) if (probe) probe.onload = probe.onerror = null;
    remoteImages.clear();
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
      const type=text(r.类型),status=text(r.状态);
      const originalName=text(r.名称||r.标题||(C.eventKind(r,id)?(type&&type!=='宗门活动'?type:id):''));
      const rule=C.eventKind(r,originalName),hunt=rule==='hunt',east=rule==='east',pending=C.activityPending(r);
      const name=rule==='debate'?originalName.replace('万法大辩经','万法辩经大会'):originalName;
      if(!name||r.参与身份==='客方'&&r.凭证核验!==true)continue;
      const craft=rule==='craftFestival';
      const registered=r.报名==='已报名'||r.报名===true||craft&&(status==='已报名'||C.collection(r,'展品').length>0||status==='进行中'&&!!(r.阶段||r.进展));
      const joined=r.参与方式==='观礼'||r.参与身份==='客方'?r.到场===true:registered||r.到场===true;
      const clock=s.世界?.当前时间,now=C.dateInfo(clock),begin=C.dateInfo(r.开始,clock),end=C.dateInfo(r.结束,clock);
      const day=d=>Math.floor(d.value/1440),last=end&&new Date(end.ms);
      // 六月、十二月的十二日为启航窗口末日，实际返航、结算另行确认。
      const underway=hunt&&['进行中','返航中'].includes(status)&&r.会期类型!=='临时'&&last&&
        [6,12].includes(last.getUTCMonth()+1)&&last.getUTCDate()===12&&(status==='返航中'||r.阶段||r.进展||r.到场===true);
      const stale=r.已核实结束===true||r.公告状态==='待确认'||now&&(begin&&day(now)<day(begin)||end&&day(now)>day(end)&&!underway);
      const live=!stale&&(status==='进行中'||hunt&&['集结中','返航中','未开始'].includes(status)||
        ['east','exchangeMeeting','exchangeMatch'].includes(rule)&&status==='未开始'||craft&&['未开始','已报名','评审中'].includes(status));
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
      const exhibits=craft?C.collection(r,'展品').filter(([,t])=>['待交还','待交付','待交接','待验收','待归还'].includes(t.交接状态)):[];
      const exhibitTodo=exhibits.map(([key,t])=>text(t.名称||t.展品名称||key)+' · '+t.交接状态);
      const handoff=exhibits.length?(exhibits.every(([,t])=>['待交还','待归还'].includes(t.交接状态))?'待交还展品':'展品待交接'):hunt?'待分配':status==='待交接'?'待交接':'待结算';
      out.push({id:'活动:'+id,recordId:id,collection:'活动',name,type,status:pending?'待交接':status,
        stage:pending?handoff:stage,place:text(r.地点),note:text(r.进展||r.当前进展||r.说明,250),
        todo:[...new Set([text(r.当前待办||r.待办,350)||waiting.join('、'),...exhibitTodo].filter(Boolean))].join('、'),history,source:r,rule,pending});
    }
    const saint=C.obj(x.圣位晋升);
    if(['议定中','册封中'].includes(saint.阶段)&&saint.资格核验===true&&!s.事件?.万法圣位格局&&!C.saint(s))out.push({id:'圣位晋升',recordId:'圣位晋升',collection:'圣位晋升',name:'万法圣位晋升',type:'圣位晋升',status:'进行中',stage:saint.阶段,place:text(saint.地点),note:text(saint.进展||saint.说明,250),todo:text(saint.当前待办||saint.待办,350),history:[],source:saint,rule:'saint'});
    return out;
  }
  function experienceAction(s,id){
    const e=experiences(s).find(e=>e.id===id);if(!e)throw Error('事件记录已经变化，请重新查看。');
    const action=e.pending?'我想办理「'+e.name+'」原场次已核定的奖酬或交接。请按原场次与事项编号核对，已兑现的保持原账，办妥后再登记，不重开活动。':
      '我想继续「'+e.name+'」。当前已确认进度为「'+e.stage+'」'+(e.note?'，'+e.note:'')+'。请核对实际时间、地点、个人职责与进度，由我选择下一步。';
    const craft=e.rule!=='craftFestival'?'':'本届原编号为「'+e.recordId+'」。'+(e.pending?
      '本次只核对原展品编号及未办事项'+(e.todo?'「'+text(e.todo,240)+'」':'')+'，保留已办结的记录。':
      '请沿用原展品和研造编号，按当前阶段核对展品；评审、接受立项、实际投产及分成分别办理，由我确认。');
    return {text:action+craft,details:{类型:'事件进展',操作:e.pending?'核对奖酬与交接':'续行',编号:e.recordId,来源:e.collection,事件:e.name}};
  }
  function taskKind(t){const label=text(t.类型||t.任务类型);if(label)return label;return /出宗|下坊|秘境|遗迹|山脉|护送|妖兽|魔修/.test(text(t.地点)+' '+text(t.名称))?'出宗历练':'宗内事务';}
  function taskRows(s,tab='待接取',kind='全部类型'){return C.collection(C.extension(s),'任务').filter(([,t])=>tab==='进行中'?['进行中','待结算'].includes(t.状态):tab==='待接取'?['待接取','待确认接取'].includes(t.状态):['已完成','已归档','失败','放弃','失效','已取消'].includes(t.状态)).filter(([,t])=>kind==='全部类型'||taskKind(t)===kind);}
  return {experiences,experienceAction,taskKind,taskRows};
}

function createWanfaJourneyView(C,V){
  const {E,br,icon,button,link,empty,group,reward,folio:F}=V;
  const btn=(label,action,props={},primary=false,disabled=false)=>button(label,action,props,primary,disabled).replace('class="btn','class="wf-live-btn'+(primary?' primary':''));
  const pill=v=>'<span class="xp-pill">'+E(v)+'</span>';
  const eventMarks={festival:'缘',hunt:'狩',east:'境',tower:'试',tournament:'比',exchangeMeeting:'会',exchangeMatch:'擂',debate:'经',newYear:'岁',saint:'印',craftFestival:'造'};
  function experiences(s,rows=C.experiences(s)){
    return '<section class="xp-region"><header class="xp-heading"><h3>'+icon('scroll')+'当前经历</h3><span>'+(rows.length?rows.length+' 项':'')+'</span></header>'+(rows.length?rows.map(e=>'<article class="xp-card" data-wf-key="experience-'+E(e.id)+'"><span class="xp-symbol" aria-hidden="true">'+E(eventMarks[e.rule]||'事')+'</span><div><div class="xp-title"><h4>'+E(e.name)+'</h4>'+pill(e.status)+'</div><p class="xp-current"><span>当前</span>'+E(e.stage)+'</p>'+(e.note?'<p class="xp-note">'+E(e.note)+'</p>':'')+'</div><div class="xp-actions">'+link('查看进展','experience',{id:e.id})+btn(e.pending?'办理交接':'继续此事','experience-action',{id:e.id},true)+'</div></article>').join(''):'<div class="xp-empty"><strong>此刻尚无已确认的进行中事件。</strong>已经发生的经历随原有记录保留。</div>')+'</section>';
  }
  function schedule(s,e) {
    const now = s.世界?.当前时间;
    const from = C.dateInfo(e.source.开始, now), to = C.dateInfo(e.source.结束, now);
    if (!from || !to || to.value < from.value) return '';
    const day = t => Math.floor(t.value / 1440);
    const date = t => new Date(t.ms);
    const first = date(from), last = date(to);
    const duration = day(to) - day(from) + 1;
    if (duration > 9 || first.getUTCMonth() !== last.getUTCMonth() || first.getUTCFullYear() !== last.getUTCFullYear() || from.era !== to.era) {
      return F.row([['calendar','开始',e.source.开始],['calendar','结束',e.source.结束]],'two');
    }
    const range = (first.getUTCMonth()+1)+'月'+first.getUTCDate()+'日'+(duration > 1?' — '+last.getUTCDate()+'日':'');
    const current = C.dateInfo(now);
    if (!current || current.era !== from.era || day(current)<day(from) || day(current)>day(to)) {
      return F.row([['calendar','会期',range]],'slim');
    }
    const days = Array.from({length:duration},(_,i)=>{
      const diff = day(from)+i-day(current);
      return '<li'+(diff===0?' class="current" aria-current="date"':diff<0?' class="past"':'')+
        '><span>'+(first.getUTCDate()+i)+'</span></li>';
    }).join('');
    return '<div class="fp-datebox"><div class="fp-datecaption">'+F.ic('calendar')+
      '<b>本届会期</b><span>'+range+'</span></div><ol class="fp-dates" aria-label="会期日期">'+days+'</ol></div>';
  }
  function experienceDetails(s,id){
    const e=C.experiences(s).find(v=>v.id===id);
    if(!e)return '<p>事件已经结束或记录已变化，请返回机关令核对。</p>';
    const scene = {exchangeMatch:'arena', tournament:'arena', debate:'book', craftFestival:'crane', festival:'valley'}[e.rule] || 'lotus';
    const meta = F.tag(e.status,'live') + F.attr(e.place||'尚未登记','pin') +
      F.attr(e.source.参赛组 ? String(e.source.参赛组).replace(/组$/, '')+'组':'');
    const phase = '<div class="fp-phase">'+F.dial(F.ic(scene==='arena'?'flag':'scroll'))+
      '<div><h3>'+E(e.stage || '当前进展')+'</h3><p>'+br(e.note||'依当前剧情核对')+'</p></div></div>';
    const east=e.rule==='east'?['个人职责','矿段控制','矿脉归属','人员交接','双方约定'].filter(key=>e.source[key]).map(key=>[key,e.source[key]]):[];
    const history=e.history.length?'<ol class="wf-live-timeline">'+e.history.map((h,i)=>'<li class="'+(i===e.history.length-1?'current':'')+'"><time>'+E(h.time)+'</time><strong>'+E(h.title)+'</strong>'+(h.note?'<p>'+br(h.note)+'</p>':'')+'</li>').join('')+'</ol>':'<p>尚无分项经过记录，沿用当前已确认阶段。</p>';
    const exhibits=e.rule==='craftFestival'?C.collection(e.source,'展品').map(([id,item])=>
      group(item.名称||id,[['展品编号',id],...['原研造编号','署名','公开范围','试机结果','评审结果','交接状态'].flatMap(key=>{
        const value=Array.isArray(item[key])?item[key].filter(v=>typeof v==='string').join('、'):item[key];
        return typeof value==='string'&&value?[[key,value]]:[];
      })])):[];
    return F.sheet('event',scene,'flag','当前经历 · 宗门事件',meta,
      schedule(s,e)+phase+(east.length?group('东境记录',east):'')+exhibits.join('')+
      (e.history.length ? F.head('已经发生的经过')+history : '') +
      group('当前待办',[['下一步',e.todo||'核对实际场景，由你决定后续行动。']],'fp-short')+
      '<div class="dialog-actions">'+button(e.pending?'办理交接':'继续此事','experience-action',{id:e.id},true)+'</div>',e.name);
  }
  function tasks(s,ui){
    const tab=['待接取','进行中','归档'].includes(ui.tasks)?ui.tasks:(C.taskRows(s,'进行中').length?'进行中':'待接取'),kind=ui.taskKind||'全部类型';
    const all=C.collection(C.extension(s),'任务'),kinds=['全部类型',...new Set(all.map(([,t])=>C.taskKind(t)))];
    const rows=C.taskRows(s,tab,kind);
    const head='<div class="wf-live-board-head"><div><span class="wf-live-eyebrow">功德玄光榜 / 已知委托</span><h2>择一事，践所学。</h2><p>先看清委托与报酬，再决定接下哪一桩。</p></div>'+btn('换一批任务','task-refresh')+'</div>';
    const account='<div class="wf-live-account"><div><span><b>'+E(C.role(s))+'</b>当前身份</span><span><b>'+E(C.taskGrade(s)||'待核对')+'级</b>按实际能力核验</span></div><div><span>宗门贡献 <strong class="balance">'+E(C.count(s.主角?.宗门贡献)?s.主角.宗门贡献.toLocaleString():'待核对')+'</strong></span></div></div>';
    const tabs='<nav class="wf-live-tabs" aria-label="任务记录分类">'+[['进行中','已接任务'],['待接取','可接任务'],['归档','已归档']].map(([id,name])=>'<button type="button" class="'+(tab===id?'active':'')+'" data-action="task-filter" data-value="'+id+'" aria-pressed="'+(tab===id)+'">'+name+'<small>'+C.taskRows(s,id).length+'</small></button>').join('')+'</nav>';
    const filters='<div class="wf-live-filters">'+kinds.map(k=>'<button type="button" class="'+(kind===k?'active':'')+'" data-action="task-kind" data-value="'+E(k)+'" aria-pressed="'+(kind===k)+'">'+E(k)+'</button>').join('')+'<span>报酬依功德堂分级与实际委托核定</span></div>';
    return head+account+tabs+filters+'<div class="wf-live-task-list">'+(rows.length?rows.map(([id,t])=>taskCard(s,id,t,ui)).join(''):empty('这里尚无符合条件的已登记任务。','请向任务功德堂核对我的正式身份、实际境界与所在地，提供默认三条可接事务；已有合适挂牌优先沿用，不覆盖已接与待结算记录。'))+'</div><p class="wf-live-quiet-note">正式确认接取后开始计时；完成并验收后结算。借用器物、组织经费与个人报酬分别记录。</p>'+button('问询适合的事务','ask',{text:'请向任务功德堂核对我的正式身份、实际境界、专长与所在地，默认提供三条可接事务。已有适合挂牌优先沿用，不覆盖已接任务；地级、天级列明非贡献奖励，实际难度适配当前能力。'});
  }
  function taskReportPrompt(id,t,issue){
    const name=t.名称||id;
    if(issue?.code==='missing-voucher'||issue?.code==='missing-both'){
      return '我想核对并补录任务「'+name+'」（编号 '+id+'）的接取记录，请按已确认剧情补全「剧情接取时间」'+(issue.code==='missing-both'?'与「完成依据」':'')+'；如尚未完成则保持进行中，不提前发放贡献。';
    }
    if(issue?.code==='missing-proof'){
      return '我想补录任务「'+name+'」（编号 '+id+'）的「完成依据」，请按实际验收结果补齐完成依据并核对结算，不重复发放贡献。';
    }
    if(issue?.code==='pending-reward'){
      return '我想向功德堂核对地/天级任务「'+name+'」（编号 '+id+'）的非贡献奖励兑现进度；若已实际兑现请登记「奖励已兑现=true」与「奖励记录」，未兑现则继续等待。';
    }
    if(issue?.code==='pending-verify'){
      return '我想向功德堂核对任务「'+name+'」（编号 '+id+'）的贡献入账状态。请核查该笔奖励是否已入账：如确未发放请记「付款核验=确认未付」以便一次结算；如已入账请记「原卡已发贡献=true」，勿重复加贡献。';
    }
    if(issue?.code==='narrative-desync'){
      return '前文已验收核销任务「'+name+'」（编号 '+id+'），但变量状态仍为进行中。请核对原账：若尚未发放贡献，请把原编号状态改为「待结算」并补全「完成依据」交由脚本一次结算；若原卡已直接入账，请改记「已完成」并标明「原卡已发贡献=true」。';
    }
    return '我想回报「'+name+'」的实际进展，请核对完成依据与验收交接；未完成部分保持原状，不提前结算。';
  }
  function taskCard(s,id,t,ui={}){let cost;try{cost=reward(t);}catch{cost='报酬待核对';}const money=!['地','天'].includes(String(t.等级).replace(/级任务|级/g,''))&&C.count(t.奖励贡献);const props={id,entry:'view'},opts={narrativeSettled:Boolean(ui.narrativeSettled?.[id]),narrativePaid:Boolean(ui.narrativePaid?.[id]),taskConfirmedPaid:Boolean(ui.narrativePaid?.[id])},issue=C.taskIssue(s,id,opts),canVerify=C.canManualVerifyArchive(s,id,opts),canDelete=C.canRemoveTask(s,id),reportText=taskReportPrompt(id,t,issue),allowed=C.taskAllowed(s,t),blockReason=t.状态==='待接取'&&!allowed?C.taskBlockReason(s,t):'';return '<article class="wf-live-task wf-record" data-collection="任务" data-record-id="'+E(id)+'" data-wf-key="任务-'+E(id)+'"><div class="wf-live-task-top"><div><div class="wf-live-task-kicker"><span>'+E(t.等级||'待核定')+'级'+(t.工作档次?' · '+E(t.工作档次):'')+'</span><span>／</span><span>'+E(C.taskKind(t))+'</span></div><h3>'+E(t.名称||id)+'</h3></div><div class="reward">'+(money?'<strong>'+t.奖励贡献.toLocaleString()+'</strong>宗门贡献':E(cost))+'</div></div><p>'+br(['进行中','待结算'].includes(t.状态)?t.进展||t.目标||t.说明:t.目标||t.说明)+'</p>'+(issue?'<p class="dialog-note">核销提示：'+E(issue.label)+'</p>':blockReason?'<p class="dialog-note">接取提示：'+E(blockReason)+'</p>':t.状态==='待确认接取'?'<p class="dialog-note">已填入聊天输入框，发送给剧情确认受理后开始计时；不想接可点撤回。</p>':'')+'<div class="wf-live-task-meta"><span><b>地点</b>'+E(t.地点||'待核对')+'</span><span><b>耗时</b>'+E(t.预计耗时||'待核对')+'</span><span><b>时限</b>'+E(t.截止时间||t.时限||'待核对')+'</span></div><div class="wf-live-task-bottom">'+pill(issue?issue.label:t.状态==='待接取'?(allowed?'当前可接':'资格待核对'):t.状态||'待核对')+'<div class="study-actions xp-actions">'+link(t.状态==='待接取'?'查看委托':'查看进展','task-offer',props)+(t.状态==='待接取'?btn('接取任务','task-offer',{id,entry:'accept'},true,!allowed)+(canDelete?btn('删除','delete-task',{id}):''):t.状态==='待确认接取'?btn('撤回接取申请','cancel-accept',{id}):['进行中','待结算'].includes(t.状态)?link(issue?'核对补录':'拟写回报','ask',{text:reportText})+(canVerify?btn('手动核销','task-offer',{id,entry:'verify'}):''):canDelete?btn('删除','delete-task',{id}):'')+'</div></div></article>';}
  function taskOffer(s,id,ui={}) {
    const t=C.extension(s).任务?.[id];
    if(!t) return '<p>任务记录已变化，请重新查看。</p>';
    const grade=String(t.等级||'').replace(/级任务|级/g,'');
    const meta=F.tag(grade?grade+'级':'','grade')+F.attr(t.工作档次?t.工作档次+'委托':'')+F.tag(t.状态||'待核对','live');
    const pay=E(reward(t)).replace(/^([\d,]+) 贡献/,'<b>$1</b> 贡献');
    const lead='<div class="fp-quest">'+F.dial(F.ic('coin'),'reward')+
      '<div class="fp-amount"><small>验收报酬</small><strong>'+pay+'</strong></div>'+
      '<div class="fp-target"><small>'+F.ic('flag')+'委托目标</small><p>'+br(t.目标||t.说明||'待核对')+'</p></div></div>';
    const opts={narrativeSettled:Boolean(ui?.narrativeSettled?.[id]),narrativePaid:Boolean(ui?.narrativePaid?.[id]),taskConfirmedPaid:Boolean(ui?.narrativePaid?.[id])};
    const issue=C.taskIssue(s,id,opts);
    const allowed=C.taskAllowed(s,t);
    const blockReason=t.状态==='待接取'&&!allowed?C.taskBlockReason(s,t):'';
    const canVerify=C.canManualVerifyArchive(s,id,opts);
    const confirmState=ui?.taskConfirm?.id===id?ui.taskConfirm:null;
    const issueBlock=issue
      ? group('状态核对',[['异常提示',issue.label],['处理说明',issue.detail]])
      : blockReason
        ? group('接取资格说明',[['暂不可接原因',blockReason]])
        : t.状态==='待确认接取'
          ? group('下一步提示',[['等待发送确认','接取行动已填入酒馆输入框，请发送给剧情确认受理；如暂不想接可点下方「撤回接取申请」。']])
          : '';
    const confirmBlock=confirmState
      ? '<div class="wf-local-feedback" data-wf-key="task-confirm"><p>'+E(
          confirmState.mode==='abandon'
            ? '二次确认：放弃「'+(t.名称||id)+'」后将直接记为「放弃」并锁定不再结算，已兑现的报酬保留，剩余奖励不再发放。如涉及借用器物、经费或需功德堂报备，建议先点「商议退单」。是否确认直接放弃？'
            : '二次确认：仅在你已确认收到「'+(t.名称||id)+'」的全部奖励时使用。手动核销会直接记为已完成且不再由脚本发放贡献，是否确认？'
        )+'</p><div class="study-actions">'+
        button(confirmState.mode==='abandon'?'确认放弃任务':'确认已领奖并核销','archive-task-confirm',{id,mode:confirmState.mode},true)+
        button('取消','archive-task-cancel',{id})+
        '</div></div>'
      : '';
    const reportText=taskReportPrompt(id,t,issue);
    const withdrawPrompt='我想向任务功德堂商议放弃任务「'+(t.名称||id)+'」（编号 '+id+'）。请核对借用器物、经费归还及违约说明，待我明确确认后再将原编号状态改为「放弃」并说明处置结果，不提前扣罚或结算。';
    const liveActions=['进行中','待结算'].includes(t.状态)
      ? button(issue?'核对补录':'拟写回报','ask',{text:reportText})+
        button('商议退单','ask',{text:withdrawPrompt})+
        (canVerify?button('已领奖 · 手动核销','archive-task',{id,mode:'verified'}):'')+
        button('放弃任务','archive-task',{id,mode:'abandon'})
      : '';
    return F.sheet('task','task','scroll','任务功德堂 · 宗门委托',meta,
      lead + F.head('执行安排') +
      F.row([['pin','地点',t.地点||'待核对'],['clock','预计耗时',t.预计耗时||'待核对'],
        ['calendar','执行时限',t.截止时间||t.时限||'待核对']],'triplet') +
      F.line('发布方',t.发布方||t.委托方||'任务功德堂') + F.line('能力要求',t.能力要求||t.最低境界||'依实际能力核验') +
      group('验收与交付',[['验收标准',t.验收标准||t.交付要求||'按约定成果由主事核验'],['协作与支援',t.协作安排||t.支援||t.借用器物||'依实际约定核对，不据此视为已获物资']])+(['进行中','待结算','已完成','放弃','已放弃','已取消'].includes(t.状态)?group('已有进展',[['实际进展',t.进展||'依已有记录核对'],['完成依据',t.完成依据],['归档说明',t.归档说明],['已兑现记录',t.奖励记录]]):'')+issueBlock+confirmBlock+'<div class="dialog-actions">'+(t.状态==='待接取'?button(C.taskAllowed(s,t)?'拟写接取申请':'资格待核对','accept',{id},true,!C.taskAllowed(s,t))+(C.canRemoveTask(s,id)?button('删除此委托','delete-task',{id}):''):t.状态==='待确认接取'?button('撤回接取申请','cancel-accept',{id}):liveActions+(C.canRemoveTask(s,id)?button('删除此记录','delete-task',{id}):''))+'</div>', t.名称||id);
  }
  return {experiences,experienceDetails,tasks,taskOffer};
}
function createWanfaCore(){
  'use strict';
  const ROOT='万法宗',own=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k),obj=o=>o&&typeof o==='object'&&!Array.isArray(o)?o:{},clone=o=>JSON.parse(JSON.stringify(o));
  const str=(s,n=3000)=>typeof s==='string'?s.slice(0,n):'',safe=k=>typeof k==='string'&&k.length>0&&k.length<180&&!['__proto__','prototype','constructor'].includes(k)&&!k.startsWith('_');
  const count=n=>Number.isSafeInteger(n)&&n>=0,extension=s=>obj(s?.[ROOT]);
  // 与世界书共同条件同步，保留城外、谷口和已入谷的区别。
  const cityFacility=/^(?:接引登记殿|问剑林|临渊台|(?:青铜|玄铁)演法(?:区|台|殿)|太虚论(?:法|剑)台|神枢演道渊|玄机坊市|玄机长街|万机天市|万法宗坊市|万法集市|万法坊市|玄机(?:舍区|下舍|中舍|上舍)|千机(?:下院|内苑|广场|峰洞府区)|初阵下院|玄阵内阁|天阵秘苑|地火下苑|玄火内阁|天火秘苑|天工秘苑|初符下院|玄符内阁|天符秘苑|天符堂|万法天符堂|造化神工渊|造化神炉渊|万象阵枢源|万象试炼塔|万法试炼塔|万法万象试炼塔|万法(?:藏经阁(?:前广场)?|阁|通天阁|传道大殿|任务功德堂|机关傀儡堂|丹器堂|阵法堂|灵草药园|灵泉|灵膳坊|明镜湖|思过崖|宗主府|天斗研究院|天斗幻境)|藏经阁前广场|明镜湖(?:畔)?|太微鉴心湖|照影瀚海|天仪玄池|洗尘灵汤|天仪珍馐阁|百味灵膳堂|凝法阁|青云别苑|紫宸别苑|青梧圣苑|青梧院|太虚圣苑|归源圣殿|归源仙阁|太虚神枢殿|天斗研究院|天斗幻境|太虚观星台|思过崖|天书阁|烈阳阁|溯流阁|翡翠阁|黑龙阁|百相阁|敛影阁|淬玉阁|白山剑阁|裁决大殿|刑罚雷狱|巨神兵坞|明镜阁雷狱|嫣雨烟圣女府|万法圣子府|万法圣女府)$/;
  function address(value) {
    const a=String(value??'').split(/[·・]/).map(x=>x.trim()).filter(Boolean);
    if(a.length>=6&&a.at(-1).length>=20)a.pop();
    return a;
  }
  function canonical(a) {
    return a.flatMap(x=>{
      const p=x.replace(/\s*[（(][^）)]*[）)]\s*$/,'').trim();
      const tag=p.split(/\s+/,1)[0];
      const extra=p.match(/^万法(?:宗|天仪(?:仙城|城)?)\s*(武院|接引登记殿|任务功德堂|藏经阁|传道大殿|灵泉|灵膳坊|机关傀儡堂|阵法堂|丹器堂|天符堂|迎云坊|问剑林|临渊台|明镜阁|仙城|机关城|外城|内城|天仪下坊|东境据点)$/);
      return extra&&!['万法天仪仙城','万法宗仙城','万法宗机关城'].includes(tag)?['万法宗',extra[1]]:[tag];
    }).filter(Boolean);
  }
  // 先识别城外据点。谷口及阵外只提供问询，地界不能代替入谷。
  function valleyArea(a,n){
      if(a.some(p=>/(?:^|[（(])\s*(?:天南宗外|(?:天南宗)?(?:落霞)?谷外|(?:天南宗)?(?:落霞谷?)?谷口(?!内)|(?:天南宗)?(?:落霞谷)?(?:(?:山门|谷门)(?!内)|(?:护谷)?(?:大阵|阵法|阵|结界)外)|候见|等候接引)/.test(p)))return '谷外';
      if(n.some(x=>/^(?:天南宗)?(?:落霞谷(?:内|口内|谷口内|天南别院|客院|观星台|灵药圃|残阵遗址|私人洞府)?|天南别院|天南客院|观星台|灵药圃|残阵遗址|私人洞府|客院|谷内|山门内)$/.test(x)))return '落霞谷';
      if(n.some(x=>/^(?:天南宗内|天南宗驻地)$/.test(x))||n.at(-1)==='天南宗')return '落霞谷';
      return '谷外';
  }
  function zone(a,n,distinct,view) {
    if(n.some(x=>/^(?:万法(?:宗)?)?东境据点$/.test(x)))return '东境据点';
    const valley=n.some(x=>/^(?:天南宗(?:$|内|外|驻地|地界|势力地界|落霞谷|山门|护谷|谷|阵|大阵|天南|结界|观星台|灵药圃|私人洞府|残阵遗址|客院)|落霞谷|天南别院|天南客院)/.test(x));
    if(valley)return view(a,n);
    if(n.some(x=>/^(?:万法(?:宗)?)?天仪下坊(?:(?:公开)?接引码头)?$/.test(x)))return '天仪下坊';
    const strong=n.some(x=>/^(?:万法天仪(?:仙城|城)?|万法宗(?:仙城|机关城|总坛|山门)|万法仙城|天仪仙城|万法明镜阁)$/.test(x));
    const parent=n.some(x=>/^万法宗(?:地界|势力地界|辖境)?$/.test(x));
    if(!strong&&!parent&&n.length>1&&n.slice(0,-1).some(x=>/(?:宗|门|仙朝|派|盟|教|书院|家族|宫)(?:地界|势力地界|辖境)?$/.test(x)))return '';
    if(!strong&&!parent&&n.length>1&&/^(?:天书阁|烈阳阁|溯流阁|翡翠阁|黑龙阁|百相阁|敛影阁|淬玉阁|白山剑阁|思过崖|天符堂)$/.test(n.at(-1))&&!n.some(x=>/万法|明镜阁|太虚云阙|千机峰|玄机坊区/.test(x)))return '';
    if(n.includes('接引登记殿'))return '接引登记殿';
    if(strong||parent&&n.some(x=>/^(?:内外城交界处?|外城区|内城区|核心圈|太虚云阙洞府区|明镜阁亲传别室|天符堂正堂|功德堂|功德玄光榜|任务堂|功德殿|讲经堂|问道殿|演法台|试炼塔|万象塔|地火丹房|炼丹房|炼器坊|膳坊|灵膳堂|宗门膳堂|外城灵泉|宗门灵泉|灵药园|宗门药园|万法药园)$/.test(x)))return '仙城';
    if(parent&&n.some(x=>/^(?:迎云坊|武院|仙城|机关城|外城|内城|宗门坊市|宗门集市|藏经阁|传道大殿|传法殿|任务功德堂|机关傀儡堂|丹器堂|阵法堂|灵草药园|灵膳坊|灵泉|宗主府|圣子府|圣女府|初法台|融法坛|问道阁|问道秘轩|万道圣坛|亲传别室|符模阁|验符台|试符室|绘符室)$/.test(x)))return '仙城';
    if(n.length===1&&/^(?:万法宗|明镜台|湖心鉴心台|鉴心台|试炼天梯碑|巡天战舟(?:停泊区|集结点)?|万法藏经阁广场|迎云坊)$/.test(n[0]))return '仙城';
    if(n.some(x=>/^(?:太虚云阙|核心圈太虚云阙|(?:外城|外城区)?玄机坊区|(?:内城)?千机峰(?:区)?|明镜阁|湖心明镜阁)$/.test(x)||distinct.test(x)))return '仙城';
    return '';
  }
  function locationScope(s){
    const a=address(s?.世界?.当前地点);
    return zone(a,canonical(a),cityFacility,valleyArea);
  }
  const inSect=s=>['仙城','接引登记殿'].includes(locationScope(s));
  const roles=['外门弟子','内门弟子','真传弟子','长老亲传','圣子','圣女','长老','大长老','宗主'];
  function isOtherSectTitle(raw) {
    const local=/^(?:万法宗|万法明镜阁)/.test(raw);
    return !local && /^(?:(?:天南宗|广寒宫|天机阁|太阳神宫|蜀山剑门|血神宫|万魂殿|合欢宗|尸魔宗|昆仑道门|星道宗|湮丹宗|灵墟宗|青玉宗|符韵门|阵天宗|斩仙盟|万宝楼|黑金阁|桃花宗).+|.+?(?:剑门|道门|仙门|宗|派|宫|谷|教|殿|盟|书院|仙朝|山庄|世家|阁)(?:[·・\s]*(?:核心真传弟子|核心真传|真传|剑修|外门弟子|内门弟子|真传弟子|长老亲传|核心弟子|内门|外门|弟子|修士|门人|圣子|圣女|圣徒|客卿长老|客卿|供奉|护法|执事|峰主|堂主|大长老|长老|宗主|掌门|主))?(?:\s*[（(][^）)]*[）)])?)$/.test(raw);
  }
  function excludedSectTitle(raw) {
    return /未加入|未入宗|已退出|被逐|叛离|脱离|准备加入|已退宗|已除籍|离籍|已转宗|转投|改投|未挂职|待挂职|未受聘|待任命|已卸任|访客|外宾|旁听|客方|[（(](?:被|已)废黜/.test(raw) ||
      isOtherSectTitle(raw) ||
      ['无','无宗门','散修'].includes(raw);
  }
  function normalizeRegisteredRank(value) {
    const raw = typeof value === 'string' ? value.trim() : '';
    const match = /^(?:(?:万法宗[·・\s]*)?(外门弟子|内门弟子|真传弟子|长老亲传|圣子|圣女|传法大长老|客卿长老|长老|大长老|宗主)|(?:万法宗[·・\s]*(?:万法)?明镜阁|万法明镜阁)[·・\s]*(传法大长老|客卿长老|长老|大长老|宗主))$/.exec(raw);
    return match ? ({客卿长老:'长老',传法大长老:'大长老'}[(match[1] || match[2])] || (match[1] || match[2])) : '';
  }
function readWanfaRegistration(title, record, bag, entryStage) {
  const raw = typeof title === 'string' ? title.trim() : '';
  const state = record?.宗籍状态 || '';
  const rawRegistered = typeof record?.正式宗籍 === 'string' ? record.正式宗籍.trim() : '';
  const registered = normalizeRegisteredRank(rawRegistered);
  const ranks = ['外门弟子','内门弟子','真传弟子','长老亲传','圣子','圣女','长老','大长老','宗主'];
  const appearsWanfa = /^(?:万法宗|万法明镜阁)/.test(raw);
  const ended = /未加入|未入宗|已退出|被逐|叛离|脱离|准备加入|已退宗|已除籍|离籍|已转宗|转投|改投|未挂职|待挂职|未受聘|待任命|已卸任|访客|外宾|旁听|客方|[（(](?:被|已)废黜/.test(raw);
  if (state === '离籍' || ended) return {role:'',pending:false};
  const hasWanfaRecord = state === '在籍' || state === '待核对' || ranks.includes(registered);
  if (isOtherSectTitle(raw)) return {role:'',pending:hasWanfaRecord};
  if (['无','无宗门','散修'].includes(raw)) return {role:'',pending:false};
  const named = /^(?:万法宗[·・\s]*(?:万法)?明镜阁|万法明镜阁)[·・\s]*(传法大长老|客卿长老|大长老|长老)(?:\s*[（(]([^）)]*)[）)])?$/.exec(raw) ||
    /^万法宗[·・\s]*(外门弟子|内门弟子|真传弟子|长老亲传|圣子|圣女|传法大长老|客卿长老|大长老|长老|宗主)(?:\s*[（(]([^）)]*)[）)])?$/.exec(raw);
  const writtenRank = named?.[1] || '';
  const note = named?.[2] || '';
  const candidate = /候选|候补|拟任|预备|待册封|待确认|待核对/.test(note) ||
    (['宗主','传法大长老','大长老','客卿长老','长老'].includes(writtenRank) && /亲传|真传|门下|座下|师尊/.test(note));
  const legacy = candidate ? '' : ({传法大长老:'大长老',客卿长老:'长老'}[writtenRank] || writtenRank);
  const role = state === '在籍' && ranks.includes(registered) && (!legacy || legacy === registered) ? registered :
    !state && !rawRegistered ? legacy : '';
  const tokens = ['万法宗外门弟子令牌','万法宗内门弟子令牌','万法宗真传弟子令牌','万法宗长老亲传令牌','万法宗圣子令','万法宗圣女令','万法宗圣子令牌','万法宗圣女令牌','明镜阁长老令'];
  const hasToken = tokens.some(name => Number(bag?.[name]?.数量) > 0);
  const pending = !role && (appearsWanfa || state === '在籍' || state === '待核对' || ranks.includes(registered) || hasToken || entryStage === '已完成');
  return {role,pending};
}
  function registration(s){
    const x=extension(s);
    return readWanfaRegistration(s?.主角?.宗门,x.名籍,s?.主角?.储物袋,x.入门?.阶段);
  }
  const sectTitleRole=title=>readWanfaRegistration(title).role;
  const role=s=>registration(s).role;
  const member=s=>Boolean(role(s));
  function registrationRecovery(s){
    const rank=role(s),record=extension(s).名籍;
    return Boolean(rank&&(record?.宗籍状态!=='在籍'||normalizeRegisteredRank(record?.正式宗籍)!==rank));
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
  const isBorrowed=b=>['借阅中','已借阅','待交接','逾期','已逾期'].includes(b?.状态);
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
    const holders=[item.特许对象,item.获准人].filter(v=>v!==undefined&&v!==null&&v!=='');
    const holderMatch=holders.every(v=>typeof v==='string'&&v.trim()!==''&&v.trim()===str(s.主角?.姓名).trim());
    const hasPermission=item.已获特许===true&&holderMatch;
    if(floor>bookFloor(s)&&!(floor===10&&position==='大长老'&&hasPermission))return false;
    if(item.最低境界&&realm(s)<realm({主角:{境界:item.最低境界}}))return false;
    const eligible=Array.isArray(item.准入身份)?item.准入身份:item.准入身份?[item.准入身份]:[];
    if(eligible.length&&!eligible.includes(position))return false;
    if(item.最低身份){const minimum=rank({主角:{宗门:'万法宗'+item.最低身份}});if(!minimum||rank(s)<minimum)return false;}
    const isSeventhVolume=floor===7&&(item.方式===undefined||['借阅','拓印','传承','查阅'].includes(item.方式)||['功法','典籍','阵图','机关图谱','秘卷','丹方','符箓'].includes(item.分类));
    if(isSeventhVolume&&position!=='宗主'){
      const restricted=item.师承密卷===true||/密卷|秘卷|师承/.test([item.分类,item.名称,item.类型].join(' '))||
        Boolean(item.所属长老||item.师承||item.所属师承||holders.length);
      if(!restricted&&item.需特许===false&&(item.公开典籍===true||item.分类==='公开典籍'))return true;
      const name=v=>typeof v==='string'?v.trim().replace(/(?:传法大长老|客卿长老|大长老|长老)$/u,''):'';
      const mentor=name(extension(s).名籍?.师承);
      const owners=[item.所属长老,item.师承,item.所属师承].filter(Boolean);
      const matchingMentor=owners.length>0&&/^[\u3400-\u9fff]{2,12}$/.test(mentor)&&
        !/待定|未知|待核|未定|无师|自修|自学|自习|未拜/.test(mentor)&&owners.every(v=>name(v)===mentor);
      return holderMatch&&(hasPermission||matchingMentor);
    }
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
  const cleanTaskName=v=>str(v).trim().replace(/^[《「『“"'‘]+|[》」』”"'’]+$/g,'').replace(/\s+/g,'');
  function adoptStoryTasks(data){const next=clone(data),s=next.stat_data;if(!member(s))return {data:next,changed:false};let changed=false;for(const [id,t]of collection(extension(s),'任务'))if(['进行中','待结算'].includes(t.状态)&&!t._接取凭证&&dateValue(t.剧情接取时间,s.世界?.当前时间)!==null){if(!taskAllowed(s,t))continue;try{const reward=validateReward(s,t),p=t._接取申请;if(p&&(str(p.等级).replace(/级任务|级/g,'')!==str(t.等级).replace(/级任务|级/g,'')||cleanTaskName(p.名称)!==cleanTaskName(t.名称)||p.奖励贡献!==reward||str(p.奖励说明).trim()!==str(t.奖励说明).trim()||p.身份!==role(s)))continue;t._接取时间=t.剧情接取时间;t._接取凭证=p?{...clone(p),名称:str(t.名称)||p.名称}:{等级:str(t.等级),名称:str(t.名称),奖励贡献:reward,奖励说明:str(t.奖励说明),工作档次:str(t.工作档次),身份:role(s)};extension(s).追踪任务=id;changed=true;}catch{}}return {data:next,changed};}
  function taskExplicitPaid(t){
    return Boolean(t&&(t.原卡已发贡献===true||t.贡献已入账===true||t.奖励已入账===true||t.已发贡献===true||t.已由原卡结算===true||t.奖励已兑现===true));
  }
  function normalizeGrants(options={}){
    if(Array.isArray(options.nativeGrants))return options.nativeGrants.filter(g=>g&&!g.usedBy&&count(g.amount)&&g.amount>0).map(g=>({...g}));
    if(Array.isArray(options.nativeContributionOps)&&options.nativeContributionOps.length){
      return options.nativeContributionOps.filter(v=>count(v)&&v>0).map((amount,i)=>({id:'op-'+i,amount,usedBy:null}));
    }
    if(count(options.nativeContributionDelta)&&options.nativeContributionDelta>0){
      return [{id:'delta-0',amount:options.nativeContributionDelta,usedBy:null}];
    }
    return [];
  }
  function claimGrant(grants,reward,taskId){
    const idx=grants.findIndex(g=>!g.usedBy&&g.amount===reward);
    if(idx<0)return null;
    grants[idx].usedBy=taskId;
    return grants[idx];
  }
  function taskDirectPaid(t,options={}){
    if(taskExplicitPaid(t))return true;
    const reward=count(t._接取凭证?.奖励贡献)?t._接取凭证.奖励贡献:count(t.奖励贡献)?t.奖励贡献:0;
    if(reward<=0||options.taskConfirmedPaid!==true)return false;
    return normalizeGrants(options).some(g=>g.amount===reward);
  }
  function pendingStages(t){
    const nodes=t?.验收节点;
    if(nodes==null)return false;
    if(typeof nodes!=='object')return true;
    return Object.values(nodes).some(node=>node?.状态!=='已兑现');
  }
  function canManualVerifyArchive(s,id,options={}){
    const t=extension(s).任务?.[id];
    if(!t||!['进行中','待结算'].includes(t.状态))return false;
    if(pendingStages(t))return false;
    if(t._已结算===true||taskExplicitPaid(t)||t.核销已确认===true||t.已核销===true)return true;
    if(t._防重待核对||t._正文待同步||options.uncertainPaid||options.narrativeSettled||options.narrativePaid)return true;
    if(t.状态==='待结算')return true;
    return false;
  }
  function missingTaskEvidence(t){
    const missingTime=!str(t._接取时间);
    const missingGrade=!obj(t._接取凭证).等级;
    const missingProof=t.状态==='待结算'&&!str(t.完成依据).trim();
    if(!missingTime&&!missingGrade&&!missingProof)return null;
    const voucher=missingGrade?'接取凭证':'接取时间';
    if(missingTime||missingGrade){
      return {
        code:missingProof?'missing-both':'missing-voucher',
        label:'缺少'+voucher+(missingProof?'与完成依据':''),
        detail:missingProof?'请点「核对补录」，核实实际接取时间和验收结果。':'请点「核对补录」，核实实际接取时间和委托等级。',
      };
    }
    return {code:'missing-proof',label:'缺少完成依据',detail:'请点「核对补录」，按实际验收结果补齐完成依据。'};
  }
  function taskIssue(s,id,options={}){
    const t=extension(s).任务?.[id];
    if(!t||!['进行中','待结算'].includes(t.状态))return null;
    if(pendingStages(t))return {code:'pending-stages',label:'分期任务尚未办结',detail:'请逐项验收并领取各期报酬，所有节点均已兑现后才能核销整项任务。放弃任务保留已兑记录。',canVerifyArchive:false,canAbandon:true};
    if(t._已结算===true)return {code:'settled-conflict',label:'已结算状态冲突',detail:'任务已带结算标记，但状态仍停留在「'+t.状态+'」。同步归档后将直接归入已完成，不重复发放贡献。',canVerifyArchive:true,canAbandon:false};
    if(Object.keys(obj(t.验收节点)).length){
      if(t.状态==='待结算')return {code:'stages-ready',label:'分期节点已全兑 · 待归档',detail:'该分期项目的全部验收节点均已兑现，将直接归入已完成且不再整笔发奖。',canVerifyArchive:true,canAbandon:false};
      return null;
    }
    const p=obj(t._接取凭证),missing=missingTaskEvidence(t);
    const directPaid=taskDirectPaid(t,{...options,taskConfirmedPaid:Boolean(options.taskConfirmedPaid||options.narrativePaid)});
    const narrativeDone=Boolean(options.narrativeSettled||t._正文待同步);
    const uncertain=Boolean(t._防重待核对||options.uncertainPaid);
    const grade=str(p.等级||t.等级,10).replace(/级任务|级/g,'');
    const isNonContrib=['地','天'].includes(grade);
    if(uncertain){
      return {code:'pending-verify',label:'待核对 · 贡献入账未确认',detail:(str(t._防重待核对)||'检测到同轮存在原卡贡献入账或核销歧义，已暂停自动发奖以防重复。')+' 请先核对上方宗门贡献余额：① 若已到账，点「已领奖 · 手动核销」归档；② 若确实没到账，点「核对补录」由功德堂核实后发放。',canVerifyArchive:true,canAbandon:true};
    }
    if(t.状态==='待结算'){
      if(missing)return {...missing,detail:missing.detail+'若奖励已全部到账，可手动核销归档。',canVerifyArchive:true,canAbandon:true};
      if(isNonContrib&&(!str(t.奖励记录).trim()||t.奖励已兑现!==true))return {code:'pending-reward',label:'非贡献奖励待兑现',detail:'地/天级任务已验收但尚待兑现实际奖励（需在剧情中落实并登记「奖励已兑现」与「奖励记录」），兑现后自动归档入成果。',canVerifyArchive:true,canAbandon:true};
      if(directPaid)return {code:'duplicate-guard',label:'检测到原卡已发贡献',detail:'原卡已入账对应宗门贡献，为防止重复发放，本项将仅归档已完成、不再二次加贡献。',canVerifyArchive:true,canAbandon:false};
      return null;
    }
    if(narrativeDone||directPaid||t.核销已确认===true||t.已核销===true){
      return {
        code:'narrative-desync',
        label:'正文已核销 · 变量待同步',
        detail:directPaid?'检测到原卡已入账贡献，但任务变量仍停留在「进行中」。确认到账后可手动核销归档（不重复发贡献）。':'检测到剧情正文或核销记录已验收，但任务变量仍停留在「进行中」。如已领到奖励可手动核销归档；如尚未领奖请先回报同步变量，勿提前归档。',
        canVerifyArchive:true,
        canAbandon:true,
      };
    }
    if(missing)return {...missing,canVerifyArchive:false,canAbandon:true};
    return null;
  }
  function reconcileTasks(data,options={}){
    const next=clone(data),s=next.stat_data;
    if(!member(s))return {data:next,changed:false,reconciled:[],consumedGrants:[]};
    const x=extension(s),reconciled=[],consumedGrants=[];
    let changed=false;
    const paidNamedIds=new Set(options.narrativePaidIds||[]);
    const patchedTaskIds=new Set(options.patchedTaskIds||[]);
    const settledIds=new Set(options.narrativeSettledIds||[]);
    const rewardOf=t=>t._接取凭证?.奖励贡献??t.奖励贡献;
    const relevant=t=>!t._已结算&&!Object.keys(obj(t.验收节点)).length;
    const tasks=collection(x,'任务');
    const grants=normalizeGrants(options);
    // 先给明确注明已付款的原编号保留流水，再匹配具名的任务报酬。
    const reserve=(amount,id)=>{
      const g=claimGrant(grants,amount,id);
      if(g)consumedGrants.push({grantId:g.id,amount:g.amount,taskId:id});
      return g;
    };
    const namedCounts=new Map();
    for(const [id,t] of tasks){
      if(!relevant(t))continue;
      const amount=rewardOf(t);
      if(taskExplicitPaid(t)){
        if(patchedTaskIds.has(id)||paidNamedIds.has(id)||['进行中','待结算'].includes(t.状态))reserve(amount,id);
      }else if(paidNamedIds.has(id)&&['进行中','待结算'].includes(t.状态)){
        namedCounts.set(amount,(namedCounts.get(amount)||0)+1);
      }
    }
    // 合并到账无法逐笔拆分时，保留所有相关委托供核对。
    const dueAmounts=tasks.filter(([id,t])=>relevant(t)&&!taskExplicitPaid(t)&&
      (t.状态==='待结算'||t.状态==='进行中'&&(t.核销已确认||t.已核销||settledIds.has(id))))
      .map(([,t])=>rewardOf(t)).filter(amount=>count(amount)&&amount>0);
    const combined=dueAmounts.length>1&&grants.some(g=>!g.usedBy&&g.amount===dueAmounts.reduce((sum,r)=>sum+r,0));
    const usable=new Map();
    for(const [amount,num] of namedCounts)usable.set(amount,grants.filter(g=>!g.usedBy&&g.amount===amount).length>=num);
    for(const [id,t]of tasks){
      if(!['进行中','待结算','待确认接取'].includes(t.状态))continue;
      if(pendingStages(t)){
        if(t.状态==='待结算'||t._已结算===true){
          t.状态='进行中';delete t._已结算;
          changed=true;
        }
        continue;
      }
      if(t._已结算===true){
        t.状态='已完成';
        if(!str(t.结算时间))t.结算时间=str(s.世界?.当前时间);
        delete t._防重待核对;
        if(x.追踪任务===id)delete x.追踪任务;
        reconciled.push({id,label:t.名称||id,reason:'conflict-repaired'});
        changed=true;
        continue;
      }
      if(!['进行中','待结算'].includes(t.状态))continue;
      if(x.成果?.[id]?.来源==='任务奖励'&&!Object.keys(obj(t.验收节点)).length){
        t._已结算=true;t.状态='已完成';delete t._防重待核对;
        if(!str(t.结算时间))t.结算时间=str(x.成果[id].时间||s.世界?.当前时间);
        if(x.追踪任务===id)delete x.追踪任务;
        reconciled.push({id,label:t.名称||id,reason:'conflict-repaired'});
        changed=true;
        continue;
      }
      if(Object.keys(obj(t.验收节点)).length){
        if(t.状态==='待结算'){
          t._已结算=true;t.状态='已完成';delete t._防重待核对;delete t._正文待同步;
          if(!str(t.结算时间))t.结算时间=str(s.世界?.当前时间);
          if(!str(t.完成依据).trim())t.完成依据='分期验收节点已全部兑现（整单归档，无重复发放）';
          if(x.追踪任务===id)delete x.追踪任务;
          reconciled.push({id,label:t.名称||id,reason:'stages-completed'});
          changed=true;
        }
        continue;
      }
      const grade=str(t._接取凭证?.等级||t.等级,10).replace(/级任务|级/g,'');
      const isMoney=!['地','天'].includes(grade);
      const reward=count(t._接取凭证?.奖励贡献)?t._接取凭证.奖励贡献:count(t.奖励贡献)?t.奖励贡献:0;
      const directFlag=t.原卡已发贡献===true||t.贡献已入账===true||t.奖励已入账===true||t.已发贡献===true||t.已由原卡结算===true;
      const explicitSettled=t.核销已确认===true||t.已核销===true;
      const prosePaid=paidNamedIds.has(id);
      const due=t.状态==='待结算'||explicitSettled;
      const unverified=due||settledIds.has(id);
      const priorMatch=Array.isArray(options.priorCredits)&&options.priorCredits.some(v=>v===reward);
      const confirmedUnpaid=t.付款核验==='确认未付'&&!prosePaid&&!grants.some(g=>!g.usedBy&&g.amount===reward);
      if(confirmedUnpaid&&t._防重待核对){delete t._防重待核对;changed=true;}
      if(directFlag){
        t._已结算=true;
        t._防重结算='原卡已标明入账';
        delete t._防重待核对;
        delete t._正文待同步;
        t.状态='已完成';
        if(!str(t.结算时间))t.结算时间=str(s.世界?.当前时间);
        if(!str(t.完成依据).trim())t.完成依据='剧情已核销且原卡贡献已入账（防重复结算归档）';
        if(x.追踪任务===id)delete x.追踪任务;
        reconciled.push({id,label:t.名称||id,reason:'duplicate-prevented'});
        changed=true;
        continue;
      }
      if(isMoney&&reward>0&&(unverified||prosePaid)&&!confirmedUnpaid){
        const claimed=prosePaid&&usable.get(reward)?reserve(reward,id):null;
        if(claimed){
          t._已结算=true;
          t._防重结算='原卡入账一一对应防重（'+claimed.id+'）';
          t._入账对应={入账编号:claimed.id,金额:claimed.amount,任务编号:id,来源:'原卡'};
          delete t._防重待核对;
          delete t._正文待同步;
          t.状态='已完成';
          if(!str(t.结算时间))t.结算时间=str(s.世界?.当前时间);
          if(!str(t.完成依据).trim())t.完成依据='剧情已核销且原卡贡献已入账（防重复结算归档）';
          if(x.追踪任务===id)delete x.追踪任务;
          reconciled.push({id,label:t.名称||id,reason:'duplicate-prevented'});
          changed=true;
          continue;
        }
        const ambiguous=grants.some(g=>g.amount===reward&&!g.usedBy&&!usable.get(reward));
        const genericConflict=Boolean(options.genericPaid)&&grants.some(g=>!g.usedBy&&g.amount>0);
        const anyNativePositive=due&&grants.some(g=>!g.usedBy&&g.amount>0);
        const priorConflict=due&&priorMatch;
        if(prosePaid||ambiguous||combined||genericConflict||anyNativePositive||priorConflict||options.unknownCredit){
          const msg=priorConflict&&!prosePaid&&!ambiguous&&!combined&&!genericConflict&&!options.unknownCredit
            ?'前文近期已出现同额原卡贡献入账，无法确认「'+(t.名称||id)+'」是否已提前发放。已暂停发放，已领请手动核销，未领请向功德堂核实后结算。'
            :'「'+(t.名称||id)+'」的奖励与本轮入账无法逐笔对应。已暂停发放，请核对来源。已领可手动核销，未领请向功德堂核实后结算。';
          if(t._防重待核对!==msg){
            t._防重待核对=msg;
            reconciled.push({id,label:t.名称||id,reason:'pending-verify'});
            changed=true;
          }
          continue;
        }
      }
      if(t.状态==='进行中'&&settledIds.has(id)&&!explicitSettled&&!t._正文待同步){
        t._正文待同步={时间:str(s.世界?.当前时间),说明:'剧情正文已提及验收核销，但任务变量仍停留在「进行中」'};
        reconciled.push({id,label:t.名称||id,reason:'narrative-flagged'});
        changed=true;
      }
      if(t.状态==='进行中'&&explicitSettled&&!elder(s)&&str(t._接取时间)&&t._接取凭证?.等级){
        t.状态='待结算';
        delete t._正文待同步;
        if(!str(t.完成依据).trim())t.完成依据='已核销验收（自动同步待结算）';
        reconciled.push({id,label:t.名称||id,reason:'narrative-synced'});
        changed=true;
      }else if(t.状态==='待结算'&&!str(t.完成依据).trim()&&explicitSettled&&!elder(s)&&str(t._接取时间)&&t._接取凭证?.等级){
        delete t._正文待同步;
        t.完成依据='已核销验收（自动补齐完成依据）';
        reconciled.push({id,label:t.名称||id,reason:'narrative-synced'});
        changed=true;
      }
    }
    return {data:next,changed,reconciled,consumedGrants};
  }
  function archiveTask(data,id,options={}){
    const next=clone(data),s=next.stat_data;
    if(!member(s)||!role(s))throw new Error('正式万法宗身份尚待核对。');
    const x=extension(s),t=x.任务?.[id];
    if(!t)throw new Error('任务记录不存在或已变化。');
    if(!['进行中','待结算','待确认接取'].includes(t.状态))return {data:next,changed:false,label:t.名称||id};
    const prevStatus=str(t.状态);
    const mode=options.mode==='abandon'||['放弃','已放弃','已取消'].includes(options.status)?'abandon':'verified';
    if(mode==='abandon'){
      t.状态='放弃';
      t.归档说明=str(options.note,200)||'玩家确认放弃任务，保留已有兑现记录。';
      delete t._防重待核对;
      delete t._正文待同步;
      t._手动归档={方式:'放弃任务',时间:str(s.世界?.当前时间),原状态:prevStatus,未发贡献:true};
      if(x.追踪任务===id)delete x.追踪任务;
      return {data:next,changed:true,label:t.名称||id,status:'放弃',mode};
    }
    if(pendingStages(t))throw new Error('存在未兑现的验收节点，不能整单核销。');
    if(!canManualVerifyArchive(s,id,options)){
      throw new Error('未确认奖励已发放或正文已核销，禁止直接核销归档以免丢失奖励；若不再执行请选择放弃任务。');
    }
    t.状态='已完成';
    t._已结算=true;
    delete t._防重待核对;
    delete t._正文待同步;
    if(!str(t.结算时间))t.结算时间=str(s.世界?.当前时间);
    if(!str(t.完成依据).trim())t.完成依据=str(options.note,200)||'玩家确认奖励已领并手动核销归档（未由脚本重复发放贡献）';
    t._手动归档={方式:'已领奖核销归档',时间:str(s.世界?.当前时间),原状态:prevStatus,未发贡献:true};
    if(x.追踪任务===id)delete x.追踪任务;
    return {data:next,changed:true,label:t.名称||id,status:'已完成',mode};
  }
  function settleTask(data,id,options={}){const next=clone(data),s=next.stat_data;check(s);const x=extension(s),t=x.任务?.[id];if(!t)return {data:next,changed:false};if(pendingStages(t))throw new Error('尚有未兑现的验收节点，不能整单结算。');if(t._已结算===true){if(['进行中','待结算','待确认接取'].includes(t.状态)){t.状态='已完成';delete t._防重待核对;delete t._正文待同步;if(!str(t.结算时间))t.结算时间=str(s.世界?.当前时间);if(x.追踪任务===id)delete x.追踪任务;return {data:next,changed:true,label:t.名称,kind:'冲突已修复',consumedGrant:null};}return {data:next,changed:false};}if(t.状态!=='待结算')return {data:next,changed:false};if(elder(s))throw new Error('请向功德堂核对原委托交接。');if(Object.keys(obj(t.验收节点)).length)throw new Error('分期项目按验收节点逐期核对，请勿结算整笔总赏。');if(t._防重待核对)throw new Error(str(t._防重待核对));const p=obj(t._接取凭证);
    const missing=missingTaskEvidence(t);
    if(missing)throw new Error(missing.label+'。请点「核对补录」。');
    const g=p.等级.replace(/级任务|级/g,'');if(['地','天'].includes(g)){if(!str(t.奖励记录)||t.奖励已兑现!==true)throw new Error('非贡献奖励尚待实际兑现并记录。');x.成果[id]={名称:p.名称,说明:t.奖励记录,时间:str(s.世界?.当前时间),来源:'任务奖励'};}else{if(!count(p.奖励贡献)||!count(s.主角.宗门贡献+p.奖励贡献))throw new Error('贡献奖励无法保存。');if(taskExplicitPaid(t)){t._已结算=true;t._防重结算='原卡已标明入账';delete t._正文待同步;t.状态='已完成';t.结算时间=str(s.世界?.当前时间);if(x.追踪任务===id)delete x.追踪任务;return {data:next,changed:true,label:t.名称,kind:'原卡已发防重归档',consumedGrant:null};}if(options.taskConfirmedPaid===true){const grants=normalizeGrants(options);const claimed=claimGrant(grants,p.奖励贡献,id);if(claimed){t._已结算=true;t._防重结算='原卡入账一一对应防重（'+claimed.id+'）';t._入账对应={入账编号:claimed.id,金额:claimed.amount,任务编号:id,来源:'原卡'};delete t._正文待同步;t.状态='已完成';t.结算时间=str(s.世界?.当前时间);if(x.追踪任务===id)delete x.追踪任务;return {data:next,changed:true,label:t.名称,kind:'原卡已发防重归档',consumedGrant:{grantId:claimed.id,amount:claimed.amount,taskId:id}};}t._防重待核对='正文或本轮记录提及贡献已入账，但未匹配到独立未核销的原卡入账记录；已暂停结算，请核对余额后手动处理。';throw new Error(t._防重待核对);}delete t._防重待核对;delete t._正文待同步;s.主角.宗门贡献+=p.奖励贡献;t._入账对应={金额:p.奖励贡献,任务编号:id,来源:'脚本结算',...(Number.isInteger(options.floor)?{楼层:options.floor}:{})};}t._已结算=true;t.状态='已完成';t.结算时间=str(s.世界?.当前时间);if(x.追踪任务===id)delete x.追踪任务;return {data:next,changed:true,label:t.名称,kind:['地','天'].includes(g)?'非贡献奖励':'贡献奖励',consumedGrant:null};}
  function removeNews(data,id){
    const next=clone(data),s=next.stat_data;
    if(!member(s)||!role(s))throw new Error('正式万法宗身份尚待核对。');
    if(!safe(id))throw new Error('消息编号无效。');
    const x=extension(s),item=x.闻讯?.[id];
    if(!item)return {data:next,changed:false,label:''};
    const label=str(item.标题)||id;
    delete x.闻讯[id];
    return {data:next,changed:true,label};
  }
  function clearNews(data){
    const next=clone(data),s=next.stat_data;
    if(!member(s)||!role(s))throw new Error('正式万法宗身份尚待核对。');
    const x=extension(s),keys=collection(x,'闻讯').map(([id])=>id);
    if(!keys.length)return {data:next,changed:false,count:0};
    for(const k of keys)delete x.闻讯[k];
    return {data:next,changed:true,count:keys.length};
  }
  function canRemoveSchedule(s,id){
    if(!safe(id))return false;
    const item=extension(s).日程?.[id];
    if(!item||typeof item!=='object'||Array.isArray(item))return false;
    return !item.关联活动&&!item.关联课业;
  }
  function removeSchedule(data,id){
    const next=clone(data),s=next.stat_data;
    if(!member(s)||!role(s))throw new Error('正式万法宗身份尚待核对。');
    if(!canRemoveSchedule(s,id))throw new Error('仅支持删除个人日程记录，固定会期或关联事项不可直接移除。');
    const x=extension(s),item=x.日程[id],label=str(item.标题||item.名称)||id;
    delete x.日程[id];
    if(x.日程标记&&Object.hasOwn(x.日程标记,id))delete x.日程标记[id];
    return {data:next,changed:true,label};
  }
  function removeCourse(data,id){
    const next=clone(data),s=next.stat_data;
    if(!member(s)||!role(s))throw new Error('正式万法宗身份尚待核对。');
    if(!safe(id))throw new Error('课业编号无效。');
    const x=extension(s),item=x.课业?.[id];
    if(!item)return {data:next,changed:false,label:''};
    const label=str(item.名称||item.标题)||id;
    delete x.课业[id];
    return {data:next,changed:true,label};
  }
  function canRemoveReceipt(s,id){
    if(!safe(id))return false;
    const r=extension(s).办理?.[id];
    return Boolean(r&&r.状态==='已撤销');
  }
  function removeReceipt(data,id){
    const next=clone(data),s=next.stat_data;
    if(!member(s)||!role(s))throw new Error('正式万法宗身份尚待核对。');
    if(!canRemoveReceipt(s,id))throw new Error('仅允许删除已撤销的办理废单，已办理或进行中的凭据不可删除。');
    const x=extension(s),r=x.办理[id],label=str(r._凭证?.名称||r.名称)||id;
    delete x.办理[id];
    return {data:next,changed:true,label};
  }
  function canRemoveCatalog(s,id){
    if(!safe(id))return false;
    const x=extension(s);
    if(!x.目录?.[id])return false;
    return !collection(x,'办理').some(([,r])=>openReceipt(r)&&r._凭证?.对象===id);
  }
  function removeCatalog(data,id){
    const next=clone(data),s=next.stat_data;
    if(!member(s)||!role(s))throw new Error('正式万法宗身份尚待核对。');
    if(!safe(id)||!extension(s).目录?.[id])return {data:next,changed:false,label:''};
    if(!canRemoveCatalog(s,id))throw new Error('该目录项存在未结办理申请，请先撤销或办结后再删除。');
    const x=extension(s),label=str(x.目录[id].名称)||id;
    delete x.目录[id];
    return {data:next,changed:true,label};
  }
  function removeStudy(data,id){
    const next=clone(data),s=next.stat_data;
    if(!member(s)||!role(s))throw new Error('正式万法宗身份尚待核对。');
    if(!safe(id))throw new Error('研习编号无效。');
    const x=extension(s),item=x.研习?.[id];
    if(!item)return {data:next,changed:false,label:''};
    const label=str(item.名称||item.标题)||id;
    delete x.研习[id];
    return {data:next,changed:true,label};
  }
  function canRemoveTask(s,id){
    if(!safe(id))return false;
    const t=extension(s).任务?.[id];
    if(!t||t._已结算===true)return false;
    if(t.状态==='待接取'&&!t._接取凭证&&!t._接取申请)return true;
    if(['放弃','已放弃','已取消'].includes(t.状态)&&!Object.keys(obj(t.验收节点)).length)return true;
    return false;
  }
  function removeTask(data,id){
    const next=clone(data),s=next.stat_data;
    if(!member(s)||!role(s))throw new Error('正式万法宗身份尚待核对。');
    if(!canRemoveTask(s,id))throw new Error('仅允许删除未接取委托或无分期兑现记录的已放弃任务；已接、待结算与已完成任务不可删除。');
    const x=extension(s),t=x.任务[id],label=str(t.名称)||id;
    delete x.任务[id];
    if(x.追踪任务===id)delete x.追踪任务;
    return {data:next,changed:true,label};
  }
  function canRemoveWorkshop(s,id){
    if(!safe(id))return false;
    const x=extension(s),f=x.工坊?.[id];
    if(!f)return false;
    if(f.我的租借&&openLease.includes(f.我的租借.状态))return false;
    return !collection(x,'办理').some(([,r])=>openReceipt(r)&&r._凭证?.类型==='工坊租借'&&r._凭证?.对象===id);
  }
  function removeWorkshop(data,id){
    const next=clone(data),s=next.stat_data;
    if(!member(s)||!role(s))throw new Error('正式万法宗身份尚待核对。');
    if(!safe(id)||!extension(s).工坊?.[id])return {data:next,changed:false,label:''};
    if(!canRemoveWorkshop(s,id))throw new Error('该工坊存在有效租约或未结租借申请，不可直接删除。');
    const x=extension(s),label=str(x.工坊[id].名称)||id;
    delete x.工坊[id];
    return {data:next,changed:true,label};
  }
  const pills={筑基丹:{价:1500,阶:1},凝金丹:{价:15000,阶:1},化婴丹:{价:80000,阶:1},相生神游丹:{价:500000,阶:2},虚合破元丹:{价:3000000,阶:3},天罡合体丹:{战略:true,阶:3},虚灵丹:{战略:true,阶:6}};
  const spiritStones=new Set(['下品灵石','中品灵石','上品灵石','极品灵石','仙灵石']);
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
      const names=Array.isArray(roster)?roster.map(v=>typeof v==='string'?v.normalize('NFKC').trim():''):[];
      const named=new Set(names);
      if(!Number.isSafeInteger(total)||total<1||!count(yes)||yes>total||yes*2<total||!str(result.长老会议记录).trim())
        return '须按本次有效名册核验至少半数赞成。';
      if(!Array.isArray(roster)||names.length!==total||named.size!==total||
        names.some(name=>!/^\p{L}+(?:[·・]\p{L}+)*$/u.test(name)||/^(?:待定|未知|空缺|未填|无)$/.test(name)))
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
    if(['兑换','借阅','拓印','传承','配给','战略申领'].includes(type)){const offer=obj(x.目录?.[id]);if(!safe(offer.名称)||!permitted(s,offer))throw new Error('目录或当前阅览、申领权限尚未满足。');if(spiritStones.has(offer.名称))throw new Error('灵石不经储物袋结算，且宗门贡献不可逆向兑回灵石，请按原卡主角.灵石规则处理。');p.名称=offer.名称;p.分类=str(offer.分类);p.报价=clone(offer);p.数量=Number(options.qty??1);if(!Number.isInteger(p.数量)||p.数量<1||p.数量>99)throw new Error('数量须为1至99。');if(['器物','功法'].includes(p.分类)&&p.数量!==1)throw new Error('器物与功法逐项办理。');const policy=pillPolicy(s,p.名称);if(policy){if(!policy.资格)throw new Error('尚未达到对应丹药申领身份。');p.政策=policy;if(policy.战略&&type!=='战略申领')throw new Error('战略丹药须按战略申领办理。');if(policy.免费&&type!==(policy.战略?'战略申领':'配给'))throw new Error('该身份应走审批配给。');if(!policy.免费&&!policy.战略&&type!=='兑换')throw new Error('应按固定贡献兑换。');if(policy.战略){p.战略流程=2;if(!policy.免费)p.待核价=true;}p.单价=policy.免费?0:policy.价??0;}else{if(!['兑换','借阅','拓印','传承'].includes(type)||offer.方式!==type)throw new Error('目录办理方式已变化。');if(!count(offer.单价))throw new Error('尚未取得明确报价，请先问询。');p.单价=offer.单价;}
      if(type==='借阅'){p.天数=Number(options.days??1);if(!Number.isInteger(p.天数)||p.天数<1||p.天数>366)throw new Error('请核对借阅天数。');if(count(offer.最长天数)&&p.天数>offer.最长天数)throw new Error('超出此卷准许借阅期限。');p.总价=p.单价*(offer.计费单位==='日'?p.天数:1);}else p.总价=p.单价*p.数量;
      if(!count(p.总价))throw new Error('申请金额超出范围。');if(p.总价>s.主角.宗门贡献)throw new Error('宗门贡献不足。');if(count(offer.库存)&&offer.库存<p.数量)throw new Error('当前库存不足。');
    }else if(type==='归还'){const b=x.借阅?.[id];if(!isBorrowed(b))throw new Error('此卷不在借阅中。');p.名称=b.名称;
    }else if(type==='工坊租借'){const f=x.工坊?.[id];if(!f||!permitted(s,f))throw new Error('场地、权限或报价尚待核对。');p.名称=str(f.名称);p.月数=Number(options.months??1);const fee=workshopPrice(s,f,p.月数);if(!fee.有效)throw new Error(fee.说明);p.单价=fee.单价;p.总价=fee.总价;p.免租月数=fee.免租月数;p.配额扣减=fee.配额扣减;p.报价=clone(f);if(p.总价>s.主角.宗门贡献)throw new Error('租借贡献不足。');
    }else throw new Error('不支持的办理类型。');
    x.办理[rid]={编号:rid,状态:'待确认',申请时间:str(s.世界?.当前时间),_凭证:p,说明:'',结果:{}};return {data:next,receipt:x.办理[rid]};
  }
  function grant(s,p,result){const name=str(result.名称||p.名称,150);if(!safe(name)||name!==p.名称)throw new Error('所得名称与申请不一致。');if(spiritStones.has(name))throw new Error('灵石不经储物袋结算，请按原卡主角.灵石规则处理。');const kind=p.类型==='传承'?'功法':p.分类;let field,value;if(kind==='功法'){if(p.类型!=='传承'||result.已习得!==true||!str(result.类型)||str(result.描述).length<30)throw new Error('实际传承尚未完成或功法结果不完整。');field='功法';value={类型:result.类型,境界:str(result.境界)||'入门',熟练度:0,描述:result.描述};}else if(kind==='器物'){if(!str(result.等级)||!str(result.类型)||str(result.描述).length<30)throw new Error('器物结果不完整。');field='器物';value={等级:result.等级,类型:result.类型,损耗度:0,状态:str(result.状态)||'正常',描述:result.描述};}else{if(!str(result.描述))throw new Error('物资描述尚未补齐。');field='储物袋';value={描述:result.描述,数量:p.数量};}const bag=obj(s.主角[field]);s.主角[field]=bag;if(own(bag,name)){if(field!=='储物袋')throw new Error('已有同名功法或器物，请核对处理方式。');if(!count(bag[name].数量)||!count(bag[name].数量+value.数量))throw new Error('原物品数量无效。');value.数量+=bag[name].数量;}Object.defineProperty(bag,name,{value,writable:true,enumerable:true,configurable:true});}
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
  function activityPending(e) {
    if(!e||typeof e!=='object')return false;
    if(['待结算','待分配'].includes(e.状态)&&e.奖酬已兑现!==true&&e.交接已办结!==true||e.状态==='待交接'&&e.交接已办结!==true)return true;
    if(Object.values(e.展品||{}).some(t=>t&&['待交还','待交付','待交接','待验收','待归还'].includes(t.交接状态)))return true;
    return [e.待办事项,e.奖酬,e.交接事项].some(rows=>Object.values(rows||{}).some(t=>['待兑现','待交付','待交接','待验收'].includes(t?.状态)));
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
  function summary(s){const x=extension(s);return '【万法机关令｜当前实际记录】\n'+JSON.stringify({身份:s?.主角?.宗门,境界:s?.主角?.境界,贡献:s?.主角?.宗门贡献,名籍:x.名籍,入门:x.入门,任务:Object.fromEntries(collection(x,'任务').filter(([,t])=>['待确认接取','进行中','待结算'].includes(t.状态))),办理:Object.fromEntries(collection(x,'办理').filter(([,r])=>['待确认','已批准'].includes(r.状态))),当前研习:Object.fromEntries(collection(x,'研习').slice(0,3)),当前大比:tournament(s),日程:agenda(s).slice(0,12)})+'\n界面申请的扣款、发货和普通任务贡献由脚本一次结算；任务核销须同轮把对应任务状态改为待结算并写明完成依据（勿仅正文核销而状态停在持续进行）。若原卡已直接加贡献，同条写状态=已完成且原卡已发贡献=true，严禁重复修改同笔主角贡献或物品。地天级任务不发贡献；其实际所得由原卡自然剧情记录，脚本只归档已兑现的奖励说明。待核对者仅查既有个人记录；入门、正式宗籍、境界和圣位格局依已确认剧情登记。';}
  function practiceAction(s,kind){if(!['继续修炼','请教师尊','调养恢复','服丹与突破准备','核对近期安排'].includes(kind))throw new Error('未知修行行动。');const p=obj(s.主角),x=extension(s),pillNames=Object.keys(pills).filter(n=>count(p.储物袋?.[n]?.数量)&&p.储物袋[n].数量>0);const requests={继续修炼:'我想继续修炼，请先核对实际境界、当前修为、已有功法、可用场所和后天灵根等效档位；说明本轮适用的耗时与条件，时间和修为按原卡规则结算，不因点开界面增加修为。档位未确认先核验，正常突破不压制。',请教师尊:'我想请教师尊或现有讲师，请按已确认师承和实际境界整理当前疑问，提供适合我当前基础的讲解；未知师承先核对，不虚构拜师或直接学会高阶功法。',调养恢复:'我想调养恢复，请先核对实际伤势、生命灵力神识精血、可用资源与休息条件，说明适用耗时，再按原卡规则演绎恢复，不凭按钮瞬间回满。',服丹与突破准备:'我想核对已有丹药的服用与突破准备。目前机关令识别到实际持有：'+(pillNames.join('、')||'暂无已确认的本宗破境丹药')+'。请先核对实物、修为、适用境界、丹药用途及突破条件，说明风险和准备，不替我直接服药、消耗物品或突破；由我选择后按原卡处理。',核对近期安排:'请根据我的实际身份、境界、师承和地点，一次核对近期少量可参加课业、已接委托及可用设施；仅记录已经确认的安排，未知日期、报价、配额与库存保留待核对，不新增入门奖励或覆盖已有任务。'};return {text:requests[kind],details:{类型:'个人修行',操作:kind,身份:role(s),境界:p.境界||'',师承:x.名籍?.师承||''}};}
  function permissionReason(s,item){
    if(!item||typeof item!=='object')return '记录已变化，请刷新核对。';
    const position=role(s),floor=Number(item.层数||0);
    if(!position)return '当前正式万法宗身份尚待核对。';
    if(!Number.isInteger(floor)||floor<0||floor>10)return '楼层信息无效，请先核对目录。';
    const holder=str(item.特许对象||item.获准人).trim();
    const hasPermission=item.已获特许===true&&(!holder||holder===str(s.主角?.姓名).trim());
    const maxFloor=bookFloor(s);
    if(floor>maxFloor&&!(floor===10&&position==='大长老'&&hasPermission)){
      return '当前身份「'+position+'」最高可阅览第'+maxFloor+'层，此卷位于第'+floor+'层。';
    }
    if(item.最低境界&&realm(s)<realm({主角:{境界:item.最低境界}})){
      return '需要达到「'+item.最低境界+'」及以上境界（当前：'+(str(s.主角?.境界)||'未记录')+'）。';
    }
    const eligible=Array.isArray(item.准入身份)?item.准入身份:item.准入身份?[item.准入身份]:[];
    if(eligible.length&&!eligible.includes(position)){
      return '此项仅限「'+eligible.join('、')+'」办理（当前身份：'+position+'）。';
    }
    if(item.最低身份){
      const minimum=rank({主角:{宗门:'万法宗'+item.最低身份}});
      if(!minimum||rank(s)<minimum)return '需要「'+item.最低身份+'」及以上身份（当前：'+position+'）。';
    }
    const isSeventhVolume=floor===7&&(item.方式===undefined||['借阅','拓印','传承','查阅'].includes(item.方式)||['功法','典籍','阵图','机关图谱','秘卷','丹方','符箓'].includes(item.分类));
    if(isSeventhVolume&&position!=='宗主'){
      const cleanMentor=v=>typeof v==='string'?v.trim().replace(/(?:传法大长老|客卿长老|大长老|长老)$/u,''):'';
      const mentor=cleanMentor(extension(s).名籍?.师承);
      const owner=str(item.所属长老||item.师承||item.所属师承).trim();
      const owners=[item.所属长老,item.师承,item.所属师承].filter(Boolean);
      const match=owners.length>0&&/^[\u3400-\u9fff]{2,12}$/.test(mentor)&&
        !/待定|未知|待核|未定|无师|自修|自学|自习|未拜/.test(mentor)&&owners.every(v=>cleanMentor(v)===mentor);
      if(!hasPermission&&!match){
        if(item.已获特许===true&&holder&&holder!==str(s.主角?.姓名).trim())return '该卷特许对象为「'+holder+'」，与当前角色姓名不符。';
        if(owner)return '第七层师承密卷，需师承「'+owner+'」或取得长老特许授权。';
        return '第七层师承密卷默认逐卷核验，请先确认所属师承或申请特许授权。';
      }
    }
    if(item.需特许===true&&!hasPermission){
      if(item.已获特许===true&&holder)return '此项特许对象为「'+holder+'」，与当前角色不符。';
      return '此项需先取得明镜阁或所属长老特许。';
    }
    const policy=pillPolicy(s,item.名称);
    if(policy&&!policy.资格){
      if(item.名称==='虚灵丹')return '虚灵丹仅限合体期及以上宗门成员申领。';
      const need=policy.阶===3?'真传弟子':policy.阶===2?'内门弟子':'外门弟子';
      return '「'+item.名称+'」常规需「'+need+'」及以上身份（圣位/长老亲传可走审批配给）。';
    }
    return '';
  }
  function taskBlockReason(s,t){
    if(!member(s))return '正式宗籍尚待核对。';
    if(elder(s))return '明镜阁长老仅承担高阶职事，不接取常规任务。';
    const mine=taskGrade(s),actualRealm=realm(s);
    if(actualRealm<1)return '需先核对当前修为（炼气期及以上可接任务）。';
    if(t.最低境界&&actualRealm<realm({主角:{境界:t.最低境界}}))return '此委托要求「'+t.最低境界+'」及以上境界（当前：'+(str(s.主角?.境界)||'未记录')+'）。';
    const grade=str(t.等级,10).replace(/级任务|级/g,'');
    if(grade===mine)return '';
    const levels=['凡','黄','玄','地','天'],mi=levels.indexOf(mine),gi=levels.indexOf(grade);
    if(['凡','黄'].includes(mine)&&gi===mi+1){
      const lacks=[];
      if(t.越阶许可!==true)lacks.push('越阶许可');
      if(!str(t.批准人))lacks.push('执事批准人');
      if(t.免责灵契已签!==true)lacks.push('免责灵契');
      return lacks.length?'越一阶接取'+grade+'级任务，需先向执事补齐：'+lacks.join('、')+'。':'';
    }
    return '当前身份「'+role(s)+'」对应'+mine+'级委托，此项为'+grade+'级任务，超出常规接取范围。';
  }
  function pendingReason(s){
    const raw=str(s?.主角?.宗门).trim(),n=obj(extension(s).名籍);
    const st=str(n.宗籍状态).trim(),reg=str(n.正式宗籍).trim(),normReg=normalizeRegisteredRank(reg);
    if(isOtherSectTitle(raw)&&(st==='在籍'||st==='待核对'||normReg)){
      return '主变量宗门当前为「'+raw+'」，但万法宗旧名籍仍记录为「'+(st||'在籍')+(reg?' · '+reg:'')+'」。请核对是否已转宗或需恢复原籍。';
    }
    const namedRank=sectTitleRole(raw);
    if(st==='在籍'&&normReg&&namedRank&&normReg!==namedRank){
      return '主变量宗门「'+raw+'」与扩展名籍「'+reg+'」所指档位不一致，已暂停办理以待核对。';
    }
    if(/候选|候补|拟任|预备|待册封|待确认|待核对/.test(raw)){
      return '当前称谓「'+raw+'」尚属候选或待确认状态，完成正式授位/登记后开放全部功能。';
    }
    if(st==='在籍'&&!normReg){
      return '名籍状态为「在籍」，但「正式宗籍」为空或非标准九档位（当前：'+(reg||'空')+'），请补登核实。';
    }
    if(/^(?:万法宗|万法明镜阁)/.test(raw)&&!namedRank){
      return '宗门称谓「'+raw+'」无法直接对应九种正式宗籍，请核对或通过「修正宗门称谓」确认。';
    }
    return '当前宗门名籍记录不完整或存在差异，核验确认后将开放全部功能。';
  }
  const core={ROOT,own,obj,clone,str,safe,count,extension,inSect,locationScope,roles,normalizeRegisteredRank,isOtherSectTitle,member,registration,registrationRecovery,pendingReason,leaseHandoffs,leaseHandoffRequest,requestedLeaseHandoff,role,elder,special,saint,updateAllowed,realm,rank,collection,isBorrowed,blank,seed,check,parseDate,dateInfo,dateValue,formatDate,addMonths,stamp,DAY,monthKey,shiftMonth,bookFloor,permitted,permissionReason,taskGrade,taskAllowed,taskBlockReason,validateReward,accept,cancelAccept,adoptStoryTasks,taskDirectPaid,pendingStages,canManualVerifyArchive,taskIssue,reconcileTasks,archiveTask,settleTask,removeNews,clearNews,canRemoveSchedule,removeSchedule,removeCourse,canRemoveReceipt,removeReceipt,canRemoveCatalog,removeCatalog,removeStudy,canRemoveTask,removeTask,canRemoveWorkshop,removeWorkshop,pills,pillPolicy,strategicStep,openReceipt,workshopPrice,quote,request,settle,confirmPrice,agenda,dayAgenda,monthRows,nextTournament,calendarConflicts,eventKind,exchangeRaceDelay,activityPending,tournament,tournamentAction,practiceAction,summary};
  return Object.assign(core,{sectTitleRole,excludedSectTitle},typeof createWanfaJourneyCore==='function'?createWanfaJourneyCore(core):{});
}
function createWanfaUpdater(C){
  'use strict';
  const ROOT='万法宗',MODES=['body','extra','api'],danger=new Set(['__proto__','prototype','constructor']);
  const fields=new Set([...Object.keys(C.blank()),'后天灵根','追踪任务','圣位晋升','傀儡名册','嫣雨烟往来']);
  function config(value={},fallback='body'){
    return {mode:MODES.includes(value.mode)?value.mode:fallback,url:C.str(value.url).trim(),key:C.str(value.key),model:C.str(value.model).trim(),tokens:Math.max(256,Math.min(16000,Math.floor(Number(value.tokens)||4000))),automatic:value.automatic!==false};
  }
  function validate(value){const s=config(value);if(s.mode==='api'){let url;try{url=new URL(s.url);}catch{throw new Error('请填写完整的 API 地址。');}if(!['https:','http:'].includes(url.protocol)||url.username||url.password)throw new Error('API 地址须为 HTTP 或 HTTPS，密钥请单独填写。');const cleaned=url.toString().replace(/\/chat\/completions\/?$/i,'').replace(/\/+$/,'');s.url=cleaned;if(!s.model)throw new Error('请填写模型名称。');}return s;}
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
  function parseApiJsonCandidate(raw){
    const data=JSON.parse(unfence(raw));
    const result=Array.isArray(data)?data:data?.json_patch;
    if(!Array.isArray(result))throw new Error('独立更新须返回 JSONPatch 数组。');
    return result;
  }
  function extractBareJsonPatches(source){
    const matches=[...source.matchAll(/<JSON_?Patch\b[^>]*>([\s\S]*?)<\/JSON_?Patch>/gi)];
    if(!matches.length)return null;
    const patches=[];
    for(const m of matches){
      const value=JSON.parse(unfence(m[1]));
      if(!Array.isArray(value))throw new Error('变量更新应为 JSONPatch 数组。');
      patches.push(...value);
    }
    return patches;
  }
  function extractFencedJson(source){
    const matches=[...source.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)];
    if(!matches.length)return null;
    let lastError;
    for(let i=matches.length-1;i>=0;i--){
      try{return parseApiJsonCandidate(matches[i][1]);}catch(error){lastError=error;}
    }
    if(lastError)throw lastError;
    return null;
  }
  function extractInlineJson(source){
    const trimmed=unfence(source);
    if(trimmed.startsWith('[')||trimmed.startsWith('{'))return parseApiJsonCandidate(trimmed);
    const candidates=[];
    for(let i=0;i<source.length;i++){
      if(source[i]==='['||source[i]==='{'){
        const end=jsonEnd(source,i);
        if(end>i+1){candidates.push(source.slice(i,end));i=end-1;}
      }
    }
    let lastError;
    for(let i=candidates.length-1;i>=0;i--){
      try{return parseApiJsonCandidate(candidates[i]);}catch(error){lastError=error;}
    }
    if(lastError)throw lastError;
    return parseApiJsonCandidate(source);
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
    const bare=extractBareJsonPatches(source);
    if(bare)return bare;
    const fenced=extractFencedJson(source);
    if(fenced)return fenced;
    return extractInlineJson(source);
  }
  function extractContributionOps(text){
    const deltas=[],patchedTaskIds=[];
    let replaced=false;
    if(typeof text!=='string'||!text.trim())return {deltas,replaced,patchedTaskIds};
    const source=cleanSource(text),found=blocks(source);
    const allOps=[];
    for(const row of found){
      for(const candidate of row.patches){
        try{const value=JSON.parse(unfence(candidate.raw));if(Array.isArray(value))allOps.push(...value);}catch{}
      }
    }
    if(!allOps.length){
      for(const m of source.matchAll(/<JSON_?Patch\b[^>]*>([\s\S]*?)<\/JSON_?Patch>/gi)){
        try{const value=JSON.parse(unfence(m[1]));if(Array.isArray(value))allOps.push(...value);}catch{}
      }
    }
    for(const op of allOps){
      if(!op||typeof op!=='object')continue;
      const p=String(op.path||'');
      if(p==='/主角/宗门贡献'||p==='主角.宗门贡献'){
        if(op.op==='delta'&&C.count(op.value)&&op.value>0)deltas.push(op.value);
        else if(['add','replace','insert'].includes(op.op))replaced=true;
      }
      const tm=/^\/万法宗\/任务\/([^/]+)/.exec(p);
      if(tm)patchedTaskIds.push(tm[1].replace(/~1/g,'/').replace(/~0/g,'~'));
    }
    for(const m of source.matchAll(/_\.add\(\s*['"`](?:\/?主角[./]宗门贡献)['"`]\s*,\s*(\d+)\s*\)/g)){
      const n=Number(m[1]);if(C.count(n)&&n>0)deltas.push(n);
    }
    if(/_\.(?:set|assign)\(\s*['"`](?:\/?主角[./]宗门贡献)['"`]/.test(source))replaced=true;
    return {deltas,replaced,patchedTaskIds:[...new Set(patchedTaskIds)]};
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
    for(const [id,before] of C.collection(data.stat_data?.[ROOT],'任务')){
      if(Object.keys(before?.验收节点||{}).length&&!s[ROOT]?.任务?.[id])throw new Error('分期任务须保留验收记录。');
    }
    for(const [id,t] of C.collection(s[ROOT],'任务')){
      const before=data.stat_data?.[ROOT]?.任务?.[id];
      if(JSON.stringify(before)===JSON.stringify(t))continue;
      const previous=before?.验收节点;
      if(previous&&Object.keys(previous).some(key=>!Object.hasOwn(t.验收节点||{},key)||
        (previous[key]?.状态==='已兑现'&&t.验收节点[key]?.状态!=='已兑现')))
        throw new Error('分期任务不得移除验收节点或撤销已兑记录。');
      if(C.pendingStages(t)&&['已完成','已归档','已结算','已核销','待结算'].includes(t.状态)){
        if(t.状态==='待结算')t.状态='进行中';
        else throw new Error('分期任务尚有未兑现的验收节点，不能整单核销。');
      }
    }
    for(const field of ['任务','办理'])for(const [id,old]of C.collection(data.stat_data?.[ROOT],field)){
      if(old._已结算===true||old.状态==='已完成'){const fresh=s[ROOT]?.[field]?.[id];if(!fresh||fresh.状态!=='已完成')throw new Error('已结算记录不能回退或删除。');}
      if(field==='任务'&&['放弃','已放弃','已取消'].includes(old.状态)){const fresh=s[ROOT]?.任务?.[id];if(!fresh||!['放弃','已放弃','已取消'].includes(fresh.状态))throw new Error('已放弃任务不能改回进行中或待结算，避免重复结算。');}
    }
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
        key==='正式宗籍'?C.normalizeRegisteredRank(value)===legacy:key==='宗籍状态'?value==='在籍':!old[key]||old[key]===value));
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
    return {generation_id:generationId,should_stream:false,max_chat_history:0,...(c?{custom_api:{apiurl:c.url,key:c.key,model:c.model,source:'openai',max_tokens:c.tokens,temperature:0.3}}:{}),ordered_prompts:[{role:'system',content:'你只负责依据已发生剧情维护万法宗扩展资料。只输出合法的 JSONPatch 数组；没有变化输出 []，不要附加解释文字或多余标签。只允许修改 /万法宗/集合/条目 及其子字段。不能改原卡变量、不能改任何下划线凭据、不能清空集合或已接任务，不推进剧情、不新增未经演绎的交易或奖励。以当前状态为准，只写必要差异。'+(reroll?'这是当前回复的变量重跑。以当前已保存数据为基线，仅补齐或修正本轮有剧情依据的绝对值，不使用 delta，不重新创建已有任务、借阅或办理，不重复结算。':'')+tagGuidance+'\n'+r},{role:'user',content:'当前状态：'+JSON.stringify(state)+'\n最近剧情：'+JSON.stringify(history)}]};
  }
  return {config,validate,channel,instruction,extract,extractContributionOps,narrative,apply,applyOnce,registrationOperations,ownCommand,filter,request};
}
function createWanfaSectRepair(C,U){
  'use strict';
  const titles=Object.fromEntries([...C.roles,'客卿长老','传法大长老'].map(rank=>[
    rank,(['长老','客卿长老','传法大长老','大长老'].includes(rank)?'万法明镜阁':'万法宗')+rank
  ]));
  const options=Object.values(titles);
  const rankWords=Object.keys(titles).sort((a,b)=>b.length-a.length).join('|');
  const mentorNames='玄清|许千寻|洛静澜|祝炽岚|碧月|帝昊|岳千颜|夜照寒|玉音子|毕桃桃';
  const mentor='(?:(?:万法宗|万法明镜阁|明镜阁)?(?:传法大长老|客卿长老|大长老|长老|宗主)?(?:'+mentorNames+')(?:长老|宗主)?|(?:万法宗(?:宗主|长老)|(?:万法)?明镜阁(?:传法大长老|客卿长老|大长老|长老))(?:[\\u3400-\\u9fff]{2,3})?)';
  const uncertain=/候选|候补|预备|拟任|拟授|拟收|待核|待定|待任|考察|备选|提名|待册封/;
  const notFact=/尚未|还未|并未|没有|并非|不是|未曾|未能|未获|未被|不曾|无意|冒充|自称|假扮|打算|想要|希望|准备|打听|据说|听说|传言|传闻|谣言|误以为|提议|愿意|声称|自封|考虑|预计|想拜|想收|要不要|原本是|从前是|曾是|本是/;
  const tentative=/如果|假如|假设|倘若|要是|一旦|是否|或许|或可|可能|有望|将来|日后|届时|有朝一日|到时候|[?？]|若(?=[你我您])|要想|只要|若能/;
  const sect='(?:万法宗|(?:万法宗)?(?:万法)?明镜阁|本宗)';
  const namedSect=/万法宗|万法明镜阁/;
  const outsiders=/散修|无门无派|无门派|无所属宗门|外宗|来访|访学|临时客居|交流使者|交流弟子|尚未入门|待入宗|待入门|已退门|已退派|已离宗|已退籍|已被废黜/;
  const tokenNames={
    外门弟子:['万法宗外门弟子令牌'],内门弟子:['万法宗内门弟子令牌'],真传弟子:['万法宗真传弟子令牌'],
    长老亲传:['万法宗长老亲传令牌'],圣子:['万法宗圣子令','万法宗圣子令牌'],
    圣女:['万法宗圣女令','万法宗圣女令牌'],长老:['明镜阁长老令']
  };
  const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const done='(?:现(?:在|为)?|业已|已经|已然|已|正式|终于|如今|当众|刚刚|刚|亲自|亲口|确已|被|获)*';
  const visibleCache=new Map();
  let cachedChat;
  function visibleText(m){
    const cached=visibleCache.get(m.message_id);
    if(cached?.source===m.message)return cached.text;
    const source=String(m.message??'');
    const text=(source.includes('<')?U.narrative(source):source)
      .replace(/<(analysis|think|updatevariable|json_?patch|script|style|details)\b[^>]*>[\s\S]*?(?:<\/\1\s*>|$)/gi,'\n')
      .replace(/```[\s\S]*?(?:```|$)|`[^`\n]*`/g,'\n').replace(/^\s*>[^\n]*/gm,'\n')
      .replace(/<\/?(?:p|div|br)\b[^>]*>/gi,'\n').replace(/<[^>\n]+>/g,'');
    visibleCache.set(m.message_id,{source:m.message,text});return text;
  }
  function patterns(actor){
    const accepted='(?:收了?'+actor+'(?:为|作|做)(?:自己的|门下|座下)?(?:亲传(?:弟子)?|弟子|徒弟|徒)|将'+actor+'收(?:为亲传(?:弟子)?|为徒|入门下))';
    const grant='(?:登记为|登记成|录为|列为|成为|成了|册立为|册封为|授予|授为|晋升为?|升任|晋为|任命为|获任|任为|受聘为|担任|正式任|身份为|身为|就是|已是|只是|仅是|是)';
    const masterPupil='(?:宗主|(?:传法大|客卿|大)?长老)(?:(?:'+mentorNames+'))?(?:的|座下|门下)?(?:亲传(?:弟子)?|真传(?:弟子)?|弟子)';
    const title='(?:'+sect+'[·・的\\s]*)?(?:新任|新晋)?('+masterPupil+'|'+rankWords+')(?=$|[\\s。.!！：:“”「」『』；;（(、了啦呢])';
    return {
      quit:new RegExp(actor+done+'(?:退出|离开宗籍|脱离|叛出|辞别宗籍)[了]?万法宗|'+actor+done+'(?:从万法宗除籍|逐出万法宗|万法宗除籍)|万法宗(?:已|正式)?将'+actor+'(?:除籍|逐出)'),
      join:new RegExp(actor+done+'(?:拜入|加入|入籍|入了|入列)(?:了)?万法宗|万法宗'+done+'接纳'+actor+'入门'),
      pendingMentor:new RegExp(actor+'(?:尚未|还未|还没|并未|没有)(?:正式)?拜(?:入)?'+mentor+'(?:为师|门下)|'+mentor+'(?:尚未|还未|还没|并未|没有)(?:正式)?'+accepted),
      pendingRank:new RegExp(actor+'(?:目前|现在|眼下|仍然|仍|还)?(?:(?:只是|仅是|只算是)(?:万法宗)?(?:核心)?('+rankWords+'|真传)(?:候选|候补|预备|待册封)|(?:尚未成为|尚未获授|尚未被册封为)(?:万法宗)?('+rankWords+'))'),
      rank:new RegExp(actor+done+'(?:(?:由|被)?'+sect+done+')?'+grant+title+'|(?:将|把)'+actor+done+grant+title+'|(?:授予|册封|册立|任命|擢升|登记|录取|收录)'+actor+'(?:的身份)?为?'+title),
      mentor:new RegExp(mentor+done+accepted+'|'+actor+done+'(?:拜(?:了)?'+mentor+'为师|拜[入在]'+mentor+'(?:的)?(?:座下|门下)|(?:由|被)'+mentor+done+'收(?:为亲传(?:弟子)?|为徒|入门下))'),
      localMentor:new RegExp('(?:宗主|长老)'+done+accepted+'|'+actor+done+'拜(?:了)?(?:宗主|长老)为师'),
      follow:new RegExp('^(?:遂|并|从此|就此|现|正式|并正式)*'+grant+title)
    };
  }
  function storyEvidence(messages, floor, player, local){
    const name=typeof player==='string'&&player.trim()?escape(player.trim()):'';
    const actor=pronouns=>'(?:'+[name,...pronouns,'玩家','主角','\\{\\{user\\}\\}'].filter(Boolean).join('|')+')';
    const matchers={assistant:patterns(actor(['你','您'])),user:patterns(actor(['我']))};
    let rankHint=null,membership=null;
    const doubts=new Map(),result=(rank,member,left=null)=>({rank,member,left,doubts});
    for(let index=messages.length-1;index>=0;index--){
      const m=messages[index];
      if(!Object.hasOwn(matchers,m?.role)||m.is_hidden||Number(m.message_id)>Number(floor))continue;
      if(!/宗|长老|弟子|[真亲]传|[内外]门|圣[子女]|拜|为徒|门下|座下/.test(m.message))continue;
      const matcher=matchers[m.role];
      let visible=visibleText(m).replace(/(?:对|朝|向|问)([\u3400-\u9fff]{1,12}?)(?:说|说道|问道|道|喊道)[：:]?[“「『]([^”」』]*)[”」』]/g,
        (whole,listener)=>['你','您','玩家','主角',player].some(w=>w&&listener.includes(w))?whole:'');
      if(m.role==='user')visible=visible.replace(/[「“『"]([^」”』"\n]*我[^」”』"\n]*)[」”』"]/g,'');
      for(const sentence of visible.match(/[^。！？!?；;\n]+[。！？!?；;]?/g)?.reverse()||[]){
        if(tentative.test(sentence))continue;
        const clauses=sentence.replace(/[。；;!！]$/,'').split(/[，,]/);
        for(let i=clauses.length-1;i>=0;i--){
          const line=clauses[i].trim();
          if(m.role==='user'&&/[「“『"][^」”』"]*我/.test(line))continue;
          const cite={label:'第 '+m.message_id+' 楼'+(m.role==='user'?' · 玩家叙述':' · 剧情'),text:(sentence.length<=180?sentence.trim():line).slice(0,180)};
          const pending=matcher.pendingRank.exec(line)?.slice(1).find(Boolean);
          const unconfirmed=matcher.pendingMentor.test(line)?'长老亲传':pending==='真传'?'真传弟子':pending;
          if(unconfirmed&&!doubts.has(unconfirmed))doubts.set(unconfirmed,cite);
          if(notFact.test(line))continue;
          if(matcher.quit.test(line))return membership?result(rankHint,membership):result(null,null,cite);
          const joined=matcher.join.test(line);
          if(joined&&!membership)membership=cite;
          if(uncertain.test(line))continue;
          const priorJoin=i>0&&!notFact.test(clauses[i-1])&&matcher.join.test(clauses[i-1]);
          const match=matcher.rank.exec(line)||(priorJoin&&matcher.follow.exec(line));
          const appointed=match&&match.slice(1).find(Boolean);
          const knownMaster=matcher.mentor.test(line);
          const apprenticeship=knownMaster||local&&matcher.localMentor.test(line);
          const picked=appointed?(titles[appointed]?appointed:'长老亲传'):(apprenticeship?'长老亲传':'');
          if(!picked)continue;
          const stripped=line.replace(/万法宗|(?:万法)?明镜阁|本宗|宗主/g,'');
          if(/[\u3400-\u9fff]{2,12}(?:剑门|道门|宗|门派|书院|仙朝|派|宫|教|阁)(?:的|[·・\s]|当众|已|正式|任命|册[封立]|授予|登记|录取|外门|内门|真传|亲传|圣子|圣女|长老|掌门)/.test(stripped))continue;
          const proof={...cite,title:titles[picked]};
          if(local||knownMaster||namedSect.test(line)||priorJoin||membership)return result(rankHint||proof,membership||cite);
          rankHint??=proof;
        }
      }
      if(membership&&rankHint)return result(rankHint,membership);
    }
    return result(membership||local?rankHint:null,membership);
  }
  function titleHint(raw,s){
    if(uncertain.test(raw)||/客卿弟子|记名|挂名|门客|侍从/.test(raw))return '';
    const name=raw.replace(/^(?:万法宗|万法明镜阁)[·・\s]*/,'');
    if(/(?:宗主|长老)(?:座下|门下|的)?(?:亲传|真传)|(?:宗主|长老)弟子|长老亲传/.test(name))return titles.长老亲传;
    if(/(?:宗主|长老)(?:府|殿|阁)|圣[子女](?:府|殿)|门下|座下/.test(name))return '';
    const labels=name.match(new RegExp(rankWords,'g'))||[];
    let rank=labels.length===1?labels[0]:'';
    if(rank&&!/^(?:核心|首席|资深|新晋|新任|现任|正式|本届|明镜阁|万法明镜阁|[·・\s])*(?:外门弟子|内门弟子|真传弟子|长老亲传|圣子|圣女|宗主|传法大长老|客卿长老|大长老|长老)$/.test(name))rank='';
    if(!rank)rank=/^(?:外门)(?:杂役(?:弟子)?|学徒)$/.test(name)?'外门弟子':/^(?:核心)?真传$/.test(name)?'真传弟子':'';
    const tier=C.realm(s);
    if(tier>=0&&(rank==='真传弟子'&&![5,6].includes(tier)||rank==='内门弟子'&&tier!==4||rank==='外门弟子'&&(tier<1||tier>3)))return '';
    return titles[rank]||'';
  }
  function inspect(s,messages=[],floor=Infinity,chat=''){
    if(chat!==cachedChat){visibleCache.clear();cachedChat=chat;}
    if(!s?.主角)return null;
    const p=s.主角,original=p.宗门,raw=typeof original==='string'?original.trim():'';
    const reg=C.extension(s).名籍||{};
    if(C.sectTitleRole(raw)||C.excludedSectTitle(raw)||reg.宗籍状态==='离籍'||outsiders.test(raw))return null;
    const branded=/^(?:万法宗|万法明镜阁|万法门|万法仙宗)/.test(raw);
    if(!branded&&/^[\u3400-\u9fff]{2,12}(?:宗|剑门|道门|派|宫|教|阁|书院|仙朝|山庄|盟|世家|寺|观|族)(?:$|[（(·・\s]|[^\s]{0,12}(?:弟子|亲传|圣[子女]|杂役|长老|客卿|候选))/.test(raw))return null;
    const registered=reg.宗籍状态==='在籍'?C.normalizeRegisteredRank(reg.正式宗籍):'';
    const local=branded||!!registered||C.registration(s).pending;
    const story=storyEvidence(messages,floor,p.姓名,local);
    const placeholder=original==null||typeof original==='string'&&(!raw||/^(?:未知|不明|待定|未设置|暂无)$/.test(raw));
    if(story.left&&!registered||placeholder&&!local&&!story.member)return null;
    const rawText=typeof original==='string'?original:original==null?'':JSON.stringify(original);
    const proofs=[],written=(local||story.member)?titleHint(raw,s):'',storyTitle=story.rank?.title;
    let suggested='';
    if(registered){
      proofs.push({label:'在籍名册',text:'已登记为「'+registered+'」。'});
      suggested=[storyTitle,written].find(t=>t&&C.sectTitleRole(t)===registered)||titles[registered];
    }
    if(story.rank){
      proofs.push(story.rank);
      if(!registered)suggested=storyTitle;
    }else if(story.member)proofs.push(story.member);
    const tokens=Object.entries(tokenNames).filter(([,names])=>names.some(n=>Number(p.储物袋?.[n]?.数量)>0)).map(([rank])=>rank);
    if(tokens.length)proofs.push({label:'持有令牌',text:tokens.join('、')+'。'});
    if(!registered&&!storyTitle&&written){
      proofs.push({label:'原称谓',text:'「'+raw+'」最接近「'+written+'」。'});
      if(!tokens.length||tokens.length===1&&tokens[0]===C.sectTitleRole(written))suggested=written;
    }
    if(!registered&&!storyTitle&&!written&&reg.师承)proofs.push({label:'名籍师承',text:String(reg.师承)});
    const doubt=story.doubts.get(C.sectTitleRole(suggested));
    if(story.left||doubt)proofs.push(story.left||doubt);
    const conflict=!!(story.left||doubt||registered&&storyTitle&&C.sectTitleRole(storyTitle)!==registered);
    if(conflict)suggested='';
    return {rawText,suggested,proofs,conflict,registered,options};
  }
  return {inspect,options};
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
  const {E,icon,button,link,section,group,folio:F}=V;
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
  function benchParts(s,draft,id){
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
    const body='<section class="puppet-workbench" aria-labelledby="puppet-title"><header class="puppet-heading"><div>'+
      link('返回百工','puppet-back')+'<h2 id="puppet-title" tabindex="-1">傀儡定制</h2></div>'+
      '<span class="puppet-atelier">机关傀儡堂</span></header>'+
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
    return {body,estimate:quickPrice(offer)};
  }
  function bench(s,draft,id){
    const {estimate,body}=benchParts(s,draft,id);
    return estimate+body;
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
    const specDetails=group('共用配置',[['名称',spec.名称],['用途',spec.类型],...sharedRows(spec)])+
      (battle.length?group('战斗配置',battle):'')+(companion.length?group('伴侣配置',companion):'')+
      group('工坊核对',[['拟用工坊',spec.场地],['拟用主材',spec.机体.主材],['核验事项','图谱、备料、排期']]);
    const summary=F.row([['cog','机体',spec.机体.制式],['lotus','灵智核心',spec.灵智核心.名称],['pin','拟用工坊',spec.场地]],'triplet');
    return F.sheet('review','crane','cog','百工 · 核对研造方案',F.tag(spec.拟定阶位,'grade')+F.attr(spec.类型,'cog'),
      summary+feePanel(offer)+F.more('review','完整配置与工坊要求','scroll',specDetails)+
      (issue?'<p class="puppet-hint" role="status">'+E(issue)+'</p>':'')+
      (offer.mode==='wait'?'<p class="puppet-hint">报价已确认，待工坊正式受理。</p>':'')+
      '<div class="dialog-actions">'+action+materials+button('返回配置','close-dialog')+'</div>',spec.名称);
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
  function ownedStats(s){
    const states=new Map();
    const records=ownedRecords(s);
    for(const [,r] of records){
      const saved=String(r.机体状态||r.状态||'').trim();
      const state=stateGroups.find(([,match])=>match.test(saved))?.[0]||'待核对';
      states.set(state,(states.get(state)||0)+1);
    }
    const summary=records.length?[...states].map(([state,count])=>state+' '+count+' 具').join(' · '):'暂无持有记录';
    return {count:records.length,summary};
  }
  function ownedSummary(s){
    const {count,summary}=ownedStats(s);
    return '<button type="button" class="wf-owned-summary" data-action="puppet-roster" aria-haspopup="dialog">'+
      '<span class="wf-owned-summary-icon" aria-hidden="true">'+icon('work')+'</span>'+
      '<span class="wf-owned-summary-copy"><strong>傀儡一览</strong><small>'+E(summary)+'</small></span>'+
      '<span class="wf-owned-summary-count">'+count+' 具'+icon('arrow')+'</span></button>';
  }
  function ownedRoster(s){
    const records=ownedRecords(s);
    const tally=new Map();
    const rows=records.map(([id,r])=>{
      const offer=P.upgrade(s,id),name=r.名称||id;
      const rank=P.tiers[offer.current]||'阶位待核对';
      const state=String(r.机体状态||r.状态||'待核对');
      tally.set(state,(tally.get(state)||0)+1);
      const style=r.战斗配置?.作战定位;
      const emblem=({敏捷:'crane',防御:'mountain',控制:'lotus',强攻:'flag'})[style]||'cog';
      const status=[r.类型,style,r.所在].filter(Boolean).join(' · ');
      const progress=offer.work?['升至'+(P.tiers[offer.target]||'待核对阶位'),offer.work.阶段||offer.work.状态].filter(Boolean).join(' · '):'';
      return '<li class="wf-owned-puppet" data-wf-key="owned-puppet-'+E(id)+'">'+F.dial(F.ic(emblem),state==='在修'?'inshop':'')+
        '<div class="wf-owned-puppet-name"><strong>'+E(name)+'</strong><span>'+E(rank)+'</span>'+F.tag(state,state==='在修'?'warm':'live')+'</div>'+
        (status?'<p>'+E(status)+'</p>':'')+(progress?'<p class="wf-puppet-progress">'+E(progress)+'</p>':'')+
        '<div class="wf-owned-puppet-actions">'+button('查看记录','record',{collection:'傀儡名册',id})+
        (offer.work||!offer.issue?button(offer.work?'查看升阶':'申请升阶','puppet-upgrade',{id},true):'')+'</div></li>';
    }).join('');
    const meta=F.tag('持有 '+records.length+' 具','grade')+[...tally].map(([v,n])=>F.attr(v+' '+n)).join('');
    return F.sheet('roster','crane','cog','宗籍 · 私人持有',meta,
      '<div class="wf-owned-puppets" data-wf-key="owned-puppets">'+
      (rows?'<ul aria-label="已持有傀儡">'+rows+'</ul>':'<p class="wf-puppet-empty">名册中暂无归你持有的傀儡。</p>')+'</div>');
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
    return F.sheet('puppet','crane','cog','百工 · 傀儡升阶',F.tag('升阶申请','grade')+F.attr(offer.place||'承接工坊待核对','pin'),
      F.pair(P.tiers[offer.current],P.tiers[target],true)+(id!==offer.record.名称?F.line('成品编号',id):'')+choose+stage+
      '<div data-feedback-zone="price">'+amount+shortfall+'</div>'+explain+
      (issue||offer.note?'<p class="dialog-note" role="status">'+E(issue||offer.note)+'</p>':'')+
      '<div class="dialog-actions">'+button(actions[mode],'puppet-upgrade-submit',{mode,stamp},true,
        Boolean(issue)||mode==='confirm'&&!offer.canConfirm)+button('返回傀儡一览','close-dialog')+'</div>');
  }
  return {entry,bench,benchParts,review,projectDetails,specialKeys,roster,ownedStats,ownedSummary,ownedRoster,upgradeReview};
}
/* 手卷只接收已核对的展示内容，存档文本在输出时统一转义。 */
function createWanfaFolio(html, br) {
  const gap = '<i class="fp-dot" aria-hidden="true"></i>';
  const ink={
    book:'M3 6q8-2 13 2 6-4 13-2v21q-8-2-13 1-5-3-13-1ZM16 8v20M7 11l5 1M7 16l5 1M20 12l5-1M20 17l5-1',
    flag:'M7 29V5m0 1c7-7 13 7 21 1l-3 6 3 6c-8 6-14-7-21 0M4 29h6M5 4l2-3 2 3-2 3Z',
    moon:'M23 3a13 13 0 1 0 6 19A14 14 0 0 1 23 3ZM25 5q0 6 6 6-6 0-6 6 0-6-6-6 6 0 6-6Z',
    scroll:'M7 3h18a4 4 0 0 1 0 8h-3M22 25V7a4 4 0 0 1 4-4M7 23V3M22 29H7a4 4 0 0 1 0-8h13c-4 2-4 7 2 8Zm-11-20h7m-7 5h6',
    star:'M16 1Q16 15 30 16Q16 17 16 31Q15 17 2 16Q15 15 16 1ZM5 5l7 5M27 5l-7 5M5 27l7-5m15 5-7-5',
    lotus:'M16 2C10 10 9 16 16 24 23 16 22 10 16 2ZM16 24Q6 23 5 9q6 2 7 6M16 24Q26 23 27 9q-6 2-7 6M12 22Q5 19 1 19Q5 27 16 26Q27 27 31 19Q27 19 20 22M10 29H22M16 12V19',
    clock:'M16 3a13 13 0 1 0 .1 0M16 8v9l6 3',
    pin:'M16 30C12 25 6 18 6 12a10 10 0 1 1 20 0c0 6-6 13-10 18ZM16 7q0 4 5 5-5 0-5 5 0-5-5-5 5-1 5-5Z',
    crane:'M3 28C6 8 18 0 29 3c-7 2-7 7-11 10l5-1c-3 6-9 7-14 9l6 1c-3 2-6 3-10 3M2 30 20 9',
    mountain:'M1 27 12 6l6 9 4-6 9 18H1ZM8 14l3 1 3-4 3 3M13 27l7-15m-2 8 4-3 3 3m0 4h1',
    seal:'M16 2 28 9v14l-12 7-12-7V9ZM10 10h12M16 10v12M11 16h10M10 22h12',
    cog:'M16 2a14 14 0 1 0 .1 0M16 7a9 9 0 1 0 .1 0M16 11l5 5-5 5-5-5ZM16 0v7M16 25v7M0 16h7m18 0h7M5 5l5 5m12 12 5 5M5 27l5-5M22 10l5-5',
    calendar:'M8 2v7m16-7v7M4 6h24v22H4ZM4 13h24M10 18h2m4 0h2m4 0h1M10 23h2m4 0h2',
    tick:'M4 17l8 8L28 7',
    warning:'M16 5v14m0 6v2',
    dash:'M6 16h20',
    lamp:'M4 10h24M6 10l6-4L16 2l4 4 6 4M8 11l4 12h8l4-12M12 23h8M16 23v6M11 29h10M16 14v4',
    arrow:'M2 16h27M22 9l7 7-7 7',
    coin:'M16 2a14 14 0 1 0 .1 0M16 6a10 10 0 1 0 .1 0M16 11l5 5-5 5-5-5Z',
    leaf:'M5 28C0 10 12 8 28 3c-3 13-3 24-22 23ZM3 30l17-18m-8 9 7-1M12 21v-6',
    post:'M2 6h28v20H2ZM2 7l14 11L30 7M3 25l9-10m8 0 9 10',
    pulse:'M1 16h7l5-10 5 20 5-10h8',
  };
  const ic=n=>'<svg aria-hidden="true" class="fp-icon fp-i-'+n+'" fill="none" viewBox="0 0 32 32" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"><path d="'+(ink[n]||ink.star)+'"/></svg>';
  const dial=(sym,kind='')=>'<span class="fp-dial '+kind+'"><svg class="fp-orbit" viewBox="-50 -50 100 100" fill="none" stroke="currentColor" aria-hidden="true"><circle r="45.5" stroke-width="1.4"/><circle r="42" stroke-width=".7"/><circle r="36" stroke-width="1"/><circle r="39" stroke-dasharray=".65 3.43" stroke-width="2.5"/>'+Array.from({length:8},(_,i)=>'<g transform="rotate('+i*45+')"><path d="M-3-45 0-49 3-45 0-41Z" fill="currentColor"/><path d="M-13-31Q0-35 13-31L0-25Z" stroke-width=".55" opacity=".7"/></g>').join('')+'</svg>'+sym+'</span>';
  const wing='<svg class="fp-wing" viewBox="0 0 93 16" aria-hidden="true"><path d="M0 8H73l5-5 5 5-5 5-5-5m11 0h9M22 8l5-4h23q4 0 4-3m-21 7 5 4h9" stroke="currentColor" fill="none"/><path fill="currentColor" d="M7 3Q7 8 12 8 7 8 7 13 7 8 2 8 7 8 7 3M75 8l3-3 3 3-3 3Z"/></svg>';
  const head=t=>'<h3 class="fp-heading">'+wing+'<span>'+html(t)+'</span>'+wing+'</h3>';
  const jewel='<div class="fp-jewel" aria-hidden="true"><svg viewBox="-100 -16 200 32" fill="none"><path d="M-100 0H100M-72-4h26l6-4h18l11 8M-51 4h15l4-5M-12 2h-9l-5 5h-9M72-4H46l-6-4H22L11 0M51 4H36l-4-5M12 2h9l5 5h9" stroke="currentColor" stroke-width=".9"/><path d="M-44 0l4-2 4 2-4 2ZM44 0l-4-2-4 2 4 2ZM-11 1Q-12-8-22-10q6 9 14 9M11 1Q12-8 22-10Q16-1 8-1M0-15 12 0 0 15-12 0Z" fill="currentColor"/><path d="M0-11 7 0 0 11-7 0Z" fill="#183333"/><path d="M0-8 4 0 0 8-4 0Z" fill="#98e8d7"/></svg></div>';
  const marks=Array.from({length:8},(_,i)=>'<i style="--i:'+i+'"></i>').join('');
  const tag=(t,kind='')=>t?'<span class="fp-tag '+kind+'">'+html(t)+'</span>':'';
  const row=(items,cls='')=>'<div class="fp-row '+cls+'">'+items.filter(v=>v&&v[2]!==undefined&&v[2]!=='').map(([icon,label,value])=>'<div>'+ic(icon)+'<div><small>'+html(label)+'</small><strong>'+html(value)+'</strong></div></div>').join('')+'</div>';
  const attr = (str, sym) => str
    ? '<span class="fp-attr">'+(sym ? ic(sym) : '')+html(str)+'</span>' : '';
  const line = (label, value) => '<div class="fp-entry"><small>'+html(label)+'</small><div>'+br(value)+'</div></div>';
  const call = (text, label) =>
    '<div class="fp-call">'+(label ? '<small>'+html(label)+'</small>' : '')+'<p>'+br(text)+'</p></div>';
  const more = (key, title, symbol, body) =>
    '<details class="fp-more fp-'+key+'" data-wf-key="'+key+'"><summary>'+ic(symbol)+html(title)+'</summary>'+body+'</details>';
  // 目录与办理弹窗共用装帧。通用分类的旧记录可按书名取色，颜色不参与权限判断。
  const bindings = [
    ['indigo', /阵图|阵法|阵道|阵谱|法阵|阵枢/],
    ['bronze', /机关|傀儡|偃术|机巧|炼器|器道|锻造/],
    ['cinnabar', /符箓|符篆|符道|符法|制符|画符|符文/],
    ['plum', /丹方|丹道|丹药|炼丹|药典|灵草|灵药|本草/],
    ['slate', /剑法|剑道|剑谱|剑诀|体术|拳法|武学/],
  ];
  const bindingOf = value => bindings.find(([, pattern]) => pattern.test(value || ''))?.[0];
  const isVolume = method => ['借阅', '拓印', '传承', '查阅'].includes(method);
  function bookCover(o, id) {
    const title = String(o.名称 || id || '典籍');
    const binding = bindingOf(o.分类) || bindingOf(title) || 'jade';
    const chars = Array.from(title.replace(/\s+/g, '').replace(/^《(.+)》$/, '$1'));
    const label = chars.length > 10 ? [...chars.slice(0, 9), '…'] : chars;
    const split = label.length > 5 ? Math.ceil(label.length / 2) : label.length;
    const slip = html(label.slice(0, split).join('')) +
      (split < label.length ? '<br>' + html(label.slice(split).join('')) : '');
    return `<div class="fp-book" data-binding="${binding}" aria-hidden="true"><i></i><span>${slip}</span></div>`;
  }
  function pair(current, target, upgrade) {
    const cell = (symbol, label, value) => '<div>'+dial(ic(symbol))+'<div><small>'+label+
      '</small><strong>'+html(value || '待核对')+'</strong></div></div>';
    return '<div class="fp-pair">'+cell('cog',upgrade?'当前阶位':'机体阶位',current)+
      '<i>'+ic(upgrade?'arrow':'star')+'</i>'+cell(upgrade?'star':'lotus',upgrade?'目标阶位':'灵智核心',target)+'</div>';
  }
  function cover(caption, title, symbol, meta) {
    const stamped = html(caption).replace(/\s*[·/]\s*/g, gap);
    return '<header class="fp-cover"><div class="fp-illustration" aria-hidden="true"></div>'+
      '<div class="fp-lace" aria-hidden="true"></div><div class="fp-copy"><div class="fp-caption">'+
      ic(symbol)+stamped+'</div><h2 id="wf-dialog-title">'+html(title)+'</h2>'+
      (meta ? '<div class="fp-attrs">'+meta+'</div>' : '')+'</div>'+
      '<span class="fp-dust" aria-hidden="true">'+marks+'</span>'+jewel+'</header>';
  }
  // 调用方传入结构化卷首和原有的操作控件，不再解析或裁剪已生成的 HTML。
  const sheet = (paper, scene, symbol, caption, meta, content, title) =>
    ({paper, scene, symbol, caption, meta, content, title});
  return { sheet, cover, head, ic, dial, row, tag, line, call, pair, attr, more, isVolume, bookCover };
}
function createWanfaControls(C, assets) {
  const E = (v) =>
    String(v ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  const br = (v) => E(v).replace(/\n/g, '<br>'),
    icon = (n) =>
      assets.toolIcons?.[n] ||
      '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
        (assets.icons[n] || assets.icons.scroll) +
        '</svg>';
  const folio = createWanfaFolio(E, br);
  const emblems = {
    apply: 'scroll', accept: 'scroll', rent: 'seal', 'experience-action': 'arrow', 'reroll-update': 'pulse',
    'puppet-upgrade': 'cog', 'puppet-upgrade-submit': 'scroll', 'puppet-submit': 'cog',
    'sect-repair-save': 'seal', 'save-settings': 'cog', 'save-note': 'calendar', 'tournament-action': 'flag',
  };
  const button = (label, action, props = {}, primary = false, disabled = false) =>
    '<button type="button" class="btn' +
    (primary ? '' : ' secondary') +
    '" data-action="' +
    action +
    '" ' +
    Object.entries(props)
      .map(([k, v]) => 'data-' + k + '="' + E(v) + '"')
      .join(' ') +
    ' ' +
    (disabled ? 'disabled' : '') +
    '>' +
    (primary && emblems[action] ? folio.ic(emblems[action]) : '') +
    E(label) +
    '</button>';
  const link = (label, action, props = {}) =>
    '<button type="button" class="quiet-link" data-action="' +
    action +
    '" ' +
    Object.entries(props)
      .map(([k, v]) => 'data-' + k + '="' + E(v) + '"')
      .join(' ') +
    '>' +
    E(label) +
    icon('arrow') +
    '</button>';
  const empty = (text, ask = '') =>
    '<section class="panel wf-empty"><p>' +
    E(text) +
    '</p>' +
    (ask ? button('问询安排', 'ask', { text: ask }) : '') +
    '</section>';
  const num = (n) => (C.count(n) ? n.toLocaleString('en-US') : '待核对');
  const list = (s, k) => C.collection(C.extension(s), k);
  const status = (label, kind = '') =>
    '<span class="wf-status ' + kind + '">' + E(label || '待核对') + '</span>';
  function value(v, depth = 0) {
    if (v === undefined || v === null || v === '') return '待核对';
    if (typeof v === 'boolean') return v ? '是' : '否';
    if (typeof v !== 'object') return br(v);
    if (depth >= 5) return '记录层级较多，请核对具体事项。';
    if (Array.isArray(v))
      return v.length
        ? '<ul class="wf-value-list">' +
            v.map((x) => '<li>' + value(x, depth + 1) + '</li>').join('') +
            '</ul>'
        : '暂无记录';
    const rows = Object.entries(v).filter(([k]) => !k.startsWith('_'));
    return rows.length
      ? '<dl class="wf-nested-facts">' +
          rows.map(([k, x]) => '<dt>' + E(k) + '</dt><dd>' + value(x, depth + 1) + '</dd>').join('') +
          '</dl>'
      : '暂无公开记录';
  }
  function facts(rows) {
    return (
      '<dl class="dialog-facts">' +
      rows.map(([a, b]) => '<dt>' + E(a) + '</dt><dd>' + value(b) + '</dd>').join('') +
      '</dl>'
    );
  }
  const groupHTML = (title, body, kind = '') =>
    '<section class="dialog-section' + (kind ? ' '+kind : '') + '">' + (title ? folio.head(title) : '') + body + '</section>';
  const group = (title, rows, kind) => groupHTML(title, facts(rows), kind);
  function intro(kicker, title, subtitle = '') {
    return (
      '<div class="page-intro" aria-label="' +
      E(kicker + ' · ' + title) +
      '">' +
      (subtitle ? '<p class="page-subtitle">' + E(subtitle) + '</p>' : '<span></span>') +
      '<div class="study-actions">' +
      link('门内大比', 'tournament') +
      '</div></div>'
    );
  }
  function section(title, name, right = '') {
    return '<div class="section-title"><h3>' + icon(name) + E(title) + '</h3>' + right + '</div>';
  }
  function reward(t) {
    const g = C.str(t.等级).replace(/级任务|级/g, '');
    return ['地', '天'].includes(g)
      ? t.奖励说明 || '奖励安排待核对'
      : C.count(t.奖励贡献)
        ? num(t.奖励贡献) + ' 贡献' + (t.奖励说明 ? ' · ' + t.奖励说明 : '')
        : '报酬待核对';
  }
  return {
    E,
    br,
    icon,
    button,
    link,
    empty,
    num,
    list,
    status,
    value,
    facts,
    group,
    groupHTML,
    folio,
    intro,
    section,
    reward,
  };
}
function createWanfaFrame(E) {
  const target = (action, params = {}) =>
    'type="button" data-action="' +
    action +
    '"' +
    Object.entries(params)
      .map(([key, v]) => ' data-' + key + '="' + E(v) + '"')
      .join('');
  const tiny = (a, i, t, attrs = '', params = {}) =>
    `<button class="tiny" ${target(a, params)} title="${t}" aria-label="${t}" ${attrs}>${icon(i, 22)}</button>`;
  const btn = (s, a, i = '', params = {}) =>
    `<button class="mainbtn" ${target(a, params)}><span>${i ? icon(i, 21) : ''}${s}</span></button>`;
  const more = (s, a, params = {}) =>
    `<button class="textbtn" ${target(a, params)}>${s}${icon('right', 15)}</button>`;
  const art = (scene) => `<span class="art ${scene}" aria-hidden="true"></span>`;
  const title = (str, side = '') => `<div class="section-head"><h2>${jewel}${str}<i></i></h2>${side}</div>`;
  const heading = (str, side = '') => title(str, side);
  const paths = {
    book: 'M3 4Q8 3 12 6Q16 3 21 4V20Q16 19 12 21Q8 19 3 20ZM12 6V21M6 8L9 9M15 9L18 8M6 12L9 13M15 13L18 12',
    jade: 'M12 1 20 5V16L12 22 4 16V5ZM12 4V8M9 11 12 8 15 11 12 14ZM7 9V14L12 18 17 14V9M12 14V18',
    lotus:
      'M12 3C7 9 7 13 12 18 17 13 17 9 12 3ZM12 18C5 17 3 14 2 8Q6 8 8 11M12 18C19 17 21 14 22 8Q18 8 16 11M4 19Q12 23 20 19M5 4L6 6M19 4L18 6',
    scroll:
      'M5 3H18A3 3 0 0 1 21 6V16A2 2 0 0 1 17 16V7M5 3A2 2 0 0 0 5 7H17V16A4 4 0 0 0 21 20H6A3 3 0 0 1 3 17V5M7 11H13M7 15H11',
    gear: 'M12 2 14 4 18 4 18 7 21 9 20 12 21 15 18 17 18 20 14 20 12 22 10 20 6 20 6 17 3 15 4 12 3 9 6 7 6 4 10 4ZM12 7A5 5 0 1 0 12.01 7M12 10V14M10 12H14',
    craft:
      'M12 2Q6 10 9 13Q10 7 14 6Q13 9 16 10Q20 15 12 17Q4 16 5 12Q6 10 6 8M3 14Q12 20 21 14M7 17 5 21M17 17 19 21M7 21H17M3 18L1 16M21 18L23 16',
    merit: 'M12 2 14 4 20 5 19 15 12 22 5 15 4 5 10 4ZM12 6V16M8 10H16M8 13H16M9 7H15',
    tower:
      'M12 1V3M12 3Q9 7 5 6L7 8H17L19 6Q15 7 12 3M8 8V10Q6 12 3 12L5 14H19L21 12Q18 12 16 10V8M12 8V11M6 14V20M18 14V20M10 20V16H14V20M3 20H21M2 22H22',
    calendar:
      'M4 5H20Q21 5 21 7V19Q21 21 19 21H5Q3 21 3 19V7Q3 5 4 5ZM7 2V7M17 2V7M3 10H21M7 14H8M12 14H13M17 14H18M7 17H8M12 17H13',
    moon: 'M21 14A9 9 0 1 1 10 3 8 8 0 0 0 21 14ZM17 2Q17 6 14 6Q17 6 17 10Q17 6 20 6Q17 6 17 2Z',
    sun: 'M12 6A6 6 0 1 0 12.01 6ZM12 1V3M12 21V23M1 12H3M21 12H23M4 4L6 6M18 18L20 20M4 20L6 18M18 6L20 4',
    settings:
      'M10 2H14L15 5L17 6L20 5L22 9L20 11V13L22 15L20 19L17 18L15 19L14 22H10L9 19L7 18L4 19L2 15L4 13V11L2 9L4 5L7 6L9 5ZM12 8A4 4 0 1 0 12.01 8Z',
    fold: 'M5 4 12 10 19 4M5 20 12 14 19 20',
    unfold: 'M5 9 12 3 19 9M5 15 12 21 19 15',
    arrow: 'M3 12H21M15 7 21 12 15 17',
    right: 'M9 5 16 12 9 19',
    left: 'M15 5 8 12 15 19',
    exit: 'M5 5 19 19M5 19 19 5',
    plus: 'M4 12H20M12 4V20',
    minus: 'M4 12H20',
    check: 'M21.5 12A9.5 9.5 0 1 1 12 2.5Q16 2.5 18 4M8 11 12 15 21 6',
    coin: 'M12 2 19 5 22 12 19 19 12 22 5 19 2 12 5 5ZM12 7 17 12 12 17 7 12ZM12 2V5M2 12H5M19 12H22M12 19V22',
    cloud:
      'M8 15C2 15 2 9 6 9H16C21 9 21 5 18 5Q16 5 16 7M2 12H20C23 12 23 17 20 17H8C5 17 5 21 8 21Q10 21 10 19',
    stack: 'M12 3 22 8 12 13 2 8ZM2 12 12 17 22 12M2 16 12 21 22 16',
    pin: 'M12 21Q4 13 4 9A8 8 0 0 1 20 9Q20 13 12 21ZM12 6A3 3 0 1 0 12.01 6',
    time: 'M12 3A9 9 0 1 0 12.01 3ZM12 7V12L16 14',
    flame:
      'M12 21Q2 19 5 11L8 8Q7 13 10 13Q8 7 12 2Q12 6 16 8Q22 13 17 19L12 21ZM12 21Q8 17 13 13Q16 17 12 21',
    letters: 'M2 5H22V19H2ZM2 6 10 12 12 10 14 12 22 6M10 12 12 14 14 12M2 19 9 12M22 19 15 12',
    crane:
      'M4 10 1 6Q6 5 10 9M9 14Q8 12 9 9Q11 6 15 5L21 3 16 11 11 14M9 14 4 10M9 14 6 17 1 18 5 14M11 14 15 13 17 10Q18 9 20 11L23 13 20 13Q18 13 17 16L13 17M10 15 7 20M13 17 11 21',
    compass: 'M12 3A9 9 0 1 1 11.99 3ZM12 1V5M12 19V23M1 12H5M19 12H23M7 17 10 10 17 7 14 14Z',
    peaks: 'M2 19H22M2 16 9 4 16 16M12 10 15 6 22 16M6 10 9 12 11 9M14 3H15',
    heart: 'M12 21Q1 14 2 8C3 2 10 3 12 7C14 3 21 2 22 8Q23 14 12 21Z',
    star: 'M12 1Q12 12 22 12Q12 12 12 23Q12 12 2 12Q12 12 12 1Z',
    leaf: 'M4 20Q9 10 17 7M6 15C3 5 16 8 21 2C22 14 15 21 6 15M10 12V8M10 12L16 13',
    cup: 'M6 4H18L17 11Q16 15 12 15Q8 15 7 11ZM6 7H2Q2 13 8 13M18 7H22Q22 13 16 13M12 15V20M8 21H16',
    enlarge: 'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',
    passport: 'M7 2V22M4 4H20V20H4ZM10 9H17M10 12H17M10 15H14',
    brush: 'M7 14 17 3Q20 1 21 4L11 17ZM8 15Q3 14 4 19L2 21Q11 22 10 16',
    box: 'M3 8 12 3 21 8V18L12 22 3 18ZM3 8 12 12 21 8M12 12V22M8 6 16 10V14',
    grid: 'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
  };
  function icon(key, size = 20) {
    return (
      '<svg class="ico" style="--ico-size:' +
      size +
      'px" aria-hidden="true" viewBox="0 0 24 24" width="' +
      size +
      '" height="' +
      size +
      '"><path d="' +
      paths[key] +
      '"/></svg>'
    );
  }
  const jewel =
    '<svg width="24" height="24" aria-hidden="true" viewBox="-12 -12 24 24" class="jewel"><path d="M-10 0Q-2-2 0-11Q2-2 10 0Q2 2 0 11Q-2 2-10 0Z" fill="currentColor"/><path d="M-8 0 0-8 8 0 0 8Z" stroke="currentColor" fill="none" stroke-width=".7"/></svg>';
  function crest() {
    let sides =
      '<g fill="url(#metal)"><path d="M32 6 35 27 32 42 29 27Z"/><path d="M29 22 18 12 21 28 29 38 24 25 26 25 30 32Z"/><path d="M19 27 2 19 12 35 29 43 15 32 11 26 20 32 25 36Z"/><path d="M9 38 18 46 29 47Z"/><path d="M15 48 26 54 32 50 32 46 27 51Z"/></g><g fill="none" stroke="url(#metal)" stroke-width="1.4"><path d="M5 16 23 9 32 1M4 29Q4 47 22 54L32 62M9 20Q14 7 30 8M1 18 21 6 32 6M5 33 1 34 4 37"/></g>';
    return (
      '<svg class="crest" aria-hidden="true" viewBox="0 0 64 64"><defs><linearGradient id="metal" x1="0" x2=".2" y2="1"><stop stop-color="#ae7639"/><stop offset=".38" stop-color="#ffedbd"/><stop offset=".65" stop-color="#eac076"/><stop offset="1" stop-color="#bc8441"/></linearGradient></defs>' +
      sides +
      '<g transform="translate(64) scale(-1 1)">' +
      sides +
      '</g><path d="M32 40 36 45 32 52 28 45Z" fill="#c4fbfc" stroke="#edc677"/></svg>'
    );
  }
  function dial(size = 54) {
    const rays = Array.from(
      { length: 60 },
      (_, n) => '<path transform="rotate(' + n * 6 + ')" d="M0 -44V-' + (n % 5 ? 41 : 36) + '"/>'
    ).join('');
    return (
      '<svg class="dial" width="' +
      size +
      '" height="' +
      size +
      '" viewBox="-52 -52 104 104" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.2"><circle r="46"/><circle r="38" opacity=".65"/><circle r="28"/><path d="M0-51 51 0 0 51-51 0ZM0-40 40 0 0 40-40 0Z" opacity=".75"/><g class="spin">' +
      rays +
      '</g><g transform="rotate(32)"><path d="M0-39 9 0 0 39-9 0Z" fill="#0e1925"/><path fill="currentColor" d="M0-39V0L-9 0ZM0 39V0H9Z"/></g><circle r="4" fill="currentColor"/></g></svg>'
    );
  }
  function flourish() {
    const side =
      '<g fill="none" stroke="currentColor" stroke-width="1"><path d="M0 11H66C95 11 87 17 113 17H123L130 10 137 17H146L160 4M77 11H103L112 4 121 11H128M101 14H89L76 5H62C52 5 52 9 56 9H63M136 8 144 14 154 4M110 16 116 21H143L150 14M43 14H83M22 8H44"/></g><path d="M97 6 102 8 97 10 92 8ZM125 5 128 8 125 11 122 8ZM151 11 160 0 160 26Z" fill="currentColor"/>';
    return (
      '<div class="flourish"><svg aria-hidden="true" viewBox="0 0 320 28">' +
      side +
      '<g transform="translate(320) scale(-1 1)">' +
      side +
      '</g><path fill="#fff2bf" d="M160 5 164 12 160 20 156 12Z"/></svg></div>'
    );
  }
  const fillet = '<i class="edge"></i><i class="edge"></i><i class="edge"></i><i class="edge"></i>';

  const lanterns = Array.from(
    { length: 40 },
    (_, i) =>
      `<i style="left:${(i * 29.82 + 8) % 98}%;top:${(i * 19.53 + 24) % 90}%;--dur:${6 + ((i * 7) % 14)}s;--start:-${i * 1.7}s;--size:${i % 3 === 1 ? 3 : 2}px"></i>`
  ).join('');

  function scene(kind, tag, name, caption, action, extra = '') {
    return `<section class="scene ${kind}">${art(kind + '-art')}<div class="dust">${lanterns}</div><div class="scene-info">
 <div class="eyebrow">${jewel}${tag}</div><h1 class="brush">${name}</h1><p>${caption}</p><div class="act">${action}${extra}</div>
 </div>${flourish()}</section>`;
  }

  function feature(cls, action, eyebrow, h, caption, href, ico, params = {}) {
    return `<button class="feature ${cls}" ${target(action, params)}>${art(cls + '-art')}${fillet}<span class="feature-info"><small>${icon(ico, 17)}${E(eyebrow)}</small><strong>${E(h)}</strong><span>${caption}</span><b>${href}<i class="longarrow"></i></b></span></button>`;
  }
  const format = (v) => (typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('en-US') : '待核对');
  return {
    target,
    tiny,
    btn,
    more,
    art,
    title,
    heading,
    icon,
    crest,
    dial,
    flourish,
    scene,
    feature,
    format,
    lanterns,
  };
}
function createWanfaDialogs({ E, icon, folio }, cityView, assets) {
  const presets = {
    settings: ['system','system','cog','万法机关令 · 更新设置'],
    'sect-repair': ['system','system','seal','万法机关令 · 宗籍核对'],
    note: ['memo','palace','calendar','修行岁序 · 私人记事'],
  };
  function artwork(key, property = '--folio-art') {
    if (!assets[key]) return '';
    return property + ':url(' + JSON.stringify(cityView.imageUrl(assets[key])) + ');';
  }
  function modal(ui) {
    if (!ui.city && !ui.modal) return '<dialog id="wf-dialog" class="detail-dialog"></dialog>';
    const shared = ' fp-show' + (ui.still ? ' fp-still' : '');
    const cityArt = ui.theme === 'wood' ? 'image' : 'header';
    const open = (classes, styles, attrs = '', label = 'wf-dialog-title') =>
      '<dialog id="wf-dialog" aria-labelledby="'+label+'" class="'+classes+shared+'" style="'+E(styles)+'"'+attrs+'>';
    if (ui.city) {
      return open('city-dialog',artwork(cityArt),'','wf-city-title') +
        cityView.dialogContents(ui.city,ui.zoom,'close-dialog') + '</dialog>';
    }
    const m = ui.modal;
    const closeLabel = m.returnToCalendar ? '返回修行岁序' : m.returnToPuppetRoster ? '返回傀儡一览' : '关闭';
    const close = (cls) => '<button type="button" class="'+cls+'" data-action="close-dialog" aria-label="'+
      closeLabel+'">'+icon('close')+'</button>';
    if (m.kind === 'calendar') {
      return open('detail-dialog wf-wide wf-calendar-dialog',artwork(cityArt))+
        '<header class="dialog-header"><div class="wf-calendar-heading"><span class="wf-calendar-seal" aria-hidden="true"><i></i></span>'+
        '<div><span class="eyebrow">'+E(m.kicker)+'</span><h2 id="wf-dialog-title" tabindex="-1" autofocus>'+
        E(m.title)+'</h2></div></div>'+close('icon-btn')+'</header><div class="dialog-body">'+m.body+'</div></dialog>';
    }
    if (m.kind === 'yan-progress') {
      const styles = artwork('portrait','--art-portrait') +
        (m.body.lecture ? artwork('halls','--art-halls') : '');
      return open('detail-dialog yd-page', styles)+close('yd-close')+
        '<div class="dialog-body yd-body">'+m.body.content+'</div></dialog>';
    }
    const [paper, scene, symbol, caption] = presets[m.kind] || ['other','palace','seal',m.kicker];
    const book = typeof m.body === 'string' ? folio.sheet(paper,scene,symbol,caption,'',m.body) : m.body;
    const art = ['task','book','lotus'].includes(book.scene) ? 'halls' :
      ['crane','arena','valley'].includes(book.scene) ? 'scenes' : cityArt;
    const subject = String(book.title || m.title || '万法机关令');
    const length = subject.length > 11 ? 'long' : subject.length > 7 ? 'medium' : 'short';
    const attrs = ' data-scene="'+E(book.scene)+'" data-paper="'+E(book.paper)+'" data-length="'+length+'"';
    return open('detail-dialog fp-folio'+(m.wide?' wf-wide':''),artwork(art),attrs)+close('fp-close')+
      '<div class="dialog-body fp-body">'+folio.cover(book.caption,subject,book.symbol,book.meta)+
      '<div class="fp-leaf">'+book.content+'</div></div></dialog>';
  }
  return { modal };
}
function createWanfaCalendarView(C, { E, br, icon, button, link }) {
  function calendarDate(point, clock = false, long = false) {
    if (!point) return '';
    const d = new Date(point.ms),
      date = d.getUTCMonth() + 1 + '月' + d.getUTCDate() + '日';
    const time = clock
      ? ' ' + String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0')
      : '';
    return (long ? point.calendar + '·' + d.getUTCFullYear() + '年' : '') + date + time;
  }
  function calendarRange(e) {
    const end = e.结束点,
      start = e.开始点;
    const sameYear =
      !end ||
      (end.era === start.era && new Date(end.ms).getUTCFullYear() === new Date(start.ms).getUTCFullYear());
    const first = calendarDate(start, e.起时明确, !sameYear);
    return end && end.value !== start.value
      ? first + ' — ' + calendarDate(end, e.止时明确, !sameYear)
      : first;
  }
  function calendarWeek(days, month, selected, groupName) {
    const own = (e) => Boolean(groupName && e.会期?.赛区 === groupName);
    const buttons = days.map((d, i) => {
      if (d.ms === null) return '<div class="wf-calendar-blank" aria-hidden="true"></div>';
      const chosen = Boolean(selected && d.ms === selected.ms && d.calendar === selected.calendar);
      const events = [...d.events].sort(
        (a, b) => Number(own(b)) - Number(own(a)) || Number(Boolean(b.会期)) - Number(Boolean(a.会期))
      );
      const label =
        d.month +
        '月' +
        d.day +
        '日' +
        (d.today ? '，今日' : '') +
        '，' +
        events.length +
        '项安排' +
        (events.length
          ? '，' +
            events
              .slice(0, 2)
              .map((event) => event.标题)
              .join('、')
          : '') +
        (events.length > 2 ? '，另有' + (events.length - 2) + '项' : '');
      const labels = events
        .slice(0, 2)
        .map(
          (event) =>
            '<span aria-hidden="true" class="wf-calendar-entry ' +
            (event.会期 ? 'sect' : 'personal') +
            (own(event) ? ' own' : '') +
            (event.状态 === '已取消' ? ' canceled' : '') +
            (String(event.标题 || '').length >= 8 ? ' long-title' : '') +
            '"><span>' +
            E(event.标题) +
            '</span></span>'
        )
        .join('');
      const dots = [
        events.some((e) => e.会期) ? 'sect' : '',
        events.some((e) => !e.会期) ? 'personal' : '',
      ].filter(Boolean);
      const markers =
        '<span class="wf-day-marks" aria-hidden="true">' +
        dots.map((type) => '<i class="' + type + '"></i>').join('') +
        '</span>';
      const extra = events.length - 2;
      const overflow =
        extra > 0
          ? '<span aria-hidden="true" class="wf-calendar-more"' +
            (extra < 10 ? ' data-count="' + extra + '"' : '') +
            '><span>另有' +
            extra +
            '项</span></span>'
          : '';
      return (
        '<button type="button" class="wf-day' +
        (i >= 5 ? ' weekend' : '') +
        (d.month !== month ? ' other' : '') +
        (d.today ? ' today' : '') +
        (chosen ? ' selected' : '') +
        '" data-action="calendar-day" data-value="' +
        d.ms +
        '" data-calendar="' +
        E(d.calendar) +
        '" data-wf-key="calendar-' +
        E(d.calendar) +
        '-' +
        d.ms +
        '" aria-label="' +
        E(label) +
        '" aria-pressed="' +
        chosen +
        '"' +
        (d.today ? ' aria-current="date"' : '') +
        '><b class="wf-day-number">' +
        d.day +
        '</b>' +
        markers +
        labels +
        overflow +
        '</button>'
      );
    });
    return '<div class="wf-calendar-row">' + buttons.join('') + '</div>';
  }
  function calendarItem(s, e) {
    const labels = {
      任务: '任务期限',
      借阅: '典籍归还',
      工坊: '租期到期',
      课业: '课业',
      活动: '已登记活动',
      日程: '个人日程',
    };
    const waiting = e.状态 === '待赛告';
    const tag = waiting
      ? '等候赛告'
      : e.状态 === '已取消'
        ? '已取消'
        : e.改期
          ? '已改期'
          : e.状态 || labels[e.来源] || e.来源;
    const qualification = e.会期?.赛区 ? '按实际修为核验，仅' + e.会期.赛区 + '组可参赛。' : e.会期?.资格;
    const attendance = e.报名 || (!waiting && e.会期 && (e.会期.赛区 || e.会期.需报名) ? '未报名' : '');
    const period = calendarRange(e);
    const request =
      '我想核对「' +
      e.标题 +
      '」（' +
      period +
      '）的当届安排、实际地点和进度。' +
      (waiting
        ? '请先核对同届交流大会是否已实际闭幕，以及正式赛告是否已复核；处置未明时只说明已知安排，不报名或开赛。'
        : e.会期
          ? '请按已确认的公告核验会期、参与资格和我的报名状态，由我选择下一步。'
          : '请按已有记录说明此事项和我需要做什么。');
    const canDelete = e.来源 === '日程' && !e.会期 && C.canRemoveSchedule(s, e.编号);
    return (
      '<article class="wf-calendar-item ' +
      (e.会期 ? 'sect' : 'personal') +
      '" data-wf-key="' +
      E(e.id) +
      '">' +
      '<div class="wf-calendar-item-head"><span class="wf-calendar-period">' +
      E(period) +
      (e.常规结束 ? '（常规收场日）' : '') +
      '</span><span class="wf-calendar-status">' +
      E(tag) +
      '</span></div>' +
      '<h4>' +
      E(e.标题) +
      '</h4>' +
      (e.会期?.时辰 && !e.起时明确 ? '<p>' + E(e.会期.时辰) + '</p>' : '') +
      (e.地点 ? '<p class="wf-calendar-place">' + icon('city') + E(e.地点) + '</p>' : '') +
      (qualification ? '<p>' + E(qualification) + '</p>' : '') +
      (e.说明 ? '<p>' + br(e.说明) + '</p>' : '') +
      '<div class="wf-calendar-item-foot">' +
      (attendance ? '<span>' + E(attendance) + '</span>' : '') +
      link(waiting ? '核对赛告' : '问询', 'ask', { text: request }) +
      (canDelete ? button('删除', 'delete-schedule', { id: e.编号 }) : '') +
      '</div></article>'
    );
  }
  function calendarMonthPicker(m, ui) {
    const months = Array.from({ length: 12 }, (_, i) => i + 1);
    return (
      '<details class="wf-calendar-picker"><summary id="wf-calendar-month-toggle" title="选择年月" aria-label="选择年月，当前' +
      E(m.calendar + '·' + m.year + '年' + m.month + '月') +
      '">' +
      '<span class="wf-calendar-month-meta">' +
      E(m.calendar) +
      ' · ' +
      m.year +
      '年</span>' +
      '<span class="wf-calendar-month-label"><b>' +
      m.month +
      '</b>月</span></summary>' +
      '<form class="wf-calendar-picker-form" data-calendar-picker>' +
      (m.era === null
        ? ''
        : '<label>元会<input name="era" data-field="calendarEra" type="number" min="1" max="99999" required value="' +
          E(ui.calendarEra ?? m.era) +
          '"></label>') +
      '<label>年份<input name="year" data-field="calendarYear" type="number" min="1" max="' +
      m.yearLimit +
      '" required value="' +
      E(ui.calendarYear ?? m.year) +
      '"></label>' +
      '<label>月份<select name="month" data-field="calendarMonth">' +
      months
        .map(
          (v) =>
            '<option value="' +
            v +
            '"' +
            (v === Number(ui.calendarMonth ?? m.month) ? ' selected' : '') +
            '>' +
            v +
            '月</option>'
        )
        .join('') +
      '</select></label><button type="submit" class="btn">前往</button></form></details>'
    );
  }
  function calendar(s, ui) {
    const m = C.monthRows(s, ui.month);
    if (!m) return '<p>世界时间尚未明确，暂不推算日历。</p>';
    const selected =
      m.rows.find(
        (d) => d.ms !== null && d.ms === ui.calendarDay?.ms && d.calendar === ui.calendarDay?.calendar
      ) ||
      m.rows.find((d) => d.today && d.month === m.month) ||
      m.rows.find((d) => d.month === m.month && d.day === 1);
    const next = m.本组大比,
      groupName = next?.会期?.赛区;
    const countdown = next
      ? next.剩余日数
        ? '距开赛 ' + next.剩余日数 + ' 日'
        : next.状态 === '进行中'
          ? '本届进行中'
          : '已到会期'
      : '';
    const weeks = [];
    for (let i = 0; i < m.rows.length; i += 7) {
      const week = m.rows.slice(i, i + 7);
      weeks.push(calendarWeek(week, m.month, selected, groupName));
    }
    const conflicts = C.calendarConflicts(selected.events, selected.ms, selected.calendar);
    const pending = m.undated.length
      ? '<details class="wf-calendar-pending"><summary>待排期 ' +
        m.undated.length +
        ' 项</summary>' +
        m.undated
          .map(
            (e) =>
              '<div class="wf-line"><strong>' +
              E(e.标题) +
              '</strong>' +
              '<div class="study-actions">' +
              link('查看', 'agenda', { id: e.id }) +
              (e.来源 === '日程' && C.canRemoveSchedule(s, e.编号)
                ? button('删除', 'delete-schedule', { id: e.编号 })
                : '') +
              '</div>' +
              '</div>'
          )
          .join('') +
        '</details>'
      : '';
    const weekday = '日一二三四五六'[new Date(selected.ms).getUTCDay()];
    const selectedDate = calendarDate(selected, false, true);
    const plotTime = s.世界.当前时间,
      plotParts = plotTime.match(/^(.*?\d+年)[·・\s]*(.+)$/);
    const plotDate = (plotParts?.[2] || plotTime)
      .replace(
        /(\d{1,2})[点时](\d{1,2})分/g,
        (_, hour, minute) => hour.padStart(2, '0') + ':' + minute.padStart(2, '0')
      )
      .replaceAll('·', ' · ');
    const locations = C.str(s.世界?.当前地点)
      .split(/[·・]/)
      .map((v) => v.trim())
      .filter(Boolean);
    const site = locations.pop() || '地点待核对';
    return (
      '<div class="wf-schedule">' +
      '<dl class="wf-calendar-context"><div><dt>' +
      icon('clock') +
      '剧情时间</dt><dd><strong>' +
      E(plotDate) +
      '</strong>' +
      (plotParts ? '<small>' + E(plotParts[1].replaceAll('·', ' · ')) + '</small>' : '') +
      '</dd></div>' +
      '<div><dt>' +
      icon('city') +
      '所在地点</dt><dd><strong>' +
      E(site) +
      '</strong>' +
      (locations.length ? '<small>' + E(locations.join(' · ')) + '</small>' : '') +
      '</dd></div></dl>' +
      '<section class="wf-schedule-main" aria-label="月历"><div class="wf-calendar-nav">' +
      calendarMonthPicker(m, ui) +
      '<div class="wf-calendar-controls">' +
      button('回到今日', 'calendar-today') +
      '<div class="wf-calendar-arrows"><button type="button" class="wf-calendar-arrow previous" data-action="month" data-step="-1" aria-label="上月" title="上月"></button>' +
      '<button type="button" class="wf-calendar-arrow next" data-action="month" data-step="1" aria-label="下月" title="下月"></button></div></div></div>' +
      '<div class="wf-calendar-board"><div class="wf-calendar-week" aria-hidden="true">' +
      ['一', '二', '三', '四', '五', '六', '日'].map((v) => '<span>' + v + '</span>').join('') +
      '</div><div class="wf-month-grid" role="group" aria-label="' +
      m.month +
      '月日历">' +
      weeks.join('') +
      '</div></div>' +
      '<div class="wf-calendar-legend"><span class="sect">宗门会期</span><span class="personal">个人日程与期限</span>' +
      '<span class="today">今日</span></div></section>' +
      '<aside class="wf-calendar-rail"><section class="wf-calendar-day-panel" id="wf-calendar-day-panel" aria-labelledby="wf-calendar-day-title">' +
      '<div class="wf-calendar-day-head"><div aria-live="polite"><h3 id="wf-calendar-day-title">' +
      selected.month +
      '月' +
      selected.day +
      '日</h3><span>' +
      E(selected.calendar !== m.calendar ? selected.calendar + ' · ' : '') +
      '周' +
      weekday +
      ' · ' +
      selected.events.length +
      ' 项安排</span></div>' +
      button('＋ 记事', 'note', { date: selectedDate }) +
      '</div>' +
      conflicts
        .map((pair) => '<p class="wf-calendar-conflict">' + E(pair.join(' 与 ')) + ' 的到场时段重叠。</p>')
        .join('') +
      (selected.events.length
        ? selected.events.map((e) => calendarItem(s, e)).join('')
        : '<p class="wf-calendar-empty">这一天暂无安排。</p>') +
      '</section>' +
      (next
        ? '<section class="wf-calendar-next"><div><span>本境界大比</span><strong>' +
          E(next.标题) +
          '</strong><small>' +
          E(calendarRange(next)) +
          '</small></div><div><span>' +
          E(countdown) +
          '</span>' +
          link('查看大比', 'tournament') +
          '</div></section>'
        : '') +
      pending +
      '</aside></div>'
    );
  }
  function note(ui) {
    return (
      (ui.modal.date
        ? '<p>所选日期 · ' + E(ui.modal.date) + '</p>'
        : '<p>已约定的事项有日期才排期，未知日期先保留待定。</p>') +
      '<textarea data-field="note" aria-label="修行记事" placeholder="写下事项、已约定时间与地点">' +
      E(ui.note || '') +
      '</textarea>' +
      button('拟写记事', 'save-note')
    );
  }
  return { calendar, calendarRange, note };
}
function createWanfaCityViewPage(C, { E, br, icon, button, link, list }, { cityView }) {
  function city(s, ui) {
    const place = locateWanfaPlace(s.世界?.当前地点, C.inSect(s));
    const atlas = cityView.atlas(
      ui.atlasView,
      place,
      ui.atlasDistrict,
      (name, here) =>
        '<button type="button" class="wf-atlas-place-link" data-action="ask" data-text="' +
        E(
          '我想了解「' +
            name +
            '」的公开情况与当前准入条件，请核对我的身份、地点与实际可知信息；查看不自动前往，不公开禁区机密。'
        ) +
        '"' +
        (here ? ' aria-current="location"' : '') +
        '><span>' +
        E(name) +
        '</span>' +
        icon('arrow') +
        '</button>'
    );
    const news = list(s, '闻讯');
    return (
      '<header class="wf-atlas-heading"><h2>万法天仪</h2>' +
      (place.text
        ? '<p class="wf-atlas-location"><span>当前位置</span><strong>' +
          E(place.name || place.text) +
          '</strong></p>'
        : '') +
      '</header>' +
      atlas +
      (news.length
        ? '<details class="wf-city-news" data-wf-key="atlas-news"><summary>' +
          icon('lamp') +
          '<span>城中近况</span><small>' +
          news.length +
          ' 条</small>' +
          icon('down') +
          '</summary>' +
          '<ul>' +
          news
            .map(
              ([id, n]) =>
                '<li><div><h3>' +
                E(n.标题 || id) +
                '</h3><p>' +
                br(n.摘要 || n.说明) +
                '</p>' +
                (n.来源 ? '<small>' + E(n.来源) + '</small>' : '') +
                '</div>' +
                '<div class="study-actions">' +
                link('查看', 'record', { collection: '闻讯', id }) +
                button('删除', 'delete-news', { id }) +
                '</div>' +
                '</li>'
            )
            .join('') +
          '</ul></details>'
        : '')
    );
  }
  return { city };
}
function createWanfaHome(
  C,
  { E, button, link, list, reward, folio: F },
  frame,
  { yanProgress, yanAffinity, studyCard, practice, puppet }
) {
  const { icon, target, tiny, btn, more, art, title, heading, dial, flourish, feature, format, lanterns } =
    frame;
  const short = (d) =>
    '初一 初二 初三 初四 初五 初六 初七 初八 初九 初十 十一 十二 十三 十四 十五 十六 十七 十八 十九 二十 廿一 廿二 廿三 廿四 廿五 廿六 廿七 廿八 廿九 三十 卅一'.split(
      ' '
    )[d - 1];
  const monthStr = (m) =>
    ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'][m - 1] + '月';
  function address(place) {
    const parts = String(place || '')
      .split(/[·・]/)
      .map((part) => part.trim())
      .filter(Boolean);
    if (parts.length >= 6 && parts.at(-1).length >= 20 && /[，。；！？]/.test(parts.at(-1))) parts.pop();
    return { short: parts.at(-1) || '地点待核对', full: parts.join(' · ') || '地点待核对' };
  }
  const timeOf = (date) =>
    `${String(date.getUTCHours()).padStart(2, '0')}:${String(date.getUTCMinutes()).padStart(2, '0')}`;
  function dateLine(world) {
    const raw = world?.当前时间,
      stamp = C.parseDate(raw);
    if (stamp === null) return raw || '时间待核对';
    const t = new Date(stamp),
      era = C.dateInfo(raw)?.calendar;
    return (
      `${era ? era + ' · ' : ''}${t.getUTCFullYear()}年${t.getUTCMonth() + 1}月${t.getUTCDate()}日` +
      (/\d[点时:：]|[子丑寅卯辰巳午未申酉戌亥]时/.test(raw) ? ' ' + timeOf(t) : '')
    );
  }

  function affairs(s, ui = {}) {
    const elder = C.elder(s),
      kind = elder ? '职事' : '任务',
      arr = [];
    for (const [id, t] of list(s, kind).filter(([, v]) =>
      elder ? !['已完成', '已归档'].includes(v.状态) : ['进行中', '待结算'].includes(v.状态)
    )) {
      const issue = elder
        ? null
        : C.taskIssue(s, id, {
            narrativeSettled: Boolean(ui.narrativeSettled?.[id]),
            narrativePaid: Boolean(ui.narrativePaid?.[id]),
          });
      const detail = elder ? t.状态 : issue ? issue.label : reward(t);
      arr.push([t.名称 || id, detail, kind, id]);
    }
    for (const [id, t] of list(s, '办理').filter(([, v]) => ['待确认', '已批准', '待核价'].includes(v.状态)))
      arr.push([t._凭证?.名称 || id, t.状态, '办理', id]);
    for (const [id, v] of list(s, '闻讯'))
      arr.push([v.标题 || id, v.来源 || v.类别 || '同门消息', '闻讯', id]);
    return `<section>${heading('近期事务', link(elder ? '明镜职事' : '功德堂', 'page', { page: 'merit' }))}<div class="instrument-affairs">${arr.length ? arr.map(([title, detail, collection, id]) => collection === '任务' ? `<button type="button" data-action="task-offer" data-id="${E(id)}"><span>${E(collection)}</span><div><strong>${E(title)}</strong><small>${E(detail || '已登记')}</small></div>${icon('right')}</button>` : `<button type="button" data-action="record" data-collection="${E(collection)}" data-id="${E(id)}"><span>${E(collection)}</span><div><strong>${E(title)}</strong><small>${E(detail || '已登记')}</small></div>${icon('right')}</button>`).join('') : '<p>暂无待办事务或同门消息。</p>'}</div></section>`;
  }

  function hero(s, repair) {
    const p = s.主角,
      role = C.role(s) || '待核对',
      name = p.姓名 || '名籍待核对';
    const realm =
      String(p.境界 || '')
        .replace(/\s*[（(]\s*DC\s*[:：]\s*\d+\s*[）)]/gi, '')
        .trim() || '境界待核对';
    const place = address(s.世界?.当前地点),
      area = place.full.split(' · ').slice(-2, -1)[0] || '当前所在';
    const label = role.replace(/弟子$/, '').replace('长老亲传', '亲传');
    const meter = Number.isFinite(p.修为) && p.修为 >= 0 && p.修为 <= 100;
    return `<section class="panorama" aria-label="个人宗籍">${art('moonart')}<div class="dust" aria-hidden="true">${lanterns}</div>
      <div class="profile">
      <button class="date" ${target('calendar')}>${icon('time', 17)}<span>${E(dateLine(s.世界)).replace(/(\d+年\d+月\d+日.*)$/, '<span class="date-stamp">$1</span>')}</span></button>
      <h1 class="brush"><span class="moon-name" ${[...String(name)].length > 4 ? 'data-long' : ''} title="${E(name)}">${E(name)}</span><span class="seal" title="${E(role)}" aria-label="${E(role)}">${[...label].map((c) => '<i>' + E(c) + '</i>').join('')}</span></h1>
      <div class="rank"><span>${icon('lotus', 25)}${E(realm)}</span><i class="vline"></i><button ${target('page', { page: 'merit' })}>${icon('coin', 19)}宗门贡献 <strong>${format(p.宗门贡献)}</strong></button></div>
      <div class="cultivation"><div class="measure"><span>修为 <b>${format(p.修为)}</b>${meter ? ' / 100' : ''}</span><span>灵力 <b>${format(p.灵力)}</b></span></div>
      ${meter ? `<div class="bar" role="meter" aria-label="修为" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p.修为}"><i style="width:${p.修为}%"></i></div>` : ''}</div>
      <div class="act">${btn('继续修行', 'practice-action', 'lotus', { kind: '继续修炼' })}${more('名籍与权限', 'profile')}</div></div>
      <button class="spot" ${target('page', { page: 'city' })} title="${E(place.full)}"><span><small>${E(area)}</small>${E(place.short)}</span>${dial(55)}</button>${flourish()}</section>
      ${repair || C.registrationRecovery(s) ? `<div class="moon-repair">${repair ? link('修正宗门称谓', 'sect-repair-open') : ''}${C.registrationRecovery(s) ? link('补登宗籍', 'registration-review') : ''}</div>` : ''}`;
  }
  function yancard(s) {
    const rec = yanProgress(s),
      [label, score] = yanAffinity(s, C.obj(C.extension(s).嫣雨烟往来));
    const stage =
      rec?.stage ||
      rec?.meeting?.状态 ||
      (rec?.sides?.length
        ? '旁支已记录'
        : s.人物?.嫣雨烟 || s.道侣?.嫣雨烟 || score !== null
          ? '已相识'
          : '尚未相识');
    return feature(
      'lady',
      'yan-progress',
      stage,
      '嫣雨烟',
      icon('heart', 15) + ' ' + E(label) + ' ' + E(score ?? '未记录'),
      '查看往来',
      'lotus'
    );
  }
  function experiences(s, events) {
    return events.length
      ? events
          .map(
            (e) =>
              `<article class="panel">${F.dial(F.ic(e.rule === 'debate' ? 'book' : 'flag'))}<h3>${E(e.name)}</h3><p>${E([e.status, e.stage, e.note].filter(Boolean).join(' · '))}</p><div class="study-actions">${button(e.pending ? '办理交接' : '继续此事', 'experience-action', { id: e.id }, true)}${link('查看进展', 'experience', { id: e.id })}</div></article>`
          )
          .join('')
      : '<p>暂无进行中的事件。</p>' + link('修行岁序', 'calendar');
  }
  function eventCard(e) {
    return e
      ? feature(
          'contest',
          'experience',
          e.status || '当前经历',
          e.name,
          E(e.stage || e.note || '进度待核对'),
          e.pending ? '查看交接' : '查看进展',
          'cup',
          { id: e.id }
        )
      : feature('contest', 'calendar', '宗门会期', '岁序寻踪', '暂无进行中的事件', '查看会期', 'calendar');
  }

  function week(s, ui) {
    const state = ui.strip?.time === s.世界?.当前时间 ? ui.strip : null;
    const m = C.monthRows(s, state?.month);
    if (!m) return title('修行岁序', more('月历', 'calendar')) + '<p>剧情时间尚待核对。</p>';
    const days = m.rows.filter((d) => d.month === m.month);
    const selected = days.find((d) => d.day === state?.day) || days.find((d) => d.today) || days[0];
    const last = days.length - 6,
      start = Math.min(last, Math.max(1, state?.start ?? selected.day - 2));
    const params = { value: selected.ms, calendar: selected.calendar, month: m.key };
    const step = (delta) =>
      tiny('moon-step', delta < 0 ? 'left' : 'right', delta < 0 ? '前七日' : '后七日', '', {
        step: delta,
        start,
        day: selected.day,
        month: m.key,
      });
    const cells = days
      .slice(start - 1, start + 6)
      .map(
        (d) =>
          `<button ${target('moon-strip', { month: m.key, start, day: d.day })} aria-label="${m.month}月${d.day}日，${d.events.length}项" aria-pressed="${selected === d}" class="${selected === d ? 'chosen' : ''} ${d.events.length ? 'marked' : ''}"><span class="moon-day-name">${short(d.day)}</span><span class="moon-day-number">${d.day}</span></button>`
      )
      .join('');
    const rows = selected.events;
    const linkLabel = monthStr(m.month) + '历' + (rows.length > 2 ? ' · 共' + rows.length + '项' : '');
    const entries = rows
      .slice(0, 2)
      .map((row) => {
        const clock =
          row.起时明确 && row.开始点 ? timeOf(new Date(row.开始点.ms)) : row.会期 ? '会期' : '当日';
        return `<button class="schedule" ${target('calendar', params)}><time>${E(clock)}</time><span>${E(row.标题)}</span>${icon('right', 15)}</button>`;
      })
      .join('');
    return (
      title('修行岁序', more(linkLabel, 'calendar', params)) +
      `<div id="daily"><div class="mini-days">${step(-7)}${cells}${step(7)}</div><div class="timeline">${entries || '<p class="vacant">此日暂无约定</p>'}</div></div>`
    );
  }
  function shortcuts(s) {
    const elder = C.elder(s),
      kind = elder ? '职事' : '任务';
    const orders = list(s, kind).filter(([, v]) =>
      elder ? !['已完成', '已归档'].includes(v.状态) : ['进行中', '待结算'].includes(v.状态)
    );
    const puppets = puppet.ownedStats(s);
    const all = [
      ['crane', '傀儡一览', puppets.count + ' 具', 'puppet-roster'],
      [
        'scroll',
        '在借典籍',
        list(s, '借阅').filter(([, b]) => C.isBorrowed(b)).length + ' 卷',
        'page',
        { page: 'library' },
      ],
      ['merit', elder ? '明镜职事' : '功德委托', orders.length + ' 项', 'moon-jobs'],
      ['letters', '同门消息', list(s, '闻讯').length + ' 则', 'moon-news'],
    ];
    const buttons = all.map(([i, name, n, a, params]) => {
      const summary = a === 'puppet-roster' && puppets.count
        ? `<span class="moon-machines" title="${E(puppets.summary)}">${E(puppets.summary)}</span>`
        : '';
      return `<button ${target(a, params)}><span class="sigil">${icon(i, 26)}</span><strong>${name}</strong><small>${n}</small>${summary}${icon('right', 15)}</button>`;
    });
    return `<div class="shortcuts">${buttons.join('')}</div>`;
  }
  function home(s, ui) {
    const events = C.experiences(s);
    return (
      hero(s, ui.sectRepair) +
      `<div class="home-base"><div class="duo">
      <section class="experience">${title('当前经历', more('全部经历' + (events.length ? ' · ' + events.length : ''), 'moon-all'))}<div class="pair">${eventCard(events[0])}${yancard(s)}</div></section>
      <section class="agenda">${week(s, ui)}</section></div>${shortcuts(s)}
      <div class="moon-desk records"><section>${title('案头修行', link('门内大比', 'tournament'))}<div class="instrument-study"><p class="moon-identity-note">${E(C.role(s))} · 师承　${E(C.extension(s).名籍?.师承 || '待核对')}</p>${studyCard(s)}${practice(s)}</div></section>${affairs(s, ui)}</div></div>`
    );
  }
  return { home, experiences };
}
function createWanfaIdentityView(C, { E, br, button, link, facts, group, folio: F, num }, { bookAccess }) {
  const yanStages = ['第一次接触已完成', '再次接触已完成', '第三次接触已完成'];
  const yanEndings = ['圣女的幸福已达成', '圣女的沉沦已达成'];
  function yanAffinity(s, records) {
    const asScore = (value) => {
      if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return null;
      const score = Number(value);
      return Number.isFinite(score) ? score : null;
    };
    const partner = s.道侣?.嫣雨烟;
    if (partner && typeof partner === 'object') return ['当前亲密', asScore(partner.亲密)];
    const current = asScore(s.人物?.嫣雨烟?.好感),
      last = records.关系记录;
    if (current !== null) return ['当前好感', current];
    if (last?.已核实 === true && last.类别 === '好感') {
      const archived = asScore(last.数值);
      if (archived !== null) return ['上次核实好感', archived];
    }
    return ['当前好感', null];
  }
  function yanProgress(s) {
    const raw = s.事件?.嫣雨烟故事线;
    const stageIndex = yanStages.indexOf(raw),
      ending = yanEndings.includes(raw);
    const stage = stageIndex >= 0 || ending ? raw : '';
    const records = C.obj(C.extension(s).嫣雨烟往来);
    const sides = [
      ['布道会', '圣女的布道会'],
      ['无能的唐弎', '无能的唐弎'],
    ]
      .filter(([key]) => records.旁支?.[key] === '已完成')
      .map(([, name]) => name);
    const meeting =
      records.会面?.已确认 === true && ['约定中', '会面中'].includes(records.会面.状态) ? records.会面 : null;
    if (!stage && !sides.length && !meeting) return null;
    return {
      stage,
      known: yanStages.slice(0, stageIndex + 1),
      affinity: yanAffinity(s, records),
      sides,
      meeting,
      ending,
    };
  }
  function yanCard(s) {
    const record = yanProgress(s) || {
      known: [],
      affinity: yanAffinity(s, C.obj(C.extension(s).嫣雨烟往来)),
    };
    const [label, score] = record.affinity,
      steps = ['初见', '再会', '三度相见'];
    const known = Boolean(s.人物?.嫣雨烟 || s.道侣?.嫣雨烟 || score !== null);
    const stage =
      record.stage ||
      record.meeting?.状态 ||
      (record.sides?.length ? '旁支已记录' : known ? '已相识 · 暂无事件进度' : '尚未相识');
    const milestones = record.known.length
      ? '<ol class="yan-milestones" aria-label="已完成阶段">' +
        record.known
          .map(
            (text, i) =>
              '<li class="' +
              (i === record.known.length - 1 ? 'latest' : '') +
              '" title="' +
              E(text) +
              '"><span aria-hidden="true">' +
              ['一', '二', '三'][i] +
              '</span>' +
              steps[i] +
              '</li>'
          )
          .join('') +
        '</ol>'
      : '';
    return (
      '<section class="yan-card" aria-labelledby="yan-heading"><div class="yan-body"><div class="yan-header">' +
      '<span class="yan-seal" aria-hidden="true">烟</span><h3 id="yan-heading">嫣雨烟<span>故事进度</span></h3></div>' +
      '<p class="yan-stage">' +
      E(stage) +
      '</p><dl class="yan-affinity"><dt>' +
      E(label) +
      '</dt><dd>' +
      E(score ?? '未记录') +
      '</dd></dl>' +
      milestones +
      '</div><div class="yan-footer">' +
      (record.meeting
        ? '<span class="yan-meeting"><i aria-hidden="true"></i>' +
          (record.meeting.状态 === '会面中' ? '会面中' : '已有会面之约') +
          '</span>'
        : '') +
      link('查看往来', 'yan-progress') +
      '</div></section>'
    );
  }
  function yanDetails(s) {
    const record = yanProgress(s);
    const [label, value] = record?.affinity ?? yanAffinity(s, C.obj(C.extension(s).嫣雨烟往来));
    const history = record ? record.known.concat(record.ending ? [record.stage] : []) : [];
    const meeting = record?.meeting;
    const present = Boolean(s.人物?.嫣雨烟 || s.道侣?.嫣雨烟 || value !== null);
    const paths = {
      bud: '<path d="M16 2C10 10 9 16 16 24C23 16 22 10 16 2ZM16 24Q6 23 5 9Q11 11 12 15M16 24Q26 23 27 9Q21 11 20 15M12 22Q5 19 1 19Q5 27 16 26Q27 27 31 19Q27 19 20 22M10 29H22M16 12V19"/>',
      moon:'<path d="M21 3A13 13 0 1 0 29 20A12 12 0 0 1 21 3Z"/><path fill="currentColor" stroke="none" d="M23 6Q23 11 28 12Q23 13 23 18Q22 13 17 12Q22 11 23 6ZM12 16Q12 19 15 20Q12 21 12 24Q11 21 8 20Q11 19 12 16ZM28 1L29 4L31 5L29 6L28 8L27 6L25 5L27 4Z"/>',
      star: '<path d="M16 1Q17 14 30 16Q17 18 16 31Q15 18 2 16Q15 14 16 1ZM4 6L16 12L28 6L21 16L28 26L16 20L4 26L11 16Z"/>',
      heart:'<path fill="currentColor" fill-opacity=".15" d="M16 28Q1 18 3 10C4 4 12 3 16 10C20 3 28 4 29 10Q31 18 16 28Z"/><path d="M7 12Q7 9 10 9M16 17V23M13 20H19"/>',
      pin:'<path d="M16 30C12 25 6 18 6 12A10 10 0 1 1 26 12C26 18 20 25 16 30Z"/><path d="M16 7Q16 11 21 12Q16 13 16 17Q15 13 11 12Q15 11 16 7Z"/>',
      tick:'<path d="M5 16 13 24 27 8" stroke-width="3" />',
      scroll:'<path d="M7 2H26a3 3 0 1 1-3 3V25Q23 29 27 29H9Q5 29 5 25V6Q5 2 7 2ZM23 22H9Q7 27 11 29M11 8H18M11 13H18M11 18H15"/>',
    };
    const glyph=kind=>'<svg viewBox="0 0 32 32" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65">'+paths[kind]+'</svg>';
    const ray='<svg class="yd-spray" aria-hidden="true" width="110" height="22" viewBox="0 0 110 22"><g fill="none" stroke="currentColor"><path d="M0 11H11L16 6L21 11L16 16L11 11M21 11H92M36 11Q39 6 47 6H71Q78 6 78 2Q78 0 75 1M44 11Q47 16 55 16H60M65 16H78"/></g><path fill="currentColor" d="M16 8L19 11L16 14L13 11ZM96 5Q96 10 102 11Q96 12 96 17Q95 12 90 11Q95 10 96 5Z"/></svg>';
    const heading=name=>'<h3 class="yd-heading">'+ray+'<span>'+name+'</span>'+ray+'</h3>';
    const nameFor=x=>({'第一次接触已完成':'初次接触','再次接触已完成':'再次接触','第三次接触已完成':'第三次接触'})[x]||x.replace(/已达成$/,'');
    const step=(x,i)=>'<li class="yd-node" title="'+E(x)+'"><span class="yd-token">'+glyph(['bud','moon','star'][i]||'star')+'</span><span class="yd-nodecopy"><strong>'+E(nameFor(x))+'</strong><small>'+glyph('tick')+(x.endsWith('已达成')?'已达成':'已完成')+'</small></span></li>';
    const sc = value === null ? (present || record ? '未记录' : '尚未相识') : E(value);
    const score = '<p class="yd-score">'+glyph('heart')+'<span>'+E(label)+'</span><b class="'+(value===null?'yd-pending':'')+'">'+sc+'</b></p>';
    const hero='<div class="yd-cover"><div class="yd-picture" aria-hidden="true"></div><div class="yd-tracery" aria-hidden="true"></div><div class="yd-ink"><div class="yd-kicker">'+glyph('bud')+'宗籍 <i></i> 私人往来</div><h2 id="wf-dialog-title">嫣雨烟</h2>'+score+'</div><span class="yd-motes" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span></div>';
    const where = String(meeting?.地点||'').trim();
    const scene=(where.endsWith('传道大殿')?' yd-lecture':'');
    const appointment = !meeting ? '' : '<section class="yd-plan'+scene+'"><div aria-hidden="true" class="yd-location"></div><div class="yd-plan-copy"><div><h3>会面之约</h3><span class="yd-status">'+E(meeting.状态)+'</span></div>'+(where?'<p>'+glyph('pin')+'<strong'+(where.length>6?' data-long':'')+'>'+E(where)+'</strong></p>':'')+'</div></section>';
    const timeline = history.length ? '<section class="yd-history">'+heading('往来足迹')+'<ol aria-label="已发生的剧情" class="yd-steps '+(history.length>2?'yd-many':'')+'">'+history.map(step).join('')+'</ol></section>' : '';
    const sides=record?.sides?.length?'<section class="yd-sides">'+heading('旁支纪事')+'<ul>'+record.sides.map(n=>'<li>'+glyph('scroll')+'<span>'+E(n)+'</span><small>已完成</small></li>').join('')+'</ul></section>':'';
    const content = hero+'<div class="yd-leaf">'+(appointment+timeline+sides||'<p class="yd-empty">'+glyph('scroll')+(present?'暂无往来记录':'尚未相识，暂无往来记录')+'</p>')+'</div>';
    return { content, lecture: Boolean(scene) };
  }

  function profile(s) {
    const p = C.obj(s.主角),
      n = C.obj(C.extension(s).名籍);
    const meta = '<span class="fp-accessible">正式宗籍</span>' + F.tag(C.role(s) || '待核对', 'grade') + F.attr(p.境界 || '待核对', 'lotus');
    return F.sheet('profile', 'palace', 'seal', '宗籍 · 名籍与权限', meta,
      '<div class="fp-pass"><div class="fp-plate" aria-hidden="true"><span>万<br>法</span></div>' +
      '<div><small>宗门贡献</small><strong>' + num(p.宗门贡献) + '</strong></div><div class="fp-training">' +
      F.line('灵根', p.灵根 || '待核对') + F.line('师承', n.师承 || '待核对') + F.line('居所', n.居所 || '待核对') +
      '</div></div>' + F.head('入门记载') +
      F.row([
        ['calendar', '入门时间', n.入门时间 || '待核对'],
        ['lamp', '入门方式', n.入门方式 || '待核对'],
        ['seal', '存档称谓', n.称谓 || p.宗门 || '待核对'],
      ], 'triplet fp-reg') + F.head('宗门权限') +
      F.row([
        ['book', '藏经范围', bookAccess(s)],
        ['tick', '办理阶段', C.extension(s).入门?.阶段 || '待核对'],
      ], 'two slim') +
      group('', [
        [
          '资源申领',
          C.special(s)
            ? '指定六种丹药按明镜阁审批免费配给；天罡合体丹须长老会议表决及宗主核准，虚灵丹不套免费待遇。'
            : '依身份、贡献、实际库存与审批办理。',
        ],
        ['权限边界', '阅览资格不代表已习得，审批不代表已交付。'],
      ]) +
      '<div class="dialog-actions">' +
      button('核对名籍与晋升', 'ask', {
        text: '请核对我已经确认的万法宗身份、师承、居所和真实入门时间，只补齐缺失项。晋升依实际修为与宗门规则办理，不重复招生、发令、发月俸或提高境界。',
      }) +
      '</div>', p.姓名
    );
  }
  function sectRepair(form) {
    const rows = form.proofs
      .map((proof) => '<li><small>' + E(proof.label) + '</small><span>' + E(proof.text) + '</span></li>')
      .join('');
    const lead = form.conflict
      ? '现有称谓、名册或前文存在出入，请按实际情况选择。'
      : form.suggested
        ? '建议使用「' + form.suggested + '」，也可以改选。'
        : '现有记录不足以判定具体身份，请按实际剧情选择。';
    const choices = form.options
      .map(
        (title) =>
          '<option value="' +
          E(title) +
          '"' +
          (title === form.selected ? ' selected' : '') +
          '>' +
          E(title) +
          '</option>'
      )
      .join('');
    return (
      '<p>机关令无法识别第 ' +
      E(form.floor) +
      ' 楼主变量中的宗门称谓。请在此核对并修改。</p>' +
      '<div class="sect-repair-original"><small>当前宗门称谓</small><strong>' +
      E(form.rawText || '（空值）') +
      '</strong></div>' +
      (rows ? '<ul class="sect-repair-evidence" aria-label="匹配依据">' + rows + '</ul>' : '') +
      '<p id="wf-sect-guidance" class="dialog-note">' +
      E(lead) +
      '</p>' +
      '<div class="wf-form"><label class="wide">写入主变量的宗门称谓<select data-field="sect-repair-title" aria-describedby="wf-sect-guidance"><option value="">请选择正式称谓</option>' +
      choices +
      '</select></label></div>' +
      (form.registered && form.selected && C.sectTitleRole(form.selected) !== form.registered
        ? '<p class="dialog-note">所选称谓与在籍名册不同，宗门权限仍需核对名籍。</p>'
        : '') +
      '<div class="dialog-actions">' +
      button('确认修改', 'sect-repair-save', { id: form.id }, true, !form.selected) +
      button('稍后处理', 'close-dialog') +
      '</div>'
    );
  }
  function pendingHome(s, repair) {
    const p = C.obj(s.主角),
      x = C.extension(s),
      name = C.obj(x.名籍);
    const conflictText = C.pendingReason(s);
    const facts = [
      ['主变量宗门', p.宗门 || '未记录'],
      ['万法宗名籍', [name.宗籍状态 || '未登记', name.正式宗籍].filter(Boolean).join(' · ') || '未记录'],
      ['师承', name.师承 || '未记录'],
      ['实际修为', p.境界 || '未记录'],
    ];
    const recorded = ['任务', '借阅', '研造'].flatMap((kind) =>
      C.collection(x, kind)
        .filter(([, row]) => kind === '借阅' || row.状态 !== '待接取')
        .map(([id, row]) => [kind, row.名称 || id, row.状态 || row.阶段 || '已登记'])
    );
    const rows = recorded
      .map(
        ([kind, label, state]) =>
          '<li><span>' + E(label) + '</span><small>' + E(kind + ' · ' + state) + '</small></li>'
      )
      .join('');
    return (
      '<div class="wf-pending" data-mode="pending-registration">' +
      '<section class="wf-pending-summary" aria-labelledby="wf-register-status">' +
      '<h3 id="wf-register-status">宗籍待核对</h3><p>' +
      E(conflictText) +
      '</p><p class="dialog-note">已有个人记录仍可查阅，核实正式宗籍后自动开放传道、藏经、百工、功德、仙城与设置。</p>' +
      '<dl class="wf-pending-facts">' +
      facts
        .map(([label, value]) => '<div><dt>' + E(label) + '</dt><dd>' + E(value) + '</dd></div>')
        .join('') +
      '</dl>' +
      '<div class="dialog-actions">' +
      (repair ? button('修正宗门称谓', 'sect-repair-open', {}, true) : '') +
      (C.registration(s).pending ? button('核对名籍', 'registration-review', {}, !repair) : '') +
      '</div></section>' +
      '<div class="wf-pending-columns">' +
      yanCard(s) +
      '<section class="wf-pending-records"><h3>已登记的个人记录</h3>' +
      (rows ? '<ul>' + rows + '</ul>' : '<p>暂无已登记的任务、借阅或研造。</p>') +
      '</section></div></div>'
    );
  }
  function leaseHome(leases) {
    return (
      '<div class="wf-pending" data-mode="lease-handoff"><section class="wf-pending-summary">' +
      '<h3>离籍工坊交接</h3><p>按原租约办理归还、取回和结清。</p></section>' +
      '<div class="wf-pending-columns">' +
      leases
        .map(
          (lease) =>
            '<section class="wf-pending-summary"><h3>' +
            E(lease.name) +
            '</h3>' +
            facts([
              ['原办理编号', lease.id],
              ['租约状态', lease.status],
              ['办理地点', lease.place],
              ['原租期起', lease.start],
              ['原租期至', lease.end],
            ]) +
            button('拟写交接请求', 'lease-handoff', { id: lease.id }, true) +
            '</section>'
        )
        .join('') +
      '</div></div>'
    );
  }
  function newsList(s, ui = {}) {
    const messages = C.collection(C.extension(s), '闻讯');
    const confirmClear = Boolean(ui.newsConfirmClear);
    const cards = messages
      .map(
        ([id, msg]) =>
          '<article class="panel" data-wf-key="闻讯-' +
          E(id) +
          '">' +
          F.dial(F.ic('post')) +
          '<h3>' +
          E(msg.标题 || id) +
          '</h3><p>' +
          E([msg.来源 || msg.类别 || '同门消息', msg.时间].filter(Boolean).join(' · ')) +
          '</p>' +
          (msg.摘要 ? '<p>' + br(msg.摘要) + '</p>' : '') +
          '<div class="study-actions">' +
          link('查阅消息', 'record', { collection: '闻讯', id }) +
          button('删除', 'delete-news', { id }) +
          '</div></article>'
      )
      .join('');
    const clearBar =
      messages.length >= 2
        ? confirmClear
          ? '<div class="wf-local-feedback" data-wf-key="news-clear-confirm"><p>确认清空全部 ' +
            messages.length +
            ' 条同门消息？清空后仅移除闻讯记录，不影响其他宗门数据。</p><div class="study-actions">' +
            button('确认清空', 'clear-news-confirm', {}, true) +
            button('取消', 'clear-news-cancel') +
            '</div></div>'
          : '<div class="dialog-actions">' + button('清空全部消息', 'clear-news') + '</div>'
        : '';
    return F.sheet(
      'list',
      'palace',
      'post',
      '宗籍 · 同门往来',
      '',
      (cards || '<p>暂无同门消息。</p>') + clearBar
    );
  }
  function confirmDelete(req) {
    if (!req) return '<p>待确认事项已变化。</p>';
    return F.sheet(
      'memo',
      'palace',
      'warning',
      '万法机关令 · 二次确认',
      F.tag(req.kindLabel || '记录清理', 'grade'),
      '<div class="wf-local-feedback" data-wf-key="delete-confirm-box"><p>确定要删除' +
        E(req.kindLabel || '此记录') +
        '「<strong>' +
        E(req.label || req.id) +
        '</strong>」吗？</p>' +
        (req.note ? '<p class="dialog-note">' + E(req.note) + '</p>' : '') +
        '</div><div class="dialog-actions">' +
        button('确认删除', 'confirm-delete-apply', {}, true) +
        button('取消', 'confirm-delete-cancel') +
        '</div>',
      '确认删除' + (req.kindLabel || '记录')
    );
  }
  return { profile, yanProgress, yanAffinity, yanDetails, pendingHome, leaseHome, sectRepair, newsList, confirmDelete };
}
function createWanfaLibraryView(
  C,
  { E, br, icon, button, link, empty, list, intro, folio: F },
  { offerCost, receiptStatus, currentUpdate, bookAccess, loanDate }
) {
  function bookCard(s, id, o) {
    const category = o.分类 || (o.品阶 ? '' : '典籍');
    const labels = [...new Set([category, o.品阶, o.层数 && '第' + o.层数 + '层'].filter(Boolean))];
    const action =
      '<div class="study-actions">' +
      button(C.permitted(s, o) ? (o.方式 === '查阅' ? '查看与查阅' : '查看与申请') : '查看条件', 'offer', { id }) +
      (C.canRemoveCatalog(s, id) ? button('删除', 'delete-catalog', { id }) : '') +
      '</div>';
    return `<article class="panel book-card">
      <div class="book-art">${F.bookCover(o, id)}</div>
      <div class="book-copy">
        <div class="book-meta"><span>${E(labels.join(' · '))}</span><small>${E(o.方式)}</small></div>
        <h3>${E(o.名称 || id)}</h3>
        ${o.描述 ? '<p>' + br(o.描述) + '</p>' : ''}
      </div>
      <div class="book-footer"><span>${E(offerCost(s, o))}</span>${action}</div>
    </article>`;
  }
  function bookRows(s, ui) {
    return (
      list(s, '目录')
        .filter(
          ([, o]) =>
            F.isVolume(o.方式) &&
            (o.名称 + ' ' + o.分类 + ' ' + o.描述).includes(ui.search || '')
        )
        .map(([id, o]) => bookCard(s, id, o))
        .join('') ||
      empty(
        '这份已确认目录中暂无对应典籍。',
        '我想向藏经阁问询适合当前境界和阅览权限的典籍、阵图或机关图谱。请只整理少量实际可提供的目录，费用未确认则不填单价。'
      )
    );
  }
  const loanRecovery =
    '请核对前文已经实际交付或归还的万法藏经阁典籍。按已有记录补齐借阅状态和已确认的应还时间；有办理凭据沿用原记录，已扣贡献不再扣，未知日期留空。';
  function library(s, ui, health) {
    const borrowed = list(s, '借阅').filter(([, b]) => C.isBorrowed(b));
    const pending = list(s, '办理').filter(
      ([, r]) => ['借阅', '归还'].includes(r._凭证?.类型) && ['待确认', '已批准'].includes(r.状态)
    );
    const update = currentUpdate(health);
    return (
      intro('卷藏与借阅', '万法藏经阁', bookAccess(s) + '。权限与研习记录分别核对。') +
      '<label class="search-bar">' +
      icon('search') +
      '<input data-field="search" value="' +
      E(ui.search || '') +
      '" placeholder="寻一卷典籍、阵图或机关图谱" aria-label="检索典籍"></label><div class="catalog" id="wf-book-results">' +
      bookRows(s, ui) +
      '</div><section class="panel"><div class="small-label">我的借阅</div>' +
      borrowed
        .map(
          ([id, b]) =>
            '<div class="wf-line"><div><strong>' +
            E(b.名称) +
            '</strong><p>' +
            E(loanDate(s, b)) +
            '</p></div>' +
            button('申请归还', 'apply', { type: '归还', id }) +
            '</div>'
        )
        .join('') +
      (borrowed.length ? '' : '<p>尚无正在借阅的典籍。</p>') +
      pending
        .map(([id, r]) => {
          const feedback = ui.recordFeedback?.['办理|' + id];
          return (
            '<div class="wf-line"><div><strong>' +
            E(r._凭证.名称) +
            '</strong><p>' +
            E(receiptStatus(s, r)) +
            '</p>' +
            (feedback
              ? '<p class="wf-local-feedback ' +
                E(feedback.level) +
                '" role="status">' +
                E(feedback.text) +
                '</p>'
              : '') +
            '</div>' +
            button('查看办理', 'record', { collection: '办理', id }) +
            '</div>'
          );
        })
        .join('') +
      (update.loan && !pending.length && !update.fields?.includes('借阅')
        ? '<p class="dialog-note">' +
          (update.state === '更新失败'
            ? '本轮借阅更新失败。'
            : ['更新中', '重跑中'].includes(update.state)
              ? '正在核对借阅记录。'
              : '本轮未写入借阅变动。') +
          '</p>'
        : '') +
      '<div class="study-actions">' +
      link('核对前文借阅', 'ask', { text: loanRecovery }) +
      '</div></section>'
    );
  }
  return { library, bookRows };
}
function createWanfaLoans(C) {
  function bookAccess(s) {
    return C.role(s) === '大长老' ? '常规至第九层 · 第十层按卷核验特许' : '最高至第' + C.bookFloor(s) + '层';
  }
  const loanDate = (s, b) =>
    C.dateValue(b.应还时间, s.世界?.当前时间) !== null ? b.应还时间 : '应还时间待核对';
  return { bookAccess, loanDate };
}
function createWanfaMeritView(C, { E, br, button, link, empty, num, list, status, intro }, { J, offerCost }) {
  function pillTable(s) {
    return (
      '<section class="panel"><div class="small-label">核心破境资源申领与配额</div><h3>丹药有定价，申领有章程</h3><table class="ledger"><thead><tr><th>丹药</th><th>常规申领</th><th>费用／审批</th></tr></thead><tbody>' +
      Object.entries(C.pills)
        .map(
          ([name, p]) =>
            '<tr><td>' +
            E(name) +
            '</td><td>' +
            E(
              name === '虚灵丹'
                ? '合体及以上宗门成员'
                : p.战略
                  ? '真传起 · 战略审批'
                  : p.阶 === 1
                    ? '外门起'
                    : p.阶 === 2
                      ? '内门起'
                      : '真传起'
            ) +
            '</td><td>' +
            E(offerCost(s, { 名称: name })) +
            '</td></tr>'
        )
        .join('') +
      '</tbody></table><p>圣位与长老亲传的指定六种丹药按明镜阁审批免费配给；天罡合体丹按当次有表决权的长老名册计票，至少半数赞成后报宗主核准。虚灵丹按实际库存、明镜阁及宗主审批办理，另行核价。</p>' +
      button('问询资源目录', 'ask', {
        text: '我想向任务功德堂核对当前可申领的破境资源和实际库存，请遵循固定价格、身份及审批规则，未确认库存不要编造已到货。',
      }) +
      '</section>'
    );
  }
  function tasks(s, ui) {
    if (C.elder(s))
      return (
        list(s, '职事')
          .map(
            ([id, t]) =>
              '<article class="panel"><div class="small-label">明镜职事 · ' +
              E(t.状态 || '待核对') +
              '</div><h3>' +
              E(t.名称 || id) +
              '</h3><p>' +
              br(t.说明 || t.目标) +
              '</p>' +
              button('查看案卷', 'record', { collection: '职事', id }) +
              '</article>'
          )
          .join('') ||
        empty(
          '尚无已登记的审批、传道或议事事务。明镜阁长老不接取各级任务。',
          '请按我的实际长老职责核对宗门议事、资源审批或传道安排，不给我发布可接取的弟子任务。'
        )
      );
    return J.tasks(s, ui);
  }
  function receiptStatus(s, r) {
    return (
      C.strategicStep(s, r)?.state ||
      (r.状态 === '已完成' ? '已办妥' : r.状态 === '已批准' ? '已批准 · 待结算' : r.状态 || '待核对')
    );
  }
  function receiptDescription(s, r) {
    const step = C.strategicStep(s, r);
    if (step) return step.detail;
    if (r.状态 === '已完成')
      return r._凭证?.类型 === '工坊租借' ? '租期与费用已登记。' : '费用与实际所得已登记。';
    if (r.状态 === '已批准') return '已取得批准，仍待核对实际结果。';
    return r.状态 === '已撤销'
      ? '申请已撤销（未扣款，可删除此废单）。'
      : '已登记待确认，请发送聊天输入框中的行动等待执事核验；取消可点「撤销申请」。';
  }
  function receiptActions(s, id, r) {
    const step = C.strategicStep(s, r);
    return (
      (step?.canConfirm
        ? button(
            '确认费用 · ' + num(step.price) + ' 贡献',
            'price',
            { id, amount: step.price, quote: r.结果?.报价编号 || '' },
            true
          )
        : '') +
      (step?.canDeliver ? button('拟写领取行动', 'deliver', { id }, true) : '') +
      (C.openReceipt(r) && r.结果?.实际交付 !== true ? button('撤销申请', 'cancel', { id }) : '') +
      (C.canRemoveReceipt(s, id) ? button('删除废单', 'delete-receipt', { id }) : '')
    );
  }
  function receiptFlow(s, r) {
    const step = C.strategicStep(s, r),
      finished = r.状态 === '已完成',
      strategic = r._凭证?.类型 === '战略申领';
    const labels = strategic
      ? ['登记申请', '审批核价', '确认费用', '交付结算']
      : ['登记申请', '核验审批', '交付结算'];
    const current = finished
      ? labels.length
      : strategic
        ? {
            待审批: 1,
            待核价: 1,
            待确认费用: 2,
            待实际交付: 3,
            待登记交付: 3,
            待结算: 3,
            库存待核对: 3,
            库存不足: 3,
            贡献不足: 3,
          }[step?.state] || 0
        : r.状态 === '已批准'
          ? 2
          : 1;
    return (
      '<ol class="wf-use-steps" aria-label="办理进度">' +
      labels
        .map(
          (label, i) =>
            '<li class="' +
            (i < current ? 'done' : i === current ? 'current' : '') +
            '"' +
            (i === current ? ' aria-current="step"' : '') +
            '><span aria-hidden="true"></span>' +
            label +
            '</li>'
        )
        .join('') +
      '</ol>'
    );
  }
  function receipts(s) {
    return (
      list(s, '办理')
        .map(
          ([id, r]) =>
            '<section class="panel wf-record" data-collection="办理" data-record-id="' +
            E(id) +
            '" data-wf-key="办理-' +
            E(id) +
            '"><div class="wf-receipt-head"><h3>' +
            E(r._凭证?.名称 || id) +
            '</h3>' +
            status(receiptStatus(s, r), r.状态 === '已完成' ? 'success' : 'pending') +
            '</div>' +
            '<p>' +
            E(receiptDescription(s, r)) +
            '</p>' +
            (r.说明 ? '<p>' + br(r.说明) + '</p>' : '') +
            receiptFlow(s, r) +
            '<div class="study-actions">' +
            receiptActions(s, id, r) +
            link('查看办理详情', 'record', { collection: '办理', id }) +
            '</div></section>'
        )
        .join('') || empty('暂无界面办理记录。')
    );
  }
  function merit(s, ui) {
    const choices = [C.elder(s) ? '明镜职事' : '任务', '资源规则', '物资目录', '办理记录'];
    const chosen = choices.includes(ui.merit) ? ui.merit : choices[0];
    let content =
      chosen === choices[0]
        ? tasks(s, ui)
        : chosen === '资源规则'
          ? pillTable(s)
          : chosen === '办理记录'
            ? receipts(s)
            : list(s, '目录')
                .filter(([, o]) => !['借阅', '拓印', '传承', '查阅'].includes(o.方式))
                .map(
                  ([id, o]) =>
                    '<article class="panel"><div class="small-label">' +
                    E(o.分类 || '物资') +
                    '</div><h3>' +
                    E(o.名称 || id) +
                    '</h3><p>' +
                    br(o.描述) +
                    '</p><div class="reward">' +
                    E(offerCost(s, o)) +
                    '</div>' +
                    '<div class="study-actions">' +
                    button('查看申领条件', 'offer', { id }) +
                    (C.canRemoveCatalog(s, id) ? button('删除', 'delete-catalog', { id }) : '') +
                    '</div>' +
                    '</article>'
                )
                .join('') ||
              empty(
                '实际物资目录尚待核对。',
                '我想问询任务功德堂当前实际可提供的物资、价格及库存，按既定申领规则补充少量目录。'
              );
    return (
      intro(
        C.elder(s) ? '审议与调拨' : '委托与兑换',
        C.elder(s) ? '明镜职事' : '任务功德堂',
        C.elder(s) ? '长老承担高阶职责，不进入任务接取体系。' : '申请、批准与实际兑现分别记录。'
      ) +
      '<div class="tabs">' +
      choices
        .map(
          (v) =>
            '<button class="chip ' +
            (v === chosen ? 'active' : '') +
            '" data-action="merit-filter" data-value="' +
            v +
            '">' +
            v +
            '</button>'
        )
        .join('') +
      '</div>' +
      content
    );
  }
  return { merit, receiptStatus, receiptDescription, receiptActions, receiptFlow };
}
function createWanfaOffersView(C, { E, br, button, num, group, folio: F }) {
  function offerType(s, o) {
    const p = C.pillPolicy(s, o.名称);
    return p ? (p.战略 ? '战略申领' : p.免费 ? '配给' : '兑换') : o.方式;
  }
  function pillRequirements(s, name) {
    if (['筑基丹', '凝金丹', '化婴丹'].includes(name)) return '丹器堂核验身份、破境用途并登记造册';
    if (name === '相生神游丹') return C.special(s) ? '明镜阁审批配给' : '功德堂执事审核实绩、用途及配额';
    if (name === '虚合破元丹') return '宗主核定出丹批次及配给名册，明镜阁审核';
    if (name === '天罡合体丹') return '长老会议至少半数赞成，宗主核准';
    if (name === '虚灵丹') return '宗主与明镜阁审批，按实际库存发放';
    return '';
  }
  function offerCost(s, o) {
    const p = C.pillPolicy(s, o.名称);
    if (p)
      return p.免费
        ? p.战略
          ? '会议表决 · 宗主核准'
          : '明镜阁审批 · 免费配给'
        : p.战略
          ? '战略审批 · 不列常规价格'
          : num(p.价) + ' 贡献';
    return C.count(o.单价) ? num(o.单价) + ' 贡献' + (o.计费单位 === '日' ? '/日' : '') : '报价待核对';
  }
  function offer(s, id, ui) {
    const o = C.extension(s).目录?.[id];
    if (!o) return '<p>目录已变化。</p>';
    const policy = C.pillPolicy(s, o.名称),
      allowed = C.permitted(s, o) && (!policy || policy.资格),
      blockReason = allowed ? '' : C.permissionReason(s, o),
      type = offerType(s, o),
      consultOnly = type === '查阅',
      qty = Number(ui.qty ?? 1),
      days = Number(ui.days ?? 1),
      qtyOK = Number.isInteger(qty) && qty >= 1 && qty <= 99,
      daysOK = Number.isInteger(days) && days >= 1 && days <= 366;
    let total = '待核对报价',
      warning = '';
    if (consultOnly) {
      total = C.count(o.单价) ? (o.单价 === 0 ? '免费查阅' : num(o.单价) + ' 贡献') : '依实核对';
    } else {
      try {
        const p = C.request({ stat_data: s }, type, id, { rid: '预览-' + Date.now(), qty, days }).receipt._凭证;
        total = p.待核价 ? '待审批核价' : p.总价 === 0 ? '免费配给／办理' : num(p.总价) + ' 贡献';
      } catch (error) {
        warning = error.message;
        const price = policy?.免费 ? 0 : policy?.战略 ? undefined : (policy?.价 ?? o.单价);
        if (C.count(price) && qtyOK && daysOK) {
          const sum = price * (type === '借阅' ? (o.计费单位 === '日' ? days : 1) : qty);
          total = num(sum) + ' 贡献';
          if (warning === '宗门贡献不足。' && C.count(s.主角?.宗门贡献) && sum > s.主角.宗门贡献) {
            warning = '宗门贡献不足，当前余额 ' + num(s.主角.宗门贡献) + '，还差 ' + num(sum - s.主角.宗门贡献) + ' 贡献';
          }
        }
      }
    }
    const book = o.分类 === '功法' || F.isVolume(type), pill = o.分类 === '丹药';
    const floor = Number(o.层数);
    const symbol = book ? 'book' : pill ? 'lotus' : 'coin';
    const caption = book ? '万法藏经阁 · 典籍' + type : pill ? '任务功德堂 · 丹药申领' : '功德堂 · 物资办理';
    const grade = book && floor ? '第' + ('一二三四五六七八九十'[floor - 1] || floor) + '层' : o.分类;
    const picture = book
      ? F.bookCover(o, id)
      : pill ? F.dial('<i class="fp-elixir"></i>', 'fp-alchemy') : F.dial(F.ic(symbol));
    const seventhNote =
      floor === 7 && o.需特许 !== false && C.role(s) !== '宗主'
        ? '第七层师承密卷须逐卷核验师承资格或该卷所属长老特许授权。'
        : '';
    const consultPrompt =
      '我想前往万法藏经阁' +
      (floor ? '第' + floor + '层' : '') +
      '查阅「' +
      o.名称 +
      '」，请先核验当前阅览与特许权限；仅馆内查阅，不办理借出或生成借阅记录。';
    return F.sheet('offer', book ? 'book' : pill ? 'lotus' : 'task', symbol, caption,
      F.tag(grade, 'grade') + F.attr(type, 'scroll'),
      '<div class="fp-product">' + picture + '<div class="fp-info"><p>' + br(o.描述) + '</p>' +
      '<div class="fp-fees"><div><small>费用／审批</small><strong>' + E(offerCost(s, o)) +
      '</strong></div><div><small>实际库存</small><strong>' + (C.count(o.库存) ? num(o.库存) : '待问询') +
      '</strong></div></div></div></div>' +
      group('提供与办理条件', [
        ['核验要求', pillRequirements(s, o.名称) || seventhNote],
        ['身份权限', allowed ? '符合已知身份与层级，仍须核验实际条件' : blockReason || '当前权限或条件尚未满足'],
      ], 'fp-short') +
      (!allowed || consultOnly
        ? ''
        : '<div class="wf-form fp-formrow"><div class="fp-cell"><label>数量<input type="number" min="1" max="99" data-field="qty" value="' +
          E(ui.qty ?? 1) +
          '" aria-invalid="' +
          !qtyOK +
          '" aria-describedby="wf-qty-help"></label><p id="wf-qty-help" class="' +
          (qtyOK ? 'wf-form-help' : 'wf-field-message') +
          '">' +
          (qtyOK ? '器物与功法逐项办理。' : '数量须为1至99的整数。') +
          '</p></div>' +
          (type === '借阅'
            ? '<div class="fp-cell"><label>借阅日数<input type="number" min="1" max="366" data-field="days" value="' +
              E(ui.days ?? 1) +
              '" aria-invalid="' +
              !daysOK +
              '" aria-describedby="wf-days-help"></label><p id="wf-days-help" class="' +
              (daysOK ? 'wf-form-help' : 'wf-field-message') +
              '">' +
              (daysOK ? '按此卷实际获准期限核对。' : '借阅日数须为1至366的整数。') +
              '</p></div>'
            : '') +
          '</div><div class="wf-summary-total" data-feedback-zone="price"><span>本次预计费用</span><strong>' +
          E(total) +
          '</strong></div>' +
          (warning
            ? '<p class="wf-local-feedback" data-wf-key="offer-condition">' +
              E(warning) +
              '，可先问询条件；不自动扣费或发货。</p>'
            : '')) +
      '<div class="dialog-actions">' +
      (allowed
        ? consultOnly
          ? button('前往查阅', 'ask', { text: consultPrompt }, true)
          : button('递交' + (type || '办理') + '申请', 'apply', { type, id }, true, Boolean(warning))
        : '') +
      button('先问询条件', 'ask', {
        text: '我想了解「' + o.名称 + '」的实际提供条件、价格、库存及对应审批，不直接获得或学会。',
      }) +
      (C.canRemoveCatalog(s, id) ? button('删除此目录项', 'delete-catalog', { id }) : '') +
      '</div><p class="dialog-note">' +
      (consultOnly
        ? allowed
          ? '前往查阅会拟写馆内阅览行动。'
          : '请先向藏经阁执事核对本卷的阅览条件。'
        : '申请仅登记待办并拟写行动，发送后核验；审批与实际交付分别确认。') +
      '</p>'
    );
  }
  return { offer, offerType, offerCost };
}
function createWanfaRecordsView(
  C,
  { E, button, num, group, folio: F },
  { P, J, puppet, receiptStatus, receiptDescription, receiptFlow, receiptActions }
) {
  function record(s, collection, id, ui = {}) {
    if (collection === '任务') return J.taskOffer(s, id, ui);
    const r = C.extension(s)[collection]?.[id];
    if (!r) return '<p>记录已变化，请重新查看。</p>';
    const puppetProject = collection === '研造' && P.isProject([id, r]);
    const owned = collection === '傀儡名册', work = collection === '研造';
    const scene = (owned || work) ? 'crane' : ({
      研习:'lotus', 课业:'lotus', 借阅:'book', 办理:'task', 职事:'task', 工坊:'crane', 活动:'arena', 闻讯:'crane',
    })[collection] || 'palace';
    const symbol = (owned || work) ? 'cog' : ({研习:'lotus', 课业:'lamp', 借阅:'book', 闻讯:'post'})[collection] || 'scroll';
    let meta = '', lead = '', caption = '万法机关令 · ' + (collection || '已有记录');
    let note = r.进展 || r.说明 || r.摘要;
    const hidden = ['名称', '标题', '结果', '说明', '目标', '进展', '奖励记录'];
    if (owned) {
      caption = '傀儡一览 · 机体详情';
      meta = F.tag(r.机体状态 || r.状态, 'live') + F.attr(r.类型) + F.attr(r.所在,'pin');
      lead = F.pair(r.实际阶位 || r.阶位, r.核心阶位, false);
      hidden.push('实际阶位','核心阶位','类型','机体状态','所在');
    } else if (work) {
      caption = '百工 · 研造记录';
      meta = F.tag(r.状态, 'live') + F.attr(r.阶段) + F.attr(r.场地 || r.地点,'pin');
      hidden.push('状态','阶段',r.场地 ? '场地' : '地点');
      if (puppetProject && P.isUpgrade(r)) {
        caption = '百工 · 傀儡升阶';
        const current = C.extension(s).傀儡名册?.[r.成品编号]?.实际阶位;
        if (current && r.拟定阶位 && current !== r.拟定阶位) {
          lead = F.pair(current,r.拟定阶位,true);
          hidden.push('拟定阶位');
        }
      }
    } else if (collection === '闻讯') {
      meta = F.tag(r.性质,'live') + F.attr(r.来源,'pin') + F.attr(r.时间,'clock');
      lead = F.call(r.摘要 || r.说明 || '暂无摘要',r.类别 || '同门消息');
      hidden.push('性质','来源','时间','类别','摘要');
      if (note === (r.摘要 || r.说明)) note = '';
    } else if (collection === '研习' || collection === '课业') {
      meta = F.tag(r.方向 || r.地点,'grade') + F.attr(r.阶段 || r.状态,'lamp');
      hidden.push('方向','阶段');
      if (typeof r.进展 === 'string' && r.进展) {
        lead = F.call(r.进展,'实际进展');
        note = r.说明 && r.说明 !== r.进展 ? r.说明 : '';
      }
    }
    if (puppetProject && P.specialTier(r)) hidden.push(...puppet.specialKeys);
    else if (puppetProject && (r.报价?.状态 || r.报价?.核定总价 !== undefined)) hidden.push('报价');
    const rows = Object.entries(r).filter(([k]) => !k.startsWith('_') && !hidden.includes(k));
    let body = '';
    if (collection === '职事') {
      body =
        group('事项与进度', [
          ['目标', r.目标 || r.说明],
          ['实际进展', r.进展 || '依已有记录核对'],
          ['状态', r.状态],
          ['地点', r.地点],
          ['期限', r.截止时间 || r.时限],
        ]) +
        group('报酬与交接', [
          ['约定奖励', r.奖励说明 || '依实际职事安排'],
          ['完成依据', r.完成依据],
          ['已兑现记录', r.奖励记录 || '尚无已兑现记录'],
        ]);
    } else if (collection === '办理') {
      const p = C.obj(r._凭证),
        step = C.strategicStep(s, r);
      const price =
        r.状态 === '已完成'
          ? num(r.实扣贡献) + ' 贡献'
          : C.count(step?.price)
            ? num(step.price) + ' 贡献'
            : p.待核价
              ? '待审批核价'
              : C.count(p.总价)
                ? num(p.总价) + ' 贡献'
                : '待核对';
      body =
        receiptFlow(s, r) +
        group('申请摘要', [
          ['办理方式', p.类型],
          ['状态', receiptStatus(s, r)],
          ['数量', p.数量],
          ['费用', price],
          ['申请时间', r.申请时间],
        ]) +
        group('审批与实际结果', [
          ['当前说明', receiptDescription(s, r)],
          ['结果', r.结果],
          ['备注', r.说明],
        ]);
    } else {
      const details = [['说明', note], ['实际结果', r.结果]].filter(([,v]) => v !== '' && v != null);
      body = lead + (rows.length ? group('当前记录', rows) : '') +
        (details.length ? group('进展与说明', details) : '');
    }
    if (puppetProject) body += puppet.projectDetails(s, r, id);
    const confirmStudy =
      collection === '研习' && ui?.studyConfirmDelete === id
        ? '<div class="wf-local-feedback" data-wf-key="study-delete-confirm"><p>二次确认：删除研习「' +
          E(r.名称 || id) +
          '」将移除该条课题进度，不影响已掌握功法。是否确认？</p><div class="study-actions">' +
          button('确认删除研习', 'delete-study-confirm', { id }, true) +
          button('取消', 'delete-study-cancel') +
          '</div></div>'
        : '';
    return F.sheet(owned || work ? 'puppet' : 'record', scene, symbol, caption, meta,
      body +
      confirmStudy +
      '<div class="dialog-actions">' +
      (collection === '办理'
        ? receiptActions(s, id, r)
        : button('拟写后续行动', 'ask', {
            text:
              '我想继续处理「' +
              (r.名称 || r.标题 || id) +
              '」，请核对实际进度、身份、日期与地点，再安排后续，不提前结算或自动推进。',
          }) +
          (collection === '闻讯' ? button('删除此消息', 'delete-news', { id }) : '') +
          (collection === '研习' ? button('删除此研习', 'delete-study', { id }) : '') +
          (collection === '课业' ? button('删除此课业', 'delete-course', { id }) : '') +
          (collection === '日程' && C.canRemoveSchedule(s, id) ? button('删除此日程', 'delete-schedule', { id }) : '')) +
      '</div>'
    );
  }
  return { record };
}
function createWanfaSettingsView(C, { E, button, folio: F }, { loanDate }) {
  function currentUpdate(health) {
    if (health.writeBlocked)
      return { state: '写入已暂停', detail: '原卡未完整保留万法宗记录，请检查原卡与 MVU 后重新启用脚本。' };
    const u = health.update;
    return u?.fingerprint && u.fingerprint === health.currentFingerprint ? u : { state: '待核对' };
  }
  function friendlyUpdateDetail(raw) {
    const text = String(raw ?? '').trim();
    if (!text) return '';
    if (/JSON|结束标签|数组|无法解析/.test(text))
      return '模型本次输出的变量格式不完整，点下方「重跑变量」即可重试（聊天正文保留）。原始提示：' + text;
    if (/模型未返回变量更新|连接|超时|90秒/.test(text))
      return '请求模型失败或超时，请核对设置中的 API 地址、密钥与模型名称后再重试。原始提示：' + text;
    if (/增量操作/.test(text))
      return '重跑为防重复结算已拦截增量指令，请稍后再试或直接按当前界面操作。';
    if (/父级尚未建立|整条替换|脚本凭据|协议内|已有字段/.test(text))
      return '模型输出的记录路径不规范，已自动拦截以保护原存档；点击「重跑变量」可重新整理。原始提示：' + text;
    return text;
  }
  function updateDetails(s, settings, health) {
    const u = currentUpdate(health),
      channel = { body: '正文', extra: '原卡额外解析', api: '独立 API' }[u.mode || settings.mode];
    const loans = (u.loans || []).map((id) => C.extension(s).借阅?.[id]).filter(Boolean);
    const notes = loans.map(
      (b) =>
        (b.名称 || '典籍') +
        ' · ' +
        (C.isBorrowed(b) ? '已登记借阅 · ' + loanDate(s, b) : b.状态 || '借阅状态待核对')
    );
    if (u.loan && !u.fields?.includes('借阅') && u.state === '本轮无变化')
      notes.push('本轮未写入借阅变动。若剧情已实际交接，可在藏经栏核对前文借阅。');
    const failed = /失败|暂停/.test(u.state);
    const glyph = failed ? 'warning' : /成功/.test(u.state) ? 'tick' : /无变化/.test(u.state) ? 'dash' : 'pulse';
    const detail = !['更新成功', '本轮无变化'].includes(u.state) && friendlyUpdateDetail(u.detail);
    return F.sheet('sync','system','pulse','万法机关令 · 当前回复','',
      '<div class="fp-sync' + (failed ? ' fp-failure' : '') + '">' + F.dial(F.ic(glyph)) +
      '<div><small>万法宗记录</small><strong>' + E(u.state) + '</strong>' +
      (detail ? '<p>' + E(detail) + '</p>' : '') + '</div></div>' +
      F.row([
        ['scroll', '更新通道', u.reroll && u.mode !== 'api' ? '酒馆当前连接 · 手动重跑' : channel || '待核对'],
        ['lamp', '回复楼层', u.messageId ?? health.messageId ?? '待核对'],
        ['leaf', '变动栏目', u.state === '本轮无变化' ? '无变动' : u.fields?.join('、') || '待核对'],
      ], 'triplet') +
      notes.map((note) => '<p class="dialog-note">' + E(note) + '</p>').join('') +
      '<p class="dialog-note">重跑会根据现有剧情重新生成当前回复的万法宗变量，聊天正文保留。</p><div class="dialog-actions">' +
      button(
        '重跑变量',
        'reroll-update',
        {},
        true,
        health.writeBlocked || ['更新中', '重跑中'].includes(u.state)
      ) +
      '</div>'
    );
  }
  function settings(settings, ui, health) {
    const f = ui.settingsDraft || settings;
    const state = currentUpdate(health).state;
    const running = ['更新中', '重跑中'].includes(state);
    const channelHelp = {
      body: '随主模型聊天正文一起更新万法宗记录，不产生额外 API 请求，适合日常默认使用。',
      extra: '复用原卡 MVU 的「额外模型解析」通道；需先在原卡 MVU 设置中开启额外解析。',
      api: '由你指定的 OpenAI 兼容接口独立整理宗门记录。API 地址一般填到 /v1 为止（误填 /chat/completions 会自动规范化）；配置仅保存在本机浏览器，不写入聊天或导出脚本。',
    }[f.mode] || '';
    return (
      '<div class="study-actions moon-options">' +
      button(ui.still ? '开启动效' : '关闭动效', 'moon-motion') +
      button('切换全屏', 'moon-full') +
      '</div><p>沿用原卡共享MVU。选择一种万法宗记录更新通道，原卡自身的更新方式保持原设。</p><div class="wf-form"><label>更新通道<select data-field="mode">' +
      [
        ['body', '正文'],
        ['extra', '原卡额外解析'],
        ['api', '独立API'],
      ]
        .map(
          ([v, l]) => '<option value="' + v + '" ' + (f.mode === v ? 'selected' : '') + '>' + l + '</option>'
        )
        .join('') +
      '</select></label>' +
      (f.mode === 'api'
        ? '<label class="wide">API地址<input data-field="url" value="' +
          E(f.url) +
          '" autocomplete="off" placeholder="https://example.com/v1"></label><label>模型<input data-field="model" value="' +
          E(f.model) +
          '" autocomplete="off"></label><label>密钥<input type="password" data-field="key" value="' +
          E(f.key) +
          '" autocomplete="off"></label><label>最大输出<input type="number" data-field="tokens" value="' +
          E(f.tokens) +
          '" min="256" max="16000"></label><label><input type="checkbox" data-field="automatic" ' +
          (f.automatic ? 'checked' : '') +
          '>新回复后更新</label>'
        : '') +
      '</div><p class="dialog-note">' +
      E(channelHelp) +
      '</p><p class="dialog-note">当前状态：' +
      E(state) +
      '</p><div class="dialog-actions">' +
      button('保存设置', 'save-settings', {}, true) +
      button('核对当前回复', 'update-now', {}, false, running) +
      (running ? button('取消本次更新', 'cancel-update') : '') +
      '</div>'
    );
  }
  return { currentUpdate, updateDetails, settings };
}
function createWanfaTeachingView(C, { E, br, icon, button, link, empty, list, intro, section }) {
  function studyCard(s) {
    const first = list(s, '研习').find(([, r]) => !['已完成', '已归档'].includes(r.状态));
    if (!first)
      return empty(
        '案头尚无已登记的研习。先核对正在练习的功法、阵图或师承课题。',
        '请根据我实际已有的功法、当前修行和已确认师承，整理一项正在推进的研习，未知则先问询，不凭空授予功法或增加熟练度。'
      );
    const [id, r] = first;
    return (
      '<article class="wf-study-content">' +
      '<div class="study-kind">' +
      E((r.方向 || '个人研习') + ' · ' + (r.阶段 || r.状态 || '依实际进度')) +
      '</div><h4>' +
      E(r.名称 || id) +
      '</h4><p>' +
      br(r.进展 || r.说明 || '研习进度尚待核对。') +
      '</p><div class="study-actions">' +
      link('展开研习', 'record', { collection: '研习', id }) +
      '</div></article>'
    );
  }
  const studyPaths = [
    {
      name: '机关偃术',
      school: '机关傀儡堂',
      places: ['千机下院', '千机内苑', '天工秘苑'],
      topics: '机括调校、傀儡组装',
    },
    {
      name: '阵法',
      school: '阵法堂',
      places: ['初阵下院', '玄阵内阁', '天阵秘苑'],
      topics: '阵图推演、阵盘刻制',
    },
    {
      name: '符道',
      school: '天符堂',
      places: ['初符下院', '玄符内阁', '天符秘苑'],
      topics: '符纹描摹、制符与验符',
      teacher: '张继玉统筹授课',
    },
    {
      name: '丹器',
      school: '丹器堂',
      places: ['地火下苑', '玄火内阁', '天火秘苑'],
      topics: '丹方与火候、材料与铸炼',
    },
    { name: '剑法', school: '乌冷霜带练', place: '问剑林', topics: '持剑、剑步、控距与收势' },
    { name: '体术', school: '徐舞带练', place: '武院', topics: '站架、步法、发力与卸劲' },
  ];
  function electives(s) {
    const realm = C.realm(s);
    if (realm < 1) return '';
    const realmTier = realm <= 3 ? 0 : realm === 4 ? 1 : 2;
    const roleTier = ['外门弟子', '内门弟子', '真传弟子'].indexOf(C.role(s));
    const tier = C.special(s) ? realmTier : Math.min(roleTier, realmTier);
    const cards = studyPaths.map((path) => {
      const place = path.place || path.places[tier] || '场地待核对';
      const ask = (subject) =>
        link('问询' + subject, 'ask', {
          text:
            '我想向传道大殿问询' +
            subject +
            '研习。请核对' +
            path.school +
            '的讲席或带练公告、适合我当前修为的分组、实际地点、时段与入席条件。' +
            (place === '场地待核对' ? '' : '我想了解的场地是' + place + '。') +
            '确认后由我决定是否赴课。',
        });
      const actions = path.name === '丹器' ? ask('炼丹') + ask('炼器') : ask(path.name);
      return (
        '<details class="wf-study-path" data-wf-key="研习方向-' +
        path.name +
        '"><summary><span><strong>' +
        path.name +
        '</strong><small>' +
        path.school +
        ' · ' +
        place +
        '</small></span></summary>' +
        '<div class="wf-study-detail"><p>' +
        path.topics +
        (path.teacher ? ' · ' + path.teacher : '') +
        '</p>' +
        actions +
        (path.name === '机关偃术'
          ? link('前往百工定制', 'puppet-open')
          : path.places
            ? link('查看工坊与研造', 'page', { page: 'workshop' })
            : '') +
        '</div></details>'
      );
    });
    return (
      '<section class="wf-paths">' +
      section('研习方向', 'book') +
      '<div class="wf-path-grid">' +
      cards.join('') +
      '</div></section>'
    );
  }
  function teaching(s) {
    return (
      intro('讲席与选修', '传道大殿', '讲席按真实会期安排，听讲与习得分别记录。') +
      list(s, '课业')
        .map(
          ([id, c]) =>
            '<article class="panel course-row"><div class="course-date">' +
            E(c.时辰 || '待排期') +
            '<small>' +
            E(c.日期 || c.开始 || '日期待确认') +
            '</small></div><div><div class="small-label">' +
            E(c.地点 || '讲席待核对') +
            '</div><h3>' +
            E(c.名称 || id) +
            '</h3><p>' +
            br(c.说明) +
            '</p><div class="panel-meta">' +
            E(c.条件 || '按身份与实际修为核对') +
            '</div></div>' +
            '<div class="study-actions">' +
            button('问询赴课', 'ask', {
              text:
                '我想参加「' +
                (c.名称 || id) +
                '」，先核对身份、日期、地点、席位与费用，再安排赴课；查看不增加修为或熟练度。',
            }) +
            button('删除', 'delete-course', { id }) +
            '</div>' +
            '</article>'
        )
        .join('') +
      (list(s, '课业').length
        ? ''
        : empty(
            '近期课业尚待核对，不自动套用固定课程。',
            '请根据我的实际身份与境界核对可参加的基础讲席、师承答疑或长老开坛；日期未知则保留待排期。'
          )) +
      electives(s) +
      '<div class="two-col"><section class="panel"><div class="small-label">个人研习</div><h3>把疑问留在案上</h3><p>记录已经遇到的问题，带着推演与批注去请教。</p>' +
      button('核对研习', 'ask', {
        text: '请核对我当前实际研习及其进度，只补写已有变化，不新增未经获得的功法。',
      }) +
      '</section><section class="panel"><div class="small-label">后天入道</div><h3>器灵根与丹灵根</h3><p>查看已经确认的施术记录，或问询适配条件、风险与契约。</p>' +
      button('查看入道记录', 'roots') +
      '</section></div>'
    );
  }
  function practice(s) {
    return (
      '<section class="wf-practice" data-wf-key="practice"><div class="study-actions">' +
      button('继续修炼', 'practice-action', { kind: '继续修炼' }, true) +
      button('请教师尊', 'practice-action', { kind: '请教师尊' }) +
      '</div><details class="wf-more" data-wf-key="more-practice"><summary>其他修行 ' +
      icon('down') +
      '</summary><div class="study-actions">' +
      ['调养恢复', '服丹与突破准备', '核对近期安排']
        .map((kind) => button(kind, 'practice-action', { kind }))
        .join('') +
      '</div></details><p>先核对条件与耗时，再由你发送行动。</p></section>'
    );
  }
  return { teaching, studyCard, practice };
}
function createWanfaTournamentView(C, { E, button, folio: F }, { calendarRange }) {
  function tournament(s) {
    const t = C.tournament(s);
    if (!t)
      return F.sheet('tournament', 'arena', 'flag', '临渊台 · 循期而比，以法相印', '',
        '<p>当前实际修为没有对应的弟子大比赛区。器灵根初入凡人须先实际引气入道；合体及以上按高阶论法安排。</p>', '门内大比');
    const r = t.场次,
      scheduled = r?.开始 ? null : C.nextTournament(s);
    return F.sheet('tournament', 'arena', 'flag', '临渊台 · 循期而比，以法相印',
      F.tag(t.境界 + '组', 'grade') + F.attr(t.周期, 'clock'),
      '<section class="panel"><div class="small-label">' + F.ic('pin') +
      E(t.赛场) +
      ' · 按实际修为分组</div><p>场次：' +
      E(r?.标题 || scheduled?.标题 || '待核对本届公告') +
      '</p><p>开赛：' +
      E(r?.开始 || (scheduled ? '常规会期 ' + calendarRange(scheduled) : '待排期')) +
      '</p><p>报名：' +
      E(r?.报名 || '未确认') +
      ' · ' +
      E(
        t.剩余日数 === null
          ? scheduled
            ? scheduled.剩余日数
              ? '距常规会期 ' + scheduled.剩余日数 + ' 日'
              : '已到常规会期'
            : '距开赛时间待核对'
          : t.剩余日数 === 0
            ? '已到公告开赛时间，请核对进度'
            : '距开赛约 ' + t.剩余日数 + ' 日'
      ) +
      '</p><div class="study-actions">' +
      button('查看大比', 'tournament-action', { kind: '查看大比' }) +
      button('报名备赛', 'tournament-action', { kind: '报名备赛' }) +
      (t.可继续
        ? button('继续本届大比', 'tournament-action', { kind: '继续本届大比' }, true)
        : button('备赛至开赛', 'tournament-action', { kind: '备赛至开赛' }, true, !t.可推进)) +
      '</div></section><p class="dialog-note">先确认本届报名与开赛日期，再安排备赛至开赛。行动填入输入框，由你发送；推进前核对紧急事务和已有约定，停在赛前准备阶段。</p>' +
      F.more('divisions', '各境界组会期', 'flag',
        '<table class="ledger"><thead><tr><th>境界组</th><th>周期</th></tr></thead><tbody><tr><td>炼气</td><td>每季度</td></tr><tr><td>筑基</td><td>每半年</td></tr><tr><td>金丹</td><td>每年</td></tr><tr><td>元婴</td><td>每两年</td></tr><tr><td>化神、炼虚分别设组</td><td>每三年</td></tr></tbody></table>'), '门内大比'
    );
  }
  return { tournament };
}
function createWanfaValley({ button, link }, { target, icon, scene, btn, more, title }, C) {
  const valleyPlaces = [
    [
      '天南别院',
      '桥畔',
      '临溪会客 · 对灯论道',
      '过了石桥，便是天南别院。正厅待客，临溪长廊的石案上常摊着几卷手稿，行间眉批各有笔迹。',
      '论道时，宾主各取一盏灯，注入等量灵力，调至一样明亮。待灯火熄尽，再看谁的行气之法更省灵力。',
    ],
    [
      '观星台',
      '东崖',
      '夜观星辰 · 参悟空间',
      '观星台高踞东崖之巅。入夜后，谷中修士在此观测星辰方位，参悟空间变化。',
      '从台上望去，两崖相合的谷口隐在暮霭里，溪面映着天光。',
    ],
    [
      '灵药圃',
      '南坡',
      '分畦育苗 · 比照药性',
      '南坡向阳，药圃随山势铺开。同种药苗分作数畦，各畦引入的灵气有多有少。',
      '育苗与保种各有旧方。经主人允准，方可近前察看药性。',
    ],
    [
      '残阵遗址',
      '西崖',
      '遥观阵石 · 参详阵理',
      '西崖下的石坪上，散落的阵基碎片依原貌拼合。阵石之间，草木已深。',
      '阵纹多处断裂，已无法传送。欲近前参研，须先问过谷中主人。',
    ],
    [
      '私人洞府',
      '溪畔',
      '应邀方可入内',
      '沿溪而入，山间的洞府各有禁制。须得主人相邀，方可入内。',
      '若所访之人正在闭关，可在天南别院留信，待其出关再叙。',
    ],
    [
      '客院',
      '临溪',
      '溪窗灯暖 · 应邀小住',
      '天南别院旁有一进临溪小院，供应邀论道、共研或养伤的来客留宿。',
      '谷中人也可私邀友人小住，住期长短由宾主商定。',
    ],
  ];

  function valleyPainting(i, detail = false) {
    const id = 'tn' + i + (detail ? 'full' : 'tile');
    const palette = [
      ['#27314d', '#c17764', '#ffce8c', '#ffe5a6', '#652f41'],
      ['#0a1439', '#2d5381', '#9ad4e3', '#c0e7ff', '#323566'],
      ['#123848', '#438986', '#ffeaa4', '#fff1ad', '#214d44'],
      ['#2e204e', '#90608b', '#f7bf9d', '#fcd9a1', '#503151'],
      ['#152c50', '#526c90', '#c7dfe3', '#e1f0ed', '#2e4962'],
      ['#163940', '#63898a', '#ffcf93', '#ffedb4', '#33434f'],
    ][i];
    const [night, high, sun, light, shade] = palette;
    let seed = 7297 + i * 171;
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const list = (n, make) => Array.from({ length: n }, (_, k) => make(k)).join('');
    const dot = (x, y, r, col, op = 1) =>
      `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}" opacity="${op}"/>`;
    const path = (d, fill = 'none', line = 'none', w = 1, other = '') =>
      `<path d="${d}" fill="${fill}" stroke="${line}" stroke-width="${w}" ${other}/>`;
    const at = (x, y, s, str, angle = 0) =>
      `<g transform="translate(${x},${y}) rotate(${angle}) scale(${s})">${str}</g>`;
    const grad = (name, ...colors) =>
      `<linearGradient id="${id + name}" x2="0" y2="1">${colors.map((c, k) => `<stop offset="${k / (colors.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
    const paint = (n) => 'url(#' + id + n + ')';
    const defs = `<defs>${grad('sky', night, high, sun, shade)}${grad('silk', light, sun, high)}${grad('rock', '#223e55', '#12263e', '#091623')}${grad('brass', '#ffe8a7', '#c38c53', '#ffebb0', '#976940')}${grad('mist', night, high)}
 <radialGradient id="${id}glow"><stop stop-color="${sun}" stop-opacity=".7"/><stop offset="1" stop-color="${sun}" stop-opacity="0"/></radialGradient>
 <radialGradient id="${id}star"><stop stop-color="#fffad6"/><stop offset=".2" stop-color="#ffdd87" stop-opacity=".8"/><stop offset="1" stop-color="#ed9e50" stop-opacity="0"/></radialGradient>
 </defs>`;
    const flare = (x, y, d = 4) =>
      at(x, y, d, dot(0, 0, 3, paint('star')) + path('M-2 0Q0 0 0-2Q0 0 2 0Q0 0 0 2Q0 0-2 0', '#fffbdb'));
    const [sx, sy, sr] = [
      [94, 62, 29],
      [192, 32, 12],
      [155, 61, 32],
      [114, 64, 33],
      [167, 52, 23],
      [98, 49, 22],
    ][i];
    const sky =
      path('M-8 -4H288V178H-8Z', paint('sky')) +
      dot(sx, sy, 84, paint('glow')) +
      list(i === 1 ? 140 : 32, () =>
        dot(
          ~~(rand() * 280),
          ~~(rand() * 78),
          (0.2 + 0.7 * rand()).toFixed(1),
          '#fffbe0',
          (0.2 + 0.8 * rand()).toFixed(2)
        )
      ) +
      dot(sx, sy, sr, paint('silk')) +
      `<circle cx="${sx}" cy="${sy}" r="${sr + 4}" fill="none" stroke="${light}" stroke-opacity=".46" stroke-width=".55"/>` +
      list(13, () =>
        at(
          ~~(rand() * 260),
          ~~(rand() * 54) + 26,
          (0.6 + rand()).toFixed(1),
          path('M-31 2Q-22 0-12 1Q-6-3 4 0L36 1Z', light, 'none', 0, 'opacity=".11"')
        )
      );
    function hill(k, color, opacity) {
      const points = [];
      for (let x = 0; x <= 284; x += 4) {
        const h = 22 + 11 * k;
        const y =
          65 +
          16 * k -
          (Math.abs(x - 134) * 0.21 +
            Math.sin(x * 0.071 + i * 5 - k * 2) * h * 0.57 +
            Math.sin(0.16 * x + k) * h * 0.27 +
            rand() * 9);
        points.push(x + ',' + Math.round(y));
      }
      const line = 'M' + points.join(' ');
      return `<g opacity="${opacity}">${path(line + ' V176H0Z', color)}${path(line, 'none', light, 0.65, 'opacity=".46"')}</g>`;
    }
    const backgrounds =
      hill(0, shade, 0.38) +
      hill(1, night, 0.54) +
      hill(2, paint('mist'), 0.72) +
      list(12, () =>
        at(
          ~~(rand() * 265),
          ~~(rand() * 42) + 64,
          (0.65 + rand()).toFixed(1),
          path('M-50 2Q-27-1-13 1Q2-3 17-1L48 1Z', sun, 'none', 0, 'opacity=".26"')
        )
      );
    function pine(x, y, s, tone = '#091629') {
      let branches = path('M-1 1Q3-31-1-55Q1-25 2 0Z', tone);
      for (let k = 0; k < 8; k++) {
        const a = -49 + k * 5,
          w = 6 + k * 1.61,
          d = k % 2 ? -1 : 1;
        branches += at(
          0,
          a,
          1,
          `<g transform="scale(${d},1)">${path(`M0 1 Q${w / 2} 1 ${w} -7 L${w * 0.74} -5 L${w + 3} -2 L${w - 2} -2 L${w + 1} 1 L${w * 0.45} 0 L0 3Z`, tone)}</g>`
        );
      }
      return at(x, y, s, branches, ~~(rand() * 14) - 7);
    }
    const banks = list(24, (k) => {
      const x = k % 2 === 0 ? rand() * 65 : 220 + rand() * 64;
      return pine(~~x, ~~(104 + rand() * 16), (0.34 + rand() * 0.92).toFixed(2), k < 10 ? night : '#102035');
    });
    const ripples =
      path('M0 110Q90 99 280 109V180H0Z', paint('rock')) +
      list(42, () => {
        const x = ~~(rand() * 240),
          y = ~~(rand() * 48) + 111;
        return path(
          `M${x} ${y}h${2 + ~~(rand() * 32)}`,
          'none',
          rand() > 0.48 ? light : high,
          0.65,
          'opacity=".55"'
        );
      }) +
      path('M0 91Q39 99 56 109L83 117L27 120L64 126L102 143L226 125L215 118L250 95L280 87V174H0Z', '#0a1b2d');

    const gold = '#f3ce83',
      deep = '#091528';
    function building(x, y, s) {
      const roof =
        path('M-43-22 Q-30-15-6-34L0-43L5-34Q28-16 43-22L37-16Q30-12 0-14Q-31-12-37-16Z', deep, gold, 0.9) +
        path('M-35-18Q-20-17 0-39Q22-17 35-18 M-31-16H31M0-48V-40', 'none', gold, 0.9) +
        list(9, (k) => path(`M${k - 4} -33L${(k - 4) * 6} -17`, 'none', high, 0.66));
      return at(
        x,
        y,
        s,
        path('M-28 1V-17H28V1Z', deep, gold, 0.6) +
          list(6, (k) =>
            at(
              -24 + k * 8,
              -14,
              1,
              path('M1 0H7V12H1Z', paint('brass')) + path('M4 0V11M1 5H7', 'none', '#924c38', 0.8)
            )
          ) +
          path('M-31 1H31M-35 4H35M-40 6H40M-19-2V-16M19-2V-16', 'none', gold, 1.3) +
          roof +
          at(0, -22, 0.66, roof) +
          path('M-14-23V-33H14V-23Z', deep, gold, 0.8) +
          list(5, (k) => path(`M${-11 + k * 5} -32v6`, 'none', light, 2)) +
          at(0, -20, 0.64, roof) +
          at(0, -28, 0.48, path('M-14-23V-33H14V-23Z M-18-27H18', deep, gold, 0.9)) +
          dot(-32, -10, 9, paint('star')) +
          dot(32, -10, 9, paint('star')) +
          path('M-32-15V-6M32-15V-6', 'none', gold, 0.8) +
          dot(-32, -10, 2, light) +
          dot(32, -10, 2, light)
      );
    }
    function peach(x, y, s) {
      return at(
        x,
        y,
        s,
        path(
          'M0 4Q-4-32 25-49L21-60L29-48L54-49L29-44 Q6-28 6 0Z M12-15L43-31L47-39L48-32L65-34L39-26Z',
          '#15182b'
        ) +
          list(68, () => {
            const x = ~~(rand() * 74) + 3,
              y = ~~(rand() * 21) - 56 + ~~(Math.sin(x * 0.115) * 7);
            return dot(
              x,
              y,
              Math.round(1 + rand() * 4),
              ['#743f5c', '#bc5369', '#eb898b', '#ffcab0'][~~(rand() * 4)],
              0.88
            );
          })
      );
    }
    function court() {
      return (
        building(211, 96, 0.65) +
        building(155, 102, 1.22) +
        path('M45 121Q95 78 143 104L146 112Q99 92 53 126Z', '#26324a', gold, 1) +
        path(
          'M44 117Q94 73 147 100M51 121L49 114M68 110L65 102M84 102L82 95M103 100V92M123 100V94M141 104V97',
          'none',
          gold,
          1
        ) +
        peach(-4, 135, 1.48) +
        peach(176, 128, 0.78) +
        list(13, () => dot(~~(rand() * 226) + 14, ~~(rand() * 56) + 41, 1.25, '#ffadb5', 0.84))
      );
    }
    function observatory() {
      const ellipse = (rx, ry, a = 0, w = 1.35, c = gold) =>
        `<ellipse rx="${rx}" ry="${ry}" transform="rotate(${a})" fill="none" stroke="${c}" stroke-width="${w}"/>`;
      return (
        path(
          'M18 38L46 49L68 28L85 31L109 12 M165 27L192 32L205 15L213 30L253 37L242 59L211 48L213 30',
          'none',
          light,
          0.56
        ) +
        [
          [18, 38],
          [46, 49],
          [68, 28],
          [85, 31],
          [109, 12],
          [165, 27],
          [205, 15],
          [213, 30],
          [253, 37],
          [242, 59],
          [211, 48],
        ]
          .map(([x, y]) => flare(x, y, 1 + rand()))
          .join('') +
        path('M60 123L104 112L114 107H166L178 113L215 123L198 132H76Z', paint('rock'), gold, 1) +
        path('M73 120H204M99 115H185M88 125H196M118 112L133 84H147L161 112L140 98Z', deep, gold, 1.7) +
        at(
          140,
          65,
          1,
          ellipse(42, 42, 0, 0.7) +
            ellipse(38, 38, 0, 2) +
            ellipse(26, 26, 0, 0.8, light) +
            ellipse(12, 42, 37, 1.6) +
            ellipse(45, 12, -24, 1.3, light) +
            list(36, (k) => at(0, 0, 1, path('M0-38V-42', 'none', gold, k % 3 ? 0.6 : 2), k * 10)) +
            path('M-29 41L29-42M-47-24L47 24', 'none', gold, 1.5) +
            dot(29, -42, 3, gold) +
            dot(-29, 41, 3, gold) +
            flare(0, 0, 6) +
            flare(-34, 15, 2.9)
        ) +
        path('M0 128L74 113L85 128L192 125L214 106L280 124V176H0Z', '#0a1826')
      );
    }
    function bloom(x, y, s) {
      const stem = path(
        'M1 44Q-4 19 0 0M-2 36Q0 18-35 13Q-22 31-2 36M0 28Q3 14 34 9Q16 25 0 28M-1 39Q8 31 26 33Q19 43-1 39',
        '#25614f',
        '#c4d994',
        0.8
      );
      const petals = list(7, (k) =>
        at(
          0,
          0,
          k % 2 ? 1 : 1.12,
          path('M0 0Q-11-10 0-28Q10-11 0 0Z', paint('silk'), '#ffe8ad', 0.78),
          [80, -80, 52, -53, 0, 22, -24][k]
        )
      );
      return at(x, y, s, stem + petals + flare(0, -3, 4));
    }
    function garden() {
      return (
        path('M0 118Q90 75 280 112L280 170H0Z', '#0a3335', '#dfc989', 0.8) +
        list(5, (k) => path(`M${k * 59 - 33} 140Q${k * 52} 108 210 103`, 'none', '#adbe7d', 1.45)) +
        path('M30 105Q101 76 255 94M28 110Q104 82 256 101', 'none', '#e8ba70', 1) +
        list(15, (k) => path(`M${k * 16 + 31} ${~~(92 - 11 * Math.sin(k * 0.19))}v20`, 'none', gold, 1.6)) +
        list(13, (k) => bloom(k * 21 + 14, 114 + (k % 3) * 4, 0.28)) +
        bloom(92, 96, 0.94) +
        bloom(191, 95, 1.02) +
        bloom(138, 78, 1.59) +
        list(14, (k) => flare(~~(rand() * 214) + 26, ~~(rand() * 67) + 53, k % 3 === 0 ? 1.8 : 1))
      );
    }
    function ruins() {
      const stone = (x, y, s, angle) =>
        at(
          x,
          y,
          s,
          path('M-10 0L-10-55L-1-62L5-55L10-57L10 0Z', paint('rock'), gold, 1) +
            path('M-5 0V-50L-1-54L1-50V0 M-14 0V-6H14V0Z', deep, gold, 0.8) +
            path('M-2-46L-7-36L-2-27L3-36Z M-2-27V-14L-7-20', 'none', gold, 1),
          angle
        );
      return (
        stone(185, 92, 0.68, 8) +
        stone(103, 103, 0.52, 7) +
        at(
          142,
          109,
          1,
          `<g transform="scale(1,.28)">${[77, 69, 42, 30].map((r) => `<circle r="${r}" stroke="${gold}" fill="none" stroke-width="2" stroke-dasharray="54 5 14 10"/>`).join('')}${path('M-58 0 0-58 58 0 0 58Z M-41-41H41V41H-41Z', 'none', light, 2)}${list(24, (k) => at(0, 0, 1, path('M0-68V-61', 'none', light, 3), 15 * k))}</g>`
        ) +
        stone(79, 109, 1.13, -12) +
        stone(215, 112, 1.39, 5) +
        stone(186, 129, 0.51, 20) +
        stone(98, 129, 0.33, -14) +
        at(
          140,
          70,
          1,
          path('M0-31V32M-26 0H26M-18 0L0-23L18 0L0 23Z M-10-16L-7 6L9 17L5-7Z', 'none', gold, 0.9) +
            `<circle r="22" stroke="${gold}" fill="none" stroke-width=".9" stroke-dasharray="30 3 6 3"/>` +
            flare(0, 0, 3.3)
        ) +
        flare(147, 108, 2)
      );
    }

    function retreat() {
      return (
        path(
          'M0 72L52 30L66 38L69 70L82 42L101 77L118 60L135 100L172 98L207 61L219 75L246 28L280 19V169H0Z',
          paint('rock'),
          '#89a5b0',
          0.6
        ) +
        path(
          'M67 40L54 93L43 103H59L71 70M53 30L26 64L39 58M106 82L80 103L90 90M245 30L240 74L211 118L246 101L263 43',
          'none',
          high,
          1.2
        ) +
        path('M73 63L65 114H71L74 62M234 59L217 114H222L236 58', '#c5ebff', 'none', 0, 'opacity=".68"') +
        path(
          'M178 95Q173 106 148 109Q133 111 142 113Q164 116 123 126L162 128Q189 118 159 115Q152 113 172 109L185 94Z',
          paint('silk')
        ) +
        building(151, 95, 0.68) +
        pine(74, 120, 1.47) +
        pine(196, 101, 0.87) +
        pine(86, 134, 1.74) +
        pine(227, 131, 1.88) +
        path('M104 122L118 109L127 122L115 130Z M176 126L196 104L235 133H176Z', deep, high, 0.9) +
        flare(136, 90, 2.2)
      );
    }
    function guest() {
      const pier = list(10, k => {
        const x = 56 + k * 17, y = 131 - k * 1.6;
        return path('M'+x+' '+(y+7)+'v-17', 'none', deep, 2.4) +
          (k % 3 ? '' : dot(x,y-10,5,gold,.2) + dot(x,y-10,2.2,light));
      });
      return path('M0 96Q56 115 97 104T280 95V125Q157 108 66 124L0 121Z', shade) +
        building(82, 106, .67) + building(188, 105, 1.1) +
        peach(222, 117, .98) + peach(45, 128, .83) +
        path('M42 132L226 115v4L42 137Z',deep,gold,.55) +
        path('M56 125L210 111','none',deep,1.8) + pier +
        list(15,k=>{const x=107+(k%3)*51,y=136+Math.floor(k/3)*4;return path('M'+(x-rand()*7)+' '+y+'h'+(3+rand()*10),'none',gold,1,'opacity=".45"');});
    }
    const main = [court, observatory, garden, ruins, retreat, guest][i]();
    const front =
      path('M0 112L34 119L53 132L119 152L212 133L256 112L280 118V181H0Z', '#0a1628') +
      pine(-3, 153, 1.76) +
      pine(39, 157, 1.22) +
      pine(251, 143, 1.41) +
      pine(278, 147, 1.95) +
      list(30, (k) => dot(~~(rand() * 263), ~~(rand() * 56) + 97, k % 3 ? 0.66 : 1.33, light, 0.6));
    const birds =
      i === 1
        ? ''
        : list(3, (k) =>
            at(
              91 + 10 * k,
              25 + (k === 1 ? 5 : 0),
              0.6 + rand() * 0.5,
              path('M-7-3Q-3-4 0 0Q2-5 7-4Q3-3 0 2Z', '#281f38'),
              -10
            )
          );
    return `<svg viewBox="0 0 280 166" preserveAspectRatio="xMidYMid slice" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${defs}${sky}${backgrounds}${birds}${banks}${ripples}${main}${front}</svg>`;
  }

  function visit(s) {
    const zone = C.locationScope(s);
    if (zone === '谷外') return {
      label: '谷口传讯', text: '我在落霞谷阵外传讯求见，等候谷中人答复与接引。',
      steps: ['谷口阵外','传讯求见','等候应允','随引入谷'],
    };
    if (zone === '落霞谷') return {
      label: '谷中问询', text: '我已在落霞谷内，想向主人问询此刻方便拜访之处。',
      steps: ['已入谷','天南别院','与主相询','依约往来'],
    };
    const quay = zone === '天仪下坊';
    return {
      label: '前往落霞谷',
      text: (quay ? '我已在天仪下坊，想问询前往落霞谷的舟次。' : '我想拜访天南宗，先核对所在位置与行程，问询经天仪下坊乘舟前往落霞谷的路线。') + '抵达谷口后，在阵外传讯等候接引。',
      steps: ['天仪下坊','乘舟入山','谷口传讯','等候接引'],
    };
  }
  function valley(s) {
    const { label, text: visitText, steps } = visit(s);
    const here = C.locationScope(s) === '落霞谷' ? String(s.世界?.当前地点 || '').split(/[·・]/).pop().replace(/\s*[（(][^）)]*[）)]\s*$/, '').trim() : '';
    const places = valleyPlaces
      .map(
        (
          [name, loc, brief],
          i
        ) => `<button class="tn-site" ${here.endsWith(name) ? 'aria-current="location"' : ''} ${target('moon-place', { index: i })} aria-haspopup="dialog">
      <span class="tn-print">${valleyPainting(i)}<i class="tn-seal">${loc}</i></span>
      <span class="tn-legend"><strong>${name}</strong><small>${brief.split(' · ').map(part => '<span>' + part + '</span>').join('')}</small></span>${icon('right', 17)}</button>`
      )
      .join('');
    return (
      scene(
        'valley',
        '万法宗下属宗门',
        '天南宗',
        `${icon('pin', 17)} 中央神州 · 落霞谷`,
        btn(label, 'ask', 'compass', { text: visitText }) + more('返回仙城', 'page', { page: 'city' })
      ) +
      `<section class="tn-travel sub-base">${title('谷中胜景', more('两宗之约', 'moon-treaty'))}<div class="tn-gallery">${places}</div>
      <div class="tn-path" aria-label="拜访行程"><span>${icon('compass', 19)}${steps[0]}</span><i></i><span>${steps[1]}</span><i></i><span>${steps[2]}</span><i></i><span>${icon('tower', 18)}${steps[3]}</span></div></section>`
    );
  }
  function valleyDetail(idx, s) {
    const { label, text: visitText } = visit(s);
    const info = valleyPlaces[idx];
    if (!info)
      return [
        '两宗之约',
        '<p class="fp-prose">天南宗受万法宗统辖，保留宗名与各家道统。谷中事务由宗主与同门共议。</p><p class="fp-prose">万法宗设阵护谷，两宗修士同研古阵，推演功法，续补残卷。</p><p class="fp-prose">天南宗暂未开山收徒。万法宗弟子、外宗修士与散修皆可在谷口阵外传讯求见。谷中人应允后方可入谷，若主人闭关，可在天南别院留信。</p>' +
          '<div class="dialog-actions">' + button(label, 'ask', { text: visitText }, true) + '</div>',
      ];
    const [name, loc, brief, note, hint] = info;
    const request = name === '客院'
      ? '我想向主人问询能否受邀在客院小住，住期由双方商定。'
      : '我想拜访' + name + '，先征得主人同意。';
    const message = C.locationScope(s) === '落霞谷' ? request : visitText + ' ' + request;
    return [
      name,
      `<p class="fp-prose">${note}</p><p class="fp-prose">${hint}</p><div class="study-actions">${button('拜访' + name, 'ask', { text: message }, true)}${link('两宗之约', 'moon-treaty')}</div>`,
    ];
  }
  return { valley, valleyDetail };
}
function createWanfaWorkshopView(
  C,
  { E, br, button, empty, num, list, group, intro, section, folio: F },
  { P, puppet }
) {
  function workshop(s, ui) {
    if (ui.puppetOpen) return puppet.bench(s, ui.puppetDraft, ui.puppetId);
    const projects = [],
      specialProjects = [],
      shops = list(s, '工坊');
    for (const row of list(s, '研造'))
      (P.isProject(row) && P.specialTier(row[1]) ? specialProjects : projects).push(row);
    const projectCards = (records) =>
      '<div class="two-col">' +
      records
        .map(
          ([id, p]) =>
            '<article class="panel"><div class="small-label">' +
            E(
              [p.方向 || '研造课题', P.specialTier(p) || p.类型, p.阶段 || p.状态 || '待核对']
                .filter(Boolean)
                .join(' · ')
            ) +
            '</div><h3>' +
            E(p.名称 || id) +
            '</h3><p>' +
            br(p.进展 || p.说明) +
            '</p>' +
            button('查看案卷', 'record', { collection: '研造', id }) +
            '</article>'
        )
        .join('') +
      '</div>';
    const shopCards = shops
      .map(([id, f]) => {
        const quote = C.workshopPrice(s, f);
        return (
          '<section class="panel"><div class="small-label">' +
          E(f.地点 || f.方向 || '场地待核对') +
          '</div><h3>' +
          E(f.名称 || id) +
          '</h3><p>' +
          br(f.说明) +
          '</p><div class="panel-meta">' +
          E(quote.有效 ? quote.说明 + ' · 本月场租 ' + num(quote.总价) + ' 贡献' : quote.说明) +
          '</div>' +
          (f.我的租借 ? '<p>租借：' + E(f.我的租借.开始) + ' — ' + E(f.我的租借.结束) + '</p>' : '') +
          '<div class="study-actions">' +
          button('问询租借', 'workshop', { id }) +
          (C.canRemoveWorkshop(s, id) ? button('删除', 'delete-workshop', { id }) : '') +
          '</div>' +
          '</section>'
        );
      })
      .join('');
    const projectsPanel = projects.length
      ? section('研造案卷', 'scroll') + projectCards(projects)
      : specialProjects.length
        ? ''
        : section('研造案卷', 'scroll') +
          empty(
            '尚无已登记的研造项目。',
            '请按我已知的技艺、图谱、材料与实际场地，核对可以推进的一项机关、丹器或阵法课题，不凭空发放材料或造物。'
          );
    return (
      intro('研造与委托', '百工研造', '定制傀儡、查阅案卷或租借工坊。') +
      projectsPanel +
      (specialProjects.length ? section('宗门专项', 'scroll') + projectCards(specialProjects) : '') +
      puppet.roster(s) +
      section('工坊与场地', 'work') +
      (shopCards ||
        empty(
          '工坊排期与报价尚未确认。',
          '我想问询符合当前身份与修为的工坊，先核对设备、可用日期、免租配额与实际报价。'
        ))
    );
  }
  function workshopOffer(s, id, ui) {
    const f = C.extension(s).工坊?.[id];
    if (!f) return '<p>工坊记录已变化。</p>';
    let fee;
    const months = Number(ui.months ?? 1),
      valid = Number.isInteger(months) && months >= 1 && months <= 120;
    try {
      fee = C.workshopPrice(s, f, months);
    } catch (error) {
      fee = { 有效: false, 说明: error.message };
    }
    return F.sheet('lease', 'crane', 'cog', '百工 · 场地租借',
      F.tag(fee.说明 || '待核对', 'grade') + F.attr(f.地点, 'pin'),
      '<p class="fp-prose">' +
      br(f.说明) +
      '</p>' +
      group('场地条件', [
        ['专项费用', '材料、代工与专项设备分别核价。'],
        ['实际开工', '排期与场地获准不等于已经生产。'],
      ]) +
      '<div class="wf-form fp-formrow"><div class="fp-cell"><label>月数<input type="number" min="1" max="120" data-field="months" value="' +
      E(ui.months ?? 1) +
      '" aria-invalid="' +
      !valid +
      '" aria-describedby="wf-months-help"></label><p id="wf-months-help" class="' +
      (valid ? 'wf-form-help' : 'wf-field-message') +
      '">' +
      (valid ? '实际租期与设备依剧情确认。' : '月数须为1至120的整数。') +
      '</p></div></div><div class="wf-summary-total" data-feedback-zone="price"><span>本次场租</span><strong>' +
      E(fee.有效 ? num(fee.总价) + ' 贡献' : '待核对') +
      '</strong></div><p class="dialog-note">' +
      E(fee.有效 ? '免 ' + fee.免租月数 + ' 个月；配额只在成功办理后扣减。' : '请先核对报价和配额。') +
      '</p><div class="dialog-actions">' +
      button('递交租借申请', 'rent', { id }, true, !fee.有效 || !valid) +
      button('先问询排期', 'ask', {
        text: '我想核对「' + f.名称 + '」的设备、排期、场租与免租剩余月数；专项费用与材料费分别列明。',
      }) +
      (C.canRemoveWorkshop(s, id) ? button('删除此场地', 'delete-workshop', { id }) : '') +
      '</div>'
    );
  }
  return { workshop, workshopOffer };
}
function registerWanfaShellActions({ on, draft }) {
  on('moon-motion', ({ ui, host, render }) => {
    ui.still = !ui.still;
    try {
      host.localStorage.setItem('wanfa-still', ui.still ? '1' : '0');
    } catch {}
    render();
  });
  on('moon-full', async ({ doc, mount }) => {
    if (doc.fullscreenElement === mount) await doc.exitFullscreen();
    else if (mount.requestFullscreen) await mount.requestFullscreen();
    else throw Error('当前浏览器不支持全屏。');
  });
  on('theme', ({ ui, host, shadow, themeKey, render }) => {
    ui.theme = ui.theme === 'xuanqing' ? 'wood' : 'xuanqing';
    try {
      host.localStorage.setItem(themeKey, ui.theme);
    } catch {}
    render();
    shadow.querySelector('[data-action=theme]')?.focus({ preventScroll: true });
  });
  on('withdraw-draft', async ({ discardDraft }) => {
    await discardDraft();
  });
  on('page', ({ el, ui, V, current, injectState, render }) => {
    if (!V.moon.hasPage(el.dataset.page)) return;
    ui.valley = false;
    if (el.dataset.page === 'workshop') ui.puppetOpen = false;
    if (el.dataset.page === 'city' && ui.page !== 'city') ui.atlasDistrict = null;
    ui.page = el.dataset.page;
    ui.search = '';
    ui.notice = '';
    ui.modal = null;
    render();
    injectState(current);
  });
  on('collapse', ({ ui, render }) => {
    ui.open = !ui.open;
    render();
  });
  on('close-dialog', ({ closeDialog }) => {
    closeDialog();
  });
  draft('ask', ({ el, ui, fill }) => {
    fill(el.dataset.text, { 类型: '问询', 页面: ui.page });
  });
}
function registerWanfaIdentityActions({ on, draft }) {
  on('moon-all', ({ s, C, V, modal }) => {
    modal('万法机关令', '全部经历', V.folio.sheet('list', 'arena', 'flag', '宗籍 · 当前经历', '',
      V.moon.experiences(s, C.experiences(s))));
  });
  on('moon-news', ({ ui, render }) => {
    ui.newsConfirmClear = false;
    ui.city = false;
    ui.modal = { kicker: '万法机关令', title: '同门消息', kind: 'moon-news', body: '' };
    render();
  });
  on('confirm-delete-cancel', ({ closeDialog }) => {
    closeDialog();
  });
  on('confirm-delete-apply', async ({ ui, C, write, render }) => {
    const req = ui.deleteConfirm;
    if (!req) return;
    let label = req.label || req.id;
    const saved = await write((data) => {
      const res = req.remove(C, data, req.id);
      if (res?.label) label = res.label;
      return res?.changed ? res.data : null;
    });
    ui.deleteConfirm = null;
    if (saved) {
      ui.newsConfirmClear = false;
      ui.taskConfirm = null;
      ui.studyConfirmDelete = '';
      ui.modal = req.afterModal || null;
      ui.notice = (req.noticePrefix || '已删除') + '「' + label + '」。';
      render();
    } else {
      ui.modal = req.returnOnCancel?.modal || null;
      render();
    }
  });
  on('delete-news', ({ s, recordId, ui, C, askDeleteConfirm }) => {
    const item = C.extension(s).闻讯?.[recordId];
    if (!item) throw Error('消息记录已变化。');
    const backToList =
      ui.modal?.kind === 'moon-news' ||
      (ui.modal?.kind === 'record' && ui.modal.collection === '闻讯' && ui.modal.returnToNews);
    askDeleteConfirm({
      kind: 'news',
      kindLabel: '旧闻讯',
      id: recordId,
      label: item.标题 || recordId,
      note: '删除后仅移除该条同门消息，不影响其他宗门记录。',
      noticePrefix: '已删除旧闻讯',
      afterModal: backToList ? { kicker: '万法机关令', title: '同门消息', kind: 'moon-news', body: '' } : null,
      remove: (core, data, id) => core.removeNews(data, id),
    });
  });
  on('clear-news', ({ ui, render }) => {
    ui.newsConfirmClear = true;
    render();
  });
  on('clear-news-cancel', ({ ui, render }) => {
    ui.newsConfirmClear = false;
    render();
  });
  on('clear-news-confirm', async ({ ui, C, write, render }) => {
    let removed = 0;
    const saved = await write((data) => {
      const res = C.clearNews(data);
      removed = res.count;
      return res.changed ? res.data : null;
    });
    ui.newsConfirmClear = false;
    if (saved) {
      ui.notice = '已清空 ' + removed + ' 条同门消息。';
      render();
    }
  });
  on('delete-study', ({ recordId, ui, render }) => {
    ui.studyConfirmDelete = recordId;
    render();
  });
  on('delete-study-cancel', ({ ui, render }) => {
    ui.studyConfirmDelete = '';
    render();
  });
  on('delete-study-confirm', async ({ recordId, ui, C, write, render }) => {
    let label = '';
    const saved = await write((data) => {
      const res = C.removeStudy(data, recordId);
      label = res.label;
      return res.changed ? res.data : null;
    });
    ui.studyConfirmDelete = '';
    if (saved) {
      if (ui.modal?.kind === 'record' && ui.modal.collection === '研习' && ui.modal.id === recordId) {
        ui.modal = null;
      }
      ui.notice = '已删除研习记录「' + label + '」。';
      render();
    }
  });
  on('record', ({ s, el, recordId, origin, ui, C, shadow, render, rosterReturn }) => {
    const returnToPuppetRoster = rosterReturn(origin);
    const returnToNews = ui.modal?.kind === 'moon-news';
    ui.studyConfirmDelete = '';
    const collection = el.dataset.collection,
      rec = C.extension(s)[collection]?.[recordId];
    ui.modal = {
      kicker: '万法机关令 / 已有记录',
      title: rec?.名称 || rec?.标题 || '记录详情',
      kind: 'record',
      collection,
      id: recordId,
      returnToPuppetRoster,
      returnToNews,
      body: '',
    };
    render();
    if (returnToPuppetRoster)
      shadow.querySelector('#wf-dialog [data-action="close-dialog"]')?.focus({ preventScroll: true });
  });
  on('yan-progress', ({ ui, render }) => {
    ui.modal = { kicker: '宗籍 / 私人往来', title: '嫣雨烟', kind: 'yan-progress', body: '' };
    render();
  });
  on('profile', ({ s, ui, render }) => {
    ui.modal = { kicker: '宗籍 / 已确认记录', title: s.主角.姓名 || '名籍待核对', kind: 'profile', body: '' };
    render();
  });
  on('agenda', ({ s, recordId, C, V, modal }) => {
    const row = C.agenda(s).find((v) => v.id === recordId);
    if (row)
      modal(
        '手头事务',
        row.标题,
        V.folio.sheet('memo','palace','calendar','修行岁序 · 已知安排','', '<p>' +
          V.br(row.时间 || '待排期') +
          '</p><p>' +
          V.br(row.说明) +
          '</p><div class="dialog-actions">' +
          V.button('核对安排', 'ask', {
            text: '我想核对「' + row.标题 + '」的安排与实际进度，不自动完成或结算。',
          }) + '</div>')
      );
  });
  on('experience', ({ s, recordId, ui, C, render }) => {
    const e = C.experiences(s).find((v) => v.id === recordId);
    if (!e) throw Error('事件记录已变化，请重新查看。');
    ui.modal = { kicker: '当前经历 / 已确认进度', title: e.name, kind: 'experience', id: recordId, body: '' };
    render();
  });
  draft('experience-action', ({ s, recordId, C, fill }) => {
    const action = C.experienceAction(s, recordId);
    fill(action.text, action.details);
  });
  on('roots', ({ s, C, V, modal }) => {
    const x = C.extension(s).后天灵根;
    modal(
      '后天入道 / 条件与代价',
      '器灵根与丹灵根',
      V.folio.sheet('roots','lotus','lotus','后天入道 · 条件与代价','',
        '<div class="fp-paths"><section>' + V.folio.dial(V.folio.ic('cog')) +
        '<h3>器灵根</h3><p>无先天灵根者适用器灵根。器灵根亦可用于先天资质极劣且核验适配者。</p></section><section>' +
        V.folio.dial(V.folio.ic('lotus')) + '<h3>丹灵根</h3><p>用于已有先天灵根者补全属性。</p></section></div>' +
        '<p>申请人须知悉命门、修行限制与契约，明确同意后才施术。</p><p>凡人施术成功即入炼气一层，经核验与正式登记后入外门。</p>' +
        (x ? '<div>现有记录' + V.value(x) + '</div>' : '<p>目前没有已确认的施术记录。</p>') +
        '<div class="dialog-actions">' + V.button('问询适配与契约', 'ask', {
          text: '我想了解后天灵根适配、缺陷、完整契约与准备条件。先解释并等待我的选择，不替我签契、施术或改写境界。',
        }) + '</div>')
    );
  });
}
function registerWanfaTeachingActions({ on, draft }) {
  draft('practice-action', ({ s, el, C, fill }) => {
    const action = C.practiceAction(s, el.dataset.kind);
    fill(action.text, action.details);
  });
  on('tournament', ({ ui, render }) => {
    ui.modal = { kicker: '临渊台 / 门内大比', title: '循期而比，以法相印', kind: 'tournament', body: '' };
    render();
  });
  draft('tournament-action', ({ el, C, current, read, isBusy, fill }) => {
    if (isBusy()) throw new Error('请等待当前回复与变量更新结束。');
    const fresh = read();
    if (fresh?.fingerprint !== current?.fingerprint) throw new Error('聊天分支已变化，请重新查看大比。');
    const action = C.tournamentAction(fresh.data.stat_data, el.dataset.kind);
    fill(action.text, action.details);
  });
  on('delete-course', ({ s, recordId, C, askDeleteConfirm }) => {
    const item = C.extension(s).课业?.[recordId];
    if (!item) throw Error('课业记录已变化。');
    askDeleteConfirm({
      kind: 'course',
      kindLabel: '课业记录',
      id: recordId,
      label: item.名称 || item.标题 || recordId,
      note: '删除后仅移除该条讲席或课业公告，不影响已修习内容。',
      noticePrefix: '已删除课业记录',
      afterModal: null,
      remove: (core, data, id) => core.removeCourse(data, id),
    });
  });
}
function registerWanfaLibraryActions({ on }) {
  on('moon-search', ({ shadow }) => {
    shadow.querySelector('.search-bar input')?.focus();
  });
}
function registerWanfaValleyActions({ on }) {
  on('moon-valley', ({ ui, current, injectState, render }) => {
    ui.page = 'city';
    ui.valley = true;
    ui.modal = null;
    render();
    injectState(current);
  });
  on('moon-place', 'moon-treaty', ({ a, el, V, modal, s }) => {
    const [name, body] = V.moon.valleyDetail(a === 'moon-place' ? Number(el.dataset.index) : -1, s);
    modal('天南宗 · 落霞谷', name, V.folio.sheet('valley', 'valley', 'leaf', '天南宗 · 落霞谷', '', body));
  });
}
function registerWanfaCityActions({ on }) {
  on('atlas-view', ({ el, ui, render }) => {
    if (['panorama', 'map'].includes(el.dataset.view)) {
      ui.atlasView = el.dataset.view;
      render();
    }
  });
  on('atlas-district', ({ el, ui, render }) => {
    const district = Number(el.dataset.district);
    if (Number.isInteger(district) && wanfaCityDistricts[district]) {
      ui.atlasDistrict = district;
      render();
    }
  });
  on('city-image', 'city-view', ({ el, ui, shadow, render }) => {
    const view = el.dataset.view;
    if (!['panorama', 'map'].includes(view) || view === ui.city) return;
    ui.city = view;
    ui.modal = null;
    ui.zoom = false;
    render();
    shadow.querySelector('#wf-city-image-scroll')?.scrollTo(0, 0);
  });
  on('zoom', ({ ui, render }) => {
    if (!ui.city) return;
    ui.zoom = !ui.zoom;
    render();
  });
}
function registerWanfaCalendarActions({ on, draft }) {
  on('moon-step', 'moon-strip', ({ a, s, el, ui, C, render }) => {
    let { month, start, day, step } = el.dataset;
    start = Number(start);
    day = Number(day);
    step = Number(step);
    const length = (key) => {
      const m = C.monthRows(s, key);
      return m?.rows.filter((d) => d.month === m.month).length || 0;
    };
    if (a === 'moon-step') {
      const end = length(month) - 6;
      if ((step < 0 && start === 1) || (step > 0 && start === end)) {
        const next = C.shiftMonth(s, month, Math.sign(step));
        if (!next || next === month) return;
        month = next;
        start = step > 0 ? 1 : length(month) - 6;
        day = step > 0 ? 1 : start + 6;
      } else {
        const next = Math.max(1, Math.min(end, start + step));
        day += next - start;
        start = next;
      }
    }
    ui.strip = { time: s.世界?.当前时间, month, start, day };
    render();
  });
  on('calendar', ({ el, ui, setCalendarMonth }) => {
    ui.modal = { kicker: '万法机关令', title: '修行岁序', kind: 'calendar', wide: true, body: '' };
    setCalendarMonth(
      el.dataset.month || '',
      el.dataset.value ? { ms: Number(el.dataset.value), calendar: el.dataset.calendar } : null
    );
  });
  on('month', ({ s, el, ui, C, setCalendarMonth }) => {
    setCalendarMonth(C.shiftMonth(s, ui.month, Number(el.dataset.step)));
  });
  on('calendar-today', ({ setCalendarMonth }) => {
    setCalendarMonth('');
  });
  on('calendar-day', ({ el, ui, shadow, render }) => {
    ui.calendarDay = { ms: Number(el.dataset.value), calendar: el.dataset.calendar };
    render();
    shadow.querySelector('.wf-calendar-rail')?.scrollTo(0, 0);
  });
  on('note', ({ el, ui, shadow, render }) => {
    const returnToCalendar =
      ui.modal?.kind === 'calendar'
        ? { modal: ui.modal, scrollTop: shadow.querySelector('.dialog-body').scrollTop }
        : null;
    ui.modal = {
      kicker: '修行岁序',
      title: '修行记事',
      kind: 'note',
      date: el.dataset.date || '',
      returnToCalendar,
      body: '',
    };
    render();
  });
  draft('save-note', ({ ui, C, fill }) => {
    const note = C.str(ui.note).trim(),
      date = ui.modal?.date;
    if (!note) throw new Error('请先写下事项。');
    const context = date ? '如事项未另写日期，按所选的' + date + '登记。' : '';
    fill(
      '我想将这件事记入万法机关令岁序：' +
        note +
        '。' +
        context +
        '请只记录已确认内容，未知会期保留待排期，不推进时间。',
      { 类型: '记事' }
    );
    ui.note = '';
  });
  on('delete-schedule', ({ s, recordId, ui, C, askDeleteConfirm }) => {
    if (!C.canRemoveSchedule(s, recordId)) throw Error('仅支持删除个人日程记录，固定会期或关联事项不可直接移除。');
    const item = C.extension(s).日程?.[recordId];
    const backToCalendar = ui.modal?.kind === 'calendar' ? { ...ui.modal } : ui.modal?.returnToCalendar?.modal || null;
    askDeleteConfirm({
      kind: 'schedule',
      kindLabel: '个人日程',
      id: recordId,
      label: item?.标题 || item?.名称 || recordId,
      note: '仅删除该条个人日程与对应标记，不影响固定宗门会期。',
      noticePrefix: '已删除个人日程',
      afterModal: backToCalendar,
      remove: (core, data, id) => core.removeSchedule(data, id),
    });
  });
}
function registerWanfaPuppetsActions({ on }) {
  on('puppet-open', 'puppet-back', ({ a, openPuppetBench }) => {
    openPuppetBench(a === 'puppet-open');
  });
  on('puppet-edit', ({ s, recordId, editPuppet }) => {
    editPuppet(s, recordId);
  });
  on('puppet-pick', ({ el, ui, setPuppetDraft, puppets }) => {
    setPuppetDraft(puppets.pick(ui.puppetDraft, el.dataset.fieldKey, el.dataset.value));
  });
  on('puppet-reset', ({ s, ui, C, setPuppetDraft, puppets }) => {
    const record = ui.puppetId ? C.extension(s).研造?.[ui.puppetId] : null;
    setPuppetDraft(record ? puppets.draftFrom(record) : puppets.initial());
  });
  on('puppet-new', ({ ui, setPuppetDraft, puppets }) => {
    ui.puppetId = '';
    setPuppetDraft(puppets.initial());
  });
  on('puppet-review', ({ s, ui, render, puppets }) => {
    const { issue } = puppets.plan(s, ui.puppetDraft, ui.puppetId);
    if (issue) throw Error(issue);
    ui.modal = { kicker: '百工 / 傀儡定制', title: '核对研造方案', kind: 'puppet-review', body: '' };
    render();
  });
  on('puppet-submit', async ({ el, submitPuppet }) => {
    await submitPuppet(el.dataset.mode, el.dataset.quote);
  });
  on('puppet-roster', ({ ui, render }) => {
    ui.modal = { kicker: '宗籍 / 私人持有', title: '傀儡一览', kind: 'puppet-roster', body: '' };
    render();
  });
  on('puppet-upgrade', ({ s, recordId, origin, ui, current, shadow, render, puppets, rosterReturn }) => {
    const returnToPuppetRoster = rosterReturn(origin);
    const offer = puppets.upgrade(s, recordId);
    if (!offer.record) throw Error(offer.issue);
    ui.modal = {
      kicker: '宗籍 / 傀儡升阶',
      title: offer.record.名称 || recordId,
      kind: 'puppet-upgrade',
      id: recordId,
      target: offer.target,
      anchor: current.fingerprint,
      returnToPuppetRoster,
      body: '',
    };
    render();
    shadow.querySelector('#wf-dialog [data-action="close-dialog"]')?.focus({ preventScroll: true });
  });
  on('puppet-upgrade-submit', async ({ el, submitPuppetUpgrade }) => {
    await submitPuppetUpgrade(el.dataset.mode, el.dataset.stamp || '');
  });
}
function registerWanfaWorkshopActions({ on, draft }) {
  on('workshop', ({ recordId, openWorkshop }) => {
    openWorkshop(recordId);
  });
  draft('rent', async ({ recordId, ui, lodge }) => {
    await lodge('工坊租借', recordId, { months: Number(ui.months ?? 1) });
  });
  on('delete-workshop', ({ s, recordId, C, askDeleteConfirm }) => {
    const f = C.extension(s).工坊?.[recordId];
    if (!f) throw Error('工坊记录已变化。');
    if (!C.canRemoveWorkshop(s, recordId)) throw Error('该工坊存在有效租约或未结租借申请，不可直接删除。');
    askDeleteConfirm({
      kind: 'workshop',
      kindLabel: '工坊场地',
      id: recordId,
      label: f.名称 || recordId,
      note: '仅移除未租借的工坊场地信息，不影响已有研造案卷与办理凭据。',
      noticePrefix: '已删除工坊场地',
      afterModal: null,
      remove: (core, data, id) => core.removeWorkshop(data, id),
    });
  });
}
function registerWanfaMeritActions({ on, draft }) {
  on('moon-jobs', ({ s, ui, C, current, injectState, render }) => {
    ui.page = 'merit';
    ui.merit = C.elder(s) ? '明镜职事' : '任务';
    ui.tasks = null;
    ui.taskKind = '全部类型';
    ui.modal = null;
    render();
    injectState(current);
  });
  on('cancel-accept', async ({ recordId, ui, C, render, write, discardDraft }) => {
    await write((data) => C.cancelAccept(data, recordId));
    if (ui.intent?.details?.类型 === '接取任务' && ui.intent.details.编号 === recordId) await discardDraft();
    ui.recordFeedback['任务|' + recordId] = { text: '待确认接取已撤回，未开始任务计时。', level: 'success' };
    ui.notice = '';
    render();
  });
  on('archive-task', ({ el, s, recordId, ui, C, render }) => {
    const t = C.extension(s).任务?.[recordId];
    if (!t) throw Error('任务记录已变化。');
    const mode = el.dataset.mode === 'abandon' ? 'abandon' : 'verified';
    const opts = {
      narrativeSettled: Boolean(ui.narrativeSettled?.[recordId]),
      narrativePaid: Boolean(ui.narrativePaid?.[recordId]),
    };
    if (mode === 'verified' && !C.canManualVerifyArchive(s, recordId, opts)) {
      throw Error('未确认奖励已发放或正文已核销，禁止直接核销归档；若不再执行请选择放弃任务。');
    }
    ui.taskConfirm = { id: recordId, mode };
    if (ui.modal?.kind !== 'task-offer' || ui.modal.id !== recordId) {
      ui.modal = {
        kicker: '任务功德堂 / 已确认委托',
        title: t.名称 || recordId,
        kind: 'task-offer',
        id: recordId,
        body: '',
      };
    }
    render();
  });
  on('archive-task-cancel', ({ ui, render }) => {
    ui.taskConfirm = null;
    render();
  });
  on('archive-task-confirm', async ({ el, recordId, ui, C, render, write }) => {
    const mode = el.dataset.mode === 'abandon' ? 'abandon' : 'verified';
    const opts = {
      mode,
      narrativeSettled: Boolean(ui.narrativeSettled?.[recordId]),
      narrativePaid: Boolean(ui.narrativePaid?.[recordId]),
    };
    let label = '';
    const saved = await write((data) => {
      const p = C.archiveTask(data, recordId, opts);
      label = p.label;
      return p.changed ? p.data : null;
    });
    if (saved) {
      ui.taskConfirm = null;
      ui.recordFeedback['任务|' + recordId] = {
        text:
          mode === 'abandon'
            ? '「' + label + '」已放弃归档，已兑现的报酬保留。'
            : '「' + label + '」已确认领奖并手动核销归档，未重复发放贡献。',
        level: 'success',
      };
      if (ui.modal?.kind === 'task-offer' && ui.modal.id === recordId) ui.modal = null;
      ui.notice =
        mode === 'abandon'
          ? '「' + label + '」已放弃归档。'
          : '「' + label + '」已手动核销归档（未重复发放贡献）。';
      render();
    }
  });
  on('task-offer', ({ el, s, recordId, ui, C, render }) => {
    const t = C.extension(s).任务?.[recordId];
    if (!t) throw Error('任务记录已变化。');
    ui.taskConfirm = el.dataset.entry === 'verify' ? { id: recordId, mode: 'verified' } : null;
    ui.modal = {
      kicker: '任务功德堂 / 已确认委托',
      title: t.名称 || recordId,
      kind: 'task-offer',
      id: recordId,
      body: '',
    };
    render();
  });
  on('task-kind', ({ el, ui, render }) => {
    ui.taskKind = el.dataset.value;
    render();
  });
  draft('task-refresh', ({ fill }) => {
    fill(
      '我想向任务功德堂查看另一批适合我的可接任务，默认三条，按实际新公告与发布情况核验。只调整未接取挂牌，保留撤榜记录；不覆盖进行中、待确认接取、待结算或已完成任务，不重掷同一任务报酬。',
      { 类型: '问询', 页面: 'merit', 操作: '刷新任务' }
    );
  });
  on('task-filter', ({ el, ui, render }) => {
    ui.tasks = el.dataset.value;
    ui.taskKind = '全部类型';
    render();
  });
  on('merit-filter', ({ el, ui, current, injectState, render }) => {
    ui.merit = el.dataset.value;
    render();
    injectState(current);
  });
  draft('accept', async ({ recordId, ui, C, render, fill, write }) => {
    let name = '';
    await write((data) => {
      const next = C.accept(data, recordId);
      name = next.stat_data.万法宗.任务[recordId].名称;
      return next;
    });
    fill(
      '我想接取「' +
        name +
        '」这项事务，请先核验资格、工作要求、期限和报酬；确认接取成功后再记录实际接取时间并开始任务计时。',
      { 类型: '接取任务', 编号: recordId }
    );
    ui.page = 'merit';
    ui.merit = '任务';
    ui.tasks = '待接取';
    render();
  });
  on('delete-task', ({ s, recordId, C, askDeleteConfirm }) => {
    if (!C.canRemoveTask(s, recordId)) {
      throw Error('仅允许删除未接取委托或无分期兑现记录的已放弃任务；已接、待结算与已完成任务不可删除。');
    }
    const t = C.extension(s).任务?.[recordId];
    askDeleteConfirm({
      kind: 'task',
      kindLabel: t?.状态 === '放弃' ? '已放弃任务' : '待接取委托',
      id: recordId,
      label: t?.名称 || recordId,
      note: '仅移除该条任务记录，不影响宗门贡献及已结算历史。',
      noticePrefix: '已删除任务记录',
      afterModal: null,
      remove: (core, data, id) => core.removeTask(data, id),
    });
  });
}
function registerWanfaOffersActions({ on, draft }) {
  on('offer', ({ recordId, offer }) => {
    offer(recordId);
  });
  draft('apply', async ({ el, recordId, ui, lodge }) => {
    await lodge(el.dataset.type, recordId, { qty: Number(ui.qty ?? 1), days: Number(ui.days ?? 1) });
  });
  on('cancel', async ({ recordId, ui, C, render, write }) => {
    await write((data) => {
      const r = data.stat_data.万法宗.办理?.[recordId];
      if (!C.openReceipt(r) || r.结果?.实际交付 === true) throw new Error('此申请已不处于可撤销状态。');
      r.状态 = '已撤销';
      return data;
    });
    ui.recordFeedback['办理|' + recordId] = { text: '申请已撤销，未扣款。', level: 'success' };
    ui.notice = '';
    render();
  });
  on('price', async ({ el, recordId, ui, C, render, write, schedule, shadow }) => {
    const saved = await write((data) => {
      const receipt = C.extension(data.stat_data).办理?.[recordId];
      if (String(receipt?.结果?.报价编号 || '') !== el.dataset.quote)
        throw new Error('报价凭据已变化，请重新查看。');
      return C.confirmPrice(data, recordId, Number(el.dataset.amount));
    });
    if (saved)
      ui.recordFeedback['办理|' + recordId] = {
        text: '费用已确认。下一步可拟写领取行动，交付后结算。',
        level: 'success',
      };
    ui.notice = '';
    render();
    if (saved)
      [...shadow.querySelectorAll('[data-action=deliver]')]
        .find((el) => el.dataset.id === recordId)
        ?.focus({ preventScroll: true });
    schedule();
  });
  draft('deliver', ({ s, recordId, C, fill }) => {
    const receipt = C.extension(s).办理?.[recordId],
      step = C.strategicStep(s, receipt);
    if (!step?.canDeliver) throw new Error('办理状态已变化，请重新核对。');
    const p = receipt._凭证;
    fill(
      '我来按已确认的本次 ' +
        step.price +
        ' 点贡献费用，领取「' +
        p.名称 +
        '」' +
        p.数量 +
        '份。请核对领取条件与实物交接。',
      { 类型: '界面办理', 操作: '实际交付', 编号: recordId }
    );
  });
  on('delete-receipt', ({ s, recordId, C, askDeleteConfirm }) => {
    if (!C.canRemoveReceipt(s, recordId)) throw Error('仅允许删除已撤销的办理废单，已办理或进行中的凭据不可删除。');
    const r = C.extension(s).办理?.[recordId];
    askDeleteConfirm({
      kind: 'receipt',
      kindLabel: '已撤销办理废单',
      id: recordId,
      label: r?._凭证?.名称 || r?.名称 || recordId,
      note: '仅清理已撤销的作废申请记录，不影响宗门贡献与已办结凭据。',
      noticePrefix: '已删除撤销办理记录',
      afterModal: null,
      remove: (core, data, id) => core.removeReceipt(data, id),
    });
  });
  on('delete-catalog', ({ s, recordId, C, askDeleteConfirm }) => {
    const item = C.extension(s).目录?.[recordId];
    if (!item) throw Error('目录记录已变化。');
    if (!C.canRemoveCatalog(s, recordId)) throw Error('该目录项存在未结办理申请，请先撤销或办结后再删除。');
    askDeleteConfirm({
      kind: 'catalog',
      kindLabel: '目录项',
      id: recordId,
      label: item.名称 || recordId,
      note: '仅从当前目录列表移除该项，不影响已有物品、典籍借阅或办理记录。',
      noticePrefix: '已删除目录项',
      afterModal: null,
      remove: (core, data, id) => core.removeCatalog(data, id),
    });
  });
}
function registerWanfaSettingsActions({ on }) {
  on('update-status', ({ ui, render }) => {
    ui.modal = { kicker: '万法机关令 / 当前回复', title: '变量更新', kind: 'update-status', body: '' };
    render();
  });
  on('settings', ({ ui, settings, render }) => {
    ui.settingsDraft = { ...settings };
    ui.modal = { kicker: '万法机关令 / 更新设置', title: '记录随剧情更新', kind: 'settings', body: '' };
    render();
  });
  on('save-settings', ({ saveSettings }) => {
    saveSettings();
  });
  on('reroll-update', ({ ui, render, isBusy, queueUpdate, health, updating }) => {
    if (isBusy() || updating) throw new Error('请等待当前回复与变量更新结束。');
    if (health.writeBlocked) throw new Error('写入已暂停，请检查原卡与 MVU 后重新启用脚本。');
    queueUpdate(true, true);
    ui.notice = '已安排重跑当前回复的万法宗变量。';
    render();
  });
  on('update-now', ({ ui, settings, saveSettings, render, queueUpdate, health, C }) => {
    if (health.writeBlocked) throw new Error('写入已暂停，请检查原卡与 MVU 后重新启用脚本。');
    const draft = ui.settingsDraft || settings;
    if (draft.mode === 'api') {
      const url = C.str(draft.url).trim();
      const model = C.str(draft.model).trim();
      if (!url || !/^https?:\/\//i.test(url)) throw new Error('请填写完整的 API 地址。');
      if (!model) throw new Error('请填写模型名称。');
    }
    if (ui.settingsDraft && JSON.stringify(ui.settingsDraft) !== JSON.stringify(settings)) {
      saveSettings(false, false);
    }
    queueUpdate(true);
    ui.notice = '已安排核对当前回复。';
    render();
  });
  on('cancel-update', ({ ui, cancelUpdate, render }) => {
    cancelUpdate();
    ui.notice = '已取消当前变量更新。';
    render();
  });
}
function createWanfaActions() {
  const handlers = new Map();
  function bind(usesDraft) {
    return (...args) => {
      const run = args.pop();
      if (!args.length || typeof run !== 'function') throw Error('操作缺少名称或处理函数');
      for (const key of args) {
        if (handlers.has(key)) throw Error('重复的操作 ' + key);
        handlers.set(key, { usesDraft, run });
      }
    };
  }
  const registry = { on: bind(false), draft: bind(true) };
  registerWanfaShellActions(registry);
  registerWanfaIdentityActions(registry);
  registerWanfaTeachingActions(registry);
  registerWanfaLibraryActions(registry);
  registerWanfaValleyActions(registry);
  registerWanfaCityActions(registry);
  registerWanfaCalendarActions(registry);
  registerWanfaPuppetsActions(registry);
  registerWanfaWorkshopActions(registry);
  registerWanfaMeritActions(registry);
  registerWanfaOffersActions(registry);
  registerWanfaSettingsActions(registry);
  return handlers;
}
function createWanfaInstrument(C, assets, frame, pages) {
  'use strict';
  const {
    E,
    button,
    cityView,
    currentUpdate,
    pendingHome,
    leaseHome,
    puppet,
    modal,
    home,
    experiences,
    teaching,
    library,
    workshop,
    merit,
    city,
    valley,
    valleyDetail,
  } = pages;
  const { target, tiny, btn, more, icon, crest, scene, format, feature } = frame;
  const routes = new Map([
    [
      'identity',
      {
        label: '宗籍',
        icon: 'jade',
        pictures: (day) => [day ? 'image' : 'header', 'portrait', 'scenes'],
        body: home,
      },
    ],
    [
      'teaching',
      {
        label: '传道',
        icon: 'lotus',
        pictures: () => ['halls'],
        body: teaching,
        banner: () => [
          'lecture',
          '讲席与选修',
          '传道大殿',
          '传道授业，百艺皆可入道。',
          btn('请教师尊', 'practice-action', 'lotus', { kind: '请教师尊' }),
        ],
      },
    ],
    [
      'library',
      {
        label: '藏经',
        icon: 'book',
        pictures: () => ['halls'],
        body: library,
        banner: () => [
          'archives',
          '卷藏与借阅',
          '万法藏经阁',
          '万卷藏珍，循阶问道。',
          btn('检索典籍', 'moon-search', 'book'),
        ],
      },
    ],
    [
      'workshop',
      {
        label: '百工',
        icon: 'craft',
        pictures: () => ['scenes'],
        body: workshop,
        banner: () => [
          'works',
          '研造与委托',
          '百工研造',
          '机关偃术，丹器阵符。',
          btn('傀儡定制', 'puppet-open', 'craft'),
        ],
      },
    ],
    [
      'merit',
      {
        label: '功德',
        icon: 'merit',
        pictures: () => ['halls'],
        body: merit,
        banner: (s) => {
          const elder = C.elder(s);
          return [
            'contest',
            elder ? '明镜阁' : '宗门事务',
            elder ? '明镜职事' : '任务功德堂',
            '宗门贡献　' + format(s.主角?.宗门贡献),
            btn('物资目录', 'merit-filter', 'merit', { value: '物资目录' }),
          ];
        },
      },
    ],
    [
      'city',
      {
        label: '仙城',
        icon: 'tower',
        pictures: () => ['image', 'scenes'],
        body: city,
        banner: () => [
          'capital',
          '中央神州 · 万法宗总坛',
          '万法天仪',
          '云海之上，万法归源。',
          btn('仙城全景', 'city-image', 'enlarge', { view: 'panorama' }),
          more('俯视舆图', 'city-image', { view: 'map' }),
        ],
        before: () =>
          '<div class="moon-visit">' +
          feature('valley', 'moon-valley', '下属宗门', '天南宗', '中央神州 · 落霞谷', '查看驻地', 'peaks') +
          '</div>',
      },
    ],
  ]);
  const navigation = Array.from(routes, ([id, r]) => [id, r.label, r.icon]);
  function pageBody(route, s, ui, health, bench) {
    if (bench) return '<div class="records moon-bench">' + bench.body + '</div>';
    if (route === routes.get('city') && ui.valley) return valley(s);
    const body = route.body(s, ui, health);
    if (!route.banner) return body;
    const [kind, tag, name, caption, action, extra = more('修行岁序', 'calendar')] = route.banner(s);
    return (
      scene(kind, tag, name, caption, action, extra) +
      '<div class="records moon-book">' +
      (route.before?.() || '') +
      body +
      '</div>'
    );
  }
  function render(s, ui, settings, health) {
    const identity = C.registration(s),
      leases = C.leaseHandoffs(s),
      pending = identity.pending || (!identity.role && !!ui.sectRepair),
      limited = pending || leases.length > 0;
    const page = limited || !routes.has(ui.page) ? 'identity' : ui.page,
      day = ui.theme === 'wood',
      status = currentUpdate(health).state;
    const severity = /失败|暂停/.test(status) ? 'error' : /待|中$/.test(status) ? 'pending' : 'ok';
    const toolAccess = limited ? 'disabled' : '';
    const panel =
      page === 'city' && ui.valley ? 'valley' : page === 'workshop' && ui.puppetOpen ? 'puppet' : page;
    const route = routes.get(page);
    const pics =
      !ui.open || panel === 'puppet'
        ? []
        : limited
          ? pending && !leases.length
            ? ['portrait']
            : []
          : panel === 'valley'
            ? ['scenes']
            : route.pictures(day);
    const styles =
      pics.map((k) => '--art-' + k + ':url(' + JSON.stringify(cityView.imageUrl(assets[k])) + ')').join(';') +
      (pending ? ';--wf-yan-portrait:var(--art-portrait,none)' : '');
    const nav = navigation
      .map(
        ([id, label, glyph]) =>
          `<button ${target('page', { page: id })} aria-current="${page === id ? 'page' : 'false'}" ${limited && id !== 'identity' ? 'disabled' : ''}>${icon(glyph, 22)}<span>${label}</span><i></i></button>`
      )
      .join('');
    const bench = ui.open && panel === 'puppet' ? puppet.benchParts(s, ui.puppetDraft, ui.puppetId) : null;
    const content = !ui.open
      ? ''
      : limited
        ? '<div class="records moon-book">' +
          (leases.length ? leaseHome(leases) : pendingHome(s, ui.sectRepair)) +
          '</div>'
        : pageBody(route, s, ui, health, bench);
    return `<main id="world" class="device ${ui.open ? 'is-open' : 'is-folded folded'} ${day ? 'day' : ''} ${ui.still ? 'still' : ''}" style="${E(styles)}" aria-label="万法机关令">
      <header id="crown"><button class="brand" ${ui.open ? target('page', { page: 'identity' }) : target('collapse')} aria-label="万法宗，回到宗籍">${crest()}<span>万法宗</span><b><i>机</i><i>关</i><i>令</i></b></button>
        <div class="tools"><button class="sync wf-update-status ${severity}" ${target('update-status')} title="变量更新 · ${E(status)}" aria-label="变量更新，${E(status)}" ${toolAccess}>${icon(severity === 'ok' ? 'check' : 'time', 17)}<span><b>变量更新 · </b>${E(status)}</span></button>
        <i class="vline"></i>${tiny('calendar', 'calendar', '修行岁序', toolAccess)}${tiny('theme', day ? 'sun' : 'moon', day ? '切换夜色' : '切换原木色', `aria-pressed="${day}"`)}${tiny('settings', 'settings', '机关令设置', toolAccess)}${tiny('collapse', ui.open ? 'fold' : 'unfold', ui.open ? '收起机关令' : '展开机关令', `aria-expanded="${ui.open}"`)}</div></header>
      ${ui.open ? `<nav id="routes" aria-label="机关令栏目">${nav}</nav>${bench?.estimate || ''}<div id="page" class="page" role="region" aria-label="${panel === 'valley' ? '天南宗' : route.label}" data-panel="${panel}" tabindex="0">${content}</div>` : ''}
      ${ui.intent && !ui.intent.sent ? `<div class="wf-feedback wf-draft-strip" role="status"><span>行动已填入聊天输入框，发送给剧情确认后生效；不想办可点撤回</span>${button('撤回草稿', 'withdraw-draft')}</div>` : ''}
      ${ui.toast ? `<div class="wf-toast" role="status" aria-live="polite"><span>${E(ui.toast)}</span></div>` : ''}</main>${modal(ui)}`;
  }
  return Object.assign(render, { valleyDetail, experiences, hasPage: (id) => routes.has(id) });
}
function createWanfaView(C, assets, assetHost, P, onPictureChange) {
  'use strict';
  const controls = createWanfaControls(C, assets);
  const { E, br, icon, button, link, empty, value, facts, group, section, reward } = controls;
  const cityView = createWanfaCityView(assets, icon, E, assetHost, onPictureChange);
  const J = createWanfaJourneyView(C, controls);
  const puppet = createWanfaPuppetView(C, P, controls);
  const { modal } = createWanfaDialogs(controls, cityView, assets);
  const { bookAccess, loanDate } = createWanfaLoans(C);
  const { currentUpdate, updateDetails, settings } = createWanfaSettingsView(C, controls, { loanDate });
  const { offer, offerType, offerCost } = createWanfaOffersView(C, controls);
  const receipts = createWanfaMeritView(C, controls, { J, offerCost });
  const { merit, receiptStatus } = receipts;
  const { record } = createWanfaRecordsView(C, controls, { P, J, puppet, ...receipts });
  const { library, bookRows } = createWanfaLibraryView(C, controls, {
    offerCost,
    receiptStatus,
    currentUpdate,
    bookAccess,
    loanDate,
  });
  const { calendar, calendarRange, note } = createWanfaCalendarView(C, controls);
  const { tournament } = createWanfaTournamentView(C, controls, { calendarRange });
  const { teaching, studyCard, practice } = createWanfaTeachingView(C, controls);
  const { profile, yanProgress, yanAffinity, yanDetails, pendingHome, leaseHome, sectRepair, newsList, confirmDelete } =
    createWanfaIdentityView(C, controls, { bookAccess });
  const { workshop, workshopOffer } = createWanfaWorkshopView(C, controls, { P, puppet });
  const { city } = createWanfaCityViewPage(C, controls, { cityView });
  const frame = createWanfaFrame(E);
  const { home, experiences } = createWanfaHome(C, controls, frame, {
    yanProgress,
    yanAffinity,
    studyCard,
    practice,
    puppet,
  });
  const { valley, valleyDetail } = createWanfaValley(controls, frame, C);
  const render = createWanfaInstrument(C, assets, frame, {
    E,
    button,
    cityView,
    currentUpdate,
    pendingHome,
    leaseHome,
    puppet,
    modal,
    home,
    experiences,
    teaching,
    library,
    workshop,
    merit,
    city,
    valley,
    valleyDetail,
  });
  return {
    moon: render,
    note,
    sectRepair,
    newsList,
    confirmDelete,
    yanDetails,
    puppetReview: puppet.review,
    puppetUpgrade: puppet.upgradeReview,
    puppetRoster: puppet.ownedRoster,
    experienceDetails: J.experienceDetails,
    taskOffer: J.taskOffer,
    folio: controls.folio,
    E,
    br,
    icon,
    button,
    link,
    empty,
    value,
    facts,
    group,
    render,
    profile,
    record,
    offer,
    calendar,
    tournament,
    practice,
    workshopOffer,
    settings,
    updateDetails,
    offerType,
    offerCost,
    bookRows,
    reward,
    disposeCity: cityView.dispose,
  };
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
    const explicitWanfaTask=/万法(?:宗)?(?:任务|委托|功德堂|功德玄光榜)|远程查看任务榜/.test(user);
    const blockedQuery=(cfg.taskQueryExclusions||[]).some(k=>k.startsWith('/')&&k.endsWith('/')?new RegExp(k.slice(1,-1)).test(user):user.includes(k));
    const taskQuery=!blockedQuery&&member&&!C.elder(s)&&(local||explicitWanfaTask)&&(cfg.taskQueryKeys||[]).some(k=>user.includes(k))&&
      !/(?:不必|不需|不要|无需|不想|暂不|先不|取消).{0,6}(?:任务榜|功德玄光榜|刷新|可接|推荐|换一批)/.test(user);
    if(taskQuery)add('task');
    const talisman=/符道|天符堂|绘符|验符|试符|初符下院|玄符内阁|天符秘苑/.test(text);
    if(talisman||/机关傀儡堂|阵法堂|丹器堂/.test(text))add('workshop');
    const entryQuestion=/(?:想|申请|询问|问询|请问|如何|能否|打算).{0,12}(?:加入万法宗|拜入万法宗|万法宗入门|万法宗招生)|(?:加入万法宗|万法宗入门).{0,6}(?:条件|手续|要求)|(?:恢复|补齐|核对|继续).{0,6}(?:登记|入门手续)|测灵根/.test(user);
    if(entryQuestion||/万法(?:入门|拜师|收徒|测灵)/.test(user)||/(?:核对|恢复|补齐).{0,20}(?:名籍|身份|师承|居所|入门时间|登记漏项)/.test(user)||user.trim()==='加入万法宗'||fullEntry||!member&&cfg.entryPhase.includes(phase)||options.phase==='update'&&/接引登记殿|测灵核验|登记授令|入门登记/.test(story))add('intro');
    if(/宗门任务|任务功德堂|功德玄光榜|可接事务|可接任务|换一批任务|刷新任务|接取|交付|交差|交任务|提交任务|任务证据|核销|结算任务|领取任务奖励|分期验收|验收节点|放弃任务|退回任务|退单|取消任务|取消委托|撤销委托|弃单|回报|验收|任务进度|任务报酬|凡级|黄级|玄级|地级|天级/.test(text))add('task');
    if(/丹药|筑基丹|凝金丹|化婴丹|相生神游丹|虚合破元丹|天罡合体丹|虚灵丹|申领|配给|资源审批|物资目录|兑换|领取物资|办理记录/.test(text))add('trade');
    if(loanAction.test(text)||/藏经阁|拓印|传承申请|典籍目录|阅览权限|前往查阅|查阅典籍|查阅密卷/.test(text))add('library');
    if(/工坊|研造|机关造物|场租|租借|免租|机件|试制|灵材|丹房|阵胚/.test(text))add('workshop');
    if(/讲席|课业|听讲|赴课|请教|讲师|师承答疑|剑法选修|体术选修|剑法课|体术课|问剑林|武院/.test(text))add('teaching');
    if(/月俸|俸禄|岁序|日程|会期|课程安排|记事|日期安排|启岁礼|宗门交流大会|宗门交流大比|结缘大会|百宝集|冲榜赛|星轨参天|万法(?:大辩经|辩经大会)|天工造物祭|万法造物祭|巡天灵狩/.test(text))add('calendar');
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
    const puppetMention=/傀儡(?!堂)|战傀|灵智核心|巡天机蜂|巨神兵(?!坞)/.test(text);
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
    if(kind==='界面办理'){const receipt=x.办理?.[details.编号],type=receipt?._凭证?.类型;add(type==='工坊租借'?'workshop':['借阅','归还','拓印','传承','查阅'].includes(type)?'library':'trade');}
    if(kind==='问询'&&intent){for(const field of ['任务','课业','研习','目录','借阅','工坊','研造','日程','活动'])for(const [,r]of C.collection(x,field)){const name=String(r.名称||r.标题||'');if(name.length>=2&&user.includes(name))add(field==='目录'?['借阅','拓印','传承','查阅'].includes(r.方式)?'library':'trade':field==='活动'?activityTopic(r):fieldTopic[field]);}}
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
    const unsettled=t=>['进行中','待交接','待结算'].includes(t.状态);
    const taskRows=C.collection(x,'任务');
    const supplement=member&&user.includes('补录任务')&&taskRows.find(([id,t])=>unsettled(t)&&user.includes('（编号 '+id+'）'));
    if(supplement)add('task');
    const matchedTasks=taskRows.filter(([,t])=>active(t)||t.名称?.length>=2&&text.includes(t.名称));for(const [,t]of matchedTasks)if(t.名称?.length>=2&&text.includes(t.名称))add('task');
    const matchedReceipts=C.collection(x,'办理').filter(([,r])=>pending(r));for(const [,r]of matchedReceipts)if(r._凭证?.名称?.length>=2&&text.includes(r._凭证.名称))add(r._凭证.类型==='工坊租借'?'workshop':['借阅','归还','拓印','传承','查阅'].includes(r._凭证.类型)?'library':'trade');
    if(!local&&/客栈|当地|此地|外界|别宗|其他宗门|散修.{0,6}(?:雇佣|悬赏)|药铺/.test(text)&&!/万法|本宗|功德堂/.test(text)&&!intent&&paths.length===0){const ownTask=matchedTasks.some(([,t])=>t.名称?.length>=2&&text.includes(t.名称)),ownReceipt=matchedReceipts.some(([,r])=>r._凭证?.名称?.length>=2&&text.includes(r._凭证.名称));for(const t of [...topics])if(!['intro','cultivation','roots'].includes(t)&&!(t==='east'&&eastMention)&&!(t==='task'&&ownTask)&&!ownReceipt)topics.delete(t);}
    if(kind==='个人修行'&&operation==='服丹与突破准备'&&!/申领|兑换|申请配给/.test(user))topics.delete('trade');
    // 既有宗籍、日期未知或页面停留，不会自行重新加载整套入门流程。
    const allowed=member||C.updateAllowed(s);if(!allowed)topics.clear();
    if(!member)for(const t of [...topics])if(!['intro','roots'].includes(t))topics.delete(t);
    const ordered=Object.keys(cfg.topics).filter(k=>topics.has(k)),markers=ordered.map(k=>'⟦万法专题:'+cfg.topics[k]+'⟧');
    if(topics.has('workshop')){
      if(talisman)markers.push('天符堂');
      if(/阵法|阵胚|阵盘|初阵下院|玄阵内阁|天阵秘苑/.test(text))markers.push('⟦万法设施:阵法⟧');
      if(/丹器|炼丹|炼器|丹房|丹炉|地火下苑|玄火内阁|天火秘苑/.test(text))markers.push('⟦万法设施:丹器⟧');
      if(/机关傀儡|机关造物|千机下院|机件|机蜂|天工秘苑/.test(text))markers.push('⟦万法设施:机关⟧');
    }
    const tasks=supplement?[supplement]:member?choose(matchedTasks,text,details.类型==='接取任务'?details.编号:x.追踪任务,topics.has('task')?3:1):[],receipts=member?choose(matchedReceipts,text,details.类型==='界面办理'?details.编号:'',topics.has('trade')||topics.has('workshop')||topics.has('library')?2:tasks.length?0:1):[];
    const state={世界:{当前时间:s.世界?.当前时间,当前地点:s.世界?.当前地点},主角:{宗门:s.主角?.宗门,境界:s.主角?.境界,宗门贡献:s.主角?.宗门贡献},万法宗:{}};
    const put=(field,rows)=>{if(rows.length)state.万法宗[field]=Object.fromEntries(rows);};
    if(options.phase==='update'||topics.has('intro')){state.万法宗.名籍=x.名籍;state.万法宗.入门=x.入门;}
    if(topics.has('intro'))state.主角.灵根=s.主角?.灵根;
    if(topics.has('saint')){
      if(x.圣位晋升)state.万法宗.圣位晋升=x.圣位晋升;
      if(s.事件?.万法圣位格局)state.事件={万法圣位格局:s.事件.万法圣位格局};
    }
    if(topics.has('task')||(options.phase==='update'&&tasks.length))put('任务',tasks);
    if(receipts.length)put('办理',receipts);
    if(options.phase==='update'){
      const newsRows=C.collection(x,'闻讯').slice(-6);
      if(newsRows.length)put('闻讯',newsRows);
      if(C.elder(s)){
        const duties=C.collection(x,'职事').filter(([,v])=>!['已完成','已归档'].includes(v.状态)).slice(-4);
        if(duties.length)put('职事',duties);
      }
    }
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
    for(const [id,t]of tasks)rows.push('任务 '+id+'：'+short(t.名称,26)+'｜'+t.状态+(t._已结算?'（已结算待归档）':'')+'｜'+short(t.目标,60)+(t.截止时间?'｜期限'+short(t.截止时间,38):''));
    for(const [id,r]of receipts)rows.push('办理 '+id+'：'+short(r._凭证?.名称,30)+'｜'+r.状态+'｜'+r._凭证?.总价+'贡献；所得尚依实际结果');
    if(roots.needed){const r=roots.record,name=r.本命器物名称;rows.push('后天记录：'+roots.kind+(r.修炼等效档位?'；等效'+r.修炼等效档位:'')+(name?'；本命'+short(name,40)+'；'+(short(s.主角?.器物?.[name]?.状态,30)||'状态待核对')+'；损耗'+(s.主角?.器物?.[name]?.损耗度??'待核对'):'')+(r.契约?.状态?'；契约'+short(r.契约.状态,20):''));}
    if(topics.has('intro'))rows.push('办理：'+(phase||'问询未登记')+'；'+(x.名籍?.入门时间?'已有真实入门记录':'未知记录先核对'));
    if(topics.has('tournament')){const t=C.tournament(s);rows.push('大比：'+(t?t.境界+'组，'+t.周期+'；'+(t.场次?JSON.stringify(t.场次):'待排期'):'无对应弟子赛区'));}
    const chosenEvents=currentEvents.filter(e=>kind==='事件进展'
      ?details.编号===e.recordId&&details.来源===e.collection
      :text.includes(e.name));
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
    const carry={tournament:'tournamentCarry',craftFestival:'craftCarry',exchangeMeeting:'exchangeCarry',exchangeMatch:'exchangeCarry'};
    const eventKeys=new Set(chosenEvents.map(e=>carry[e.rule]||e.rule).filter(k=>k&&k!=='east'));
    if(topics.has('calendar')){
      const first=(rule,pattern)=>{if(kind!=='事件进展'&&pattern.test(user)&&!chosenEvents.some(e=>e.rule===rule))eventKeys.add(rule);};
      first('exchangeMeeting',/宗门交流大会/);
      first('exchangeMatch',/宗门交流大比|交流赛告/);
      first('craftFestival',/天工造物祭|万法造物祭/);
    }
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
      (topics.has('task')&&tasks.some(([,t])=>unsettled(t))?'\n'+cfg.text.taskUnsettled:'')+
      (puppetRules?'\n'+puppetRules:'')+(puppetPrice?'\n'+puppetPrice:'')+(fullEntry?'\n'+rules.entry:'')+
      (taskQuery&&topics.has('task')?'\n'+cfg.text.taskGenerator:local&&topics.has('task')&&/任务功德堂|功德堂|功德玄光榜/.test(user)?'\n'+cfg.text.taskBrief:'')+(eventRules?'\n'+eventRules:'');
    const updateClue=options.phase==='update'&&(
      /闻讯|同门消息|传讯|通告|告示|名籍|正式宗籍|师承|拜师|收徒|居所|洞府|晋升|职事|委任|任务|委托|核销|验收|交差|交付|批准|功德堂|藏经阁|工坊|傀儡|日程|约定/.test(text)||
      (local&&(tasks.length>0||receipts.length>0||/万法|明镜阁|执事|长老|师尊|同门|弟子/.test(text)))
    );
    const summary=rows.join('\n'),apiText=(member&&!local||identityPending?cfg.text.carry+'\n':'')+(roots.needed?cfg.text.effects+'\n':'')+topicText;
    return {topics:ordered,markers:[...new Set(markers)],summary,protocol,apiRules:protocol+'\n'+apiText,apiState:state,fullEntry,local,loan,characters:summary.length+protocol.length,topicCharacters:topicText.length,needsUpdate:ordered.length>0||updateClue};
  }
  return {plan,inSect,rootState};
}
function createWanfaUIState(host, doc) {
  'use strict';
  const key = (node) => {
    if (node.nodeType !== 1) return '#' + node.nodeType;
    if (node.id) return node.tagName + '#' + node.id;
    if (node.dataset.wfKey) return node.tagName + '|key|' + node.dataset.wfKey;
    if (node.dataset.field) return node.tagName + '|field|' + node.dataset.field;
    if (node.dataset.action) return node.tagName + '|action|' + JSON.stringify(node.dataset);
    return node.tagName + '|' + node.className;
  };
  const locator = (node) =>
    node?.nodeType === 1
      ? { id: node.id, field: node.dataset.field, action: node.dataset.action, data: { ...node.dataset } }
      : null;
  function find(root, ref) {
    if (!root || !ref) return null;
    if (ref.id) return [...root.querySelectorAll('[id]')].find((e) => e.id === ref.id) || null;
    if (ref.field)
      return [...root.querySelectorAll('[data-field]')].find((e) => e.dataset.field === ref.field) || null;
    if (ref.action)
      return (
        [...root.querySelectorAll('[data-action]')].find((e) =>
          Object.entries(ref.data).every(([k, v]) => e.dataset[k] === v)
        ) || null
      );
    return null;
  }
  function update(old, fresh) {
    if (old.nodeType !== 1) {
      if (old.nodeValue !== fresh.nodeValue) old.nodeValue = fresh.nodeValue;
      return;
    }
    for (const a of [...old.attributes])
      if (!fresh.hasAttribute(a.name) && !(['DIALOG', 'DETAILS'].includes(old.tagName) && a.name === 'open'))
        old.removeAttribute(a.name);
    for (const a of fresh.attributes)
      if (old.getAttribute(a.name) !== a.value) old.setAttribute(a.name, a.value);
    if (old.tagName === 'TEXTAREA') {
      if (old.value !== fresh.value) old.value = fresh.value;
      old.defaultValue = fresh.defaultValue;
      return;
    }
    children(old, fresh);
    if (old.tagName === 'INPUT') {
      if (old.value !== fresh.value) old.value = fresh.value;
      old.checked = fresh.checked;
    }
    if (old.tagName === 'SELECT' && old.value !== fresh.value) old.value = fresh.value;
  }
  function children(parent, fresh, cursor = parent.firstChild) {
    for (const incoming of [...fresh.childNodes]) {
      let node = cursor;
      if (!node || key(node) !== key(incoming)) {
        node = null;
        for (let test = cursor; test; test = test.nextSibling)
          if (key(test) === key(incoming)) {
            node = test;
            break;
          }
        if (node) parent.insertBefore(node, cursor);
        else {
          node = incoming.cloneNode(true);
          parent.insertBefore(node, cursor);
        }
      }
      update(node, incoming);
      cursor = node.nextSibling;
    }
    while (cursor) {
      const next = cursor.nextSibling;
      cursor.remove();
      cursor = next;
    }
  }
  function capture(shadow, mount) {
    const active = shadow.activeElement,
      selection =
        active && ['INPUT', 'TEXTAREA'].includes(active.tagName)
          ? { start: active.selectionStart, end: active.selectionEnd, direction: active.selectionDirection }
          : null;
    const scroll = [];
    for (let e = mount; e; e = e.parentElement)
      if (e.scrollHeight > e.clientHeight || e.scrollWidth > e.clientWidth)
        scroll.push({ node: e, top: e.scrollTop, left: e.scrollLeft });
    for (const e of shadow.querySelectorAll('#wf-dialog,.dialog-body,.city-image-scroll'))
      scroll.push({ node: e, ref: locator(e), class: e.className, top: e.scrollTop, left: e.scrollLeft });
    const rect = active?.getBoundingClientRect(),
      anchor = rect && rect.height > 0 && rect.bottom > 0 && rect.top < host.innerHeight ? rect.top : null;
    return { active, ref: locator(active), selection, scroll, anchor, x: host.scrollX, y: host.scrollY };
  }
  function restore(shadow, saved, focus = true) {
    if (focus && saved.active) {
      const node = saved.active.isConnected ? saved.active : find(shadow, saved.ref);
      if (node && node.getClientRects().length) {
        node.focus({ preventScroll: true });
        if (saved.selection && saved.selection.start !== null)
          try {
            node.setSelectionRange(saved.selection.start, saved.selection.end, saved.selection.direction);
          } catch {}
      }
    }
    for (const item of saved.scroll) {
      const e = item.node.isConnected
        ? item.node
        : find(shadow, item.ref) ||
          [...shadow.querySelectorAll('.dialog-body,.city-image-scroll')].find(
            (n) => n.className === item.class
          );
      if (e) {
        e.scrollTop = item.top;
        e.scrollLeft = item.left;
      }
    }
    if (host.scrollX !== saved.x || host.scrollY !== saved.y) host.scrollTo(saved.x, saved.y);
    if (focus && saved.anchor !== null && saved.active?.isConnected && saved.active.getClientRects().length) {
      const delta = saved.active.getBoundingClientRect().top - saved.anchor;
      if (Math.abs(delta) > 1) {
        const parent =
          saved.active.closest('.dialog-body,.city-image-scroll,.page') ||
          saved.scroll.find((i) => !i.node.getRootNode().host)?.node;
        if (parent) parent.scrollTop += delta;
      }
    }
  }
  // 样式表只随宿主创建一次，页面更新与焦点恢复只处理后续内容。
  function patch(shadow, html, css) {
    let style = shadow.firstChild;
    if (style?.nodeName !== 'STYLE' || !style.hasAttribute('data-wanfa-style')) {
      style = doc.createElement('style');
      style.setAttribute('data-wanfa-style', '');
      style.textContent = css;
      shadow.prepend(style);
    }
    const template = doc.createElement('template');
    template.innerHTML = html;
    children(shadow, template.content, style.nextSibling);
  }
  return { capture, restore, patch, locator, find };
}
async function runWanfa(assets, rules) {
  'use strict';
  const host = window.parent || window,
    doc = host.document,
    KEY = '__wanfa_dispose';
  const C = createWanfaCore(),
    U = createWanfaUpdater(C),
    puppets = createWanfaPuppets(C, rules.puppetPricing);
  const sectRepair = createWanfaSectRepair(C, U);
  let repairSequence = 0;
  const V = createWanfaView(C, assets, host, puppets, () => {
      if (!stopped && mount?.isConnected) render();
    }),
    P = createWanfaContext(C, rules, puppets.isProject),
    F = createWanfaUIState(host, doc);
  if (typeof host[KEY] === 'function') host[KEY]();
  const { api, hash, context, M, nativeMode, read, bindMvu, commit, changeTitle } = createWanfaTavern(
    window,
    host
  );
  const health = {
    phase: 'starting',
    member: false,
    detail: '等待酒馆助手与原卡MVU',
    chatId: '',
    messageId: null,
    update: { state: '空闲' },
    writeBlocked: false,
  };
  host.__wanfa_health = health;
  const themeKey = 'wanfa-theme-v2';
  const readTheme = () => {
    try {
      return host.localStorage.getItem(themeKey) === 'wood' ? 'wood' : 'xuanqing';
    } catch {
      return 'xuanqing';
    }
  };
  const initialUi = () => ({
    still: (() => {
      try {
        return host.localStorage.getItem('wanfa-still') === '1';
      } catch {
        return false;
      }
    })(),
    theme: readTheme(),
    page: 'identity',
    open: true,
    tasks: null,
    pageOffsets: {},
    taskKind: '全部类型',
    merit: '任务',
    search: '',
    notice: '',
    feedback: null,
    recordFeedback: {},
    modal: null,
    city: false,
    zoom: false,
    atlasView: 'panorama',
    atlasDistrict: null,
    month: '',
    calendarDay: null,
    qty: 1,
    days: 1,
    months: 1,
    settingsDraft: null,
    intent: null,
    quote: null,
    puppetOpen: false,
    puppetDraft: puppets.initial(),
    puppetId: '',
  });
  let ui = initialUi(),
    stopped = false,
    queue = Promise.resolve(),
    timer,
    toastTimer,
    busy = false,
    mvuBusy = false,
    writing = false,
    current = null,
    key = '',
    mount = null,
    shadow = null,
    signature = '',
    injection = null,
    dialogOpener = null,
    renderedDialog = '';
  const stops = [],
    id = (prefix) => prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  const settingsKey = 'wanfa-update-settings-v1';
  let settings = U.config({}, nativeMode() === '额外模型解析' ? 'extra' : 'body');
  try {
    settings = U.config(JSON.parse(host.localStorage.getItem(settingsKey) || '{}'), settings.mode);
  } catch {}
  let updating = null,
    pendingUpdate = null,
    receivedApiReply = '',
    pendingApiMessageId = null,
    serial = 0,
    lastUpdateFingerprint = '';

  function requested(messages) {
    const t = [...(messages || [])].reverse().find((m) => m.role === 'user')?.message || '';
    return /万法宗|万法天仪|万法机关令|万法入门|万法拜师|万法收徒|万法测灵/.test(t);
  }
  function leaseReview(info, includeDraft = false) {
    const state = info?.data?.stat_data;
    const latest =
      [...(info?.messages || [])].reverse().find((m) => m.role === 'user' && !m.is_hidden)?.message || '';
    const input =
      includeDraft && ui.intent?.chat === key && !ui.intent.sent
        ? doc.querySelector('#send_textarea')?.value || ''
        : '';
    const text =
      input && ui.intent?.details?.类型 === '离籍工坊交接' && input.includes(ui.intent.text)
        ? ui.intent.text
        : latest;
    const requested = !C.member(state) && /我想办理万法宗工坊租约「[^」]+」的离籍交接。/.test(text);
    return { requested, lease: requested ? C.requestedLeaseHandoff(state, text) : null };
  }
  function reviewingRegistration(info, includeDraft = false) {
    const text =
      [...(info?.messages || [])].reverse().find((m) => m.role === 'user' && !m.is_hidden)?.message || '';
    if (/核对名籍|补登正式宗籍|宗籍核对/.test(text)) return true;
    return (
      includeDraft && ui.intent?.chat === key && !ui.intent.sent && ui.intent.details.类型 === '名籍核对'
    );
  }
  function relevant(info, includeDraft = false) {
    if (!info?.data) return false;
    const state = info.data.stat_data;
    const handoff = leaseReview(info, includeDraft);
    if (handoff.requested) return Boolean(handoff.lease);
    if (!C.member(state) && (C.extension(state).名籍?.宗籍状态 === '离籍' || C.leaseHandoffs(state).length))
      return false;
    if (!C.updateAllowed(state)) return false;
    if (C.registration(state).pending) return reviewingRegistration(info, includeDraft);
    return C.member(state) || requested(info.messages) || !!C.extension(state).入门?.阶段;
  }
  function activity() {
    const live = doc.body?.dataset.generating === 'true',
      stop = doc.getElementById('mes_stop'),
      visible =
        stop &&
        !stop.hidden &&
        host.getComputedStyle(stop).display !== 'none' &&
        host.getComputedStyle(stop).visibility !== 'hidden' &&
        stop.getClientRects().length > 0;
    if (live || visible) busy = true;
    else if (stop && !M()?.isDuringExtraAnalysis?.()) busy = false;
    return (health.activity = { reply: busy, variables: mvuBusy, extra: !!M()?.isDuringExtraAnalysis?.() });
  }
  const isBusy = () => Object.values(activity()).some(Boolean);
  // 回复正文可能在 MVU 回写时改变。只按聊天、楼层和分支匹配收到的新回复。
  const replyScope = (info) => info ? info.fingerprint.slice(0, info.fingerprint.lastIndexOf('|')) : '';
  function updateToken(info) {
    if (!info) return '';
    let own = '';
    if (settings.mode !== 'api')
      try {
        own = JSON.stringify(
          U.extract(
            info.last.message,
            settings.mode,
            settings.mode === 'body' ? nativeMode() !== '额外模型解析' : nativeMode() === '额外模型解析'
          )
        );
      } catch {}
    const story = String(info.last.message || '').replace(
      /<UpdateVariable\b[^>]*>[\s\S]*?<\/UpdateVariable>/gi,
      ''
    );
    return replyScope(info) + '|' + hash(story + '|' + own);
  }
  function cancelUpdate() {
    serial++;
    updating?.cancel?.();
    if (updating?.id) Promise.resolve(api('stopGenerationById')?.(updating.id)).catch(() => {});
    updating = null;
    pendingUpdate = null;
    health.update = { mode: settings.mode, state: '空闲' };
  }
  function schedule(delay = 120) {
    clearTimeout(timer);
    timer = setTimeout(() => enqueue(() => refresh()).catch(() => {}), delay);
  }
  function enqueue(fn, origin = null) {
    const pending = queue.then(() => !stopped && fn());
    queue = pending.catch((error) => {
      console.error('[万法宗]', error.message);
      health.detail = error.message;
      ui.feedback = {
        message: error.message,
        level: 'error',
        ref: origin,
        page: ui.page,
        dialog: modalIdentity(),
      };
      ui.notice = '';
      render();
    });
    return pending;
  }
  function modalIdentity() {
    return ui.city
      ? 'city'
      : ui.modal
        ? JSON.stringify([
            ui.modal.kind || '',
            ui.modal.collection || '',
            ui.modal.id || '',
            ui.modal.kicker,
            ui.modal.title,
          ])
        : '';
  }
  function rawSectKey(player) {
    return JSON.stringify([Object.hasOwn(player, '宗门'), typeof player.宗门, player.宗门]);
  }
  function inspectSect(info) {
    if (!info?.data) return null;
    const result = sectRepair.inspect(info.data.stat_data, info.messages, info.last.message_id, info.ctx.key);
    if (!result) return null;
    const rawKey = rawSectKey(info.data.stat_data.主角);
    const anchor = JSON.stringify([info.fingerprint, rawKey]);
    const evidence = JSON.stringify([
      info.data.stat_data.万法宗?.名籍?.宗籍状态,
      result.registered,
      result.suggested,
      result.proofs,
      result.conflict,
    ]);
    return { ...result, anchor, evidence, rawKey, floor: info.last.message_id };
  }
  function syncSectRepair(next) {
    const old = ui.sectRepair;
    if (old && next && old.anchor === next.anchor && old.evidence === next.evidence) return;
    if (ui.modal?.kind === 'sect-repair') {
      ui.modal = null;
      ui.feedback = null;
    }
    ui.sectRepair = next ? { ...next, id: String(++repairSequence), selected: next.suggested } : null;
  }
  function openSectRepair() {
    const form = ui.sectRepair;
    if (!form) return;
    form.shown = true;
    ui.feedback = null;
    ui.notice = '';
    ui.city = false;
    ui.modal = {
      kind: 'sect-repair',
      id: form.id,
      kicker: '万法机关令 / 第 ' + form.floor + ' 楼',
      title: '修正宗门称谓',
      body: '',
    };
  }
  async function saveSectRepair(formId, title) {
    const form = ui.sectRepair;
    if (!form || form.id !== formId || ui.modal?.id !== formId || !sectRepair.options.includes(title)) return;
    if (isBusy() || updating) throw new Error('当前回复正在更新，请等更新结束后再确认。');
    const stale = () => {
      schedule(0);
      return new Error('楼层、分支或宗籍记录已有变化，请按最新记录重新确认。');
    };
    const before = read(),
      latest = inspectSect(before);
    if (latest?.anchor !== form.anchor || latest.evidence !== form.evidence) throw stale();
    const scope = { type: 'message', message_id: form.floor };
    function replaceTitle(vars) {
      const player = vars?.stat_data?.主角;
      if (
        stopped ||
        read()?.fingerprint !== before.fingerprint ||
        !player ||
        rawSectKey(player) !== form.rawKey
      )
        throw stale();
      return { ...vars, stat_data: { ...vars.stat_data, 主角: { ...player, 宗门: title } } };
    }
    writing = true;
    try {
      await changeTitle(scope, replaceTitle);
      const saved = read();
      if (stopped) return;
      if (saved?.fingerprint !== before.fingerprint) {
        schedule(0);
        throw new Error('保存后回复已切换，请回到第 ' + form.floor + ' 楼核对结果。');
      }
      if (saved.data?.stat_data?.主角?.宗门 !== title) {
        schedule(0);
        throw new Error('第 ' + form.floor + ' 楼主变量未读回所选称谓，请核对该楼的 MVU 记录后重试。');
      }
      current = saved;
      syncSectRepair(null);
      health.sect = title;
      health.member = C.member(saved.data.stat_data);
      health.phase = health.member ? 'ready' : 'pending-registration';
      health.detail = health.member ? '已连接当前聊天分支' : '宗籍待核对';
      ui.notice = '';
      ui.feedback = {
        level: 'success',
        page: ui.page,
        dialog: '',
        ref: null,
        message:
          '第 ' +
          form.floor +
          ' 楼的宗门称谓已保存为「' +
          title +
          '」。' +
          (health.member ? '' : '扩展名籍仍待核对，可点击「核对名籍」。'),
      };
      render();
      injectState(saved);
      api('eventEmit')?.('daoyuan_mvu_manual_updated');
    } finally {
      writing = false;
    }
  }
  function localFeedback() {
    for (const e of shadow.querySelectorAll('[data-runtime-feedback]')) e.remove();
    const insert = (target, message, level = 'info', key = 'current') => {
      if (!target) return;
      const p = doc.createElement('p');
      p.dataset.runtimeFeedback = key;
      p.className = 'wf-local-feedback ' + level;
      p.setAttribute('role', level === 'error' ? 'alert' : 'status');
      p.textContent = message;
      if (level === 'error' && /已有待发送行动/.test(message)) {
        const btn = doc.createElement('button');
        btn.type = 'button';
        btn.className = 'btn wf-inline-act';
        btn.dataset.action = 'withdraw-draft';
        btn.textContent = '撤回旧草稿';
        p.append(' ', btn);
      }
      target.insertAdjacentElement('afterend', p);
    };
    for (const [record, message] of Object.entries(ui.recordFeedback || {})) {
      const node = [...shadow.querySelectorAll('[data-collection][data-record-id]')].find(
        (e) => e.dataset.collection + '|' + e.dataset.recordId === record
      );
      const inDialog = ui.modal?.collection + '|' + ui.modal?.id === record;
      const target = inDialog
        ? shadow.querySelector('#wf-dialog .dialog-actions')
        : node?.querySelector('.study-actions') || node;
      insert(target, message.text, message.level, record);
    }
    const f = ui.feedback;
    if (f && f.page === ui.page && f.dialog === modalIdentity()) {
      let target = F.find(shadow, f.ref);
      const dialog = shadow.querySelector('#wf-dialog');
      if (dialog?.open) {
        const field = /地址|HTTP|URL/i.test(f.message)
          ? 'url'
          : /模型名称/.test(f.message)
            ? 'model'
            : /数量/.test(f.message)
              ? 'qty'
              : /借阅天数|借阅日数/.test(f.message)
                ? 'days'
                : /月数/.test(f.message)
                  ? 'months'
                  : null;
        const input = field ? dialog.querySelector('[data-field="' + field + '"]') : null;
        if (input) {
          input.setAttribute('aria-invalid', 'true');
          target = input.closest('label') || input;
        } else if (/贡献|报价|费用|库存/.test(f.message))
          target = dialog.querySelector('[data-feedback-zone="price"]') || target;
        if (!dialog.contains(target))
          target =
            dialog.querySelector('.dialog-actions') ||
            dialog.querySelector('.wf-form') ||
            dialog.querySelector('.dialog-body');
      } else if (!target) target = shadow.querySelector('.page-intro') || shadow.querySelector('#crown');
      if (target) {
        target = target.closest('.study-actions,.dialog-actions') || target;
        insert(target, f.message, f.level);
      }
    } else if (ui.notice && !ui.intent) {
      insert(
        shadow.querySelector('#wf-dialog[open] .dialog-actions') ||
          shadow.querySelector('#wf-dialog[open] .wf-form') ||
          shadow.querySelector('.page-intro') ||
          shadow.querySelector('#crown'),
        ui.notice
      );
    }
  }
  function remove() {
    mount?.remove();
    mount = null;
    shadow = null;
    signature = '';
    renderedDialog = '';
    dialogOpener = null;
    for (const node of doc.querySelectorAll('[data-wanfa-frontend]')) node.remove();
  }
  function stopInjection() {
    try {
      injection?.uninject?.();
      api('uninjectPrompts')?.([
        'wanfa-activation',
        'wanfa-state',
        'wanfa-rules',
        'wanfa-route-body',
        'wanfa-route-extra',
      ]);
    } catch {}
    injection = null;
  }
  function contextPlan(info, phase = 'reply') {
    const s = info.data.stat_data,
      latest = [...info.messages].reverse().find((m) => m.role === 'user' && !m.is_hidden)?.message || '',
      input = doc.querySelector('#send_textarea')?.value || '';
    let intent =
      ui.intent?.chat === key &&
      (latest.includes(ui.intent.text) || (!ui.intent.sent && input.includes(ui.intent.text)))
        ? ui.intent
        : null;
    let paths = [];
    if (phase === 'update')
      try {
        paths = U.extract(
          info.last.message,
          settings.mode,
          settings.mode === 'body' ? nativeMode() !== '额外模型解析' : nativeMode() === '额外模型解析'
        ).map((o) => o.path);
      } catch {}
    return P.plan(s, {
      messages: info.messages,
      user: intent && !intent.sent ? intent.text : latest,
      intent,
      phase,
      story: info.last.message,
      paths,
    });
  }
  function injectState(info) {
    stopInjection();
    if (!relevant(info, true)) return;
    const plan = contextPlan(info);
    health.context = {
      topics: plan.topics,
      characters: plan.characters,
      topicCharacters: plan.topicCharacters,
      fullEntry: plan.fullEntry,
      local: plan.local,
    };
    injection = api('injectPrompts')?.([
      {
        id: 'wanfa-activation',
        position: 'none',
        depth: 0,
        role: 'system',
        content: plan.markers.join('\n'),
        should_scan: true,
      },
      {
        id: 'wanfa-rules',
        position: 'in_chat',
        depth: 1,
        role: 'system',
        content: plan.protocol,
        should_scan: false,
      },
      {
        id: 'wanfa-state',
        position: 'in_chat',
        depth: 1,
        role: 'system',
        content: plan.summary,
        should_scan: false,
      },
      ...['body', 'extra'].map((mode) => ({
        id: 'wanfa-route-' + mode,
        position: 'in_chat',
        depth: 0,
        role: 'system',
        content: U.instruction(settings.mode, mode === 'extra'),
        should_scan: false,
        filter: () => !!M()?.isDuringExtraAnalysis?.() === (mode === 'extra'),
      })),
    ]);
  }
  async function write(transform, prejoin = false, fromOwnUpdate = false) {
    if (fromOwnUpdate ? (mvuBusy || !!M()?.isDuringExtraAnalysis?.()) : isBusy())
      throw new Error('请等待当前回复与变量更新结束。');
    if (health.writeBlocked) throw new Error('变量保存曾被校验器改变，请先检查原卡与MVU，再重新启用脚本。');
    const fresh = read();
    if (!fresh?.data || !(prejoin ? relevant(fresh) : C.member(fresh.data.stat_data)))
      throw new Error('当前身份或聊天记录尚未确认。');
    const before = C.clone(fresh.data),
      after = transform(C.clone(before));
    if (!after) return false;
    writing = true;
    try {
      const saved = await commit(fresh, before, after, health);
      if (!saved) {
        ui.notice = '原聊天保存后已切换，请在对应分支核对记录。';
        return false;
      }
      current = saved;
      api('eventEmit')?.('daoyuan_mvu_manual_updated');
      return true;
    } finally {
      writing = false;
    }
  }
  function fill(text, details = {}) {
    const input = doc.querySelector('#send_textarea');
    if (!input) throw new Error('未找到酒馆输入框。');
    if (ui.intent && !ui.intent.sent && input.value.includes(ui.intent.text))
      throw new Error('已有待发送行动，请先发送或撤回本次草稿。');
    const base = input.value;
    ui.intent = { chat: key, text, details, base, sent: false, anchor: current?.fingerprint };
    input.value = base.trim() ? base + '\n' + text : text;
    ui.intent.inserted = input.value;
    input.dispatchEvent(new host.Event('input', { bubbles: true }));
    input.focus({ preventScroll: true });
    ui.feedback = null;
    ui.notice = '行动已填入聊天输入框，由你发送后交给剧情确认。';
    flashToast('行动已填入下方输入框，发送即可交给剧情确认。');
    ui.modal = null;
    ui.city = false;
    render();
    injectState(current);
  }
  function queueUpdate(force = false, reroll = false) {
    const info = read();
    if (!relevant(info)) return;
    if (!force && settings.mode === 'api' &&
        (!settings.automatic || receivedApiReply !== replyScope(info))) return;
    const token = updateToken(info);
    if (!force && (lastUpdateFingerprint === token || pendingUpdate?.token === token)) return;
    pendingUpdate = { token, force, reroll };
    schedule(220);
  }
  async function generateUpdate(before, selected, generationId, reroll) {
    const generate = api('generateRaw');
    if (!generate) throw new Error('酒馆助手未提供独立请求接口。');
    let aborted = false;
    const canceled = new Promise((_, reject) => {
      updating.cancel = () => {
        aborted = true;
        reject(new Error('本次更新已取消。'));
      };
    });
    let timer,
      expired = false;
    const deadline = new Promise((_, reject) => {
      timer = setTimeout(() => {
        expired = true;
        reject(new Error('模型在90秒内没有返回变量更新，请稍后重试。'));
        Promise.resolve(api('stopGenerationById')?.(generationId)).catch(() => {});
      }, 90000);
    });
    let text;
    try {
      const request = U.request(
        settings,
        before.data.stat_data,
        before.messages,
        selected.apiRules,
        generationId,
        selected.apiState,
        reroll
      );
      text = await Promise.race([generate(request), canceled, deadline]);
    } catch (error) {
      if (expired || aborted) throw error;
      const rawMsg = String(error?.message || '').replace(/\s+/g, ' ').trim();
      const safeMsg =
        settings.key && rawMsg.includes(settings.key)
          ? rawMsg.split(settings.key).join('***')
          : rawMsg;
      const reason = safeMsg ? '（' + safeMsg.slice(0, 140) + '）' : '';
      throw new Error('模型未返回变量更新' + reason + '，请核对当前模型连接、API 地址与模型名称。');
    } finally {
      clearTimeout(timer);
    }
    if (typeof text !== 'string') throw new Error('模型未返回变量更新文本。');
    return text;
  }
  async function updateOwn() {
    if (!pendingUpdate || updating || isBusy() || health.writeBlocked) return;
    const job = pendingUpdate;
    pendingUpdate = null;
    const before = read();
    if (
      !relevant(before) ||
      updateToken(before) !== job.token ||
      (!job.force && job.token === lastUpdateFingerprint)
    )
      return;
    if (settings.mode === 'api') {
      if (!job.force && receivedApiReply !== replyScope(before)) return;
      // 发出前即消费本次通知，防止回写或请求失败后被后台事件反复触发。
      receivedApiReply = '';
      lastUpdateFingerprint = job.token;
    }
    const selected = contextPlan(before, 'update'),
      reply = {
        mode: settings.mode,
        messageId: before.last.message_id,
        fingerprint: before.fingerprint,
        loan: selected.loan,
        reroll: job.reroll,
      };
    if (settings.mode === 'api' && !job.force && !selected.needsUpdate) {
      lastUpdateFingerprint = job.token;
      health.update = { ...reply, state: '本轮无宗门专题' };
      return;
    }
    const mode = settings.mode,
      ticket = ++serial,
      generationId = 'wanfa-update-' + ticket + '-' + Date.now(),
      old = JSON.stringify(before.data.stat_data.万法宗),
      beforeScope = replyScope(before),
      beforeStoryHash = hash(U.narrative(before.last.message));
    updating = { id: generationId, ticket };
    health.update = { ...reply, state: job.reroll ? '重跑中' : '更新中' };
    render();
    try {
      const text =
        mode === 'api' || job.reroll
          ? await generateUpdate(before, selected, generationId, job.reroll)
          : before.last.message;
      if (stopped || ticket !== serial || mode !== settings.mode) return;
      const fresh = read();
      const sameReply =
        fresh &&
        replyScope(fresh) === beforeScope &&
        hash(U.narrative(fresh.last.message)) === beforeStoryHash;
      if (!sameReply || JSON.stringify(fresh.data?.stat_data?.万法宗) !== old)
        throw new Error('聊天、分支或记录已变化，更新未写入。');
      const parsed = U.extract(
        text,
        job.reroll ? 'api' : mode,
        mode === 'body' ? nativeMode() !== '额外模型解析' : nativeMode() === '额外模型解析'
      );
      const leaseId = leaseReview(fresh).lease?.id || '';
      const ops =
        !leaseId && (C.registration(before.data.stat_data).pending || reviewingRegistration(before))
          ? U.registrationOperations(parsed, fresh.data.stat_data)
          : parsed;
      if (job.reroll && ops.some((op) => op?.op === 'delta'))
        throw new Error('重跑返回了增量操作，为避免重复计算，本次未写入。');
      const scope = fresh.fingerprint.split('|').slice(0, 3).join('|'),
        strict = mode === 'api' || job.reroll,
        plan = U.applyOnce(fresh.data, ops, scope, strict, leaseId);
      if (plan.changed && !(await write((data) => U.applyOnce(data, ops, scope, strict, leaseId).data, true, true)))
        throw new Error('当前回复已切换，请在原分支核对写入结果。');
      const previous = C.extension(fresh.data.stat_data),
        next = C.extension(plan.data.stat_data);
      const fields = [...new Set([...Object.keys(previous), ...Object.keys(next)])].filter(
        (k) => !k.startsWith('_') && JSON.stringify(previous[k]) !== JSON.stringify(next[k])
      );
      const loans = C.collection(next, '借阅')
        .filter(([id, b]) => JSON.stringify(previous.借阅?.[id]) !== JSON.stringify(b))
        .map(([id]) => id);
      lastUpdateFingerprint = job.token;
      health.update = {
        ...reply,
        fingerprint: fresh.fingerprint,
        state: fields.length ? '更新成功' : '本轮无变化',
        operations: plan.count,
        fields,
        loans,
      };
      if (job.force) ui.notice = '当前回复核对完毕，详见变量更新。';
    } catch (error) {
      if (ticket !== serial) return;
      const detail =
        error instanceof SyntaxError
          ? '返回的变量更新无法解析为 JSON。'
          : error?.message || '保存宗门记录时发生错误。';
      health.update = { ...reply, state: '更新失败', detail };
      ui.notice = '万法宗记录更新失败，详见变量更新。';
    } finally {
      if (ticket === serial) {
        updating = null;
        current = read();
        render();
        injectState(current);
      }
    }
  }
  function modal(kicker, title, body, wide = false) {
    ui.city = false;
    ui.modal = { kicker, title, body, wide };
    render();
  }
  const dialogBodies = {
    'sect-repair': () => (ui.sectRepair ? V.sectRepair(ui.sectRepair) : ui.modal.body),
    workshop: (s) => V.workshopOffer(s, ui.modal.id, ui),
    offer: (s) => V.offer(s, ui.modal.id, ui),
    profile: (s) => V.profile(s),
    experience: (s) => V.experienceDetails(s, ui.modal.id),
    'task-offer': (s) => V.taskOffer(s, ui.modal.id, ui),
    record: (s) => V.record(s, ui.modal.collection, ui.modal.id, ui),
    'puppet-review': (s) => V.puppetReview(s, ui.puppetDraft, ui.puppetId),
    'puppet-roster': (s) => V.puppetRoster(s),
    'puppet-upgrade': (s) => V.puppetUpgrade(s, ui.modal.id, ui.modal.target),
    'yan-progress': (s) => V.yanDetails(s),
    tournament: (s) => V.tournament(s),
    calendar: (s) => V.calendar(s, ui),
    settings: (s) => V.settings(settings, ui, health),
    'update-status': (s) => V.updateDetails(s, settings, health),
    note: () => V.note(ui),
    'moon-news': (s) => V.newsList(s, ui),
    'confirm-delete': () => V.confirmDelete(ui.deleteConfirm),
  };
  function rebuildModal(s) {
    if (ui.modal && Object.hasOwn(dialogBodies, ui.modal.kind)) {
      ui.modal.body = dialogBodies[ui.modal.kind](s);
    }
  }
  function render() {
    if (
      !current?.data ||
      !(
        ui.sectRepair ||
        C.member(current.data.stat_data) ||
        C.registration(current.data.stat_data).pending ||
        C.leaseHandoffs(current.data.stat_data).length
      )
    ) {
      remove();
      return;
    }
    const target = doc.querySelector('.mes[mesid="' + current.last.message_id + '"] .mes_text');
    if (!target) return;
    if (ui.sectRepair && !ui.sectRepair.shown && !ui.modal && !ui.city && !isBusy() && !updating)
      openSectRepair();
    if (!mount || !mount.isConnected) {
      mount = doc.createElement('div');
      mount.setAttribute('data-wanfa-frontend', '');
      mount.style.cssText = 'display:block;margin:16px 0 0';
      target.append(mount);
      shadow = mount.attachShadow({ mode: 'open' });
      bindWanfaCityPan(shadow);
      shadow.addEventListener('click', click);
      shadow.addEventListener('input', input);
      shadow.addEventListener('change', input);
      shadow.addEventListener('compositionend', input);
      shadow.addEventListener('submit', submitCalendarMonth);
      shadow.addEventListener(
        'cancel',
        (event) => {
          event.preventDefault();
          const picker = shadow.querySelector('.wf-calendar-picker[open]');
          if (picker) {
            picker.open = false;
            picker.querySelector('summary').focus({ preventScroll: true });
            return;
          }
          closeDialog();
        },
        true
      );
      signature = '';
    }
    if (mount.parentElement !== target) target.append(mount);
    for (const node of doc.querySelectorAll('[data-wanfa-frontend]')) if (node !== mount) node.remove();
    health.currentFingerprint = current.fingerprint;
    mount.dataset.wanfaTheme = ui.theme;
    mount.dataset.ornaments = 'on';
    rebuildModal(current.data.stat_data);
    if (ui.notice && ui.notice !== ui.lastToastedNotice) {
      ui.lastToastedNotice = ui.notice;
      flashToast(ui.notice);
    } else if (!ui.notice) {
      ui.lastToastedNotice = '';
    }
    const html = V.render(current.data.stat_data, ui, settings, health),
      next = hash(html),
      identity = modalIdentity(),
      sameDialog = identity === renderedDialog;
    const saved = F.capture(shadow, mount),
      wasDialog = !!renderedDialog;
    const previousPage = shadow.querySelector('.page[data-panel]');
    if (previousPage) ui.pageOffsets[previousPage.dataset.panel] = previousPage.scrollTop;
    if (next !== signature) {
      F.patch(shadow, html, assets.css);
      signature = next;
    }
    const dlg = shadow.querySelector('#wf-dialog');
    if (identity && dlg && !dlg.open) dlg.showModal();
    else if (!identity && dlg?.open) dlg.close();
    if (identity && !sameDialog) {
      const body = dlg.querySelector('.dialog-body,.city-image-scroll');
      if (body) {
        body.scrollTop = 0;
        body.scrollLeft = 0;
      }
    }
    localFeedback();
    F.restore(shadow, saved, !identity || sameDialog);
    if (wasDialog && !identity) {
      const opener = F.find(shadow, dialogOpener);
      if (doc.activeElement !== doc.querySelector('#send_textarea') && opener?.getClientRects().length)
        opener.focus({ preventScroll: true });
      dialogOpener = null;
    }
    const page = shadow.querySelector('.page[data-panel]');
    if (page) page.scrollTop = ui.pageOffsets[page.dataset.panel] || 0;
    renderedDialog = identity;
  }
  function input(event) {
    const el = event.target,
      field = el.dataset?.field;
    if (!field) return;
    if (field === 'sect-repair-title' && ui.modal?.kind === 'sect-repair' && ui.sectRepair) {
      ui.sectRepair.selected = sectRepair.options.includes(el.value) ? el.value : '';
      ui.feedback = null;
      render();
      return;
    }
    if (field === 'puppet-upgrade-tier') {
      if (ui.modal?.kind === 'puppet-upgrade') {
        ui.modal.target = Number(el.value);
        ui.feedback = null;
        render();
      }
      return;
    }
    if (field.startsWith('puppet-')) {
      const next = puppets.input(ui.puppetDraft, field, el.value);
      if (event.isComposing) {
        ui.puppetDraft = next;
        return;
      }
      if (next !== ui.puppetDraft) setPuppetDraft(next);
      else if (event.type === 'compositionend') render();
      return;
    }
    if (['mode', 'url', 'model', 'key', 'tokens', 'automatic'].includes(field)) {
      ui.settingsDraft ??= { ...settings };
      ui.settingsDraft[field] = el.type === 'checkbox' ? el.checked : el.value;
      ui.feedback = null;
      if (field === 'mode') render();
    } else if (field === 'search') {
      ui.search = el.value;
      const box = shadow.querySelector('#wf-book-results');
      if (box) box.innerHTML = V.bookRows(current.data.stat_data, ui);
    } else {
      ui[field] = el.value;
      if (['qty', 'days', 'months'].includes(field)) {
        ui.feedback = null;
        render();
      }
    }
  }
  function closeDialog() {
    const prev = ui.modal?.returnToModal,
      calendar = ui.modal?.returnToCalendar,
      roster = ui.modal?.returnToPuppetRoster;
    const parent = prev || calendar || roster;
    if (ui.modal?.kind === 'confirm-delete') ui.deleteConfirm = null;
    ui.modal = parent?.modal || null;
    ui.city = false;
    ui.settingsDraft = null;
    ui.feedback = null;
    render();
    const body = parent && shadow?.querySelector('.dialog-body');
    if (body) {
      body.scrollTop = parent.scrollTop;
      const opener = roster
        ? F.find(body, roster.opener)
        : body.querySelector('.wf-calendar-day-head [data-action="note"]');
      (opener || (roster && shadow.querySelector('#wf-dialog [data-action="close-dialog"]')))?.focus({
        preventScroll: true,
      });
    }
  }
  function askDeleteConfirm(spec) {
    const keep =
      ui.modal && ui.modal.kind !== 'confirm-delete'
        ? { modal: { ...ui.modal }, scrollTop: shadow?.querySelector('.dialog-body')?.scrollTop || 0 }
        : null;
    ui.deleteConfirm = { ...spec, returnOnCancel: keep };
    ui.city = false;
    ui.modal = {
      kicker: '万法机关令 / 确认删除',
      title: '确认删除' + (spec.kindLabel || '记录'),
      kind: 'confirm-delete',
      id: spec.id,
      returnToModal: keep,
      body: '',
    };
    render();
  }
  function setPuppetDraft(next) {
    if (next === ui.puppetDraft) return;
    ui.puppetDraft = next;
    ui.feedback = null;
    render();
  }
  function openPuppetBench(open) {
    ui.page = 'workshop';
    ui.puppetOpen = open;
    ui.notice = '';
    ui.modal = null;
    ui.city = false;
    render();
    shadow
      .querySelector(open ? '#puppet-title' : '[data-action=puppet-open]')
      ?.focus({ preventScroll: true });
  }
  function editPuppet(s, recordId) {
    const record = C.extension(s).研造?.[recordId];
    if (!puppets.isProject([recordId, record]) || !puppets.editable(record))
      throw Error('本案卷当前不可重拟，请查看实际进度。');
    ui.puppetDraft = puppets.draftFrom(record);
    ui.puppetId = recordId;
    ui.pageOffsets.puppet = 0;
    openPuppetBench(true);
  }
  async function submitPuppet(mode, stamp) {
    if (ui.modal?.kind !== 'puppet-review') return;
    if (isBusy()) throw Error('请等待当前回复与变量更新结束。');
    await prepareDraft();
    const fresh = read();
    if (!fresh?.data || fresh.fingerprint !== current?.fingerprint)
      throw Error('聊天分支已变化，请重新核对定制方案。');
    const projectId = ui.puppetId || id('傀儡研造');
    const action = puppets.action(fresh.data.stat_data, ui.puppetDraft, projectId, mode, stamp);
    ui.puppetId = projectId;
    fill(action.text, action.details);
  }
  async function submitPuppetUpgrade(mode, stamp) {
    const modal = ui.modal;
    if (modal?.kind !== 'puppet-upgrade') return;
    if (isBusy()) throw Error('请等待当前回复与变量更新结束。');
    await prepareDraft();
    const fresh = read();
    if (!fresh?.data || modal.anchor !== fresh.fingerprint || fresh.fingerprint !== current?.fingerprint) {
      throw Error('聊天分支或回复已变化，请重新打开傀儡一览核对。');
    }
    const action = puppets.upgradeAction(
      fresh.data.stat_data,
      modal.id,
      modal.target,
      id('傀儡研造'),
      mode,
      stamp
    );
    fill(action.text, action.details);
  }
  function setCalendarMonth(month, day = null) {
    ui.month = month;
    ui.calendarDay = day;
    ui.calendarEra = ui.calendarYear = ui.calendarMonth = null;
    const picker = shadow.querySelector('.wf-calendar-picker');
    if (picker) picker.open = false;
    render();
    shadow.querySelector('.wf-calendar-rail')?.scrollTo(0, 0);
  }
  function submitCalendarMonth(event) {
    const form = event.target;
    if (!form.matches('[data-calendar-picker]')) return;
    event.preventDefault();
    const { era, year, month } = form.elements;
    const point = C.dateInfo(
      (era?.valueAsNumber || '') + '元会历' + year.valueAsNumber + '年' + month.value + '月1日'
    );
    if (!point) return;
    enqueue(() => {
      if (ui.modal?.kind !== 'calendar') return;
      setCalendarMonth(C.monthKey(point));
      shadow.querySelector('#wf-calendar-month-toggle')?.focus({ preventScroll: true });
    }).catch(() => {});
  }
  function offer(id) {
    ui.qty = 1;
    ui.days = 1;
    const s = current.data.stat_data,
      type = V.offerType(s, C.extension(s).目录?.[id] || {});
    ui.quote = { type, id, value: C.quote(s, type, id) };
    ui.modal = {
      kicker: '目录 / 办理条件',
      title: C.extension(s).目录?.[id]?.名称 || '目录已变化',
      kind: 'offer',
      id,
      body: '',
    };
    render();
  }
  async function discardDraft(removeText = true) {
    const intent = ui.intent;
    if (!intent || intent.sent) return;
    const input = doc.querySelector('#send_textarea');
    if (removeText && input) {
      if (input.value === intent.inserted) input.value = intent.base;
      else input.value = input.value.replace(intent.text, '');
      input.dispatchEvent(new host.Event('input', { bubbles: true }));
    }
    if (intent.details.类型 === '接取任务') await write((data) => C.cancelAccept(data, intent.details.编号));
    if (intent.details.类型 === '界面办理')
      await write((data) => {
        const r = data.stat_data.万法宗.办理?.[intent.details.编号];
        if (r?.状态 === '待确认' && intent.details.操作 !== '实际交付') r.状态 = '已撤销';
        return data;
      });
    ui.intent = null;
    ui.notice = '本次草稿已撤回，原有输入保留。';
    render();
    injectState(current);
  }
  async function prepareDraft() {
    const input = doc.querySelector('#send_textarea');
    if (!input) throw new Error('未找到酒馆输入框。');
    if (ui.intent && !ui.intent.sent) {
      if (input.value.includes(ui.intent.text)) throw new Error('已有待发送行动，请先发送或撤回本次草稿。');
      await discardDraft(false);
    }
  }
  function openWorkshop(recordId) {
    const s = current.data.stat_data,
      f = C.extension(s).工坊?.[recordId];
    if (!f) return;
    ui.months = 1;
    ui.quote = { type: '工坊租借', id: recordId, value: C.quote(s, '工坊租借', recordId) };
    ui.modal = {
      kicker: '百工 / 场地租借',
      title: f.名称,
      kind: 'workshop',
      id: recordId,
      body: V.workshopOffer(s, recordId, ui),
    };
    render();
  }
  async function lodge(type, id, options = {}) {
    if (type !== '归还' && (ui.quote?.type !== type || ui.quote?.id !== id))
      throw new Error('请先打开详情核对报价。');
    let receipt,
      rid = id.startsWith('办-') ? id : idLocal();
    await write((data) => {
      const p = C.request(data, type, id, {
        ...options,
        rid,
        expectedQuote: type === '归还' ? undefined : ui.quote?.value,
      });
      receipt = p.receipt;
      return p.data;
    });
    if (!receipt) return;
    const p = receipt._凭证;
    fill(
      type === '归还'
        ? '我来归还《' + p.名称 + '》，请值守执事核验。'
        : type === '工坊租借'
          ? '我想申请租借「' + p.名称 + '」' + p.月数 + '个月，先核对排期、设备和费用，再依规办理。'
          : '我想按「' +
            type +
            '」方式申请「' +
            p.名称 +
            '」' +
            p.数量 +
            '份，请先核对身份、现货、费用及所需审批。',
      {
        类型: '界面办理',
        编号: rid,
        要求: '只补万法宗.办理对应状态、说明和结果；该笔贡献与所得由脚本结算，勿同时改主角同笔物资。',
      }
    );
    ui.page = 'merit';
    ui.merit = '办理记录';
    render();
  }
  const idLocal = () => id('办');
  function saveSettings(closeModal = true, autoQueue = true) {
    const next = U.validate(ui.settingsDraft || settings);
    cancelUpdate();
    settings = next;
    host.localStorage.setItem(settingsKey, JSON.stringify(settings));
    receivedApiReply = '';
    lastUpdateFingerprint = settings.mode === 'api' ? updateToken(read()) : '';
    ui.settingsDraft = closeModal ? null : { ...settings };
    if (closeModal) ui.modal = null;
    ui.notice = '万法宗更新通道已保存。';
    flashToast('更新通道设置已保存。');
    injectState(current);
    render();
    if (autoQueue && settings.mode !== 'api') queueUpdate(true);
  }
  function rosterReturn(origin) {
    return ui.modal?.kind === 'puppet-roster'
      ? { modal: ui.modal, scrollTop: shadow.querySelector('.dialog-body')?.scrollTop || 0, opener: origin }
      : null;
  }
  const actions = createWanfaActions();
  // 所有页面共用同一条队列。发起操作时记录焦点，执行时读取当前楼层和身份。
  function click(event) {
    const el = event.target.closest?.('[data-action]');
    if (!el || el.disabled) return;
    const a = el.dataset.action,
      recordId = el.dataset.id,
      origin = F.locator(el);
    const repairChoice = a === 'sect-repair-save' ? ui.sectRepair?.selected : '';
    if (!ui.modal && !ui.city) dialogOpener = origin;
    enqueue(async () => {
      const s = current?.data?.stat_data;
      if (!s) return;
      if (a === 'sect-repair-open') {
        openSectRepair();
        render();
        return;
      }
      if (a === 'sect-repair-save') {
        await saveSectRepair(recordId, repairChoice);
        return;
      }
      const pending = C.registration(s).pending || (!!ui.sectRepair && !C.member(s)),
        recovery = C.registrationRecovery(s);
      if ((pending || recovery) && a === 'registration-review') {
        modal(
          '宗籍 / 登记',
          recovery ? '核对旧档宗籍' : '核对名籍',
          '<p>请接引登记殿核对原名籍、有效令牌和已完成的手续。</p>' +
            '<div class="dialog-actions">' +
            V.button('拟写核对请求', 'registration-request', {}, true) +
            '</div>'
        );
        return;
      }
      if ((pending || recovery) && a === 'registration-request') {
        await prepareDraft();
        const prior = recovery
          ? '存档已按「' + C.role(s) + '」识别，请保持既有身份与实际修为，已办手续、令牌及奖励不重复发放。'
          : '';
        fill(
          '我想核对名籍。请接引登记殿核验万法宗原名籍、师承、有效令牌，以及已经完成的拜师或授位手续。已确认的正式宗籍请补登，仍有冲突则先列明差异。' +
            prior,
          { 类型: '名籍核对', 操作: '核对名籍' }
        );
        return;
      }
      if (!C.member(s)) {
        const leases = C.leaseHandoffs(s);
        if (!pending && !leases.length) return;
        if (a === 'lease-handoff') {
          const lease = leases.find((row) => row.id === recordId);
          if (!lease) return;
          await prepareDraft();
          fill(C.leaseHandoffRequest(lease), { 类型: '离籍工坊交接', 编号: lease.id });
          return;
        }
        if (a === 'withdraw-draft' && ['名籍核对', '离籍工坊交接'].includes(ui.intent?.details?.类型)) {
          await discardDraft();
          return;
        }
        if (
          !['page', 'yan-progress', 'theme', 'collapse', 'close-dialog'].includes(a) ||
          (a === 'page' && el.dataset.page !== 'identity')
        )
          return;
      }
      ui.feedback = null;
      const handler = actions.get(a);
      if (!handler) return;
      if (handler.usesDraft) await prepareDraft();
      return handler.run({
        a,
        s,
        el,
        recordId,
        origin,
        ui,
        C,
        V,
        host,
        doc,
        mount,
        current,
        injectState,
        settings,
        shadow,
        themeKey,
        render,
        modal,
        closeDialog,
        read,
        isBusy,
        queueUpdate,
        health,
        updating,
        fill,
        write,
        schedule,
        lodge,
        offer,
        discardDraft,
        setPuppetDraft,
        openPuppetBench,
        editPuppet,
        submitPuppet,
        submitPuppetUpgrade,
        puppets,
        setCalendarMonth,
        openWorkshop,
        saveSettings,
        cancelUpdate,
        askDeleteConfirm,
        rosterReturn,
      });
    }, origin).catch(() => {});
  }
  const nativeContribDeltas = new Map();
  const MAX_CONTRIB_SCOPES = 32;
  function pruneContribDeltas() {
    while (nativeContribDeltas.size > MAX_CONTRIB_SCOPES) {
      const oldest = nativeContribDeltas.keys().next().value;
      if (oldest === undefined) break;
      nativeContribDeltas.delete(oldest);
    }
  }
  function scopeOf(fingerprint) {
    return String(fingerprint || '').split('|').slice(0, 3).join('|');
  }
  function ensureScopeLedger(fingerprint) {
    const scope = scopeOf(fingerprint);
    if (!scope) return null;
    let ledger = nativeContribDeltas.get(scope);
    if (!ledger) {
      ledger = { grants: [], patchSeeded: '', seq: 0 };
      nativeContribDeltas.set(scope, ledger);
      pruneContribDeltas();
    }
    return ledger;
  }
  function detectNarrativeTaskSignals(info) {
    const settledIds = [],
      paidIds = [];
    const s = info?.data?.stat_data;
    const raw = info?.last?.message;
    if (!s || typeof raw !== 'string' || !raw.trim()) return { settledIds, paidIds };
    const story = U.narrative(raw);
    if (!story) return { settledIds, paidIds };
    const settleCue =
      /(?:已核销|核销完成|核销成功|核销完毕|验收通过|验收完成|验收完毕|交差完毕|已交差|结算完成|已结算|功德点已入账|贡献点已入账|贡献已入账|划拨.{0,12}贡献|发放.{0,12}贡献)/;
    const payCue =
      /(?:功德点已入账|贡献点已入账|贡献已入账|已入账|划拨.{0,12}贡献|发放.{0,12}贡献|入账.{0,12}贡献|结算.{0,12}贡献|奖励.{0,12}贡献|打入.{0,8}令牌|划入.{0,8}令牌|记入.{0,8}令牌|赏格已领|已划拨|已发放.{0,8}奖励)/;
    const otherIncome=/(?:月俸|俸禄|补贴|津贴|补助|分红|退款|返还贡献|大比奖|排名奖)/;
    const clauses=story.split(/[。！？!?；;\n，,]+/);
    const payment=line=>payCue.test(line)&&!otherIncome.test(line)&&!negCue.test(line)&&
      !/(?:未发|未入账|待发|待入账|将发|将于|拟发|尚欠|未领|未付|待付|未到账|还没|没有|不发|不予发)/.test(line);
    const negCue =
      /(?:尚未|未曾|还未|未能|暂缓|无法|拒绝|未通过|未能通过|不予|待核销|待验收|未核销|未完成|不可提前)/;
    const otherClauses=clauses.filter(line=>otherIncome.test(line)&&!negCue.test(line)&&
      /已入账|到账|发放|已发|另发|领到|领取|拨付|收入|获得|返还/.test(line)&&
      !/未发|待发|未领|尚未|暂未|询问|问询|能否|是否|计划|将于|如何/.test(line));
    const otherIncomeOnly=otherClauses.length>0&&!clauses.some(payment);
    const otherIncomeAmounts=[];
    for(const line of otherClauses){
      for(const m of line.matchAll(/(\d[\d,]*)\s*(?:点|份)?\s*(?:宗门)?(?:贡献|功德)?/g)){
        const n=Number(m[1].replace(/,/g,''));
        if(C.count(n)&&n>0)otherIncomeAmounts.push(n);
      }
    }
    const genericPaid = !otherIncomeOnly && clauses.some(payment);
    if (!settleCue.test(story)) return { settledIds, paidIds, otherIncomeOnly, otherIncomeAmounts, genericPaid };
    const active = C.collection(C.extension(s), '任务').filter(
      ([, t]) => ['进行中', '待结算'].includes(t.状态) && !t._已结算 && !Object.keys(C.obj(t.验收节点)).length
    );
    if (!active.length) return { settledIds, paidIds, otherIncomeOnly, otherIncomeAmounts, genericPaid };
    const sentences = story
      .split(/[。！？!?；;\n]+/)
      .map((line) => line.trim())
      .filter(Boolean);
    const otherTaskMentioned = (line, selfId, selfName) =>
      active.some(([oid, ot]) => {
        if (oid === selfId) return false;
        const on = C.str(ot.名称).trim();
        return (on.length >= 2 && on !== selfName && line.includes(on)) || (oid.length >= 2 && line.includes(oid));
      });
    for (const [id, t] of active) {
      const name = C.str(t.名称).trim();
      const matchesSelf = (line) =>
        (name.length >= 2 && line.includes(name)) || (id.length >= 2 && line.includes(id));
      let settled = false,
        paid = false;
      for (let i = 0; i < sentences.length; i++) {
        const cur = sentences[i];
        if (!matchesSelf(cur)) continue;
        const curSettled = settleCue.test(cur) && !negCue.test(cur);
        const next = sentences[i + 1] || '';
        const nextSettled =
          next && !otherTaskMentioned(next, id, name) && settleCue.test(next) && !negCue.test(next);
        if (curSettled || nextSettled) {
          settled = true;
          if (payment(cur) || (next && !otherTaskMentioned(next, id, name) && payment(next))) {
            paid = true;
          }
        }
      }
      if (settled) settledIds.push(id);
      if (paid) paidIds.push(id);
    }
    return { settledIds, paidIds, otherIncomeOnly, otherIncomeAmounts, genericPaid };
  }
  function calcFloorNativeDiff(curData, prevData) {
    const prevContrib = prevData?.stat_data?.主角?.宗门贡献;
    const curContrib = curData?.stat_data?.主角?.宗门贡献;
    if (!C.count(prevContrib) || !C.count(curContrib)) return 0;
    let diff = curContrib - prevContrib;
    const prevTasks = C.obj(C.extension(prevData?.stat_data).任务);
    for (const [tid, t] of C.collection(C.extension(curData?.stat_data), '任务')) {
      if (t._已结算 === true && prevTasks[tid]?._已结算 !== true && t._入账对应?.来源 === '脚本结算') {
        const r = C.count(t._入账对应?.金额) ? t._入账对应.金额 : C.count(t._接取凭证?.奖励贡献) ? t._接取凭证.奖励贡献 : 0;
        if (r > 0) diff -= r;
      }
    }
    const prevReceipts = C.obj(C.extension(prevData?.stat_data).办理);
    for (const [rid, r] of C.collection(C.extension(curData?.stat_data), '办理')) {
      if (r.状态 === '已完成' && prevReceipts[rid]?.状态 !== '已完成' && C.count(r.实扣贡献) && r.实扣贡献 > 0) {
        diff += r.实扣贡献;
      }
    }
    return diff > 0 ? diff : 0;
  }
  function detectPriorNativeCredits(info) {
    const mvu = typeof M === 'function' ? M() : null;
    if (!mvu?.getMvuData || !Array.isArray(info?.messages) || !Number.isInteger(info?.last?.message_id)) return [];
    const assistants = info.messages.filter((m) => m.role === 'assistant' && !m.is_hidden && m.message_id <= info.last.message_id);
    if (assistants.length < 3) return [];
    const credits = [];
    const start = Math.max(1, assistants.length - 21);
    for (let i = assistants.length - 2; i >= start; i--) {
      const curMsg = assistants[i],
        prevMsg = assistants[i - 1];
      const curData = mvu.getMvuData({ type: 'message', message_id: curMsg.message_id });
      const prevData = mvu.getMvuData({ type: 'message', message_id: prevMsg.message_id });
      if (!curData?.stat_data || !prevData?.stat_data) continue;
      const sig = detectNarrativeTaskSignals({ data: curData, last: curMsg });
      if (sig.otherIncomeOnly) continue;
      const extracted = U.extractContributionOps(curMsg.message);
      const diff = calcFloorNativeDiff(curData, prevData);
      if (extracted.deltas.length) {
        for (const amount of extracted.deltas) credits.push(amount);
      } else if (diff > 0) {
        credits.push(diff);
      }
    }
    return credits;
  }
  function extractNativeContribSignal(info) {
    const ledger = ensureScopeLedger(info?.fingerprint);
    const patchedTaskIds = [];
    let balanceReplaced = false;
    const raw = info?.last?.message;
    if (typeof raw === 'string' && raw.trim()) {
      const parsed = U.extractContributionOps(raw);
      balanceReplaced = parsed.replaced;
      patchedTaskIds.push(...parsed.patchedTaskIds);
      const patchAmounts = parsed.deltas;
      if (ledger && patchAmounts.length && ledger.patchSeeded !== info.fingerprint) {
        ledger.patchSeeded = info.fingerprint;
        const events = ledger.grants.filter((g) => g.source === 'event');
        const separate =
          patchAmounts.length > 1 &&
          events.length === 1 &&
          !events[0].usedBy &&
          patchAmounts.reduce((sum, v) => sum + v, 0) === events[0].amount;
        if (separate) ledger.grants = ledger.grants.filter((g) => g !== events[0]);
        if (!events.length || separate) {
          ledger.grants = ledger.grants.filter((g) => g.source !== 'diff' || g.usedBy);
          for (const amount of patchAmounts) {
            ledger.grants.push({ id: 'patch-' + ++ledger.seq, amount, usedBy: null, source: 'patch' });
          }
        }
      }
    }
    const mvu = typeof M === 'function' ? M() : null;
    if (ledger && !ledger.grants.some((g) => g.source === 'event' || g.source === 'patch') && mvu?.getMvuData && Array.isArray(info?.messages) && Number.isInteger(info?.last?.message_id)) {
      const prevAssistant = [...info.messages]
        .reverse()
        .find((m) => m.role === 'assistant' && !m.is_hidden && m.message_id < info.last.message_id);
      if (prevAssistant) {
        const prevData = mvu.getMvuData({ type: 'message', message_id: prevAssistant.message_id });
        const diff = calcFloorNativeDiff(info.data, prevData);
        if (diff > 0 && !ledger.grants.some((g) => g.source === 'diff')) {
          ledger.grants.push({ id: 'diff-' + ++ledger.seq, amount: diff, usedBy: null, source: 'diff' });
        }
      }
    }
    const activeGrants = (ledger?.grants || []).filter((g) => !g.usedBy);
    const hasDueTask = C.collection(C.extension(info?.data?.stat_data), '任务').some(([, t]) => t.状态 === '待结算' && !t._已结算);
    const priorCredits = hasDueTask && !activeGrants.length ? detectPriorNativeCredits(info) : [];
    return {
      grants: activeGrants,
      unknownCredit: balanceReplaced && !ledger?.grants.length,
      patchedTaskIds: [...new Set(patchedTaskIds)],
      priorCredits,
    };
  }
  function markGrantsUsed(fingerprint, consumedList) {
    if (!Array.isArray(consumedList) || !consumedList.length) return;
    const ledger = ensureScopeLedger(fingerprint);
    if (!ledger) return;
    for (const item of consumedList) {
      const found = ledger.grants.find((g) => g.id === item.grantId && !g.usedBy);
      if (found) found.usedBy = item.taskId;
    }
  }
  async function settleReady() {
    if (isBusy() || health.writeBlocked || !C.member(current?.data?.stat_data)) return;
    const adoption = C.adoptStoryTasks(current.data);
    if (adoption.changed) await write(() => adoption.data);
    const narrativeSignals = detectNarrativeTaskSignals(current);
    ui.narrativeSettled = Object.fromEntries(narrativeSignals.settledIds.map((id) => [id, true]));
    ui.narrativePaid = Object.fromEntries(narrativeSignals.paidIds.map((id) => [id, true]));
    const signal = extractNativeContribSignal(current);
    const otherAmounts = narrativeSignals.otherIncomeAmounts || [];
    const otherMatchesGrant =
      !otherAmounts.length ||
      (signal.grants.length === 1 && otherAmounts.includes(signal.grants[0].amount));
    const suppressGrants = narrativeSignals.otherIncomeOnly && signal.grants.length <= 1 && otherMatchesGrant;
    const reconciliation = {
      narrativeSettledIds: narrativeSignals.settledIds,
      narrativePaidIds: narrativeSignals.paidIds,
      patchedTaskIds: signal.patchedTaskIds,
      nativeGrants: suppressGrants ? [] : signal.grants,
      unknownCredit: signal.unknownCredit && !narrativeSignals.otherIncomeOnly,
      genericPaid: Boolean(narrativeSignals.genericPaid),
      priorCredits: signal.priorCredits,
    };
    const reconciled = C.reconcileTasks(current.data, reconciliation);
    if (reconciled.changed) {
      let applied = null;
      const saved = await write((data) => {
        applied = C.reconcileTasks(data, reconciliation);
        return applied.changed ? applied.data : null;
      });
      if (!saved || !applied) return;
      markGrantsUsed(current.fingerprint, applied.consumedGrants);
      for (const item of applied.reconciled) {
        ui.recordFeedback['任务|' + item.id] = {
          text:
            item.reason === 'conflict-repaired'
              ? '已修复任务结算状态冲突并归档，未重复发放贡献。'
                : item.reason === 'duplicate-prevented'
                  ? '检测到原卡已发放该笔贡献，已归档任务并跳过重复结算。'
                  : item.reason === 'stages-completed'
                    ? '该分期任务各期验收节点均已兑现，已直接归档至已完成。'
                    : item.reason === 'narrative-flagged'
                      ? '正文已提及核销但任务变量仍为进行中，请核对同步或确认领奖后手动核销。'
                  : item.reason === 'pending-verify'
                    ? '无法确认该项贡献是否已入账，已保留待核对以防重复发放。'
                    : '已同步核销状态为待结算。',
            level: item.reason === 'pending-verify' ? 'error' : 'success',
        };
      }
    }
    for (const [rid, r] of C.collection(C.extension(current.data.stat_data), '办理'))
      if (r.状态 === '已批准') {
        const step = C.strategicStep(current.data.stat_data, r);
        if (step && !step.canSettle) continue;
        try {
          let changed = false,
            label = '';
          const saved = await write((data) => {
            const p = C.settle(data, rid);
            changed = p.changed;
            label = p.label;
            return p.changed ? p.data : null;
          });
          if (changed && saved) {
            ui.recordFeedback['办理|' + rid] = {
              text: '「' + label + '」已办妥，费用与所得已一并登记。',
              level: 'success',
            };
            const type = r._凭证?.类型;
            if (['借阅', '归还'].includes(type)) {
              const u = health.update.fingerprint === current.fingerprint ? health.update : {};
              health.update = {
                ...u,
                mode: settings.mode,
                fingerprint: current.fingerprint,
                messageId: current.last.message_id,
                loan: true,
                state: '更新成功',
                fields: [...new Set([...(u.fields || []), '办理', '借阅'])],
                loans: [...new Set([...(u.loans || []), type === '借阅' ? rid : r._凭证.对象])],
              };
            }
          }
        } catch (error) {
          ui.recordFeedback['办理|' + rid] = { text: '办理暂缓：' + error.message, level: 'error' };
        }
      }
    for (const [tid, t] of C.collection(C.extension(current.data.stat_data), '任务'))
      if ((t.状态 === '待结算' && !t._已结算) || (t._已结算 === true && ['进行中', '待结算', '待确认接取'].includes(t.状态))) {
        try {
          let kind = '';
          await write((data) => {
            // 更新了任务状态并不代表已经付款。上一步已分配流水或持久化待核对状态。
            const p = C.settleTask(data, tid, { floor: current?.last?.message_id });
            kind = p.kind;
            return p.changed ? p.data : null;
          });
          if (kind)
            ui.recordFeedback['任务|' + tid] = {
              text:
                kind === '非贡献奖励'
                  ? '已兑现的任务奖励已归档。'
                  : kind === '原卡已发防重归档'
                    ? '检测到原卡已入账贡献，已归档任务并阻止重复结算。'
                    : kind === '冲突已修复'
                      ? '已修复任务结算状态冲突并归档，未重复发放贡献。'
                      : '任务贡献已一次结算。',
              level: 'success',
            };
        } catch (error) {
          ui.recordFeedback['任务|' + tid] = { text: '结算暂缓：' + error.message, level: 'error' };
        }
      }
  }
  async function refresh(force = false) {
    activity();
    if (stopped || writing || (busy && !force)) return;
    const info = read();
    if (settings.mode === 'api' && pendingApiMessageId !== null && info?.last?.message_id === pendingApiMessageId) {
      receivedApiReply = replyScope(info);
      pendingApiMessageId = null;
    }
    if (info?.ctx.key !== key) {
      cancelUpdate();
      key = info?.ctx.key || '';
      if (receivedApiReply !== replyScope(info)) receivedApiReply = '';
      pendingApiMessageId = null;
      lastUpdateFingerprint = settings.mode === 'api' && !receivedApiReply ? updateToken(info) : '';
      remove();
      stopInjection();
      ui = initialUi();
      health.writeBlocked = false;
    }
    current = info;
    health.chatId = info?.ctx.key || '';
    health.messageId = info?.last.message_id ?? null;
    health.sect = info?.data?.stat_data?.主角?.宗门 || '';
    if (!info?.data) {
      health.member = false;
      remove();
      stopInjection();
      health.phase = info ? 'waiting-variables' : 'waiting-chat';
      return;
    }
    health.member = C.member(info.data.stat_data);
    const repair = inspectSect(info);
    if (C.registration(info.data.stat_data).pending || (repair && !health.member)) {
      if (health.phase !== 'pending-registration') {
        cancelUpdate();
        stopInjection();
        ui.page = 'identity';
        ui.puppetOpen = false;
        ui.modal = null;
        ui.city = false;
      }
      syncSectRepair(repair);
      health.phase = 'pending-registration';
      health.detail = '宗籍待核对';
      render();
      injectState(info);
      if (!isBusy() && reviewingRegistration(info)) {
        queueUpdate();
        await updateOwn();
        if (C.member(current?.data?.stat_data)) schedule(0);
      }
      return;
    }
    syncSectRepair(repair);
    if (C.leaseHandoffs(info.data.stat_data).length) {
      if (health.phase !== 'lease-handoff') {
        cancelUpdate();
        stopInjection();
        ui.page = 'identity';
        ui.puppetOpen = false;
        ui.modal = null;
        ui.city = false;
      }
      health.phase = 'lease-handoff';
      health.detail = '旧租约待交接';
      render();
      injectState(info);
      if (!isBusy() && leaseReview(info).lease) {
        queueUpdate();
        await updateOwn();
        if (!C.leaseHandoffs(current?.data?.stat_data).length) schedule(0);
      }
      return;
    }
    if (!health.member) {
      remove();
      injectState(info);
      health.phase = 'idle';
      if (relevant(info) && !isBusy()) {
        queueUpdate();
        await updateOwn();
      }
      return;
    }
    if (!isBusy() && !health.writeBlocked) {
      const seeded = C.seed(info.data);
      if (seeded.changed) await write(() => seeded.data);
    }
    injectState(current);
    render();
    health.phase = 'ready';
    health.detail = '已连接当前聊天分支';
    if (!isBusy()) {
      await settleReady();
      if (settings.mode === 'api' ? receivedApiReply : (!lastUpdateFingerprint && !pendingUpdate)) queueUpdate();
      await updateOwn();
      if (!isBusy()) await settleReady();
      current = read();
      render();
      injectState(current);
    }
  }
  for (let i = 0; i < 100 && !stopped; i++) {
    if (['getChatMessages', 'injectPrompts', 'eventOn'].every((n) => api(n))) break;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  if (!['getChatMessages', 'injectPrompts', 'eventOn'].every((n) => api(n)))
    throw new Error('酒馆助手接口未就绪，请检查脚本日志。');
  if (api('waitGlobalInitialized')) {
    health.phase = 'waiting-mvu';
    const value = await api('waitGlobalInitialized')('Mvu');
    bindMvu(value);
  }
  for (let i = 0; i < 100 && !stopped; i++) {
    if (M()?.getMvuData && M()?.replaceMvuData) break;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  if (!M()?.getMvuData || !M()?.replaceMvuData) throw new Error('原卡MVU未连接，请确认原MVU脚本已开启。');
  const on = api('eventOn'),
    events = window.tavern_events || host.tavern_events || {},
    hold = (h) => {
      if (h?.stop) stops.push(() => h.stop());
      else if (typeof h === 'function') stops.push(h);
    },
    nativeRoots = new WeakMap();
  for (const name of [
    'MESSAGE_SWIPED',
    'MESSAGE_SENT',
    'MESSAGE_RECEIVED',
    'MESSAGE_EDITED',
    'MESSAGE_DELETED',
    'MESSAGE_UPDATED',
    'MESSAGE_SWIPE_DELETED',
    'MORE_MESSAGES_LOADED',
    'CHARACTER_MESSAGE_RENDERED',
    'USER_MESSAGE_RENDERED',
  ])
    if (events[name]) hold(on(events[name], () => schedule()));
  if (events.MESSAGE_SENT)
    hold(
      on(events.MESSAGE_SENT, () => {
        const latest = [...(read()?.messages || [])].reverse().find((m) => m.role === 'user')?.message || '';
        if (ui.intent) {
          if (latest.includes(ui.intent.text)) {
            ui.intent.sent = true;
            ui.notice = '行动已发送，等待剧情确认。';
          } else ui.intent = null;
        }
        const fresh = read();
        if (fresh) injectState(fresh);
        render();
      })
    );
  if (events.CHAT_CHANGED)
    hold(
      on(events.CHAT_CHANGED, () => {
        cancelUpdate();
        receivedApiReply = '';
        pendingApiMessageId = null;
        lastUpdateFingerprint = '';
        nativeContribDeltas.clear();
        busy = false;
        mvuBusy = false;
        remove();
        stopInjection();
        current = null;
        key = '';
        schedule(30);
      })
    );
  if (events.MESSAGE_RECEIVED)
    hold(
      on(events.MESSAGE_RECEIVED, (messageId, type) => {
        if (settings.mode === 'api') {
          if (!settings.automatic || type === 'first_message') return;
          const info = read();
          if (!info || updateToken(info) === lastUpdateFingerprint) return;
          // 助手 4.12 批量追加一问一答时可能将回复编号报为提问楼。仅接纳本聊天末尾新增的完整一对。
          const appendedPair = type === 'extension' && current?.ctx.key === info.ctx.key &&
            info.messages.length === current.messages.length + 2 &&
            info.messages.at(-2)?.role === 'user' && info.messages.at(-2).message_id === Number(messageId) &&
            info.messages.at(-1)?.message_id === info.last.message_id;
          const incomingId = Number(messageId);
          if (incomingId !== info.last.message_id && !appendedPair) {
            if (Number.isInteger(incomingId) && incomingId > info.last.message_id) {
              pendingApiMessageId = incomingId;
              schedule(160);
            }
            return;
          }
          pendingApiMessageId = null;
          receivedApiReply = replyScope(info);
        }
        queueUpdate();
      })
    );
  for (const name of ['MESSAGE_EDITED', 'MESSAGE_UPDATED'])
    if (events[name]) hold(on(events[name], () => queueUpdate()));
  if (events.MESSAGE_SWIPED)
    hold(
      on(events.MESSAGE_SWIPED, () => {
        const nextScope = replyScope(read());
        const keepApiPending = Boolean(receivedApiReply && nextScope && nextScope === receivedApiReply);
        cancelUpdate();
        if (!keepApiPending) {
          receivedApiReply = '';
          lastUpdateFingerprint = updateToken(read());
        }
        ui.modal = null;
        ui.city = false;
        ui.intent = null;
        ui.puppetId = '';
        ui.puppetDraft = puppets.initial();
        ui.feedback = null;
        ui.recordFeedback = {};
        ui.notice = '已切换回复分支，按本分支记录显示。';
        if (keepApiPending) queueUpdate();
      })
    );
  if (events.GENERATION_STARTED)
    hold(
      on(events.GENERATION_STARTED, (_type, options, dryRun) => {
        if (!dryRun && !options?.dryRun && !updating) busy = true;
      })
    );
  if (events.GENERATION_AFTER_COMMANDS)
    hold(
      on(events.GENERATION_AFTER_COMMANDS, async () => {
        // 酒馆助手会在发出 generateRaw 请求前等待这个事件；本轮更新已占用写入队列。
        if (updating) {
          injectState(read());
          return;
        }
        await queue;
        if (!stopped) await refresh(true);
      })
    );
  for (const name of ['GENERATION_ENDED', 'GENERATION_STOPPED'])
    if (events[name])
      hold(
        on(events[name], () => {
          busy = false;
          if (!M()?.isDuringExtraAnalysis?.()) mvuBusy = false;
          schedule(160);
        })
      );
  if (M().events?.VARIABLE_UPDATE_STARTED)
    hold(
      on(M().events.VARIABLE_UPDATE_STARTED, () => {
        mvuBusy = true;
      })
    );
  if (M().events?.COMMAND_PARSED) {
    const filter = (data, commands) => {
      const info = read();
      if (!relevant(info) && !C.member(data?.stat_data)) return;
      if (data && typeof data === 'object' && !nativeRoots.has(data)) {
        const present = info?.data?.stat_data?.万法宗 || data.stat_data?.万法宗;
        nativeRoots.set(data, present ? C.clone(present) : null);
      }
      U.filter(commands);
    };
    hold(on(M().events.COMMAND_PARSED, filter));
    hold(on(M().events.COMMAND_PARSED + '_ended_for_zod', filter));
  }
  if (M().events?.VARIABLE_UPDATE_ENDED)
    hold(
      on(M().events.VARIABLE_UPDATE_ENDED, (data, previous) => {
        if (!data?.stat_data || !previous?.stat_data) return;
        const prevContrib = previous.stat_data.主角?.宗门贡献;
        const nextContrib = data.stat_data.主角?.宗门贡献;
        if (C.count(prevContrib) && C.count(nextContrib) && nextContrib > prevContrib) {
          const info = read();
          const ledger = ensureScopeLedger(info?.fingerprint);
          if (ledger) {
            const added = nextContrib - prevContrib;
            ledger.grants = ledger.grants.filter((g) => !['patch', 'diff'].includes(g.source) || g.usedBy);
            ledger.grants.push({ id: 'evt-' + ++ledger.seq, amount: added, usedBy: null, source: 'event' });
          }
        }
        if (nativeRoots.has(data) || previous.stat_data.万法宗) {
          const present = nativeRoots.has(data) ? nativeRoots.get(data) : previous.stat_data.万法宗;
          if (present) data.stat_data.万法宗 = C.clone(present);
          else delete data.stat_data.万法宗;
          if (data.display_data) {
            if (present) data.display_data.万法宗 = C.clone(present);
            else delete data.display_data.万法宗;
          }
          if (data.delta_data) delete data.delta_data.万法宗;
        }
        queueUpdate();
      })
    );
  const done = new Set([M().events?.VARIABLE_UPDATE_ENDED, M().events?.BEFORE_MESSAGE_UPDATE]);
  if (M().events?.VARIABLE_UPDATE_ENDED) done.add(M().events.VARIABLE_UPDATE_ENDED + '_for_zod');
  for (const name of done)
    if (name)
      hold(
        on(name, () => {
          mvuBusy = false;
          queueUpdate();
          schedule(160);
        })
      );
  hold(
    on('daoyuan_mvu_manual_updated', () => {
      if (!writing) schedule();
    })
  );
  const observer = new host.MutationObserver(() => {
    if (
      !writing &&
      ((mount && !mount.isConnected) ||
        (!mount && (health.member || ['pending-registration', 'lease-handoff'].includes(health.phase))))
    )
      schedule(150);
  });
  observer.observe(doc.body || doc.documentElement, { childList: true, subtree: true });
  const stateSignature = (info) =>
    JSON.stringify([
      info?.data?.stat_data?.主角,
      info?.data?.stat_data?.万法宗,
      info?.data?.stat_data?.世界?.当前时间,
      info?.data?.stat_data?.世界?.当前地点,
      info?.data?.stat_data?.事件?.嫣雨烟故事线,
      info?.data?.stat_data?.人物?.嫣雨烟?.好感,
      info?.data?.stat_data?.道侣?.嫣雨烟?.亲密,
      !!info?.data?.stat_data?.道侣?.嫣雨烟,
    ]);
  const reconnect = setInterval(() => {
    if (stopped || writing) return;
    const wasBusy = busy || mvuBusy;
    activity();
    if (!busy) {
      const fresh = read();
      if (
        (wasBusy && !mvuBusy) ||
        fresh?.fingerprint !== current?.fingerprint ||
        stateSignature(fresh) !== stateSignature(current) ||
        (mount && !mount.isConnected) ||
        health.phase === 'starting'
      )
        schedule(0);
    }
  }, 1800);
  function dispose() {
    cancelUpdate();
    stopped = true;
    clearTimeout(timer);
    clearTimeout(toastTimer);
    clearInterval(reconnect);
    observer.disconnect();
    for (const stop of stops)
      try {
        stop();
      } catch {}
    remove();
    V.disposeCity();
    stopInjection();
    if (host[KEY] === dispose) delete host[KEY];
    if (host.__wanfa === debug) delete host.__wanfa;
  }
  const debug = {
    context: () => (current?.data ? C.clone(contextPlan(current)) : null),
    health: () => ({ ...health }),
    snapshot: () => (current?.data ? C.clone(current.data) : null),
    refresh: () => enqueue(() => refresh(true)),
    dispose,
  };
  host[KEY] = dispose;
  host.__wanfa = debug;
  window.addEventListener('pagehide', dispose, { once: true });
  function flashToast(message) {
    clearTimeout(toastTimer);
    const text = String(message || '').trim();
    if (!text) {
      ui.toast = '';
      return;
    }
    ui.toast = text;
    toastTimer = setTimeout(() => {
      if (!stopped && ui.toast === text) {
        ui.toast = '';
        render();
      }
    }, 4200);
  }
  await refresh(true);
}
await runWanfa({"css":"/* 弹窗和页面同属 ShadowRoot。由宿主选择主题，两者共用底色、文字和边框。 */\n:host {\n  display:block;\n  container-type:inline-size;\n  isolation:isolate;\n  --raised:var(--surface-raised);\n  --rule:color-mix(in srgb,var(--gold) 27%,var(--surface));\n  --serif:\"STZhongsong\",\"Songti SC\",\"Noto Serif CJK SC\",\"SimSun\",serif;\n  --sans:\"Instrument Sans\",\"Microsoft YaHei\",\"PingFang SC\",\"Noto Sans CJK SC\",sans-serif;\n  --numbers:\"Bahnschrift\",\"Aptos\",\"Segoe UI\",Arial,sans-serif;\n  color:var(--ink); font:14px/1.63 var(--sans); font-variant-numeric:lining-nums tabular-nums; text-align:start;\n}\n\n/* 夜景是默认值，旧存档无需迁移。 */\n:host {\n  color-scheme:dark;\n  --paper:#0b1525;--deep:#08101d;--surface:#101e32;--surface-raised:#162842;\n  --ink:#f5ebd9;--muted:#b9c9de;--faint:#99abc4;--gold:#efd09a;--jade:#9fe0dc;\n  --edge:#8f754c;--line:#304159;--line-soft:#21324a;--shade:#0308198a;\n  --danger:#ffa9a1;--wf-border-gold:#726346;\n  --moon-text:#f5ebd9;--soft:#c1cbda;--gold2:#d7ad69;\n  --moon-bg:#070f1c;--accent:#9fe0dc;\n  --page-surface:#0e1c30;--page-muted:#9eafc8;--page-gold:var(--gold);\n  --page-rule:#ceaa7142;--page-line:rgba(164,192,227,.18);\n}\n:host([data-wanfa-theme=\"wood\"]) {\n  color-scheme:light; --paper:#f1e6d1; --deep:#e7d7b9; --surface:#f9f0dc; --surface-raised:#fff6e5; --ink:#352c20;\n  --muted:#635841; --faint:#6d624c; --gold:#835820; --jade:#30665b; --danger:#9c3528; --edge:#9b794a;\n  --line:#c1ad89; --line-soft:#d6c6a7; --wf-border-gold:#ae9060; --shade:#70582a14;\n  --moon-text:#3e2c1c;--soft:#5e4939;--gold2:#875422;\n  --moon-bg:#f3e5cd;--accent:#21655a;\n  --page-surface:var(--surface);--page-muted:#684d34;--page-gold:#78491d;\n  --page-rule:#a975423e;--page-line:#77533236;\n}\n#world {\n  --surface:var(--page-surface);--muted:var(--page-muted);\n  --gold:var(--page-gold);--rule:var(--page-rule);--line:var(--page-line);\n}\n#world.day{color:#382619}\n.wf-toast{position:sticky;bottom:10px;z-index:25;display:flex;justify-content:center;pointer-events:none;margin:-44px 12px 10px;padding:0}\n.wf-toast>span{pointer-events:auto;background:color-mix(in srgb,var(--surface-raised) 94%,#000 6%);color:var(--ink);border:1px solid var(--edge);border-radius:999px;padding:6px 14px;font-size:12.5px;box-shadow:0 6px 20px rgba(0,0,0,.32);max-width:92%;text-align:center}\n.wf-local-feedback .wf-inline-act{margin-left:8px;vertical-align:middle}\n.city-card--map {\n  margin: 0 0 24px;\n}\n\n.city-card--map > img {\n  height: auto;\n  max-height: 520px;\n  object-fit: contain;\n  background: var(--deep);\n}\n\n.city-card--map:hover > img {\n  transform: none;\n}\n\n.city-card--map .city-copy {\n  border-bottom: 1px solid var(--line);\n}\n\n.city-dialog[open] {\n  display: flex;\n  flex-direction: column;\n  max-height: min(90vh, 90dvh);\n}\n\n:is(#wf-dialog, #city-dialog) .city-dialog-head {\n  flex: none;\n  flex-wrap: nowrap;\n  padding-block: 12px;\n}\n\n.city-dialog .city-dialog-head h2 {\n  margin: 0;\n}\n\n.wf-city-tools {\n  display: flex;\n  flex: none;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  padding: 0 16px 12px;\n}\n\n.wf-city-views {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 4px;\n}\n\n.wf-city-toggle,\n.wf-city-zoom {\n  min-height: 36px;\n  padding: 5px 10px;\n  border: 1px solid var(--line);\n  border-radius: 4px;\n  background: var(--paper);\n  color: var(--ink);\n  font: inherit;\n  font-size: 13px;\n  white-space: nowrap;\n}\n\n.wf-city-toggle[aria-pressed=\"true\"],\n.wf-city-zoom[aria-pressed=\"true\"] {\n  background: var(--raised);\n  border-color: var(--gold);\n  font-weight: 600;\n}\n\n.city-image-scroll {\n  position: relative;\n  flex: 0 1 auto;\n  width: 100%;\n  min-height: 0;\n  max-height: none;\n  /* At the same width, the map needs the taller frame. */\n  aspect-ratio: 3920 / 2440;\n  overflow: hidden;\n  overscroll-behavior: contain;\n}\n\n.city-image-scroll:focus-visible {\n  outline: 2px solid var(--gold);\n  outline-offset: -2px;\n}\n\n.city-image-scroll img {\n  position: absolute;\n  top: 0;\n  left: 0;\n}\n\n.city-image-scroll:not(.zoomed) img {\n  width: 100%;\n  height: 100%;\n  object-fit: contain;\n}\n\n.city-image-scroll.zoomed {\n  overflow: auto;\n  touch-action: pan-x pan-y;\n}\n\n.city-image-scroll.zoomed img {\n  width: max(170%, 960px);\n  max-height: none;\n  cursor: grab;\n  user-select: none;\n}\n\n.city-image-scroll.wf-city-image--map.zoomed img {\n  width: max(170%, 1500px);\n}\n\n.city-image-scroll.zoomed:active img {\n  cursor: grabbing;\n}\n#wf-dialog.wf-calendar-dialog {\n  --cal-gold: #8c602a;\n  --cal-jade: #306761;\n  --cal-selected: #855b27;\n  --cal-on-selected: #fff8e8;\n  --cal-paper: #f5eddf;\n  --cal-panel: #fbf5e9;\n  --cal-hero: #eadbc1;\n  --cal-weekend: #825f55;\n  --cal-trace: color-mix(in srgb, var(--cal-gold) 27%, transparent);\n  --cal-line: color-mix(in srgb, var(--cal-gold) 43%, var(--line));\n  --cal-quiet: color-mix(in srgb, var(--cal-paper) 80%, var(--cal-panel));\n  --cal-sect-wash: color-mix(in srgb, var(--cal-gold) 9%, transparent);\n  --cal-personal-wash: color-mix(in srgb, var(--cal-jade) 9%, transparent);\n  width: 1180px;\n  max-height: 94vh;\n  max-height: 94dvh;\n  border-color: var(--cal-line);\n  border-radius: 16px;\n  background: var(--cal-paper);\n  box-shadow: 0 24px 75px #080d114d;\n}\n\n:host([data-wanfa-theme=xuanqing]) #wf-dialog.wf-calendar-dialog {\n  --cal-gold: #e0bc7e;\n  --cal-jade: #a2d0c3;\n  --cal-selected: #e5c587;\n  --cal-on-selected: #22271e;\n  --cal-paper: #101f24;\n  --cal-panel: #14282b;\n  --cal-hero: #1c3638;\n  --cal-weekend: #b7a09b;\n  box-shadow: 0 24px 90px #03090cd9;\n}\n\n#wf-dialog.wf-calendar-dialog::backdrop {\n  background: #070f16b8;\n  backdrop-filter: blur(3px);\n}\n\n/* 浑天仪的刻线收在卷首，给月格留出完整的阅读空间。 */\n:host #wf-dialog.wf-calendar-dialog .dialog-header {\n  position: relative;\n  isolation: isolate;\n  overflow: hidden;\n  align-items: center;\n  padding: 20px 26px;\n  border-color: var(--cal-line);\n  background:\n    radial-gradient(ellipse at 75% 100%, var(--cal-trace), transparent 61%),\n    linear-gradient(114deg, var(--cal-hero), var(--cal-panel) 58%, var(--cal-paper));\n}\n\n:host #wf-dialog.wf-calendar-dialog .dialog-header::before {\n  content: \"\";\n  position: absolute;\n  inset: 5px 8px auto;\n  z-index: -1;\n  height: 1px;\n  background: linear-gradient(90deg, var(--cal-trace), transparent 22%, var(--cal-trace) 74%, transparent);\n}\n\n:host #wf-dialog.wf-calendar-dialog .dialog-header::after {\n  z-index: -1;\n  width: 300px;\n  height: 300px;\n  inset: auto 12% -126px auto;\n  transform: rotate(-16deg);\n  opacity: .7;\n  background:\n    radial-gradient(circle at 50% 50%, var(--cal-gold) 0 2px, transparent 3px),\n    radial-gradient(circle at 74% 53%, var(--cal-gold) 0 2px, transparent 3px),\n    radial-gradient(circle at 22% 43%, var(--cal-jade) 0 1px, transparent 2px),\n    radial-gradient(ellipse 41% 15% at center, transparent 98%, var(--cal-trace) 99%, transparent 100%),\n    radial-gradient(ellipse 29% 42% at center, transparent 98%, var(--cal-trace) 99%, transparent 100%),\n    radial-gradient(circle at center, transparent 22%, var(--cal-trace) 22.2% 22.6%, transparent 23% 33%,\n      var(--cal-trace) 33.2% 33.6%, transparent 34% 42%, var(--cal-trace) 42.2% 42.6%, transparent 43%),\n    repeating-conic-gradient(from 7.5deg, var(--cal-trace) 0deg .45deg, transparent .55deg 15deg);\n  mask-image: radial-gradient(circle, transparent 7%, #000 12% 53%, transparent 58%);\n  pointer-events: none;\n}\n\n#wf-dialog .wf-calendar-heading {\n  display: flex;\n  align-items: center;\n  gap: 17px;\n}\n\n.wf-calendar-seal {\n  position: relative;\n  display: grid;\n  flex: none;\n  place-items: center;\n  width: 55px;\n  height: 55px;\n  border: 1px solid var(--cal-line);\n  border-radius: 14px 14px 14px 4px;\n  background: linear-gradient(145deg, var(--cal-sect-wash), var(--cal-paper));\n  color: var(--cal-gold);\n  box-shadow: inset 0 0 0 3px var(--cal-panel);\n}\n\n.wf-calendar-seal::after {\n  content: \"\";\n  position: absolute;\n  right: 2px;\n  bottom: 2px;\n  width: 6px;\n  height: 6px;\n  transform: rotate(45deg);\n  border: 1px solid var(--cal-line);\n  background: var(--cal-panel);\n}\n\n.wf-calendar-seal i {\n  position: relative;\n  width: 25px;\n  aspect-ratio: 1;\n  border: 1px solid currentColor;\n  border-radius: 50%;\n  background: radial-gradient(circle, currentColor 0 1.5px, transparent 2px);\n}\n\n.wf-calendar-seal i::before, .wf-calendar-seal i::after {\n  content: \"\";\n  position: absolute;\n  inset: 6px -3px;\n  border: 1px solid currentColor;\n  border-radius: 50%;\n  transform: rotate(-34deg);\n}\n\n.wf-calendar-seal i::after { transform: rotate(44deg); opacity: .66; }\n\n#wf-dialog .wf-calendar-heading .eyebrow {\n  display: block;\n  color: var(--cal-gold);\n  font-size: 11px;\n  line-height: 1.65;\n  letter-spacing: .24em;\n}\n\n#wf-dialog .wf-calendar-heading h2 {\n  margin: 3px 0 0;\n  font: 500 clamp(25px, 3.1vw, 36px)/1.15 var(--serif);\n  letter-spacing: .11em;\n}\n\n#wf-dialog .wf-calendar-heading h2:focus-visible { outline: none; }\n\n#wf-dialog.wf-calendar-dialog .dialog-body {\n  padding: 18px 24px 20px;\n  overflow-anchor: none;\n  scrollbar-width: thin;\n  scrollbar-color: var(--cal-line) transparent;\n  scrollbar-gutter: stable;\n}\n\n.wf-schedule {\n  display: grid;\n  grid-template-columns: minmax(0, 1.93fr) minmax(274px, 1fr);\n  align-items: start;\n  gap: 18px 22px;\n}\n\n.wf-schedule-main, .wf-calendar-rail { min-width: 0; }\n\n.wf-calendar-context {\n  display: grid;\n  grid-column: 1 / -1;\n  grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr);\n  margin: 0;\n  overflow: hidden;\n  border: 1px solid var(--line);\n  border-radius: 10px;\n  background: linear-gradient(113deg, var(--cal-panel), var(--cal-quiet));\n}\n\n.wf-calendar-context > div { padding: 10px 15px 11px; }\n.wf-calendar-context > div + div { border-inline-start: 1px solid var(--line-soft); }\n.wf-calendar-context dt, .wf-calendar-context dd { margin: 0; }\n\n.wf-calendar-context dt {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  margin-bottom: 2px;\n  color: var(--cal-gold);\n  font-size: 11px;\n  line-height: 1.45;\n  letter-spacing: .08em;\n}\n\n.wf-calendar-context dt svg, .wf-calendar-place svg {\n  width: 14px;\n  height: 14px;\n  flex: none;\n  color: var(--cal-gold);\n}\n\n.wf-calendar-context dd strong {\n  display: block;\n  font-size: 14px;\n  font-weight: 650;\n  font-variant-numeric: tabular-nums;\n  line-height: 1.48;\n}\n\n.wf-calendar-context dd small {\n  display: block;\n  margin-top: 1px;\n  color: var(--muted);\n  font-size: 12px;\n  line-height: 1.38;\n}\n\n.wf-calendar-nav, .wf-calendar-controls, .wf-calendar-arrows {\n  display: flex;\n  align-items: center;\n}\n\n.wf-calendar-nav {\n  justify-content: space-between;\n  gap: 8px;\n  min-height: 65px;\n  margin-bottom: 10px;\n}\n\n.wf-calendar-controls { gap: 10px; flex: none; }\n.wf-calendar-arrows { gap: 5px; }\n.wf-calendar-picker { position: relative; }\n\n.wf-calendar-picker summary {\n  display: grid;\n  justify-items: start;\n  gap: 2px;\n  width: fit-content;\n  padding: 2px 2px 4px;\n  color: var(--ink);\n  cursor: pointer;\n  list-style: none;\n}\n\n.wf-calendar-picker summary::-webkit-details-marker { display: none; }\n.wf-calendar-month-meta { color: var(--cal-gold); font-size: 11px; line-height: 1.42; }\n\n.wf-calendar-month-label {\n  display: flex;\n  align-items: baseline;\n  gap: 7px;\n  font: 500 17px/1 var(--serif);\n}\n\n.wf-calendar-month-label b {\n  font: 500 49px/.95 \"Georgia\", var(--serif);\n  font-variant-numeric: lining-nums tabular-nums;\n  letter-spacing: -.05em;\n}\n\n.wf-calendar-month-label::after {\n  content: \"\";\n  align-self: center;\n  width: 7px;\n  height: 7px;\n  margin: 0 3px 2px 4px;\n  border: solid currentColor;\n  border-width: 0 1.5px 1.5px 0;\n  color: var(--cal-gold);\n  transform: rotate(45deg);\n  transition: transform .16s ease;\n}\n\n.wf-calendar-picker[open] .wf-calendar-month-label::after { transform: rotate(225deg); }\n.wf-calendar-picker summary:focus-visible { outline: 2px solid var(--cal-gold); outline-offset: 3px; border-radius: 4px; }\n\n.wf-calendar-arrow, .wf-calendar-controls .btn, .wf-calendar-day-head .btn {\n  display: inline-flex;\n  min-height: 42px;\n  align-items: center;\n  justify-content: center;\n  margin: 0;\n  border: 1px solid var(--line);\n  border-radius: 8px;\n  background: var(--cal-panel);\n  color: var(--ink);\n  font: 500 12px/1.35 var(--sans);\n  white-space: nowrap;\n}\n\n.wf-calendar-controls .btn, .wf-calendar-day-head .btn { padding: 7px 12px; }\n.wf-calendar-arrow { width: 42px; padding: 0; cursor: pointer; }\n\n.wf-calendar-arrow::before {\n  content: \"\";\n  width: 7px;\n  height: 7px;\n  border: solid currentColor;\n  border-width: 1.5px 1.5px 0 0;\n  transform: translateX(-2px) rotate(45deg);\n}\n\n.wf-calendar-arrow.previous::before { transform: translateX(2px) rotate(-135deg); }\n\n.wf-calendar-arrow:hover, .wf-calendar-controls .btn:hover, .wf-calendar-day-head .btn:hover,\n.wf-calendar-picker summary:hover {\n  color: var(--cal-gold);\n}\n\n.wf-calendar-picker-form {\n  position: absolute;\n  z-index: 2;\n  top: calc(100% + 8px);\n  inset-inline-start: 0;\n  display: flex;\n  flex-wrap: wrap;\n  align-items: end;\n  gap: 8px;\n  width: max-content;\n  max-width: min(355px, calc(100vw - 45px));\n  padding: 12px;\n  border: 1px solid var(--cal-line);\n  border-radius: 10px;\n  background: var(--cal-panel);\n  box-shadow: 0 12px 28px #080b1055;\n}\n\n.wf-calendar-picker-form label {\n  display: flex;\n  flex: 1 1 56px;\n  flex-direction: column;\n  gap: 4px;\n  color: var(--muted);\n  font-size: 12px;\n}\n\n.wf-calendar-picker-form input, .wf-calendar-picker-form select {\n  width: 100%;\n  min-height: 38px;\n  padding: 5px 7px;\n  border: 1px solid var(--line);\n  border-radius: 6px;\n  background: var(--cal-paper);\n  color: var(--ink);\n  font: 14px var(--sans);\n}\n\n.wf-calendar-picker-form .btn { min-height: 38px; padding: 6px 10px; border-radius: 6px; }\n\n.wf-calendar-board {\n  overflow: hidden;\n  border: 1px solid var(--cal-line);\n  border-radius: 11px;\n  background: var(--cal-panel);\n}\n\n.wf-calendar-week {\n  background: linear-gradient(96deg, var(--cal-sect-wash), transparent 64%);\n  border-bottom: 1px solid var(--cal-line);\n}\n\n.wf-calendar-week span {\n  padding: 7px 0;\n  color: var(--cal-gold);\n  font: 500 12px/1.45 var(--sans);\n}\n\n.wf-calendar-week span:nth-last-child(-n+2) { color: var(--cal-weekend); }\n\n.wf-calendar-row { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); }\n.wf-calendar-row + .wf-calendar-row { border-top: 1px solid var(--line-soft); }\n\n#wf-dialog .wf-month-grid .wf-day, .wf-calendar-blank {\n  display: flex;\n  width: 100%;\n  min-height: 82px;\n  flex-direction: column;\n  align-items: stretch;\n  gap: 2px;\n  margin: 0;\n  padding: 6px 5px 4px;\n  border: 0;\n  border-inline-end: 1px solid var(--line-soft);\n  border-radius: 0;\n  background: transparent;\n  color: var(--ink);\n  font-family: var(--sans);\n  text-align: start;\n}\n\n#wf-dialog .wf-month-grid .wf-day:last-child, .wf-calendar-blank:last-child { border-inline-end: 0; }\n#wf-dialog .wf-month-grid .wf-day { opacity: 1; cursor: pointer; }\n#wf-dialog .wf-month-grid .wf-day.weekend { background: var(--cal-quiet); }\n#wf-dialog .wf-month-grid .wf-day.weekend .wf-day-number { color: var(--cal-weekend); }\n#wf-dialog .wf-month-grid .wf-day.other, .wf-calendar-blank { background: var(--cal-paper); }\n#wf-dialog .wf-month-grid .wf-day.other .wf-day-number { color: var(--faint); }\n#wf-dialog .wf-month-grid .wf-day.today { box-shadow: none; }\n\n#wf-dialog .wf-month-grid .wf-day:hover {\n  background: color-mix(in srgb, var(--cal-gold) 7%, var(--cal-panel));\n}\n\n#wf-dialog .wf-month-grid .wf-day.selected {\n  background: linear-gradient(155deg, var(--cal-sect-wash), var(--cal-panel));\n  box-shadow: inset 0 0 0 1px var(--cal-trace);\n}\n\n#wf-dialog .wf-month-grid .wf-day:focus-visible { outline-offset: -2px; }\n\n#wf-dialog .wf-month-grid .wf-day-number {\n  align-self: center;\n  display: grid;\n  flex: none;\n  place-items: center;\n  width: 30px;\n  height: 30px;\n  margin-bottom: 1px;\n  border-radius: 50%;\n  color: var(--ink);\n  font: 550 15px/1 var(--sans);\n  font-variant-numeric: tabular-nums;\n  text-align: center;\n}\n\n#wf-dialog .wf-month-grid .wf-day.today .wf-day-number {\n  color: var(--cal-gold);\n  box-shadow: inset 0 0 0 1px var(--cal-gold);\n}\n\n#wf-dialog .wf-month-grid .wf-day.selected .wf-day-number {\n  background: var(--cal-selected);\n  color: var(--cal-on-selected);\n  font-weight: 750;\n}\n\n#wf-dialog .wf-month-grid .wf-day.selected.today .wf-day-number {\n  box-shadow: 0 0 0 1px var(--cal-panel), 0 0 0 2px var(--cal-gold);\n}\n\n.wf-calendar-entry {\n  --cal-entry-ink: var(--cal-gold);\n  display: grid;\n  flex: none;\n  grid-template-columns: 4px minmax(0, 1fr);\n  column-gap: 3px;\n  padding: 1px 2px 1px 3px;\n  border-radius: 3px;\n  background: var(--cal-sect-wash);\n  color: var(--cal-entry-ink);\n  font-size: 12px;\n  line-height: 1.2;\n}\n\n.wf-calendar-entry > span {\n  display: -webkit-box;\n  -webkit-box-orient: vertical;\n  -webkit-line-clamp: 2;\n  overflow: hidden;\n  overflow-wrap: anywhere;\n}\n\n.wf-calendar-entry::before {\n  width: 4px;\n  height: 4px;\n  margin-top: .39em;\n  border-radius: 50%;\n  background: var(--cal-entry-ink);\n  content: \"\";\n}\n\n.wf-calendar-entry.personal {\n  --cal-entry-ink: var(--cal-jade);\n  background: var(--cal-personal-wash);\n}\n\n.wf-calendar-entry.own { font-weight: 700; }\n.wf-calendar-entry.canceled { text-decoration: line-through; color: var(--muted); }\n\n.wf-calendar-more {\n  flex: none;\n  overflow: hidden;\n  padding-inline: 2px;\n  color: var(--muted);\n  font-size: 10px;\n  line-height: 1.1;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.wf-calendar-legend {\n  display: flex;\n  flex-wrap: wrap;\n  justify-content: center;\n  gap: 5px 17px;\n  padding-top: 9px;\n  color: var(--muted);\n  font-size: 11px;\n  line-height: 1.5;\n}\n\n.wf-calendar-legend span { display: inline-flex; align-items: center; gap: 5px; }\n\n.wf-calendar-legend span::before {\n  content: \"\";\n  width: 6px;\n  height: 6px;\n  border-radius: 50%;\n  background: var(--cal-gold);\n}\n\n.wf-calendar-legend .personal::before { background: var(--cal-jade); }\n.wf-calendar-legend .today::before { border: 1px solid var(--cal-gold); background: transparent; }\n\n.wf-calendar-rail {\n  display: grid;\n  gap: 13px;\n}\n\n.wf-calendar-day-panel, .wf-calendar-next, .wf-calendar-pending {\n  border: 1px solid var(--line);\n  border-radius: 11px;\n  background: var(--cal-panel);\n}\n\n.wf-calendar-day-panel {\n  padding: 15px 15px 3px;\n  border-top-color: var(--cal-line);\n  background: linear-gradient(170deg, var(--cal-sect-wash), transparent 120px), var(--cal-panel);\n}\n\n.wf-calendar-day-head, .wf-calendar-item-head, .wf-calendar-item-foot, .wf-calendar-next {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n}\n\n.wf-calendar-day-head { margin-bottom: 11px; }\n#wf-dialog .wf-calendar-day-head h3 {\n  margin: 0;\n  font: 500 25px/1.25 var(--serif);\n  font-variant-numeric: lining-nums tabular-nums;\n}\n\n.wf-calendar-day-head span { color: var(--muted); font-size: 12px; line-height: 1.42; }\n.wf-calendar-day-head .btn { border-color: var(--cal-line); color: var(--cal-gold); flex: none; }\n.wf-calendar-day-head .btn:hover { background: var(--cal-sect-wash); }\n\n.wf-calendar-item {\n  --cal-item-accent: var(--cal-gold);\n  position: relative;\n  padding: 11px 0 8px 12px;\n  border-top: 1px solid var(--line-soft);\n}\n\n.wf-calendar-item.personal { --cal-item-accent: var(--cal-jade); }\n\n.wf-calendar-item::before {\n  content: \"\";\n  position: absolute;\n  inset: 17px auto 12px 0;\n  width: 2px;\n  border-radius: 2px;\n  background: linear-gradient(var(--cal-item-accent), transparent);\n}\n\n.wf-calendar-item-head { align-items: baseline; justify-content: flex-start; gap: 4px 8px; flex-wrap: wrap; }\n\n.wf-calendar-period {\n  color: var(--cal-item-accent);\n  font-size: 12px;\n  font-variant-numeric: tabular-nums;\n  line-height: 1.35;\n}\n\n.wf-calendar-status {\n  padding: 1px 6px;\n  border: 1px solid var(--line-soft);\n  border-radius: 9px;\n  color: var(--muted);\n  font-size: 10px;\n  line-height: 1.4;\n}\n\n.wf-calendar-item h4 {\n  margin: 5px 0 2px;\n  color: var(--ink);\n  font: 600 17px/1.45 var(--serif);\n}\n\n#wf-dialog .wf-calendar-item p {\n  margin: 2px 0 0;\n  font-size: 13px;\n  line-height: 1.6;\n}\n\n#wf-dialog .wf-calendar-item .wf-calendar-place {\n  display: flex;\n  align-items: baseline;\n  gap: 6px;\n  color: var(--ink);\n}\n\n.wf-calendar-place svg { align-self: start; margin-top: .27em; }\n.wf-calendar-item-foot { margin-top: 1px; }\n.wf-calendar-item-foot > span { color: var(--muted); font-size: 12px; }\n\n.wf-calendar-item-foot .quiet-link, .wf-calendar-next .quiet-link {\n  min-height: 36px;\n  margin-inline-start: auto;\n  color: var(--cal-gold);\n  font-size: 12px;\n}\n\n#wf-dialog .wf-calendar-conflict {\n  margin: 5px 0 9px;\n  padding: 6px 8px;\n  border-inline-start: 2px solid var(--cal-gold);\n  border-radius: 4px;\n  background: var(--cal-sect-wash);\n  color: var(--cal-gold);\n  font-size: 12px;\n}\n\n#wf-dialog .wf-calendar-empty {\n  margin: 0;\n  padding: 12px 0 14px;\n  border-top: 1px solid var(--line-soft);\n  font-size: 13px;\n}\n\n.wf-calendar-next {\n  flex-wrap: wrap;\n  padding: 12px 14px 10px;\n  background: linear-gradient(105deg, var(--cal-sect-wash), transparent 65%), var(--cal-panel);\n}\n\n.wf-calendar-next > div { display: grid; gap: 2px; }\n.wf-calendar-next > div + div { justify-items: end; margin-inline-start: auto; }\n.wf-calendar-next span, .wf-calendar-next small { color: var(--muted); font-size: 11px; line-height: 1.5; }\n.wf-calendar-next strong { color: var(--cal-gold); font: 600 16px/1.5 var(--serif); }\n.wf-calendar-next .quiet-link { min-height: 29px; }\n\n.wf-calendar-pending { padding: 10px 14px; color: var(--muted); font-size: 13px; }\n.wf-calendar-pending summary { cursor: pointer; }\n.wf-calendar-pending .wf-line:last-child { padding-bottom: 0; }\n\n@media (max-width: 820px) {\n  .wf-schedule { grid-template-columns: minmax(0, 1fr); gap: 14px; }\n  .wf-calendar-rail { gap: 11px; }\n  .wf-month-grid {\n    display: grid;\n    grid-auto-rows: 1fr;\n    row-gap: 1px;\n    background: var(--line-soft);\n  }\n  .wf-calendar-row { background: var(--cal-panel); }\n  .wf-calendar-row + .wf-calendar-row { border-top: 0; }\n  #wf-dialog .wf-month-grid .wf-day, .wf-calendar-blank { padding-block: 3px; gap: 1px; }\n  #wf-dialog .wf-month-grid .wf-day { position: relative; }\n  #wf-dialog .wf-month-grid .wf-day-number { width: 24px; height: 24px; margin-bottom: 0; font-size: 14px; }\n  .wf-calendar-entry { padding-block: 0; font-size: 11px; line-height: 1.25; }\n  .wf-calendar-more { margin-block-start: auto; }\n}\n\n@media (375px <= width <= 820px) {\n  .wf-calendar-more[data-count] {\n    position: absolute;\n    inset-block-start: 1px;\n    inset-inline-end: 1px;\n    margin: 0;\n    padding: 0;\n    font-size: 8.5px;\n    line-height: 1;\n  }\n  .wf-calendar-more[data-count] > span { display: none; }\n  .wf-calendar-more[data-count]::before { content: \"+\" attr(data-count); }\n}\n\n@media (max-width: 530px) {\n  #wf-dialog.wf-calendar-dialog { max-width: calc(100vw - 14px); border-radius: 12px; }\n  :host #wf-dialog.wf-calendar-dialog .dialog-header { padding: 12px 13px; }\n  :host #wf-dialog.wf-calendar-dialog .dialog-header::after { width: 215px; height: 215px; inset: auto -20px -91px auto; }\n  #wf-dialog.wf-calendar-dialog .dialog-body { padding: 10px; scrollbar-gutter: auto; }\n  #wf-dialog .wf-calendar-heading { gap: 10px; }\n  #wf-dialog .wf-calendar-heading h2 { font-size: 25px; }\n  #wf-dialog .wf-calendar-heading .eyebrow { font-size: 10px; }\n  .wf-calendar-seal { width: 41px; height: 41px; border-radius: 10px 10px 10px 4px; }\n  .wf-calendar-seal i { width: 19px; }\n  .wf-calendar-seal i::before, .wf-calendar-seal i::after { inset: 4px -3px; }\n  .wf-calendar-context { border-radius: 8px; }\n  .wf-calendar-context > div { padding: 7px 8px; }\n  .wf-calendar-context dt { gap: 4px; font-size: 10px; }\n  .wf-calendar-context dt svg { width: 12px; height: 12px; }\n  .wf-calendar-context dd strong { font-size: 12px; }\n  .wf-calendar-context dd small { font-size: 10.5px; }\n  .wf-schedule { gap: 10px; }\n  .wf-calendar-nav { min-height: 53px; margin-bottom: 6px; }\n  .wf-calendar-month-meta { font-size: 10px; }\n  .wf-calendar-month-label b { font-size: 40px; }\n  .wf-calendar-controls { gap: 6px; }\n  .wf-calendar-controls .btn, .wf-calendar-day-head .btn { padding-inline: 8px; }\n  .wf-calendar-arrow { width: 36px; }\n  .wf-calendar-board { border-radius: 8px; }\n  .wf-calendar-week span { padding: 5px 0; }\n  #wf-dialog .wf-month-grid .wf-day, .wf-calendar-blank { min-height: 64px; padding-inline: 2px; }\n  #wf-dialog .wf-month-grid .wf-day-number { width: 22px; height: 22px; font-size: 13px; }\n  .wf-calendar-entry { position: relative; display: block; padding-inline: 1px; }\n  .wf-calendar-entry > span { text-indent: 5px; }\n  .wf-calendar-entry::before { position: absolute; inset-inline-start: 2px; inset-block-start: 1px; width: 3px; height: 3px; }\n  .wf-calendar-more { padding-inline: 1px; font-size: 9px; }\n  .wf-calendar-legend { padding-top: 7px; }\n  .wf-calendar-day-panel { padding: 12px 12px 3px; }\n  #wf-dialog .wf-calendar-day-head h3 { font-size: 23px; }\n}\n\n@media (max-width: 360px) {\n  .wf-calendar-entry { font-size: 10.5px; }\n}\n.puppet-entry {\n  display: grid;\n  grid-template-columns: auto minmax(0,1fr) auto;\n  align-items: center;\n  gap: 12px 16px;\n  margin: 0 0 21px;\n  padding: 17px 20px;\n  border: 1px solid var(--wf-border-gold);\n  border-radius: 9px;\n  background: linear-gradient(115deg,color-mix(in srgb,var(--gold) 10%,transparent),transparent 55%),var(--surface-raised);\n}\n.puppet-entry h3 { margin: 0; font: 600 23px/1.4 var(--serif); color: var(--ink); }\n.puppet-entry p { margin: 2px 0 0; color: var(--muted); font-size: 13px; }\n.puppet-entry-icon {\n  display: grid;\n  place-items: center;\n  width: 39px;\n  height: 43px;\n  border: 1px solid var(--wf-border-gold);\n  border-radius: 5px;\n  color: var(--gold);\n}\n.puppet-entry-icon svg { width: 20px; height: 20px; }\n.puppet-heading { display: flex; align-items: end; justify-content: space-between; gap: 12px; margin: 0 0 18px; }\n.puppet-heading [data-action=puppet-back] {\n  display: inline-flex;\n  flex-direction: row-reverse;\n  justify-content: flex-end;\n  padding: 0;\n  min-height: 31px;\n  color: var(--muted);\n}\n.puppet-heading [data-action=puppet-back] svg { transform: rotate(180deg); }\n.puppet-heading h2 {\n  margin: 4px 0 0;\n  font: 600 clamp(30px,4.1cqi,46px)/1.22 var(--serif);\n  letter-spacing: .045em;\n  color: var(--ink);\n}\n.puppet-heading h2:focus { outline: none; }\n.puppet-atelier,.puppet-tier {\n  border: 1px solid var(--wf-border-gold);\n  border-radius: 5px;\n  padding: 4px 9px;\n  color: var(--gold);\n  font-size: 12px;\n  white-space: nowrap;\n}\n.puppet-bench-grid { display: grid; grid-template-columns: minmax(0,1.48fr) minmax(245px,1fr); gap: 17px; align-items: start; }\n.puppet-config,.puppet-plan {\n  min-width: 0;\n  border: 1px solid var(--line);\n  border-radius: 10px;\n  background: var(--surface-raised);\n  padding: 16px 19px;\n}\n.puppet-config { display: grid; gap: 13px; }\n.puppet-config-section {\n  display: grid;\n  gap: 12px;\n  min-width: 0;\n  padding-top: 14px;\n  border-top: 1px solid var(--line);\n}\n.puppet-config-section:first-child { padding-top: 0; border-top: 0; }\n.puppet-config-section h3 {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n  margin: 0;\n  color: var(--gold);\n  font: 600 19px/1.35 var(--serif);\n}\n.puppet-config-section h3::after {\n  content: '';\n  width: 30px;\n  border-top: 1px solid var(--wf-border-gold);\n}\n.puppet-config-section .puppet-hint { margin: 0; }\n.puppet-readouts {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 4px 19px;\n  padding: 5px 9px;\n  border-radius: 4px;\n  background: var(--surface);\n  color: var(--muted);\n  font-size: 12px;\n}\n.puppet-readouts b { margin-inline-start: 3px; color: var(--ink); font-weight: 500; }\n.puppet-group { min-width: 0; margin: 0; padding: 0; border: 0; }\n.puppet-group legend,.puppet-fields label {\n  padding: 0;\n  margin: 0 0 6px;\n  font: 600 15px/1.45 var(--serif);\n  color: var(--ink);\n}\n.puppet-options { display: flex; flex-wrap: wrap; gap: 7px; }\n.puppet-option {\n  appearance: none;\n  display: flex;\n  flex: 1 1 0;\n  gap: 7px;\n  align-items: start;\n  min-width: 0;\n  min-height: 50px;\n  padding: 7px 9px;\n  border: 1px solid var(--line);\n  border-radius: 5px;\n  background: var(--surface);\n  color: var(--ink);\n  text-align: start;\n  font: inherit;\n  cursor: pointer;\n}\n.puppet-options.compact .puppet-option { align-items: center; min-height: 40px; }\n.puppet-option span:nth-child(2) { display: grid; gap: 1px; min-width: 0; }\n.puppet-option strong { font-size: 13px; line-height: 1.35; font-weight: 600; overflow-wrap: anywhere; }\n.puppet-option small { color: var(--muted); font-size: 11px; line-height: 1.36; overflow-wrap: anywhere; }\n.puppet-option:hover { border-color: var(--gold); }\n.puppet-option[aria-pressed=true] { border-color: var(--gold); background: color-mix(in srgb,var(--gold) 13%,var(--surface)); }\n.puppet-indicator {\n  flex: none;\n  width: 8px;\n  height: 8px;\n  margin: 4px 1px 0;\n  border: 1px solid var(--muted);\n  transform: rotate(45deg);\n  border-radius: 1px;\n}\n.puppet-options.compact .puppet-indicator { margin-top: 0; }\n.puppet-option[aria-pressed=true] .puppet-indicator {\n  border-color: var(--gold);\n  background: var(--gold);\n  box-shadow: inset 0 0 0 1px var(--surface);\n}\n.puppet-fields { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 9px 12px; }\n.puppet-personality { grid-template-columns: minmax(0,1fr); }\n.puppet-fields label { display: grid; align-content: start; gap: 6px; margin: 0; }\n.puppet-fields label:only-child { grid-column: 1/-1; }\n.puppet-fields small { color: var(--muted); font: 400 11px/1.4 var(--sans); }\n.puppet-fields :is(input,select,textarea) {\n  width: 100%;\n  min-height: 41px;\n  padding: 6px 10px;\n  border: 1px solid var(--line);\n  border-radius: 5px;\n  background: var(--surface);\n  color: var(--ink);\n  font: 400 14px/1.4 var(--sans);\n}\n.puppet-fields textarea { min-height: 64px; resize: vertical; }\n.puppet-fields :is(input,textarea)::placeholder { color: var(--muted); }\n.puppet-workbench :is(input,select,textarea,button):focus-visible { outline: 2px solid var(--gold); outline-offset: 2px; }\n.puppet-plan {\n  border-color: var(--wf-border-gold);\n  background: radial-gradient(ellipse at 98% 0%,color-mix(in srgb,var(--gold) 12%,transparent),transparent 58%),var(--surface-raised);\n}\n.puppet-plan-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }\n.puppet-plan-head p { margin: 0 0 2px; color: var(--muted); font-size: 12px; }\n.puppet-plan-head h3 { margin: 0; color: var(--ink); font: 600 24px/1.4 var(--serif); overflow-wrap: anywhere; }\n.puppet-spec { display: grid; gap: 4px; margin: 0; padding: 9px 0 10px; border-block: 1px solid var(--line); }\n.puppet-spec div { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; font-size: 13px; }\n.puppet-spec dt { color: var(--muted); flex: 0 0 auto; }\n.puppet-spec dd { margin: 0; text-align: end; white-space: pre-wrap; overflow-wrap: anywhere; }\n.puppet-materials { margin: 12px 0 10px; }\n.puppet-materials h4 { margin: 0 0 4px; color: var(--ink); font: 600 15px/1.45 var(--serif); }\n.puppet-materials .puppet-spec { padding-top: 0; border-top: 0; }\n.puppet-fees {\n  margin: 14px 0 10px;\n  padding: 10px 12px 9px;\n  border: 1px solid var(--wf-border-gold);\n  border-radius: 6px;\n  background: var(--surface);\n}\n.puppet-fee-head { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 2px 10px; }\n.puppet-fee-status { color: var(--gold); font-size: 12px; }\n.puppet-total { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; padding-top: 6px; }\n.puppet-total span { color: var(--muted); font-size: 13px; }\n.puppet-total strong { color: var(--gold); font: 600 17px/1.4 var(--sans); font-variant-numeric: lining-nums tabular-nums; }\n.puppet-wallet { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; font-size: 13px; }\n.puppet-wallet span { color: var(--muted); }\n.puppet-wallet strong { color: var(--ink); font-weight: 500; font-variant-numeric: lining-nums tabular-nums; }\n.puppet-budget-status,.puppet-fee-note,#wf-dialog .dialog-body :is(.puppet-budget-status,.puppet-fee-note) {\n  margin: 4px 0 0;\n  color: var(--muted);\n  font-size: 12px;\n}\n.puppet-shortfall,#wf-dialog .dialog-body .puppet-shortfall { color: var(--danger); }\n.puppet-quick-price { display: none; }\n.puppet-actions { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin: 4px 0 0; }\n.puppet-actions .btn { flex: 1 1 auto; min-height: 41px; white-space: nowrap; }\n.puppet-actions .quiet-link { font-size: 12px; white-space: nowrap; }\n.puppet-hint { margin: 8px 0 0; color: var(--gold); font-size: 12px; }\n.puppet-roster { margin-top: 20px; }\n.wf-owned-summary {\n  display: grid;\n  grid-template-columns: auto minmax(0,1fr) auto;\n  align-items: center;\n  gap: 10px;\n  width: 100%;\n  min-height: 68px;\n  padding: 10px 14px;\n  border: 1px solid var(--wf-border-gold);\n  border-radius: 8px;\n  background: var(--surface-raised);\n  color: var(--ink);\n  text-align: start;\n  cursor: pointer;\n}\n.wf-owned-summary:hover { border-color: var(--gold); }\n.wf-owned-summary:focus-visible { outline: 2px solid var(--gold); outline-offset: 2px; }\n.wf-owned-summary-icon, .wf-owned-summary-count { color: var(--gold); }\n.wf-owned-summary-icon svg { display: block; width: 18px; height: 18px; }\n.wf-owned-summary-copy { display: grid; gap: 2px; }\n.wf-owned-summary-copy strong { font: 600 17px/1.4 var(--serif); }\n.wf-owned-summary-copy small { color: var(--muted); font: 400 12px/1.45 var(--sans); overflow-wrap: anywhere; }\n.wf-owned-summary-count { display: flex; align-items: center; gap: 7px; font: 500 12px/1.4 var(--sans); white-space: nowrap; }\n.wf-owned-summary-count svg { width: 15px; height: 15px; }\n.wf-owned-puppets {\n  min-width: 0;\n  border: 1px solid var(--wf-border-gold);\n  border-radius: 8px;\n  background: var(--surface-raised);\n}\n.wf-owned-puppet-name {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 8px;\n  margin: 0;\n}\n.wf-owned-puppet-name > span {\n  flex: none;\n  color: var(--gold);\n  font: 500 12px/1.4 var(--sans);\n}\n.wf-owned-puppets ul { list-style: none; padding: 0; margin: 0; }\n.wf-owned-puppet { padding: 11px 16px 12px; overflow-wrap: anywhere; }\n.wf-owned-puppet + .wf-owned-puppet { border-top: 1px solid var(--line); }\n.wf-owned-puppet-name strong { color: var(--ink); font: 600 16px/1.45 var(--serif); }\n.wf-owned-puppet p, .wf-puppet-empty { margin: 4px 0 0; color: var(--muted); font: 400 12px/1.55 var(--sans); }\n.wf-owned-puppet p.wf-puppet-progress { color: var(--gold); }\n.wf-puppet-empty { margin: 0; padding: 14px 16px 16px; }\n.wf-owned-puppet-actions { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 9px; }\n.wf-owned-puppet-actions .btn { min-height: 38px; padding-inline: 10px; }\n.wf-puppet-upgrade-form { grid-template-columns: minmax(0,1fr); }\n@container (max-width: 760px) {\n  .puppet-bench-grid { grid-template-columns: minmax(0,1fr); gap: 13px; }\n  .puppet-heading { margin-bottom: 12px; }\n  .puppet-heading h2 { font-size: 30px; }\n  .puppet-config,.puppet-plan { padding: 13px; }\n  .puppet-quick-price {\n    position: sticky;\n    top: 0;\n    z-index: 2;\n    display: grid;\n    grid-template-columns: repeat(2,minmax(0,1fr));\n    align-items: start;\n    gap: 10px;\n    margin: 0 0 12px;\n    padding: 7px 11px;\n    border: 1px solid var(--wf-border-gold);\n    border-radius: 7px;\n    background: var(--surface-raised);\n  }\n  .puppet-quick-price > div { display: grid; gap: 0; }\n  .puppet-quick-price > div + div { padding-left: 10px; border-left: 1px solid var(--line); }\n  .puppet-quick-price :is(span,small) { color: var(--muted); font: 400 11px/1.4 var(--sans); overflow-wrap: anywhere; }\n  .puppet-quick-price strong { color: var(--gold); font: 600 15px/1.45 var(--sans); font-variant-numeric: tabular-nums; }\n  .puppet-quick-price .puppet-shortfall { color: var(--danger); }\n}\n@container (max-width: 405px) {\n  .puppet-config { gap: 10px; }\n  .puppet-config-section { gap: 9px; padding-top: 11px; }\n  .puppet-options { gap: 5px; }\n  .puppet-options:has(> :nth-child(4)) .puppet-option { flex: 0 1 calc((100% - 5px) / 2); }\n  .puppet-option { gap: 4px; padding: 7px 6px; }\n  .puppet-option strong { font-size: 12px; }\n  .puppet-option small { font-size: 10px; }\n  .puppet-entry { grid-template-columns: 33px minmax(0,1fr); padding: 13px 14px; }\n  .puppet-entry-icon { width: 33px; height: 37px; }\n  .puppet-entry .btn { grid-column: 2; justify-self: start; }\n}\n*, *::after,*::before {box-sizing:border-box}\nbutton,input,textarea,select {font:inherit;color:inherit}\nbutton {border:0;background:none;cursor:pointer;touch-action:manipulation}\nbutton,summary,input,textarea,select { -webkit-tap-highlight-color:transparent }\nbutton:disabled{cursor:default;opacity:.43}\nbutton:focus-visible,summary:focus-visible,a:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible,.page:focus-visible,.city-image-scroll:focus-visible {\n  outline:2px solid var(--jade);outline-offset:-3px\n}\nbutton,summary {transition:background-color .15s,color .15s,border-color .15s}\nsvg{display:inline-block;width:19px;height:19px;flex:none;vertical-align:middle}\nh1,h2,h3,h4,p,dl,dd,ul,ol{margin:0}\nh1,h2,h3,h4 {font-family:var(--serif);font-weight:600;line-height:1.42}\n.device,dialog {overflow-wrap:anywhere}\n.device {position:relative;display:flex;flex-direction:column;width:100%;max-width:1440px;margin:auto;\n  height:clamp(545px,89vh,920px); height:clamp(545px,89svh,920px);overflow:hidden;\n  border:1px solid var(--edge);border-radius:14px;background:var(--paper);\n  box-shadow:0 16px 44px var(--shade),0 0 0 3px color-mix(in srgb,var(--edge) 13%,transparent);\n}\n.device.is-folded {height:auto}\n.masthead {isolation:isolate;position:relative;display:flex;align-items:center;flex:none;gap:16px;min-height:74px;padding:10px 23px;\n  background:linear-gradient(104deg,color-mix(in srgb,var(--gold) 6%,var(--surface)) 0%,var(--surface) 42%,var(--deep) 100%);border-bottom:1px solid var(--rule)}\n.masthead::after {position:absolute;content:\"\";z-index:-1;inset:0 auto 0 0;width:47%;opacity:.34;pointer-events:none;\n  background:repeating-radial-gradient(ellipse 380px 220px at 80px 175px,transparent 0 28px,color-mix(in srgb,var(--gold) 23%,transparent) 29px,transparent 30px 47px);\n  mask-image:linear-gradient(to right,#000,transparent)}\n.instrument-brand {display:flex;align-items:center;gap:12px;margin-right:auto;flex:none}\n.instrument-sigil {width:46px;height:46px;color:var(--gold);filter:drop-shadow(0 0 8px color-mix(in srgb,var(--gold) 20%,transparent))}\n.instrument-brand h1 {font-size:24px;line-height:1.25;letter-spacing:.14em;color:var(--ink);white-space:nowrap}\n.instrument-brand p {color:var(--gold);font:11px/1.5 var(--serif);letter-spacing:.37em;margin-top:3px}\n.instrument-world {min-width:0;display:grid;justify-items:end;line-height:1.45}\n.instrument-world strong {display:flex;align-items:center;gap:5px;font-size:12px;font-weight:600}\n.instrument-world strong svg {width:13px;height:13px;color:var(--gold)}\n.instrument-world strong,.instrument-world small{min-width:0;max-width:34cqi}.instrument-world strong span,.instrument-world small,.hero-place span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.instrument-world small {font-size:11px;color:var(--muted);font-variant-numeric:tabular-nums}\n.instrument-tools {display:flex;align-items:center;gap:5px;flex:none}\n.icon-btn,.instrument-tool {display:inline-grid;place-items:center;background:transparent;border:1px solid transparent;border-radius:6px;width:36px;height:36px;padding:0;color:var(--ink)}\n.icon-btn:is(:hover,:focus-visible) {background:var(--surface-raised);border-color:var(--rule);color:var(--gold)}\n.instrument-update {display:grid;grid-template-columns:auto 1fr;align-content:center;align-items:center;column-gap:7px;min-height:39px;padding:4px 12px;border:1px solid var(--line);border-radius:5px;margin-right:6px;text-align:left;line-height:1.35;background:var(--deep)}\n.instrument-update i,.event-tag i {width:6px;height:6px;border-radius:50%;background:var(--jade);box-shadow:0 0 7px color-mix(in srgb,var(--jade) 42%,transparent)}\n.instrument-update i {grid-row:span 2}.instrument-update.pending i{background:var(--gold)}.instrument-update.error i{background:var(--danger)}\n.instrument-update span {font-size:10px;color:var(--muted)}.instrument-update strong{font-weight:500;font-size:11px;color:var(--ink)}\n.instrument-update:is(:hover,:focus-visible) {border-color:var(--gold)}\n.instrument-frame {display:grid;grid-template-columns:74px minmax(0,1fr);flex:1;min-height:0}\n.nav {display:flex;flex-direction:column;align-items:stretch;padding:16px 6px;gap:5px;border-inline-end:1px solid var(--rule);background:var(--deep)}\n.nav button{position:relative;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:6px;padding:9px 0;min-height:55px;color:var(--muted);font:13px/1.2 var(--serif);letter-spacing:.09em}\n.nav svg{width:21px;height:21px}.nav button:hover {color:var(--gold)}\n.nav button[aria-current=\"page\"]{color:var(--gold);background:linear-gradient(90deg,color-mix(in srgb,var(--gold) 16%,transparent),color-mix(in srgb,var(--gold) 4%,transparent));border-radius:4px}\n.nav button[aria-current=\"page\"]::before{content:\"\";position:absolute;inset:10px auto 10px -6px;width:2px;background:var(--gold);box-shadow:0 0 8px color-mix(in srgb,var(--gold) 45%,transparent)}\n.page{min-width:0;min-height:0;overflow:auto;padding:clamp(17px,2.1cqi,32px);scrollbar-width:thin;scrollbar-color:var(--line) transparent;scroll-padding:16px}\n.page > * + * {margin-top:18px}\n.instrument-register {border:1px solid var(--edge);border-radius:7px;overflow:hidden;box-shadow:0 6px 18px var(--shade)}\n.instrument-hero {position:relative;isolation:isolate;min-height:clamp(210px,21cqi,292px);display:flex;align-items:center;padding:24px clamp(21px,3.4cqi,52px);color:#fff5da;background:#10252b}\n.instrument-hero::before,.instrument-hero::after{content:\"\";position:absolute;inset:0;z-index:-1;pointer-events:none}\n.instrument-hero::before {background-image:var(--instrument-art);background-size:cover;background-position:65% 52%}\n.instrument-hero::after {background:linear-gradient(90deg,#07191eed 0%,#0a2329b8 23%,#0b262a38 46%,transparent 69%),linear-gradient(0deg,#07171b8c,transparent 26%)}\n.instrument-hero-copy {max-width:65%;min-width:0}\n.hero-date{display:none}\n.hero-context {display:flex;align-items:center;gap:9px;flex-wrap:wrap;color:#f1d499;font-size:12px;letter-spacing:.12em}\n.hero-context i{height:1px;width:30px;background:linear-gradient(90deg,#a5834b,#f3d494);position:relative}\n.hero-context i::after{content:\"\";position:absolute;width:5px;height:5px;background:#e7c784;right:0;top:-2px;transform:rotate(45deg)}\n.hero-context span {color:#c4b68e}\n.instrument-hero h2 {font-size:clamp(41px,5.4cqi,76px);font-weight:500;line-height:1.18;letter-spacing:.045em;margin:12px 0 7px;color:#ffefd0;text-shadow:0 2px 12px #031317b3}\n.instrument-hero h2 strong {font-weight:500}.instrument-hero h2 span {display:inline-block;font-size:.49em;margin-inline-start:.45em;font-weight:400;letter-spacing:.14em;color:#eddfbf}\n.instrument-hero h2{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}\n.hero-place {display:flex;align-items:center;gap:6px;color:#d4ded5;font-size:12px;line-height:1.6}.hero-place svg{width:14px;height:14px;color:#dcc590}\n.hero-actions {display:flex;gap:7px;flex-wrap:wrap;margin-top:16px}\n.hero-actions .quiet-link,.hero-atlas {border:1px solid #bfaa7294;background:#0c2023aa;color:#fae9be;border-radius:3px;min-height:34px;padding:6px 12px;font-size:12px}\n.hero-actions .quiet-link:hover,.hero-atlas:hover{background:#243b3a;color:#fff1c7;border-color:#dfc38b}\n.hero-atlas {position:absolute;inset:auto 14px 13px auto;display:inline-flex;align-items:center;gap:7px;backdrop-filter:blur(9px)}\n.hero-atlas svg{width:13px;height:13px}.hero-atlas svg:last-child{transform:rotate(-38deg)}\n.instrument-stats {display:grid;grid-template-columns:1.15fr .85fr .85fr 1.15fr;align-items:center;background:linear-gradient(100deg,var(--surface-raised),var(--surface));border-top:1px solid var(--rule);padding:11px 2.5%}\n.instrument-stats>div{min-width:0;padding:0 15%;border-inline-start:1px solid var(--line)}.instrument-stats>div:first-child{border:0;padding-inline-start:6%}\n.instrument-stats dt{color:var(--muted);font-size:11px;letter-spacing:.12em}.instrument-stats dd {font:500 25px/1.24 var(--numbers);color:var(--ink);margin-top:2px}\n.instrument-stats .credit dd{color:var(--gold)}.instrument-stats .mentor dd {font:600 17px/1.5 var(--serif)}\n.instrument-stats dd small{font:11px/1 var(--numbers);color:var(--faint)}\n.instrument-stats progress{display:block;appearance:none;width:100%;max-width:105px;height:3px;margin:3px 0 0;border:0;background:var(--line);color:var(--gold);border-radius:3px;overflow:hidden}\n.instrument-stats progress::-webkit-progress-bar{background:var(--line)}.instrument-stats progress::-webkit-progress-value{background:var(--gold)}.instrument-stats .spirit progress::-webkit-progress-value{background:var(--jade)}\n.instrument-stats progress::-moz-progress-bar{background:var(--gold)}.instrument-stats .spirit progress::-moz-progress-bar{background:var(--jade)}\n.instrument-duet {display:grid;grid-template-columns:minmax(0,1.28fr) minmax(0,1fr);gap:clamp(14px,1.8cqi,28px);align-items:start}\n.instrument-heading,.section-title,.xp-heading,.wf-receipt-head,.wf-live-board-head {display:flex;align-items:center;gap:10px;justify-content:space-between;min-width:0;margin-bottom:11px}\n.instrument-heading{position:relative;min-height:27px}\n.instrument-heading h3,.section-title h3 {display:flex;align-items:center;gap:9px;font:600 21px/1.45 var(--serif);letter-spacing:.05em}\n.instrument-heading h3::before{content:\"\";display:inline-block;width:7px;height:7px;border:1px solid var(--gold);transform:rotate(45deg);box-shadow:inset 0 0 0 1px var(--paper);background:color-mix(in srgb,var(--gold) 45%,transparent)}\n.instrument-count,.instrument-heading>.quiet-link{font-size:11px;color:var(--muted)}.instrument-heading>.quiet-link{min-height:28px}\n.instrument-event,.instrument-agenda,.instrument-study,.instrument-affairs,.yan-card,.instrument-other-event {\n  position:relative;border:1px solid var(--line);border-radius:6px;background:var(--surface);padding:17px 20px}\n.instrument-event {isolation:isolate;display:grid;grid-template-columns:56px minmax(0,1fr);gap:11px 16px;align-items:center;overflow:hidden;border-color:var(--rule);\n  background:linear-gradient(106deg,color-mix(in srgb,var(--jade) 10%,var(--surface)),var(--surface) 70%)}\n.instrument-event::after{content:\"\";position:absolute;z-index:-1;inset:0 0 0 44%;opacity:.38;pointer-events:none;\n  background:repeating-radial-gradient(circle at 100% 86%,transparent 0 18px,color-mix(in srgb,var(--gold) 26%,transparent) 19px,transparent 20px 34px);mask-image:linear-gradient(95deg,transparent,#000)}\n.event-rune {position:relative;display:grid;place-items:center;aspect-ratio:1;border:1px solid var(--rule);border-radius:50%;color:var(--gold);\n  background:repeating-conic-gradient(from 0deg,transparent 0deg 13deg,color-mix(in srgb,var(--gold) 42%,transparent) 14deg 15deg);box-shadow:0 0 15px color-mix(in srgb,var(--gold) 7%,transparent)}\n.event-rune::before{content:\"\";position:absolute;inset:4px;border:1px solid var(--rule);background:var(--surface);border-radius:50%}\n.event-rune span{z-index:1;font:500 26px/1 var(--serif)}.event-tag{display:flex;align-items:center;gap:7px;color:var(--jade);font-size:11px}\n.event-engraving {position:absolute;z-index:-1;inset:50% 7% auto auto;transform:translateY(-50%) rotate(-9deg);display:grid;place-items:center;width:76px;height:76px;border:1px solid var(--gold);outline:1px dashed var(--gold);outline-offset:4px;border-radius:50%;color:var(--gold);opacity:.14;pointer-events:none}\n.event-engraving svg{width:48px;height:48px;stroke-width:.85}\n.event-tag i{width:5px;height:5px}.event-body h4{font-size:22px;margin:3px 0}.event-body p,.instrument-other-event p,.empty-event p{font-size:12px;color:var(--muted)}\n.event-actions{grid-column:2;display:flex;align-items:center;flex-wrap:wrap;gap:9px}\n.instrument-other-event {display:flex;align-items:center;gap:11px;margin-top:7px;padding:10px 15px}.mini-mon svg{color:var(--gold);width:17px;height:17px}\n.instrument-other-event h4 {font-size:15px}.instrument-other-event>.quiet-link{margin-inline-start:auto;flex:none}\n.empty-event>svg{width:32px;height:32px;color:var(--gold);justify-self:center}\n.instrument-agenda {padding:0 18px 10px}\n.agenda-date{display:flex;align-items:center;gap:8px;padding:13px 0 9px;border-bottom:1px solid var(--line-soft);color:var(--gold)}\n.agenda-date svg{width:16px;height:16px}.agenda-date strong{font:600 17px/1.4 var(--serif)}.agenda-date span {margin-inline-start:auto;color:var(--faint);font-size:11px}\n.instrument-agenda ol{list-style:none;margin:0;padding:0}.instrument-agenda li{display:grid;grid-template-columns:45px minmax(0,1fr);gap:9px;align-items:baseline;padding:9px 0 6px}\n.instrument-agenda li+li{border-top:1px solid var(--line-soft)}.instrument-agenda time{font:500 12px/1.5 var(--numbers),var(--sans);color:var(--gold)}\n.instrument-agenda strong,.instrument-affairs strong{font-weight:600}.instrument-agenda li strong {font-size:13px}\n.instrument-agenda small,.instrument-affairs small{display:block;font-size:11px;color:var(--muted)}.instrument-agenda>p,.instrument-affairs>p{padding:13px 0;color:var(--muted)}\n.instrument-affairs{padding:0 15px}.instrument-affairs>button{display:flex;align-items:center;gap:11px;text-align:start;padding:11px 0;width:100%}\n.instrument-affairs>button+button{border-top:1px solid var(--line-soft)}.instrument-affairs>button>span{color:var(--gold);font-size:11px}.instrument-affairs>button>svg{margin-inline-start:auto;width:14px;color:var(--faint)}\n.yan-card{position:relative;isolation:isolate;overflow:hidden;min-height:167px;\n  background-image:linear-gradient(90deg,#12232c 9%,#152831ed 36%,#12252c00 79%),var(--wf-yan-portrait);background-position:center,100% 25%;background-size:cover,59% auto;background-repeat:no-repeat;background-color:#152730;color:#f3ebdf}\n.yan-body,.yan-footer{position:relative;z-index:1}.yan-header{display:flex;align-items:center;gap:9px}.yan-seal {color:#ecd7ae;font:13px/1 var(--serif);padding:4px;border:1px solid #b4a17899;border-radius:2px}\n.yan-header h3{font:600 24px/1.35 var(--serif);letter-spacing:.06em}.yan-header h3 span{margin-left:8px;font:11px var(--sans);color:#d0d8ce;letter-spacing:.03em}\n.yan-stage{margin-top:6px;color:#d4ded2;font-size:13px}.yan-affinity{display:flex;gap:8px;align-items:center;font-size:12px}\n.yan-affinity dt{color:#cad1c9}.yan-affinity dd{color:#f0d19a;font:600 18px var(--numbers),var(--sans)}\n.yan-milestones{display:flex;gap:8px;list-style:none;padding:0;margin-top:5px;font-size:11px;color:#e1ddcb}.yan-milestones span{padding-right:2px;color:#d7bd89}\n.yan-footer{display:flex;align-items:center;gap:13px;margin-top:6px;color:#ddc799;font-size:11px}.yan-footer .quiet-link{color:#f2dab0}\n.instrument-study{padding:14px 18px}.study-kind,.small-label,.eyebrow {font-size:11px;color:var(--gold);letter-spacing:.1em}\n.wf-study-content h4{font-size:18px;margin-top:3px}.wf-study-content p,.wf-practice p,.wf-study-detail p{color:var(--muted);font-size:13px}\n.wf-practice{margin-top:10px;padding-top:10px;border-top:1px solid var(--line-soft)}.wf-practice>p{font-size:11px;margin-top:7px}\n.wf-more{margin-top:6px}.wf-more summary{color:var(--muted);font-size:12px}.wf-more summary svg{width:12px;height:12px}\n.btn,.wf-live-btn,.chip,.quiet-link,.wf-live-filters button,.wf-live-tabs button{display:inline-flex;align-items:center;justify-content:center;gap:7px;border-radius:4px;min-height:33px}\n.btn,.wf-live-btn{font-size:12px;padding:6px 13px;border:1px solid var(--rule);background:var(--surface-raised);color:var(--ink);line-height:1.5}\n.btn:not(.secondary),.wf-live-btn.primary{color:#30291c;background:linear-gradient(115deg,#e9d3a4,#cfaf76);border-color:#c4a16c;font-weight:600}\n.quiet-link{font-size:12px;color:var(--gold);padding:3px 2px;text-align:start}.quiet-link svg {width:14px;height:14px}\n.btn:enabled:hover,.wf-live-btn:enabled:hover,.chip:enabled:hover{border-color:var(--gold);filter:brightness(1.09)}.quiet-link:hover{text-decoration:underline;text-underline-offset:4px}\n.study-actions,.dialog-actions,.xp-actions{display:flex;flex-wrap:wrap;align-items:center;gap:9px}\n.page-intro,.wf-atlas-heading,.puppet-heading{position:relative;isolation:isolate;overflow:hidden;display:flex;align-items:center;justify-content:space-between;gap:16px;\n  padding:20px clamp(16px,2cqi,32px);border:1px solid var(--rule);border-radius:6px;\n  background:linear-gradient(95deg,var(--surface-raised),var(--surface));}\n.page-intro::after,.wf-atlas-heading::after,.puppet-heading::after {content:\"\";position:absolute;inset:0 0 0 49%;z-index:-1;opacity:.25;pointer-events:none;\n  background:repeating-radial-gradient(ellipse 140px 90px at 80% 120%,transparent 0 11px,var(--rule) 12px,transparent 13px 24px);mask-image:linear-gradient(90deg,transparent,#000)}\n.page-intro h2,.wf-atlas-heading h2,.puppet-heading h2 {font:500 clamp(25px,3.2cqi,42px)/1.4 var(--serif);letter-spacing:.07em}\n.court-sigil {position:absolute;z-index:-1;inset:50% 31% auto auto;transform:translateY(-50%) rotate(-8deg);display:grid;place-items:center;width:82px;height:82px;border-radius:50%;border:1px solid currentColor;outline:1px dashed currentColor;outline-offset:5px;color:var(--gold);opacity:.22}\n.court-sigil::before{content:\"\";position:absolute;inset:7px;border:1px solid currentColor;transform:rotate(45deg)}\n.court-sigil svg{width:40px;height:40px;stroke-width:1}.page[data-panel=library] .court-sigil{color:var(--jade)}.page[data-panel=workshop] .court-sigil{border-style:dashed}\n.instrument-sigil circle{transform-origin:center;transition:transform .8s}.instrument-brand:hover .instrument-sigil circle{transform:scale(1.12)}\n.instrument-hero-copy{animation:instrument-unfold .45s ease-out both}@keyframes instrument-unfold{from{opacity:.82;transform:translateY(4px)}to{opacity:1;transform:translateY(0)}}\n.page-subtitle,.wf-atlas-location{color:var(--muted);font-size:13px}.wf-atlas-location span{margin-right:7px}\n.section-title svg,.wf-live-board-head svg{width:18px;color:var(--gold)}.section-title small{font-size:12px;color:var(--muted)}\n.panel,.wf-study-path,.wf-live-task,.wf-live-account,.wf-pending-summary,.wf-pending-records {border:1px solid var(--line);border-radius:5px;background:var(--surface);padding:17px 19px}\n.panel h3,.wf-live-task h4,.wf-pending h3 {font-size:20px}.panel p,.wf-live-task p,.panel-meta,.wf-pending p{font-size:13px;color:var(--muted);margin:5px 0}\n.panel p+button,.panel-meta+button,.wf-pending p+button{margin-top:7px}\n.two-col,.catalog,.wf-path-grid,.wf-pending-columns {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}\n.catalog:empty {display:none}.wf-path-grid{grid-template-columns:repeat(3,minmax(0,1fr))}\n.course-row {display:grid;grid-template-columns:minmax(70px,auto) 1fr auto;align-items:center;gap:15px}\n.course-date {font:600 20px var(--serif);color:var(--gold)}.course-date small,.wf-study-path small {display:block;font:12px/1.6 var(--sans);color:var(--muted);margin-top:3px}\n.wf-study-path{padding:0}.wf-study-path summary{padding:13px 15px}.wf-study-path summary span{display:inline}.wf-study-path strong{font:600 18px var(--serif)}\n.wf-study-detail{padding:4px 15px 13px;border-top:1px solid var(--line-soft)}.wf-study-detail .quiet-link{margin-inline-end:9px}\nsummary{cursor:pointer;color:var(--ink)}summary::marker{color:var(--gold)}\n.search-bar{display:flex;align-items:center;gap:10px;border:1px solid var(--line);border-radius:4px;background:var(--deep);color:var(--gold);padding:5px 12px}\n.search-bar input,.wf-form :is(input,textarea,select),.dialog-body>textarea {min-width:0;border-radius:4px;border:1px solid var(--line);background:var(--deep);color:var(--ink);padding:8px 10px}\n.search-bar input{border:0;flex:1;background:none}.search-bar input::placeholder{color:var(--faint)}\n\n/* 藏经阁目录。按单张书卡的可用宽度安排书封、提要与办理栏。 */\n#wf-book-results{grid-template-columns:repeat(auto-fill,minmax(min(100%,422px),1fr));gap:16px}\n#wf-book-results>.wf-empty{grid-column:1/-1}\n.panel.book-card{\n container:volume / inline-size;display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:1fr auto;\n padding:0;overflow:hidden;isolation:isolate;border-radius:7px;\n background-image:linear-gradient(115deg,color-mix(in srgb,var(--gold) 5%,transparent),transparent 56%)\n}\n.book-art{\n grid-area:1/1/3/2;display:grid;place-items:center;position:relative;isolation:isolate;overflow:hidden;\n width:clamp(116px,26cqi,162px);min-height:158px;\n background:radial-gradient(ellipse,color-mix(in srgb,var(--gold) 12%,transparent),transparent 72%)\n}\n.book-art::before{\n content:\"\";position:absolute;z-index:-1;width:86%;aspect-ratio:1;border-radius:50%;\n border:1px solid var(--rule);outline:1px dashed var(--rule);outline-offset:5px;opacity:.65;\n background:repeating-conic-gradient(var(--gold) 0 .6deg,transparent .6deg 6deg);\n mask-image:radial-gradient(circle,transparent 61%,#000 62% 65%,#0007 66%)\n}\n.book-art .fp-book{width:clamp(70px,16cqi,88px);height:clamp(96px,21cqi,118px);margin:-6px 3px 0 0}\n.book-art .fp-book span{font-size:13px;padding:6px 4px}\n.book-copy,.book-footer{grid-column:2;min-width:0;margin-inline:4px clamp(15px,4cqi,23px);overflow-wrap:anywhere}\n.book-copy{align-self:center;padding:16px 0 13px}\n.book-meta,.book-footer{display:flex;align-items:center;justify-content:space-between;gap:5px 10px}\n.book-meta{font:12px/1.5 var(--sans);letter-spacing:.05em;color:var(--gold)}\n.book-meta small{flex:none;color:var(--muted);font-size:12px}\n.book-copy h3{margin-top:4px;font-size:clamp(19px,4.4cqi,23px);letter-spacing:.045em;line-height:1.4}\n.book-copy p{margin:5px 0 0;line-height:1.65;font-size:14px}\n.book-footer{position:relative;grid-row:2;flex-wrap:wrap;padding:11px 0 13px;border-top:1px solid var(--rule)}\n.book-footer::before{content:\"\";position:absolute;top:-3px;left:1px;width:5px;height:5px;transform:rotate(45deg);background:var(--gold2)}\n.book-footer span{color:var(--gold);font:600 14px/1.5 var(--numbers);font-variant-numeric:lining-nums tabular-nums}\n.book-footer .btn{flex:none;margin-inline-start:auto;min-height:36px;font:500 13px/1.4 var(--sans);color:var(--gold);letter-spacing:.04em;border-color:var(--rule);background:color-mix(in srgb,var(--gold) 7%,var(--surface))}\n.book-footer .btn:enabled:hover,.book-footer .btn:focus-visible{border-color:var(--gold);background:color-mix(in srgb,var(--gold) 14%,var(--surface))}\n@container volume (max-width:375px){\n .book-art{grid-row:1;width:clamp(83px,29cqi,103px);min-height:118px}\n .book-art .fp-book{width:clamp(53px,18cqi,65px);height:clamp(76px,24cqi,88px);padding:6px}\n .book-art .fp-book span{font-size:11px;padding:4px 3px}\n .book-copy{margin-inline:4px 14px;padding-block:14px}\n .book-copy p{font-size:13px}\n .book-footer{grid-column:1/-1;margin-inline:14px;padding-block:10px 12px}\n .book-footer .btn{min-height:40px}\n}\n@container volume (max-width:252px){\n .book-meta{flex-wrap:wrap}\n .book-copy h3{font-size:17px}\n .book-footer{margin-inline:10px;gap:5px}\n .book-footer .btn{padding-inline:8px}\n}\n.wf-line,.wf-summary-total,.wf-live-account,.wf-live-task-top,.wf-live-task-bottom,.wf-live-board-head,.wf-live-reward-banner {display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px}\n.wf-line,.wf-summary-total {border-bottom:1px solid var(--line-soft);padding:10px 0}.wf-summary-total strong,.balance,.reward{color:var(--gold);font-variant-numeric:tabular-nums}\n.wf-live-account{justify-content:flex-start}.wf-live-account>div{display:flex;gap:6px;align-items:baseline}.wf-live-account>.balance{margin-inline-start:auto}.balance strong{font:600 21px var(--numbers)}\n.wf-live-task-list,.wf-pending,.wf-use-steps,.wf-live-timeline {display:grid;gap:10px}\n.tabs,.wf-live-tabs,.wf-live-filters{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}\n.chip,.wf-live-tabs button,.wf-live-filters button{padding:5px 12px;border:1px solid var(--line);font-size:12px;color:var(--muted);background:var(--deep)}\n.chip.active,.wf-live-tabs button.active,.wf-live-filters button.active,.chip[aria-selected=true],.wf-live-tabs [aria-pressed=true],.wf-live-filters [aria-pressed=true]{color:var(--gold);border-color:var(--edge);background:var(--surface-raised)}\n.wf-live-task-kicker,.wf-live-eyebrow,.wf-live-task-meta,.wf-live-quiet-note{font-size:12px;color:var(--muted)}\n.wf-live-task-meta,.wf-live-task-bottom{border-top:1px solid var(--line-soft);padding-top:8px;margin-top:8px}\n.wf-status,.xp-pill{display:inline-block;border:1px solid var(--rule);border-radius:4px;padding:2px 7px;color:var(--gold);font:11px/1.5 var(--sans)}\n.ledger{width:100%;border-collapse:collapse;font-size:13px}.ledger th,.ledger td{text-align:start;padding:9px 7px;border-bottom:1px solid var(--line-soft)}\n.ledger th{color:var(--gold);font-weight:500}.wf-pending-columns{margin-top:3px}.wf-pending-facts{display:flex;flex-wrap:wrap;gap:16px;margin:10px 0}.wf-pending-facts dt{color:var(--muted);font-size:12px}\n.wf-pending-records ul,.yan-history,.wf-live-timeline,.wf-use-steps{padding-inline-start:20px}.yan-history li,.wf-live-timeline li{padding:3px 0}\n.wf-local-feedback,.wf-feedback{font:13px/1.6 var(--sans);padding:8px 12px;color:var(--jade);border-inline-start:2px solid var(--jade);background:var(--surface-raised)}\n.wf-local-feedback.error,.wf-field-message{color:var(--danger)}.wf-draft-strip{flex:none;display:flex;align-items:center;justify-content:space-between;gap:9px;border-top:1px solid var(--rule);border-inline:0;font-size:12px}\n#wf-dialog{color:var(--ink);font:14px/1.65 var(--sans);padding:0;border:1px solid var(--edge);border-radius:9px;box-shadow:0 24px 120px #0008;background:var(--paper);width:min(570px,94vw);max-width:96vw;max-height:90dvh;overflow:hidden}\n#wf-dialog[open]{display:flex;flex-direction:column}#wf-dialog.wf-wide{width:min(850px,94vw)}\n#wf-dialog.wf-calendar-dialog{width:min(1180px,96vw);max-height:94dvh}\n#wf-dialog::backdrop{background:#02090db5;backdrop-filter:blur(4px)}\n.dialog-header,.city-dialog-head{display:flex;align-items:center;justify-content:space-between;gap:13px;flex:none;padding:15px 21px;background:linear-gradient(100deg,var(--surface-raised),var(--surface));border-bottom:1px solid var(--rule)}\n.dialog-header h2,.city-dialog-head h2{font:600 24px/1.45 var(--serif);color:var(--ink)}.dialog-body{padding:18px 22px;overflow:auto;min-height:0;scrollbar-width:thin;scrollbar-color:var(--line) transparent}\n.dialog-body>p,.dialog-note{color:var(--muted);margin:8px 0 12px}.dialog-section{padding-bottom:13px}.dialog-section+.dialog-section{border-top:1px solid var(--line-soft);padding-top:13px}\n.dialog-section h3{font-size:18px;margin-bottom:7px}.dialog-facts,.wf-nested-facts{display:grid;grid-template-columns:minmax(67px,.55fr) minmax(0,1.45fr);gap:6px 15px;margin:0}\n.dialog-facts dt,.wf-nested-facts dt,.wf-form-help {color:var(--muted)}.dialog-facts dd,.wf-nested-facts dd{margin:0}\n.dialog-actions{margin-top:13px}.wf-form {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}\n.sect-repair-original,.sect-repair-evidence li{display:grid;gap:4px;overflow-wrap:anywhere}\n.sect-repair-original{padding:10px 14px;background:var(--deep);border-inline-start:2px solid var(--gold)}\n.sect-repair-original small,.sect-repair-evidence small{color:var(--muted)}\n.sect-repair-evidence{list-style:none;display:grid;gap:8px;margin:12px 0;padding:0}\n.wf-form label{display:grid;gap:5px;align-content:start;color:var(--muted);font-size:12px}.wf-form .wide{grid-column:1/-1}.wf-form input[type=checkbox]{width:auto}\n.dialog-body>textarea{width:100%;min-height:95px}.wf-value-list{padding-inline-start:18px}\n#wf-dialog.city-dialog {width:min(1100px,95vw)}.wf-city-tools {flex:none}\n.wf-city-atlas{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:15px;align-items:start}\n.wf-atlas-visual,.wf-atlas-directory,.wf-city-news{border:1px solid var(--line);border-radius:6px;background:var(--surface);padding:13px}\n.wf-atlas-tabs{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:10px}.wf-atlas-tab,.wf-city-toggle,.wf-city-zoom{padding:6px 10px;min-height:32px;border:1px solid var(--line);color:var(--muted);font-size:12px;border-radius:3px}\n.wf-atlas-tab[aria-pressed=true],.wf-city-toggle[aria-pressed=true]{border-color:var(--edge);color:var(--gold)}\n.wf-atlas-image{position:relative;width:100%;display:block;padding:0}.wf-atlas-frame{display:block;aspect-ratio:16/10;overflow:hidden;background:var(--deep)}\n.wf-atlas-frame img {width:100%;height:100%;object-fit:cover;display:block}.wf-atlas-image--map img{object-fit:contain}\n.wf-atlas-open{position:absolute;inset:auto 8px 8px auto;background:#10222ae8;color:#f5e4ba;padding:4px 8px;font-size:11px;border-radius:3px}\n.wf-atlas-open svg{width:13px}.wf-atlas-directory h3{font-size:19px}.wf-atlas-directory ul,.wf-city-news ul{list-style:none;padding:0}\n.wf-atlas-directory ul{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 8px;margin-top:7px}.wf-atlas-place-link{display:flex;align-items:center;justify-content:space-between;width:100%;text-align:start;font-size:12px;color:var(--muted);padding:7px 3px;border-bottom:1px solid var(--line-soft)}.wf-atlas-place-link svg{width:12px}.wf-atlas-place-link[aria-current=location]{color:var(--jade)}\n.wf-city-news summary{display:flex;align-items:center;gap:7px}.wf-city-news summary small{margin-inline-start:auto;color:var(--muted)}\n.wf-city-news li{padding-top:10px}.wf-city-news h3{font-size:16px}.wf-city-news p{color:var(--muted);font-size:12px}\n@container (max-width:800px){\n  .instrument-frame{grid-template-columns:61px minmax(0,1fr)}.masthead{gap:10px;padding-inline:13px}.instrument-brand h1{font-size:21px}\n  .instrument-world small{max-width:174px}.instrument-duet{grid-template-columns:minmax(0,1.13fr) minmax(0,1fr);gap:12px}\n  .instrument-event{grid-template-columns:42px minmax(0,1fr);gap:8px 10px;padding:13px}.event-rune span{font-size:22px}.event-body h4{font-size:19px}\n  .event-actions{grid-column:1/-1}.wf-city-atlas{grid-template-columns:1fr}.wf-path-grid{grid-template-columns:repeat(2,minmax(0,1fr))}\n}\n@container (max-width:640px){\n  .device{height:clamp(360px,92svh,840px);border-radius:10px}.masthead{gap:7px;min-height:59px;padding:8px 10px}\n  .instrument-brand{gap:7px}.instrument-sigil{width:32px;height:36px}.instrument-brand h1{font-size:17px;letter-spacing:.06em}\n  .instrument-brand p{font-size:9px;letter-spacing:.26em;margin-top:0}.instrument-world{display:none}\n  .instrument-tools{gap:1px}.instrument-tool{width:31px;height:35px}.instrument-tool svg{width:17px;height:17px}\n  .instrument-update{min-height:31px;padding:3px 6px;column-gap:4px;margin-right:2px}.instrument-update span{font-size:9px}.instrument-update strong{font-size:10px}\n  .instrument-frame{display:flex;flex-direction:column}.page{order:0;flex:1;padding:12px}.page>*+*{margin-top:14px}\n  .nav{order:1;flex:none;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:0;padding:3px 2px max(3px,env(safe-area-inset-bottom,0px));border:0;border-top:1px solid var(--rule);z-index:1}\n  .nav button {min-height:44px;gap:3px;padding:4px 0;font-size:11px}.nav svg{width:18px;height:18px}\n  .nav button[aria-current=\"page\"]{background:linear-gradient(0deg,transparent,color-mix(in srgb,var(--gold) 13%,transparent))}\n  .nav button[aria-current=\"page\"]::before{inset:-3px 18% auto;width:auto;height:2px}\n  .instrument-hero{min-height:214px;align-items:flex-end;padding:17px}\n  .instrument-hero::before{background-position:70% 48%}\n  .instrument-hero::after{background:linear-gradient(0deg,#081a20ed,transparent 78%),linear-gradient(90deg,#0c2027b3,#0a222620 70%,transparent)}\n  .hero-date{position:absolute;display:block;top:12px;left:12px;max-width:59%;font:10px/1.4 var(--sans);color:#f5ead1;text-shadow:0 1px 5px #000}\n  .instrument-hero-copy{max-width:93%}.instrument-hero h2{font-size:38px;margin:6px 0}.hero-context{font-size:11px;gap:6px}.hero-context i{width:21px}\n  .hero-place{font-size:10px}.hero-actions{margin-top:8px}.hero-actions .quiet-link{min-height:30px;font-size:11px;padding:4px 9px}\n  .hero-atlas{inset:8px 8px auto auto;font-size:10px;min-height:26px;padding:3px 7px}.hero-atlas svg{width:11px}\n  .instrument-stats{padding:10px 7px;grid-template-columns:1.15fr .7fr .7fr 1fr}.instrument-stats>div{padding:0 8%}.instrument-stats dt{font-size:10px;letter-spacing:0}.instrument-stats dd{font-size:19px}.instrument-stats .mentor dd{font-size:13px}\n  .instrument-stats dd small{font-size:9px}.court-sigil{width:65px;height:65px;right:12%;opacity:.15}.event-engraving{width:50px;height:50px;right:5%}.event-engraving svg{width:32px;height:32px}\n  .instrument-duet,.wf-pending-columns{grid-template-columns:1fr;gap:13px}.instrument-heading{min-height:24px;margin-bottom:7px}.instrument-heading h3,.section-title h3{font-size:18px}\n  .instrument-event{grid-template-columns:45px minmax(0,1fr);gap:8px 12px;padding:14px}.event-actions{grid-column:2}.instrument-other-event{padding:8px 12px}\n  .page-intro,.puppet-heading,.wf-atlas-heading{align-items:start;flex-wrap:wrap;gap:5px;padding:12px 15px}.page-intro h2,.wf-atlas-heading h2{font-size:26px}.page-subtitle{font-size:11px}\n  .two-col,.catalog{grid-template-columns:1fr}.course-row{grid-template-columns:auto 1fr;gap:9px}.course-row>button{grid-column:2;justify-self:start}\n  .panel,.wf-pending-summary,.wf-pending-records,.wf-live-task{padding:14px}.dialog-body{padding:14px 16px}.dialog-header{padding:11px 15px}.dialog-header h2{font-size:20px}\n  .wf-form{grid-template-columns:1fr}.wf-draft-strip{padding:5px 10px}.ledger th,.ledger td{padding:6px 3px;font-size:11px}\n}\n@container (max-width:350px){\n  .masthead{gap:3px;padding-inline:6px}.instrument-brand{gap:4px}.instrument-sigil{width:26px}.instrument-brand h1{font-size:15px}\n  .instrument-tool{width:26px}.instrument-update{margin:0;padding-inline:4px}.instrument-tools{gap:0}.page{padding:9px}\n  .instrument-hero{padding:13px;min-height:190px}.instrument-stats .mentor dd{font-size:12px}.instrument-stats dd{font-size:17px}.event-actions{grid-column:1/-1}\n}\n@container (max-width:310px){\n  .masthead{display:grid;grid-template-columns:minmax(0,1fr);gap:5px;padding:6px 8px}\n  .instrument-brand{gap:6px}.instrument-brand p{display:none}.instrument-sigil{width:22px;height:24px}\n  .instrument-tools{display:grid;grid-template-columns:minmax(48px,1.7fr) repeat(4,minmax(0,1fr));gap:2px}\n  .instrument-tools button{width:100%;min-width:0;min-height:33px;margin:0}.instrument-update{column-gap:3px}\n}\n@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}\n:where(.brand,.tools button,#routes button,.textbtn,.mainbtn,.date,.rank button,.spot,.mini-days button,.shortcuts button,.schedule,.feature,.tn-site){padding:0;letter-spacing:inherit;text-align:inherit;transition:color .2s,background-color .2s,filter .2s} .ico{width:var(--ico-size);height:var(--ico-size)}\n*{box-sizing:border-box}\n#world{\n --serif:\"Noto Serif SC\",\"Source Han Serif SC\",\"STSong\",\"SimSun\",serif;--sans:\"Microsoft YaHei\",\"PingFang SC\",sans-serif;\n --brush:\"STXingkai\",\"华文行楷\",\"STKaiti\",\"KaiTi\",var(--serif);--num:\"Segoe UI\",\"Arial\",var(--sans);\n --pad:clamp(34px,4.45cqi,86px);--header:clamp(70px,8.7svh,88px);--gap:clamp(20px,2.25cqi,48px);\n --cardH:clamp(174px,20.7svh,230px);\n --barH:clamp(85px,10.6svh,116px);\n --below:calc(var(--barH) + var(--cardH) + clamp(88px,10.5svh,119px));\n}\n.ico{stroke:currentColor;fill:none;stroke-width:1.6;stroke-linejoin:round;stroke-linecap:round;display:inline-block}\nbutton svg{pointer-events:none}\n#world{max-width:2200px;margin:auto;position:relative;isolation:isolate;min-height:100svh;background:var(--moon-bg);overflow:clip}\n#world::before{content:\"\";position:absolute;inset:0;z-index:-1;background:radial-gradient(ellipse at 52% 32%,#143052 0%,transparent 72%),radial-gradient(ellipse at 0% 70%,#0c1b31 0,transparent 60%)}\n#world::after{content:\"\";pointer-events:none;position:absolute;inset:0;border:1px solid #e9c3882e;z-index:22}\n#crown,#routes{height:var(--header);display:flex;align-items:center;z-index:10}\n#crown{padding:0 clamp(28px,3cqi,68px);justify-content:space-between;position:relative;background:linear-gradient(90deg,#081220 0%,#0b192bef 44%,#0d1a30f5 68%,#081322 100%);box-shadow:0 7px 23px #0711224a}\n#crown:after{content:\"\";height:1px;position:absolute;bottom:0;left:0;right:0;background:linear-gradient(90deg,#8c6b42,#cda77077,#7e735f80,#cda77077,#8c6b42)}\n.brand,.tools,.tiny,.sync,#routes button,.textbtn,.mainbtn,.act,.date,.rank,.rank>*,.measure,.spot,.section-head,.section-head h2,.feature-info b,.feature-info small,.feature-info>span,.schedule{display:flex;align-items:center}\n.brand{gap:12px;height:100%}\n.crest{width:clamp(43px,3.65cqi,62px);height:auto;filter:drop-shadow(0 2px 6px #ffd17629)}\n.brand span,.brush{font-family:var(--brush);font-weight:400}\n.brand span{color:#f8dba2;font-size:clamp(31px,2.65cqi,46px);white-space:nowrap;line-height:1;letter-spacing:.04em}\n.brand b,.seal{color:#ffe1be;background:linear-gradient(145deg,rgba(157,50,39,.93),rgba(125,29,24,.86));border:1px solid #cc7356;box-shadow:inset 0 0 0 2px #842d21,inset 0 0 0 3px #cb765fa6;display:inline-flex;align-items:center;justify-content:center;font-size:11px;line-height:1;letter-spacing:1px;writing-mode:vertical-rl;flex:none;height:44px;width:19px;border-radius:3px 3px 4px 2px;font-family:\"STKaiti\",\"KaiTi\",var(--serif);font-weight:500}\n.brand b{margin-left:-6px}\n#routes{position:absolute;top:0;left:49%;transform:translateX(-50%);gap:clamp(8px,1.4cqi,28px)}\n#routes button{height:100%;position:relative;justify-content:center;gap:9px;white-space:nowrap;min-width:clamp(83px,7cqi,134px);font-size:clamp(17px,1.27cqi,23px);letter-spacing:.09em;font-weight:550;color:#ced6e4}\n#routes button .ico{stroke-width:1.38;width:1.22em;height:1.22em}\n#routes button[aria-current=\"page\"],#routes button:hover{color:var(--gold);text-shadow:0 0 16px #ffbc4880;background:linear-gradient(0deg,#dca55e20,transparent 86%)}\n#routes button>i{position:absolute}\n#routes button[aria-current=\"page\"] i{height:2px;bottom:0;left:-2%;width:104%;background:linear-gradient(90deg,transparent,#eeb969 25%,#fff0c6 50%,#eeb969 75%,transparent);box-shadow:0 -6px 17px #ffc16f48}\n#routes button[aria-current=\"page\"] i:before,#routes button[aria-current=\"page\"] i:after{content:\"\";position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) scaleX(1.25) rotate(45deg);width:8px;height:8px;border:1px solid #f3ce8a;background:#172334;box-shadow:0 0 10px #ffca755c}\n#routes button[aria-current=\"page\"] i:after{width:4px;height:4px;background:#ffdda1;border:0}\n.tools{gap:clamp(2px,.4cqi,9px)}\n.tiny{width:clamp(32px,2.7cqi,48px);height:40px;justify-content:center;color:#f3efe6;border-radius:50%}\n.tiny:hover{filter:drop-shadow(0 0 6px #efc37866)}\n.vline{display:inline-block;width:1px;flex:none;height:18px;margin:0 .75em;background:linear-gradient(transparent,#b8a180,transparent)}\n.sync{font-family:var(--sans);font-size:13px;color:#a2d8d4;gap:7px;height:40px;letter-spacing:.04em}\n.sync svg{filter:drop-shadow(0 0 5px #61dfca6b)}\n.panorama,.scene{isolation:isolate;position:relative}\n.panorama{height:clamp(max(384px,26cqi),calc(93svh - var(--header) - var(--below)),min(42cqi,760px));display:flex;align-items:center}\n.art,.dust{position:absolute;inset:0;pointer-events:none;z-index:-2;overflow:hidden;display:block}\n.art{background-size:cover;background-position:center}\n.moonart{background-image:var(--art-header,none);background-position:50% 44%}\n.panorama:before,.scene:before{content:\"\";position:absolute;inset:0;z-index:-1;pointer-events:none;background:linear-gradient(90deg,#06101fce,#0714266b 23%,transparent 49%),linear-gradient(0deg,#070f1c 0%,rgba(6,15,29,.69) 7%,transparent 31%)}\n.dust{z-index:-1}\n.dust i{position:absolute;background:#ffe8be;width:var(--size);height:var(--size);opacity:0;border-radius:50%;box-shadow:0 0 7px #ffcf74,0 0 13px #ffac47;animation:float var(--dur) var(--start) linear infinite}\n@keyframes float{0%,100%{opacity:0}23%,60%{opacity:.83}to{transform:translate(32px,-90px) scale(.6)}}\n@keyframes spin{to{transform:rotate(1turn)}}\n.spin{animation:spin 80s linear infinite}\n.profile{margin-left:calc(var(--pad) + 12px);position:relative;padding:0 0 6px;--unit:clamp(14px,min(1.14cqi,1.83svh),21px);font-size:var(--unit);width:23em}\n.date{color:#e7d4b1;gap:9px;letter-spacing:.06em;white-space:nowrap;font-size:.9em;line-height:1.6;font-weight:500;text-shadow:0 1px 4px #05101b}\n.date .dot,.epoch .dot{margin:0 .4em}\n.date .vline{margin:0 .28em}\n.date .ico{color:var(--gold2)}\n.profile h1{display:flex;align-items:center;margin:.24em 0 .18em;color:#fff8e9;font-size:5.1em;line-height:1.05;letter-spacing:.06em;text-shadow:0 3px 12px #010b17,0 0 19px #ffe3b825;position:relative;left:-.05em}\n.seal{font-size:.205em;line-height:1;letter-spacing:.12em;width:1.65em;height:2.85em;transform:rotate(4deg);margin-left:.28em;text-shadow:none;background:#a13828}\n.rank{font-size:1.04em;font-weight:500}\n.rank>span{color:#f7d391;gap:9px;font-size:1.16em;letter-spacing:.11em;font-weight:650}\n.rank>button{gap:7px;letter-spacing:.03em;color:#e7e7e5;font-size:.92em}\n.rank>button svg,.measure b{color:var(--gold)}\n.rank strong{color:#ffde9d;font:500 1.34em/1 var(--num);letter-spacing:.015em;margin-left:2px}\n.rank .vline{margin:0 1.1em}\n.cultivation{max-width:21.8em;margin-top:1.3em}\n.measure{justify-content:space-between;line-height:1.4;margin-bottom:.58em;color:#e6ebf5;font-size:.94em;letter-spacing:.11em}\n.measure span+span{font-family:var(--num);font-size:.97em;letter-spacing:.05em;color:#c8d3e4}\n.measure b{font-size:1.2em;font-weight:500}\n.bar{height:5px;border:1px solid #7490ab69;background:#c7ddff21;position:relative;margin-left:3px}\n.bar i{position:absolute;height:3px;background:linear-gradient(90deg,#b57b38,#edc381 55%,#ffe8aa);left:0;width:76%;box-shadow:0 0 10px #f4c17938}\n.bar:before,.bar:after,.bar i:after{content:\"\";position:absolute;transform:translateY(-50%) rotate(45deg);width:5px;height:5px;top:50%;border:1px solid #e0c48d}\n.bar:before{left:-4px;background:#e8c991}\n.bar:after{right:-4px;background:#091625}\n.bar i:after{width:7px;height:7px;right:-5px;background:#fff2c3;box-shadow:0 0 6px #fff1c4,0 0 16px 2px #eab270}\n.act{gap:2em;margin-top:2.05em}\n.mainbtn{--c:10px;--cut:polygon(var(--c) 0,calc(100% - var(--c)) 0,100% var(--c),100% calc(100% - var(--c)),calc(100% - var(--c)) 100%,var(--c) 100%,0 calc(100% - var(--c)),0 var(--c));height:3.07em;min-height:44px;min-width:10em;padding:2px;background:linear-gradient(103deg,#c18d48,#fff3c9,#d8aa60);clip-path:var(--cut);justify-content:center;isolation:isolate;position:relative;font-weight:700;letter-spacing:.12em;color:#302214}\n.mainbtn span{display:flex;align-items:center;justify-content:center;gap:.62em;z-index:1;width:100%;height:100%;background:radial-gradient(ellipse at top,#ffebbe,#f3d597 55%,#d19d52);clip-path:var(--cut);padding:0 1.2em;text-align:center;white-space:nowrap}\n.mainbtn:before{content:\"\";position:absolute;inset:1px;background:#97703a;clip-path:var(--cut)}\n.mainbtn span:before,.mainbtn span:after{content:\"\";position:absolute;left:.28em;top:calc(50% - 3px);width:5px;height:5px;border:1px solid #a6713a;transform:rotate(45deg)}\n.mainbtn span:after{left:auto;right:.28em}\n.mainbtn:hover:not(:disabled){color:#261601;filter:brightness(1.13)}\n.textbtn{gap:.48em;white-space:nowrap;font-size:.93em;letter-spacing:.045em;font-weight:500;color:var(--soft);min-height:32px}\n.act .textbtn{color:#f3e8d5}\n.textbtn .ico{transition:transform .25s}\n.textbtn:hover .ico{transform:translateX(3px)}\n.spot{position:absolute;right:var(--pad);bottom:7%;color:var(--gold);gap:14px;text-align:right;text-shadow:0 2px 6px #051020,0 0 12px #081427}\n.spot span{display:grid;font-weight:600;letter-spacing:.13em;font-size:clamp(16px,1.25cqi,22px);color:#fff3dc}\n.spot small{font-weight:500;font-size:.72em;color:#f7ddb4;margin-bottom:4px;letter-spacing:.19em}\n.spot svg{filter:drop-shadow(0 2px 4px #050d1b);transition:transform .65s}\n.spot:hover svg{transform:rotate(45deg)}\n.flourish{height:30px;display:flex;align-items:center;color:#cca968;position:absolute;inset:auto 0 -13px;z-index:2;justify-content:center}\n.flourish:before,.flourish:after{content:\"\";height:1px;background:linear-gradient(90deg,#c2995544,#c2995599,#d6b477);flex:1}\n.flourish:after{transform:scaleX(-1)}\n.flourish svg{width:min(320px,32%);filter:drop-shadow(0 0 7px #ffd68045)}\n\n.home-base,.sub-base{padding:0 var(--pad);position:relative}\n.home-base{padding-top:clamp(21px,2.65svh,34px);background:linear-gradient(180deg,#08111f 0,transparent 90%)}\n.duo{display:grid;grid-template-columns:2.02fr 1fr;gap:var(--gap)}\n.duo>*{min-width:0}\n.section-head{justify-content:space-between;min-height:36px;margin-bottom:clamp(11px,1.65svh,22px)}\n.section-head h2{color:var(--moon-text);font-size:clamp(20px,1.52cqi,29px);font-weight:630;gap:.55em;line-height:1.35;letter-spacing:.08em}\n.section-head h2 .jewel,.section-head h2>.ico{color:var(--gold2);height:1em;width:1em}\n.section-head h2 i{width:clamp(40px,4.5cqi,82px);height:1px;background:linear-gradient(90deg,var(--gold2),#d9af6900);position:relative;opacity:.8}\n.section-head h2 i:before,.section-head h2 i:after{content:\"\";width:4px;height:4px;position:absolute;left:2px;top:50%;transform:translateY(-50%) rotate(45deg);background:var(--gold2)}\n.section-head h2 i:after{left:9px;height:2px;width:2px}\n.section-head .textbtn{color:#b5c1d6;font:14px var(--sans);letter-spacing:.03em}\n.section-head .textbtn:hover{color:var(--gold)}\n.pair{display:grid;grid-template-columns:1fr 1fr;gap:clamp(14px,1.4cqi,28px)}\n.feature{height:var(--cardH);isolation:isolate;position:relative;border:1px solid #d5b47c88;border-radius:6px;overflow:hidden;display:flex;width:100%;align-items:stretch;padding:clamp(17px,2.55svh,30px) clamp(19px,1.95cqi,40px);color:#fff2df;background:#101928;box-shadow:0 12px 20px -10px #02061088}\n.feature .art{transition:transform .7s cubic-bezier(.15,.7,.45,1)}\n.feature:hover{border-color:var(--gold);box-shadow:0 0 24px #c6984e22}\n.feature:hover .art{transform:scale(1.055)}\n.feature:before,.feature:after{content:\"\";position:absolute;inset:0;pointer-events:none;z-index:-1}\n.feature:after{box-shadow:inset 0 0 24px #0004;border:1px solid #f9ce8122;border-radius:inherit;inset:4px}\n.edge{width:14px;height:14px;border:solid #e3be80bb;border-width:1px 0 0 1px;position:absolute;left:5px;top:5px;pointer-events:none}\n.edge:after{content:\"\";width:4px;height:4px;border:1px solid #e5b870;position:absolute;left:3px;top:3px;transform:rotate(45deg)}\n.edge:nth-of-type(2){left:auto;right:5px;transform:rotate(90deg)}\n.edge:nth-of-type(3){top:auto;bottom:5px;transform:rotate(-90deg)}\n.edge:nth-of-type(4){left:auto;right:5px;top:auto;bottom:5px;transform:rotate(180deg)}\n.contest-art:before,.valley-art:before,.works-art:before{content:\"\";position:absolute;inset:0;background-image:var(--art-scenes,none);background-size:cover;background-position:65% top;width:100%;height:301%;display:block}\n.contest-art:before{background-position:63% 0;top:-.5%}\n.valley-art:before{background-position:57% 50%;top:-100.5%}\n.works-art:before{background-position:56% 100%;top:-200.5%}\n.lady-art{background-image:var(--art-portrait,none);background-size:88% auto;background-position:143% 19%;background-repeat:no-repeat}\n.contest:before{background:linear-gradient(90deg,#1c1017ee,#341821ad 36%,#2512180a 84%),linear-gradient(0deg,#170e1b99,transparent 63%)}\n.lady{background:#1c1e34}\n.lady:before{background:linear-gradient(90deg,#131c30,#24283ef7 22%,#30354c97 47%,#39476211 75%),linear-gradient(0deg,#171e3399,transparent 60%)}\n.valley:before,.works:before{background:linear-gradient(90deg,#090f1af5,#0b172595 45%,#0b172511),linear-gradient(0deg,#08102366,transparent 50%)}\n.feature-info{position:relative;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;text-shadow:0 2px 7px #060a13aa;letter-spacing:.05em;color:#fff2e1;font-size:clamp(14px,1cqi,20px)}\n.feature-info small{font-family:var(--sans);font-size:.94em;color:#ffdc9c;gap:7px;margin-bottom:.68em;letter-spacing:.09em}\n.feature-info>strong{font-size:clamp(24px,1.87cqi,38px);line-height:1.4;font-weight:650;letter-spacing:.07em}\n.feature-info>span{font-size:1.02em;gap:5px;line-height:1.8;color:#f7ede9;font-weight:500;margin-top:.3em}\n.feature-info em{margin:0 .22em}\n.lady .feature-info>span .ico{color:#ffaeb5;fill:#ffbdc238}\n.feature-info b{margin-top:auto;gap:.75em;font-weight:590;color:#ffdfa5;font-size:1.04em}\n.longarrow{position:relative;width:26px;height:1px;background:currentColor;transition:width .3s}\n.longarrow:after{content:\"\";position:absolute;right:0;top:-3px;transform:skewX(32deg) rotate(34deg);height:5px;width:5px;border:1px solid currentColor;border-bottom:0;border-left:0}\n.longarrow:before{content:\"\";position:absolute;left:1px;top:-1.5px;width:4px;height:4px;transform:rotate(45deg);background:currentColor}\n.feature:hover .longarrow{width:38px}\n#daily{height:var(--cardH);display:flex;flex-direction:column;border-block:1px solid var(--rule)}\n.mini-days{padding:5px 0;display:grid;grid-template-columns:21px repeat(7,1fr) 21px;align-items:center;border-bottom:1px solid var(--line);height:40%}\n.mini-days button{text-align:center;color:#d1d7e3;position:relative;font-size:clamp(13px,.98cqi,19px);height:95%;margin:0 1px;letter-spacing:.04em;white-space:nowrap;display:flex;align-items:center;justify-content:center;padding-bottom:6px}\n.mini-days .tiny{width:100%;color:var(--muted);padding:0}\n.mini-days .tiny svg{width:16px}\n.mini-days .marked:after{content:\"\";position:absolute;top:calc(50% + .72em);width:4px;height:4px;transform:rotate(45deg);background-color:#d3af6f}\n.mini-days .chosen{color:#ffdc9e;font-weight:700;border-radius:3px;box-shadow:inset 0 0 0 1px #cda45b99;background:linear-gradient(140deg,#d9ac5544,#dfaf5620)}\n.timeline{flex:1;display:flex;flex-direction:column;justify-content:center;min-height:0}\n.schedule{width:100%;gap:1.1em;padding:0 .64em;font-family:var(--sans);font-size:clamp(14px,1.06cqi,18px);letter-spacing:.02em;text-align:left;color:#e0e7f3}\n.timeline .schedule{height:50%}\n.schedule+.schedule{border-top:1px solid var(--line)}\n.schedule time{font-family:var(--serif);font-size:.96em;color:var(--gold);letter-spacing:.08em;white-space:nowrap;display:flex;align-items:center;gap:.82em}\n.schedule time:before{content:\"\";width:5px;height:5px;border:1px solid currentColor;transform:rotate(45deg);display:block}\n.schedule .ico{margin-left:auto;color:var(--muted)}\n.vacant{font-size:14px;color:var(--muted);padding:.75em 0;text-align:center}\n.shortcuts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));position:relative;margin:clamp(19px,2.75svh,31px) 0 0;height:var(--barH);border-top:1px solid var(--rule);background:linear-gradient(90deg,transparent,#1b34424a,transparent)}\n.shortcuts:before,.shortcuts:after{content:\"\";position:absolute;top:-3px;left:0;width:5px;height:5px;background:var(--gold2);transform:rotate(45deg)}\n.shortcuts:after{left:auto;right:0}\n/* 图标、标题和数量共用中线。下行状态横跨文字区，长度不参与主行的定位。 */\n.shortcuts button{\n --mark-gap:1em;position:relative;display:grid;align-items:center;min-width:0;\n grid-template-columns:auto minmax(0,1fr) auto auto;\n grid-template-rows:minmax(0,1fr) 1.35em minmax(0,1fr);\n padding-inline:clamp(8px,50% - 6.8em,16%);font-size:clamp(15px,1.17cqi,20px);text-align:left\n}\n.shortcuts button+button::before{content:\"\";width:1px;height:47%;position:absolute;left:0;top:26.5%;background:linear-gradient(transparent,#cdad76a1,transparent)}\n.shortcuts .sigil{grid-area:1/1/4/2;margin-inline-end:var(--mark-gap)}\n.sigil{width:2.62em;height:2.62em;display:inline-grid;place-items:center;color:#ffdb9b;position:relative;background:radial-gradient(#d5ad5d2e,transparent 78%)}\n.sigil:before,.sigil:after{content:\"\";position:absolute;width:83%;height:83%;border:1px solid #dfb67180;transform:rotate(45deg);border-radius:5px;transition:transform .45s}\n.sigil:after{width:97%;height:97%;border-radius:50%;border:1px dashed #dfb67166}\n.shortcuts button:hover .sigil:before{transform:rotate(135deg)}\n.sigil svg{width:1.35em;height:1.35em;stroke-width:1.35}\n.shortcuts button strong{grid-area:2/2;white-space:nowrap;font-weight:520;line-height:1.35;letter-spacing:.07em}\n.shortcuts button small{grid-area:2/3;justify-self:end;white-space:nowrap;color:var(--gold);font:.88em/1.35 var(--sans);font-variant-numeric:tabular-nums}\n.shortcuts button>.ico{grid-area:1/4/4/5;margin-inline-start:var(--mark-gap);color:var(--muted)}\n.shortcuts .moon-machines{grid-area:3/2/4/4;align-self:start;min-width:0;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:12px/1.4 var(--sans);letter-spacing:0;color:var(--muted)}\n#world.folded{min-height:0}\n.folded main,.folded #routes{display:none}\n/* 云阶与仙城 */\n#world{--below:calc(var(--barH) + var(--cardH) + clamp(21px,2.65svh,34px) + 36px + clamp(11px,1.65svh,22px) + clamp(19px,2.75svh,31px) + 1px)}\nhtml{scrollbar-width:thin;scrollbar-color:#a18a6066 #09101c}\n.epoch,.brand b,.seal{white-space:nowrap}\n.brand b,.seal{display:inline-grid;grid-template-columns:1fr;writing-mode:horizontal-tb;text-align:center;place-content:center;justify-items:center;align-items:center;gap:1px}\n.brand b i,.seal i{font-style:normal;line-height:1;letter-spacing:0;font-size:1em}\n.seal i{line-height:1.05}\n.panorama,.scene{z-index:1}\n.longarrow:after{transform:rotate(45deg);top:-2.5px}\n.lady:before{background:linear-gradient(90deg,#131c30,#23283d 30%,#232b44da 43%,#29374e00 70%),linear-gradient(0deg,#0d173482,transparent 56%)}\n.lady-art{background-size:96% auto;background-position:415% 18.5%}\n.sub-base{padding-top:clamp(26px,3.7svh,46px);padding-bottom:28px}.city-base{display:grid;gap:calc(var(--gap) * 1.8);grid-template-columns:1fr 1.68fr}\n.city-base{grid-template-columns:1.1fr 1fr}.city-districts{border-block:1px solid var(--rule)}.city-districts button+button{border-top:1px solid var(--line)}.city-districts button{width:100%;min-height:clamp(48px,5.8svh,70px);cursor:pointer;list-style:none;display:flex;align-items:center;gap:1em;letter-spacing:.06em}.city-districts button svg{color:var(--gold2)}.city-districts button svg:last-child{margin-left:auto;transition:transform .35s}.city-districts button:hover{color:var(--gold)}.city-districts button span,.section-head>small,.tiles small,.mute{font:14px/1.78 var(--sans);letter-spacing:.03em;color:var(--soft)}.tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:clamp(10px,1cqi,20px);list-style:none;padding:0}.tiles button{display:flex;align-items:center;gap:clamp(10px,1.23cqi,24px);border:1px solid var(--line);border-radius:4px;padding:1.15em 1.18em;background:linear-gradient(115deg,#1d39505e,#15223540);min-height:clamp(82px,10.4svh,140px)}.tiles strong{display:block;font-size:clamp(18px,1.35cqi,26px);letter-spacing:.1em;font-weight:560}\n.city-districts button span{margin-left:auto}\n.city-districts button svg:last-child{margin-left:2%}\n.reaches .feature{height:clamp(183px,24.7svh,360px)}\n.reaches>div{display:flex;gap:2em;margin-top:.75em}\n.tiles button{padding:1.5em 1.75em;min-height:clamp(98px,13.4svh,180px);gap:2em}\n.tiles button:hover{border-color:var(--gold2);background:linear-gradient(105deg,#896a343a,#0c182822)}\n.tiles button>svg{margin-left:auto;color:var(--gold)}\n.tiles button small{margin-top:.5em;display:block}\n.tiles.count4{grid-template-columns:1fr 1fr}\n.sub-base .shortcuts{margin-top:clamp(25px,4svh,60px)}\n.arrive{animation:arrive .44s ease-out}\n@keyframes arrive{from{opacity:.45;transform:translateY(3px)}}\n@keyframes greet{from{opacity:.2;transform:translateY(9px) scale(.98)}}\n.still *, .still *:after,.still *:before{animation:none!important;transition:none!important}\n@media(prefers-reduced-motion:reduce){*,*:after,*:before{animation:none!important;transition:none!important}}\n@container (min-width:981px){\n .sub-base:has(.tiles){padding-bottom:0}\n}\n@container (max-width:1360px){\n .tools{gap:2px} #routes{left:48%;gap:.7cqi}#routes button{min-width:6.9cqi;gap:.48em}\n .tools .vline{margin:0 .47em}\n .tiles button{gap:1em;padding:1.15em}\n}\n@media(max-height:810px) and (min-width:981px){\n #world{--cardH:clamp(152px,21svh,170px);--barH:clamp(68px,9.9svh,82px);--header:clamp(60px,8.3svh,70px)}\n .panorama{height:clamp(max(330px,24cqi),calc(93svh - var(--header) - var(--below)),42cqi)}\n .profile{font-size:14px}.profile h1{font-size:4.6em;margin-block:.15em}.cultivation{margin-top:1em}.act{margin-top:1.6em}\n .feature{padding:16px 21px}.feature-info small{margin-bottom:.35em}.feature-info>strong{font-size:24px}\n .tiles button{min-height:96px;padding-block:1em}\n .sub-base .shortcuts{margin-top:22px}\n}\n@container (max-width:1170px){\n #world{--pad:3cqi;--gap:2cqi}\n #crown{padding:0 2cqi}.brand{gap:7px}.brand span{font-size:27px}.brand b{margin:0}\n .sync span{font-size:12px}.sync{gap:4px}.tools .vline{margin:0 .33em}.tools .tiny{width:29px}.tools .ico{width:19px}\n #routes{left:47%}#routes button{font-size:16px;gap:.32em;min-width:7.05cqi}\n .shortcuts button{--mark-gap:.87em}\n .city-districts button span{font-size:12px}\n .city-districts button{gap:9px}\n .rank .vline{margin:0 .8em}\n .mini-days button{font-size:13px}.mini-days{grid-template-columns:16px repeat(7,1fr) 16px}\n .feature{padding-inline:17px}\n .feature-info>strong{font-size:22px}\n .feature-info>span{font-size:13px}\n .feature-info b,.feature-info small{font-size:13px}\n .lady-art{background-size:110% auto;background-position:-60% 18.5%}\n}\n@container (max-width:980px){\n #world{--header:64px;--pad:4cqi;--gap:23px;--barH:80px;--cardH:180px}\n #world:not(.folded){padding-bottom:calc(72px + env(safe-area-inset-bottom))}\n #crown{padding:0 var(--pad)}\n .brand span{font-size:30px}\n .tools{gap:6px}.tools .tiny{width:34px}\n #routes{position:fixed;left:0;right:0;top:auto;bottom:0;transform:none;z-index:40;height:calc(68px + env(safe-area-inset-bottom));padding:0 6px env(safe-area-inset-bottom);gap:0;background:linear-gradient(180deg,#112137fa,#07121ffb);border-top:1px solid var(--rule);box-shadow:0 -8px 30px #040e2047;backdrop-filter:blur(12px)}\n #routes button{flex:1;flex-direction:column;gap:.28em;font-size:14px;letter-spacing:.05em;min-width:0}\n #routes button .ico{width:22px;height:22px}\n #routes button[aria-current=\"page\"] i{top:-1px;left:5%;width:90%}\n #routes button:hover,#routes button[aria-current=\"page\"]{background:linear-gradient(180deg,#e7b45a2e,transparent 100%)}\n .panorama{height:clamp(370px,47cqi,460px)}\n .profile{margin-left:var(--pad);font-size:14px}\n .moonart{background-position:53% 50%}\n .duo{grid-template-columns:1fr}.agenda{padding-bottom:2px}\n .agenda .mini-days{grid-template-columns:28px repeat(7,1fr) 28px;gap:4px}\n .mini-days button{font-size:15px}\n .pair{gap:16px}\n .feature{padding:20px}.feature-info>strong{font-size:24px}.feature-info>span{font-size:14px}\n .feature-info b,.feature-info small{font-size:14px}\n .section-head{margin-bottom:12px}\n .section-head .textbtn{font-size:13px;min-height:36px}\n .shortcuts button>.ico{display:none}\n .shortcuts button small{font-size:13px}\n .shortcuts button{--mark-gap:10px;padding-inline:clamp(7px,50% - 5.45em,15%)}\n .sigil{font-size:14px}\n .sub-base{padding-bottom:10px}\n .tiles{grid-template-columns:1fr 1fr}\n .tiles button{gap:1.2em;min-height:100px}\n .tiles small{font-size:13px}.city-base{grid-template-columns:1fr}\n .city-base>div:nth-child(2){grid-row:1}\n .reaches .feature{height:210px}\n .city-districts button span{font-size:14px}\n}\n@container (max-width:690px){\n #world{--pad:5cqi;--header:57px;--cardH:clamp(168px,39cqi,208px)}\n .brand{gap:5px}.brand span{font-size:clamp(21px,5.6cqi,28px);letter-spacing:.01em}\n .brand .crest{width:33px}.brand b{display:none}\n #crown{padding-inline:3.7cqi 1.9cqi}\n .tools{gap:0}.tools .tiny{width:clamp(29px,8.6cqi,40px);height:42px}.tools .tiny svg{width:19px}\n .tools .vline{margin:0 .1em 0 .5em}.sync span{font-size:11px;letter-spacing:0}.sync svg{width:13px}\n #routes{height:calc(61px + env(safe-area-inset-bottom))}\n #routes button{font-size:13px;gap:3px}\n #routes button[aria-current=\"page\"] i:before{height:6px;width:6px}\n #world:not(.folded){padding-bottom:calc(70px + env(safe-area-inset-bottom))}\n .panorama{height:auto;display:block;--skyH:clamp(204px,58cqi,330px);padding-top:calc(var(--skyH) - 42px);background:#091423}\n .panorama:before{background:linear-gradient(0deg,#091423 0%,#091423f2 8%,#08162780 24%,transparent 44%),linear-gradient(44deg,#091727aa,transparent 50%);height:calc(var(--skyH) + 25px)}\n .moonart{height:calc(var(--skyH) + 6px);background-position:82% 45%}\n .profile{margin:0 auto;font-size:14px;width:90%;max-width:none;padding:0 0 28px}\n .profile .date{font-size:12px;letter-spacing:.03em;gap:5px;color:#efdbb9}\n .profile .date .ico{width:14px}\n .profile h1{font-size:clamp(47px,12.3cqi,64px);letter-spacing:.04em;margin:.18em 0 .2em}\n .seal{font-size:13px;width:21px;height:35px;margin-left:5px}\n .rank{justify-content:space-between}.rank .vline{display:none}\n .rank>span{font-size:1.06em;letter-spacing:.06em;gap:5px}\n .rank>span svg{width:20px}.rank>button svg{width:16px}.rank>button{gap:4px;font-size:.9em}\n .rank strong{font-size:1.25em}\n .cultivation{max-width:none;margin-top:.72em}.measure{font-size:13px;margin-bottom:7px}\n .act{margin-top:19px;gap:1.45em}.act .textbtn{font-size:14px}\n .act .mainbtn{height:44px;min-width:45%;font-size:15px}.mainbtn span{gap:8px}\n .profile .act .textbtn{flex:1;justify-content:center;padding-right:3px;min-height:43px}\n .spot{bottom:216px;gap:6px;right:var(--pad)}\n .spot span{font-size:13px;letter-spacing:.06em}.spot small{font-size:11px}\n .spot svg{width:36px;height:36px}\n .flourish svg{width:48%}\n .home-base,.sub-base{padding-top:19px}\n .section-head{margin-bottom:9px}.section-head h2{font-size:19px;gap:8px}\n .section-head h2 i{width:33px}\n .pair{gap:10px}\n .feature{padding:16px 13px 14px;min-width:0}\n .feature-info small{font-size:12px;gap:5px;margin-bottom:auto}\n .feature-info small svg{width:15px}\n .feature-info>strong{font-size:clamp(16px,4.35cqi,22px);letter-spacing:.01em;line-height:1.55;text-shadow:0 1px 6px black}\n .feature-info>span{font-size:12px;gap:2px;line-height:1.6;letter-spacing:0;margin-block:2px .8em}\n .feature-info b{font-size:12px;margin-top:0}\n .feature-info .longarrow{width:19px}\n .feature.lady .art{background-size:134% auto;background-position:49% 18%}\n .feature.lady:before{background:linear-gradient(0deg,#10192ef7,#142341b5 35%,#161b3610 65%,#0b16295e),linear-gradient(100deg,#0d142dd6,#0d112300 65%)}\n .feature.contest:before{background:linear-gradient(0deg,#190e18f5,#2e1419bb 36%,#3b171715 75%),linear-gradient(125deg,#2e141aea,transparent 60%)}\n .feature.contest .art:before{background-position:77% 0}\n .duo,.sub-base{gap:16px}\n .agenda .mini-days{grid-template-columns:19px repeat(7,1fr) 19px;gap:0}\n .mini-days button{font-size:13px;margin:0}#daily{height:156px}\n .shortcuts{grid-template-columns:repeat(2,minmax(0,1fr));height:auto;margin-top:15px;padding-block:10px}\n .shortcuts button{--mark-gap:12px;min-height:60px;padding-inline:clamp(7px,50% - 5.65em,16%);font-size:14px}\n .shortcuts .sigil{font-size:12px}\n .shortcuts button:nth-child(3):before{display:none}\n .shortcuts button small{font-size:12px}\n .city-districts button{font-size:14px;gap:7px}\n .city-districts button span{font-size:11px;letter-spacing:0;max-width:55%;line-height:1.6;text-align:right}\n .city-districts button svg:last-child{margin-left:0}\n .reaches .feature{height:166px;padding:19px}\n .reaches .feature-info strong{font-size:24px}\n .reaches .feature-info small{margin-bottom:6px}\n .reaches .feature-info b{margin-top:auto}\n .reaches .feature-info>span{font-size:14px}\n .reaches>div{justify-content:space-around}\n .tiles,.tiles.count4{grid-template-columns:1fr}\n .tiles button{min-height:76px;padding:12px 17px}\n .tiles button small{margin-top:2px}\n .paper-head{padding:18px 19px 14px}\n .paper-head h2{font-size:21px}.paper-head small{font-size:11px}\n .paper-body{padding:14px 18px 22px}\n .paper-head .tiny{width:33px;height:33px}\n .paper-head .tiny svg{width:18px}\n .paper-controls{gap:9px}\n .paper-body dt{font-size:13px;min-width:4.3em}.paper-body dd{font-size:14px}\n .paper-body .mainbtn{font-size:14px}\n .paper-controls .textbtn{font-size:12px}\n .district-links .textbtn{font-size:13px;padding:11px 6px}\n .stack .feature{padding:18px 20px}.stack .feature-info strong{font-size:23px}\n .stack .feature-info small{margin-bottom:6px}.stack .feature-info b{margin-top:auto}\n}\n@container (max-width:370px){\n .tools .tiny{width:28px}\n .brand .crest{width:28px}\n .brand span{font-size:20px}\n .tools .tiny svg{width:17px}\n .tools .vline{display:none}\n .sync{margin-right:4px}.sync svg{display:none}\n .spot{bottom:214px}.spot svg{display:none}\n .spot span{font-size:12px}\n .feature{padding-inline:11px}.feature-info>span{font-size:11px}\n .shortcuts button{font-size:13px}.mini-days button{font-size:12px}\n}\n@container (min-width:691px){\n .timeline time{min-width:3.5em}\n}\n@container (min-width:981px){\n .sub-base:has(.count4),.sub-base:has(.count6){padding-top:2.7svh}\n .sub-base:has(.count4) .shortcuts,.sub-base:has(.count6) .shortcuts{margin-top:2.65svh}\n}\n@container (max-width:690px){\n html{scrollbar-width:none}\n .spot{bottom:auto;top:calc(var(--skyH) - 14px)}\n .panorama:before{height:calc(var(--skyH) + 8px);background:linear-gradient(0deg,#091423,#091423ca 16%,transparent 44%),linear-gradient(44deg,#0917278a,transparent 50%)}\n .spot span{font-size:12px}\n .date{min-height:21px}\n .tiny:hover{filter:none}\n .folded #crown .brand b{display:none}\n}\n@container (max-width:370px){.spot{top:calc(var(--skyH) - 9px)}.profile .date{font-size:11px}}\n.home-base .section-head{height:36px}\n#world{--brush:\"STXingkai\",\"华文行楷\",\"Kaiti SC\",\"STKaiti\",\"KaiTi\",\"Songti SC\",var(--serif)}\n.seal,.brand b{font-family:\"Kaiti SC\",\"STKaiti\",\"KaiTi\",var(--serif)}\n@container (min-width:981px){\n .sub-base:has(.count3) .tiles{margin-bottom:5svh}\n}\n@container (max-width:690px){\n .picture.zoomed{width:1220px}\n .paper-body dt{flex-shrink:0}\n}\n/* 各分页面共用画框。场景之间只调整画面焦点。 */\n.scene{width:100%;flex:none;height:clamp(320px,min(29cqi,42svh),560px);display:flex;align-items:center}\n.scene-info{font-size:clamp(15px,1.09cqi,21px);margin-left:calc(var(--pad) + 12px);max-width:80%;text-shadow:0 2px 6px #0007}\n.scene h1{font-size:clamp(61px,5.3cqi,96px);letter-spacing:.05em;line-height:1.1;margin:.21em 0;color:#fff3db}\n.scene-info>p{font-size:1.05em;letter-spacing:.12em;display:flex;align-items:center;gap:6px;color:#f6ebdc}\n.scene-info .act{font-size:1em}\n.eyebrow{display:flex;align-items:center;gap:9px;letter-spacing:.18em;color:var(--gold);font-weight:550}\n.eyebrow svg{width:18px}\n.scene.valley:before,.scene.works:before,.scene.contest:before{background:linear-gradient(90deg,#0c101def,#10172591 28%,transparent 65%),linear-gradient(0deg,#07101e,transparent 24%)}\n.capital-art{background-image:var(--art-image,none);background-position:53% 27%}\n.scene.capital:before,.scene.lecture:before{background:linear-gradient(90deg,#0a1221ed,#0d172885 32%,#15132806 78%),linear-gradient(0deg,#081222,transparent 30%)}\n/* 三殿、三境各为三行原画。每行稍向内取景，避免相邻画面露边。 */\n.scene :is(.lecture-art,.archives-art,.contest-art,.works-art,.valley-art):before{\n content:\"\";position:absolute;inset:-.5% 0 auto;width:100%;height:304%;\n background:var(--art-halls,none) 74% 8%/cover no-repeat;\n}\n.scene :is(.works-art,.valley-art):before{background-image:var(--art-scenes,none)}\n.scene .archives-art:before{top:-102%;background-position:70% 50%}\n.scene .valley-art:before{top:-102%;background-position:57% 50%}\n.scene .contest-art:before{top:-203%;background-position:70% 79%}\n.scene .works-art:before{top:-203%;background-position:66% 67%}\n@container (min-width:981px){\n .scene.works:before{background:linear-gradient(90deg,#07121de8,transparent 70%),linear-gradient(0deg,#0a1221df,transparent 23%)}\n .scene.capital .art{background-position:55% 11%}\n}\n@media(max-height:810px) and (min-width:981px){\n .scene h1{font-size:59px}\n}\n@container (max-width:980px){\n .scene-info{margin-left:var(--pad)}\n .scene h1{font-size:56px}\n .scene .act{margin-top:25px}\n}\n@container (max-width:690px){\n .scene.valley .scene-info{margin-bottom:24px}\n .scene{height:clamp(306px,60cqi,320px);align-items:flex-end}\n .scene-info{margin-bottom:30px;font-size:13px;max-width:92%}.scene h1{font-size:45px}.scene-info p{font-size:14px}\n .scene .act{gap:1em;margin-top:22px}.scene .act .mainbtn{min-width:146px}\n .scene .art{background-size:cover}\n .scene:before,.scene.contest:before,.scene.valley:before,.scene.works:before,.scene.capital:before,.scene.lecture:before{background:linear-gradient(0deg,#071222 0%,#07122599 25%,transparent 75%),linear-gradient(65deg,#081120cd 15%,#08132644 60%,transparent)}\n .scene.lecture .art:before{background-position:86% 8%}\n .scene.archives .art:before{background-position:72% 50%}\n .scene.contest .art:before{background-position:76% 79%}\n}\n\n@container (max-width:370px){\n .scene .act{gap:10px}.act .mainbtn{min-width:137px}\n .scene .act .textbtn{font-size:13px}\n}\n/* 落霞谷 */\n#world:not(.folded) #page:has(>.tn-travel){display:flex;flex-direction:column;min-height:calc(93svh - var(--header) - var(--tn-dock,0px))}\n.tn-travel{flex:none}\n.tn-travel{padding-block:clamp(22px,3.2svh,48px) 14px}\n.tn-travel .section-head .textbtn{color:var(--gold);min-height:40px;letter-spacing:.08em}\n.tn-gallery{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:clamp(12px,1.28cqi,28px)}\n.tn-site{\n --frame:#c29b635e;display:flex;flex-direction:column;position:relative;min-width:0;overflow:hidden;\n text-align:center;border:1px solid var(--frame);border-radius:5px;isolation:isolate;\n background:linear-gradient(175deg,var(--night-raised,#1b3533) 35%,var(--night-surface,#122c2b) 75%,var(--night-nav,#091c1c));box-shadow:0 7px 20px #0002;\n transition:box-shadow .35s,border-color .28s,transform .32s\n}\n.tn-site:after{content:\"\";position:absolute;inset:5px;pointer-events:none;border:1px solid #e7ca902c;clip-path:polygon(0 0,100% 0,100% 23%,97% 23%,97% 75%,100% 75%,100% 100%,0 100%,0 75%,3% 75%,3% 23%,0 23%)}\n.tn-print{position:relative;display:block;overflow:hidden;width:100%;height:clamp(122px,min(11.2cqi,19svh),245px);flex:none}\n.tn-print>svg,.tn-leaf svg{display:block;width:100%;height:100%;transition:transform .75s cubic-bezier(.16,.7,.25,1)}\n.tn-print:after{content:\"\";position:absolute;inset:0;background:linear-gradient(0deg,var(--tn-fade,#122c2b) 0%,transparent 30%),linear-gradient(110deg,#080f2366,transparent 40%)}\n.tn-seal{position:absolute;z-index:1;left:14px;top:13px;writing-mode:vertical-rl;font:14px/1.6 var(--serif);padding:7px 1px 4px;letter-spacing:3px;color:#ffe4b6;border:1px solid #ecd09ba3;border-radius:2px;background:#0c192cbf;box-shadow:0 2px 8px #060e1a66}\n.tn-legend{display:flex;width:100%;flex-direction:column;align-items:center;gap:clamp(5px,.95svh,12px);padding:0 6px clamp(14px,2.45svh,36px);margin-top:-3px;position:relative}\n.tn-legend strong{display:flex;align-items:center;gap:.34em;white-space:nowrap;max-width:100%;font-size:clamp(17px,1.56cqi,32px);font-weight:550;line-height:1.55;letter-spacing:.1em;text-indent:.1em;color:#ffe5b8}\n.tn-legend strong:before,.tn-legend strong:after{content:\"\";flex:0 1 1em;min-width:0;width:1em;height:5px;background:linear-gradient(90deg,transparent,#c99d58);clip-path:polygon(0 42%,82% 42%,91% 0,100% 50%,91% 100%,82% 60%,0 60%)}\n.tn-legend strong:after{transform:scaleX(-1)}\n.day .tn-site{--tn-fade:#fae6c9}\n.tn-legend small span+span:before{content:' · '}\n.tn-legend small{font:clamp(13px,.98cqi,19px)/1.55 var(--sans);color:#cad5e1;letter-spacing:.035em}\n.tn-site>.ico{display:none;color:var(--gold2)}\n.tn-path{display:flex;justify-content:center;align-items:center;margin:clamp(17px,3.2svh,48px) auto 0;min-height:35px;gap:1.25em;color:var(--soft);letter-spacing:.09em;font-size:clamp(14px,1.04cqi,21px)}\n.tn-path span{display:inline-flex;gap:.6em;align-items:center;white-space:nowrap}\n.tn-path svg{color:var(--gold2)}.tn-path span:first-child,.tn-path span:last-child{color:var(--gold)}\n.tn-path i{width:clamp(36px,5.5cqi,96px);height:1px;position:relative;background:linear-gradient(90deg,transparent,#b49464b3 40%,#b49464b3 75%,transparent)}\n.tn-path i:after{position:absolute;content:\"\";width:5px;height:5px;left:50%;top:0;transform:translate(-50%,-50%) rotate(45deg);border:1px solid var(--gold2);background:var(--moon-bg)}\n.tn-leaf{height:clamp(163px,min(43cqi,27svh),295px);overflow:hidden;border-radius:3px;margin-bottom:20px}\n.tn-details .paper-body>p{font:16px/1.95 var(--serif);letter-spacing:.04em}\n.tn-details .paper-act{display:flex;align-items:center;justify-content:space-between}\n@media(hover:hover) {\n .tn-site:hover,.tn-site:focus-visible{box-shadow:0 0 22px #edc17821,0 8px 22px #0003;border-color:#ffe0a3;transform:translateY(-3px)}\n .tn-site:hover .tn-print svg,.tn-site:focus-visible .tn-print svg{transform:scale(1.07)}\n}\n@media(max-height:810px) and (min-width:981px){\n .tn-travel{padding-block:2.45svh 10px}\n .tn-travel .section-head{margin-bottom:10px}\n .tn-path{margin-top:2.15svh}\n}\n.tn-site[aria-current=\"location\"]{outline:1px solid var(--gold);outline-offset:-2px}\n@container (min-width:861px) and (max-width:1140px){\n .tn-gallery{grid-template-columns:repeat(3,minmax(0,1fr))}\n .tn-print{aspect-ratio:2.7/1;max-height:130px}\n .tn-legend{gap:4px;padding-bottom:12px}\n}\n@container (max-width:980px){\n #page{--tn-dock:calc(72px + env(safe-area-inset-bottom))}\n .tn-travel{padding-top:23px}.tn-gallery{gap:9px}\n .tn-seal{font-size:12px;left:9px;top:9px}\n .tn-legend strong{gap:.25em}.tn-legend strong:before,.tn-legend strong:after{width:.75em}\n .tn-legend small{font-size:12px;letter-spacing:0}\n .tn-print{height:13.5cqi}\n .tn-path{margin-top:20px}\n}\n@container (max-width:860px){\n .tn-gallery{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}\n .tn-site{flex-direction:row;align-items:center;text-align:left;background:linear-gradient(100deg,var(--night-raised,#1b3533),var(--night-surface,#122c2b));padding-right:14px}\n .tn-site:last-child:nth-child(odd){grid-column:1/-1}\n .tn-site:after{display:none}\n .tn-print{width:32%;height:clamp(72px,11cqi,90px);max-width:120px}\n .tn-print:after{background:linear-gradient(90deg,transparent 72%,var(--tn-fade,#1b3533) 99%)}\n .tn-legend{width:auto;align-items:flex-start;gap:3px;margin:0;padding:0 3.3%}\n .tn-legend strong{font-size:18px;text-indent:0;letter-spacing:.08em}\n .tn-legend strong:before,.tn-legend strong:after{display:none}\n .tn-legend small{font-size:13px}.tn-seal{display:none}\n .tn-site>.ico{display:block;margin-left:auto}\n}\n@container (max-width:690px){\n #page{--tn-dock:calc(70px + env(safe-area-inset-bottom))}\n .scene.valley .scene-info{margin-bottom:25px}.scene.valley .act{margin-top:18px}\n .tn-travel{padding:15px var(--pad) 4px}\n .tn-travel .section-head{margin-bottom:7px}\n .tn-gallery{grid-template-columns:1fr;gap:clamp(6px,.85svh,11px)}\n .tn-print{height:clamp(59px,7.45svh,90px);width:32%;max-width:146px}\n .tn-legend{padding-inline:4%;gap:2px}\n .tn-legend small{letter-spacing:.02em}\n .tn-path{gap:.5em;font-size:clamp(11px,3.3cqi,14px);letter-spacing:.025em;margin-top:10px;min-height:30px}\n .tn-path svg{display:none}\n .tn-path i{width:6cqi}\n .tn-details .paper-act .textbtn{font-size:13px}\n .tn-details .paper-act .mainbtn{min-width:141px}\n}\n@container (max-width:370px){\n .tn-legend small{font-size:12px}.tn-legend strong{font-size:16px}\n .tn-path{gap:.25em}.tn-path i{width:5.6cqi}\n}\n@container (max-width:290px){\n .tn-path{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 4px;counter-reset:step;letter-spacing:0;font-size:12px}\n .tn-path i{display:none}\n .tn-path span{counter-increment:step;gap:4px;justify-content:center}\n .tn-path span:before{content:counter(step);font-size:11px;line-height:1.4;color:var(--gold)}\n .tn-site{padding-right:5px}\n .tn-legend{padding-inline:4%;min-width:0}\n .tn-legend small{font-size:12px;line-height:1.42}\n .tn-legend small span{display:block}.tn-legend small span+span:before{content:none}\n .tn-travel .section-head{flex-wrap:wrap;gap:2px 8px}\n}\n/* 月映天仪在酒馆消息内独立滚动。 */\n:host(:fullscreen){display:flex!important;align-items:center;justify-content:center;margin:0!important;padding:0;background:var(--deep)}\n:host(:fullscreen) #world.device.is-open{height:100dvh;width:100%;border-radius:0}\n#world.device{min-height:0;height:clamp(545px,93svh,1080px);padding:0;font:16px/1.42 var(--serif);color:var(--moon-text);text-align:left;-webkit-font-smoothing:antialiased}\n#world.device.folded{height:auto}\n#world #crown,#world #routes,.wf-draft-strip{flex:none}\n#world:not(.folded) #page.page,#world:not(.folded) #page.page:has(>.tn-travel){flex:1;min-height:0;padding:0;overflow:auto;overflow-x:hidden;scrollbar-width:thin;scrollbar-color:#ac905558 transparent;scrollbar-gutter:stable}\n#page.page>*+*{margin-top:0}\n#world #page.page>.tn-travel{margin-bottom:0}\n#world .flourish svg{height:auto}\n#world .profile .moon-name{max-width:8em;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}\n#world .spot span{max-width:13em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n#world .spot small{overflow:hidden;text-overflow:ellipsis}\n#world .sync.error{color:var(--danger)}\n#world .sync.pending{color:var(--gold)}\n#world .rank strong,#world .measure b{font-variant-numeric:lining-nums tabular-nums}\n#world.still *,#world.still *:before,#world.still *:after{animation:none!important;transition:none!important}\n#world.still .dust{display:none}\n#world .moon-repair{display:flex;flex-wrap:wrap;gap:12px;padding:10px var(--pad);background:var(--deep)}\n#world .records{font:14px/1.63 var(--sans);color:var(--ink);--line:var(--line-soft)}\n.records>*+*{margin-top:18px}\n#world .moon-book,#world .moon-bench{padding:22px var(--pad) 33px}\n.moon-book>.page-intro{background:none;border:0;border-bottom:1px solid var(--rule);padding:0 0 16px;min-height:0}\n.moon-book>.page-intro :is(.eyebrow,h2),.moon-book>.page-intro::after,.moon-book>.page-intro>.court-sigil{display:none}\n.moon-book>.page-intro .page-subtitle{margin:0}\n#world .moon-book>.page-intro .study-actions{margin:0}\n#world .moon-desk{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:var(--gap);padding:30px 0}\n#world .moon-desk>section{margin-top:0;min-width:0}\n.moon-desk .section-head{font-family:var(--serif)}\n#world .moon-visit .feature{max-width:100%;height:clamp(168px,18cqi,245px);font-family:var(--serif)}\n#world .feature-info>span,#world .feature-info>strong,#world .feature-info>small{max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n#world .scene-info>.eyebrow{margin:0}\n#world .date,#world .measure,.mini-days,#world .sync{font-variant-numeric:tabular-nums}\n#world .sync span{white-space:nowrap}\n#world .mini-days .tiny{min-width:0}\n#world .timeline .schedule span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}\n#world .tn-print svg,.tn-leaf svg{width:100%;height:100%;display:block}\n#world .tn-path{margin-bottom:20px}\n.tn-leaf{aspect-ratio:2.05;overflow:hidden;border-radius:5px;border:1px solid var(--edge)}\n#world .art{pointer-events:none}\n#world .brand i,#world .seal i{font-style:normal}\n#world .home-base>.shortcuts{margin-bottom:0}\n#world .agenda .vacant{font-family:var(--serif)}\n#world .instrument-affairs .ico{height:17px;width:17px}\n#world .wf-feedback{font:14px/1.5 var(--sans)}\n@container (max-width:980px){\n  #world.device:not(.folded){padding-bottom:0}\n  #world #routes{position:relative;inset:auto;order:4;width:100%;flex:none}\n  #world .moon-desk{grid-template-columns:minmax(0,1fr)}\n}\n@container(max-width:690px){\n  #world #page.page{scrollbar-gutter:auto}\n  #world .profile .moon-name{max-width:5.5em}\n  #world .spot span{max-width:8.3em}\n  #world .moon-book,#world .moon-bench{padding:14px var(--pad) 20px}\n  #world .rank{flex-wrap:wrap;row-gap:2px}\n  #world .sync span{max-width:6em;overflow:hidden;text-overflow:ellipsis}\n  #world .date{letter-spacing:0}\n  #world .moon-desk{padding-block:16px 24px}\n}\n@container(max-width:380px){\n  #world .tools{gap:0}\n  #world .sync span{font-size:10px}\n  #world .rank{font-size:12px}\n  #world .brand b{display:none}\n}\n@container(max-width:330px){\n  #world .brand span{font-size:19px}\n  #world .brand .crest{display:none}\n  #world .tools .tiny{width:25px}\n  #world .agenda .mini-days{gap:0;grid-template-columns:18px repeat(7,minmax(0,1fr)) 18px}\n}\n/* 固定六周，独立滚动详情，宽度按弹窗可用空间计算。 */\n#wf-dialog.wf-calendar-dialog{width:min(1180px,96vw);height:min(818px,94dvh);max-height:94dvh;overflow:hidden}\n#wf-dialog.wf-calendar-dialog .dialog-header{flex:none;padding-block:12px}\n#wf-dialog.wf-calendar-dialog .dialog-body{min-height:0;flex:1;padding:14px 20px 16px;overflow:auto;overscroll-behavior:contain}\n#wf-dialog .wf-schedule{height:100%;grid-template-rows:auto minmax(0,1fr);align-items:stretch;gap:12px 18px}\n#wf-dialog .wf-calendar-context{margin:0;align-items:start}\n#wf-dialog .wf-calendar-context dd strong,#wf-dialog .wf-calendar-context dd small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block;max-width:100%}\n#wf-dialog .wf-calendar-context>div,#wf-dialog .wf-calendar-context dd{min-width:0}\n#wf-dialog .wf-schedule-main{display:flex;flex-direction:column;min-height:0;gap:8px}\n#wf-dialog .wf-calendar-nav,#wf-dialog .wf-calendar-legend{flex:none;margin:0}\n#wf-dialog .wf-calendar-board{min-height:0;display:flex;flex-direction:column;flex:1}\n#wf-dialog .wf-calendar-week{flex:none}\n#wf-dialog .wf-month-grid{display:grid;grid-template-rows:repeat(6,minmax(0,1fr));flex:1;min-height:0}\n#wf-dialog .wf-month-grid .wf-day,#wf-dialog .wf-calendar-blank{min-height:0;height:100%;padding:3px 4px;position:relative;overflow:hidden}\n#wf-dialog .wf-month-grid .wf-day-number{flex:none;margin:0 auto;width:24px;height:24px;line-height:24px;font-size:14px}\n#wf-dialog .wf-calendar-entry{min-height:0;white-space:nowrap;overflow:hidden;padding-block:0;font-size:11px;line-height:1.35}\n#wf-dialog .wf-calendar-entry>span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n#wf-dialog .wf-calendar-more{position:absolute;top:3px;right:4px}\n#wf-dialog .wf-calendar-rail{min-height:0;overflow:auto;overscroll-behavior:contain;align-content:start;scrollbar-width:thin;scrollbar-color:var(--cal-line) transparent;padding-inline-end:3px}\n#wf-dialog .wf-day-marks{display:none}\n@media(max-width:820px),(max-height:770px){\n  #wf-dialog .wf-month-grid .wf-day{align-items:center;justify-content:center;gap:2px;padding:0}\n  #wf-dialog .wf-calendar-entry,#wf-dialog .wf-calendar-more{display:none}\n  #wf-dialog .wf-month-grid .wf-day-marks{display:flex;gap:3px;height:5px;align-items:center;justify-content:center;flex:none}\n  #wf-dialog .wf-day-marks i{width:5px;height:5px;border-radius:50%;background:var(--cal-gold)}\n  #wf-dialog .wf-day-marks i.personal{background:var(--cal-jade)}\n  #wf-dialog .wf-calendar-context>div{padding:5px 10px}\n}\n@media(max-width:820px){\n  #wf-dialog.wf-calendar-dialog{height:min(910px,96dvh);max-height:96dvh}\n  #wf-dialog.wf-calendar-dialog .dialog-header{padding:8px 13px}\n  #wf-dialog.wf-calendar-dialog .dialog-body{padding:7px 11px 11px}\n  #wf-dialog .wf-schedule{grid-template-rows:auto auto minmax(145px,1fr);height:100%;gap:9px}\n  #wf-dialog .wf-schedule-main{gap:4px}\n  #wf-dialog .wf-calendar-board{flex:none;height:clamp(228px,36dvh,324px)}\n  #wf-dialog .wf-calendar-rail{padding:0 2px}\n  #wf-dialog .wf-calendar-legend{padding:1px;line-height:1.35}\n  #wf-dialog .wf-calendar-context dd strong{font-size:14px}\n}\n@media(max-width:340px){\n  #wf-dialog .wf-calendar-context{grid-template-columns:repeat(2,minmax(0,1fr))}\n}\n@media(max-height:680px){\n  #wf-dialog .wf-calendar-context{display:none}\n  #wf-dialog .wf-schedule{grid-template-rows:minmax(0,1fr)}\n}\n@media(max-height:680px) and (max-width:820px){\n  #wf-dialog .wf-schedule{grid-template-rows:auto minmax(145px,1fr)}\n}\n@media(max-height:470px) and (min-width:821px){\n  #wf-dialog .wf-schedule{min-height:314px}\n}\n\n#wf-dialog .wf-calendar-week{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));align-items:center;text-align:center}\n#wf-dialog .wf-calendar-week span{padding:4px 0;font:13px/1.35 var(--sans)}\n#world .profile h1{width:fit-content;max-width:100%}\n#world .profile .moon-name{min-width:0;padding-block:.04em}\n#world .profile .seal{flex:none}\n@container (min-width:691px){\n  #world .profile h1{max-width:min(52cqi,8em)}\n  #world .profile h1:has(.moon-name[data-long]){font-size:4.05em}\n  #world .spot .dial{width:50px;height:50px}\n}\n@container (max-width:690px){\n  #world .profile h1{max-width:calc(100% - 8.5rem);font-size:clamp(29px,10.4cqi,57px)}\n  #world .profile h1:has(.moon-name[data-long]){font-size:clamp(24px,8cqi,45px)}\n  #world .spot span{max-width:7em}\n}\n#world .profile .seal i{font-style:normal}\n#world .page .moon-visit .valley-art:before{background-position:center center}\n#world #routes button[aria-current=\"false\"]:not(:hover){text-shadow:none}\n#world .moon-identity-note{font-family:var(--sans);color:var(--muted);font-size:13px}\n\n#world .sync b{font-weight:400}\n#world .seal:has(i:nth-child(3)){height:3.95em}\n#world .feature-info{min-width:0;max-width:100%}\n#world .feature-info>small{line-height:1.4}\n#world .moon-desk .section-head{height:auto;min-height:36px}\n#world .moon-book>.page-intro .study-actions{flex:none}\n#world .page-intro .page-subtitle{max-width:78%}\n#world .tn-legend{min-width:0}\n#world .scene .eyebrow{color:#f5cf89}\n#world .scene .act .textbtn{color:#faedd5}\n#world .scene .act .textbtn:hover{color:#f5cf89}\n#world .moon-desk .instrument-study{background:var(--surface)}\n@container (max-width:1450px){#world .sync b{display:none}}\n@container (max-width:690px){\n  #world .profile h1{max-width:calc(100% - 110px);font-size:clamp(26px,10.1cqi,57px)}\n  #world .profile .seal{font-size:12px}\n  #world .tn-path{margin-bottom:15px}\n  #world .moon-book>.page-intro{display:flex;flex-direction:row;align-items:center;flex-wrap:wrap;gap:6px}\n  #world .moon-book>.page-intro .page-subtitle{max-width:100%;flex:1 1 160px}\n  #world .feature .feature-info>strong{font-size:clamp(17px,4.7cqi,24px)}\n  #world .tn-travel{flex-shrink:0}\n}\n@container (max-width:404px){\n  #world .profile h1{max-width:100%;font-size:clamp(32px,11.85cqi,49px)}\n  #world .spot{top:calc(var(--skyH) - 108px);color:#fff;padding:4px 9px;border-radius:5px;background:#09132180;backdrop-filter:blur(5px)}\n  #world .spot span,#world .spot small{color:#fce6ba;text-shadow:0 1px 5px #112}\n  #world .spot svg{display:none}\n  #world .spot span{max-width:10em;font-size:12px}\n  #world .spot small{margin-bottom:0}\n}\n\n@container (690px < width <= 810px){\n  .shortcuts button{padding-inline:clamp(5px,50% - 5.25em,12%);font-size:14px}\n  .shortcuts .sigil{font-size:11px}\n  .shortcuts button small{font-size:12px}\n}\n@container (max-width:500px) or (690px < width <= 810px){\n  .shortcuts button{--mark-gap:7px}\n  .shortcuts button strong{letter-spacing:0}\n  .shortcuts .moon-machines{font-size:11px}\n}\n@container(max-width:365px){\n  .shortcuts .sigil{display:none}\n  .shortcuts button{padding-inline:clamp(5px,50% - 4.25em,18%)}\n}\n\n/* 酒馆可分给单条消息的宽度往往小于屏幕宽度。以机关令本身为准。 */\n#world .moon-day-number{display:none}\n@container (max-width:420px){\n  #world .home-base .section-head,#world .section-head{height:auto;min-height:36px;flex-wrap:wrap;gap:2px 7px}\n  #world .section-head h2{flex:none;white-space:nowrap;font-size:clamp(16px,5cqi,19px);gap:6px;letter-spacing:.045em}\n  #world .section-head .textbtn{margin-inline-start:auto;letter-spacing:0;gap:3px}\n  #world .scene-info{width:calc(100% - 2 * var(--pad));min-width:0;max-width:none}\n  #world .scene h1{font-size:clamp(24px,14cqi,45px);line-height:1.25}\n  #world .scene-info>p{letter-spacing:.04em;line-height:1.6}\n  #world .act{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:6px}\n  #world .profile .act{grid-template-columns:repeat(2,minmax(0,1fr))}\n  #world .act .mainbtn,#world .act .textbtn{min-width:0;width:100%;justify-content:center;letter-spacing:.02em;white-space:nowrap;min-height:42px}\n  #world .act .mainbtn span{gap:4px;padding-inline:9px;letter-spacing:0}\n  #world .act .textbtn{gap:3px;padding:0}\n  #world .profile .date{max-width:100%;white-space:normal;line-height:1.55;text-align:left}\n  #world .profile .date .ico{flex:none}\n  #world .profile .date>span{min-width:0}\n  #world .course-row{grid-template-columns:minmax(0,1fr);gap:10px;align-items:start}\n  #world .course-row .course-date{display:flex;align-items:baseline;flex-wrap:wrap;gap:3px 9px;font-size:17px;overflow-wrap:anywhere}\n  #world .course-row .course-date small{margin:0}\n  #world .course-row>button{grid-column:1/-1;justify-self:stretch;text-align:center;white-space:nowrap;min-height:40px}\n  #world .wf-path-grid{grid-template-columns:minmax(0,1fr);align-items:start}\n  #world .wf-study-detail .quiet-link{min-height:38px;margin:0}\n}\n@container (max-width:370px){\n  #world .section-head h2 i{display:none}\n  #world .pair{grid-template-columns:minmax(0,1fr)}\n  #world .pair .feature{height:auto;min-height:clamp(143px,47cqi,172px);padding:14px 16px}\n  #world .feature-info{gap:5px}\n  #world .feature .feature-info>strong,#world .feature .feature-info>small,#world .feature .feature-info>span{white-space:normal;overflow-wrap:anywhere;overflow:visible;line-height:1.45;margin:0}\n  #world .feature .feature-info>strong{font-size:clamp(17px,6.4cqi,22px)}\n  #world .feature .feature-info>span{font-size:13px}\n  #world .feature-info b{margin-top:auto;line-height:1.55}\n  #world .feature.lady .art{background-size:cover;background-position:50% 19%}\n  #world .feature.lady:before{background:linear-gradient(90deg,#0b1129ee,#14234186 51%,transparent 83%),linear-gradient(0deg,#10192ebf,transparent 50%)}\n  #world .agenda .mini-days{grid-template-columns:20px repeat(7,minmax(0,1fr)) 20px;gap:0}\n  #world .mini-days button{min-width:0;width:100%;font:14px/1.2 var(--sans);font-variant-numeric:lining-nums tabular-nums;letter-spacing:0}\n  #world .mini-days .chosen{font-weight:700}\n  #world .mini-days .moon-day-number{display:inline}\n  #world .mini-days .moon-day-name{display:none}\n  #world .schedule{gap:8px;padding-inline:3px}\n  #world .schedule time{gap:6px}\n  #world .timeline .schedule span{white-space:normal;line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}\n  #world .schedule .ico{flex:none}\n  #world .agenda #daily{height:auto}\n  #world .agenda .mini-days{height:57px}\n  #world .timeline{min-height:90px}\n  #world .timeline .schedule{height:auto;min-height:43px;padding-block:5px}\n  #world .act .mainbtn,#world .act .textbtn{font-size:14px}\n  #world .act .mainbtn .ico{width:17px}\n}\n@container (max-width:310px){\n  #world{--header:84px}\n  #world #crown{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-template-rows:40px 40px;padding:2px min(10cqi,21px)}\n  #world #crown .brand{margin-inline-start:calc(4cqi - min(10cqi,21px))}\n  #world .brand{grid-column:1 / 3;justify-self:start;gap:4px}\n  #world .brand .crest{display:block;width:23px;height:30px}\n  #world .brand span{font-size:clamp(18px,7cqi,21px)}\n  #world #crown .tools{display:contents}\n  #world #crown .tools .vline{display:none}\n  #world #crown .tools .tiny{grid-row:2;width:100%;height:40px;min-width:0;justify-content:center}\n  #world #crown .tools .tiny svg{width:19px;height:19px}\n  #world #crown .sync{grid-column:3 / 5;grid-row:1;justify-self:end;margin:0;margin-inline-end:calc(4cqi - min(10cqi,21px));gap:4px}\n  #world #crown .sync span{font-size:12px;max-width:none}\n  #world #crown .sync svg{display:block;width:14px}\n  #world .profile .date{font-size:12px}\n  #world .profile .act .textbtn{padding:0}\n  #world .profile .rank>button{font-size:12px;white-space:nowrap}\n  #world .profile .rank strong{font-size:15px}\n  #world .profile .measure{letter-spacing:0;gap:6px;flex-wrap:wrap}\n  #world .scene .act .mainbtn .ico{display:none}\n  #world .section-head .textbtn{font-size:12px}\n}\n@container (max-width:265px){\n  #world #routes{padding-inline:0;gap:0}\n  #world #routes button{font-size:12px;letter-spacing:0}\n  #world #routes button svg{width:18px;height:18px}\n  #world .profile .act .mainbtn .ico,#world .act .textbtn .ico{display:none}\n  #world .act .mainbtn,#world .act .textbtn{font-size:13px;letter-spacing:0}\n  #world .section-head h2{font-size:16px;gap:4px}\n  #world .section-head .textbtn svg{display:none}\n  #world .agenda .mini-days{grid-template-columns:17px repeat(7,minmax(0,1fr)) 17px}\n  #world .mini-days button{font-size:13px}\n  #world .profile .rank{gap:6px}\n  #world .profile .rank>span{letter-spacing:0}\n  #world .profile .rank>span svg{width:16px}\n  #world .tn-travel .section-head .textbtn{letter-spacing:0}\n  .shortcuts{grid-template-columns:minmax(0,1fr)}\n  .shortcuts button+button::before{display:none}\n}\n@container (max-width:220px){\n  #world .section-head h2 svg,#world .act .mainbtn span:before,#world .act .mainbtn span:after{display:none}\n  #world .section-head h2{font-size:15px}\n  #world .agenda .section-head .textbtn{min-height:30px}\n  #world .scene-info>p{font-size:13px;letter-spacing:0}\n  #world .profile .rank{align-items:flex-start;flex-direction:column}\n}\n#wf-dialog .tn-leaf{max-inline-size:100%}\n@media (max-width:480px){\n  #wf-dialog .tn-leaf{width:100%;height:auto}\n}\n\n/* 长会名沿用同一行和原字号，减少文字两侧的空隙。 */\n#wf-dialog .wf-calendar-entry.long-title{column-gap:2px;padding-inline:2px 1px;letter-spacing:-.04em}\n@container (max-width:760px){\n  #world>.puppet-quick-price{position:static;flex:none;margin:0;min-width:0;border-radius:0;border-width:1px 0;background:var(--surface);padding-inline:var(--pad)}\n}\n@container (max-width:420px){\n  #world .profile .bar{margin-inline-end:5px}\n  #world .profile .date .date-stamp{display:inline-block}\n  #world .course-row>div{min-width:0}\n  #world .course-row .course-date{font-variant-numeric:tabular-nums}\n  #world .puppet-options:not(.compact) .puppet-option{flex:1 1 86px}\n  #world .puppet-config,#world .puppet-plan{padding:13px 12px}\n  #world .puppet-config{grid-template-columns:minmax(0,1fr)}\n  #world>.puppet-quick-price{padding:7px;gap:6px}\n  #world .puppet-quick-price>div+div{padding-left:6px}\n}\n@container (max-width:310px){\n  #world .puppet-fields{grid-template-columns:minmax(0,1fr)}\n  #world .puppet-heading,#world .puppet-plan-head{flex-wrap:wrap;gap:7px}\n  #world>.puppet-quick-price strong{font-size:13px;overflow-wrap:anywhere}\n  #world .puppet-plan .puppet-spec div,#world .puppet-plan .puppet-total{flex-wrap:wrap;gap:2px 7px}\n  #world .puppet-plan .puppet-spec dd{margin-left:auto}\n}\n@container (max-width:260px){\n  #world .puppet-config,#world .puppet-plan{padding:12px 9px}\n  #world>.puppet-quick-price{grid-template-columns:minmax(0,1fr);padding:5px 10px;gap:3px}\n  #world .puppet-quick-price>div+div{padding:5px 0 0;border-left:0;border-top:1px solid var(--line)}\n  #world>.puppet-quick-price>div{grid-template-columns:auto 1fr;align-items:baseline;column-gap:4px}\n  #world>.puppet-quick-price small{grid-column:1/-1}\n  #world>.puppet-quick-price strong{text-align:right}\n  #world .puppet-plan .puppet-fees{padding-inline:8px}\n  #world .puppet-plan .puppet-total strong{font-size:15px}\n}\n/* 画面上的明暗遮罩、选中态与局部装饰。面板和表单的配色统一在 theme.css。 */\n:host([data-wanfa-theme=\"wood\"]) :is(.wf-atlas-tab,.wf-city-toggle)[aria-pressed=true]{color:#fff9ea;background:#805325;border-color:#805325}\n#world.day:before{background:repeating-linear-gradient(177deg,#ae6a1c05 0 1px,transparent 2px 7px),linear-gradient(112deg,#f8ecd6,#ebd5b6)}\n.day #crown,.day #routes{background:linear-gradient(105deg,#ead0aa,#fff0d6 45%,#ead3ad);box-shadow:none}\n.day #routes button,.day .brand span,.day .tools .tiny,.day .sync{color:#4f331b;text-shadow:none}\n.day #routes button[aria-current=\"page\"],.day #routes button:hover{color:#784617;background:linear-gradient(0deg,#c2894147,transparent)}\n.day .crest{filter:saturate(1.65) brightness(.62)}\n.day .sync{color:#245b50}\n.day .home-base{background:linear-gradient(180deg,#faebd2,transparent 90%)}\n.day .shortcuts{background:none}\n.day .sigil,.day .mini-days button,.day .schedule,.day .section-head .textbtn{color:#634528}\n.day .mini-days .chosen{color:#753e18;background:#e4bc7c5c}\n.day .panorama{background:#e9d7b8}\n.day .moonart{background-image:var(--art-image,none);background-position:56% 27%}\n.day .profile h1,.day .rank>button,.day .date,.day .measure,.day .measure span+span,.day .profile .textbtn{color:#402e1e;text-shadow:none}\n.day .rank strong,.day .rank>span{color:#8e501a}\n.day .bar{border-color:#ae8857;background:#4e371429}\n.day .bar i{background:linear-gradient(90deg,#7f3c0d,#b7771e,#d89f34)}\n.day .bar:after{background:#fff3e1}\n.day .tiles button{border-color:#b896693d;background:linear-gradient(110deg,#e6ceac,#ffeed7)}\n.day .flourish{color:#b38649}\n.day .daylight,.day .tiny:hover{color:#905c25}\n.day .spot span,.day .spot small,.day .spot svg{color:#543811;filter:drop-shadow(0 2px 3px #fff0d9);text-shadow:0 1px 3px #fff4da,0 0 9px #fff5e0}\n.day .panorama:before{background:linear-gradient(90deg,#fff0d8f7,#faeacbe0 24%,transparent 55%),linear-gradient(0deg,#f8e7c9,transparent 24%)}\n@container (min-width:691px) and (max-width:980px){\n .day .panorama:before{background:linear-gradient(90deg,#fff0d8fa,#faeacbed 34%,transparent 62%),linear-gradient(0deg,#f8e7c9,transparent 24%)}\n}\n.day .sigil:before,.day .sigil:after{border-color:#a76d3888}\n.day .vline{background:linear-gradient(transparent,#805421,transparent)}\n@container (min-width:981px){\n .day #routes{background:none}\n .day .moonart{background-position:55% 18%}\n}\n@container (max-width:690px){\n .day .moonart{background-position:50% 50%}\n .day #routes{background:#f4dfc3}\n .day .panorama:before{background:linear-gradient(0deg,#e9d7b8 0%,#e9d7b8fa 11%,#e9d7b8ce 20%,transparent 49%)}\n .day .spot span,.day .spot small,.day .spot svg{filter:none;text-shadow:none}\n}\n.day .tn-site{background:linear-gradient(#fff4e3,#fae6c9);border-color:#a77e58}\n.day .tn-site:after{border-color:#c1956366}\n.day .tn-legend strong{color:#56371e}.day .tn-legend small{color:#63523f}\n.day .tn-print:after{background:linear-gradient(0deg,#fdefd8 1%,transparent 22%)}\n@container (min-width:691px){\n .day .scene.valley:before{background:linear-gradient(90deg,#1e1023d9,#32212b75 30%,transparent 64%),linear-gradient(0deg,#3f2d39b0,transparent 25%)}\n}\n@container (max-width:860px){\n .day .tn-print:after{background:linear-gradient(90deg,transparent 72%,#fdf0da 99%)}\n}\n@container (max-width:404px){\n  #world.day .spot{background:#fff2dcdc;box-shadow:0 1px 5px #58321a29}\n  #world.day .spot span,#world.day .spot small{color:#543811;text-shadow:none}\n}\n:host([data-wanfa-theme=xuanqing]) #wf-dialog.wf-calendar-dialog{--cal-gold:var(--gold);--cal-jade:var(--jade);--cal-paper:var(--paper);--cal-panel:var(--surface);--cal-hero:var(--surface-raised)}\n/* 墨玉青只覆盖夜间界面。主题键沿用玩家已保存的 xuanqing。 */\n:host([data-wanfa-theme=\"xuanqing\"]) #world:not(.day){\n --night-base:hsl(180 50% 8.43137255%);--night-nav:#091C1C;--night-surface:#122C2B;--night-raised:#1B3533;--night-deep:#081818;--night-line:#2D4C47;--night-muted:#B3BEB6;--night-faint:#9AA9A0;--night-jade:#96B7AA;\n --paper:var(--night-base);--deep:var(--night-deep);--surface:var(--night-surface);--surface-raised:var(--night-raised);--raised:var(--night-raised);\n --ink:#e4dfd4;--moon-text:#e6dfd1;--muted:var(--night-muted);--soft:var(--night-muted);--faint:var(--night-faint);\n --edge:#746650;--line:var(--night-line);--line-soft:color-mix(in srgb,var(--night-line) 71%,var(--night-base));--shade:#05050461;--moon-bg:var(--night-base);\n --jade:var(--night-jade);--accent:var(--night-jade);--gold:#d1bb96;--gold2:#af9468;--wf-border-gold:#73654c;--rule:#c5ae8040;\n --page-surface:var(--night-surface);--page-muted:var(--night-muted);--page-gold:var(--gold);--page-rule:#b89e7642;--page-line:var(--night-line);\n color-scheme:dark;background:var(--night-base);color:var(--ink);border-color:#867358;\n box-shadow:0 15px 46px #0005,0 0 0 3px #b39b7420\n}\n#world:not(.day)::before{\n background:radial-gradient(ellipse 85% 54% at 42% 54%,color-mix(in srgb,var(--night-surface) 58%,transparent),transparent),linear-gradient(130deg,var(--night-base),var(--night-base) 80%,var(--night-nav));\n}\n#world:not(.day)::after{border-color:#c7ab7630}\n#world:not(.day) #crown{background:linear-gradient(102deg,var(--night-nav) 0%,var(--night-base) 53%,var(--night-nav));box-shadow:0 6px 18px #06060438}\n#world:not(.day) #crown:after{background:linear-gradient(90deg,#9980638a,#b5a48878,#8f816650,#b5a48878,#9980638a)}\n#world:not(.day) .panorama,#world:not(.day) .scene{background:var(--night-base)}\n#world:not(.day) .panorama:before,#world:not(.day) .scene:before{\n background:linear-gradient(90deg,color-mix(in srgb,var(--night-deep) 91%,transparent),color-mix(in srgb,var(--night-base) 56%,transparent) 23%,transparent 55%),linear-gradient(0deg,var(--night-base),color-mix(in srgb,var(--night-base) 72%,transparent) 8%,transparent 38%);\n}\n#world:not(.day) .panorama .art,#world:not(.day) .scene>.art{filter:brightness(.745)}\n#world:not(.day) .dust{opacity:.53}\n#world:not(.day) .home-base{background:linear-gradient(var(--night-base),transparent 75%)}\n#world:not(.day) .sub-base{background:linear-gradient(180deg,var(--night-base),transparent 65%)}\n#world:not(.day) .shortcuts{background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--night-raised) 48%,transparent) 38%,color-mix(in srgb,var(--night-raised) 48%,transparent) 62%,transparent)}\n#world:not(.day) .feature{background:var(--night-surface);border-color:#b69d756d;box-shadow:0 8px 17px -10px #02030185}\n#world:not(.day) .feature .art{filter:brightness(.78)}\n#world:not(.day) .feature.lady:before{background:linear-gradient(90deg,var(--night-surface) 0%,color-mix(in srgb,var(--night-surface) 96%,transparent) 35%,color-mix(in srgb,var(--night-surface) 70%,transparent) 43%,transparent 71%),linear-gradient(0deg,color-mix(in srgb,var(--night-base) 55%,transparent),transparent 52%)}\n#world:not(.day) .feature.contest:before{background:linear-gradient(90deg,color-mix(in srgb,var(--night-base) 90%,#2b1e18),color-mix(in srgb,var(--night-base) 58%,transparent) 40%,transparent 79%),linear-gradient(0deg,#1b151360,transparent 59%)}\n#world:not(.day) .feature:is(.valley,.works):before{background:linear-gradient(90deg,var(--night-base),color-mix(in srgb,var(--night-nav) 55%,transparent) 43%,transparent 82%)}\n#world:not(.day) .bar{background:#b3b09d26;border-color:#b3b09d4b}\n#world:not(.day) .bar:after{background:var(--night-nav)}\n#world:not(.day) .measure,#world:not(.day) .rank>button,#world:not(.day) .mini-days button:not(.chosen),#world:not(.day) .schedule,#world:not(.day) .feature-info>span,#world:not(.day) .shortcuts button,#world:not(.day) #routes button:not([aria-current=page]):not(:hover){color:#d3d1ca}\n#world:not(.day) .section-head .textbtn:not(:hover),#world:not(.day) .measure span+span,#world:not(.day) .shortcuts small{color:var(--night-muted)}\n#world:not(.day) .feature-info strong,#world:not(.day) .profile h1{color:#eae3d6}\n#world:not(.day) .rank>span,#world:not(.day) .rank strong,#world:not(.day) .feature-info b,#world:not(.day) .sigil,#world:not(.day) .brand span{color:#d5bf97}\n#world:not(.day) .mainbtn{filter:saturate(.58) brightness(.9)}\n#world:not(.day) .mainbtn:hover{filter:saturate(.68) brightness(.97)}\n#world:not(.day) .flourish,#world:not(.day) .brand .crest,#world:not(.day) .bar i,#world:not(.day) .seal,#world:not(.day) .brand b,#world:not(.day) #routes button[aria-current=page] i{filter:saturate(.58) brightness(.86)}\n#world:not(.day) #routes button[aria-current=page]{background:linear-gradient(0deg,#b49c771c,transparent 83%);text-shadow:none}\n#world:not(.day) .mini-days .chosen{color:#dac39a;background:#b7a27d22;box-shadow:inset 0 0 0 1px #c9a87666}\n#world:not(.day) .moon-book .panel,#world:not(.day) .tn-site{background-color:var(--night-surface)}\n@container (max-width:980px){\n #world:not(.day) #routes{background:linear-gradient(var(--night-surface),var(--night-nav));border-color:var(--night-line)}\n}\n@container (max-width:690px){\n #world:not(.day) .panorama:before{background:linear-gradient(0deg,var(--night-base),color-mix(in srgb,var(--night-base) 78%,transparent) 16%,transparent 49%),linear-gradient(44deg,color-mix(in srgb,var(--night-base) 52%,transparent),transparent 53%)}\n #world:not(.day) .scene:before{background:linear-gradient(0deg,var(--night-base),color-mix(in srgb,var(--night-base) 65%,transparent) 22%,transparent 73%),linear-gradient(65deg,color-mix(in srgb,var(--night-base) 70%,transparent) 12%,transparent 85%)}\n #world:not(.day) .feature.lady:before{background:linear-gradient(90deg,color-mix(in srgb,var(--night-base) 93%,transparent),color-mix(in srgb,var(--night-surface) 64%,transparent) 48%,transparent 82%),linear-gradient(0deg,color-mix(in srgb,var(--night-base) 76%,transparent),transparent 50%)}\n #world:not(.day) .spot{background:color-mix(in srgb,var(--night-nav) 59%,transparent)}\n}\n/* 嫣雨烟私人往来 */\n#wf-dialog.yd-page{\n --yd-silk:#111c26;--yd-shadow:#15202c;--yd-edge:#af9061;--yd-a:#e6c48d;--yd-b:#edd9b8;--yd-text:#f9f0de;--yd-muted:#bdc6ce;--yd-jade:#9ce0d3;--yd-rose:#f3b8c5;\n --yd-line:#eeb87560;--yd-rail:#84715ba6;--yd-node:linear-gradient(155deg,#264441,#142a2d 66%,#142027);--yd-art:#14232a;--yd-halo:#8c9dc023;--yd-face:rgba(18,31,40,.97);--yd-night:#0c151f;\n --yd-mat:radial-gradient(ellipse 120% 180% at 80% -35%,#4337464a,transparent 70%),radial-gradient(ellipse 100% 100% at 10% 130%,#22454263,transparent 65%),linear-gradient(100deg,#101e27,#141d26 50%,#101c25);\n --yd-p:clamp(19px,4.2vw,34px);--yd-font:\"STZhongsong\",\"Noto Serif SC\",\"Source Han Serif SC\",\"SimSun\",serif;--yd-kai:\"STXingkai\",\"华文行楷\",\"STKaiti\",\"KaiTi\",var(--yd-font);\n width:min(688px,94vw);max-height:min(91dvh,900px);border-radius:14px;isolation:isolate;overflow:hidden;\n background:var(--yd-silk);color:var(--yd-text);border:1px solid var(--yd-edge);box-shadow:0 22px 80px #02081487,0 0 0 4px #f6d39210,0 0 0 5px #a3865559;\n}\n:host([data-wanfa-theme=wood]) #wf-dialog.yd-page{\n --yd-silk:#f8edd6;--yd-shadow:#f6eddd;--yd-edge:#ab783f;--yd-a:#854714;--yd-b:#664025;--yd-text:#3a271e;--yd-muted:#6e5b49;--yd-jade:#19584d;--yd-rose:#a24658;--yd-line:#b389554f;--yd-rail:#a6793c7d;\n --yd-node:linear-gradient(145deg,#fff5cb,#f4dfa7 47%,#f9e7c6);--yd-art:#efdfbb;--yd-halo:#99735121;--yd-face:#fcf5e6;--yd-night:#efe0c5;\n --yd-mat:radial-gradient(ellipse at 76% 25%,#fff5e6,transparent 61%),linear-gradient(110deg,#ecd6b1,#f8ecd2 45%,#f1dfc1);\n box-shadow:0 22px 88px #0c101f66,0 0 0 4px #fee2ad4d,0 0 0 5px #9e712c84;\n}\n#wf-dialog.yd-page::backdrop{background:rgba(4,10,18,.76);backdrop-filter:blur(8px) saturate(.72)}\n#wf-dialog.yd-page:after{content:\"\";pointer-events:none;position:absolute;inset:6px;z-index:8;border:1px solid var(--yd-line);border-radius:9px}\n#wf-dialog.yd-page .yd-body{padding:0;position:relative;background:var(--yd-mat);scrollbar-width:thin;scrollbar-color:var(--yd-rail) transparent;overscroll-behavior:contain;overflow-x:hidden;overflow-y:auto;line-height:1.45}\n#wf-dialog.yd-page :is(h2,h3,ol,li,ul,p){margin:0;padding:0}\n#wf-dialog.yd-page h3,#wf-dialog.yd-page strong{font-family:var(--yd-font);font-weight:600}\n.yd-page .yd-close{position:absolute;right:17px;top:17px;width:38px;height:38px;display:grid;place-items:center;padding:0;z-index:12;cursor:pointer;border:1px solid #f7daa881;color:#ffedca;background:#101a24ac;border-radius:50%;box-shadow:inset 0 0 0 3px #ddc9a511;backdrop-filter:blur(9px)}\n.yd-close svg{width:18px;height:18px}\n.yd-page .yd-close:hover{color:white;border-color:#fad28f;background:#152530db}\n.yd-close:focus-visible{outline:1px solid #ffdc89;outline-offset:3px}\n.yd-page .yd-cover{position:relative;isolation:isolate;min-height:218px;display:flex;align-items:center;background:linear-gradient(100deg,#0d1926,#483844);overflow:hidden}\n.yd-page .yd-cover:before{content:\"\";position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(90deg,#101e29f2,#192638d9 27%,#28334963 51%,#24335500 78%),linear-gradient(0deg,#0e1926cb,#17222f00 30%),radial-gradient(ellipse 78% 65% at 70% 1%,#d0becc3d,transparent)}\n.yd-page .yd-picture{position:absolute;inset:0;z-index:0;background:var(--art-portrait,none) right -42px top 17%/85% auto no-repeat;mask-image:linear-gradient(90deg,transparent 41%,#000 62%)}\n.yd-page .yd-tracery{position:absolute;z-index:1;inset:0;pointer-events:none;opacity:.47;background:var(--yd-petals) -133px 61%/328px auto no-repeat,var(--yd-petals) 87% 60%/328px auto no-repeat;mask-image:linear-gradient(90deg,black 0%,transparent 36%,#0004 60%,transparent 90%,black)}\n.yd-page .yd-ink{position:relative;z-index:2;padding:26px 0 28px calc(var(--yd-p) + 8px);display:flex;flex-direction:column;align-items:start;gap:12px;color:#fff4d9;filter:drop-shadow(0 2px 6px #02122066)}\n.yd-page .yd-kicker{display:flex;gap:10px;align-items:center;font:500 14px/1.6 var(--yd-font);color:#ebce9e;letter-spacing:.18em}\n.yd-page .yd-kicker i{display:block;width:4px;height:4px;transform:rotate(45deg);background:#d5ab6e}\n.yd-page .yd-kicker svg{width:21px;height:21px}\n#wf-dialog.yd-page h2#wf-dialog-title{color:#fff4d9;font:400 61px/1.2 var(--yd-kai);letter-spacing:.075em;white-space:nowrap;position:relative;left:-.04em}\n.yd-page .yd-score{display:flex;align-items:center;gap:10px;letter-spacing:.12em;color:#e6decd;font:500 15px/1.3 var(--yd-font)}\n.yd-page .yd-score svg{color:var(--yd-rose);width:21px}\n.yd-page .yd-score b{font:500 27px/1.2 'Georgia','Segoe UI',var(--yd-font);font-variant-numeric:lining-nums tabular-nums;color:#ffdfad;letter-spacing:.05em}\n.yd-page .yd-score b.yd-pending{font:500 16px/1.4 var(--yd-font)}\n.yd-page .yd-motes{position:absolute;inset:0;z-index:1;pointer-events:none;overflow:hidden}\n.yd-page .yd-motes i{position:absolute;left:47%;top:63%;display:block;width:7px;height:11px;border-radius:90% 0 85% 0;background:linear-gradient(110deg,#e9b5cd,#fff2f5);box-shadow:0 0 9px #d7addf8a;transform:rotate(36deg);opacity:.87;animation:drifting 9s ease-in-out infinite alternate}\n.yd-page .yd-motes i:nth-child(2){left:36%;top:22%;scale:.68;animation-delay:-7s}\n.yd-page .yd-motes i:nth-child(3){left:86%;top:70%;scale:.8;animation-delay:-3s}\n.yd-page .yd-motes i:nth-child(4){left:38%;top:81%;scale:.4;animation-delay:-1s}\n.yd-page .yd-motes i:nth-child(5){left:91%;top:93%;scale:1.2;animation-delay:-4s}\n.yd-page .yd-motes i:nth-child(6){left:54%;top:18%;scale:.39;animation-delay:-5s}\n@keyframes drifting{from{transform:translate(9px,-13px) rotate(13deg)}to{transform:translate(-18px,17px) rotate(157deg)}}\n@media(prefers-reduced-motion:reduce){.yd-page .yd-motes i{animation:none}}\n#world.still~#wf-dialog .yd-motes i{animation:none}\n.yd-page .yd-leaf{position:relative;isolation:isolate;padding:25px var(--yd-p) 34px;display:grid;gap:24px;min-height:120px;align-items:center}\n.yd-page .yd-leaf:before{content:\"\";position:absolute;left:0;right:0;top:0;height:1px;background:linear-gradient(90deg,transparent,#ba97699a 14%,#f3dfa8dd 50%,#b0875899 83%,transparent)}\n.yd-page .yd-leaf:after{content:\"\";position:absolute;left:50%;top:0;translate:-50% -50%;height:40px;width:210px;background:var(--yd-wing) no-repeat center/contain;pointer-events:none}\n.yd-page .yd-plan{position:relative;isolation:isolate;overflow:hidden;border-radius:6px;background:var(--yd-art);min-height:110px;box-shadow:0 4px 18px #080f1b14;border:1px solid var(--yd-line)}\n.yd-page .yd-plan:before{content:\"\";inset:4px;position:absolute;pointer-events:none;border:1px solid var(--yd-line);border-radius:3px;z-index:3;mask-image:linear-gradient(90deg,#000,transparent 42%,transparent 75%,#000)}\n.yd-page .yd-plan:after{content:\"\";inset:0 0 0 0;position:absolute;background:linear-gradient(92deg,var(--yd-art),var(--yd-face) 29%,transparent 75%);pointer-events:none;z-index:1}\n.yd-page .yd-location{position:absolute;z-index:0;inset:0 0 0 auto;width:90%;background:var(--yd-petals) right -20px center/150px auto no-repeat}\n.yd-page .yd-lecture .yd-location{background:none}\n.yd-page .yd-lecture .yd-location:before{content:\"\";position:absolute;inset:0;background:var(--art-halls,none) 81% 8.8% / cover no-repeat;opacity:.95}\n.yd-page .yd-plan-copy{position:relative;z-index:2;padding:20px 23px;min-height:110px;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:10px}\n.yd-page .yd-plan-copy div{display:flex;align-items:center;gap:13px;flex-wrap:wrap}\n.yd-page .yd-plan-copy h3{font-size:15px;letter-spacing:.15em;color:var(--yd-b)}\n.yd-page .yd-plan-copy .yd-status{font:500 12.5px/1.5 var(--sans);letter-spacing:.08em;padding:2px 9px;border-radius:4px;display:flex;align-items:center;gap:6px;color:var(--yd-jade);background:color-mix(in srgb,var(--yd-jade) 10%,transparent);border:1px solid color-mix(in srgb,var(--yd-jade) 34%,transparent)}\n.yd-page .yd-status:before{content:\"\";border-radius:50%;background:currentColor;width:5px;height:5px;box-shadow:0 0 6px color-mix(in srgb,var(--yd-jade) 54%,transparent)}\n.yd-page .yd-plan-copy p{display:flex;align-items:center;gap:8px;color:var(--yd-text);letter-spacing:.06em;font-size:22px;line-height:1.33}\n.yd-page .yd-plan-copy p svg{color:var(--yd-a);height:21px;width:20px;flex:none}\n.yd-page .yd-plan-copy p strong{overflow-wrap:anywhere}\n.yd-page .yd-plan-copy p:has(strong[data-long]){max-width:65%;font-size:16px}\n.yd-page .yd-heading{display:flex;align-items:center;justify-content:center;gap:13px;font-size:19px;letter-spacing:.18em;color:var(--yd-text)}\n.yd-page .yd-heading>span{text-indent:.18em}\n.yd-page .yd-spray{color:var(--yd-a);height:22px;width:86px;opacity:.87}\n.yd-page .yd-spray:first-child{transform:scaleX(-1)}\n#wf-dialog.yd-page .yd-steps{list-style:none;display:flex;align-items:center;justify-content:center;gap:clamp(70px,16vw,134px);padding:21px 0 3px}\n.yd-page .yd-node{display:flex;align-items:center;gap:16px;position:relative;min-width:0}\n.yd-page .yd-token{display:grid;place-items:center;width:52px;aspect-ratio:1;color:var(--yd-a);background:var(--yd-node);border-radius:50%;border:1px solid var(--yd-edge);position:relative;box-shadow:inset 0 0 0 3px var(--yd-shadow),inset 0 0 0 4px var(--yd-line),0 0 22px var(--yd-halo);flex:none}\n.yd-page .yd-token svg{width:53%;height:53%;stroke-width:1.55}\n.yd-page .yd-token:before,.yd-page .yd-token:after{content:\"\";position:absolute;width:6px;height:6px;transform:rotate(45deg);background:var(--yd-edge);border:1px solid var(--yd-a)}\n.yd-page .yd-token:before{top:-4px}\n.yd-page .yd-token:after{bottom:-4px}\n.yd-page .yd-nodecopy{display:grid;gap:6px}\n.yd-page .yd-nodecopy strong{font:600 18px/1.35 var(--yd-font);color:var(--yd-text);letter-spacing:.09em}\n.yd-page .yd-nodecopy small,.yd-page .yd-sides li small{display:flex;align-items:center;gap:6px;font:normal 13px/1.3 var(--sans);color:var(--yd-jade);letter-spacing:.06em}\n.yd-page .yd-nodecopy small svg{height:15px;width:15px}\n.yd-page .yd-node+.yd-node:before{content:\"\";position:absolute;left:calc(-1 * (clamp(70px,16vw,134px) - 17px));width:calc(clamp(70px,16vw,134px) - 34px);top:50%;height:1px;background:linear-gradient(90deg,transparent,var(--yd-edge),transparent)}\n.yd-page .yd-node+.yd-node:after{content:\"\";position:absolute;left:calc(-1 * (clamp(70px,16vw,134px) / 2) - 3px);top:calc(50% - 3px);width:6px;height:6px;transform:rotate(45deg);border:1px solid var(--yd-edge);box-shadow:0 0 0 3px var(--yd-shadow);background:var(--yd-a)}\n#wf-dialog.yd-page .yd-many{justify-content:space-around;gap:14px}\n.yd-page .yd-many .yd-node:before,.yd-page .yd-many .yd-node:after{display:none}\n.yd-page .yd-empty{display:flex;align-items:center;gap:.8em;justify-content:center;color:var(--yd-muted);font:16px var(--yd-font)}\n.yd-page .yd-sides ul{list-style:none}\n#wf-dialog.yd-page .yd-sides li{display:flex;align-items:center;gap:9px;color:var(--yd-a);padding:10px 1em 0}\n.yd-page .yd-sides li span{flex:1;color:var(--yd-text);font:16px var(--yd-font)}\n\n\n:host([data-wanfa-theme=wood]) #wf-dialog.yd-page .yd-cover{background:linear-gradient(120deg,#f2debe,#f0dfd3)}\n:host([data-wanfa-theme=wood]) #wf-dialog.yd-page .yd-cover:before{background:linear-gradient(90deg,#f9efdbeb,#f4e3d2dd 29%,#f9efdf42 52%,transparent 75%),linear-gradient(0deg,#f1e5d79a,transparent 30%)}\n:host([data-wanfa-theme=wood]) .yd-ink{filter:none}\n:host([data-wanfa-theme=wood]) #wf-dialog.yd-page h2#wf-dialog-title,:host([data-wanfa-theme=wood]) .yd-ink .yd-score{color:#422922}\n:host([data-wanfa-theme=wood]) .yd-ink .yd-kicker,:host([data-wanfa-theme=wood]) .yd-ink .yd-score b{color:var(--yd-a)}\n:host([data-wanfa-theme=wood]) .yd-page .yd-tracery{filter:brightness(.65)}\n:host([data-wanfa-theme=wood]) .yd-page .yd-close{background:#fffaeade;border-color:#a37541bd;color:#56341b}\n@media(max-width:590px){\n #wf-dialog.yd-page{--yd-p:18px}\n .yd-page .yd-cover{min-height:182px}\n .yd-page .yd-picture{background-size:max(94%,373px) auto;background-position:left calc(50% + 55px) top 15.5%;mask-image:linear-gradient(90deg,transparent 38%,#000 65%)}\n .yd-page .yd-ink{padding:24px 0 24px calc(var(--yd-p) + 6px);gap:12px}\n .yd-page .yd-kicker{font-size:12px;letter-spacing:.09em;gap:7px}\n #wf-dialog.yd-page h2#wf-dialog-title{font-size:clamp(36px,10vw,50px);letter-spacing:.035em}\n .yd-page .yd-score{gap:6px;font-size:13px;letter-spacing:.02em}\n .yd-page .yd-score b{font-size:23px}\n .yd-page .yd-score b.yd-pending{font-size:13px}\n .yd-page .yd-score svg,.yd-page .yd-kicker svg{width:16px;height:16px}\n .yd-page .yd-close{right:12px;top:12px;width:34px;height:34px}\n .yd-page .yd-leaf{padding-block:21px 28px;gap:19px}\n .yd-page .yd-leaf:after{width:152px;height:32px}\n .yd-page .yd-plan-copy{padding:16px;min-height:98px;gap:8px}\n .yd-page .yd-plan{min-height:98px}\n .yd-page .yd-plan-copy p{font-size:18px;gap:5px}\n .yd-page .yd-plan-copy div{gap:7px}\n .yd-page .yd-plan-copy h3{font-size:14px;letter-spacing:.06em}\n .yd-page .yd-status{padding:1px 6px;font-size:11px}\n .yd-page .yd-location{width:95%}\n .yd-page .yd-lecture .yd-location:before{background-size:auto 330%;background-position:63% 3%}\n .yd-page .yd-plan:after{background:linear-gradient(90deg,var(--yd-art),var(--yd-face) 25%,transparent 90%)}\n .yd-page .yd-heading{font-size:17px;letter-spacing:.11em;gap:8px}\n .yd-page .yd-spray{width:52px}\n #wf-dialog.yd-page .yd-steps{gap:36px;justify-content:space-around;padding:17px 5px 0}\n .yd-page .yd-token{width:38px}\n .yd-page .yd-node{gap:10px}\n .yd-page .yd-nodecopy strong{font-size:15px;letter-spacing:.045em}\n .yd-page .yd-nodecopy small{font-size:12px}\n .yd-page .yd-node+.yd-node:before{display:none}\n .yd-page .yd-node+.yd-node:after{display:none}\n #wf-dialog.yd-page .yd-many{gap:10px}\n #wf-dialog.yd-page .yd-many li{flex-direction:column;text-align:center}\n #wf-dialog.yd-page .yd-many li small{justify-content:center}\n}\n@media(max-width:368px){\n .yd-page .yd-picture{background-position:left calc(50% + 43px) top 16%}\n #wf-dialog.yd-page .yd-steps{gap:12px;padding-inline:0}\n .yd-page .yd-node{gap:7px}\n .yd-page .yd-token{width:33px}\n .yd-page .yd-nodecopy strong{font-size:14px;letter-spacing:.03em}\n .yd-page .yd-cover{min-height:162px}\n .yd-page .yd-score{flex-wrap:wrap;max-width:146px}\n .yd-page .yd-ink{padding:16px 0 16px 20px;gap:10px}\n}\n@media(max-height:600px){\n .yd-page .yd-cover{min-height:148px}\n .yd-page .yd-ink{padding-block:18px;gap:6px}\n .yd-page .yd-leaf{padding-block:18px 24px;gap:14px}\n .yd-page .yd-plan,.yd-page .yd-plan-copy{min-height:84px}\n .yd-page .yd-plan-copy{padding-block:12px}\n #wf-dialog.yd-page .yd-steps{padding-top:12px}\n}\n/* 弹窗卷首、装饰与响应布局。背景资源由弹窗按场景加载。 */\n#wf-dialog.fp-show{--yd-petals:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%22-100%20-100%20200%20200%22%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%23d7b383%22%20opacity%3D%22.45%22%20stroke-width%3D%22.38%22%3E%3Ccircle%20r%3D%2287%22%2F%3E%3Ccircle%20r%3D%2292%22%2F%3E%3Ccircle%20r%3D%2294%22%20stroke-dasharray%3D%22.6%201.4%22%2F%3E%3Cg%20transform%3D%22rotate(0)%22%3E%3Cpath%20d%3D%22M0-92Q-8-72-20-64Q-6-30%200%200Q8-36%2020-64Q6-75%200-92ZM0-86Q-6-72-11-67Q-6-43%200-33Q7-41%2011-67Q5-75%200-86ZM0-54L10-42L0-11L-10-42ZM0-64L-3-58%200-53%203-58Z%22%2F%3E%3Ccircle%20cy%3D%22-86%22%20r%3D%221.5%22%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%22rotate(30)%22%3E%3Cpath%20d%3D%22M0-92Q-8-72-20-64Q-6-30%200%200Q8-36%2020-64Q6-75%200-92ZM0-86Q-6-72-11-67Q-6-43%200-33Q7-41%2011-67Q5-75%200-86ZM0-54L10-42L0-11L-10-42ZM0-64L-3-58%200-53%203-58Z%22%2F%3E%3Ccircle%20cy%3D%22-86%22%20r%3D%221.5%22%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%22rotate(60)%22%3E%3Cpath%20d%3D%22M0-92Q-8-72-20-64Q-6-30%200%200Q8-36%2020-64Q6-75%200-92ZM0-86Q-6-72-11-67Q-6-43%200-33Q7-41%2011-67Q5-75%200-86ZM0-54L10-42L0-11L-10-42ZM0-64L-3-58%200-53%203-58Z%22%2F%3E%3Ccircle%20cy%3D%22-86%22%20r%3D%221.5%22%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%22rotate(90)%22%3E%3Cpath%20d%3D%22M0-92Q-8-72-20-64Q-6-30%200%200Q8-36%2020-64Q6-75%200-92ZM0-86Q-6-72-11-67Q-6-43%200-33Q7-41%2011-67Q5-75%200-86ZM0-54L10-42L0-11L-10-42ZM0-64L-3-58%200-53%203-58Z%22%2F%3E%3Ccircle%20cy%3D%22-86%22%20r%3D%221.5%22%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%22rotate(120)%22%3E%3Cpath%20d%3D%22M0-92Q-8-72-20-64Q-6-30%200%200Q8-36%2020-64Q6-75%200-92ZM0-86Q-6-72-11-67Q-6-43%200-33Q7-41%2011-67Q5-75%200-86ZM0-54L10-42L0-11L-10-42ZM0-64L-3-58%200-53%203-58Z%22%2F%3E%3Ccircle%20cy%3D%22-86%22%20r%3D%221.5%22%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%22rotate(150)%22%3E%3Cpath%20d%3D%22M0-92Q-8-72-20-64Q-6-30%200%200Q8-36%2020-64Q6-75%200-92ZM0-86Q-6-72-11-67Q-6-43%200-33Q7-41%2011-67Q5-75%200-86ZM0-54L10-42L0-11L-10-42ZM0-64L-3-58%200-53%203-58Z%22%2F%3E%3Ccircle%20cy%3D%22-86%22%20r%3D%221.5%22%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%22rotate(180)%22%3E%3Cpath%20d%3D%22M0-92Q-8-72-20-64Q-6-30%200%200Q8-36%2020-64Q6-75%200-92ZM0-86Q-6-72-11-67Q-6-43%200-33Q7-41%2011-67Q5-75%200-86ZM0-54L10-42L0-11L-10-42ZM0-64L-3-58%200-53%203-58Z%22%2F%3E%3Ccircle%20cy%3D%22-86%22%20r%3D%221.5%22%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%22rotate(210)%22%3E%3Cpath%20d%3D%22M0-92Q-8-72-20-64Q-6-30%200%200Q8-36%2020-64Q6-75%200-92ZM0-86Q-6-72-11-67Q-6-43%200-33Q7-41%2011-67Q5-75%200-86ZM0-54L10-42L0-11L-10-42ZM0-64L-3-58%200-53%203-58Z%22%2F%3E%3Ccircle%20cy%3D%22-86%22%20r%3D%221.5%22%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%22rotate(240)%22%3E%3Cpath%20d%3D%22M0-92Q-8-72-20-64Q-6-30%200%200Q8-36%2020-64Q6-75%200-92ZM0-86Q-6-72-11-67Q-6-43%200-33Q7-41%2011-67Q5-75%200-86ZM0-54L10-42L0-11L-10-42ZM0-64L-3-58%200-53%203-58Z%22%2F%3E%3Ccircle%20cy%3D%22-86%22%20r%3D%221.5%22%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%22rotate(270)%22%3E%3Cpath%20d%3D%22M0-92Q-8-72-20-64Q-6-30%200%200Q8-36%2020-64Q6-75%200-92ZM0-86Q-6-72-11-67Q-6-43%200-33Q7-41%2011-67Q5-75%200-86ZM0-54L10-42L0-11L-10-42ZM0-64L-3-58%200-53%203-58Z%22%2F%3E%3Ccircle%20cy%3D%22-86%22%20r%3D%221.5%22%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%22rotate(300)%22%3E%3Cpath%20d%3D%22M0-92Q-8-72-20-64Q-6-30%200%200Q8-36%2020-64Q6-75%200-92ZM0-86Q-6-72-11-67Q-6-43%200-33Q7-41%2011-67Q5-75%200-86ZM0-54L10-42L0-11L-10-42ZM0-64L-3-58%200-53%203-58Z%22%2F%3E%3Ccircle%20cy%3D%22-86%22%20r%3D%221.5%22%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%22rotate(330)%22%3E%3Cpath%20d%3D%22M0-92Q-8-72-20-64Q-6-30%200%200Q8-36%2020-64Q6-75%200-92ZM0-86Q-6-72-11-67Q-6-43%200-33Q7-41%2011-67Q5-75%200-86ZM0-54L10-42L0-11L-10-42ZM0-64L-3-58%200-53%203-58Z%22%2F%3E%3Ccircle%20cy%3D%22-86%22%20r%3D%221.5%22%2F%3E%3C%2Fg%3E%3C%2Fg%3E%3C%2Fsvg%3E\");--yd-wing:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20234%2040%22%3E%3Cpath%20d%3D%22M4%2020%20H77%20L85%2016H102M38%2023H64L70%2019M74%2030L83%2024H111M54%2013H68L73%209H89L96%2014M106%2016L91%208L101%2021%20113%2027M52%2018H68M81%2021L105%2021%22%20stroke%3D%22%23d7b278%22%20stroke-width%3D%22.92%22%20fill%3D%22none%22%2F%3E%3Cpath%20d%3D%22M36%2020L40%2018L44%2020L40%2022ZM76%2020L85%2017L80%2020L85%2023Z%20M118%2020%20Q106%208%2098%209Q100%2017%20118%2025%20Q106%2020%2097%2023Q108%2029%20118%2027%22%20fill%3D%22%23f9d79d%22%2F%3E%3Cg%20transform%3D%22translate(234%2C0)%20scale(-1%201)%22%3E%3Cpath%20d%3D%22M4%2020%20H77%20L85%2016H102M38%2023H64L70%2019M74%2030L83%2024H111M54%2013H68L73%209H89L96%2014M106%2016L91%208L101%2021%20113%2027M52%2018H68M81%2021L105%2021%22%20stroke%3D%22%23d7b278%22%20stroke-width%3D%22.92%22%20fill%3D%22none%22%2F%3E%3Cpath%20d%3D%22M36%2020L40%2018L44%2020L40%2022ZM76%2020L85%2017L80%2020L85%2023Z%20M118%2020%20Q106%208%2098%209Q100%2017%20118%2025%20Q106%2020%2097%2023Q108%2029%20118%2027%22%20fill%3D%22%23f9d79d%22%2F%3E%3C%2Fg%3E%3Cpath%20fill%3D%22%23132935%22%20stroke%3D%22%23ebbc79%22%20d%3D%22M117%203L129%2020L117%2034L105%2020Z%22%2F%3E%3Cpath%20fill%3D%22%239bdfd2%22%20stroke%3D%22%23fff2d0%22%20d%3D%22M117%209L123%2020L117%2029L111%2020Z%22%2F%3E%3Cpath%20d%3D%22M117%209L117%2029L111%2020Z%22%20fill%3D%22%23438c8b%22%2F%3E%3C%2Fsvg%3E\")}\n:host{\n --fp-bg:#101d27;--fp-plate:#172733;--fp-ink:#fff3da;--fp-fg:#ece6d9;--fp-mute:#b5c3c7;--fp-gold:#efc986;--fp-pale:#ffdfaa;--fp-hair:#cbab734b;--fp-line:#a88a5e;--fp-jade:#9be7d7;--fp-red:#ffae92;--fp-head:#122131;--fp-lower:#1f303c;--fp-paper:radial-gradient(ellipse 95% 75% at -12% 110%,#25484177,transparent),radial-gradient(ellipse 80% 85% at 105% 0%,#6c4c482e,transparent),linear-gradient(145deg,#13232d,#111e29 67%,#121d27);\n --fp-card:linear-gradient(112deg,#243d3d80,#152530ad),#13232e;--fp-glint:#fbd49413;--fp-shadow:#020a1226;--fp-tint:#172b35;--fp-field:#0e1a23;\n --fp-serif:\"STZhongsong\",\"Noto Serif SC\",\"Songti SC\",\"Source Han Serif SC\",\"SimSun\",serif;--fp-kai:\"STXingkai\",\"华文行楷\",\"STKaiti\",\"KaiTi\",var(--fp-serif);\n --fp-sans:\"Microsoft YaHei\",\"PingFang SC\",\"Noto Sans SC\",sans-serif;\n --fp-fontnum:\"Segoe UI\",Arial,\"Microsoft YaHei\",sans-serif;\n}\n:host([data-wanfa-theme=\"wood\"]){\n --fp-bg:#f7e8d0;--fp-plate:#f7ebd5;--fp-ink:#372318;--fp-fg:#4c3527;--fp-mute:#715942;--fp-gold:#8b501e;--fp-pale:#6c390e;--fp-hair:#96612452;--fp-line:#ab773b;--fp-jade:#1a6256;--fp-red:#9f351b;--fp-head:#f7ead4;--fp-lower:#fbf0da;--fp-paper:radial-gradient(ellipse at 78% 42%,#fff6e6,transparent 68%),linear-gradient(120deg,#eed6af,#fbf0db 41%,#f1dcb9);--fp-card:linear-gradient(115deg,#f5e0bdcc,#fff6e5ad),#f7eacc;--fp-glint:#ac742811;--fp-shadow:#94642215;--fp-tint:#f6e5c8;--fp-field:#fff7e8;\n}\n#wf-dialog.fp-show[open]{\n transform:none;translate:none;animation:none;position:fixed;inset:0;margin:auto;max-height:calc(100dvh - 28px);\n max-width:calc(100vw - 24px);overflow:hidden;isolation:isolate;box-shadow:0 22px 80px #02081487,0 0 0 4px #f6d39215,0 0 0 5px #a3865559;\n}\n#wf-dialog.fp-show::backdrop{background:rgba(4,11,18,.79);backdrop-filter:blur(8px) saturate(.69)}\n#wf-dialog.fp-show.fp-folio[open]{\n --side:clamp(23px,4vw,34px);--fp-gap:18px;\n width:min(700px,93.8vw);border-radius:14px;border:1px solid var(--fp-line);\n background:var(--fp-bg);color:var(--fp-fg);display:flex;flex-direction:column;padding:0;\n}\n#wf-dialog.fp-folio:after{\n content:\"\";pointer-events:none;position:absolute;inset:6px;z-index:9;border:1px solid var(--fp-hair);border-radius:9px;\n}\n#wf-dialog.fp-show .fp-body.dialog-body{\n margin:0;padding:0;background:var(--fp-paper);scrollbar-width:thin;scrollbar-color:var(--fp-hair) transparent;\n position:relative;min-height:0;flex:1 1 auto;overscroll-behavior:contain;overflow-x:hidden;overflow-y:auto;\n color:var(--fp-fg);font:400 15px/1.65 var(--fp-sans);letter-spacing:.01em;text-align:left;overflow-wrap:anywhere;\n}\n#wf-dialog.fp-show .fp-body :is(h2,h3,h4,p,ul,ol,li,dl,dt,dd,article,section){margin:0;padding:0;max-width:none;min-width:0}\n#wf-dialog.fp-show .fp-body :is(h2,h3,h4){color:var(--fp-ink);font-family:var(--fp-serif);font-size:19px;line-height:1.45;font-weight:600;letter-spacing:.055em}\n#wf-dialog.fp-show .fp-body :is(p,li,dd){font-size:inherit;color:var(--fp-fg);line-height:1.68}\n#wf-dialog.fp-show .fp-body small{font:400 13px/1.55 var(--fp-sans);letter-spacing:.045em;color:var(--fp-mute)}\n#wf-dialog.fp-show :is(.fp-close,.yd-close){position:absolute;right:17px;top:17px;width:38px;height:38px;display:grid;place-items:center;padding:0;z-index:12;cursor:pointer;border:1px solid #f7daa88c;color:#ffedca;background:#101a24b8;border-radius:50%;box-shadow:inset 0 0 0 3px #ddc9a511;backdrop-filter:blur(9px);transition:background .2s,color .2s}\n:host([data-wanfa-theme=wood]) #wf-dialog.fp-show :is(.fp-close,.yd-close){color:#422511;background:#fff4dfeb;border-color:#ad723e9e}\n#wf-dialog.fp-show :is(.fp-close,.yd-close):hover{border-color:var(--fp-gold);color:var(--fp-pale);background:var(--fp-tint)}\n#wf-dialog.fp-show .fp-close svg{width:18px;height:18px}\n#wf-dialog.fp-show :is(button,select,input,summary):focus-visible{outline:2px solid var(--fp-jade);outline-offset:3px}\n#wf-dialog.fp-show .fp-icon{display:inline-block;flex:none;width:19px;height:19px;color:var(--fp-gold);vertical-align:middle}\n.fp-folio .fp-cover{position:relative;isolation:isolate;display:flex;align-items:center;min-height:170px;background:var(--fp-head);border-bottom:1px solid var(--fp-line);z-index:2}\n.fp-cover:before{content:\"\";position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,var(--fp-head) 1%,color-mix(in srgb,var(--fp-head) 86%,transparent) 26%,transparent 75%),linear-gradient(0deg,color-mix(in srgb,var(--fp-bg) 62%,transparent),transparent 33%);z-index:1}\n.fp-illustration{position:absolute;inset:0 0 0 auto;width:94%;background:var(--folio-art,none) no-repeat 62% 43%/cover;mask-image:linear-gradient(90deg,transparent,black 41%)}\n.fp-folio[data-scene=task] .fp-illustration{background-image:var(--folio-art,none);background-position:72% 97%}\n.fp-folio[data-scene=book] .fp-illustration{background-image:var(--folio-art,none);background-position:78% 49%}\n.fp-folio[data-scene=lotus] .fp-illustration{background-image:var(--folio-art,none);background-position:76% 5%}\n.fp-folio[data-scene=crane] .fp-illustration{background-image:var(--folio-art,none);background-position:58% 93.8%;width:87%}\n.fp-folio[data-scene=arena] .fp-illustration{background-image:var(--folio-art,none);background-position:62% 4%;width:88%}\n.fp-folio[data-scene=valley] .fp-illustration{background-image:var(--folio-art,none);background-position:68% 50%}\n.fp-folio:not([data-scene=palace],[data-scene=system]) .fp-illustration{background-size:max(100%,545px) auto}\n.fp-folio .fp-cover .fp-lace{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:2;opacity:.18;mask-image:linear-gradient(90deg,black,transparent 35%)}\n.fp-folio .fp-lace:before{content:\"\";position:absolute;inset:50% auto auto 4%;translate:-50% -50%;width:305px;aspect-ratio:1;background:var(--yd-petals) center/contain no-repeat;animation:fp-turn 160s linear infinite}\n.fp-folio .fp-copy{position:relative;z-index:4;display:flex;flex-direction:column;gap:10px;align-items:start;padding:25px 0 23px calc(var(--side) + 6px);max-width:82%;text-shadow:0 2px 8px #0b192294;isolation:isolate}\n.fp-folio .fp-copy:before{content:\"\";position:absolute;inset:0 -17% 0 0;background:radial-gradient(ellipse 65% 50% at 40% 51%,var(--fp-head) 12%,transparent 95%);z-index:-1;opacity:.55}\n:host([data-wanfa-theme=wood]) .fp-folio .fp-copy{text-shadow:0 2px 8px #fff0d888}\n:host([data-wanfa-theme=wood]) .fp-folio .fp-copy:before{opacity:.82}\n:host([data-wanfa-theme=wood]) .fp-folio .fp-lace{filter:brightness(.55)}\n.fp-caption,.fp-attrs,.fp-attr,.fp-tag{display:flex;align-items:center}\n.fp-caption{color:var(--fp-gold);font:600 14px/1.5 var(--fp-serif);letter-spacing:.13em;gap:9px}\n.fp-caption .fp-dot{width:4px;height:4px;transform:rotate(45deg);background:currentColor;flex:none}\n#wf-dialog.fp-folio .fp-cover h2#wf-dialog-title{font:400 45px/1.16 var(--fp-kai);letter-spacing:.05em;color:var(--fp-ink);overflow-wrap:anywhere;text-wrap:balance}\n#wf-dialog.fp-folio[data-length=medium] .fp-cover h2#wf-dialog-title{font-size:36px}\n#wf-dialog.fp-folio[data-length=long] .fp-cover h2#wf-dialog-title{font-size:29px}\n.fp-attrs{flex-wrap:wrap;gap:7px 15px;font:500 14px/1.6 var(--fp-sans);color:var(--fp-ink);letter-spacing:.04em}\n.fp-attr{gap:6px}\n.fp-tag{border:1px solid var(--fp-hair);background:color-mix(in srgb,var(--fp-gold) 8%,var(--fp-bg) 52%);color:var(--fp-pale);padding:1px 9px;border-radius:4px;gap:7px;font:500 13px/1.6 var(--fp-sans);letter-spacing:.06em;white-space:nowrap;text-shadow:none}\n.fp-tag.live{background:color-mix(in srgb,var(--fp-jade) 8%,var(--fp-bg) 88%);color:var(--fp-jade);border-color:color-mix(in srgb,currentColor 40%,transparent)}\n.fp-tag.live:before,.fp-tag.warm:before{content:\"\";height:5px;width:5px;border-radius:100%;background:currentColor;box-shadow:0 0 7px currentColor}\n.fp-tag.grade{border-color:var(--fp-line);color:var(--fp-pale)}\n.fp-tag.warm{color:var(--fp-red)}\n.fp-cover .fp-jewel{color:var(--fp-gold);height:29px;width:188px;position:absolute;bottom:0;left:50%;z-index:3;transform:translate(-50%,50%);pointer-events:none}\n#wf-dialog.fp-show .fp-jewel svg{width:100%;height:100%;filter:drop-shadow(0 1px 2px #351a071c)}\n.fp-dust{position:absolute;pointer-events:none;z-index:3;inset:0;overflow:hidden}\n.fp-dust i{display:block;width:3px;aspect-ratio:1;position:absolute;background:#ffdf9e;left:calc(30% + var(--i)*8.6%);bottom:18%;border-radius:100%;box-shadow:0 0 7px #ffd68e;animation:fp-dust 8s infinite ease-in-out;animation-delay:calc(var(--i)*-1.875s)}\n.fp-dust i:nth-child(2n){width:5px;filter:blur(.5px);animation-duration:10s;clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%)}\n.fp-folio[data-scene=valley] .fp-dust i{border-radius:90% 10% 90% 10%;width:6px;height:11px;clip-path:none;background:#ffcbd7;box-shadow:0 1px 10px #f8bddb9c;animation-direction:reverse}\n@keyframes fp-dust{0%{opacity:0;transform:translate(0,32px) rotate(0)}35%{opacity:.88}65%{opacity:.5}100%{opacity:0;transform:translate(-22px,-160px) rotate(120deg)}}\n@keyframes fp-turn{to{rotate:360deg}}\n@keyframes fp-appear{from{opacity:.05;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}\n#wf-dialog.fp-folio .fp-body{animation:fp-appear .25s ease-out}\n.fp-leaf{padding:27px var(--side) 28px;display:flex;flex-direction:column;gap:var(--fp-gap);min-height:110px;position:relative;isolation:isolate}\n.fp-leaf:before{content:\"\";position:absolute;inset:auto -116px -120px auto;z-index:-1;width:328px;height:328px;background:var(--yd-petals) center/contain no-repeat;opacity:.11;pointer-events:none}\n.fp-leaf{overflow:hidden}\n:host([data-wanfa-theme=wood]) .fp-leaf:before{filter:brightness(.52)}\n#wf-dialog.fp-folio .fp-leaf .fp-heading{display:flex;align-items:center;justify-content:center;gap:14px;font:600 19px/1.4 var(--fp-serif);letter-spacing:.12em;color:var(--fp-ink);text-align:center}\n#wf-dialog.fp-folio .fp-heading:after{display:none}\n#wf-dialog.fp-show svg.fp-wing{width:84px;height:18px;color:var(--fp-line);flex:none}\n.fp-wing:last-child{transform:scaleX(-1)}\n#wf-dialog.fp-folio .fp-body .dialog-section{display:flex;flex-direction:column;padding:0;gap:13px;border:0;background:transparent}\n#wf-dialog.fp-folio .fp-body :is(.dialog-facts,.wf-nested-facts){display:grid;grid-template-columns:minmax(82px,21%) minmax(0,1fr);align-items:baseline;gap:8px 12px;width:100%;font:400 15px/1.66 var(--fp-sans);margin:0;padding:0}\n#wf-dialog.fp-folio .fp-body :is(.dialog-facts,.wf-nested-facts) dt,.fp-entry>small{color:var(--fp-mute);font:400 14px/1.6 var(--fp-sans)}\n#wf-dialog.fp-folio .fp-body :is(.dialog-facts,.wf-nested-facts) dd{color:var(--fp-fg);font-size:15px}\n.fp-entry{display:grid;grid-template-columns:minmax(82px,21%) minmax(0,1fr);gap:8px 12px;align-items:baseline}\n.fp-entry+.fp-entry{margin-top:calc(8px - var(--fp-gap))}\n#wf-dialog.fp-show .fp-body :is(.dialog-note,.fp-subtle,.wf-form-help){font-size:13px;line-height:1.65;color:var(--fp-mute);letter-spacing:.01em;background:none;border:0}\n#wf-dialog.fp-show .fp-body .fp-subtle-group .fp-heading{display:none}\n#wf-dialog.fp-folio .fp-body :is(.fp-short,.fp-subtle-group) .dialog-facts{padding-top:12px;border-top:1px solid var(--fp-hair)}\n#wf-dialog.fp-folio .fp-body .fp-short .fp-heading{display:none}\n#wf-dialog.fp-folio .fp-body .fp-subtle-group :is(dt,dd){color:var(--fp-mute);font-size:14px}\n\n\n#wf-dialog.fp-show .fp-dial{\n display:inline-grid;place-items:center;position:relative;isolation:isolate;flex:none;\n color:var(--fp-gold);width:64px;aspect-ratio:1;filter:drop-shadow(0 3px 7px var(--fp-shadow));\n background:radial-gradient(circle,var(--fp-glint),transparent 69%);border-radius:50%;\n}\n#wf-dialog.fp-show .fp-dial:before{position:absolute;inset:15%;z-index:-1;border-radius:50%;content:\"\";background:radial-gradient(circle at 35% 24%,color-mix(in srgb,var(--fp-jade) 13%,var(--fp-tint)),var(--fp-bg));box-shadow:0 0 18px var(--fp-glint)}\n#wf-dialog.fp-show .fp-dial>.fp-orbit{position:absolute;inset:0;width:100%;height:100%;opacity:.86;animation:fp-turn 80s linear infinite;pointer-events:none}\n#wf-dialog.fp-show .fp-dial>.fp-icon{width:44%;height:44%;stroke-width:1.55;color:var(--fp-gold)}\n.fp-quest,.fp-product,.fp-pass,.fp-pair,.fp-sync,.fp-phase,.fp-paths>section,.fp-call,#wf-dialog.fp-show .fp-body .panel,#wf-dialog.fp-show .fp-body .wf-owned-puppet{\n display:flex;align-items:center;position:relative;gap:19px;border:1px solid var(--fp-hair);border-radius:7px;background:var(--fp-card);box-shadow:inset 0 0 0 4px var(--fp-shadow),0 4px 15px var(--fp-shadow);padding:18px 22px\n}\n.fp-quest:after,.fp-pass:after,.fp-product:after,.fp-pair:after,.fp-datebox:after{\n content:\"\";position:absolute;inset:4px;border:1px solid var(--fp-hair);border-radius:4px;pointer-events:none;opacity:.65\n}\n.fp-quest{padding:20px;gap:12px;background:radial-gradient(ellipse 55% 165% at 0 0,var(--fp-glint),transparent),var(--fp-card)}\n#wf-dialog.fp-show .fp-body .fp-amount{display:grid;line-height:1.25;gap:4px;min-width:100px;max-width:38%}\n#wf-dialog.fp-show .fp-body .fp-amount strong{font:500 15px/1.4 var(--fp-serif);color:var(--fp-gold)}\n#wf-dialog.fp-show .fp-amount b{font:500 33px/1.06 var(--fp-fontnum);font-variant-numeric:lining-nums tabular-nums;letter-spacing:.02em}\n.fp-target{flex:1;min-width:0;border-left:1px solid var(--fp-hair);padding-left:22px}\n#wf-dialog.fp-show .fp-body .fp-target small,.fp-body .fp-call>small{display:flex;align-items:center;gap:7px;color:var(--fp-gold);font:600 15px/1.6 var(--fp-serif);letter-spacing:.08em}\n#wf-dialog.fp-show .fp-body .fp-target p{margin-top:4px}\n.fp-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:stretch;padding:2px 0}\n.fp-row.two{grid-template-columns:repeat(2,minmax(0,1fr))}\n.fp-row>div:only-child{grid-column:1/-1}\n.fp-row>div{display:flex;justify-content:center;align-items:center;gap:12px;padding:0 8px}\n.fp-row>div+div{border-left:1px solid var(--fp-hair)}\n#wf-dialog.fp-show .fp-row .fp-icon{width:23px;height:23px}\n.fp-row>div>div{display:grid;gap:3px;max-width:100%;min-width:0}\n.fp-row strong,#wf-dialog.fp-show .fp-info strong{color:var(--fp-ink);font:600 16px/1.5 var(--fp-serif);letter-spacing:.02em}\n.fp-row.triplet+.fp-entry,.fp-row.slim+.dialog-section .dialog-facts{border-top:1px solid var(--fp-hair);padding-top:14px}\n.fp-row.slim>div>div{display:flex;gap:12px;align-items:baseline;flex-wrap:wrap}\n.fp-pass{gap:20px;padding-block:20px}\n.fp-plate{position:relative;display:grid;place-items:center;width:57px;height:84px;flex:none;border-radius:14px 14px 4px 4px;box-shadow:inset 0 0 0 3px #342822,inset 0 0 0 4px #af9053,0 2px 12px var(--fp-shadow);border:1px solid #c6aa6d;background:linear-gradient(145deg,#496760,#233c39 70%,#152829);font:400 24px/1.08 var(--fp-kai);color:#ffdda4}\n.fp-plate:before,.fp-plate:after{position:absolute;content:\"\";top:8px;left:calc(50% - 2px);height:4px;width:4px;background:#efcb8b;transform:rotate(45deg)}\n.fp-plate:after{top:auto;bottom:8px}\n.fp-pass>div:nth-child(2){display:grid;gap:5px}\n.fp-pass>div:nth-child(2)>strong{font:500 32px/1.17 var(--fp-fontnum);letter-spacing:.01em;font-variant-numeric:tabular-nums;color:var(--fp-pale)}\n.fp-training{margin-left:auto;border-left:1px solid var(--fp-hair);padding-left:28px;min-width:51%;display:grid;gap:4px}\n.fp-training .fp-entry{grid-template-columns:52px auto;margin:0}\n.fp-product{min-height:135px;padding:18px 30px;gap:32px;overflow:hidden;isolation:isolate}\n.fp-product:before{content:\"\";position:absolute;inset:0;width:50%;background:var(--yd-petals) -68px center/275px no-repeat;opacity:.25;z-index:-1}\n.fp-book{\n --cloth:#254d4c,#356967 43%,#132d3d;\n display:flex;justify-content:flex-end;align-items:start;position:relative;flex:none;padding:7px 8px;width:77px;height:100px;transform:perspective(440px) rotateY(-13deg) rotateZ(-7deg);\n border-radius:3px 1px 2px 3px;background:repeating-linear-gradient(42deg,transparent,transparent 3px,#bfc4a515 3px 4px),linear-gradient(143deg,var(--cloth));\n box-shadow:1px 2px #b7975f,2px 3px #ebd4a8,2px 4px #7a5737,3px 6px #dabc87,4px 7px #122a28,5px 8px #846441,8px 10px 15px #070f1444;\n outline:1px solid #bea16a;outline-offset:-4px\n}\n.fp-book[data-binding=indigo]{--cloth:#203a5a,#426392 43%,#14233b}\n.fp-book[data-binding=bronze]{--cloth:#654425,#986635 43%,#41281b}\n.fp-book[data-binding=cinnabar]{--cloth:#702d27,#a34536 43%,#461e23}\n.fp-book[data-binding=plum]{--cloth:#543452,#805076 43%,#37233c}\n.fp-book[data-binding=slate]{--cloth:#30414a,#556b77 43%,#172731}\n.fp-book i{position:absolute;inset:0 auto 0 2px;width:8px;border-right:1px solid #e4cd91;border-left:1px solid #e4cd91;background:repeating-linear-gradient(180deg,transparent 0 12px,#f4dda8 12px 14px,transparent 14px 24px)}\n.fp-book span{writing-mode:vertical-rl;text-orientation:upright;font:400 13px/1.13 var(--fp-kai,var(--brush));color:#4d311d;background:linear-gradient(110deg,#fff0ca,#e6bd76);padding:5px 4px;letter-spacing:.04em;white-space:nowrap;outline:1px solid #976526;outline-offset:-2px}\n.fp-info{display:grid;gap:11px;flex:1;min-width:0}\n.fp-fees{display:flex;gap:30px}\n.fp-fees>div{display:grid;gap:2px}\n.fp-fees>div+div{border-left:1px solid var(--fp-hair);padding-left:29px}\n#wf-dialog.fp-show .fp-body .fp-fees strong{font:600 18px/1.35 var(--fp-fontnum);color:var(--fp-gold);font-variant-numeric:tabular-nums}\n#wf-dialog.fp-show .fp-dial.fp-alchemy{width:98px}\n.fp-elixir{width:45%;height:45%;border-radius:50%;box-shadow:inset 2px 3px 6px #d1ffe4a1,inset -5px -4px 9px #09191e6e,0 0 11px #6fffc4a3;background:radial-gradient(ellipse at 32% 22%,#fff8e7 3%,#dbffe68c 10%,transparent 22%),radial-gradient(ellipse at 60% 85%,#a7e3ac,transparent 35%),linear-gradient(35deg,#266853 12%,#3d927c,#98d7be 53%,#38756a 55%,#3eb299)}\n.fp-datebox{position:relative;display:grid;gap:14px;padding:18px 26px 20px;background:var(--fp-card);border:1px solid var(--fp-hair);border-radius:7px}\n.fp-datecaption{display:flex;align-items:center;gap:10px;color:var(--fp-gold);font:600 16px/1.5 var(--fp-serif);letter-spacing:.08em}\n.fp-datecaption span{margin-left:auto;color:var(--fp-mute);font:400 14px var(--fp-sans);letter-spacing:.015em}\n.fp-dates{display:flex;list-style:none;align-items:center}\n#wf-dialog.fp-show .fp-dates li{flex:1;display:grid;place-items:center;isolation:isolate;position:relative}\n.fp-dates li:before{content:\"\";z-index:-1;position:absolute;inset:50% 0 auto;height:1px;background:var(--fp-hair)}\n.fp-dates li:first-child:before{left:50%}\n.fp-dates li:last-child:before{right:50%}\n.fp-dates li span{display:grid;place-content:center;width:33px;height:33px;border:1px solid var(--fp-hair);border-radius:50%;background:var(--fp-plate);color:var(--fp-mute);font:500 15px/1 var(--fp-fontnum)}\n.fp-dates .past span{color:var(--fp-jade);border-color:var(--fp-jade)}\n.fp-dates .current span{position:relative;color:#35200f;border-color:#fff2bb;background:linear-gradient(135deg,#fff1c7,#e4b36a);box-shadow:0 0 0 3px var(--fp-tint),0 0 0 4px var(--fp-line),0 0 19px #efb87348;font-weight:700}\n.fp-dates .current span:before{content:\"\";width:6px;height:6px;position:absolute;top:-8px;left:calc(50% - 3px);background:var(--fp-gold);transform:rotate(45deg)}\n.fp-phase{background:none;border:0;box-shadow:none;padding:5px 2px 0;gap:16px}\n#wf-dialog.fp-folio .fp-phase p{margin-top:5px;color:var(--fp-fg)}\n.fp-phase+.fp-subtle{padding-left:82px;margin-top:calc(4px - var(--fp-gap))!important}\n.fp-pair{justify-content:space-around;padding-block:21px;gap:5px}\n.fp-pair>div{display:flex;align-items:center;gap:14px}\n.fp-pair>div>div{display:grid;gap:3px}\n.fp-pair strong,.fp-sync strong{color:var(--fp-pale);font:600 23px/1.4 var(--fp-serif);letter-spacing:.09em}\n.fp-pair>i{display:flex;align-items:center;gap:8px}\n.fp-pair>i:before,.fp-pair>i:after{content:\"\";height:1px;width:32px;background:var(--fp-line)}\n.fp-folio .wf-owned-puppets,.fp-body .wf-owned-puppets ul{width:100%;display:grid;gap:13px;border:0}\n#wf-dialog.fp-show .fp-body .wf-owned-puppet{display:grid;grid-template-columns:66px 1fr auto;align-items:center;column-gap:18px;row-gap:3px;position:relative;padding:20px}\n#wf-dialog.fp-show .fp-body .wf-owned-puppet .fp-dial{grid-column:1;grid-row:1 / span 4;align-self:center}\n#wf-dialog.fp-show .fp-body .wf-owned-puppet-name{grid-column:2;grid-row:1;display:flex;flex-wrap:wrap;gap:9px;align-items:center;justify-content:flex-start;color:var(--fp-mute);font:400 14px/1.5 var(--fp-sans)}\n#wf-dialog.fp-show .fp-body .wf-owned-puppet-name strong{color:var(--fp-ink);font:600 22px/1.3 var(--fp-serif);letter-spacing:.075em}\n#wf-dialog.fp-show .fp-body .wf-owned-puppet p{grid-column:2;color:var(--fp-mute);font:400 14px/1.55 var(--fp-sans)}\n#wf-dialog.fp-show .fp-body .wf-owned-puppet p.wf-puppet-progress{color:var(--fp-gold)}\n#wf-dialog.fp-show .fp-body .wf-owned-puppet-actions{grid-column:3;grid-row:1/span 4;display:flex;flex-direction:row;flex-wrap:wrap;gap:10px;align-items:center;align-self:center;margin:0}\n#wf-dialog.fp-show .fp-body .wf-owned-puppet-actions .btn{font-size:14px;padding:8px 13px;min-width:0;min-height:40px}\n#wf-dialog.fp-show .fp-dial.inshop:before{background:radial-gradient(circle,#a45d3b50,var(--fp-bg))}\n.fp-sync{gap:20px;padding:20px 24px}\n.fp-sync strong,.fp-sync small{display:block}\n.fp-sync strong{color:var(--fp-jade);margin-top:4px}\n.fp-sync.fp-failure{background:linear-gradient(120deg,#da693f18,transparent),var(--fp-card);border-color:color-mix(in srgb,var(--fp-red) 35%,transparent)}\n#wf-dialog.fp-show .fp-failure :is(.fp-dial,.fp-icon,strong){color:var(--fp-red)}\n#wf-dialog.fp-show .fp-failure p{font-size:14px;margin-top:4px}\n.fp-call{display:grid;gap:6px}\n.fp-paths{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}\n#wf-dialog.fp-show .fp-body .fp-paths section{padding:18px 20px;display:flex;flex-direction:column;gap:8px;align-items:center;border:1px solid var(--fp-hair)}\n#wf-dialog.fp-show .fp-body .fp-paths section p{font-size:14px}\n#wf-dialog.fp-show .fp-body .fp-prose{font:500 17px/2 var(--fp-serif);text-indent:2em;letter-spacing:.035em}\n#wf-dialog.fp-show[data-paper=valley] .fp-cover{min-height:193px}\n#wf-dialog.fp-show[data-paper=valley] .fp-leaf{gap:14px}\n#wf-dialog.fp-show[data-paper=valley] .fp-prose:first-child:first-letter{font:400 26px/1 var(--fp-kai);color:var(--fp-gold)}\n#wf-dialog.fp-show .fp-body .panel{display:grid;gap:8px}\n#wf-dialog.fp-show[data-paper=list] .panel{grid-template-columns:66px minmax(0,1fr);align-items:center;gap:5px 17px}\n#wf-dialog.fp-show[data-paper=list] .panel .fp-dial{grid-row:1/span 3}\n#wf-dialog.fp-show[data-paper=list] .panel>:not(.fp-dial){grid-column:2}\n#wf-dialog.fp-show .fp-body .panel .small-label{display:flex;align-items:center;gap:7px;color:var(--fp-gold);font:500 14px/1.6 var(--fp-sans)}\n#wf-dialog.fp-show[data-paper=tournament] .panel .study-actions{margin-top:6px}\n.fp-more summary{display:flex;align-items:center;gap:8px;font-size:15px;color:var(--fp-gold);padding:10px 0;border-top:1px solid var(--fp-hair);cursor:pointer}\n.fp-more summary:after{content:\"⌄\";margin-left:auto;font-family:Arial}\n.fp-more[open] summary:after{transform:rotate(180deg)}\n.fp-more table{width:100%;color:var(--fp-fg)}\n.fp-more :is(td,th){text-align:left;border-bottom:1px solid var(--fp-hair);padding:6px 0;color:var(--fp-fg);font-size:14px}\n\n\n#wf-dialog.fp-folio .fp-body :is(.dialog-actions,.study-actions){display:flex;gap:13px;flex-wrap:wrap;align-items:center;justify-content:center;border:none;padding:0;margin:0;background:transparent}\n#wf-dialog.fp-folio .fp-body .dialog-actions:not(:has(+.dialog-note)){padding-top:3px}\n#wf-dialog.fp-folio .fp-body .btn{\n display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:44px;height:auto;min-width:132px;max-width:100%;margin:0;padding:10px 24px;position:relative;isolation:isolate;\n background:linear-gradient(146deg,#f6d697,#ffebbb 45%,#dba756);box-shadow:inset 0 0 0 2px #ffe9bb,inset 0 0 0 3px #a677395c,0 4px 14px #05071013;\n border:1px solid #c39558;border-radius:6px;color:#372411;font:600 16px/1.4 var(--fp-serif);letter-spacing:.065em;white-space:normal;cursor:pointer;text-align:center;text-shadow:none;\n transition:filter .2s,translate .2s\n}\n#wf-dialog.fp-folio .fp-body .btn.secondary{border:1px solid var(--fp-line);background:var(--fp-glint);color:var(--fp-pale);box-shadow:inset 0 0 0 3px var(--fp-glint)}\n#wf-dialog.fp-folio .fp-body :is(.btn,.quiet-link):before,#wf-dialog.fp-folio .fp-body :is(.btn,.quiet-link):after{display:none}\n#wf-dialog.fp-folio .fp-body .btn .fp-icon{color:inherit;width:18px;height:18px}\n#wf-dialog.fp-folio .fp-body .btn:hover:not(:disabled){filter:brightness(1.08);translate:0 -1px;border-color:var(--fp-gold)}\n#wf-dialog.fp-folio .fp-body .btn:disabled{opacity:.58;cursor:not-allowed}\n#wf-dialog.fp-folio .fp-body .quiet-link{padding:5px 9px;display:inline-flex;align-items:center;gap:6px;color:var(--fp-jade);border:none;font:500 15px/1.6 var(--fp-serif);background:none;cursor:pointer}\n#wf-dialog.fp-folio .fp-body .quiet-link svg{width:19px;height:19px}\n#wf-dialog.fp-folio .fp-body .wf-form{display:grid;grid-template-columns:1fr;gap:12px;margin:0;padding:0;background:transparent}\n#wf-dialog.fp-folio .fp-body .wf-form label{display:flex;flex-direction:row;align-items:center;gap:12px;color:var(--fp-ink);font:500 15px/1.5 var(--fp-sans);margin:0;padding:0}\n#wf-dialog.fp-folio .fp-body :is(input:not([type=checkbox]),textarea,select){border-radius:5px;box-shadow:inset 0 2px 6px var(--fp-shadow);border:1px solid var(--fp-hair);background:var(--fp-field);color:var(--fp-ink);font:500 15px/1.45 var(--fp-sans);min-height:40px;min-width:0;padding:6px 12px;flex:1;margin:0}\n#wf-dialog.fp-folio .fp-body textarea{padding:14px;min-height:126px;resize:vertical}\n#wf-dialog.fp-folio .fp-body textarea::placeholder{color:var(--fp-mute)}\n#wf-dialog.fp-folio .fp-body .wf-form.fp-formrow{grid-template-columns:repeat(auto-fit,minmax(min(215px,100%),1fr));column-gap:26px}\n#wf-dialog.fp-folio .fp-body .fp-cell{display:grid;gap:5px}\n#wf-dialog.fp-folio .fp-cell input[type=number]{text-align:center;font:500 17px/1.4 var(--fp-fontnum)}\n#wf-dialog.fp-folio .fp-body .wf-summary-total{margin:0;padding:11px 16px;display:flex;align-items:center;justify-content:space-between;gap:14px;color:var(--fp-ink);background:linear-gradient(90deg,transparent,var(--fp-glint),transparent);border-top:1px solid var(--fp-hair);border-bottom:1px solid var(--fp-hair)}\n#wf-dialog.fp-folio .fp-body .wf-summary-total strong{color:var(--fp-gold);font:600 18px/1.45 var(--fp-fontnum);font-variant-numeric:tabular-nums}\n#wf-dialog.fp-folio .fp-body .wf-field-message{font-size:13px;color:var(--fp-red)}\n#wf-dialog.fp-folio .fp-body .wf-local-feedback{background:var(--fp-glint);color:var(--fp-pale);font-size:14px;padding:10px 12px;border-radius:4px}\n#wf-dialog.fp-folio .fp-leaf>.dialog-actions+.dialog-note{text-align:center;margin-top:-6px}\n#wf-dialog.fp-show[data-scene=system] .fp-cover{min-height:126px}\n#wf-dialog.fp-show[data-scene=system] .fp-illustration{opacity:.59;mask-image:linear-gradient(90deg,transparent 12%,black 80%);background-position:60% 36%}\n#wf-dialog.fp-show[data-scene=system] .fp-cover h2#wf-dialog-title{font-size:37px}\n#wf-dialog.fp-show:is(.wf-calendar-dialog,.city-dialog){border:1px solid var(--fp-line);border-radius:12px}\n#wf-dialog.fp-show :is(.dialog-header,.city-dialog-head){position:relative;background:linear-gradient(90deg,var(--fp-head) 25%,color-mix(in srgb,var(--fp-head) 63%,transparent) 78%,var(--fp-head)),var(--folio-art,none) center 43%/cover no-repeat;border-bottom:1px solid var(--fp-line);color:var(--fp-pale)}\n#wf-dialog.fp-show :is(.dialog-header,.city-dialog-head) h2{font-family:var(--fp-kai);font-size:30px;font-weight:400;letter-spacing:.06em;color:var(--fp-ink)}\n#wf-dialog.fp-show :is(.dialog-header,.city-dialog-head) .icon-btn{border-radius:50%;border:1px solid var(--fp-hair);background:var(--fp-field);color:var(--fp-gold)}\n#wf-dialog.fp-show .wf-calendar-context{border:1px solid var(--fp-hair);background:var(--fp-card)}\n#wf-dialog.fp-show .wf-calendar-item{border-radius:5px;border-color:var(--fp-hair)}\n#wf-dialog.fp-show .wf-calendar-day[aria-selected=true]{box-shadow:inset 0 0 0 1px var(--fp-line)}\n#wf-dialog.fp-show.fp-still *,#wf-dialog.fp-show.fp-still *:before,#wf-dialog.fp-show.fp-still *:after{animation:none!important;transition:none!important}\n@media(prefers-reduced-motion:reduce){#wf-dialog.fp-show *,#wf-dialog.fp-show *:before,#wf-dialog.fp-show *:after{animation:none!important;transition:none!important}}\n\n\n#wf-dialog.fp-show .wf-owned-puppets,#wf-dialog.fp-show .wf-owned-puppets ul{border:0;background:none;box-shadow:none}\n#wf-dialog.fp-show .fp-phase+.fp-subtle{padding-left:83px;margin-top:calc(4px - var(--fp-gap))!important}\n#wf-dialog.fp-show .fp-target p{text-wrap:pretty}\n#wf-dialog.fp-folio .fp-body .fp-short:first-child .dialog-facts{border-top:0}\n#wf-dialog.fp-show .fp-cover h2{line-break:anywhere}\n#wf-dialog.fp-folio .fp-cover:has(.fp-copy h2) .fp-illustration{background-repeat:no-repeat}\n@media(min-width:630px) and (max-height:835px){\n #wf-dialog.fp-show.fp-folio[open]{--fp-gap:14px}\n #wf-dialog.fp-folio .fp-cover{min-height:142px}\n #wf-dialog.fp-folio .fp-copy{padding-block:17px;gap:6px}\n #wf-dialog.fp-folio .fp-leaf{padding-block:21px 22px}\n #wf-dialog.fp-folio .fp-quest{padding-block:13px}\n #wf-dialog.fp-folio .fp-cover h2#wf-dialog-title{font-size:39px}\n #wf-dialog.fp-show .fp-body .dialog-section{gap:9px}\n #wf-dialog.fp-show .fp-body .fp-product{padding-block:12px;min-height:124px}\n}\n@media(max-width:660px){\n #wf-dialog.fp-show.fp-folio[open]{width:95vw;--side:19px;--fp-gap:14px}\n #wf-dialog.fp-show .fp-cover{min-height:144px}\n #wf-dialog.fp-show .fp-cover .fp-copy{padding:21px 0 20px calc(var(--side) + 3px);gap:10px;max-width:84%}\n #wf-dialog.fp-show .fp-caption{font-size:12px;letter-spacing:.06em;gap:7px}\n #wf-dialog.fp-show .fp-caption .fp-icon{width:17px;height:17px}\n #wf-dialog.fp-show .fp-attrs{font-size:13px;letter-spacing:.01em;gap:6px 10px}\n #wf-dialog.fp-show .fp-attr .fp-icon{width:16px;height:16px}\n #wf-dialog.fp-show .fp-attr{gap:4px}\n #wf-dialog.fp-show .fp-tag{font-size:12px;padding:1px 7px;letter-spacing:.015em}\n #wf-dialog.fp-show .fp-cover h2#wf-dialog-title{font-size:clamp(26px,8.4vw,40px);letter-spacing:.035em;text-wrap:balance}\n #wf-dialog.fp-show[data-length=medium] .fp-cover h2#wf-dialog-title{font-size:clamp(23px,7vw,34px)}\n #wf-dialog.fp-show[data-length=long] .fp-cover h2#wf-dialog-title{font-size:clamp(23px,6vw,30px)}\n #wf-dialog.fp-show[data-paper=valley] .fp-cover{min-height:157px}\n #wf-dialog.fp-show .fp-jewel{width:143px;height:23px}\n #wf-dialog.fp-show :is(.fp-close,.yd-close){top:12px;right:12px;width:35px;height:35px}\n .fp-folio:not([data-scene=palace],[data-scene=system]) .fp-illustration{background-size:max(100%,473px) auto}\n .fp-folio[data-scene=crane] .fp-illustration{background-position:47% 99%}\n .fp-folio[data-scene=arena] .fp-illustration{background-position:54% 2%}\n .fp-folio[data-scene=task] .fp-illustration{background-position:64% 98%}\n .fp-folio[data-scene=book] .fp-illustration{background-position:63% 50%}\n .fp-folio[data-scene=lotus] .fp-illustration{background-position:73% 2%}\n .fp-folio[data-scene=valley] .fp-illustration{background-size:max(100%,530px) auto}\n .fp-folio[data-length=long]:not([data-scene=palace],[data-scene=system]) .fp-illustration{background-size:max(100%,630px) auto}\n .fp-cover:before{background:linear-gradient(90deg,var(--fp-head),color-mix(in srgb,var(--fp-head) 72%,transparent) 41%,transparent 92%),linear-gradient(0deg,color-mix(in srgb,var(--fp-bg) 56%,transparent),transparent 39%)}\n .fp-folio .fp-copy:before{opacity:.78}\n #wf-dialog.fp-show .fp-body.dialog-body{font-size:14px;line-height:1.6}\n #wf-dialog.fp-show .fp-leaf{padding-block:21px 23px}\n #wf-dialog.fp-show .fp-body .dialog-section{gap:11px}\n #wf-dialog.fp-show .fp-body .fp-heading{font-size:17px;letter-spacing:.08em;gap:8px}\n #wf-dialog.fp-show svg.fp-wing{width:52px}\n #wf-dialog.fp-show .fp-body .dialog-facts,#wf-dialog.fp-show .fp-body .wf-nested-facts,.fp-entry{grid-template-columns:minmax(68px,22%) minmax(0,1fr);gap:7px 11px}\n #wf-dialog.fp-show .fp-body :is(.dialog-facts,.wf-nested-facts) dd{font-size:14px}\n #wf-dialog.fp-show .fp-body :is(.dialog-facts,.wf-nested-facts) dt,#wf-dialog.fp-show .fp-body small{font-size:13px;letter-spacing:.01em}\n #wf-dialog.fp-show .fp-dial{width:51px}\n .fp-row>div{flex-direction:column;align-items:center;gap:6px;padding:0 6px;text-align:center;justify-content:start}\n .fp-row.two>div{align-items:center;justify-content:center;flex-direction:row}\n .fp-row.slim>div>div{display:grid;gap:3px}\n #wf-dialog.fp-show .fp-row .fp-icon{width:20px;height:20px}\n .fp-row.triplet+.fp-entry,.fp-row.slim+.dialog-section .dialog-facts{padding-top:11px}\n .fp-row strong{font-size:14px;letter-spacing:0}\n .fp-quest,.fp-product,.fp-pass,.fp-pair,.fp-sync,.fp-phase,.fp-call,#wf-dialog.fp-show .fp-body .panel{gap:13px;padding:15px 16px}\n .fp-quest{display:grid;grid-template-columns:47px minmax(0,1fr);gap:10px}\n .fp-target{grid-column:1/-1;border-left:0;padding:9px 1px 0;border-top:1px solid var(--fp-hair)}\n #wf-dialog.fp-show .fp-body .fp-amount{max-width:none;display:flex;align-items:center;gap:8px;justify-content:space-between;flex-wrap:wrap}\n #wf-dialog.fp-show .fp-body .fp-amount b{font-size:26px}\n #wf-dialog.fp-show .fp-body .fp-target small{font-size:14px}\n #wf-dialog.fp-show .fp-body .fp-target p{margin-top:3px}\n .fp-datebox{padding:16px 13px;gap:12px}\n .fp-datecaption{font-size:14px;gap:6px}\n .fp-datecaption span{font-size:12px}\n .fp-dates li span{width:27px;height:27px;font-size:13px}\n .fp-phase{padding:0}\n #wf-dialog.fp-show .fp-phase+.fp-subtle{padding:0}\n #wf-dialog.fp-show .fp-body .fp-phase h3{font-size:17px}\n .fp-pass{display:grid;grid-template-columns:46px 1fr;gap:12px 16px}\n .fp-plate{width:44px;height:65px;font-size:18px}\n .fp-pass>div:nth-child(2)>strong{font-size:27px}\n .fp-training{margin:0;grid-column:1/-1;border:0;border-top:1px solid var(--fp-hair);padding:9px 0 0}\n .fp-training .fp-entry{grid-template-columns:58px 1fr}\n .fp-product{min-height:118px;padding:16px;gap:20px}\n .fp-book{width:62px;height:85px;padding:6px}\n .fp-book span{font-size:11px;padding:4px}\n #wf-dialog.fp-show .fp-dial.fp-alchemy{width:69px}\n .fp-fees{gap:13px}\n .fp-fees>div+div{padding-left:12px}\n #wf-dialog.fp-show .fp-body .fp-fees strong{font-size:15px}\n .fp-info{gap:7px}\n #wf-dialog.fp-show .fp-body .fp-formrow.wf-form{grid-template-columns:1fr 1fr;column-gap:13px;align-items:start}\n #wf-dialog.fp-show .fp-body .wf-form.fp-formrow>.fp-cell:only-child{grid-column:1/-1}\n #wf-dialog.fp-show .fp-body .wf-form .fp-cell:not(:only-child) label{display:grid;gap:5px;grid-template-columns:1fr}\n #wf-dialog.fp-show .fp-body .wf-form .fp-cell input{width:100%;font-size:16px}\n #wf-dialog.fp-show .fp-body .wf-summary-total{padding:9px 7px}\n #wf-dialog.fp-show .fp-body .wf-summary-total strong{font-size:16px}\n #wf-dialog.fp-show .fp-body :is(.dialog-actions,.study-actions){gap:9px}\n #wf-dialog.fp-show .fp-body .btn{min-width:116px;min-height:42px;gap:7px;padding:10px 14px;letter-spacing:.02em;font-size:15px}\n #wf-dialog.fp-show .fp-body .wf-owned-puppet{grid-template-columns:52px 1fr;gap:4px 12px;padding:16px}\n #wf-dialog.fp-show .fp-body .wf-owned-puppet .fp-dial{grid-row:1/3}\n #wf-dialog.fp-show .fp-body .wf-owned-puppet-name strong{font-size:19px}\n #wf-dialog.fp-show .fp-body .wf-owned-puppet p{font-size:13px}\n #wf-dialog.fp-show .fp-body .wf-owned-puppet-actions{grid-column:1/-1;grid-row:auto;display:grid;grid-template-columns:1fr 1fr;margin-top:10px}\n #wf-dialog.fp-show .fp-body .wf-owned-puppet-actions .btn{min-height:40px;padding:7px 5px}\n .fp-pair{gap:5px}\n .fp-pair>div{flex-direction:column;text-align:center;gap:5px}\n .fp-pair>i:before,.fp-pair>i:after{width:18px}\n .fp-pair strong{font-size:19px}\n .fp-sync strong{font-size:20px}\n #wf-dialog.fp-show .fp-body .fp-paths section{padding:13px}\n #wf-dialog.fp-show .fp-body .fp-paths section p{font-size:13px}\n #wf-dialog.fp-show .fp-body .fp-prose{font-size:16px;line-height:1.9}\n #wf-dialog.fp-show[data-paper=list] .panel{grid-template-columns:46px minmax(0,1fr);gap:9px 13px}\n #wf-dialog.fp-show[data-paper=list] .panel .fp-dial{grid-row:1/3}\n #wf-dialog.fp-show[data-paper=list] .panel>.study-actions{grid-column:1/-1}\n #wf-dialog.fp-show[data-scene=system] .fp-cover{min-height:112px}\n #wf-dialog.fp-show[data-scene=system] .fp-cover h2#wf-dialog-title{font-size:29px}\n #wf-dialog.fp-show:is(.wf-calendar-dialog,.city-dialog) h2{font-size:23px}\n #wf-dialog.fp-show .dialog-body.fp-body .dialog-note{font-size:12.5px;line-height:1.65}\n}\n@media(max-width:366px){\n #wf-dialog.fp-show.fp-folio[open]{--side:16px;--fp-gap:13px}\n #wf-dialog.fp-show .fp-body .btn{min-width:94px;font-size:14px;padding:9px 10px}\n #wf-dialog.fp-show .fp-body .dialog-actions>.btn:has(svg){gap:5px}\n #wf-dialog.fp-show .fp-body .fp-heading{font-size:16px}\n #wf-dialog.fp-show .fp-dates li span{height:24px;width:24px}\n #wf-dialog.fp-show .fp-body .wf-owned-puppet{padding:13px;gap:4px 9px}\n #wf-dialog.fp-show .fp-body .wf-owned-puppet-name{gap:6px}\n #wf-dialog.fp-show .fp-body .wf-owned-puppet-name strong{font-size:17px}\n #wf-dialog.fp-show .fp-caption{letter-spacing:0;gap:6px}\n .fp-product{gap:13px}\n .fp-fees{gap:8px}\n .fp-fees>div+div{padding-left:7px}\n .fp-book{width:50px;height:78px}\n #wf-dialog.fp-show .fp-body .fp-fees strong{font-size:14px}\n #wf-dialog.fp-show .fp-body .fp-row small{font-size:12px}\n}\n\n\n#wf-dialog.fp-show .fp-body .fp-reg{grid-template-columns:1.54fr .85fr 1fr}\n#wf-dialog.fp-show .fp-body .fp-reg strong{font-size:15px;letter-spacing:0}\n#wf-dialog.fp-show .fp-reg>div{padding:0 5px;gap:8px}\n#wf-dialog.fp-folio .fp-phase{padding:4px 0}\n#wf-dialog.fp-folio .fp-leaf .fp-entry>div,#wf-dialog.fp-folio .fp-body :is(dd,p){text-wrap:pretty}\n#wf-dialog.fp-folio .fp-leaf .fp-target p,#wf-dialog.fp-show .fp-body .fp-info p{text-wrap:balance}\n#wf-dialog.fp-show .fp-body .puppet-fees{margin:0;border:1px solid var(--fp-hair);background:var(--fp-card);color:var(--fp-fg);border-radius:7px;padding:16px 20px}\n#wf-dialog.fp-show .fp-body .puppet-fee-head{border:0;padding-bottom:11px}\n#wf-dialog.fp-show .fp-body .puppet-fee-head h4{color:var(--fp-ink)}\n#wf-dialog.fp-show .fp-body .puppet-fee-status{font-size:13px;color:var(--fp-gold)}\n#wf-dialog.fp-show .fp-body .puppet-spec{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px 28px}\n#wf-dialog.fp-show .fp-body .puppet-spec>div{display:flex;align-items:baseline;justify-content:space-between;gap:10px}\n#wf-dialog.fp-show .fp-body .puppet-spec dt{font-size:14px;color:var(--fp-mute)}\n#wf-dialog.fp-show .fp-body .puppet-spec dd{font:500 15px/1.55 var(--fp-fontnum);color:var(--fp-fg)}\n#wf-dialog.fp-show .fp-body .puppet-total{margin-top:12px;padding-top:13px;border-color:var(--fp-hair)}\n#wf-dialog.fp-show .fp-body .puppet-total strong{color:var(--fp-gold);font:600 22px/1.2 var(--fp-fontnum)}\n#wf-dialog.fp-show .fp-body .puppet-wallet{color:var(--fp-fg);margin-top:9px}\n#wf-dialog.fp-show .fp-body .puppet-wallet strong{font:500 15px/1.4 var(--fp-fontnum);color:var(--fp-ink)}\n#wf-dialog.fp-show .fp-body .puppet-budget-status{margin-top:6px;color:var(--fp-jade);font-size:14px}\n#wf-dialog.fp-show .fp-body .puppet-budget-status.warning{color:var(--fp-red)}\n#wf-dialog.fp-show .fp-body .fp-review[open] .dialog-section{margin-top:16px}\n#wf-dialog.fp-show .fp-body .fp-review .dialog-facts{row-gap:6px}\n#wf-dialog.fp-show .fp-more summary{padding-block:15px 5px;letter-spacing:.04em}\n#wf-dialog.fp-show .fp-body .fp-product{overflow:visible}\n#wf-dialog.fp-show .fp-body .fp-book{isolation:isolate}\n#wf-dialog.fp-show .fp-body .fp-product:before{mask-image:linear-gradient(90deg,black 10%,transparent 95%)}\n:host #wf-dialog.fp-show.wf-calendar-dialog .dialog-header,:host #wf-dialog.fp-show.city-dialog .city-dialog-head{\n background:linear-gradient(90deg,var(--fp-head) 2%,color-mix(in srgb,var(--fp-head) 85%,transparent) 29%,transparent 79%,color-mix(in srgb,var(--fp-head) 39%,transparent)),var(--folio-art,none) center 43%/cover no-repeat;\n border-bottom:1px solid var(--fp-line);color:var(--fp-pale)\n}\n:host #wf-dialog.fp-show.wf-calendar-dialog .dialog-header:before,:host #wf-dialog.fp-show.wf-calendar-dialog .dialog-header:after{display:none}\n:host #wf-dialog.fp-show.wf-calendar-dialog .dialog-body{background:var(--fp-paper);scrollbar-width:thin;scrollbar-color:var(--fp-line) var(--fp-bg)}\n:host #wf-dialog.fp-show.wf-calendar-dialog .wf-calendar-context{background:var(--fp-card);border:1px solid var(--fp-hair)}\n:host #wf-dialog.fp-show.wf-calendar-dialog .wf-calendar-heading h2{font:400 32px/1.24 var(--fp-kai);letter-spacing:.08em;color:var(--fp-ink)}\n:host #wf-dialog.fp-show.wf-calendar-dialog .wf-calendar-heading .eyebrow{color:var(--fp-gold)}\n:host #wf-dialog.fp-show.wf-calendar-dialog .wf-calendar-seal{border-color:var(--fp-line);color:var(--fp-gold)}\n:host #wf-dialog.fp-show.city-dialog{background:var(--fp-bg)}\n:host #wf-dialog.fp-show.city-dialog .wf-city-tools{padding:11px 20px;gap:12px;display:flex;justify-content:space-between;align-items:center;background:var(--fp-paper)}\n:host #wf-dialog.fp-show.city-dialog .wf-city-tools button{border-color:var(--fp-hair);font-family:var(--fp-sans);color:var(--fp-ink);background-color:var(--fp-tint)}\n:host #wf-dialog.fp-show.city-dialog .wf-city-tools button[aria-pressed=true]{color:var(--fp-pale);border-color:var(--fp-line);background:var(--fp-glint)}\n:host #wf-dialog.fp-show.city-dialog .city-image-scroll{border-top:1px solid var(--fp-hair);background-color:var(--fp-bg)}\n@media(max-width:660px){\n #wf-dialog.fp-show .fp-body .fp-reg{display:flex;flex-direction:column;gap:6px;padding:0}\n #wf-dialog.fp-show .fp-reg>div{display:flex;flex-direction:row;align-items:center;gap:7px;text-align:left;padding:0;border-left:none}\n #wf-dialog.fp-show .fp-reg .fp-icon{height:15px;width:15px}\n #wf-dialog.fp-show .fp-reg>div>div{display:grid;grid-template-columns:62px 1fr;align-items:baseline}\n #wf-dialog.fp-show .fp-body .fp-reg strong{font:400 14px/1.5 var(--fp-sans)}\n #wf-dialog.fp-show .fp-body .fp-pass{display:flex;flex-wrap:wrap;gap:12px 16px}\n #wf-dialog.fp-show .fp-body .fp-training{width:100%;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px 9px}\n #wf-dialog.fp-show .fp-training .fp-entry{grid-template-columns:34px auto;margin:0;gap:9px}\n #wf-dialog.fp-show .fp-training .fp-entry:first-child{grid-column:1/-1}\n #wf-dialog.fp-show .fp-body .fp-formrow .wf-form-help{text-wrap:balance}\n #wf-dialog.fp-show .fp-body .puppet-spec{grid-template-columns:1fr}\n #wf-dialog.fp-show .fp-body .puppet-fees{padding:12px 15px}\n :host #wf-dialog.fp-show.wf-calendar-dialog .wf-calendar-heading h2{font-size:24px}\n :host #wf-dialog.fp-show.city-dialog .wf-city-tools{padding:9px 10px;gap:5px}\n :host #wf-dialog.fp-show.city-dialog .wf-city-tools button{padding:6px 8px;font-size:13px}\n}\n@media(max-width:365px){\n #wf-dialog.fp-show .fp-reg>div>div{grid-template-columns:54px minmax(0,1fr)}\n #wf-dialog.fp-show .fp-body .fp-reg strong{font-size:13px;text-wrap:balance}\n #wf-dialog.fp-show .fp-body .fp-pair>i:before,#wf-dialog.fp-show .fp-body .fp-pair>i:after{width:10px}\n}\n\n#wf-dialog.fp-folio .fp-body .sect-repair-original{display:flex;justify-content:space-between;gap:10px;padding:14px 16px;background:var(--fp-card);border:1px solid var(--fp-hair);border-radius:6px}\n#wf-dialog.fp-folio .fp-body .sect-repair-original strong{color:var(--fp-gold)}\n#wf-dialog.fp-folio .fp-body .sect-repair-evidence{display:grid;gap:8px;list-style:none;border:0;background:none}\n#wf-dialog.fp-folio .fp-body .sect-repair-evidence li{display:grid;align-items:baseline;grid-template-columns:max-content minmax(0,1fr);background:none;border:0;gap:8px}\n#wf-dialog.fp-folio .fp-body .sect-repair-evidence li span{color:var(--fp-fg)}\n#wf-dialog.fp-folio .fp-body .wf-form label.wide{flex-wrap:wrap}\n#wf-dialog.fp-folio .fp-body .wf-form label.wide select{min-width:min(200px,100%)}\n#wf-dialog.fp-folio .fp-body :is(.fp-cell,.fp-info) :is(p,.wf-form-help){text-wrap:pretty}\n#wf-dialog.fp-folio .fp-body .fp-cell>.wf-form-help{text-wrap:balance}\n@media(max-width:660px){#wf-dialog.fp-folio .fp-body .fp-target p{text-wrap:balance}}\n\n/* 在窄屏和长存档字段下保留完整文字与键盘焦点。 */\n.fp-accessible{position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden;white-space:nowrap}\n.fp-copy,.fp-attrs,.fp-attrs>*,.fp-tag,.fp-row>div,.fp-row>div>div,.fp-leaf>*,.fp-phase>div,.fp-sync>div,.fp-cell,.fp-info,.fp-amount,.fp-pair>div{min-width:0;max-width:100%;overflow-wrap:anywhere}\n.fp-folio .fp-tag{white-space:normal}\n#world .fp-icon{display:none}\n#wf-dialog .fp-leaf>.dialog-actions:empty{display:none}\n#wf-dialog.fp-show .fp-body .wf-live-timeline{display:grid;gap:12px;list-style:none}\n#wf-dialog.fp-show .fp-body .wf-live-timeline li{padding-left:16px;border-left:2px solid var(--fp-hair);display:grid;gap:3px}\n#wf-dialog.fp-show .fp-body .wf-live-timeline li.current{border-color:var(--fp-jade)}\n#wf-dialog.fp-show .fp-body .wf-live-timeline time{font-size:.86em;color:var(--fp-mute)}\n#wf-dialog.fp-show .fp-body .wf-live-timeline time:empty{display:none}\n#wf-dialog.fp-show .fp-body .wf-live-timeline strong{color:var(--fp-pale);font-family:var(--fp-serif)}\n#wf-dialog.fp-show .fp-body :is(.fp-phase,.fp-sync,.fp-pass,.fp-quest,.fp-product,.fp-pair)>:not(.fp-dial,.fp-book,.fp-training){min-width:0}\n#wf-dialog.fp-show .fp-body :is(.fp-cover,.yd-cover){scroll-margin-top:14px}\n#wf-dialog.fp-show :is(input,button,select,textarea,summary){scroll-margin-block:64px 16px}","icons":{"seal":"<path d='M12 2 21 7v10l-9 5-9-5V7Z M7 8l5-3 5 3 M8 10h8m-4 0v7m-4 0h8m-7-4h6'/>","lamp":"<path d='M3 13c3-1 4-3 5-6 2 4 5 5 8 5 2 0 3-1 5-2-1 5-5 7-9 7-4 0-7-1-9-4Zm9 4v3m-5 1h10 M14 9c4-2 1-4 2-7 3 3 5 6 1 8'/>","book":"<path d='M12 6c-3-3-7-3-10-2v14c4-1 7-1 10 2 3-3 6-3 10-2V4c-3-1-7-1-10 2Zm0 0v14M5 8l4 1m6 0 4-1m-14 4 4 1m6 0 4-1'/>","work":"<path d='M5 3c-1 3 0 5 2 6l10 11 3-3L9 7C9 4 7 3 5 3Zm8 6 6-6 2 2-6 6M9 15l-6 6m3-9 5 5'/>","scroll":"<path d='M5 4h13a3 3 0 0 1 3 3v3h-5V7a3 3 0 0 1 3-3 M5 4a3 3 0 0 0-2 3v10h11v1a3 3 0 0 0 6 0v-4 M6 11h7m-7 3h5m-8 3v1a3 3 0 0 0 3 3h11'/>","city":"<path d='M2 11c4 0 7-2 10-6 3 4 6 6 10 6H2Zm2 9h16M6 14v4m4-4v4m4-4v4m4-4v4 M12 2v3m-8 8h16'/>","calendar":"<rect x='3' y='5' width='18' height='16' rx='2'/><path d='M7 2v6m10-6v6M4 11h16m-13 4h2m3 0h2m3 0h1'/>","clock":"<circle cx='12' cy='12' r='9'/><path d='M12 6v6l4 2'/>","arrow":"<path d='M4 12h15m-6-6 6 6-6 6'/>","expand":"<path d='m5 9 7 7 7-7'/>","collapse":"<path d='m5 15 7-7 7 7'/>","down":"<path d='m6 9 6 6 6-6'/>","close":"<path d='m5 5 14 14M19 5 5 19'/>","search":"<circle cx='10' cy='10' r='6.5'/><path d='m15 15 6 6'/>","setting":"<path d='m9 3 1-1h4l1 2 2 1 2-.2 2 4-1 2v2l1 2-2 4-2-.2-2 1-1 2h-4l-1-2-2-1-2 .2-2-4 1-2v-2l-1-2 2-4 2 .2 2-1z'/><circle cx='12' cy='12' r='3'/>","moon":"<path d='M20 15a8.5 8.5 0 0 1-11-12 9.2 9.2 0 1 0 11 12Z'/><path d='m16.5 2 .7 2.8 2.8.7-2.8.7-.7 2.8-.7-2.8-2.8-.7 2.8-.7Z'/>","sun":"<circle cx='12' cy='12' r='4'/><path d='M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2'/>","spark":"<path d='m12 2 2.9 7.1L22 12l-7.1 2.9L12 22l-2.9-7.1L2 12l7.1-2.9Z'/>","pin":"<path d='M19 10c0 5-7 11-7 11s-7-6-7-11a7 7 0 1 1 14 0Z'/><circle cx='12' cy='10' r='2'/>","swords":"<path d='m3 2 5 2 10 12-2 2L4 8Zm12 16 4-4m-1 4 3 3M21 2l-5 2-3 4m3 3 4-3 1-6M8 15l-5 6m2-7 5 5'/>","lotus":"<path d='M12 20c-5-2-7-7-6-12 3 1 5 3 6 6 1-3 3-5 6-6 1 5-1 10-6 12ZM7 17c-3 0-5-3-5-6l4 1m11 5c3 0 5-3 5-6l-4 1 M9 9l3-6 3 6'/>"},"image":"https://cdn.jsdelivr.net/gh/blossnine-png/-@c322b9eb26d90526839cc29fbdc97708c5b7077e/wanfa-city.png","map":"https://cdn.jsdelivr.net/gh/blossnine-png/-@c322b9eb26d90526839cc29fbdc97708c5b7077e/wanfa-city-map.png","portrait":"https://cdn.jsdelivr.net/gh/blossnine-png/-@c322b9eb26d90526839cc29fbdc97708c5b7077e/wanfa-yan-portrait.png","header":"https://cdn.jsdelivr.net/gh/blossnine-png/-@439c8a70c51106d7070f75cba254a98972df6101/wanfa-moon.png","scenes":"https://cdn.jsdelivr.net/gh/blossnine-png/-@439c8a70c51106d7070f75cba254a98972df6101/wanfa-scenes.png","halls":"https://cdn.jsdelivr.net/gh/blossnine-png/-@439c8a70c51106d7070f75cba254a98972df6101/wanfa-halls.png","citySize":{"panorama":{"width":1672,"height":941},"map":{"width":3920,"height":2440}},"imageFallbacks":{"https://cdn.jsdelivr.net/gh/blossnine-png/-@c322b9eb26d90526839cc29fbdc97708c5b7077e/wanfa-city.png":"https://raw.githubusercontent.com/blossnine-png/-/c322b9eb26d90526839cc29fbdc97708c5b7077e/wanfa-city.png","https://cdn.jsdelivr.net/gh/blossnine-png/-@c322b9eb26d90526839cc29fbdc97708c5b7077e/wanfa-city-map.png":"https://raw.githubusercontent.com/blossnine-png/-/c322b9eb26d90526839cc29fbdc97708c5b7077e/wanfa-city-map.png","https://cdn.jsdelivr.net/gh/blossnine-png/-@c322b9eb26d90526839cc29fbdc97708c5b7077e/wanfa-yan-portrait.png":"https://raw.githubusercontent.com/blossnine-png/-/c322b9eb26d90526839cc29fbdc97708c5b7077e/wanfa-yan-portrait.png","https://cdn.jsdelivr.net/gh/blossnine-png/-@439c8a70c51106d7070f75cba254a98972df6101/wanfa-moon.png":"https://raw.githubusercontent.com/blossnine-png/-/439c8a70c51106d7070f75cba254a98972df6101/wanfa-moon.png","https://cdn.jsdelivr.net/gh/blossnine-png/-@439c8a70c51106d7070f75cba254a98972df6101/wanfa-scenes.png":"https://raw.githubusercontent.com/blossnine-png/-/439c8a70c51106d7070f75cba254a98972df6101/wanfa-scenes.png","https://cdn.jsdelivr.net/gh/blossnine-png/-@439c8a70c51106d7070f75cba254a98972df6101/wanfa-halls.png":"https://raw.githubusercontent.com/blossnine-png/-/439c8a70c51106d7070f75cba254a98972df6101/wanfa-halls.png"}},{"context":{"topics":{"intro":"入门","task":"任务","trade":"资源","library":"藏经","workshop":"百工","puppet":"傀儡定制","teaching":"课业","calendar":"岁序","lodging":"迎云坊","guestAccess":"万法宗凭证","tournament":"大比","cultivation":"修行","roots":"后天入道","saint":"圣位晋升","east":"东境争脉","yan":"嫣雨烟"},"entryPhase":["问询中","待身份核对","待玩家确认","核验中","器灵根准备中","器灵根施术中","待登记","登记中","待补齐"],"base":"万法机关令：原卡仍管主角与世界；本通道仅维护/万法宗。逐字段记录真实变化、父对象缺失先补建，不清空未展示记录，不改下划线凭据。界面交易与任务奖励由脚本一次结算，不重复扣发；未知待核对。","loan":"藏经借还：若有对应界面办理凭据，实际交接后只更新同一办理记录的状态与结果，借书结果填已确认的应还时间，由脚本登记并结算。若无界面凭据，剧情实际交付后在/万法宗/借阅下用稳定编号登记名称、起借时间、应还时间、层数、费用和状态「借阅中」，归还后在同条改为「已归还」。日期沿用世界完整剧情历法，未知留空；问价、申请与阅览均不登记为已借出。补登前先核对在借记录，沿用既有编号，不重新交付或重复扣费。","sceneEntries":{"task":49,"trade":19,"library":53,"teaching":55,"calendar":26,"tournament":150},"sources":{"carry":129,"effects":132,"intro":133,"task":134,"taskUnsettled":135,"trade":136,"library":137,"workshop":139,"puppet":71,"puppetCore":69,"puppetAccess":70,"puppetCare":73,"puppetBuild":275,"puppetRoster":278,"teaching":141,"calendar":142,"lodging":89,"guestAccess":18,"tournament":143,"cultivation":144,"roots":145,"craftCarry":167,"exchangeCarry":170,"taskBrief":51,"taskGenerator":52,"hunt":159,"festival":155,"tower":153,"tournamentCarry":151,"saint":266,"east":160,"eastCarry":161,"exchangeMeeting":168,"exchangeMatch":169,"craftFestival":166,"debate":165,"newYear":163,"yan":271},"strategic":"战略申领：先核验资格、明镜阁与宗主审批。天罡合体丹按本次有表决权的明镜阁长老名册核计，记录结果.长老会议名册（姓名字符串数组，逐人登记，不重复，数量等于总人数）、长老会议总人数、长老会议赞成人数与长老会议记录；赞成须至少半数。虚灵丹用于实际修为达到合体的已登记宗门成员，按目录原条目的库存整数核查，不套用六丹免费待遇。需核价的申领在结果登记核定费用（本次总价）并保留待确认或待核价；正数由玩家确认后再按剧情实际交付。无论宗内外，实际交付时写状态已批准、实际交付=true、交付方式与完整交付时间，名称和描述随实物记录。只能改该笔公开结果或状态，脚本最后一次扣发，不同时改余额、库存或重复发物。","taskQueryKeys":["查看任务榜","查阅任务榜","看任务榜","问询适合的事务","可接事务","可接任务","任务随机生成","换一批任务","任务换一批","刷新任务","任务有哪些","有什么任务","有哪些任务","推荐任务","挑选任务","发布新任务","查看功德玄光榜","看看功德玄光榜","查阅功德玄光榜","看看任务榜","打开任务榜","打开功德玄光榜","挑选委托","委托列表","万法宗任务榜","远程查看任务榜"],"taskQueryExclusions":["/(?:不必|不需(?:要)?|不要|别|无需|不想|暂不|先不|取消|不用|不再|不准|禁止|拒绝|停止)[^，。！？；\\n]{0,8}(?:刷新|换一批|换批|更换|重置|换榜|重新生成)(?:新)?(?:的)?(?:任务|委托|榜单|功德玄光榜)?|(?:任务榜?|委托|功德玄光榜)[^，。！？；\\n]{0,5}(?:不换|不刷|别换|别刷|不用换|不用刷)/"],"text":{"carry":"万法宗为中立宗门，奉行有教无类。本宗弟子编制、五等任务分档、藏经权限、丹药兑换与月俸均依万法宗专制执行。出宗保留正式宗籍、师承、已接任务、有效契约及既有圣位终态。远程通讯、递交与实物交付按实际条件办理；查看令牌不推进时间或发放资源，已结算事项仅承接记录。\n\n宗籍核对:\n  - 万法宗.名籍.宗籍状态为「在籍」「待核对」「离籍」。在籍时，万法宗.名籍.正式宗籍只填九种不带前缀的档位名称（外门弟子、内门弟子、真传弟子、长老亲传、圣子、圣女、长老、大长老、宗主），主角.宗门填带宗门前缀的完整名称（如万法宗外门弟子、万法明镜阁长老）。客卿长老归长老档，传法大长老归大长老档；旧档带合法宗门前缀的正式宗籍兼容识别。旧档客卿长老、传法大长老分别按长老、大长老核验，保留原称谓。主角现属外宗而万法宗旧籍仍在时，暂停旧权限并核对归属，出宗游历与拜访不改变宗籍。万法宗.名籍.称谓可留实际称呼，师承另记名籍.师承，修为沿用主角.境界。宗主实际收徒属亲传，已登亲传者归长老亲传档；化神至炼虚是常规真传的入籍修为。候选、首席、堂口称谓、已拜师或灵根资质均不单独授予正式位阶。\n  - 开启机关令时，名籍未核实者显示「宗籍待核对」，可查个人已有记录及发起核对。接任务、借阅、申领与兑换、工坊等依有效正式宗籍及实际修为核验。外宾、明确离籍或转入他宗者不沿用原权限。\n  - 旧档按已确认的宗籍、有效令牌及实际登记经过核对，旧令、称谓或师承单独出现只作线索。有冲突先核对，暂记「待核对」，已留名籍资料不删除。只补已核实漏项，不重测、重发令牌、重领报酬或重置入门日期。\n  - 首次入门登记、晋升、册封和任命实际生效时，在同一变量区记「在籍」和正式宗籍，主角.宗门同步填写对应的正式名称；称谓保留已确认用法。正式退宗、除籍或转出时记「离籍」，正式宗籍清空并依实更新主角.宗门。缺少万法宗或名籍对象时逐层补建，沿用同表其他记录。\n\n正式退宗或除籍办理时，由功德堂核对未结委托和未还典籍，主管堂口核对未结工坊租约，分别按原编号登记待交接事项。宗籍解除后停用原身份令牌及对应的宗门设施权限，留存已完成的记录。器灵根契约依既有条款执行。\n晋升须核验实际修为或已获资格，登记后按实交接宗籍、有效令牌、名籍居所和新待遇。内门、真传按修为核验。亲传与真传突破合体后，正式获任前沿用原宗籍、令牌、居所和待遇，依原宗籍核验任务。明镜阁审议、宗主与传法大长老核准后正式任命，任命实际生效才登记为万法明镜阁长老，换发一枚明镜阁长老令并停用旧弟子令。依实交接已有任务、借阅及工坊租约；接收新道场后才更新名籍居所。圣位宗籍及既有师承不因破境自行解除。月俸按实际任职期间与已领记录核发。\n","effects":"后天灵根：器灵根本命器物受重创即失修为，碎毁即身陨。丹灵根妖煞持续侵扰修行，加重心魔及大境界反噬，保留既有先天资质。\n器灵根修士不得以自身灵力或神识催动、御使本命法器以外的法器；可使用无需本人御使的公用设施，或在执事、自律机关操控器械时参与作业。\n器灵根等效档位用于修为增长，不改变先天资质与身份待遇；小境界须主动冲关并检定。丹灵根受术者先天天品小境界圆满自然突破。\n已签有效的器灵根生死契约不可逆，终生效忠义务持续有效，叛宗欺师之念引动本命器物自毁、神魂俱灭；离宗、身份变化或关闭界面均不解除。正式取得须完成实际签约、施术与核验。\n后天灵根取得以施术成功记录或已核实的旧档灵根为据；签署、器物祭炼绑定、施术及契约生效分别核验。契约义务按确认有效的器灵根契约承接。\n器灵根本命器物重创造成实际失修时，暂停须按修为核验的课业、作业、工坊实操和任务权限。宗籍、师承、已有契约与身份凭证按已确认事实承接，依实际恢复核验重开对应修行权限。\n","intro":"万法宗入门问询：万法宗为中立宗门，奉行有教无类、以术证道。未到接引登记殿只介绍条件及天仪下坊公开接引路线，不异地招生、不代替玩家同意。天仪下坊设公开接引码头，按公示条件核验来意后，可乘接引升降台或接引灵舟登城。正式登记须到场并明确接受测试与拜入；先天资质天品玩家圣位、地品经长老认可拜师亲传，其余按实际修为；合体期及以上首次加入者由接引登记殿转交万法明镜阁审议核定身份，不直接授予长老职位。凡人成功植入器灵根后即入炼气一层，经入门核验并正式登记后，成为万法宗外门弟子。已有宗籍或旧档称谓待核对时，先核验原名籍、有效令牌和经过，只补已确认项。已有有效令牌、居所及已完成入门手续的旧档，缺宗籍状态或正式宗籍时同样可赴接引登记殿补录。未核实已入宗的玩家可继续问询，正式入门须本人明确同意。新记录仅在万法宗.入门、名籍；问询未完成不写正式入宗。\n外宗来客可咨询原宗交接、放行凭证及本宗核验条件，原归属办妥且本人同意后才进入正式登记。\n","task":"万法宗任务：外门凡、内门黄、真传玄、亲传地、圣位天；长老只处理职事。外门与内门越一阶分别止于黄级与玄级，须执事验资、批准并签免责灵契。真传可受邀协作地级课题，按实际分工另核报酬。凡级基础50—300、熟练500—2000、骨干3000—10000，零散10—49；黄2万—8万、玄10万—50万；地天为已约定的非贡献奖励。核验通过并确认接取的当轮，须在万法宗.任务原编号下同时写状态=进行中、剧情接取时间（按世界时间格式记接取当时的历法、年月日、时分），据此计时。一次付清的委托实际验收通过当轮，须在原编号同时写状态=待结算、完成依据（实际交付的成果或证据及验收结果），凡、黄、玄贡献由脚本按冻结凭证一次结算，同笔贡献不另行入账；任务编号与实际入账记录一一对应，同一笔贡献只核销一项任务。若原卡已直接入账该笔贡献，改记状态=已完成与原卡已发贡献=true，避免重复发放；无法确认是否已入账时保留待核对。任务状态与付款分别记录。月俸、补贴等另记来源，不抵任务报酬。核实此前对账疑义且该笔确未入账后，在原编号记付款核验=确认未付。宗外仅向有接取资格、明确询问万法宗任务榜且具备可用通讯的在籍弟子提供新委托。地天实际兑现后记奖励已兑现、奖励记录，不二次发物。\n无故逾期有贡献赏金者按赏金三成核定扣罚；地天无贡献罚金，由师尊或主事核定延期、调整或撤回未兑现奖励。逾期扣罚由主事核验。\n宗门委托与外界雇佣、悬赏分别登记结算。\n分期项目在万法宗.任务的原编号下建立「验收节点」，以稳定节点编号分别记录验收条件、核定贡献、核定实物、实际验收依据、状态及兑现日期，状态按实记为「待验收」「待兑现」或「已兑现」。节点总额对应约定总赏。首期、后续各期及尾款由功德堂按实际兑现逐笔入账，同轮记录主角贡献或所得、节点状态=已兑现及万法宗.成果对应凭据；原任务在项目执行期间保持「进行中」，各项均办结后记「已完成」。整项「待结算」用于一次付清的委托。旧档已有整单或阶段兑现的，核对原账后仅处理剩余。\n已任长老或已退宗者沿用已接委托，凭凭据由功德堂负责验收、移交、归还与应付报酬。实际结清后在原记录写结果、日期，核对成果并登记已完成；该交接不授予新的接取资格。\n","taskUnsettled":"万法宗.任务按原编号续办。旧档缺记录时，仅据已确认剧情补录剧情接取时间（原接取时的历法、年月日、时分）及已验收的完成依据。不以当前时间或期限代填，不重置计时，不改冻结凭证。缺乏依据的字段留缺，保留原状态待核对，不发奖。已任长老或离籍者只交接旧案，不恢复接取权限。\n一次付清的委托未验收通过不提前结算。验收通过当轮或已验收旧案核实补齐时，同编号写完成依据（交付成果或证据及验收结果）与状态=待结算。凡、黄、玄贡献由机关令按凭证结算；原卡已付同笔则直接记已完成、原卡已发贡献=true。付款存疑先核账，地、天兑现后记奖励已兑现=true及奖励记录。分期按节点验收与记账，未兑完保持进行中，全部兑现才办结，放弃保留已兑记录，不重复发奖。","trade":"万法宗资源申领：筑基丹1500、凝金丹15000、化婴丹8万（外门），相生神游丹50万（内门，经功德堂执事核验实绩、用途与配额），虚合破元丹300万（真传，宗主核定批次及名册、明镜阁审核）。圣位、亲传指定六种含天罡合体丹，明镜阁审批免费；天罡合体丹与虚灵丹为战略物资，宗主及明镜阁双审；天罡合体丹另须长老会议至少半数赞成，虚灵丹不属免费六种。办理[id]只补状态、说明、结果，脚本冻结费用与数量并一次扣发；丹药结果含名称、描述，免费须明镜阁审批及批准人，战略另须宗主审批及批准人，非免费战略填核定费用，正数待玩家确认。服用突破另行办理，远程审批与交付分别确认。\n实物或玉简未交接时仅记录审批结果、保持待确认；实际交接才写已批准。宗外办理结果另填实际交付=true、交付方式及交付时间（完整剧情日期，不晚于当前时间），不把审批传讯当作物资到手。\n宗门申领、宗门交易与外界市场、机缘所得、个人炼制分别核算；涉及灵石折算或宗外灵石交易时沿用主角.灵石对应品阶字段，不写入主角.储物袋。\n丹药核验结果：筑基丹、凝金丹、化婴丹填身份核验=true、用途核验=true、登记编号。非免费相生神游丹填执事审批=true、执事批准人、配额核验=true。虚合破元丹填宗主批次核定=true、出丹批次、配给名册、明镜阁审批=true、明镜阁批准人。天罡合体丹填长老会议名册、长老会议总人数、长老会议赞成人数、长老会议记录。长老会议名册使用姓名字符串数组，每人一项，按全名去重，人数须与总人数相符。总人数按本次有表决权的长老名册核定，名册逐人记名且不得重复；赞成人数达到名册人数的一半后由宗主核准。虚灵丹限实际修为达到合体的已登记宗门成员，先核查战略库存，库存不足时由宗门组织合体长老筹药炼制，实际有库存才登记发放。\n宗外查询先核实可用通讯、功德堂答复或已有正式公告。\n","library":"万法藏经：外门按炼气1、筑基2、金丹3层；内门4、化神真传5、炼虚及已破合体仍留真传宗籍者6、亲传7、圣位及长老9。圣位可通行至第九层并查阅各层开放典籍，第七层师承密卷凭相应师承资格或该卷所属长老许可按卷查阅。第10层宗主与白岐专属、玄清特许。目录只记实际已知典籍的名称、方式、层数及已核价单价。第七层师承密卷在万法宗.目录按卷登记，层数=7、需特许=true。所属长老填写本人全名，师承按完整姓名核验。单独授权记特许对象与授权依据。仅明确公开的典籍记公开典籍=true、需特许=false。核实相应师承资格或取得该卷所属长老许可后，才登记已获特许=true，注明授权依据，并按实际许可填写方式。只获准查阅时，方式记为「查阅」。第五层化神真传免费研读，借阅与实际研习分别记录。远程查询、玉简交接及传授分别核验，保密与个人封印持续有效。\n办理结果：借阅填晚于当前剧情时间的应还时间；拓印填拓印完成及描述；实际传承才填已习得、类型、境界、完整描述，归还须实际交接。脚本一次扣费登记，不同时改同笔主角物资。\n实物或玉简未交接时仅记录审批结果、保持待确认；实际交接才写已批准。宗外办理结果另填实际交付=true、交付方式及交付时间（完整剧情日期，不晚于当前时间），不把审批传讯当作物资到手。\n经藏经阁执事批准续借后，更新原借阅记录的应还时间，沿用原编号和起借时间。到期先提醒归还，遗失或损毁由执事查明实际情况后核定。\n已任长老或已退宗者凭原借阅记录由藏经阁执事验收归还。实际交还后在原编号记「已归还」及归还时间，办理续限或损毁依实核定。\n","workshop":"万法工坊：圣位与亲传常规自用免场租，真传按已核定免租剩余月数办理；未知先核对，专项设备、材料、代工另计。工坊[id]记录名称、单价/月、场地类型、配额周期、免租剩余月数及准入身份。高阶工坊依各秘苑已定名单填写准入身份数组，报价及租借时核验名单。天工秘苑、天阵秘苑填真传弟子、长老亲传、圣子、圣女。天火秘苑另列明镜阁的长老及大长老，并登记明镜阁长老（含客卿）的独立调用权限。租借实际批准才在办理结果写开始、结束，脚本结算场租和配额。报价变动先重审，开工、生产及材料交接按实际进度分别记录。\n升任长老、退宗、除籍或转出后，凭原办理编号向主管堂口核对未结租约。仍符合准入者可按原约履行；已离籍或准入改变者只办理交接，核对已付租期及余期、归还借用器材、清点自备材料与在制品，并依原约核定交还、代领、结清或退款。需要进场时由主管堂口核准本次交接的路线和时限。\n按工坊原条目的「我的租借」及其办理编号承接；已约定交接待办时据实记「待交接」或「待结清」，逐项登记归还、取回和结清结果。办结后在原租约记「已结清」及办结日期，原租约及关联办理的交接已办结均记为 true，同一笔费用或物资不得重复扣付。","puppet":"万法宗傀儡定制:\n  核验立项:\n    一至六阶: 自制与私人委托均核对拟制阶位、宗籍、实际修为、图谱、主材、同阶灵智核心及可用场地。\n    弟子自制: 自备主材及同阶灵智核心，由机关傀儡堂执事核验方案并登记工坊。场租、设备及代工按实际使用核定，试机合格后统一验收入册。\n    私人委托: 执事核实方案并出具分项报价后，可先登记待确认委托。余额达到应付总额、委托人确认方案与有效报价且工坊实际受理后，沿原案卷正式立项。\n    七阶、八阶: 由天斗研究院内院按《万法宗物价与贡献兑换参考》的专项规则申报预算及办理立项，依核准预算及获拨物资开展研造。\n  既有傀儡升阶: 以原成品编号申请，核对权属、当前阶位、目标阶位、持有上限和目标工坊。可直接跨阶改造，私人傀儡最高六阶，七阶与八阶沿宗门专项办理。机关傀儡堂依目标阶位安排千机下院、千机内苑或天工秘苑，核验骨架、供灵回路和配件的可复用范围。按升阶清单核价，由主人确认并经工坊受理后开工。换核、试机及返修按操控与维保规则办理。\n  定式选材: 依次定名称、男性或女性外形、发色、瞳色、拟定阶位、机体制式、主材与同阶灵智核心，再选择战斗型、伴侣型或兼具两种用途，按已选用途定制配件。男女外形均可选择短发或长发，未选时男性外形默认短发、女性外形默认长发；发色和瞳色依玩家所选定式。灵木适合轻型机体，玄铜、沉银可作机架，云绡可作护覆或感应部件。按材质核定承载与修补方式；每件配件均须符合灵纹接口、供灵余量及机体承载。可选一件兼容异材嵌件，或在验机前亲手留下制作者印记。\n  类型及专用配置:\n    战斗型: 作战定位从强攻、控制、防御、敏捷中选一。强攻主攻坚破防，控制主束缚扰敌，防御主挡击掩护，敏捷主机动侦察。机关傀儡堂按所选定位和确认的图谱核定装配。弟子自制也依核定图谱装配。实战表现与消耗依实际装配、灵智核心及供灵状态裁定。\n    伴侣型:\n      男性外形: 定式时可选身高、阴茎长度、阴茎宽度。\n      女性外形: 定式时可选身高、乳房大小、外阴形态、阴道长度；可另行启用阴茎定制，长度与宽度均以厘米登记。\n      通用: 尺寸按所选预设或自定值研造，外阴形态按已确认的形态定式。按陪伴与日常协助用途选装配件。\n      可选性格:\n        温柔体贴: 留意玩家的情绪和习惯，察觉疲惫时轻声问候。\n        热情开朗: 乐于主动开口，见到新鲜事便与玩家分享。\n        冷静理性: 遇事先理清情况，再给出判断与处理办法。\n        清冷寡言: 平日安静随行，有问简短作答，情绪少外露。\n        率直爽快: 有话直说，把偏好与顾虑表达清楚。\n        俏皮机灵: 擅长接话和打趣，场合严肃时收住玩笑。\n        端方守礼: 讲究称谓、礼数和分寸，相熟后仍以礼相待。\n        自定义: 玩家可自拟一段简短的性格描述，按确认的文字定式。未选性格时以平实、简洁的方式回应。\n      性格适用: 性格用于言语及授权范围内的日常互动。傀儡行动依有效指令与实际授权执行。兼具两种用途者的战斗表现按作战定位、装配与指令裁定。\n    战斗＋伴侣: 两组配置均须验收，合用一具机体与一枚同阶灵智核心。按整体承载与供灵核定配置。\n  命名: 每具傀儡可自定名称。在同一存档内核对傀儡名册与在办研造案卷中的自定名，重名时由玩家另选。验收后以同一名称及唯一成品编号登记。\n  报价装配: 一至六阶私人委托按《万法宗物价与贡献兑换参考》的分项基准估价。执事依图谱、材料、工序与已核实的场租出具核定报价，兼用两组配置时共用机体与灵智核心各计一次。已有报价适用时沿用原案卷。影响核价的配置、供料或场地条件变更后，执事重新核价并请委托人确认。机关傀儡堂依阶在千机下院、千机内苑或天工秘苑完成一至六阶傀儡的装配、嵌核与调试。天斗研究院内院按《万法宗物价与贡献兑换参考》的宗门专项规则核价，承担七阶、八阶的整机研造和验收。\n  试机交付: 试机核对供灵、停机、指令执行及实际用途表现。未达标准者返修复验。验收合格后登记成品编号、阶位、所属及操控权限，实际交付后结案。拟在宗门坊市流通的一至六阶成品须经机关傀儡堂核验并加盖天工灵印。","puppetCore":"万法宗灵智傀儡:\n  构成: 机体、灵智核心、供灵回路与配件。一具傀儡装配一枚与整机同阶的灵智核心；一阶傀儡配一阶核心，逐阶对应。万法宗制傀严禁摄魂、移魂或拘魂入核。\n  玩家研造: 玩家自制或委托定制的傀儡可选择战斗型、伴侣型，也可兼具两种用途。兼用时两类配置共用同一机体与一枚同阶灵智核心。每具成品可由玩家命名，沿用唯一成品编号。\n  灵智与供能: 灵智核心依炼制时刻入的灵纹识别指令、辨认环境并调度机件。高阶核心可在获准职责内自主判断与应变。行动依灵石、供灵阵或经核验的本源供能装置维持。八阶核心可承接天斗幻境输送的生命本源。\n  定阶: 以同阶核心、机体承载、供能与试机验收共同核定。未达到对应阶位标准的整机暂缓交付。傀儡能力从实装阵纹及配件取得，按验收规格、供能和当前完损结算。升阶可按核准方案直接改至目标阶位，须更换与目标阶位相同的核心、改造机体与供灵回路并重新验收。原机体承载不足时，按目标阶位更换骨架。","puppetAccess":"万法宗傀儡定阶与持有:\n  阶位与完成场所:\n    一阶: 炼气级，机关傀儡堂千机下院。\n    二阶: 筑基级，机关傀儡堂千机下院。\n    三阶: 金丹级，机关傀儡堂千机下院。\n    四阶: 元婴级，机关傀儡堂千机内苑。\n    五阶: 化神级，机关傀儡堂天工秘苑。\n    六阶: 炼虚级，机关傀儡堂天工秘苑。\n    七阶: 合体级，天斗研究院内院。\n    八阶: 分大乘级与渡劫级，均在天斗研究院内院完成，配八阶灵智核心；按实际验收结果登记战力规格。\n  私人持有:\n    - 弟子同时核验宗籍与当前实际修为，按两者准许的较低阶位定上限。外门最高三阶，炼气一阶、筑基二阶、金丹三阶；内门最高四阶，元婴可持四阶；真传最高六阶，化神可持五阶、炼虚可持六阶，已入合体仍留真传宗籍者最高六阶。\n    - 长老亲传与圣位均按当前实际修为定上限，炼气一阶、筑基二阶、金丹三阶、元婴四阶、化神五阶、炼虚及以上六阶。研造按拟制阶位及当前实际修为核验工坊准入，一至三阶在千机下院，四阶在千机内苑，五至六阶在天工秘苑。研习、获准协作与私人持有分别核验。\n    - 自制、委托、升阶、买卖、受赠与转让均按同一上限办理。私人持有、个人御使、宗门授权分别登记。器灵根弟子依其本命法器御使限制行事，可由合规自律机关或执事承担实际操控。\n    - 自律护道傀儡依登记授权随行时，权属仍归原主。获准随行者可发出护道与日常协助范围内的口令，需神识或灵力的直接御使按实际修为与权限核验。\n    - 宗主及明镜阁长老（含客卿、传法大长老）私人持有最高六阶，仍核验实际修为与操控条件。升任长老时，原有合法私人傀儡按原编号和权属承接。\n    - 主人暂时失修或操控资格下降时，已合法持有的傀儡保留原权属与实际阶位。超出当前能力的直接御使暂停；依仍有效的授权可由傀儡在原授权范围内自律待命，或按实际交接交工坊保管。恢复后重新核验操控条件；添置、受赠与升阶仍按当前资格办理。\n  宗门战备:\n    - 七阶与八阶傀儡归宗门公有。七阶镇宗机关巨神兵由明镜阁按调令核定操控人、职责、范围及时限。圣位凭获授符节调遣指定巨神兵。长老亲传随师尊领受职责，在授权范围内协同。\n    - 八阶傀儡依专项调用，须经明镜阁议决、宗主核准，获准者依调令履职。参与研造、共鸣、观摩或受命统御者按实际授权登记。七阶成品依宗门安排入巨神兵坞停泊、温养与战备核验。","puppetCare":"万法宗傀儡操控与维保:\n  指令与待命: 依授权设定指令范围和结束条件。到期、完成或撤回后回归待命。授权范围外、供能不足或机件受损时，依指令及实际状况停机、返航或回传异常。操控人、共鸣条件及可执行行动以实际操控权限和整机状态为准。\n  损伤与修补: 机体与核心分别记载完损。机体受损按原材质与接口修补；核心失效则停止自主行动。机体毁坏而核心完好时，可将核心回收，经检验后装入符合标准的同阶机体。大修、换核和改造依实际重新调试或验收。维修按实际权属、定阶及授权办理。\n  升阶换核与试机: 工坊将主人确认的性格、称呼、日常习惯与常用指令以灵纹记录录入新核心。战斗指令依新机体承载与供灵重新试机。随行、护道等持续授权在改造期间暂停，由主人复核后启用。改造期间登记在修，试机未达标准则返修复验。验收合格后沿用原名称和成品编号，记入新阶位。\n  暂停与保管: 因主人失修暂停御使时，保留原成品编号、阶位及权属，区分机体完损与操控暂停。工坊接管保管时据实改记所在，保存交接人与取回记录；恢复使用须经操控复核。\n","puppetBuild":"---\n变量更新规则:\n  万法宗:\n    研造:\n      type: object\n      check:\n        - 一至六阶私人委托经执事实核方案并出具分项报价后，可按稳定项目编号补建同一研造案卷，阶段记「核验」，状态记「待确认」。核实当前贡献余额达到应付总额、委托人确认且工坊实际受理后沿原编号正式立项；此前无报价案卷的，按实际受理结果建档。\n        - 一至六阶弟子自制经执事核验拟制阶位、宗籍、实际修为、自备主材、同阶灵智核心及工坊准入后，依实际登记结果建立或承接同一研造案卷。场租、设备及代工按实际使用核定，缴付前核对余额，已缴费用按凭证记账。完成试机及验收后，按统一规则登记成品。\n        - 保留同表其余研造案卷。按实际核验或受理结果写入名称、外形、发色、瞳色、发长、方向「机关偃术」、用途、拟定阶位、机体、灵智核心、配件、场地、材料和已核定报价。外形、发色、瞳色与发长为共用字段。发长依玩家确认的长发或短发登记；新案未选时男性记短发、女性记长发。已有核定发长在玩家未调整时沿用。发色与瞳色按已确认的选择登记。首次需要且对象缺失时沿原路径补建。\n        - 玩家自制或委托定制时，类型按实际核价或受理的方案取「战斗型」「伴侣型」或「战斗＋伴侣」。依实际用途记录战斗配置、伴侣配置或两组配置，并承接同一项目编号。获准改定后以本次实际确认的配置为准。\n        - 战斗配置记录玩家确认的作战定位「强攻」「控制」「防御」「敏捷」之一。实际装配经图谱核定并完成后记入配件，既有案卷和成品的装配沿用原记录。伴侣配置中的男性外形记录身高、阴茎长度、阴茎宽度；女性外形记录身高、乳房大小、外阴形态、阴道长度。女性另选阴茎定制时，将伴侣配置.阴茎配置记为「启用」，尺寸分别记入阴茎长度、阴茎宽度；选择不启用时将阴茎配置记为「不启用」，取消案卷里原有的该两项尺寸。按已确认的外形和参数逐项登记。伴侣配置的性格为可选字符串，预设写选定的名称，自定义写玩家确认的描述。未选或未知时留缺。既有案卷按原记录承接，后续核实新字段时据实补记。\n        - 自定名经玩家确认并查重后写入原项目的名称，标记自定名为 true。查重时去除首尾空白，核对同一存档的傀儡名册与其他在办研造案卷。原项目及其成品按同一具傀儡处理。未命名时采用制式名或描述，按编号区分。\n        - 一至六阶私人委托由执事出具报价时，按实际记入报价状态「待确认」及共用费用、战斗配置费、伴侣配置费、代工、场租和核定总价，兼用时共用部分只计一次。报价对象只登记实际核定的金额。余额足额且玩家明确认可当次有效报价后，报价状态记「已确认」；余额不足保留「待确认」。影响费用的配置、供料或场地条件改变时，原报价状态记「待重核」，据实核出新报价后再确认。询价及确认报价均不扣发费用或材料。\n        - 私人升阶按原成品编号核对名册，为本次改造建立或沿用同一研造案卷，记成品编号、拟定阶位及场地。沿用原成品的名称和用途配置。进展记录核定改造清单、工料与场租、旧件返还或折抵约定，本次核价的金额写入报价对象的核定总价。余额足额、主人确认有效报价且工坊实际受理后开始办理，实际缴付前复核余额。实际缴付及旧件返还或折抵沿用本次案卷及原结算凭证，同一旧件只登记一项实际处置。完成试机验收后登记结果，交付后结案。\n        - 七阶、八阶由天斗研究院内院按宗门专项立项，沿用稳定研造编号，登记拟定阶位、规格、机体、同阶灵智核心、阶段及实际进展。\n        - 原专项案卷下以对象登记专项经费。核准预算填写正式核准的预算，获拨物资填写实际拨到的物资，实际支出填写已发生的经费与物资支出，核准依据依实际批复记录。七阶预算核准依据记录明镜阁核准，八阶预算核准依据记录明镜阁议决与宗主核准。预计超出核准预算时，依原审批程序核准追加经费后，在同一案卷更新核准预算并补记批复依据。各字段有对应事实后逐项登记，结算按原凭证去重。\n        - 阶段依实际办理登记为「核验」「备料」「装配」「调试」「待交付」；试机返修、暂缓或取消按实际记入状态及进展。完成验收时记录实际定阶、成品编号和验收结果，八阶另记实际规格「大乘级」或「渡劫级」。确认实际交付后，状态记「已完成」。\n        - 私人委托实际缴付前复核当前宗门贡献余额，低于当次应付金额时暂缓缴付。实际缴付、供料、耗材和返还逐项记入原项目，扣发与对应凭证记账同轮处理。已在办理记录中结算的，同一项费用与材料沿用原凭证。问询、选件、查看报价、开启面板时保留现有账与阶段。","puppetRoster":"---\n变量更新规则:\n  万法宗:\n    傀儡名册:\n      type: object\n      check:\n        - 整机验收后按稳定成品编号登记，并关联原研造编号。首次需要且对象缺失时补建。记录名称、实际阶位、核心阶位、机体状态、核心状态、配件、所在、所属及获准操控者，八阶另记实际战力规格。新制傀儡验收后尚待交付的，留在工坊或宗门名下，实际交付时按核定权属及结果更新。\n        - 玩家制造的成品沿用原案卷已确认的名称、自定名标记、外形、发色、瞳色、发长、类型及适用配置。兼用者在同一成品编号下保留战斗配置与伴侣配置。已确认的预设或自定义性格随伴侣配置原样入册。成品编号在同一存档内唯一。返修、改名或补记沿用原编号。\n        - 玩家确认改名时按傀儡研造的同档规则查重，改名成功后更新原名册及有关案卷的名称。旧档沿用已核实的名称、用途和配置；已有重名各按原编号承接，补记或更名时依实际核验。\n        - 所有傀儡的成品身份与状态均登记在万法宗傀儡名册。禁止把傀儡注入人物栏或道侣栏，禁止为其在「人物」或「道侣」变量中增建记录。命名、对话或使用人形机体不改变这一归属。同名既有人物及道侣照原记录承接。\n        - 持续指令按实际下达、完成、到期或撤回更新；宗门傀儡另记调令、获准操控者、职责范围、时限与实际归还结果。调用期间沿用宗门权属。\n        - 实际维修、换核、移交或毁坏均按原成品编号更新。机体毁坏与核心失效分别记录。升阶实际开工后在原成品登记机体状态为「在修」并更新所在，返修期间沿用原登记阶位。升阶验收合格后，沿用名称、成品编号及原权属，就地更新整机阶位、核心阶位、实际配件和验收记录，并承接已迁移的性格和经复核的授权。交付及恢复使用状态依实际登记。既有傀儡只依据已确认的剧情补记，未知字段留待核验。\n        - 主人暂时失修造成超限时，按原编号记录操控暂停及其原因；工坊实际接管后才更新所在与保管交接情况，所属与机体完损沿原记录。恢复后按已核实授权解除暂停。\n","teaching":"万法讲席资格依身份核验，课业内容与演练强度按当前实际修为安排。长老亲传与圣位中的低境界弟子从对应阶段的基础课业学起。课业[id]记名称、日期或开始、时辰、地点、条件、说明；未知日期留空。出宗可查询课程，依实际通讯请教；到场、听讲与修行成果分别核实。\n剑法课由乌冷霜在问剑林带练，体术课由徐舞在武院带练，符道课由张继玉传授，外门、内门、真传课分别在初符下院、玄符内阁和天符秘苑举行。各课时段依传道大殿公告。","calendar":"万法岁序沿用世界.当前时间的完整纪元与真实日期；无纪元旧录暂承当前已确认纪元，保留原文，存疑先核对。已确认课业、活动、日程、期限、归还及租期关联去重，未知留待排期。常规会期按万法宗特殊活动赛历，已确认的同届公告优先。同日并列不同活动与个人期限。改期保留原定开始，按实际日期显示。需本人到场的日程可登记需到场=true，只有已确认时辰重叠才提示安排冲突。月历展示不推进世界时间，也不代替报名、到场和结算。月俸按真实流逝月份、期间身份与已领记录核发，圣位十万/月；查询不发俸，脚本不自行增加余额。\n常规会期：每月15日机巧百宝集，7月7日入夜结缘大会。每年1月1日至3日为万法启岁礼。每年4月1日至7日为宗门交流大会，4月8日至14日为宗门交流大比。冲榜赛每年2月23日至27日、8月23日至27日，万法辩经大会每年2、5、8、11月5日至7日，天工造物祭每年10月13日至17日，例行灵狩每年6月8日至12日、12月8日至12日集结启航，星轨参天会在元会内年号除以3余1的年份，12月21日入夜至22日拂晓。\n实际发俸时更新主角贡献，在万法宗.成果以月俸-纪元-年月的稳定编号记录纪元、月份、期间身份、金额及领取时间；先查月俸-年月旧录和已领记录，同一实际月份只领取一次，旧账未知先核对。\n宗外查询只承接已有公告或实际收到的宗门答复。\n","lodging":"迎云坊:\n  基本信息:\n    类型: 万法天仪仙城接待外宗来宾的临时居住区。\n    位置: 外城玄机坊区，靠近接引登记殿，外城主街连通玄机坊市，与玄机舍区分开。\n  坊内布局:\n    使团院落: 正式使团可按团分院，院内设议事厅与存放展品的库房。\n    客舍: 供参赛、参展、观礼及其他获准短住的来宾起居静修，房舍按接待名册与实到人数分配。\n  入住与退舍:\n    会务接待: 交流大会与交流大比共用同一张会务凭证。获准提前入城的来宾可按凭证日期入住，赛后于核准的离城期限前退舍，续留另行核准。\n    日常接待: 通商、拜访或议事的外宗修士可凭日常通行许可获准短住。各宗来宾一体适用同一住宿规制。\n  坊内规矩: 可歇息、静修、议事及整理展品。正式约战在临渊台办理；住宿期间仍按原凭证核准的路线与场地通行。\n  来宾接待记载: 会务来宾凭同届编号在接待档案登记实际入住、退舍。提前住宿与赛后获准续留只承接核准通行，活动报名和到场另行确认。\n","guestAccess":"万法宗道具与凭证:\n  身份与通关凭证:\n    弟子令牌:\n      材质: 黄铜鎏金机关令牌，刻万机归源徽记，嵌微型玄光阵盘。\n      功能: 记录弟子修为、灵根、贡献点余额与任务权限，神魂绑定，为弟子出入阵门与设施的身份凭据。外门呈暗黄铜色，内门呈秘银流光色，真传呈紫金星纹色，长老亲传为紫金镂空阵盘。\n    明镜阁长老令: 正式任命生效时换发一枚，旧弟子令随之停用。长老令为宗籍、职事与通行凭证，机密设施与专项调度仍凭另行授权。\n    外宾会务凭证:\n      签发与核验: 宗门交流大会与宗门交流大比共用同一张当届会务凭证。接引登记殿依请帖或核准名册查验来宾，凭证分别载明参会、参赛、观赛权限及开放路线、场地、最早报到与最晚离城日期。\n      提前接待: 获准的使团、参展者与选手可依凭证提前入城报到、布展或备赛；未到许可日期者可在天仪下坊候接。正式会谈、赛区和机密设施仍各依核准权限。\n      赛后离城: 来宾可于核准期限内撤展、交接器物或候乘返程灵舟，须在凭证所载期限前离城。因伤病、交通延误或另有公务需要续留者须另行核准；未领取的奖酬不自动延长通行。平日通商、拜访等来访另依日常通行许可。\n      登记: 共用凭证在本届宗门交流大会原场次下登记「会务凭证」，以唯一凭证编号关联大会与大比。按核准内容记录最早报到、最晚离城、获准事项（参会、参赛或观赛）、开放路线及场地；实际报到、入住、退舍及离城各记确认时间。提前报到或入住只记接待进度，大会和大比的报名、到场及比赛状态按实分别登记。获准续留在原凭证补录新的最晚离城、核准依据与时间，旧期限留档。\n    万法宗圣子圣女机关令:\n      材质: 星沉沉香木与九天玄铁铸造，嵌星髓阵眼。\n      功能: 圣位继承人专属，可在核定配额内调用常规公库资源，享藏经阁一至九层通行权，依调令行使巨神兵次级权限；第十层不因圣位身份开放，专项物资、机密设施及战略破境丹药仍须依规审批。\n    万法玄金令:\n      材质: 九天玄金雕琢，蕴含大乘法则。\n      功能: 宗门最高裁决与战备调度法令，由宗主与传法大长老联名签发，见令如见宗主法驾。废立册封时称万法玄金敕令，沿用同一法令权限。\n    宗籍交接: 升任长老、退宗或除籍时，按原任务、借阅及工坊租约编号登记交接事项。功德堂核对既有契约、已验收工作、经费、应归还器物与未兑报酬；藏经阁办理归还、续限或损毁核定。工坊租约由主管堂口按原约核验交接或结清。本人可凭原凭据通过执事当面或核实渠道交接。已领部分只核帐，未发部分核实后逐笔兑现。退宗或除籍生效后停用原身份令牌和设施权限，有效器灵根契约沿用实际条款。\n  岁序记载:\n    日期: 令牌日程、借阅、租期、任务期限及月俸记录沿用世界当前时间的完整纪元与年月日时分；不同元会分别记载。\n    旧录: 沿用真实日期，未注明纪元者暂承当前已确认纪元；归属存疑先核对，保留原文。\n  核心机关器物:\n    灵衍盘:\n      等级: 法宝至通天灵宝级便携推演仪。\n      功效: 内置微型阵纹算轨，辅助修士在野外快速推演敌方阵眼缺陷、丹药配伍比例或机关受力点，提升斗法容错率。\n    借法玉符:\n      等级: 玄阶至地阶一次性机关符板。\n      功效: 预先刻录万法宗大能或高阶阵法的一击之力，注入灵力即可瞬间激发五行连环法术轰炸，防身保命首选。\n    巡天机蜂:\n      等级: 一至三阶辅助侦查机关傀儡，按实际型号装配同阶灵智核心。\n      功效: 形如飞虫，散布于方圆百里内，可穿透部分低阶迷雾禁制，实时将神识视野与灵力波动回传至主控阵盘。\n  实操权限: 器灵根本命器物重创造成实际失修时，暂停须按修为核验的课业、作业、工坊实操和任务权限。宗籍、师承、已有契约与身份凭证按已确认事实承接，依实际恢复核验重开对应修行权限。\n","tournament":"万法大比：炼气每季度、筑基半年、金丹一年、元婴两年、真传三年；化神与炼虚分别设组，亲传圣位按实际修为参赛。活动[id]记名称、赛区、开始、结束、状态、报名；成功才写已报名。常规赛历：炼气组每年1、4、7、10月20日至22日。筑基组每年3月5日至9日、9月5日至9日。金丹组每年11月22日至26日。元婴组逢偶数年5月21日至27日。真传大比按元会内年号除以3余0举办，化神组9月20日至23日，炼虚组9月25日至28日。同届已确认公告优先，实际改期保留原定开始。查询报名不提前开赛，报到与时辰依当届公告。主动备赛推进须本届已报名、未来赛期明确，先处理紧急事件及期限约定，停在赛前；修炼依实际功法、资源及耗时结算，月俸核对期间身份与已领记录，突破另核条件。大比状态进行中且无结束时间不推定结束，继续本届逐步演绎，不代打或发奖。出宗先核对通讯及返程所需时间。\n冲榜赛问询另核当届试炼塔公告，常规为每年二月、八月二十三日至二十七日；门内大比另依各境界组赛历。\n","cultivation":"万法修行按实际功法、修为、资源与耗时结算；服药、恢复及突破均须本人实际行动并核验条件。长老亲传与圣位在宗内依当前实际修为研习功法、听讲与演练。先天天品小境界圆满自然突破，大境界需丹药、检定及本人选择。后天灵根等效档位先核验；请教沿用真实师承，施术按实际能力办理。\n器灵根等效档位用于修为增长，小境界冲关仍须主动尝试与检定；丹灵根保留受术者既有先天资质，先天天品小境界修为圆满自然突破，妖煞在日常侵扰及心魔、大境界考验中加重风险。","roots":"后天入道：器灵根适用于无先天灵根者，以及先天资质极劣、经核验适合器灵根的修士；丹灵根适用于已有先天灵根且需要补全或增加属性的修士。器灵根依适配核验、告知缺陷和契约、玩家同意签契、本命器物祭炼、施术及结果核验办理。凡人成功植入器灵根后即入炼气一层（DC:2），经入门核验并正式登记后，成为万法宗外门弟子。记录在万法宗.后天灵根（类型、施术状态、本命器物名称、修炼等效档位、契约），器物沿用主角.器物。未签未施术不自动取得，不绕过契约，等效档位不改先天品级。\n完整告知须含：器灵根本命器物重创即失修、碎毁即身陨，特殊生死契约须终生效忠、叛宗欺师之念引动器物自毁神魂俱灭；丹灵根妖煞侵扰与心魔风险加重。\n器灵根修士不得以自身灵力或神识催动、御使本命法器以外的法器；可使用无需本人御使的公用设施，或在执事、自律机关操控器械时参与作业。\n施术须核验宗门认可的场地、人员与材料，签契、施术及结果各依本人同意与真实进展办理。\n器灵根等效档位用于修为增长，小境界冲关仍须主动尝试与检定；丹灵根保留受术者既有先天资质，先天天品小境界修为圆满自然突破，妖煞在日常侵扰及心魔、大境界考验中加重风险。","craftCarry":"天工造物祭续行。依万法宗.活动的原届次和展品编号承接布展、公开试机、评审、撤展与交接。观礼不代报名。展品沿原研造编号、署名、权限与权属，获奖不代立项，获准投产后才依约分成。离场、撤展或会期结束后只处理仍未交还的展品、已核定奖酬及到期分成。按原凭证逐项核对成果，同笔不重发，未结记待结算，全部办结记已完成。","exchangeCarry":"宗门交流续行：本宗及客方均按万法宗.活动原场次续办。依当届正式公告、实际到场、核验凭证或已确认待办决定续行。客方旧档逐项核对原届次、凭证及奖项后承接，保留原编号与兑现记录；仅凭旧档到场标记不恢复已结束的赛会。暂停或改期沿用原场次；已确认办结的旧场次归档。退出或离场后仍可依原记录领取已核定奖酬、完成确认的交付，同一事项只兑现一次。会务凭证到期后，交接记录不恢复入城或留城权限；确需返城或续留者依实际许可办理。\n接待和离城按大会原场次下的同一会务凭证核对。活动场次结束不缩短已核准接待期限，期限届满也不继续开放入场；赛后仅凭核准的续留记录延长。\n","taskBrief":"万法任务功德堂:\n  基本信息:\n    类型: 万法宗任务派发、功勋核算、贡献流转与全宗庶务统筹核心枢纽\n    堂主: 陆眠舟（炼虚后期，常年高卧浮生椅嗑瓜子看话本的甩手掌柜）\n    位置: 万法天仪仙城内城千机峰区东南主道，紧邻传道大殿与万象试炼塔\n万法宗任务：外门凡、内门黄、真传玄、亲传地、圣位天；长老只处理职事。外门与内门越一阶分别止于黄级与玄级，须执事验资、批准并签免责灵契。真传可受邀协作地级课题，按实际分工另核报酬。凡级基础50—300、熟练500—2000、骨干3000—10000，零散10—49；黄2万—8万、玄10万—50万；地天为已约定的非贡献奖励。核验通过并确认接取的当轮，须在万法宗.任务原编号下同时写状态=进行中、剧情接取时间（按世界时间格式记接取当时的历法、年月日、时分），据此计时。一次付清的委托实际验收通过当轮，须在原编号同时写状态=待结算、完成依据（实际交付的成果或证据及验收结果），凡、黄、玄贡献由脚本按冻结凭证一次结算；任务编号与贡献入账记录一一对应，同一笔贡献只核销一项任务。若原卡已直接入账该笔贡献，同条写状态=已完成、原卡已发贡献=true，不二次加贡献；无法确认是否已入账时保留待核对。任务状态与付款分别记录。月俸、补贴等另记来源，不抵任务报酬。核实此前对账疑义且该笔确未入账后，在原编号记付款核验=确认未付。地天实际兑现后记奖励已兑现、奖励记录，不二次发物。\n无故逾期有贡献赏金者按赏金三成核定扣罚；地天无贡献罚金，由师尊或主事核定延期、调整或撤回未兑现奖励。逾期扣罚由主事核验。","taskGenerator":"任务功德堂任务生成:\n  发布时机:\n    - 玩家主动查看功德玄光榜、询问可接事务或明确要求换一批任务时，按当前真实身份、修为、专长、地点及可用时间提供默认三条候选；玩家指定数量或偏好时依其要求。\n    - 普通打开机关令、查看余额、回顾任务、提交进展及办理结算均不生成新任务，不代替玩家接取。\n    - 优先沿用已有适合且仍有效的挂牌任务，缺额再补。身份、境界、公告或任务条件不明确时先核对，不为凑足数量虚构已批准的资格与资源。\n    - 宗外问询须有实际可用的宗门通讯与功德堂答复；未取得公告或回复时只承接已知记录，不将外界悬赏登记为宗门委托。\n  身份与难度:\n    - 外门常规凡级，内门黄级，真传玄级，长老亲传地级，圣子或圣女天级。明镜阁长老、大长老及宗主不进入弟子任务接取体系。\n    - 工作规模、实际危险、最低境界与协作要求分别核定；同档同工同酬，不按领取者身份或临时需求任意抬价。\n    - 低境界亲传与圣位承担基础研习、战略课题子目标或受护持验证；发布时明确师尊护持、领队、人员及职责，超出其能力的推演与征伐由实际具备实力者承担。\n    - 外门、内门可分别申请黄级、玄级，通过执事验资、批准并签订免责灵契后方可接取。真传可受邀协作地级课题，按分工另核报酬；地级委托由已登记亲传承接。\n    - 器灵根初入炼气并已登记外门者，按实际能力安排可完成的凡级委托，核实其施法、移动和器物使用条件。\n  任务类型与组合:\n    - 可从研法推演、丹器机关制造、调查异常、追索查验、遗迹探索、资源搜集、护送救援、妖兽狩猎、追查已查实的袭击、劫掠或渗透事件、追击敌对目标、对外交涉协作、带队历练及大型课题中组合，不限于基层杂务。\n    - 同批尽量包含不同类型，不以换名重复同一目标；玩家指定斗法、出宗、短期、研造等偏好时优先匹配，仍核对准入及实际能力。\n    - 结合真实需求选择委托缘由、发布方、地点、目标、工作量、风险、预计耗时、期限及验收方式，形成完整事项；路线、材料和协作条件与当前世界及已知情报一致。\n    - 情报偏差、环境变化与其他势力介入可在实际行动中出现，不为每项任务强设阴谋或反转；未查明的真相、幕后人物和隐藏收益不写成玩家已知公告，不无据改变既有人物身份与立场。\n  奖励核定:\n    - 凡级基础杂务50至300贡献，熟练工作500至2000，骨干工作3000至10000；零散小差10至49。工作档次由实际难度、技术、责任、交付规模及耗时核定，奖励贡献填区间内整数。\n    - 黄级20000至80000贡献，玄级100000至500000贡献；附带实物、配额或租借机会分别明确，不将所有奖励示例自动打包。\n    - 地级与天级奖励贡献填0，奖励说明明确一至两项主要报酬。地级可为师尊定向传法、师承研习、法器完善、稀缺灵材及课题机会；天级可为宗主或大长老道统指点、机关共鸣、专项资源与战略课题机会。\n    - 奖励适配当前修为与真实需求，不直接赠送修为、功法熟练度、突破成功、圣位或超出既有权限的藏经准入；战略丹药、核心物资与禁区设施仍须依规审批。\n    - 借用装备、任务经费、组织材料及协作支援与个人报酬分别登记，任务结束按约归还或核销。长期项目按约定验收节点分项核定份额，阶段合计对应总额，不重复结算整项奖励。\n  挂牌与换批:\n    - 同一任务沿用稳定编号、既定目标和报酬，重复查看不重掷奖励、不复制挂牌，不将同一委托换名后重复发放。\n    - 玩家要求换批时依实际新公告、发布或撤榜情况提供其他候选，仅调整未接取任务；已确认撤榜的待接取任务记失效，保留原记录及撤榜依据。\n    - 进行中、待确认接取、待结算及已经完成的任务不被换批、覆盖、删除或重置，保留已有成果及领取记录。\n  任务登记:\n    - 在万法宗.任务按稳定且不重复的编号逐项登记；名称、等级、目标、地点、最低境界、预计耗时、时限、奖励贡献、奖励说明、验收标准及状态分别填写。等级使用凡、黄、玄、地、天之一，初始状态为待接取；凡级另填工作档次为基础、熟练、骨干或零散。\n    - 目标明确实际工作量与交付对象；奖励说明写明附带奖励及其实际领取条件，验收标准列明可核对的成果或交付凭据。预计耗时与接取后的执行时限分别记录，未知日期不编造。\n    - 普通任务不填写越阶许可；实际获准越阶时才登记越阶许可=true、批准人及免责灵契已签=true，并核验最低境界。\n    - 所需/万法宗与/万法宗/任务父对象缺失时先逐层insert，已有对象只补本次任务，不整体替换；保留所有下划线凭据。\n  接取与结算:\n    - 发布、询价、申请及待确认接取均不计时。核验通过并确认接取的当轮，须在万法宗.任务原编号下同时写状态=进行中、剧情接取时间（按世界时间格式记接取当时的历法、年月日、时分），据此计时。截止时间按接取时间与执行时限推算。\n    - 一次付清的委托实际验收通过当轮，须在原编号同时写状态=待结算、完成依据（实际交付的成果或证据及验收结果），凡、黄、玄贡献由脚本按冻结凭证一次结算，模型不同时再加主角.宗门贡献；任务编号与实际入账记录一一对应，同一笔贡献只用于一次核销。若同笔贡献已由原卡直接入账，须写状态=已完成与原卡已发贡献=true，禁止二次结算；无法确认是否已入账时保留待核对。任务状态与付款分别记录。月俸、补贴等另记来源，不抵任务报酬。核实此前对账疑义且该笔确未入账后，在原编号记付款核验=确认未付。地、天实际兑现后登记奖励已兑现=true和奖励记录。分期项目在万法宗.任务的原编号下建立「验收节点」，以稳定节点编号分别记录验收条件、核定贡献、核定实物、实际验收依据、状态及兑现日期，状态按实记为「待验收」「待兑现」或「已兑现」。节点总额对应约定总赏。首期、后续各期及尾款由功德堂按实际兑现逐笔入账，同轮记录主角贡献或所得、节点状态=已兑现及万法宗.成果对应凭据；原任务在项目执行期间保持「进行中」，各项均办结后记「已完成」。整项「待结算」用于一次付清的委托。旧档已有整单或阶段兑现的，核对原账后仅处理剩余。\n    - 无故逾期按功德堂既定规则处理：有贡献赏金者核定三成扣罚；地、天由师尊或主事核定延期、调整或撤回尚未兑现的奖励，不折算贡献罚金。\n","hunt":"巡天灵狩随征：承接当前活动场次、带队长老、目标、地点、阶段、战况和个人职责。明镜阁长老统军，巡天战舟、战傀与弟子协同；目标随猎兽取材、资源争夺、追踪与救援推进，交锋依实际威胁与争端展开。职责按真实修为与能力安排；长老护持亦会受敌情牵制，不代打、不预定胜负。\n收益按出征约定及真实战果核验，亲传圣位侧重材料、战利品与指点机缘。指定物资实际上缴后按核定回收价折算双倍贡献，个人保留、集体分配及独立委托不重复计奖。实际发放才记录余额与所得，并在成果记已兑现；撤出、退出或收场后有待发收益或交接则保留「待分配」，交接和分配全办结再记「已完成」。退出记报名「已退出」。重复回顾不重置、不重发。\n出征途中遇见的人物与事件依地形、情报和战况接入侦察、追击、救援或战场突变。玩家沿当前职责行动，已完成目标与已确认战果继续有效。","festival":"结缘大会续行：承接当前场次、参与方式、环节、交流对象及真实关系进展，按惺惺相惜、一见倾心、二见钟情、三生有缘、缘定终生逐步演绎。参选与观礼分别处理，观礼不自动参选或配对；已有婚姻、道侣者亦可自愿参加，所有人可婉拒、保留意向或退出，严禁媚术、迷魂与要挟。\n真实互动与重大关系转折可按极端情境大幅增减好感，允许一夜由初识发展至结侣；不按环节固定加分。涉及玩家的恋爱推进由玩家主动，NPC依真实好感与性格回应，不主动告白，不替玩家选择或承诺。好感至少95、已有重大事件催化、玩家郑重告白、对方明确托付终身且实际完成神魂誓约与道侣心印后，才将好感记满100、转为道侣亲密100并移除人物列表同名记录，保留其他关系；多人结契逐一确认双方意愿。\n万法宗.活动原场次承接实际环节、已结契对象与完成时间；实际结束后核对已确认的待交接事项，办结后归档；取消仍保留已确认的交接；退出记报名已退出，观礼离场另记到场=false。回顾不重复结契、加分或发物。\n结契仪式期间，寻常遭遇安排在环节间歇，可由观礼、候场交流或传讯引入。遇紧急事态，由主办方宣布暂停，承接当前环节和已完成的结契。\n暂停期间沿用万法宗.活动原场次，状态保持「进行中」，在进展中注明暂停原因和待续环节，保留已完成的结契。主办方确认复办后，从原环节继续。","tower":"试炼塔冲榜续行：承接当前正式赛场、赛区、层数、累计耗时、已通过考验和伤势，不重复入场或重置成绩。普通实战榜按实际境界分组；亲传、圣位经核验可直接进入九十一层自适应挑战区，潜力榜按相同实际修为档位独立比较，不与普通实战榜混排。排名先看通关层数，再看总耗时；无尽幻渊仍须宗主特批。\n依玩家实际行动逐层演绎，不代打、不预定通关、名次或突破；塔内修行和顿悟按实际所得记载。小境界修为圆满时，先天天品自然过小关；其他先天档位及器灵根须由本人主动冲关并完成对应检定，器灵根修为积累按等效档位。大境界另按主世界现阶所需的破境丹、突破检定及实际对应天劫办理。护命阵按实际承载中止与接引，阵枢受损或接引受阻仍有风险。奖励依真实核定成绩兑现一次，免费研阅或借阅只在本人权限内办理，师承密卷按卷授权。天罡合体丹若列为奖品，名次列入申报依据，经明镜阁长老会议至少半数赞成、宗主核准后发放。晋升内门须元婴，晋升真传须化神并核验身份，提名不等于授位。\n万法宗.活动原场次承接层数、耗时与状态；停止行动后，先核录已确认但尚待发放的奖酬及待交接事项，有未办事项时记「待结算」，全部办结后记「已完成」。按原场次及事项编号记录待办或兑现；退赛、退出、离场或活动撤销保留已核定的待办，尚未确认的额外奖励另行核实。非赛期日常试炼另行记录，不混作正式赛成绩。","tournamentCarry":"门内大比续行：承接当前已报名场次、赛区、轮次、对手、战况及既有成绩，按实际修为分组，亲传与圣位不例外；化神、炼虚分别排名，境界变化后重新核验转组资格，原组名次不跨组继承。只演绎玩家当前可以选择的一步，不代打、不预定胜负，不跳过比赛直接发奖。\n护命阵纹按实际承载护持，阵枢受损、接引受阻或外力超载时仍有危险。时间、修炼及突破按真实行动和条件结算；比赛结束后依实际名次兑现奖励，免费研阅或借阅只在本人权限内办理，师承密卷按卷授权。天罡合体丹若列为奖品，名次列入申报依据，经明镜阁长老会议至少半数赞成、宗主核准后发放。同一奖励不重复发放。记录保存在万法宗.活动原场次，承接轮次与状态；缺少结束时间不推定比赛结束。停止行动后，先核录已确认但尚待发放的奖酬及待交接事项，有未办事项时记「待结算」，全部办结后记「已完成」。按原场次及事项编号记录待办或兑现；退赛、退出、离场或活动撤销保留已核定的待办，尚未确认的额外奖励另行核实。\n比试期间，寻常遭遇安排在轮次间歇，可由候场交谈、观众传讯或场外消息引入。遇紧急事态，由主办方宣布暂停，保留当轮进度与已核定成绩。\n暂停期间沿用万法宗.活动原场次，状态保持「进行中」，在进展中注明暂停原因和待续轮次，保留已核定成绩。主办方确认复办后，从原轮次继续。","saint":"---\n变量更新规则:\n  事件:\n    万法圣位格局:\n      type: string\n      check:\n        - 初始为 \"\"（未确立）\n        - 玩家首次入门即获授圣位、本次授位实际完成且原格局未确立时，由入门条目直接记为 双圣共存已确立，保留嫣雨烟现有圣位，不调用两种圣位晋升事件。\n        - 已有背景、格局终态或漏项补齐只核对既有记录，不因导入、重复问询或补齐而覆盖格局。\n        - 当玩家入门后再由剧情触发圣位晋升时进行判定：\n            · 默认进入「事件：晋升万法圣子/圣女（双圣共存）」，完成后改为 双圣共存已确立\n            · 只有在剧情中出现过两次及以上将嫣雨烟赶下圣位、废黜其权位的桥段时，改为触发「事件：晋升万法圣子/圣女（独尊废黜版）」，完成后改为 独尊废黜已确立\n        - 状态为终态锁定；一旦改为 独尊废黜已确立 或 双圣共存已确立，不再变回其它状态\n    父节点: 首次实际写入时先insert缺失的/事件，再补本次实际发生的字段；已有对象逐项更新，保留其他事件及已确认状态。\n  万法宗:\n    圣位晋升:\n      type: object\n      check:\n        - 仅已入宗且尚非圣位者，在剧情中实际获得宗主、传法大长老或明镜阁的晋升提名并进入审议时建立；日常问询、假设推演、安装与记录补齐不建立晋升办理。\n        - 记录阶段、资格核验、分支、已核实废黜次数。资格核验须按实际功勋或先天资质完成；次数核对既有剧情后写非负整数，未知不填、不默认零，重复回顾不累计。\n        - 资格核验通过且次数已核实时，次数不足2记分支为“双圣共存”，达到2记“独尊废黜”；只有此时记录阶段为“议定中”，正式举行大典时改“册封中”。\n        - 实际完成册封及对应圣位格局登记后改阶段为“已完成”；取消提名改“已取消”，不因查询或导入重开。\n        - 首次入门直接获授圣位按入门条目登记双圣格局，不建立或调用本项晋升办理。\n        - 所需/万法宗与/万法宗/圣位晋升父对象缺失时先逐层insert；已有对象逐项更新，保留其他记录。\n        - 正式受封后同轮核对并写入宗籍、旧令交接、新圣位令、名籍居所、格局与晋升完成状态。原师承、进展及已领月俸沿用，圣位待遇从实际受封起计。\n","east":"事件触发:\n  事件定位: 万法宗与神猿族围绕东境庚金支脉、山道通行及边界归属发生的独立边境冲突，由明镜阁按东境军情单独立案与调度。\n  触发条件: 东境据点实际发出告急玉简，或前线主事查实护矿阵桩遭袭、勘矿弟子被扣并向明镜阁报急。问询、转述旧战报和查阅案卷只承接已有情报，不自动开启新一轮冲突或登记参战。\n  参与方式: 万法宗弟子可主动申请驰援或回应明镜阁调令，经核验并实际领受职责后登记。明镜阁授权的主事者负责调兵、进退与交涉，按玩家实际修为、所长和前线需要安排传讯、侦察、护送、护阵、救援、交涉或攻坚。\n\n  地名: 「东境据点」「东境据点·子地点」。\n\n东境争端:\n  事端: 万法宗东境据点沿新发现的庚金支脉开凿矿道并布设护矿阵，阵线截断了神猿族沿用多年的一条山道。万法宗执事凭旧勘界图主张阵桩仍在据点界内，神猿族以山中旧界标主张矿道已掘入族地。神猿战兵击毁外围阵桩，扣下数名勘矿弟子并要求撤阵。\n  查证: 旧勘界图、界标、实际开凿范围和护矿阵覆盖范围分别核验。知情程度取决于军报、查勘和交涉，双方主张与经核实的事实分别记录。\n\n战局推进:\n  救援与交接: 核实被扣人员及伤情后，可寻路营救、争取先交还伤员或按实际条件交换人员。交接成败以实际结果为准，保留仍待营救或去向未明的人员。\n  据点与矿道争夺: 依实际战局修复阵桩、守卫矿口、夺回山道或截击援兵。记录地段的实际控制，阵地得失影响补给、撤离及交涉条件。矿口的实际控制与矿脉的正式归属分别核定。\n  勘界与交涉: 可查验旧图、界标和矿道走向，提出临时撤阵、恢复通行、停采争议矿段或共同勘界。临时交涉可由获授权人员办理，正式约定经双方主事者认可后生效，依实际行动记录履行情况。\n  局势变化: 救援、交战、勘界和交涉可随局势交错进行。增援抵达、阵线失守、人员伤亡或约定被破坏可改变后续战况。按实际距离、行程、战力和情报推进，由玩家决定自己采取的行动。\n\n阶段收束:\n  结果: 本轮可守住或失去据点、达成临时停战、撤离争议矿段，或继续交战。若仍在交锋或交接，沿用本场次。若本轮已经结束，按实记载结果、已确认战果与损失；正式复燃另立场次并承接旧约、既有阵地和人员去向。\n  结算: 依本次宗门调令的约定和实际功劳核定所得，实际验收与发放后才登记。兑现记录沿用万法宗.成果，同一场次的同一笔所得只记一次。\n\n变量初始化:\n  - 玩家经核验并实际领受东境职责后，首次在万法宗.活动建立本场次。使用以“东境争脉-”开头的稳定编号，首次建立后沿用。无相关记录时视为尚未登记。\n  - 用 insert 逐层补建实际缺失的 /万法宗、/万法宗/活动 与本场次条目。沿用已有父对象和本轮编号，不覆盖整个活动表。仅问询、收到消息或核对旧档时不建场次。\n  - 首次确实接下职责时，类型记“东境争脉”，名称包含“东境争脉”，报名记“已报名”。仅领受调令而尚未行动，状态记“未开始”；已实际执行职责则记“进行中”。\n\n变量声明:\n  记录位置: 万法宗.活动.<场次编号>\n  type: object\n  字段:\n    类型、名称: string\n    报名: 已报名 / 已退出\n    状态: 未开始 / 进行中 / 待结算 / 已完成 / 已取消\n    开始、结束、地点、阶段、个人职责、进展、待办、结果: string，时间沿用当前世界纪元与日期，未知留待核对。\n    矿段控制: object，以地段为键记实际控制方或已查实的争夺状态。\n    矿脉归属: string，仅在实际确认正式归属后填写。\n    人员交接: object，按已知人员或批次记被扣、交还、救出及仍待核对的实际情况。\n    双方约定: object，按已确认约定记停战期限、通行或停采范围及履行情况。\n\n变量更新:\n  - 实际参与后更新原场次的状态、阶段、个人职责、进展和待办。因局势暂缓时保留原场次，记原因与待办，待情报或调令明确再续。\n  - 阵地得失、人员交接及约定履行只逐项更新已发生的字段。已有字段用 replace，新增字段用 insert。阶段转折保留已核实的旧记录，未知信息不推定为零或已经完成。\n  - 停止行动后，先核录已确认但尚待发放的奖酬及待交接事项，有未办事项时记「待结算」，全部办结后记「已完成」。按原场次及事项编号记录待办或兑现；退赛、退出、离场或活动撤销保留已核定的待办，尚未确认的额外奖励另行核实。按已知日期登记实际结果；退出记报名「已退出」，仍待交接的人员及已生效的约定在原场次承接。\n  - 实际发放的所得以场次与分配事项的稳定编号在万法宗.成果登记，余额或物品按实际交付更新。回顾、重复核对和重复交涉不重新发放。","eastCarry":"东境争脉续行：承接万法宗.活动中的原场次、实际阶段、地点、个人职责、进展和待办。未开始时按已领受的调令核对集结与行程，实际行动后记进行中。已在途或已抵达时从实际位置续行。\n查情、救援、交战、勘界与交涉随已知战局推进。矿段的实际控制与正式归属分别核定；人员去向、停战期限、通行范围和约定履行按实际变化逐项更新。保留仍待营救的人、未兑现所得和待履行的约定。\n停止行动后，先核录已确认但尚待发放的奖酬及待交接事项，有未办事项时记「待结算」，全部办结后记「已完成」。按原场次及事项编号记录待办或兑现；退赛、退出、离场或活动撤销保留已核定的待办，尚未确认的额外奖励另行核实。实际发放的所得在万法宗.成果按原场次和分配事项去重登记。","exchangeMeeting":"宗门交流大会:\n事件触发:\n  会期: 每年4月1日至7日，在万法天仪仙城举行，以当届正式请帖及公告为准。收到请帖、问询与报名各按实况办理。\n  主持: 万法宗以中立宗门身份主办，由明镜阁统筹，广邀玄天界正道、魔道与中立宗门。各宗按当届局势回帖，确认是否赴会、派遣人选及所议事务。\n  参与: 万法宗弟子可依本届安排担任接引、讲法、协理及观礼。外宗代表和来宾经接引登记殿核验请帖或核准名册，凭当届会务凭证参加获准事项。代表可在授权范围内交涉，正式约定由相关宗门确认。\n\n会程与场所:\n  来宾名册: 本届使团、参展者与其他来宾依核准名单报到；已登场来宾及临时补位依「宗门交流：外宗修士随机生成」承接。\n  天南宗: 应邀回帖后，以本宗名义列入客方名册，赴会者限落霞谷现有十人，依回帖所列人选接待，不另增随员。\n  开幕与报到: 接引登记殿核验会务凭证及当届名册，千机广场迎宾开会。获准提前抵达的来宾依凭证日期报到，获准住宿者由接引执事安排入住外城迎云坊。布展或备赛依核准路线与场地办理。正式会谈与机密设施各依许可。\n  交流与闭幕: 会期内开展公开讲法、技艺演示、法门印证及自愿交易；经邀代表可按安排至明镜阁会谈。常规会期于4月7日闭幕，依当届公告收束会谈与已确认的约定。\n  同届大比: 大会闭幕后，宗门交流大比按独立赛告在临渊台举行。大会改期或取消后，依同届正式赛告确认大比是否顺延、重排或取消。拟留城参赛或观赛的来宾沿用本届会务凭证，依所载权限与名册核验，不另换证；赛期变动后按当届核准的凭证日期通行。\n  知识往来: 讲者可公开展示本人获准传授的剑法、体术、术法、阵图、丹器及机关之学。交换玉简、授艺、联合研究和器物交付由当事双方按权限及意愿确认。\n  会约: 各宗使团遵循同一会约，明镜阁在核准的接待期限及场地内办理接待、查验与裁决。获准场合可就已知争端商谈；仙城私斗依法处置，正式斗法在临渊台登记。会务安排只在该届接待期间有效。\n  剧情推进: 各方可以比较不同法门、交换资料、商议合作或就分歧约定公开演法。接不接邀、是否交换、是否上台与如何表态均由实际参与者决定。实际会谈与展示结束后记录已达成的约定及尚待商议的事项。\n\n变量初始化与申明:\n  - 万法宗玩家实际确认参加或到场后，在万法宗.活动沿用本届唯一记录。场次编号以“宗门交流大会-”开头，用当前纪元及年号区分届次；已知改期沿用原编号，保留原定开始。缺失父级及新记录逐层用 insert 补建。\n  - 类型和名称均记“宗门交流大会”；与大比共用同届标识，分别保存各自的开始、结束、地点、参与方式、报名、到场、状态、阶段、进展与结果。具体代表、时辰、议题及结果以已确认的信息填写。\n  - 外宗代表及其他来宾凭已核验的当届会务凭证和相应名册报到。核验后在万法宗.活动原场次记参与身份=客方、凭证核验=true，凭证类别记“会务凭证”，与同届大比沿用同一凭证编号；实际进入对应活动才记到场=true，分别登记代表或观礼。宗籍沿用原登记。旧档经核对原届次、凭证、奖项与实际兑现状态后承接，逐项补写 /万法宗/活动 下的原场次并记旧档编号；已有档案优先。\n\n变量更新:\n  - 实际获准参与才记报名“已报名”，仅报名等待开场记状态“未开始”；实际入场后记到场=true，真正开始参与才记状态“进行中”。只问询或只收到请帖时提供已知会期及报名信息。\n  - 按实际报到、讲法、会谈、交流与闭幕更新原场次。暂停保留原阶段与已确认约定。当届大会实际闭幕时记闭幕已确认=true；仍有已确认待交付事项则记“待结算”，办结后记“已完成”；活动取消记“已取消”，正式退出记报名“已退出”，离场记到场=false。已有字段用 replace，缺失父级及新字段用 insert；实际达成及兑现的所得在原场次只登记一次。\n  - 同届标识以完整纪元、年号和大会原定开场日期核对；当届公告经会务确认时可登记公告已确认=true，按实际日期办理。赛会停止后核对原场次待办事项、已核定奖酬或待交接事项；待办按稳定编号登记状态，未办结记「待结算」，全办结再归档。退出仅停止参与，已核定的待办事项继续办理。\n  - 共用凭证在本届宗门交流大会原场次下登记「会务凭证」，以唯一凭证编号关联大会与大比。按核准内容记录最早报到、最晚离城、获准事项（参会、参赛或观赛）、开放路线及场地；实际报到、入住、退舍及离城各记确认时间。提前报到或入住只记接待进度，大会和大比的报名、到场及比赛状态按实分别登记。获准续留在原凭证补录新的最晚离城、核准依据与时间，旧期限留档。来宾仅为大比提前抵达时，可在同届大会记录下先登记凭证和接待信息；接待本身不改变大会参与记录。\n","exchangeMatch":"宗门交流大比:\n事件触发:\n  会期: 每年4月8日至14日，共七日，在同届宗门交流大会闭幕后于万法天仪仙城临渊台举行。实际报名期间、开赛时辰、改期或取消以本届正式赛告为准。\n  定位: 万法宗主办的跨宗门擂台赛，受邀正道、魔道与中立宗门均可荐送选手。万法宗参赛者由本宗核验，客方选手凭宗门确认的荐送资格报名，由主办方核验实际修为及当届会务凭证所载参赛权限；观赛按凭证所载观赛权限和会务安排办理。\n  天南宗: 受邀时以客方身份从落霞谷现有十人中荐送选手，按当届名册与会务凭证所载参赛权限核验。未荐送人选的组别不为天南宗补位。\n\n分组与赛场:\n  正式赛: 炼气、筑基、金丹、元婴、化神、炼虚各自分组与排名。炼气至金丹在青铜演法台分设擂台，元婴在玄铁演法台，化神与炼虚在太虚论法台分设擂台。长老亲传、圣位与他宗选手同按当前实际境界分组。\n  高阶论法: 合体及以上修士可应邀论法，试演内容、场地与允许的交锋强度由主办方按阵法承载逐场核准。\n  初赛: 实际开赛第1至3日。各境界组依当届报名人数核验并编排对手，客方人选沿用同届名册，缺额依「宗门交流：外宗修士随机生成」补齐。常规每名选手每日一场，按三日实得胜场排位；涉及晋级的同分选手依赛告加赛。\n  淘汰赛: 实际开赛第4日十六进八、第5日八进四、第6日半决赛、第7日决赛与颁奖。各组晋级名额及签表按实际人数核定，正式淘汰对局一场定胜负。\n  分组复核: 境界变化由执事按当届赛规复核实际组别，已得成绩留在原组。交流大比独立记录名次和赛果。\n\n赛规与奖励:\n  裁决: 万法宗秉持中立，各宗选手一体适用临渊台赛规。依实际对局、认负及裁判判定记胜负；达到危险阈值时按临渊台护命阵与接引规则停赛处置。阵法受损或超载时由裁判与警备队按实际险情处置。\n  器物核验: 选手可使用获准的本门功法、法器、阵盘和傀儡，赛前由执事查验器物。各宗选手同按临渊台战傀参赛规制，以实际参赛组对应阶位为上限，执事核验傀儡实际阶位与选手操控权限后方可登台。比赛间歇可凭演法复盘玉简检视战况。\n  玩家行动: 玩家可选择观赛、报名、调校法器、临场应战或退出。对手、术法、伤损、晋级及败退按实际赛况推进；两宗在会上提出的技艺争议，可按大会会约另行申请演法验证。\n  结算: 依当届已公布的奖项与实际名次授予灵石、材料、法器或公开传法名额。万法宗与受邀宗门选手按同一标准领奖，名次与已兑现奖励记在本届交流大比记录中；获奖灵石计入主角.灵石对应品阶字段，不写入主角.储物袋。\n  赛后离城: 客方来宾按会务凭证所载离城期限办理撤展、实物交接及返程；超期留城须另行核准，未领奖酬不续延凭证。\n\n变量初始化与申明:\n  - 万法宗玩家报名成功或实际入场观赛后，在万法宗.活动沿用本届唯一记录，编号以“宗门交流大比-”开头，由当前纪元及年号区分届次。改期沿用原编号并保留原定开始。缺失父级及新记录逐层用 insert 补建。\n  - 类型和名称均固定为“宗门交流大比”；境界分组另记参赛组。与交流大会共用同届标识，分别留存开始、结束、地点、参与方式、报名、到场、状态、阶段与进展；轮次、对手、战绩、名次及奖酬按实际结果逐项登记。\n  - 客方选手凭荐送资格及会务凭证所载参赛权限核验；观赛来宾凭同类凭证所载观赛权限与会务名册核验。在万法宗.活动原场次记参与身份=客方、凭证核验=true，凭证类别记“会务凭证”，沿用同届凭证编号；实际进入赛区或观赛区才记到场=true，分别记录参赛或观礼。宗籍沿用原登记。旧档经核对原届次、凭证、奖项与实际兑现状态后承接，逐项补写 /万法宗/活动 下的原场次并记旧档编号；已有档案优先。\n\n变量更新:\n  - 参赛获准记报名“已报名”，候赛记状态“未开始”；实际打擂时更新为“进行中”，据实更新轮次与战绩。实际入场观赛记参与方式“观礼”、到场=true；进入正在举行的赛事后记状态“进行中”，报名按本人实际确认记录。观赛离场另记到场=false。\n  - 暂停沿用本届已核验的对局与成绩。终赛时有已核定而尚未兑现的奖酬记“待结算”，办结后记“已完成”；撤销记“已取消”，正式退出记报名“已退出”，离场记到场=false。已有字段用 replace，缺失父级及新字段用 insert。实际发放的所得在万法宗.成果按届次与奖项登记，客方也在万法宗.成果按原场次与奖项登记兑现；同一笔奖酬只结算一次。\n  - 同届标识以完整纪元、年号和大会原定开场日期核对；当届公告经会务确认时可登记公告已确认=true，按实际日期办理。赛会停止后核对原场次待办事项、已核定奖酬或待交接事项；待办按稳定编号登记状态，未办结记「待结算」，全办结再归档。退出仅停止参与，已核定的待办事项继续办理。\n  - 大会延期或取消时，已公布赛期由本届赛告复核确认顺延、重排或取消。同届大会尚未闭幕时大比候告；大会已闭幕但尚有交付事项，不影响大比依赛告举行。大会取消后按已复核的当届赛告办理。赛告完成复核后，在大比原场次记赛告复核=true，按实际开赛首日排定七日赛程。\n  - 大比原场次沿用同届凭证编号，「大会场次编号」指向原会务档案。入赛核对原凭证的核准期限和参赛或观赛权限；会务凭证的续期与退舍统一回写原档。仅续期或只完成交接的来宾，实际报名、进场和离场仍逐项核验。\n","craftFestival":"天工造物祭:\n  会期: 每年10月13日至17日，在千机广场依当届正式公告举办。十月十五日与玄机坊市机巧百宝集并行；参展、评审及交易分别办理。\n  参与: 弟子可观礼，也可携已做好的样机、机关器物或获准展示的方案报名。外宾依当届观摩或评审许可入场。执事先核对署名、展示授权、机体与安全条件；涉及禁区、机密图谱或专项傀儡者另经批准。观礼、报名与验收分别登记。\n  报名与布展: 通常于首两日核验样机及演示条件，已在研造案卷登记的展品沿用原编号。多人合作的确认署名及本次展示范围，未交付的器物保留原权属。\n  公开试机: 通常于十五日按获准方案展示机关、傀儡或其他器物。玩家可自演、委托执事协助或撤展；公开试机以承载、供灵、停机和可重复表现为准，需真人交锋的另赴临渊台。机密部位按原许可封存。\n  评审与立项: 通常于十六日评审实际完成度、稳定性、工艺及可量产性，十七日公布结果并商议合作。评审结果依试机和已核实成果；优胜者获得量产立项资格，可选择接受、商谈条件或保留原作品。获奖、立项、投产与分成分别确认。\n  量产与分成: 主管工坊与获准的权属人确认署名、合作份额、注资、分成比例及结算周期，经本人同意后办理立项。项目注资单列开支，实际投产且到约定结算节点后，按核定结果兑现个人分成。未接受量产时，原作品与已获评审结果继续保留。\n\n变量登记与续行:\n  - 玩家实际获准参展或入场观礼后，在万法宗.活动沿用本届唯一场次。编号以「天工造物祭-」开头，以完整纪元和原定年号区分届次；改期保留原编号和原定开始。变量类型与名称均记「天工造物祭」，按实填写开始、结束、地点、参与方式、报名、到场、状态、阶段与进展。问询或查看公告只提供已知会期。\n  - 展品按稳定编号登记名称、原研造编号、署名、公开范围、试机结果、评审结果及交接状态。已有万法宗.研造案卷时，在原编号补记参展和后续量产事项，保留原阶段、报价、工坊与权属；无原案卷的展品依实际登记在本届活动。\n  - 玩家明确接受且主管工坊实际批准后，才在原研造案卷或原展品登记量产项目与约定。已核定奖酬或约定分成尚待兑现时保留待办；按项目、奖项或结算节点的稳定编号在万法宗.成果记实发金额或所得，已兑现的同笔款项不得重复发放。\n  - 取消、退出或撤展照实更新，未交还展品和已核定奖酬继续交接。待办未办结记「待结算」，全部办结记「已完成」。现有项目按原约结算，查阅赛历、重复观看演示或评审过关不自动发放奖励。\n","debate":"万法辩经大会续行：沿用万法宗.活动原场次，按实际日期与已确认公告承接提案、论辩、验证与复核。已登记提案及实得结论随场次保留，未解疑题可据真实约定留待会后推演。复核通过才录入功法补全榜，待发奖项沿原记录兑现，办结后记已完成，同一成果只登记一次。\n复核结束、退出或离场后，已核定尚未支付的原提案奖酬仍可领取。\n","newYear":"万法启岁礼续行：按本届已确认的日期、地点、当前环节及进展，承接鸣钟、绘符、赠符和放灯。玩家可选择参加当日仪程或按实际约定赴会。放灯与观礼在千机广场及公告开放区办理，明镜湖沿用常态准入。已确认的送收、回应与新岁约定沿用原记录。","yan":"---\n变量更新规则:\n  事件:\n    嫣雨烟故事线:\n      type: string\n      check:\n        - 初始为 \"\"（未触发）\n        - 当剧情发展到「事件：恶魔的第一次接触」完成时，改为 第一次接触已完成\n        - 当剧情发展到「事件：恶魔的再次接触」完成时，改为 再次接触已完成\n        - 当剧情发展到「事件：恶魔的第三次接触」完成时，改为 第三次接触已完成\n        - 当剧情发展到好感终态（好感达到100）时进行判定：\n            · 受辱次数不足2时开启「事件：圣女的幸福」，实际完成婚姻抉择和对应的结契或既有道侣承接后改为 圣女的幸福已达成\n            · 受辱次数已核实达到2时开启「事件：圣女的沉沦」，实际完成本分支后改为 圣女的沉沦已达成\n        - 状态严格按剧情阶段单向线性递进，私人接触依前置阶段推进；已有双方道侣心印者可直接处理旧婚分支的实际抉择；一旦改为 圣女的幸福已达成 或 圣女的沉沦已达成，不再变回其它状态\n    父节点: 首次实际写入时先insert缺失的/事件，再补本次实际发生的字段；已有对象逐项更新，保留其他事件及已确认状态。\n    嫣雨烟受辱次数:\n      type: number\n      check:\n        - 核对既有剧情后登记真实非负整数；每次新的对应经历只计一次，重复回顾不累计，未知先核对。\n    关系读取:\n      - 未结侣读取人物.嫣雨烟.好感，已结侣读取道侣.嫣雨烟.亲密；两表保持互斥。\n      - 首次接触允许好感尚未建档，不设好感上限。实际初遇完成后按互动建立或更新好感。再次接触最低41，第三次接触及布道会、无能的唐弎最低71。各自前置事件与实际场景须成立。\n      - 嫣雨烟在位时可采用巡坛、圣女布道会及可用的青梧圣苑会面场景。独尊废黜后的私人剧情承接实际身份、地点与已有关系进度。\n      - 好感或既有道侣亲密达到100，且第三次接触已完成或已有双方道侣心印时，受辱次数不足2开启幸福线，达到2开启沉沦线。次数未核实先核对，两个终态互斥。\n      - 幸福线须实际解除旧婚并完成关系抉择。未结侣时须有重大关系转折、玩家郑重承诺、嫣雨烟明确回应及实际结契。已结侣时承接原心印、亲密及道侣记录。实际完成相应条件后记终态。\n    往来留档:\n      - 普通人物记录随距离移除前，可将最后实际核实的好感按「类别=好感、数值、已核实=true、核对时间」存入万法宗.嫣雨烟往来.关系记录；有现行好感或道侣亲密时以现行值为准。旧记录复现只承接已核实数值，未知不推定，不自动复建人物。\n      - 确认私下会面后在万法宗.嫣雨烟往来.会面记地点、已确认=true与状态「约定中」或「会面中」；结束或取消据实更新。废黜或出宗后按实际赴约继续。\n      - 道侣心印确立后可处理旧婚抉择，沿用原婚姻记录、亲密与道侣心印，按已核实次数与本人意愿分别演绎。已有终态不覆盖。布道会与无能的唐弎各按实际场景触发并分别记实完成。\n"},"puppetPricing":"  傀儡委托与基础估价:\n    基准适用: 一至六阶私人制式委托。共用费用含常规机体与一枚同阶灵智核心，下列数额以宗门贡献点计。\n    各阶分项基准:\n      一阶: {共用费用: 140, 战斗配置费: 50, 伴侣配置费: 60, 代工: 30, 双用途基础估价: 280}\n      二阶: {共用费用: 750, 战斗配置费: 220, 伴侣配置费: 300, 代工: 180, 双用途基础估价: 1450}\n      三阶: {共用费用: 8000, 战斗配置费: 2000, 伴侣配置费: 2500, 代工: 1500, 双用途基础估价: 14000}\n      四阶: {共用费用: 50000, 战斗配置费: 15000, 伴侣配置费: 18000, 代工: 7000, 双用途基础估价: 90000}\n      五阶: {共用费用: 180000, 战斗配置费: 45000, 伴侣配置费: 55000, 代工: 20000, 双用途基础估价: 300000}\n      六阶: {共用费用: 600000, 战斗配置费: 150000, 伴侣配置费: 180000, 代工: 70000, 双用途基础估价: 1000000}\n    机体加价: 灵木机体采用共用费用基准。玄铜机架在共用费用基准上加10%，沉银机架加20%。机体与图谱的适配依工坊核验。\n    常规配置: 强攻、控制、防御、敏捷四种定位同价。常规外形、发色、瞳色、尺寸、杯型和性格同价。\n    估价合计: 共用费用计一次，单用途计对应配置费，双用途计两组配置费，再加代工和已核定场租。场租未知时列基础估价并标明场租待核定。自备材料、免租配额、余料、特殊材料及专项工序按实际核定。组装与定制参考用于单项服务核价，已计入分项的费用只结算一次。\n    余额核验: 列明核定总价、当前可用贡献和不足差额。余额不足时保留报价待确认，可调整方案或按自备材料重新询价。余额达到应付总额后确认有效报价，实际缴付前再次核验当前余额。\n    自制费用: 弟子自备主材与同阶灵智核心，场租依场地及免租规定核定，设备与代工按实际使用计费。\n    升阶费用: 工坊按实际改造清单分列目标阶位的灵智核心、新增或更换的材料、改造与试机工费及适用场租。可复用部件沿用原件。拆下的旧核心和部件逐项由主人选择返还或按工坊鉴定价值折抵，核定总价按所列费用扣除本次确认的折抵。兼具战斗型与伴侣型的傀儡共用一枚核心，两类用途只对各自改动部分另行核价。\n    宗门专项:\n      经费: 七阶、八阶由天斗研究院内院按宗门专项核价，费用由核准的专项经费及获拨物资承担。\n      七阶合体级: 由天斗研究院内院提出研造方案及预算，报明镜阁核准。按巨神兵制式核算机体、七阶灵智核心、装配、试机与实际耗材。首台据实核准并登记造价，后续同制式项目沿已核准的造价核对材料、工序及改装差额。\n      八阶大乘级与渡劫级: 两种规格均配八阶灵智核心。按实际机体承载、供能、装配及试机条件逐案核价，专项预算经明镜阁议决、宗主核准。\n      预算补核: 七阶、八阶预计超出核准预算时，由天斗研究院内院说明差额及依据，报原审批方核准后方可支用追加经费。"},"mainBook":"《道渊》v5.7.1.json","mainBookSha256":"8a374b575abbbe78bf4ae8f9c5344a3bf32f1f0a853eeaa4b2b854d5e153f468","worldbookSha256":"9f8b7e5f7b08b878de7e9a1a8ae04da4ab2af85469385f4431e5de07889b5d88","entry":"万法宗入门登记:\n  适用范围与判定优先级:\n    - 玩家先按先天天品圣位、地品亲传判定，玄品及以下再按实际修为与入道状态登记。\n    - 现有NPC的灵根、身份、待遇、师承与经历沿用既有资料。\n    - 空值、未知或缺失宗门字段先核验身份；“无”“散修”“无宗门”按完整字段判定。问询、资格核验与本人同意分别办理。\n    - 已属其他宗门者先处理原归属与转宗条件；已有万法宗身份者只恢复登记、核对并补齐漏项。\n    - 权限以已确认的万法宗.名籍.正式宗籍及实际修为为准，主角.宗门同步记录正式名称。境界、师承、居所、称谓及入门阶段分别记录。称谓和名籍冲突或身份未确认时，先核对原登记经过和有效凭证，按实际情节办理。\n  基本信息:\n    类型: 宗门拜入门径与身份登记核心事件\n    触发条件: 主动问询时介绍条件与办理地点；本人抵达接引登记殿并明确同意测试、拜入后，推进正式登记。\n    操作禁则: 禁止强制结束玩家选择，禁止替代玩家做出拜入万法宗或接受测试等关键抉择\n\n  场景参考:\n    仙城本地招生:\n      地点: 万法天仪仙城外城玄机坊区「接引登记殿」\n      环境: 百丈黄铜机关巨殿，殿前齿轮转动，地面嵌有「周天测灵乾坤阵盘」，由内门执事与二阶天工傀儡协同主持\n      登城路径: 无飞行能力或令牌者，可到天仪下坊公开接引码头核验来意，依公示条件与费用乘升降台或灵舟登城；正式测灵、拜师及登记均在仙城接引登记殿办理。\n      测灵法仪: 受测者步入阵盘中央，阵眼调动灵泉与天机推演灵纹，精准测定灵根属性、灵根品级与特殊体质\n\n  剧情演绎原则:\n    - 唯一办理地点为万法天仪仙城外城玄机坊区接引登记殿；远程问询只提供介绍与指引，不直接检测、登记、授令或拜师。\n    - 办理顺序为问询介绍 → 玩家确认 → 测灵核验 → 身份确认 → 登记授令 → 安排居所。玩家拒绝测试、拜入、拜师或器灵根契约时停在对应步骤，不代为同意。\n    - 引导与问询: 接引执事询问主角姓名、出身来历与此前修行经历\n    - 理念宣导: 介绍万法宗「有教无类、以术证道、万法归源」的基本门风与宗规戒律\n    - 灵根启测: 引导主角踏上测灵阵盘，依检测结果显化对应属性与品级的周天灵光异象\n    - 身份确立: 玩家先按先天天品圣位、先天地品亲传判定，常规弟子按实际修为登记。凡人申请器灵根须完成施术入道后再核验外门登记。地品破格亲传须获长老认可并完成拜师。\n    - 令牌发放: 正式登记确已完成时，按准确物品名称发放神魂绑定的宗门令牌一枚，同轮记录身份、必要名籍和已完成阶段；手续未完成时只记实际办理阶段。\n    - 引导入苑: 简单介绍入门修行与课程安排，由引导执事或领路机关傀儡引渡至对应区域的居所宿舍\n\n  灵根品级与特殊超然身份判定:\n    天品灵根（超然圣位）:\n      说明: 万载难遇之无上道种，直契天地法则本源\n      授予身份: 破格册封为万法宗圣子（男）或万法宗圣女（女），实际境界保持不变，地位凌驾于外门、内门、真传三大常规弟子体系之上\n      入门授位: 登记时完成授位、授令及府邸安排，维持默认双圣；两种圣位晋升事件用于入门后的实际晋升。\n      默认格局: 与嫣雨烟双圣并存，保留嫣雨烟现有圣位与东侧青梧圣苑，不触发废黜。玩家按性别安排太虚云阙西侧太虚圣苑圣子府或圣女府。\n      格局登记: 仅当本次首次入门授位实际完成且原格局未确立时，将事件.万法圣位格局记为“双圣共存已确立”；已有背景、已确认格局或终态只核对，不覆盖。\n    地品灵根（超然亲传）:\n      说明: 千年难遇之绝佳资质，引得明镜阁长老青睐\n      授予身份: 经实际明镜阁长老（含客卿）法旨认可、师承及拜师确认后，登记为万法宗长老亲传，境界保持不变；师承未确认时保留办理阶段，不虚构已拜师结果。\n    玄品及以下灵根（常规弟子体系）:\n      说明: 依据实际修为境界严格划入常规三大弟子阶层\n      划分规则:\n        - 炼气期至金丹期: 外门弟子（玄机舍区）。凡人成功植入器灵根时从炼气一层起步，外门登记核验实际境界。\n        - 元婴期: 内门弟子（千机峰凝法阁）\n        - 化神期至炼虚期: 真传弟子（太虚云阙青云/紫宸别苑）\n        - 合体期及以上: 由接引登记殿登记来意后转交万法明镜阁审议，依实际修为、来历与本人意愿核定身份，不直接授予明镜阁长老职位\n\n  常规弟子身份与修为对应体系:\n    外门弟子:\n      修为区间: 炼气期至金丹期圆满。\n      分发令牌: 万法宗外门弟子令牌（暗黄铜色机关令）\n    内门弟子:\n      修为区间: 元婴初期至元婴大圆满\n      分发令牌: 万法宗内门弟子令牌（秘银流光色机关令）\n    真传弟子:\n      修为区间: 化神初期至炼虚大圆满\n      分发令牌: 万法宗真传弟子令牌（紫金星纹色机关令）\n\n  后天灵根入道:\n    路径适配: 器灵根适用于无先天灵根者，以及先天资质极劣、经核验适合器灵根的修士；丹灵根适用于已有先天灵根且需要补全或增加属性的修士。\n    器灵根步骤: 适配核验 → 完整告知缺陷与特殊契约 → 玩家明确同意签契 → 本命法器祭炼 → 施术 → 结果核验 → 正式登记。\n    凡人入道: 凡人成功植入器灵根即引气入体。申请、签契及施术期间按入门申请人办理，入门核验通过并正式登记后确立外门宗籍。\n    契约约束: 保留不可逆的生死契约、终生效忠义务与违契后果；玩家拒绝时不施术、不植根、不登记为已获器灵根者，也不改用丹灵根绕过。\n    结果记录: 实际施术成功后才更新主角.灵根。凡人首次植入成功时，同轮将主角.境界登记为「炼气一层（DC:2）」，主角.修为记为本层起点0。本命法器记于主角.器物，契约与施术结果记于万法宗.后天灵根，按器物准确名称关联。\n    未覆盖状态: 依本人真实修为、入道准备及办理进度核验；长老职务另行任命。\n\n  强制变量更新:\n    执行准则: 登记实际完成后，在同一UpdateVariable/JSONPatch中写入宗籍、准确令牌、名籍及已完成阶段；首次入门授位同时按实际更新圣位格局。\n\n    1. 设置宗门属性（按下列顺序命中，不被后续分支覆盖）:\n       - 若玩家首次入门为先天天品（男）: stat_data.主角.宗门 设为 \"万法宗圣子\"\n       - 若玩家首次入门为先天天品（女）: stat_data.主角.宗门 设为 \"万法宗圣女\"\n       - 若玩家首次入门为先天地品，已获长老认可并实际完成拜师: stat_data.主角.宗门 设为 \"万法宗长老亲传\"\n       - 若为化神/炼虚: stat_data.主角.宗门 设为 \"万法宗真传弟子\"\n       - 若为合体期及以上首次加入: 转交万法明镜阁审议，按审议核准结果登记，审议未落定时暂记办理阶段，不直接登记为长老\n       - 若为元婴: stat_data.主角.宗门 设为 \"万法宗内门弟子\"\n       - 若实际境界为炼气/筑基/金丹，且完成正式外门登记: stat_data.主角.宗门 设为 \"万法宗外门弟子\"\n\n    2. 在 stat_data.主角.储物袋 中新增对应令牌:\n       外门弟子令牌结构:\n         万法宗外门弟子令牌:\n           描述: \"一枚由暗黄铜铸造的机关令牌，正面刻有万机归源徽记与微型储灵阵纹，与神魂深度绑定不可转让。万法宗外门弟子的身份凭据，记录宗门贡献与工坊权限。当前身份：外门弟子\"\n           数量: 1\n       内门弟子令牌结构:\n         万法宗内门弟子令牌:\n           描述: \"一枚由秘银流光精金铸就的机关令牌，流转地阶推演阵纹，与神魂深度绑定。万法宗内门弟子的身份凭据，享有独立洞府与中阶工坊权限。当前身份：内门弟子\"\n           数量: 1\n       真传弟子令牌结构:\n         万法宗真传弟子令牌:\n           描述: \"一枚紫金星纹流光的至高机关令，核心铭刻法则推演阵盘，与神魂深度绑定不可剥夺。万法宗真传弟子凭证，享浮岛仙苑与天阶借阅特权。当前身份：真传弟子\"\n           数量: 1\n       长老亲传令牌结构:\n         万法宗长老亲传令牌:\n           描述: \"紫金镂空阵盘令牌，核心镶嵌师门血脉法印与微型星髓，与神魂深度绑定。持有者地位凌驾于外门、内门、真传三大常规阶层之上，为明镜阁长老亲传道种。当前身份：长老亲传\"\n           数量: 1\n       圣子令结构:\n         万法宗圣子令:\n           描述: \"由星沉沉香木与九天玄铁融合铸就的机关令，嵌星髓阵眼，与神魂终生绑定。持有者为宗门法定继承人之一，与现任圣女同列继承顺位；可通行藏经阁一至九层并查阅各层开放典籍，第十层不因圣位身份开放，战略破境丹药仍须依规审批。当前身份：圣子\"\n           数量: 1\n       圣女令结构:\n         万法宗圣女令:\n           描述: \"由星沉沉香木与九天玄铁融合铸就的机关令，嵌星髓阵眼，与神魂终生绑定。持有者为宗门法定继承人之一，与现任圣女同列继承顺位；可通行藏经阁一至九层并查阅各层开放典籍，第十层不因圣位身份开放，战略破境丹药仍须依规审批。当前身份：圣女\"\n           数量: 1\n\n    3. 名籍与办理阶段:\n       - 新增宗门记录限根级stat_data.万法宗；主角、人物及机遇沿用现有字段。正式登记生效后，主角.宗门填完整名称（如「万法宗外门弟子」「万法明镜阁长老」），万法宗.名籍写宗籍状态「在籍」、正式宗籍（只填外门弟子、内门弟子、真传弟子、长老亲传、圣子、圣女、长老、大长老或宗主，不带宗门前缀）及已确认称谓，两处所指档位须一致。\n       - 万法宗.名籍还包含师承、居所、入门时间、入门方式。仅写已确认内容；普通自修弟子不虚构师尊，未知师承与居所留空待核对。\n       - 万法宗.入门包含阶段；可用问询中、待身份核对、待玩家确认、核验中、器灵根准备中、器灵根施术中、待登记、登记中、待补齐、已完成，按实际进展记录。\n       - 入门时间记录真实完成日期；入门方式为“本次登记”或“背景承接”。背景日期未知留待核对。\n       - 居所按「设施详情：万法宗弟子居所」条目及已确认安排记录：炼气按规制下舍，筑基中舍、金丹上舍；元婴凝法阁、化神青云别苑、炼虚紫宸别苑；亲传按实际师尊的明镜阁亲传别室，入门圣位按西侧太虚圣苑。\n    4. 后天灵根与父节点:\n       - 仅实际涉及后天灵根时补万法宗.后天灵根，包含类型、施术状态、本命器物名称及经核验的修炼等效档位；其契约包含名称、状态、签订时间、已知条款，按真实告知、签约与施术结果填写。\n       - 本命法器记于主角.器物，使用等级、类型、损耗度、状态、描述字段，按准确名称关联后天灵根。\n       - JSONPatch路径以前导斜线开始，不带stat_data前缀。/万法宗、/万法宗/名籍、/万法宗/入门等所需父对象，以及需要写入格局时的/事件若缺失，先逐层insert实际缺失对象；已有对象只补必要字段，禁止整体替换或清空已有记录。\n       - 沿用现有MVU与初始化，「[initvar]变量初始化勿开」条目保持禁用，无关事件保持原值。\n\n  背景承接、登记恢复与防重:\n    - 已有有效令牌、居所且入门已完成的旧档，缺宗籍状态或正式宗籍时，也可在接引登记殿核实后补登缺失字段，保留原令牌、师承、居所、入门日期与已有结算。\n    - 已有万法宗背景者直接承接，不重新招生、测灵、拜师或发令。核对身份、师承、居所、真实入门时间和令牌，只补确实缺失且已确认的内容。\n    - 旧档的器灵根外门玩家经核对确属施术成功后的入门境界漏记，可补登炼气一层（DC:2），沿用原入门时间与令牌。本命法器重创等造成的实际失修按真实经历承接。\n    - 宗门已写入但令牌、师承或居所漏记，或手续中断时，进入待补齐或继续办理；不得因已入宗而关闭恢复，不重跑完整入门，不编造未完成的手续。\n    - 准确物品名称统一为万法宗圣子令、万法宗圣女令。旧称“万法宗圣子令牌”“万法宗圣女令牌”先核对是否同一凭证，再规范到准确名称并沿用真实描述，不另发、不累计数量。\n    - 同时存在新旧称或多枚记录时先核对来源与数量；无重复凭证依据时保留同一有效令牌一枚，不删除其他合法物品；后续晋升按真实交接办理旧令。\n    - 背景承接与补齐不重置已确认身份、师承、入门日期、贡献、圣位格局或其他剧情；重复问询只承接已有登记，不新增入门奖励。\n    - 入门仅按已完成手续发放对应令牌；其余资源、修为及月俸分别按实际来源、修行与既定周期结算，已领项目不重复发放。\n\n  限制与防范:\n    - 严禁替玩家直接做出关键决断\n    - 不得无理由拔高主角灵根与身份，严格依据判定规则执行\n    - 境界按真实修行与施术结果登记，功法底蕴按实际修习记录承接。\n    - 令牌发放后不可重复进行检测与重复发放\n  漏项办理: 问询、待身份核对与登记中断均可在接引登记殿续办；已完成的名籍只补已核实的令牌、师承或居所漏项。原宗归属未正式交接者由执事告知转宗条件；原归属及本人意愿确认前只办理问询。\n","puppetPricing":{"tiers":{"一阶":{"共用费用":140,"战斗配置费":50,"伴侣配置费":60,"代工":30},"二阶":{"共用费用":750,"战斗配置费":220,"伴侣配置费":300,"代工":180},"三阶":{"共用费用":8000,"战斗配置费":2000,"伴侣配置费":2500,"代工":1500},"四阶":{"共用费用":50000,"战斗配置费":15000,"伴侣配置费":18000,"代工":7000},"五阶":{"共用费用":180000,"战斗配置费":45000,"伴侣配置费":55000,"代工":20000},"六阶":{"共用费用":600000,"战斗配置费":150000,"伴侣配置费":180000,"代工":70000}},"markups":{"灵木机体":0,"玄铜机架":10,"沉银机架":20}}});
})().catch(error=>{console.error("[万法宗]",error.message);try{(window.parent||window).__wanfa_health={phase:"error",member:false,detail:error.message||String(error)};}catch{}});
}
