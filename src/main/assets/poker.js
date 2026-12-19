'use strict';
const Poker=(()=>{
  const categories=['High card','One pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush'];
  const rank=c=>2+c%13,suit=c=>Math.floor(c/13);
  const pack=()=>Array.from({length:52},(_,i)=>i);
  function shuffle(cards){
    for(let i=cards.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]];}
    return cards;
  }
  function straight(ranks){
    const set=new Set(ranks);if(set.has(14))set.add(1);
    for(let high=14;high>=5;high--)if([0,1,2,3,4].every(n=>set.has(high-n)))return high;
    return 0;
  }
  // Fixed-width base-15 scores compare the category first, then its kickers.
  function value(cards){
    const ranks=cards.map(rank).sort((a,b)=>b-a),groups=[...new Set(ranks)].map(r=>[r,ranks.filter(x=>x===r).length]).sort((a,b)=>b[1]-a[1]||b[0]-a[0]);
    const suited=[0,1,2,3].map(i=>cards.filter(c=>suit(c)===i).map(rank).sort((a,b)=>b-a)).find(rs=>rs.length>=5);
    const sf=suited && straight(suited),run=straight(ranks),[top,n]=groups[0],rest=ranks.filter(r=>r!==top);
    let order;
    if(sf)order=[8,sf];
    else if(n===4)order=[7,top,rest[0]];
    else if(n===3 && groups[1][1]>=2)order=[6,top,groups[1][0]];
    else if(suited)order=[5,...suited.slice(0,5)];
    else if(run)order=[4,run];
    else if(n===3)order=[3,top,...rest.slice(0,2)];
    else if(n===2 && groups[1][1]===2)order=[2,top,groups[1][0],rest.find(r=>r!==groups[1][0])];
    else if(n===2)order=[1,top,...rest.slice(0,3)];
    else order=[0,...ranks.slice(0,5)];
    let score=0;for(let i=0;i<6;i++)score=score*15+(order[i]||0);
    return score;
  }
  const category=v=>categories[Math.floor(v/15**5)];
  function pay(s,i,amount){s.stack[i]-=amount;s.bet[i]+=amount;s.pot+=amount;}
  function award(s,winner,reason,show){
    const pot=s.pot;
    if(winner===null){s.stack[0]+=Math.floor(pot/2);s.stack[1]+=Math.floor(pot/2);s.stack[1-s.dealer]+=pot%2;}
    else {s.stack[winner]+=pot;if(winner===0)s.handsWon++;}
    s.note=reason+' '+(winner===null?'Split pot: '+pot+'.':(winner===0?'You take ':'Computer takes ')+pot+' chips.');
    s.pot=0;s.done=true;s.show=show;
  }
  function showdown(s){
    while(s.board.length<5)s.board.push(s.deck.pop());
    const [a,b]=s.hole.map(h=>value([...h,...s.board]));
    award(s,a===b?null:a>b?0:1,`Showdown: ${category(a)} vs ${category(b)}.`,true);
  }
  function deal(s){
    if(s.stack.includes(0))throw Error('Match has ended');
    s.hand++;s.dealer=1-s.dealer;s.turn=s.dealer;s.deck=shuffle(pack());
    s.hole=[[s.deck.pop(),s.deck.pop()],[s.deck.pop(),s.deck.pop()]];
    Object.assign(s,{board:[],bet:[0,0],pot:0,bets:1,acted:false,done:false,show:false,note:'Blinds posted.'});
    const cap=Math.min(...s.stack);
    pay(s,s.dealer,Math.min(5,cap));pay(s,1-s.dealer,Math.min(10,cap));
    if(s.bet[0]===s.bet[1] && s.stack.includes(0))showdown(s);
  }
  function start(){
    const s={stack:[200,200],dealer:1,hand:0,handsWon:0,decisions:0,raises:0};deal(s);return s;
  }
  function choices(s){
    if(s.done)return [];
    const i=s.turn,j=1-i,call=s.bet[j]-s.bet[i],unit=s.board.length>=4?20:10;
    const out=call?[{id:'fold',cost:0,text:'Fold'},{id:'call',cost:call,text:'Call '+call}]:[{id:'check',cost:0,text:'Check'}];
    const extra=Math.min(unit,s.stack[i]-call,s.stack[j]);
    if(extra>0 && s.bets<4)out.push({id:'raise',cost:call+extra,text:s.bet[j]?'Raise to '+(s.bet[j]+extra):'Bet '+extra});
    return out;
  }
  function act(s,id){
    const a=choices(s).find(x=>x.id===id);if(!a)throw Error('Illegal poker action');
    const i=s.turn,j=1-i;
    if(i===0){s.decisions++;if(id==='raise')s.raises++;}
    if(id==='fold'){award(s,j,i===0?'You folded.':'Computer folded.',false);return;}
    pay(s,i,a.cost);s.note=(i===0?'You: ':'Computer: ')+a.text+'.';s.turn=j;
    if(id==='raise'){s.bets++;s.acted=true;return;}
    if(s.bet[0]===s.bet[1] && (s.acted || s.stack.includes(0))){
      if(s.board.length===5 || s.stack.includes(0)){showdown(s);return;}
      const count=s.board.length?1:3;for(let n=0;n<count;n++)s.board.push(s.deck.pop());
      s.bet=[0,0];s.acted=false;s.bets=0;s.turn=1-s.dealer;
    }else s.acted=true;
  }
  function equity(hole,board,trials){
    const unknown=pack().filter(c=>!hole.includes(c) && !board.includes(c));
    let wins=0;
    for(let n=0;n<trials;n++){
      const d=shuffle(unknown.slice()),opp=[d.pop(),d.pop()],community=board.slice();
      while(community.length<5)community.push(d.pop());
      const a=value([...hole,...community]),b=value([...opp,...community]);wins+=a>b?1:a===b?.5:0;
    }
    return wins/trials;
  }
  // A rough decision signal from the acting player's perspective, not the eventual deal.
  function decisionQuality(hole,board,actions,pot,id){
    const chance=equity(hole,board,32);
    const call=actions.find(a=>a.id==='call')?.cost || 0;
    const margin=chance-call/(pot+call);
    if(id==='fold')return Math.max(0,Math.min(1,.7-margin*1.6));
    if(id==='raise')return Math.min(1,.25+chance);
    if(id==='check')return chance>.8?.55:.7;
    return Math.max(0,Math.min(1,.6+margin));
  }
  // Only public information and the computer's own cards enter its decision.
  function choose(hole,board,actions,pot,aggression,pct){
    const strength=equity(hole,board,8+Math.round(pct*.65))+(Math.random()-.5)*.55*(1-pct/100);
    const has=id=>actions.find(a=>a.id===id),call=has('call');
    if(has('raise') && (strength>.74-aggression*.1*pct/100 || Math.random()<.05*pct/100))return 'raise';
    if(call && strength<call.cost/(pot+call.cost)+.08)return 'fold';
    return call?'call':'check';
  }
  return {start,deal,choices,act,choose,decisionQuality,value,category};
})();
