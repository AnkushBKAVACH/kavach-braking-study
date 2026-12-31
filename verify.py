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
  if([70,120].includes(k)&&[0,100].includes(o)&&[-10,0,10].includes(g))samples.push([k,g,o,p.first,p.second,p.f,p.shift]);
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
    if k==120 and o==100 and not isclose(f,{-10:1250.6518,0:1120.9019,10:1022.9186}[g],abs_tol=.0001):raise ValueError(f)
with open('examples.csv','w',newline='') as out:
    w=csv.writer(out)
    w.writerow(['speed_kmh','grade_per_mille','overlap_m','SBI1_m','SBI2_m','FLOI_m','shift_m'])
    for row in samples:w.writerow(row[:3]+[round(n,6) for n in row[3:]])
print(count,'combinations checked;',len(samples),'example rows written.')
