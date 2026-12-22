const drawings = {
  help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 4.3 2.7Q12 12.25 12 13.8M12 17h.01"/>',
  info:'<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5m0-9h.01"/>',
  down:'<path d="m6 9 6 6 6-6"/>',right:'<path d="m9 6 6 6-6 6"/>',
  menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',x:'<path d="M5 5l14 14M5 19L19 5"/>',
  undo:'<path d="M3.5 4.5v6h6M3.9 10a8.5 8.5 0 1 1 1.7 7.6"/>',
  hotel:'<path d="M5 21V3h14v18M2 21h20M10 21v-5h4v5M9 7h1m4 0h1m-6 4h1m4 0h1"/>',
  apt:'<path d="m2 11 10-8 10 8M5 9v12h14V9m-9 12v-6h4v6"/>',
  none:'<rect x="4" y="6" width="16" height="15" rx="3"/><path d="M9 6V3h6v3M8 12h8M8 12v2m2 7v1m4-1v1"/>',
  wallet:'<path d="M20 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2V6M21 12h-4a2 2 0 0 0 0 4h4"/>',
  sofa:'<path d="M5 10V7a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3M8 14h8v-1.5a3 3 0 0 1 6 0V19H2v-6.5a3 3 0 0 1 6 0zM5 19v2m14-2v2"/>',
  sliders:'<path d="M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11"/><circle cx="10" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
  split:'<circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="5" r="2.5"/><path d="M6 16.5v-9M18 7.5q0 5-6 5t-6 4"/>',
  plane:'<path d="M22 2q-2-1-5 2l-4.5 4.5L3 6 1 8l8 4-4 5-3-.5L1 18l4 1 1 4 1.5-1L7 19l5-4 4 8 2-2-2.5-9.5L20 7q3-3 2-5Z"/>',
  shop:'<path d="M4 11v10h16V11M3.8 4h16.4l2 5a2.55 2.55 0 0 1-5.1 0 2.55 2.55 0 0 1-5.1 0 2.55 2.55 0 0 1-5.1 0 2.55 2.55 0 0 1-5.1 0zM8 21v-6h4v6M16 15h1"/>',
  route:'<circle cx="5" cy="6" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M8 6h10a3 3 0 0 1 0 6H6a3 3 0 0 0 0 6h10"/>',
  up:'<path d="m3 17 6-6 4 4 8-9m-6 0h6v6"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  pencil:'<path d="M4 15 16 3q1-1 2 0l3 3q1 1 0 2L9 20l-6 1zM14 5l5 5"/>',
  copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V4q0-2-2-2H4q-2 0-2 2v9q0 2 2 2h1"/>',
  warning:'<path d="M12 8v5m0 3h.01M10 4a2.25 2.25 0 0 1 4 0l8 14q1 3-2 3H4q-3 0-2-3z"/>',
  exchange:'<path d="M3 8h18l-4-4M21 16H3l4 4"/>',
  arrow:'<path d="M2 12h20m-6-6 6 6-6 6"/>'
};
function icon(name) {
  return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8">'+drawings[name]+'</svg>';
}
const flags = {
  tr:'<rect width="30" height="20" fill="#e30a17"/><circle cx="12" cy="10" r="6" fill="white"/><circle cx="13.5" cy="10" r="4.8" fill="#e30a17"/><path fill="white" d="M16 10l6-2-3.5 5.3v-6.6L22 12z"/>',
  us:'<path d="M0 0h30v20H0" fill="white"/><path stroke="#bd2545" stroke-width="1.54" d="M0 .77h30M0 3.85h30M0 6.93h30M0 10h30M0 13.08h30M0 16.16h30M0 19.23h30"/><rect fill="#263879" width="13" height="10.76"/>'+Array.from({length:5},(_,y)=>Array.from({length:6},(_,x)=>'<circle fill="white" r=".5" cx="'+(x*2+1+y%2*.65)+'" cy="'+(y*2+1.3)+'"/>').join('')).join(''),
  eu:'<rect fill="#153b9c" width="30" height="20"/>'+Array.from({length:12},(_,i)=>'<circle r=".98" fill="#ffd400" cx="15" cy="3.65" transform="rotate('+i*30+' 15 10)"/>').join(''),
  gb:'<rect fill="#163075" width="30" height="20"/><path stroke="white" stroke-width="5" d="M0 0l30 20M0 20L30 0"/><path stroke="#c41032" stroke-width="2" d="M0 0l30 20M0 20L30 0"/><path stroke="white" stroke-width="7" d="M15 0v20M0 10h30"/><path stroke="#c41032" stroke-width="4" d="M15 0v20M0 10h30"/>',
  jp:'<rect width="30" height="20" fill="white"/><circle cx="15" cy="10" r="6" fill="#ba1036"/>',
  ch:'<rect width="30" height="20" fill="#ee1623"/><path d="M15 3v14M8 10h14" stroke="white" stroke-width="4"/>'
};
function flag(code) {
  if (flags[code]) return '<svg aria-hidden="true" class="flag" viewBox="0 0 30 20">'+flags[code]+'</svg>';
  return '<span aria-hidden="true" class="emoji">'+[...code.toUpperCase()].map(c=>String.fromCodePoint(c.charCodeAt(0)+127397)).join('')+'</span>';
}
// Vector flags also render on systems without country-flag emoji.
function stripes(colors,vertical=false){
  return colors.map((fill,i)=>'<rect width="'+(vertical?30/colors.length:30)+'" height="'+(vertical?20:20/colors.length)+'" x="'+(vertical?i*30/colors.length:0)+'" y="'+(vertical?0:i*20/colors.length)+'" fill="'+fill+'"/>').join('');
}
function star(x,y,r){
  const pts=Array.from({length:10},(_,i)=>{
    const a=i*Math.PI/5;
    const k=i%2===0?.39*r:r;
    return [x+Math.sin(a)*k,y+Math.cos(a)*k].join(',');
  });
  return '<polygon fill="#ffdc36" points="'+pts.join(' ')+'"/>';
}
Object.assign(flags,{
  ru:stripes(['white','#1945b8','#d9302f']),
  fr:stripes(['#1b3487','white','#e5313f'],true),
  it:stripes(['#138753','white','#d92637'],true),
  de:stripes(['#141414','#d61c27','#ffcc19']),
  am:stripes(['#d71230','#123f9f','#ff9f16']),
  th:stripes(['#be1933','white','#212d6a','#212d6a','white','#be1933']),
  ae:stripes(['#009655','white','#111'])+'<rect width="7.5" height="20" fill="#e51c36"/>',
  id:stripes(['#e22134','white']),
  cn:stripes(['#dc2529'])+star(6,5.3,3.6)+star(10,1.8,1)+star(12.2,4,1)+star(12.2,6.7,1)+star(10,9,1),
  es:stripes(['#c9182d','#ffc400','#ffc400','#c9182d'])+'<path fill="#b11428" d="M7 8h4v4l-2 1-2-1z"/>',
  pt:stripes(['#df2436'])+'<rect fill="#006c3d" width="12" height="20"/><circle cx="12" cy="10" r="4.2" fill="#ffd01c"/><path d="M9 7h6v5l-3 2-3-2Z" fill="#fff" stroke="#bf1528"/>',
  ge:stripes(['white'])+'<path stroke="#e32128" stroke-width="4" d="M15 0V20M0 10H30"/><path stroke="#e32128" stroke-width="1.5" d="M4 4h5M6.5 1.5v5M21 4h5m-2.5-2.5v5M4 16h5m-2.5-2.5v5M21 16h5m-2.5-2.5v5"/>',
  in:stripes(['#f9952e','white','#198623'])+'<circle cx="15" cy="10" r="2.6" fill="none" stroke="#203b92"/>',
  vn:stripes(['#de2428'])+star(15,10,6.6),
  kz:stripes(['#00afcb'])+'<circle cx="16" cy="8" r="4" fill="#f9db37"/><path stroke="#f9db37" stroke-width="1.4" fill="none" d="M3 2v16M7 11q9 9 18 0"/>',
  eg:stripes(['#d21f31','white','#141414'])+'<path fill="#c09b41" d="M13 7h4v5l-2 1-2-1z"/>',
  by:stripes(['#d52435','#d52435','#138246'])+'<path stroke="white" stroke-width="3" d="M2 0v20"/><path stroke="#ce2835" stroke-dasharray="2 1" d="M2 0v20"/>',
  uz:stripes(['#189bbd','white','#25a84e'])+'<path stroke="#d82829" stroke-width=".7" d="M0 6.6h30M0 13.3h30"/><circle cx="5" cy="3.3" r="2.4" fill="white"/><circle cx="6" cy="3.3" r="2.2" fill="#189bbd"/>'
});
