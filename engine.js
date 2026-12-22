/* Курсом. Все курсы здесь — редактируемые учебные примеры. */
const Exchange = (() => {
  const currencies = {
    USD:['Доллар США',1,'$','us'], EUR:['Евро',.9,'€','eu'], RUB:['Российский рубль',90,'₽','ru'],
    GBP:['Фунт стерлингов',.78,'£','gb'], CNY:['Китайский юань',7.2,'¥','cn'],
    KZT:['Казахстанский тенге',490,'₸','kz'], TRY:['Турецкая лира',40.5,'₺','tr'],
    THB:['Тайский бат',33.5,'฿','th'], AED:['Дирхам ОАЭ',3.67,'AED','ae'],
    GEL:['Грузинский лари',2.7,'₾','ge'], EGP:['Египетский фунт',50,'EGP','eg'],
    AMD:['Армянский драм',390,'֏','am'], JPY:['Японская иена',150,'¥','jp'],
    IDR:['Индонезийская рупия',16300,'Rp','id'], VND:['Вьетнамский донг',25000,'₫','vn'],
    INR:['Индийская рупия',86,'₹','in'], CHF:['Швейцарский франк',.84,'CHF','ch'],
    UZS:['Узбекский сум',12900,'UZS','uz'], BYN:['Белорусский рубль',3.25,'BYN','by']
  };
  const countries = [
    ['Турция','TRY','tr'],['Таиланд','THB','th'],['ОАЭ','AED','ae'],['Грузия','GEL','ge'],
    ['Египет','EGP','eg'],['Армения','AMD','am'],['Казахстан','KZT','kz'],['Китай','CNY','cn'],
    ['Индонезия','IDR','id'],['Вьетнам','VND','vn'],['Япония','JPY','jp'],['Индия','INR','in'],
    ['Италия','EUR','it'],['Франция','EUR','fr'],['Испания','EUR','es'],['Германия','EUR','de'],
    ['Португалия','EUR','pt'],['Швейцария','CHF','ch'],['Великобритания','GBP','gb'],['США','USD','us'],
    ['Узбекистан','UZS','uz'],['Беларусь','BYN','by'],['Россия','RUB','ru']
  ];
  const places = ['Аэропорт','Отель','Городской обменник'];
  const digits = code => ['JPY','VND','IDR'].includes(code) ? 0 : 2;
  const scale = code => 10n ** BigInt(digits(code));
  const units = (value,code) => BigInt(Math.round(Number(value)*Number(scale(code))));
  const cash = (value,code) => Number(value)/Number(scale(code));
  const ceilDiv = (n,d) => (n+d-1n)/d;
  const rateScale = 100000000n;
  const rateUnits = rate => BigInt(Math.round(rate*1e8));
  const pct = fee => 10000n-BigInt(Math.round(fee*100));
  function preset(src,dst) {
    const base = c=>currencies[c][1];
    const quote = (from,to,m=1)=> Number((base(to)/base(from)*m).toFixed(8));
    const nice = num=>Number(num.toPrecision(5));
    const mids = ['USD','EUR','GBP','CNY'].filter(c=>c!==src && c!==dst).slice(0,2);
    const via = mids.map((code,i)=>({code,rate:nice(quote(src,code,.993-i*.002)),fee:.5,active:true}));
    const points = [0,1,2].map((id)=>{
      const factor = [37.5/40.5,38.8/40.5,1][id];
      const local = c=>nice(quote(c,dst,factor*(['USD','EUR'].includes(c)?1:.968)));
      return {id,rate:local(src),fee:[1,.5,0][id],travel:id===2?Math.round(base(dst)*3.7):0,
        cross:Object.fromEntries(mids.map(code=>[code,local(code)]))};
    });
    return {src,dst,via,points};
  }
  // Each leg is an exact fraction of minor currency units. Round down only at payout.
  function leg(from,to,rate,fee) {
    const numerator = rateUnits(rate)*pct(fee)*scale(to);
    const denominator = scale(from)*rateScale*10000n;
    if(numerator<=0n) throw Error('Некорректный курс или комиссия');
    return {from,to,rate,fee,
      receive:money=>money*numerator/denominator,
      required:goal=>ceilDiv(goal*denominator,numerator)};
  }
  function offers(state,point) {
    const {src,dst,via}=state;
    return [null,...via.filter(v=>v.active)].map(m=>{
      const legs = m ? [leg(src,m.code,m.rate,m.fee),leg(m.code,dst,point.cross[m.code],point.fee)]
                     : [leg(src,dst,point.rate,point.fee)];
      const cost=units(point.travel,dst);
      function exchange(inMoney) {
        let money=inMoney;
        const steps=legs.map(l=>{
          const before = money;
          money=l.receive(money);
          return {from:l.from,to:l.to,rate:l.rate,fee:l.fee,input:cash(before,l.from),output:cash(money,l.to)};
        });
        return {id:point.id,mid:m?.code||null,steps,travel:point.travel,
          input:cash(inMoney,src),gross:cash(money,dst),net:cash(money-cost,dst),value:money-cost};
      }
      return {exchange,required:goal=>legs.reduceRight((n,l)=>l.required(n),goal+cost)};
    });
  }
  function solve(state) {
    const {src,dst,points,budget,need=0,stay='hotel',priority='profit'}=state;
    const amount=units(budget,src), minimum=units(need,dst);
    const locations = points.filter(p=>p.id!==1||stay==='hotel');
    const available = locations.map(p=>offers(state,p));
    const airport=available[0];
    const baseline=airport[0].exchange(amount);
    const maxCash=airport.map(o=>o.exchange(amount)).sort((a,b)=>b.net-a.net)[0];
    const rows=[];
    const add=parts=>{
      const last=parts.at(-1);
      const value=parts.reduce((a,b)=>a+b.value,0n);
      const work = parts.reduce((total,p)=>total+p.steps.length-1+(p.id===2?1:0)+(p.travel>0?1:0),parts.length-1);
      const valid=parts.every(p=>p.value>0n)&&(!minimum||parts[0].value>=minimum);
      rows.push({parts,id:last.id,mid:last.mid,work,value,valid,net:cash(value,dst),
        saving:cash(value-baseline.value,dst), travel:parts.reduce((s,p)=>s+p.travel,0)});
    };
    for(const offer of airport) add([offer.exchange(amount)]);
    // With proportional commissions the objective on a split is linear before cash rounding.
    // Compare the smallest sufficient airport transaction with exchanging the entire budget there.
    const starts = minimum ? airport.map(o=>{
      const required=o.required(minimum);
      return required<amount?{first:o.exchange(required),rest:amount-required}:null;
    }).filter(Boolean) : [{first:null,rest:amount}];
    for(const group of available.slice(1)) for(const offer of group) for(const {first,rest} of starts) {
      add(first?[first,offer.exchange(rest)]:[offer.exchange(rest)]);
    }
    const compare = (a,b)=>Number(b.valid)-Number(a.valid)||Number(b.value-a.value)||a.work-b.work||a.id-b.id;
    rows.sort(compare);
    const possible=rows.filter(r=>r.valid);
    const top=possible[0];
    const selected=priority==='comfort'?[...possible].sort((a,b)=>a.work-b.work||compare(a,b))[0]:top;
    const options=locations.map(p=>rows.find(r=>r.id===p.id)).filter(Boolean).sort(compare);
    // Minimum direct rate to match the best OTHER offer at 8 decimal places.
    function bargain(id) {
      const p=locations.find(p=>p.id===id);
      if (!selected||!p) return null;
      const source=rows.find(r=>r.valid&&!(r.id===id&&!r.mid));
      if(!source) return null;
      let best=null;
      for(const choice of id===0?[{first:null,rest:amount}]:starts) {
        const {first,rest}=choice;
        const target=source.value-(first?.value??0n);
        if(target<=0n)continue;
        const required=ceilDiv((target+units(p.travel,dst))*scale(src)*rateScale*10000n,rest*pct(p.fee)*scale(dst));
        if(!best||required<best.required) best={required,first,rest};
      }
      if(!best)return null;
      return {rate:Number(best.required)/1e8,goal:source.net,reference:source,first:best.first,
        current:p.rate,enough:rateUnits(p.rate)>=best.required,input:cash(best.rest,src)};
    }
    return {selected,top,options,rows,baseline,maxCash,bargain};
  }
  return {currencies,countries,places,digits,preset,solve};
})();
if(typeof module!=='undefined')module.exports=Exchange;
