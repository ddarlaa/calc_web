'use strict';
(() => {
const $ = id => document.getElementById(id);
const {countries,currencies,places,digits,preset,solve}=Exchange;
const num = (n,max=2)=>{const [a,b]=Number(n).toLocaleString('ru-RU',{maximumFractionDigits:max,useGrouping:false}).split(',');return a.replace(/\B(?=(\d{3})+(?!\d))/g,'\u00a0')+(b?','+b:'')};
const rate = n=>num(n,8);
const amount = (n,code)=>num(n,digits(code))+' '+code;
const edited = n=>String(n).replace('.',',');
const mini = (n,code=trip.dst)=>num(n,digits(code))+' '+currencies[code][2];
const route = p=>[p.steps[0].from,p.mid,p.steps.at(-1).to].filter(Boolean).join(' → ');
const placeIcon = i=>icon(['plane','hotel','shop'][i]);
const chosen = id=>$(id).selectedOptions[0].text;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let trip,answer,custom=false,record={},openRow=null,frame,displayed=null,noticeId,editSession=false;
let draft=null;
const symbols=()=>document.querySelectorAll('[data-icon]').forEach(tag=>tag.outerHTML=icon(tag.dataset.icon));
symbols();
$('country').innerHTML=countries.map(([name,code,id])=>'<option value="'+id+'">'+name+' · '+code+'</option>').join('');
function getCountry(){return countries.find(a=>a[2]===$('country').value)}
function updateSource(src){
  const dst=getCountry()[1];
  $('source').innerHTML=Object.entries(currencies).filter(([code])=>code!==dst).map(([c,v])=>'<option value="'+c+'">'+c+' · '+v[0]+'</option>').join('');
  $('source').value=src===dst?(dst==='USD'?'EUR':'USD'):src;
}
function reset(){
  record={};custom=false;
  $('country').value='tr';$('stay').value='hotel';updateSource('USD');
  $('budget').value=num(1000);$('need').value='';$('split').checked=false;
  trip={priority:'profit',stay:'hotel'};
  changePair(true);
}
function changePair(initial=false){
  const country=getCountry(),src=$('source').value,dst=country[1];
  const key=country[2]+'-'+src;
  const keepNeed=!initial&&dst===trip.dst;
  custom=!!record[key];
  trip={...trip,...(record[key]||preset(src,dst)),key};
  $('countryView').innerHTML=flag(country[2])+country[0];
  $('currencyView').innerHTML=flag(currencies[src][3])+src;
  $('needUnit').textContent=dst;
  if(!keepNeed)$('need').value=num(Math.max(1,Math.round(currencies[dst][1]*12)));
  if(!initial) {
    displayed=null;
    const graphic=document.querySelector('.collage');
    graphic.classList.remove('route-changed');
    if(!reduce.matches){
      void graphic.offsetWidth;
      graphic.classList.add('route-changed');
      graphic.querySelectorAll('.crop').forEach((el,index)=>el.animate(
        [{transform:'translateY(0)'},{transform:'translateY(-7%)',offset:.38},{transform:'translateY(0)'}],
        {duration:410,delay:[0,110,55][index],easing:'ease-in-out'}));
    }
  }
  openRow=null;
  stayChanged(!keepNeed);
}
function stayChanged(resetPlace=false){
  trip.stay=$('stay').value;
  if(trip.stay!=='hotel'&&openRow===1)openRow=null;
  $('stayView').innerHTML=icon(trip.stay)+chosen('stay');
  const prev=$('bPlace').value;
  $('bPlace').innerHTML=places.map((name,i)=>i!==1||trip.stay==='hotel'?'<option value="'+i+'">'+name+'</option>':'').join('');
  if(!resetPlace&&[...$('bPlace').options].some(o=>o.value===prev))$('bPlace').value=prev;
  calculate();
}
function notify(message){
  $('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(noticeId);
  noticeId=setTimeout(()=>$('toast').classList.remove('visible'),2800);
}
function parse(input,precision=2,min=0,max=999999999){
  const raw=input.value.trim().replace(/[\s\u202f]+/g,'').replace(',','.');
  if(!/^(?:\d+\.?\d*|\.\d+)$/.test(raw)||(raw.split('.')[1]||'').length>precision)return null;
  const number=Number(raw);
  return number>=min&&number<=max?number:null;
}
function moneyValue(id,code){
  const value=parse($(id),digits(code),1/10**digits(code));
  const msg=!$(id).value.trim()?'Введите сумму':digits(code)===0?'Введите целое число от 1 до 999 999 999':'Укажите сумму от 0,01 до 999 999 999 с точностью до сотых';
  $(id).setAttribute('aria-invalid',value===null?'true':'false');
  $(id+'Error').textContent=value===null?msg:'';
  return value;
}
function calculate(){
  $('cashBox').hidden=!$('split').checked;
  trip.budget=moneyValue('budget',trip.src);
  trip.need=$('split').checked?moneyValue('need',trip.dst):0;
  document.querySelectorAll('[data-priority]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.priority===trip.priority));
  $('rateBadge').textContent=custom?'Свои условия':'Примерные';
  $('rateBadge').classList.toggle('changed',custom);
  $('pair').innerHTML=trip.src+icon('arrow')+trip.dst;
  answer=null;
  if(trip.budget===null||trip.need===null){showIssue('Проверьте сумму',trip.budget===null?'Укажите, сколько денег вы меняете.':'Укажите, сколько нужно получить в аэропорту.');return}
  answer=solve(trip);
  if(!answer.selected){
    const low=trip.need>0;
    const message=low?'В аэропорту доступно до '+mini(Math.max(0,answer.maxCash.net))+'. Уменьшите сумму на первые расходы или увеличьте бюджет.':'Расходы превышают выплату или она меньше единицы расчёта. Увеличьте сумму или измените условия.';
    if(low){$('needError').textContent='Не хватает '+mini(trip.need-Math.max(0,answer.maxCash.net));$('need').setAttribute('aria-invalid','true')}
    showIssue(low?'Не хватает денег':'Нет доступного варианта',message);return;
  }
  if(answer.rows.some(r=>Math.abs(r.net)>Number.MAX_SAFE_INTEGER/10**digits(trip.dst))){
    showIssue('Слишком большая сумма','Проверьте порядок цифр в сумме и курсах обмена.');answer=null;return;
  }
  showTicket();
  showOptions();
  showPlan();
  showBargain();
}
function showIssue(title,text){
  cancelAnimationFrame(frame);displayed=null;
  $('total').textContent='—';$('saving').textContent=title;
  $('winning').innerHTML='<div class="location"><span class="place-icon">'+icon('warning')+'</span><span>'+text+'</span></div>';
  $('goPlan').textContent='Проверить данные';$('goPlan').href='#calculator';
  $('announcement').textContent=title+'. '+text;
  $('options').innerHTML='<p class="empty">'+text+'</p>';$('steps').textContent=title;
  $('compareNote').textContent='';$('target').textContent=title;
  $('copy').disabled=true;
}
function animateTotal(end){
  cancelAnimationFrame(frame);
  const root=$('total'),unit=currencies[trip.dst][2],start=displayed??end;
  const size=(num(end,digits(trip.dst)).length+unit.length*1.08-1)*.59+1;
  root.style.fontSize='min(14.6cqw,'+(83/size)+'cqw,5.15rem)';
  const paint=value=>{root.innerHTML=num(value,digits(trip.dst))+' <span class="symbol">'+unit+'</span>';displayed=value};
  if(reduce.matches||start===end||start>10*end)return paint(end);
  const time=performance.now();
  const next=t=>{
    const p=Math.min(1,Math.max(0,(t-time)/340));
    paint(p===1?end:Math.round(start+(end-start)*(1-(1-p)**3)));
    if(p<1)frame=requestAnimationFrame(next);
  };
  frame=requestAnimationFrame(next);
}
const destinationName = r=>r.parts.length===2?'Аэропорт + '+(r.id===1?'отель':'город'):places[r.id];
function showTicket(){
  const pick=answer.selected;
  animateTotal(pick.net);
  const base=answer.baseline.net;
  const save=pick.saving;
  $('saving').innerHTML=save>0&&base>0?'<span class="highlight">'+icon('up')+'+ '+mini(save)+'</span> <span>по сравнению с аэропортом</span>':
    (save<0&&base>0?'На '+mini(-save)+' меньше, чем в аэропорту':base<=0?'После комиссий и расходов на дорогу':
    (pick.id===0&&!pick.mid?'Обмен всей суммы по прилёте':'Столько же, сколько в аэропорту'));
  const name=destinationName(pick);
  const subtitle=pick.parts.length>1?'Сразу по прилёте — '+mini(pick.parts[0].net):
    pick.mid?route(pick.parts[0]):'1 '+trip.src+' = '+rate(pick.parts[0].steps[0].rate)+' '+trip.dst;
  const last=$('winning').textContent;
  $('winning').innerHTML='<div class="location"><div class="place-icon">'+(pick.parts.length===2?icon('split'):placeIcon(pick.id))+'</div><div><div class="place-title">'+name+'</div><div class="place-caption">'+subtitle+'</div></div></div>';
  if(!reduce.matches&&last!==$('winning').textContent)$('winning').animate([{opacity:.35,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:300});
  $('goPlan').innerHTML=icon('route')+'Пошаговый план';$('goPlan').href='#plan';
  $('announcement').textContent=name+'. Вы получите '+amount(pick.net,trip.dst)+'. '+$('saving').textContent;
}
function showOptions(){
  const opts=answer.options;
  const availablePlaces=trip.points.filter(p=>p.id!==1||trip.stay==='hotel');
  const order=opts.map(o=>o.id).concat(availablePlaces.map(p=>p.id).filter(i=>!opts.some(o=>o.id===i)));
  $('options').innerHTML=order.map(i=>{
    const p=trip.points[i],best=opts.find(r=>r.id===i);
    const applicable=answer.rows.filter(r=>r.id===i);
    const r=answer.selected.id===i?answer.selected:best;
    const active=answer.selected===r;
    const label=active?'<span class="badge">'+(trip.priority==='comfort'?'Удобнее':answer.options.filter(o=>o.valid && o.net===r.net).length>1?'Выбрано':'Выгоднее')+'</span>':r===answer.top?'<span class="badge">Выгоднее</span>':'';
    const sub=r?.valid? (r.parts.length===2?'Часть в аэропорту · ':'')+route(r.parts.at(-1)):'Недоступно';
    const detail=applicable.map(j=>{
      const status=j.valid?mini(j.net):trip.need>0&&j.parts[0].net<trip.need?'Не хватит по прилёте':'Не окупится';
      const text=j.parts.map(t=>'<span>'+amount(t.input,trip.src)+(t.mid?' → '+amount(t.steps[0].output,t.mid):'')+' → '+amount(t.gross,trip.dst)+'</span>').join('<span>+</span>');
      return '<div class="route-detail"><div class="route-line">'+(j===answer.top?'<span class="badge">Лучшая сумма</span>':'')+text+'</div><strong>'+status+'</strong><small>'+j.parts.map(t=>places[t.id]+' · '+t.steps.map(s=>rate(s.rate)+' ('+num(s.fee)+'%)').join(' → ')).join(' / ')+' · Дорога '+mini(j.travel)+'</small></div>';
    }).join('');
    const net=r?.valid?mini(r.net):'—';
    return '<div class="option'+(active?' selected':'')+'"><button class="option-head" data-row="'+i+'" aria-expanded="'+(openRow===i)+'" aria-controls="row'+i+'"><span class="place-icon">'+placeIcon(i)+'</span>'+
      '<span class="row-label"><span class="item-name">'+places[i]+label+'</span><small>'+sub+'</small></span>'+
      '<span class="metric"><small>Прямой курс</small>'+rate(p.rate)+'</span><span class="metric"><small>Комиссия</small>'+num(p.fee)+'%</span><span class="metric"><small>Дорога</small>'+mini(p.travel)+'</span>'+
      '<span class="payout">'+net+'</span>'+icon('down')+'</button>'+
      '<div id="row'+i+'" class="breakdown" '+(openRow===i?'':'hidden')+'><p>Суммы до вычета дороги и итог на руках</p>'+
      (detail||'Весь бюджет нужен в аэропорту.')+'</div></div>';
  }).join('');
  let foot=trip.stay!=='hotel'?'Обмен в отеле исключён, так как вы там не живёте. ':'';
  foot+=trip.priority==='comfort'?'Сначала учитываем число обменов и поездок. При равенстве выбираем бо́льшую сумму. ':'';
  foot+=trip.need?'В итог каждой строки входит сумма, полученная в аэропорту. ':'';
  foot+='В строке указан прямой курс за 1 '+trip.src+'. Нажмите на строку, чтобы сравнить цепочки.';
  $('compareNote').textContent=foot;
}
function showPlan(){
  $('copy').disabled=false;
  const pick=answer.selected,before=[],after=[];
  const {src,dst}=trip;
  function item(heading,body){return '<li><h3>'+heading+'</h3><p>'+body+'</p></li>'}
  for(const p of pick.parts){
    const first=p.steps[0],last=p.steps.at(-1);
    const terms=s=>'Курс '+rate(s.rate)+' '+s.to+' за 1 '+s.from+'. Комиссия '+num(s.fee)+'%.';
    if(p.mid)before.push(item('До вылета купите '+amount(first.output,p.mid),'Потратьте '+amount(first.input,src)+'. '+terms(first)+' Эту валюту возьмите с собой для обмена '+['в аэропорту','в отеле','в городе'][p.id]+'.'));
    const where=['В аэропорту','В отеле','В городе'][p.id];
    after.push(item(where+' обменяйте '+amount(last.input,last.from),'Получите '+amount(p.gross,dst)+'. '+terms(last)+(p.travel>0?' Вычтите '+amount(p.travel,dst)+' на дорогу. Останется '+amount(p.net,dst)+'.':'')));
  }
  const alt=answer.top.net-pick.net;
  let notes=trip.need>0&&pick.parts.length===1?'Делить сумму не нужно. ':'';
  if(trip.need>0&&pick.parts.length>1)notes+='На первые расходы у вас будет '+amount(pick.parts[0].net,dst)+'. ';
  if(alt>0)notes+='Самый выгодный маршрут даст ещё '+amount(alt,dst)+'. ';
  else if(pick.saving>0&&answer.baseline.net>0)notes+='Это на '+amount(pick.saving,dst)+' больше, чем при прямом обмене всей суммы в аэропорту.';
  $('steps').innerHTML='<ol>'+before.concat(after).join('')+'</ol><div class="plan-end">На руках <strong>'+amount(pick.net,dst)+'</strong></div>'+(notes?'<p>'+notes+'</p>':'');
}
function showBargain(){
  const i=+$('bPlace').value;
  $('pointView').innerHTML=placeIcon(i)+places[i];
  if(!answer?.selected){$('target').textContent='Сначала уточните данные поездки.';return}
  const b=answer.bargain(i);
  if(!b){$('target').innerHTML=trip.need&&i!==0?'<p>Для обмена здесь не останется денег после обязательного обмена в аэропорту.</p>':'<p>Нет второго доступного варианта для сравнения.</p>';return}
  const other=destinationName(b.reference);
  const intro=b.first?'После обмена в аэропорту ('+amount(b.first.input,trip.src)+(b.first.mid?' через '+b.first.mid:'')+') на остаток ':'На сумму ';
  const precision=Math.min(8,Math.max(2,2-Math.floor(Math.log10(b.rate))));
  const threshold=rate(b.rate);
  const ask=b.enough?b.rate:Math.ceil(Math.round(b.rate*1e8)/10**(8-precision))/10**precision;
  const exact=ask!==b.rate?'<span class="exact">Точный порог — '+threshold+'. Курс округлён вверх.</span>':'';
  $('target').innerHTML='<div class="goal">'+rate(ask)+' <span>'+trip.dst+' за 1 '+trip.src+'</span></div><strong>'+
    (b.enough?'Текущий курс '+rate(b.current)+' уже подходит':'Попросите повысить курс с '+rate(b.current)+' до '+rate(ask))+'</strong>'+exact+'<p>'+intro+amount(b.input,trip.src)+' такой курс даст не меньше '+amount(b.goal,trip.dst)+
    ' с учётом комиссии и дороги. Столько даёт вариант «'+other+'»'+(b.reference.mid?' через '+b.reference.mid:'')+'.</p>';
}
$('options').addEventListener('click',e=>{
  const btn=e.target.closest('[data-row]');if(!btn)return;
  const id=+btn.dataset.row;
  if(openRow!==null&&$('row'+openRow)){$('row'+openRow).hidden=true;$('row'+openRow).previousElementSibling.setAttribute('aria-expanded','false')}
  openRow=openRow===id?null:id;
  $('row'+id).hidden=openRow===null;
  btn.setAttribute('aria-expanded',openRow!==null);
});
$('country').onchange=()=>{
  const old=$('source').value;updateSource(old);changePair();
  if(old!==$('source').value)notify('В этой стране используется '+old+'. Исходная валюта изменена на '+trip.src+'.');
};
$('source').onchange=()=>changePair();
$('stay').onchange=()=>stayChanged();
$('split').onchange=calculate;
$('bPlace').onchange=showBargain;
for(const id of ['budget','need']){
  const input=$(id);
  input.oninput=calculate;
  input.addEventListener('focus',()=>{input.value=input.value.replace(/\s/g,'');input.select()});
  input.addEventListener('blur',()=>{if(input.getAttribute('aria-invalid')!=='true')input.value=num(parse(input))});
}
$('trip').onsubmit=e=>{e.preventDefault();calculate()};
document.querySelectorAll('[data-priority]').forEach(btn=>btn.onclick=()=>{trip.priority=btn.dataset.priority;calculate()});
$('reset').onclick=()=>{reset();notify('Начальные значения восстановлены')};
$('copy').onclick=async()=>{
  if(!answer?.selected)return;
  const lines=[getCountry()[0]+' · '+amount(trip.budget,trip.src)+' → '+amount(answer.selected.net,trip.dst),...[...$('steps').querySelectorAll('li')].map((li,i)=>(i+1)+'. '+li.firstElementChild.innerText+'. '+li.lastElementChild.innerText),$('steps').querySelector('.plan-end').innerText,$('steps').querySelector(':scope > p')?.innerText||'',!custom?'Курсы для примера.':''];
  const text=lines.filter(Boolean).join('\n');
  try{await navigator.clipboard.writeText(text);notify('План скопирован')}catch{
    dialog('План обмена','<textarea id="manual" aria-label="Текст плана" readonly rows="9"></textarea>');$('manual').value=text;$('manual').select();
  }
};
function dialog(title,body,actions=''){
  $('dialogTitle').textContent=title;$('dialogContent').innerHTML=body;
  $('dialogActions').innerHTML=actions||'<button id="ok" class="solid">Понятно</button>';
  $('dialog').classList.toggle('wide',!!actions);
  $('dialog').showModal();document.body.classList.add('locked');$('dialogContent').scrollTop=0;
  if(!actions)$('ok').onclick=close;
}
function close(){
  if(editSession){
    editSession=false;
    trip={...trip,...(record[trip.key]||preset(trip.src,trip.dst))};
    custom=!!record[trip.key];calculate();
  }
  $('dialog').close();document.body.classList.remove('locked');
}
$('close').onclick=close;
$('dialog').oncancel=e=>{e.preventDefault();close()};
$('dialog').onclick=e=>{
  if(e.target!==$('dialog'))return;
  const b=$('dialog').getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close();
};
function help(){
  dialog('Как это работает','<div class="gallery" aria-hidden="true"></div><div class="explain">'+
   '<h3>Подставьте свои условия</h3><p>Выберите страну и исходную валюту. Валюта назначения определится автоматически. В разделе «Курсы и комиссии» укажите реальные предложения и стоимость дороги туда и обратно. Изначально показаны учебные примеры без связи с банками.</p>'+
   '<h3>Сравните суммы на руках</h3><p>За 1 исходную единицу вы получаете указанное число местных. Умножаем сумму на курс, удерживаем процент комиссии и вычитаем дорогу. На каждом этапе округляем выплату вниз до минимальной единицы валюты.</p>'+
   '<h3>Обмен через другую валюту</h3><p>Можно купить промежуточную валюту до вылета, а по прилёте обменять её на местную. Для обоих этапов учитываем отдельные курсы и комиссии. Нажмите на строку в сравнении, чтобы увидеть расчёты.</p>'+
   '<h3>Выгода или удобство</h3><p>«Выгода» выбирает наибольшую чистую сумму. Для «Удобства» считаем по одному дополнительному действию за каждый лишний обмен, за визит в город и за платную дорогу. Из самых простых вариантов выбираем выгодный.</p>'+
   '<h3>Частичный обмен и торг</h3><p>Укажите минимум на первые расходы. Сравним обмен всей суммы в аэропорту с обменом там только необходимой части. Порог торга — прямой курс, при котором за указанную сумму вы получите не меньше, чем по лучшей альтернативе на текущих условиях.</p>'+
   '<p>Изменённые условия сохраняются для каждой страны и валюты до сброса или перезагрузки страницы.</p></div>');
}
$('help').onclick=help;$('method').onclick=help;
document.querySelector('[data-info]').onclick=()=>dialog('Частичный обмен','<div class="explain"><p>Если сразу после прилёта нужны местные деньги, включите переключатель. Введите сумму в валюте страны назначения.</p><p>Мы рассчитаем, сколько обменять в аэропорту с учётом комиссии и дороги, а затем сравним варианты для остатка. Если выгоднее обменять всё сразу, это будет видно в плане.</p></div>');
const activePoints=()=>draft.points.filter(p=>p.id!==1||trip.stay==='hotel');
function cell(name,path,value,type){
  return '<label class="rate-cell"><span>'+name+'</span><input inputmode="decimal" autocomplete="off" maxlength="18" data-key="'+path+'" data-type="'+type+'" value="'+edited(value)+'"></label>';
}
function rateForm(keepOpen){
  const {src,dst}=trip;
  const pointRows=activePoints().map(p=>{
    const key='points.'+p.id+'.';
    return '<div class="venue"><h3>'+placeIcon(p.id)+places[p.id]+'</h3><div class="rate-grid">'+
      cell('За 1 '+src+', '+dst,key+'rate',p.rate,'rate')+cell('Комиссия, %',key+'fee',p.fee,'fee')+cell('Дорога, '+dst,key+'travel',p.travel,'travel')+'</div></div>';
  }).join('');
  const midRows=draft.via.map((m,i)=>{
    const key='via.'+i+'.';
    return '<section class="via"><label class="mid-label">'+flag(currencies[m.code][3])+'Через '+m.code+'<input aria-label="Учитывать '+m.code+'" type="checkbox" role="switch" data-mid="'+i+'" '+(m.active?'checked':'')+'></label><div class="legs" '+(m.active?'':'hidden')+'>'+
      '<div class="note-label">До вылета · '+src+' → '+m.code+'</div><div class="rate-grid two">'+cell('За 1 '+src+', '+m.code,key+'rate',m.rate,'rate')+cell('Комиссия, %',key+'fee',m.fee,'fee')+'</div>'+
      '<div class="note-label">По прилёте · '+dst+' за 1 '+m.code+'</div><div class="rate-grid">'+
      activePoints().map(p=>cell(['Аэропорт','Отель','Город'][p.id],'points.'+p.id+'.cross.'+m.code,p.cross[m.code],'rate')).join('')+'</div></div></section>';
  }).join('');
  $('dialogContent').innerHTML='<p class="intro">'+getCountry()[0]+' · Введите курсы в '+dst+' и полную стоимость дороги до обменника и обратно. Комиссия удерживается из выплаты.</p>'+
    pointRows+'<details id="midpoint" '+(keepOpen?'open':'')+'><summary>Промежуточные валюты '+icon('down')+'</summary><p class="intro">При втором обмене действуют комиссии и дорога из таблицы выше.</p>'+midRows+'</details>';
  readDraft();
}
function readDraft(){
  const issues=[];
  $('dialogContent').querySelectorAll('[data-mid]').forEach(toggle=>{
    draft.via[+toggle.dataset.mid].active=toggle.checked;
    toggle.parentNode.nextElementSibling.hidden=!toggle.checked;
  });
  $('dialogContent').querySelectorAll('[data-key]').forEach(input=>{
    const path=input.dataset.key.split('.');
    if(input.closest('[hidden]')){input.removeAttribute('aria-invalid');return}
    const type=input.dataset.type;
    const n=type==='fee'?parse(input,2,0,99.99):type==='rate'?parse(input,8,1e-8,1000000):parse(input,digits(trip.dst));
    input.setAttribute('aria-invalid',n===null);
    if(n===null){issues.push(type);return}
    const field=path.pop();
    path.reduce((a,b)=>a[b],draft)[field]=n;
  });
  const invalid=issues.length>0;
  $('apply').disabled=invalid;
  $('previewValue').classList.toggle('issue',invalid);
  if(invalid){
    $('previewValue').textContent={rate:'Курс от 0,00000001 до 1 000 000',fee:'Комиссия от 0 до 99,99%',travel:'Проверьте сумму на дорогу в '+trip.dst}[issues[0]];
    return;
  }
  trip={...trip,...structuredClone(draft)};
  custom=JSON.stringify(draft)!==JSON.stringify(preset(trip.src,trip.dst));
  calculate();
  $('previewValue').innerHTML=answer?.selected?'На руках <b>'+mini(answer.selected.net)+'</b>':'Проверьте сумму и условия';
}
function edit(){
  const {src,dst,via,points}=trip;
  draft=structuredClone({src,dst,via,points});editSession=true;
  dialog('Курсы и комиссии','','<span id="previewValue" aria-live="polite"></span><button class="restore" id="defaultRates">Сбросить</button><button class="solid" id="apply">Применить</button>');
  rateForm(false);
  $('defaultRates').onclick=()=>{draft=preset(src,dst);rateForm($('midpoint').open)};
  $('apply').onclick=()=>{
    readDraft();if($('apply').disabled)return;
    if(custom)record[trip.key]=structuredClone(draft);else delete record[trip.key];
    editSession=false;
    close();notify('Условия обновлены');
  };
}
$('dialogContent').oninput=()=>{if(editSession)readDraft()};
$('rates').onclick=edit;$('edit').onclick=edit;
function menu(open){
  $('menu').setAttribute('aria-expanded',open);
  $('nav').classList.toggle('opened',open);$('menu').innerHTML=icon(open?'x':'menu');
}
$('menu').onclick=()=>menu(!$('nav').classList.contains('opened'));
document.addEventListener('click',e=>{if(!e.target.closest('#menu')&&$('nav').classList.contains('opened'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('nav').classList.contains('opened')){menu(false);$('menu').focus()}});
function markSection(){
  const atEnd=window.scrollY+innerHeight>=document.documentElement.scrollHeight-3;
  const hash=atEnd||$('plan').getBoundingClientRect().top<innerHeight*.38?'#plan':$('comparison').getBoundingClientRect().top<innerHeight*.4?'#comparison':'#calculator';
  document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('active',a.hash===hash));
}
addEventListener('scroll',markSection,{passive:true});
$('goPlan').addEventListener('click',e=>{
  if(!answer?.selected){e.preventDefault();($('budget').getAttribute('aria-invalid')==='true'?$('budget'):$('split').checked?$('need'):$('budget')).focus();return}
  if(!reduce.matches) for(const [i,li] of Array.from($('steps').querySelectorAll('li')).entries()){
    li.animate([{opacity:0,transform:'translateX(-8px)'},{opacity:1,transform:'translateX(0)'}],{duration:400,delay:220+i*120,fill:'backwards'});
  }
});
reset();
})();
