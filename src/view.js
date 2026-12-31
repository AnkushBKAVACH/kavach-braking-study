'use strict';
const get = id => document.getElementById(id);
const fields = ['mass','weight','length','speed'].map(get);
const fixed = x => x.toFixed(2);
const metres = x => fixed(x)+' m';
const paths = ['service','emergency'];
const names = ['Full service','Emergency'];
let csv;

function chart(points, selected, speed) {
  const graph = get('curve');
  const width = Math.max(260, graph.clientWidth);
  const height = width < 500 ? 255 : 320;
  graph.setAttribute('viewBox', '0 0 '+width+' '+height);
  const step = Math.ceil(Math.max(...paths.map(key => points.at(-1)[key].total))/400)*100;
  const x = d => 38+(width-64)*(1-d/(4*step));
  const y = v => height-54-(height-94)*v/120;
  const label = (a,b,t,anchor='middle') =>
    '<text x="'+a+'" y="'+b+'" text-anchor="'+anchor+'">'+t+'</text>';
  const line = (a,b,c,d) =>
    '<path d="M'+a+' '+b+' L'+c+' '+d+'" stroke="#d6e1e5"/>';
  let svg = '<g font-family="Arial" font-size="12" fill="#38566a">'+
    label(4,19,'Approach speed (km/h)','start')+
    label(width/2,height-7,'Distance to stop (m)  →  target');
  for(let v=0;v<=120;v+=20)
    svg+=line(x(4*step),y(v),x(0),y(v))+label(29,y(v)+4,v,'end');
  for(let d=0;d<=4*step;d+=step)
    svg+=line(x(d),y(120),x(d),y(0))+label(x(d),y(0)+20,d);
  svg+=line(38,y(speed),x(0),y(speed));
  paths.forEach((key,i)=>{
    const colour = i ? '#b34412' : '#155cba';
    const coordinates = points.map((p,j)=>x(p[key].total).toFixed(3)+','+y(j/10).toFixed(3));
    svg+='<polyline fill="none" stroke="'+colour+'" stroke-width="2.6" stroke-dasharray="'+
      (i?'7 4':'none')+'" points="'+coordinates.join(' ')+'"/>'+
      '<circle cx="'+x(selected[key].total)+'" cy="'+y(speed)+'" r="5" fill="white" stroke="'+colour+'" stroke-width="3"/>';
  });
  graph.innerHTML=svg+'</g>';
}

function render() {
  const [mass,weight,length,speed]=fields.map(f=>f.valueAsNumber);
  let result;
  try {
    if(fields.some(f=>!f.value || !f.validity.valid))
      throw new RangeError('Enter positive whole tonnes, length 100–900 m and speed 0–120 km/h in steps of 0.1.');
    result=evaluateTrain(mass,weight,length,speed);
    get('error').textContent='';
  } catch(error) {
    get('error').textContent=error.message;
    get('results').hidden=get('trace').hidden=get('export').disabled=true;
    return;
  }
  get('results').hidden=get('trace').hidden=get('export').disabled=false;
  get('slider').value=speed;
  get('percent').textContent=fixed(result.percent)+'%';
  const points=Array.from({length:1201},(_,i)=>evaluateTrain(mass,weight,length,i/10));
  chart(points,result,speed);
  const {service:s,emergency:e}=result;
  get('probe').textContent='At '+speed+' km/h  ·  Service minus emergency = '+metres(s.total-e.total);
  get('why').textContent='Build-up accounts for '+metres(s.delay-e.delay)+' of the difference. The speed bands account for '+metres(s.distance-e.distance)+'.';
  get('explain').textContent='At '+fixed(speed/3.6)+' m/s, each extra second adds '+metres(speed/3.6)+'. The emergency time uses a minimum length of 400 m. Service uses the entered length.';
  get('bands').innerHTML=get('totals').innerHTML='';
  const row = values=>'<tr>'+values.map(value=>'<td>'+value+'</td>').join('')+'</tr>';
  paths.forEach((key,i)=>{
    const p=result[key];
    get(key).textContent=metres(p.total);
    get('totals').innerHTML+=row([names[i],fixed(p.input)+'%',fixed(p.seconds),fixed(p.delay),fixed(p.distance),fixed(p.total)]);
    for(const b of p.bands.slice().reverse()) if(b.metres>0)
      get('bands').innerHTML+=row([names[i],fixed(Math.min(speed,b.end))+' → '+fixed(b.start),b.rate.toFixed(6),fixed(b.metres)]);
  });
  csv=['mass_t,braked_weight_t,length_m,speed_kmh,lambda_pct,service_s,emergency_s,service_m,emergency_m',
    ...points.map((p,i)=>[mass,weight,length,i/10,...[p.percent,s.seconds,e.seconds,p.service.total,p.emergency.total].map(v=>v.toFixed(6))].join(','))].join('\n');
}
fields.forEach(f=>f.oninput=render);
get('slider').oninput=()=>{get('speed').value=get('slider').value;render()};
document.querySelectorAll('[data-case]').forEach(b=>b.onclick=()=>{
  const [weight,length]=b.dataset.case.split(',');
  [500,weight,length,120].forEach((v,i)=>fields[i].value=v);
  render();
});
get('export').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
  a.download='lambda-passenger.csv';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1500);
};
window.onresize=render;
render();
