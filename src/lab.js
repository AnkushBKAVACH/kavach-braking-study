'use strict';
const ui=id=>document.getElementById(id);
const {titles,cases,curves,series}=Experiments;
const base='https://github.com/AnkushBKAVACH/kavach-braking-study/';
const colours=['#006d66','#b44215','#155cba','#74389c'];
const labels={speed:'Speed (km/h)',train:'Position',lambda:'λ (%)',length:'Length (m)',approach:'Initial grade (‰)',final:'Final grade (‰)',boundary:'Change before stop (m)',bias:'Speed allowance (km/h)',position:'Position allowance (m)',delay:'Extra delay (s)',power:'Brake effort (%)',fault:'Fault'};
const fmt=n=>n==null?'Inactive':n.toFixed(2);
let id, fields, file;
const table=(headers,rows)=>'<table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
function openCase(){
  id=Number(location.hash.slice(1));
  if(!Number.isInteger(id)||id<3||id>14) id=3;
  ui('menu').innerHTML=titles.map((t,i)=>'<a '+(i+1===id?'aria-current="page" ':'')+'href="'+
    (i===0?'index.html':i===1?'lambda.html':'#'+(i+1))+'"><b>'+String(i+1).padStart(2,'0')+'</b>'+t+'</a>').join('');
  ui('workspace').hidden=id>11;
  ui('report').hidden=false;
  if(id>11) return resources();
  const [name,info,controls]=cases[id];
  ui('title').textContent=name;
  ui('intro').textContent=info;
  fields=['speed',...controls.split(' ')];
  const p=Route.presets(id);
  ui('fields').innerHTML=fields.map(key=>{
    const choices=key==='train'?Route.trains:key==='fault'?Route.faults:null;
    const input=choices?'<select id="'+key+'">'+choices.map(c=>'<option '+(c===p[key]?'selected':'')+'>'+c+'</option>').join('')+'</select>':
      '<input id="'+key+'" type="number" step="0.1" min="'+Route.limits[key][0]+'" max="'+Route.limits[key][1]+'" value="'+p[key]+'">';
    return '<label>'+labels[key]+input+'</label>';
  }).join('')+'<input aria-label="Speed slider" id="slider" type="range" min="10" max="120" step="0.1" value="'+p.speed+'">';
  ui('slider').oninput=()=>{ui('speed').value=ui('slider').value};
  ui('fields').oninput=render;
  render();
}
function resources(){
  const links={
    12:['How do we know the calculations work?','Trace each requirement to the model, test method and expected result. Run the Node and Python tests locally to reproduce the checks.','blob/main/docs/experiments.md','Open verification matrix'],
    13:['Reproduce the 120 km/h example','Run the MATLAB reference and generate a Simulink diagram with separate distance and time inputs. Both scripts include numerical checks. Execution in MATLAB and Simulink remains pending.','tree/main/matlab','Open scripts and instructions'],
    14:['Can an emergency demand be downgraded?','The Classical B machine models one latched decision. The table below evaluates all input combinations in JavaScript. Proof in Atelier B remains pending.','tree/main/formal','Open the machine and proof guide']
  };
  const [title,intro,path,action]=links[id];
  ui('title').textContent=title;
  ui('intro').textContent=intro;
  let body='<p><a href="'+base+path+'">'+action+' ↗</a></p>';
  if(id===12) body+=table(['Case','Experiment','Review'],titles.map((t,i)=>[i+1,t,i<11?'Numerical tests':i===11?'Review matrix':i===12?'MATLAB run pending':'Proof pending']));
  if(id===13) body+=table(['Length (m)','Service (m)','Emergency (m)'],[400,700].map(length=>{
    const p={...Route.presets(5),lambda:80,length};return [length,fmt(Route.distance(p)),fmt(Route.distance(p,120,true))]}));
  if(id===14) {
    const rows=[],modes=['Coast','Service','Emergency'];
    for(let prev=0;prev<3;prev++) for(let mask=0;mask<8;mask++){
      const bits=[1,2,4].map(n=>Boolean(n&mask));
      rows.push([modes[prev],...bits.map(Number),modes[Route.demand(prev,...bits)]]);
    }
    body+=table(['Prior','SB','EB','Failed','Next'],rows);
  }
  ui('report').innerHTML=body;
}
function draw(lines,time,marker) {
  const svg=ui('plot'),w=Math.max(260,svg.clientWidth),h=w<500?285:338;
  svg.setAttribute('viewBox','0 0 '+w+' '+h);
  const all=lines.flat(), max=Math.max(...all.map(q=>q[1]||0));
  const xmax=time?Math.ceil(Math.max(...all.map(q=>q[0]))/20)*20:120;
  const ymax=time?120:Math.ceil(max/400)*400;
  const X=x=>48+(w-70)*(time?x:x-10)/(time?xmax:110), Y=y=>h-52-(h-98)*y/ymax;
  const text=(x,y,msg,a='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+a+'">'+msg+'</text>';
  const grid=(x,y,b,c)=>'<path d="M'+x+' '+y+'L'+b+' '+c+'" stroke="#d9e5e7"/>';
  let s='<g font-family="Arial" font-size="12" fill="#38566a">'+text(4,23,time?'Speed (km/h)':'Distance before stop (m)','start')+
    text(w/2,h-6,time?'Elapsed time (s)':'Approach speed (km/h)');
  for(let i=0;i<=4;i++){
    const a=time?xmax*i/4:[10,40,70,90,120][i],b=ymax*i/4;
    s+=grid(X(a),Y(0),X(a),Y(ymax))+text(X(a),Y(0)+18,a)+grid(X(time?0:10),Y(b),X(xmax),Y(b))+text(42,Y(b)+4,b,'end');
  }
  if(!time)s+=grid(X(marker),Y(0),X(marker),Y(ymax)).replace('#d9e5e7','#4a6474');
  lines.forEach((line,i)=>{
    const points=line.filter(q=>q[1]!=null).map(([x,y])=>X(x).toFixed(2)+','+Y(y).toFixed(2));
    s+='<polyline stroke="'+colours[i]+'" stroke-width="2.5" stroke-dasharray="'+['none','8 4','3 4','12 3 2 3'][i]+'" fill="none" points="'+points.join(' ')+'"/>';
    const pt=time?line.at(-1):line[Math.round((marker-10)*10)];
    if(pt[1]!=null) s+='<circle cx="'+X(pt[0])+'" cy="'+Y(pt[1])+'" r="4" fill="'+colours[i]+'"/>';
  });
  svg.innerHTML=s+'</g>';
}
function render(){
  if(id>11)return;
  const p=Route.presets(id);
  ui('error').textContent='';
  for(const key of fields){
    const f=ui(key);
    if(!f.value||!f.validity.valid){
      ui('error').textContent=labels[key]+' must be within '+Route.limits[key].join(' to ')+' in steps of 0.1.';
      ui('figure').hidden=ui('report').hidden=ui('download').disabled=true;
      return;
    }
    p[key]=f.type==='number'?f.valueAsNumber:f.value;
  }
  ui('slider').value=p.speed;
  ui('figure').hidden=ui('report').hidden=ui('download').disabled=false;
  let names,values,story;
  const config=fields.map(key=>p[key]);
  ui('story').dataset.over='false';
  if(id<10){
    names=series[id];
    values=curves(id,p,p.speed);
    const rows=Array.from({length:1101},(_,j)=>{const k=10+j/10;return [k,...curves(id,p,k)]});
    draw(names.map((_,i)=>rows.map(row=>[row[0],row[i+1]])),false,p.speed);
    const active=values.filter(v=>v!=null);
    story='At '+p.speed+' km/h the distance spread is '+fmt(Math.max(...active)-Math.min(...active))+' m.';
    if(id===8) story='At '+p.speed+' km/h the '+names[values.indexOf(Math.max(...active))]+' target governs. Empty entries require no speed reduction.';
    if(id===7||id===9)story='The combined allowances add '+fmt(values[2]-values[0])+' m at '+p.speed+' km/h.';
    const sample=[...new Set([10,40,70,90,120,p.speed])].sort((a,b)=>a-b);
    ui('report').innerHTML=table(['km/h',...names.map(n=>n+' (m)')],sample.map(k=>[k,...curves(id,p,k).map(fmt)]));
    if(id===6) ui('report').innerHTML+='<h3>Speed boundaries by remaining distance</h3><p>Inverted thresholds in km/h, capped at 120 km/h.</p>'+
      table(['Remaining (m)',...names],[1500,1000,750,500,250,100,0].map(x=>[x,...names.map((n,i)=>fmt(Experiments.invert(p,x,i)))]));
    file=[['speed_kmh',...names.map(n=>n+'_m'),...fields.slice(1)],...rows.map(row=>[...row,...config.slice(1)])];
  } else {
    const run=Route.simulate(p), ref=Route.simulate({...p,fault:'None'});
    names=id===10?['Stop margin']:['Selected margin','Healthy margin'];
    values=id===10?[run.margin]:[run.margin,ref.margin];
    draw((id===10?[run]:[run,ref]).map(r=>r.log.map(row=>row.slice(0,2))),true);
    story='Standstill at '+fmt(run.log.at(-1)[0])+' s, '+fmt(Math.abs(run.margin))+' m '+(run.margin<0?'beyond':'before')+' the target.';
    ui('story').dataset.over=String(run.margin<0);
    ui('report').innerHTML=table(['Event','Time (s)','Speed (km/h)','Remaining (m)'],run.events.map(e=>[e.event,fmt(e.t),fmt(e.speed),fmt(e.x)]));
    file=[['time_s','speed_kmh','remaining_m','demand','effective',...fields],...run.log.map(row=>[...row,...config])];
  }
  ui('labels').innerHTML=names.map((n,i)=>'<span style="color:'+colours[i]+'">'+n+'<b>'+fmt(values[i])+(values[i]==null?'':' m')+'</b></span>').join('');
  ui('story').textContent=story;
}
ui('download').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([file.map(row=>row.join(',')).join('\n')],{type:'text/csv'}));
  a.download='case-'+id+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
};
ui('reset').onclick=openCase;
window.onhashchange=openCase;
window.onresize=render;
openCase();
