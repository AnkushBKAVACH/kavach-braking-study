const test=require('node:test');
const assert=require('node:assert/strict');
const r=require('../src/route'), e=require('../src/experiments'), l=require('../src/lambda');
const close=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);
test('C03 • length floors and freight positions',()=>{
  const p={...r.presets(3),length:200};
  const v=e.curves(3,p,72);
  close(v[2]-v[1],20*2.77*2);
  close(r.parameters({...p,train:'Freight G'},true).seconds,12.2);
  close(r.parameters({...p,train:'Freight P'},true).seconds,5.02);
});
test('C04 • exact grade split inside a band',()=>{
  const p={...r.presets(4),speed:72,boundary:80};
  const g=9.81/110;
  close(r.distance(p),80+(200-80*(.676-g))/(.676+g)+212);
  close(r.distance({...p,boundary:0}),200/(.676+g)+212);
  close(r.distance({...p,boundary:1500}),200/(.676-g)+212);
});
test('C05 • compare backwards solver to forward band sum',()=>{
  for(const lambda of [50,60,80,135,150,160]) for(let k=0;k<=120;k++){
    const p={...r.presets(5),lambda};
    const q=l.evaluateTrain(500,5*lambda,400,k);
    close(r.distance(p,k),q.service.total);
    close(r.distance(p,k,true),q.emergency.total);
  }
});
test('C06 • separation and inversion of project thresholds',()=>{
  const p=r.presets(6);
  const [a,b,c,d]=e.curves(6,p,72);
  close(a-b,60);close(b-c,60);assert.ok(c>d);
  close(e.invert(p,a,0),72);
  close(e.invert(p,0,0),0);
});
test('C07 • allowance across 120 km/h',()=>{
  const [a,b,c]=e.curves(7,r.presets(7),120);
  close(b-a,30);
  const rate=5.58e-8*80**3-6.76e-6*80**2+.00581*80+.0479;
  close(c-b,(122**2-120**2)/25.92/rate+2/3.6*10.6);
});
test('C08 • no braking at target speed and change of governing restriction',()=>{
  const p=r.presets(8);
  assert.deepEqual(e.curves(8,p,40).slice(0,2),[null,null]);
  for(const [lambda,index] of [[80,0],[50,1]]){
    const list=e.curves(8,{...p,lambda},90);
    assert.equal(list.indexOf(Math.max(...list)),index);
  }
});
test('C09 • delay is independent of rate reduction',()=>{
  const [a,b,c]=e.curves(9,r.presets(9),120);
  close(b-a,100);close(c-b,(a-10.6*120/3.6)/3);
});
test('C10 • feedback trajectory and sample sensitivity',()=>{
  const p=r.presets(10);
  for(const h of [.1,.05,.01]){
    const q=r.simulate(p,h);
    assert.equal(q.log.at(-1)[1],0);
    close(q.margin,215,8);
    for(let i=1;i<q.log.length;i++){
      const a=q.log[i-1],b=q.log[i];
      assert.ok(b[0]>a[0]&&b[1]<=a[1]&&b[2]<=a[2]&&b[3]>=a[3]);
    }
  }
});
test('C11 • exercise each injected failure',()=>{
  const simulate=fault=>r.simulate({...r.presets(11),fault});
  assert.match(simulate('Service failure').events[1].event,/Service failure/);
  assert.match(simulate('Stale sensor').events[0].event,/Stale/);
  for(const fault of ['Weak brakes','Late response']) assert.ok(simulate(fault).margin<0);
});
test('C12 • invalid data rejected and all plot samples finite or inactive',()=>{
  for(const opt of [{power:0},{lambda:NaN},{train:'invalid'},{boundary:-1}])
    assert.throws(()=>r.distance({...r.presets(3),...opt}),RangeError);
  for(let i=3;i<=9;i++) for(let j=100;j<=1200;j++)
    assert.ok(e.curves(i,r.presets(i),j/10).every(v=>v===null||Number.isFinite(v)));
});
test('C13 • independent benchmark values for MATLAB',()=>{
  for(const [length,s,b] of [[400,1180.0413157313,994.0413157313],[700,1440.0413157313,1181.0413157313]]){
    const p={...r.presets(3),length};close(r.distance(p),s);close(r.distance(p,120,true),b);
  }
});
test('C14 • 24 transitions, dominance and latch invariants',()=>{
  for(const prior of [0,1,2]) for(const sb of [false,true])
    for(const eb of [false,true]) for(const failed of [false,true]){
      const state=r.demand(prior,sb,eb,failed);
      assert.ok(state>=prior&&state<=2);
      assert.equal(state===2,prior===2||eb||((prior===1||sb)&&failed));
      assert.equal(state===0,prior===0&&!sb&&!eb);
    }
});
