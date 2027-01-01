'use strict';
const Experiments=(()=>{
  const r=typeof module==='undefined'?Route:require('./route');
  const titles=['Overlap','Lambda','Train type','Gradient change','Brake distances','Supervision','Odometry','Targets','Degradation','Closed loop','Fault injection','Traceability','MATLAB / Simulink','Atelier B'];
  const cases={
    3:['How much does brake position change the result?', 'Compare equivalent service times at identical length and λ. Freight P and G coincide from 400 m here. Select 200 m to separate them.', 'length lambda'],
    4:['Where does the gradient change matter?', 'Move the grade boundary relative to the stop. A positive grade rises in the direction of travel. The solver splits the distance at each grade and speed boundary.', 'approach final boundary length train'],
    5:['How far does each braking path extend?', 'The two braking paths include equivalent delay. The third curve isolates service deceleration alone.', 'lambda length train final approach boundary'],
    6:['Which threshold comes first?', 'Read the graph at one speed. Larger distances occur earlier. This illustrative policy adds 6 s for service, 9 s for warning and 12 s for the permitted-speed boundary to the basic service path. Emergency uses its own path.', 'lambda length train'],
    7:['What is the cost of uncertainty?', 'Compare the nominal estimate with separate position and combined allowances. Speed allowance is added before integrating the distance, including any newly crossed speed band.', 'bias position lambda'],
    8:['Does the nearest restriction always govern?', 'A train approaches a 75 km/h restriction 620 m before the stop, then 40 km/h at 320 m, then standstill. Only targets below the approach speed demand slowing. The largest start coordinate governs this one-speed comparison.', 'lambda length train'],
    9:['Where did the additional metres come from?', 'Compare the original service path, extra delay alone, and delay with reduced braking effort. The percentage scales basic brake rates before adding gradient.', 'delay power lambda approach final boundary'],
    10:['Follow one train to standstill', 'Every 100 ms the controller reads speed and remaining distance. It latches service or emergency demand. The train coasts through the equivalent delay. The six-second service lead is a study assumption. Positive margin means the train stopped short.', 'length train lambda position'],
    11:['What happens when the response is different?', 'Compare the selected fault against a healthy train. Stale data trigger EB after 2 s. A service failure is detected at expected application. Weak brakes deliver 65% on both paths. Late response adds 4 s per demand. Negative margin means overshoot.', 'fault length train lambda position']
  };
  function curves(id,p,k) {
    const d=(opts={},eb=false)=>r.distance({...p,...opts},k,eb);
    const base=d(), v=k/3.6;
    switch(id){
      case 3:return r.trains.map(train=>d({train}));
      case 4:return [base,d({approach:0,final:0}),d({approach:p.final})];
      case 5:return [base,d({},true),base-v*r.parameters(p,false).seconds];
      case 6:return [base+12*v,base+9*v,base+6*v,d({},true)];
      case 7:return [base,base+p.position,r.distance(p,k+p.bias)+p.position];
      case 8:return [k>75?620+r.distance(p,k,false,75,620):null,k>40?320+r.distance(p,k,false,40,320):null,base];
      case 9:return [d({delay:0,power:100}),d({power:100}),base];
      default:throw RangeError('Unknown experiment');
    }
  }
  const series={3:r.trains,4:['Two grades','Level','Final grade only'],5:['Service','Emergency','Service without delay'],
    6:['Permitted boundary','Warning','Service demand','Emergency demand'],7:['Nominal','Position only','Combined'],
    8:['75 km/h','40 km/h','Stop'],9:['Nominal','Delay only','Combined']};
  // Project boundaries are monotone in speed. Cap the inverse at the study ceiling.
  function invert(p,metres,index){
    let lo=0,hi=120;
    for(let i=0;i<40;i++){
      const mid=(lo+hi)/2;
      if(curves(6,p,mid)[index]<=metres) lo=mid;
      else hi=mid;
    }
    return lo;
  }
  return {cases,titles,curves,series,invert};
})();
if(typeof module!=='undefined') module.exports=Experiments;
