"""Run with Python 3.10+ and Node.js 18+ from this directory."""
import csv, json, subprocess
from pathlib import Path
from math import isclose
# Exercise the actual JS calculation in the page, separately from the UI.
src = Path("index.html").read_text().split("function model(")[1].split("function draw()")[0]
js = "function model(" + src + """
let count=0, samples=[];
for(let g=-10;g<=10;g++)for(let k=10;k<=120;k++){
 let b=model(k,0,g),prev=b.f;
 for(let o=0;o<=120;o++){
  let p=model(k,o,g);
  if(!(Number.isFinite(p.f)&&p.first===b.first&&Math.abs(p.second+o-b.second)<1e-8&&
      p.f>=p.first&&p.f>=p.second&&(p.f===p.first||p.f===p.second)&&
      p.f<=prev+1e-8&&p.shift<=o+1e-8&&p.shift>=-1e-8))throw Error([k,o,g]);
  prev=p.f;count++;
  if([70,120].includes(k)&&[0,50,100,120].includes(o)&&[-10,0,10].includes(g))samples.push([k,g,o,p.first,p.second,p.f,p.shift]);
 }
}
console.log(JSON.stringify([count,samples]));
"""
count, samples=json.loads(subprocess.check_output(["node","-e",js]))
for k,g,o,a,b,f,shift in samples:
    v=k/3.6
    def distance(lo,hi,dc):
        return ((min(hi,k)/3.6)**2-(min(lo,k)/3.6)**2)/(2*(dc+9.81*g/1100))
    expected=sum(distance(lo,hi,dc) for lo,hi,dc in [(0,50,.9),(50,70,.9),(70,100,.6),(100,120,.6)])+9*v
    emergency=distance(0,120,1)+5*v-o
    if abs(expected-a)>1e-8 or abs(emergency+9*v-b)>1e-8: raise ValueError((k,g,o))
    if k==120 and o==120 and not isclose(f,{-10:1250.6518,0:1120.9019,10:1022.9186}[g],abs_tol=.0001):raise ValueError(f)
with open('examples.csv','w',newline='') as out:
    w=csv.writer(out)
    w.writerow(['speed_kmh','grade_per_mille','overlap_m','SBI1_m','SBI2_m','FLOI_m','shift_m'])
    for row in samples:w.writerow(row[:3]+[round(n,6) for n in row[3:]])
print(count,'combinations checked;',len(samples),'example rows written.')
# Check decimal steps on each default graph and exact switch points.
import math
source = "function model(" + src + """
let rows=[];
for(let i=0;i<=1200;i++){
 rows.push([70,i/10,0]);
 if(i>=100)rows.push([i/10,120,0]);
 if(i<=200)rows.push([70,120,i/10-10]);
}
for (let g of [-10,0,10]){
 const b=model(70,0,g);
 for(let offset of [-0.0001,0,0.0001])rows.push([70,b.base-b.first+offset,g]);
}
console.log(JSON.stringify(rows.map(([k,o,g])=>[k,o,g,model(k,o,g)])));
"""
rows=json.loads(subprocess.check_output(["node","-e",source]))
for k,o,g,q in rows:
    # Use km/h differences directly and sum independent band contributions.
    def metres(lo,hi,dc):
        return (min(hi,k)**2-min(lo,k)**2)/(25.92*(dc+9.81*g/1100))
    a=sum(metres(lo,hi,dc) for lo,hi,dc in [(0,50,.9),(50,70,.9),(70,100,.6),(100,120,.6)])+2.5*k
    b=metres(0,120,1)+14*k/3.6
    for key,expected_value in [('first',a),('second',b-o),('f',max(a,b-o)),('shift',min(o,max(0,b-a)))]:
        if not math.isclose(q[key],expected_value,rel_tol=0,abs_tol=1e-8):
            raise ValueError((key,k,o,g))
print(len(rows),'additional fractional sweep and crossover checks passed.')
