const test = require('node:test');
const assert = require('node:assert/strict');
const {evaluateTrain} = require('../src/lambda');
const close = (a,b,tolerance=1e-8) => assert.ok(Math.abs(a-b)<tolerance, a+' vs '+b);
const run = (lambda=80,length=400,speed=120) => evaluateTrain(500,5*lambda,length,speed);

test('L01 • braked weight ratio and service cap',()=>{
  const p=run(150);
  close(p.percent,150);
  close(p.service.input,135);
  close(p.emergency.input,150);
  close(p.service.total, (120/3.6)**2/(2*1.0885)+10.6*120/3.6);
  close(p.emergency.total, (120/3.6)**2/(2*1.201)+5.02*120/3.6);
});
test('L02 • equivalent time and the 400 m floor',()=>{
  close(run(80,200).emergency.seconds,5.02);
  close(run(80,200).service.seconds,6.4);
  close(run().service.seconds,10.6);
  close(run(80,700).service.total-run().service.total,260);
  close(run(80,700).emergency.total-run().emergency.total,187);
});
test('L03 • integrate across both boundaries',()=>{
  const a=run(60).service;
  const limit=97.19605550604548;
  const reference=(limit**2/.526+(10000-limit**2)/.43302+4400/.481024)/25.92;
  close(a.distance,reference);
  for(const v of [limit,100]) {
    close(run(60,400,v-1e-7).service.total,run(60,400,v+1e-7).service.total,1e-5);
  }
});
test('L04 • check 1201 speeds per profile for continuous growth and zero origin',()=>{
  for(const lambda of [50,60,80,100,135,150,160]) {
    let previous=run(lambda,400,0);
    for(const path of ['service','emergency']) close(previous[path].total,0);
    for(let i=1;i<=1200;i++) {
      const next=run(lambda,400,i/10);
      for(const path of ['service','emergency']) assert.ok(next[path].total>previous[path].total);
      previous=next;
    }
  }
});
test('L05 • reject invalid or unsupported data',()=>{
  for(const args of [[0,400,400,120],[500,249,400,120],[500,801,400,120],
    [500,400,901,120],[500,400,99,120],[500,400,400,121],[500,400,400,-1],[500,NaN,400,120]])
    assert.throws(()=>evaluateTrain(...args),RangeError);
});
