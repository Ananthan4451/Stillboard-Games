'use strict';
const Progress = (() => {
  const fresh=()=>({pct:5,games:0,wins:0,form:0.5,last:'Win to pass. You choose when to move up.'});
  const level=p=>Math.ceil(p/10);
  function record(p,result,quality){
    p.games++; if(result===1)p.wins++;
    p.form=p.form*0.68+(0.55*result+0.45*quality)*0.32;
    p.last=result===1?'Level '+level(p.pct)+' passed.':'Retry level '+level(p.pct)+'. Your difficulty stays the same.';
  }
  function advance(p,won){
    if(!won || level(p.pct)>=10)return false;
    const base=level(p.pct)*10;
    p.pct=base+1+Math.round((base===90?9:4)*p.form);
    p.last='Playing level '+level(p.pct)+'.';
    return true;
  }
  function reset(p){Object.assign(p,fresh(),{games:p.games,wins:p.wins});}
  return {fresh,level,record,advance,reset};
})();
