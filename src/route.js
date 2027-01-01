'use strict';
// All positions are metres BEFORE the final stop, decreasing in the travel direction.
const Route = (() => {
  const profile = typeof module === 'undefined' ? brakeProfile : require('./lambda').brakeProfile;
  const defaults = {speed:120, lambda:80, length:400, train:'Passenger P',
    approach:0, final:0, boundary:500, position:0, bias:0, delay:0, power:100, fault:'None'};
  const settings = {
    3:{length:700}, 4:{approach:10,final:-10}, 5:{lambda:60},
    6:{speed:100}, 7:{bias:2,position:30}, 8:{speed:90},
    9:{delay:3,power:75}, 10:{position:15}, 11:{fault:'Service failure',position:15}
  };
  const presets = id => ({...defaults,...settings[id]});
  const limits = {speed:[10,120],lambda:[50,160],length:[100,900],approach:[-10,10],
    final:[-10,10],boundary:[0,1500],position:[0,100],bias:[0,5],delay:[0,10],power:[50,100]};
  const trains = ['Passenger P','Freight P','Freight G'];
  const faults = ['None','Service failure','Stale sensor','Weak brakes','Late response'];
  function validate(p) {
    for(const [name,[lo,hi]] of Object.entries(limits))
      if(!Number.isFinite(p[name]) || p[name]<lo || p[name]>hi) throw RangeError(name+' outside study range');
    if(!trains.includes(p.train)||!faults.includes(p.fault)) throw RangeError('Unknown setting');
  }

  function parameters(p,emergency) {
    const b=profile(p.lambda,p.length,!emergency,125);
    const x=p.length/100;
    if(p.train==='Freight G') b.seconds=emergency?12+0.05*x*x:3+2.77*Math.max(4,x);
    if(p.train==='Freight P'&&!emergency) b.seconds=3+2.77*x;
    return b;
  }

  // Work backwards from target speed. Split at BOTH speed edges and the grade change.
  function distance(p,k=p.speed,emergency=false,target=0,offset=0) {
    validate(p);
    if(![k,target,offset].every(Number.isFinite)||k<0||k>125||target<0||offset<0)
      throw RangeError('Unsupported target or speed');
    if(k<=target) return 0;
    const b=parameters(p,emergency);
    let x=offset;
    for(const band of b.bands) {
      const low=Math.max(band.start,target);
      // For a speed allowance above 120 use the historical third band if applicable.
      let energy=(Math.min(k,band.end)**2-low**2)/25.92;
      while(energy>1e-10) {
        const near=x<p.boundary;
        const rate=band.rate*p.power/100+9.81*(near?p.final:p.approach)/1100;
        if(rate<=0) throw RangeError('Insufficient deceleration');
        if(near && energy>=rate*(p.boundary-x)) {
          energy-=rate*(p.boundary-x);
          x=p.boundary;
        } else {
          x+=energy/rate;
          energy=0;
        }
      }
    }
    const factor=target===0?1:(p.train==='Freight G'?1.16:1.20);
    return x-offset+k/3.6*(factor*b.seconds+p.delay);
  }

  function demand(previous,service,emergency,failed) {
    if(previous===2||emergency||((previous===1||service)&&failed)) return 2;
    return previous===1||service?1:0;
  }

  function simulate(p,dt=0.1) {
    validate(p);
    if(!Number.isFinite(dt)||dt<=0||dt>1) throw RangeError('Bad integration step');
    let v=p.speed/3.6, x=distance(p)+p.position+6*v+200;
    let state=0, ready=Infinity, applied=0, t=0;
    const log=[],events=[];
    const profiles=[null,parameters(p,false),parameters(p,true)];
    const stale=p.fault==='Stale sensor', failure=p.fault==='Service failure';
    while(v>1e-8 && t<300) {
      const speed=v*3.6;
      const old=state;
      const sb=x<=distance(p,speed)+p.position+6*v;
      const eb=x<=distance(p,speed,true);
      const invalid=stale && t>=2;
      const failed=failure && state===1 && t>=ready-1e-9;
      state=demand(state,sb,eb||invalid,failed);
      if(state!==old) {
        const reason=invalid?'Stale sensor':failed?'Service failure':state===2?'Emergency threshold':'Service threshold';
        events.push({t,x,speed,event:reason+' → '+(state===2?'EB':'SB')});
        ready=t+profiles[state].seconds+(p.fault==='Late response'?4:0);
      }
      if(state && applied!==state && t>=ready-1e-9) {
        applied=state;
        events.push({t,x,speed,event:state===1?'Service effective':'Emergency effective'});
      }
      log.push([t,speed,x,state,applied]);
      const band=applied && profiles[applied].bands.find(b=>speed<=b.end+1e-8);
      const a=applied?band.rate*(p.fault==='Weak brakes'?0.65:1)+9.81*(x<p.boundary?p.final:p.approach)/1100:0;
      const h=a>0?Math.min(dt,v/a):dt;
      x-=v*h-0.5*a*h*h;
      v=Math.max(0,v-a*h);
      t+=h;
    }
    if(v>1e-8) throw Error('Stop not reached within 300 s');
    log.push([t,0,x,state,applied]);
    events.push({t,x,speed:0,event:'Standstill'});
    return {log,events,margin:x};
  }
  return {presets,limits,trains,faults,validate,parameters,distance,demand,simulate};
})();
if(typeof module!=='undefined') module.exports=Route;
