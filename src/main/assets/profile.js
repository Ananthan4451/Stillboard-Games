'use strict';
const Progress = (() => {
  const fresh=()=>({level:1,pct:5,startingBonus:0,samples:0,games:0,wins:0,form:0.5,last:'Win to pass. You choose when to move up.'});
  const levelCeiling=level=>9+Math.floor((level-1)*.65);
  function migrate(p){
    if(p.level!==undefined)return;
    p.level=Math.ceil(p.pct/10);p.samples=0;
    p.startingBonus=Math.max(0,p.pct+4-levelCeiling(p.level));
  }
  function observe(p,quality){
    p.form=p.form*.8+quality*.2;
    p.samples=(p.samples+1)%6;
    if(p.samples!==0)return;
    const ceiling=Math.min(100,levelCeiling(p.level)+p.startingBonus);
    if(p.form>=.62 && p.pct<ceiling)p.pct++;
    else if(p.form<=.38 && p.pct>5)p.pct--;
  }
  function record(p,result){
    p.games++; if(result===1)p.wins++;
    p.last=result===1?'Level '+p.level+' passed.':'Retry level '+p.level+'.';
  }
  function advance(p,won){
    if(!won)return false;
    p.level++;
    p.last='Playing level '+p.level+'.';
    return true;
  }
  function reset(p){Object.assign(p,fresh(),{games:p.games,wins:p.wins});}
  return {fresh,migrate,observe,record,advance,reset};
})();
