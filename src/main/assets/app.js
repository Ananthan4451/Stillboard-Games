'use strict';
const app=document.querySelector('#app'), dialog=document.querySelector('#dialog'), modal=document.querySelector('#modal');
const labels={chess:'Chess',carrom:'Carrom',poker:'Poker'}, glyph={p:'♟',r:'♜',n:'♞',b:'♝',q:'♛',k:'♚'}, names={p:'pawn',r:'rook',n:'knight',b:'bishop',q:'queen',k:'king'};
const blank=()=>({profile:{chess:Progress.fresh(),carrom:Progress.fresh()},games:{}});
const data=JSON.parse(localStorage.getItem('stillboard.v1')||'null')||blank();
const save=()=>localStorage.setItem('stillboard.v1',JSON.stringify(data));
if(!data.profile.poker)data.profile.poker=Progress.fresh();
for(const p of Object.values(data.profile))Progress.migrate(p);
save();
let page='home',timer=0,frame=0,sel=-1,legal=[],moving=false,activeShot=null,angle=-Math.PI/2,pos=50,power=78;
const g=()=>data.games[page], profile=()=>data.profile[page];
const button=(id,text,cl='secondary')=>`<button id="${id}" class="${cl}">${text}</button>`;
const on=(id,fn)=>document.getElementById(id).onclick=fn;
function popup(title,text,actions){
  modal.innerHTML=`<h2>${title}</h2><p>${text}</p><div class="actions">${actions.map(([label],i)=>button('action'+i,label,i?'secondary':'primary')).join('')}</div>`;
  actions.forEach(([,fn],i)=>on('action'+i,()=>{dialog.close();if(fn)fn();}));
  dialog.showModal();
}
function go(next){
  clearTimeout(timer); cancelAnimationFrame(frame); moving=false; activeShot=null;
  // Only settled turns are committed; leaving mid-shot restores its starting board.
  if(page==='carrom') data.games.carrom=JSON.parse(localStorage.getItem('stillboard.v1')).games.carrom;
  page=next; sel=-1; window.scrollTo(0,0);
  if(page==='home') home(); else if(page==='profile') showProfile(); else openGame();
}
window.tableBack=()=>{if(dialog.open){dialog.close();return true;}if(page!=='home'){go('home');return true;}return false;};
function home(){
  app.innerHTML=`<header><div class="brand"><i>◆</i>Stillboard</div>${button('profile','Profile')}</header>
  <div class="intro"><small>Personal games club</small><h1>Your table is ready.</h1><p>Three quiet games. One opponent at each table.</p></div>
  <div class="section between"><small>Choose a table</small><small>01 / 03</small></div>
  ${Object.keys(labels).map((id,i)=>`<button class="card ${id}Card" id="${id}"><span><span class="tag">Table 0${i+1} · Level ${data.profile[id].level}</span><strong>${labels[id]}</strong><span class="cta">${data.games[id] && !data.games[id].result?'Resume':'Open'} table →</span></span><span aria-hidden="true" class="art ${id}">${['♞','◉','♠'][i]}</span></button>`).join('')}
  <div class="panel"><small>Club notes</small><h3>At your own pace.</h3><p>Win to pass your level. Move up when you want, or stay for another game.</p></div><small>Offline · Solo play · Always silent</small>`;
  for(const id of ['profile',...Object.keys(labels)])on(id,()=>go(id));
}
function tableHeader(){return `<header>${button('back','← Tables','plain')}<div class="brand">Stillboard</div></header>`;}
function showProfile(){
  app.innerHTML=tableHeader()+`<div class="intro"><small>Private · on this device</small><h1>Your profile</h1><p>Each game learns separately from your recent results and play.</p></div>`+
  Object.entries(labels).map(([id,label])=>{const p=data.profile[id];return `<section class="panel"><div class="between"><h2>${label}</h2><span class="pill">Level ${p.level}</span></div><div class="stats"><div><b>${p.pct}%</b><span>Complexity</span></div><div><b>${p.games}</b><span>Completed</span></div><div><b>${p.wins}</b><span>Won</span></div></div><progress max="100" value="${p.pct}"></progress><p>${p.last}</p></section>`;}).join('')+
  `<p class="note">Levels never end. Win and choose Next level to climb; a loss or draw keeps your level. Complexity adapts during play, at most one percentage point every six chess moves, carrom shots or poker decisions.</p>`;
  on('back',()=>go('home'));
}
function chessSetup(){
  app.innerHTML=tableHeader()+`<section class="intro"><small>Chess · Level ${profile().level}</small><h1>Choose your side.</h1><p>White moves first. Your pieces will be closest to you.</p></section><div class="actions">${button('white','Play as White','primary')}${button('black','Play as Black')}</div>`;
  on('back',()=>go('home'));
  for(const side of ['white','black'])on(side,()=>{
    const state=Chess.start();
    data.games.chess={state,humanWhite:side==='white',history:[Chess.key(state)],last:[]};
    save();openGame();
  });
}
function openGame(){
  if(!g()){
    if(page==='chess'){chessSetup();return;}
    data.games[page]={state:page==='poker'?Poker.start():Carrom.start()};save();
  }
  app.innerHTML=tableHeader()+`<div class="titlebar"><div><small>Solo table / 0${Object.keys(labels).indexOf(page)+1}</small><h1>${labels[page]}</h1></div><span class="pill">${badge()}</span></div><div id="status" role="status" class="status"></div><div id="outcome" class="actions"></div><div id="play"></div><div id="hint" class="hint"></div><div class="actions">${button('help',page==='poker'?'Learning guide':'How to play')}${button('restart','Restart')}</div>`;
  on('back',()=>go('home'));on('help',()=>popup('How to play',page==='chess'?`You play ${g().humanWhite===false?'Black':'White'}. Tap a piece, then a marked square. Checkmate the opposing king to win. Castling, en passant and promotion are supported.`:'You play ivory. Slide to position the striker, touch the board to aim, set power and shoot. Pocket your colour to shoot again. Once your colour is clear, pocket the queen on a later shot to win. An early queen returns; sinking the striker passes the turn.',[['Got it']]));
  on('restart',()=>popup('Restart this table?','Your level and completed-game count will not change.',[['Keep playing'],['Restart',newRound]]));
  outcome();
  if(page==='chess')drawChess();else if(page==='carrom')initCarrom();else {on('help',pokerGuide);drawPoker();}
}
function pokerGuide(){
  popup('Poker learning guide','Heads-up Texas Hold’em · play chips only.',[['Back to table']]);
  modal.querySelector('.actions').insertAdjacentHTML('beforebegin',`<div class="lessons">
    <details open><summary>1 · Play a hand</summary><p>You each start with 200 chips. The dealer posts 5 and the other player posts 10. The dealer acts first before the flop, then the other player goes first. The button switches each hand.</p>
    <p>You get two private cards. Three shared cards appear on the flop, one on the turn and one on the river. After the last betting round, the best five cards from your seven win. You can use both, one or neither of your private cards.</p></details>
    <details><summary>2 · Choose an action</summary><p><b>Check:</b> stay in for free. <b>Call:</b> match the bet. <b>Fold:</b> give up this pot, not the match. <b>Bet or raise:</b> add chips and make the other player respond.</p>
    <p>For example, after posting 5 against a blind of 10, “Call 5” adds five chips; “Raise to 20” adds fifteen. Bets go up in steps of 10 before and on the flop, then 20 on the turn and river. Each round allows one bet and three raises (the big blind counts as a bet).</p>
    <p>Neither player can wager more than the other can match. When an all-in is matched, the remaining cards are dealt automatically.</p></details>
    <details><summary>3 · Hand rankings and examples</summary><p>Strongest first. Suits are equal; matching hands compare card ranks, then remaining high cards (kickers). Identical best fives split the pot.</p>
    <ol><li>Straight flush · 5–6–7–8–9, all hearts. A royal flush is 10–J–Q–K–A of one suit.</li><li>Four of a kind · four kings</li><li>Full house · three jacks and two sixes</li><li>Flush · five diamonds, not in sequence</li><li>Straight · five consecutive ranks. Ace can be high or low (A–2–3–4–5).</li><li>Three of a kind · three nines</li><li>Two pair · two kings and two fours</li><li>One pair · two queens</li><li>High card · none of the above</li></ol></details>
    <details><summary>4 · Win a level</summary><p>Win all 400 play chips to pass. Losing a hand never changes your level. Start by checking when it is free and comparing a call’s cost with the pot. The computer cannot see your cards.</p></details></div>`);
}
function pokerCards(cards){
  return `<div class="poker-cards">${cards.map(c=>{
    if(c===null)return '<span class="playing-card back" aria-label="Hidden card">◆</span>';
    const rank=['2','3','4','5','6','7','8','9','10','J','Q','K','A'][c%13],suit=Math.floor(c/13);
    return `<span class="playing-card ${suit===1||suit===2?'red':''}" aria-label="${rank} of ${['clubs','diamonds','hearts','spades'][suit]}">${rank}${['♣','♦','♥','♠'][suit]}</span>`;
  }).join('')}</div>`;
}
function drawPoker(){
  const game=g(),s=game.state,actions=Poker.choices(s);
  const complete=s.done && s.stack.includes(0);
  if(complete && !game.result)finish(s.stack[0]?'You win the match':'Computer wins the match');
  document.querySelector('#status').textContent=game.result || (s.done?'Hand complete':s.turn?'Computer thinking…':'Your turn')+' · Hand '+s.hand;
  document.querySelector('#hint').textContent=game.result?profile().last:s.note;
  document.querySelector('#play').innerHTML=`<section class="panel felt"><small>Computer · ${s.stack[1]} chips${s.dealer?' · Dealer':''}</small>${pokerCards(s.show?s.hole[1]:[null,null])}
    <div class="community"><div class="between"><small>${['Pre-flop','','','Flop','Turn','River'][s.board.length]}</small><b>Pot ${s.pot}</b></div>${s.board.length?pokerCards(s.board):'<p>Shared cards appear after the first betting round.</p>'}</div>
    <small>You · ${s.stack[0]} chips${s.dealer?'':' · Dealer'}</small>${pokerCards(s.hole[0])}</section>
    ${complete?`<p>${s.note}</p>`:''}<div class="actions">${s.done?(complete?'':button('deal','Deal next hand','primary')):s.turn?'':actions.map(a=>button(a.id,a.text,a.id==='call'||a.id==='check'?'primary':'secondary')).join('')}</div>`;
  function apply(id){
    if(s.turn===0)observe(Poker.decisionQuality(s.hole[0],s.board,actions,s.pot,id));
    Poker.act(s,id);
    save();drawPoker();
  }
  if(s.done){if(!complete)on('deal',()=>{Poker.deal(s);save();drawPoker();});}
  else if(!s.turn){for(const a of actions)on(a.id,()=>apply(a.id));}
  else {clearTimeout(timer);timer=setTimeout(()=>apply(Poker.choose(s.hole[1],s.board,actions,s.pot,s.raises/Math.max(1,s.decisions),profile().pct)),480);}
}
function newRound(){
  clearTimeout(timer);cancelAnimationFrame(frame);moving=false;activeShot=null;
  delete data.games[page];sel=-1;save();openGame();window.scrollTo(0,0);
}
function outcome(){
  const result=g().result;
  document.querySelector('#restart').hidden=!!result;
  if(!result)return;
  const won=result.startsWith('You win'),level=profile().level;
  const next=won;
  document.querySelector('#outcome').innerHTML=(next?button('advance','Next: level '+(level+1),'primary'):'')+
    button('replay',won?'Play again':'Retry level '+level,next?'secondary':'primary')+button('reset','Reset level');
  if(next)on('advance',()=>{if(Progress.advance(profile(),won))newRound();});
  on('replay',newRound);
  on('reset',()=>popup('Return to level 1?',`Only ${labels[page]} will reset. Your wins and completed games stay in your profile.`,[['Cancel'],['Reset level',()=>{Progress.reset(profile());newRound();}]]));
}
function badge(){return `Lv ${profile().level} · ${profile().pct}%`;}
function observe(quality){
  Progress.observe(profile(),quality);
  document.querySelector('.titlebar .pill').textContent=badge();
}
function finish(result){
  g().result=result;
  Progress.record(profile(),result.startsWith('You win')?1:result.startsWith('Draw')?0.5:0);
  save();
  outcome();
}
const square=i=>'abcdefgh'[i%8]+(8-(i>>3));
function drawChess(){
  const game=g(),s=game.state,humanWhite=game.humanWhite!==false,yourTurn=s.w===humanWhite;
  legal=game.result?[]:Chess.moves(s);
  document.querySelector('#status').textContent=game.result || `${yourTurn?'Your turn · '+(humanWhite?'White':'Black'):'Computer thinking…'}${Chess.check(s)?' · Check':''}`;
  document.querySelector('#hint').textContent=game.result?profile().last:sel<0?'Tap a piece to see its legal moves.':'Tap a marked square to move.';
  const target=new Set(legal.filter(m=>m[0]===sel).map(m=>m[1]));
  document.querySelector('#play').innerHTML=`<div class="board">${s.b.map((_,cell)=>{
    const i=humanWhite?cell:63-cell,p=s.b[i];
    const w=p!=='.' && p===p.toUpperCase(),k=p.toLowerCase(),coord=(cell%8===0?8-(i>>3):'')+(cell>=56?'abcdefgh'[i%8]:'');
    return `<button aria-label="${square(i)} ${p==='.'?'empty':(w?'white ':'black ')+names[k]}" data-i="${i}" class="sq ${(i%8+(i>>3))%2?'dark':''} ${w?'white':''} ${game.last.includes(i)?'last':''} ${sel===i?'selected':''} ${target.has(i)?'legal '+(p!=='.'?'capture':''):''}"><span>${glyph[k]||''}</span><span class="coord">${coord}</span></button>`;}).join('')}</div>`;
  document.querySelector('.board').onclick=e=>{
    const btn=e.target.closest('button'); if(!btn || !yourTurn || game.result)return;
    const i=+btn.dataset.i,opts=legal.filter(m=>m[0]===sel && m[1]===i);
    if(opts.length>1)popup('Promote your pawn','Choose your new piece.',opts.map(m=>[names[m[2]],()=>commitChess(m)]));
    else if(opts.length)commitChess(opts[0]);else {sel=sel===i || !legal.some(m=>m[0]===i)?-1:i;drawChess();}
  };
  if(!yourTurn && !game.result){clearTimeout(timer);timer=setTimeout(()=>commitChess(Chess.choose(s,profile().pct)),360);}
}
function commitChess(m){
  const game=g(),s=game.state;
  if(s.w===(game.humanWhite!==false)){
    const ranks=Chess.ranked(s,2),chosen=ranks.find(r=>r.m.join()===m.join());
    observe(Math.max(0,1-(ranks[0].v-chosen.v)/220));
  }
  game.state=Chess.play(s,m);game.last=m.slice(0,2);sel=-1;
  game.history.push(Chess.key(game.state));
  const result=Chess.end(game.state,game.history,game.humanWhite!==false);
  if(result)finish(result);else save();
  drawChess();
}
function initCarrom(){
  pos=50;angle=-Math.PI/2;power=78;
  document.querySelector('#play').innerHTML=`<canvas id="carromBoard" aria-label="Carrom board, touch to aim"></canvas><div class="controls"><label class="control">Position<input id="position" type="range" min="19" max="81" value="50"></label><label class="control">Power<input id="power" type="range" min="1" max="100" value="78"><output id="force">78%</output></label>${button('shoot','Shoot striker','primary')}</div>`;
  const canvas=document.querySelector('canvas');
  document.querySelector('#position').oninput=e=>{pos=+e.target.value;paint();};
  document.querySelector('#power').oninput=e=>{power=+e.target.value;document.querySelector('#force').value=power+'%';};
  const touch=e=>{
    if(moving || !g().state.player || g().result)return;
    const str=Carrom.striker(g().state,pos),r=canvas.getBoundingClientRect();
    if(str)angle=Math.atan2((e.clientY-r.top)*100/r.height-str.y,(e.clientX-r.left)*100/r.width-str.x);
    paint();
  };
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);touch(e);};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))touch(e);};
  on('shoot',()=>{if(!moving && g().state.player && !g().result){const str=Carrom.striker(g().state,pos);if(str)fire(str,angle,power);}});
  carromTurn();
}
function carromTurn(){
  const s=g().state;
  const remain=c=>s.pieces.filter(d=>d.c===c).length;
  document.querySelector('#status').textContent=g().result || `${s.player?'Your turn':'Computer turn'} · Ivory ${remain('w')} / Black ${remain('b')}`;
  document.querySelector('#hint').textContent=g().result?profile().last:s.note+' '+(s.player?(remain('w')?'Touch the board to aim.':'Aim for the queen.'):'');
  for(const id of ['shoot','position','power'])document.getElementById(id).disabled=!s.player || !!g().result;
  paint();
  if(!s.player && !g().result)timer=setTimeout(()=>{const a=Carrom.aim(s,profile().pct);if(a)fire(a.str,a.angle,a.power);},350);
}
function fire(str,a,p){
  const s=g().state;moving=true;activeShot=Carrom.launch(s,str,a,p);
  for(const id of ['shoot','position','power'])document.getElementById(id).disabled=true;
  document.querySelector('#hint').textContent='Discs in motion…';
  let prev=performance.now(),carry=0;
  function tick(now){
    carry+=2*Math.min((now-prev)/1000,0.065);prev=now;
    let active=true;
    while(carry>=1/120 && active){active=Carrom.step(s,activeShot,1/120);carry-=1/120;}
    if(active){paint();frame=requestAnimationFrame(tick);}else{
      moving=false;const player=s.player,hits=s.hits,pots=s.pots;
      const result=Carrom.settle(s,activeShot);activeShot=null;
      if(player)observe(result || s.pots>pots?1:s.hits>hits?.65:0);
      if(result)finish(result);else save();
      carromTurn();
    }
  }
  frame=requestAnimationFrame(tick);
}
function paint(){
  const cv=document.querySelector('canvas');if(!cv)return;
  const size=Math.max(100,Math.round(cv.clientWidth*devicePixelRatio));
  if(cv.width!==size || cv.height!==size){cv.width=size;cv.height=size;}
  const c=cv.getContext('2d'),s=g().state;c.setTransform(size/100,0,0,size/100,0,0);
  function circle(x,y,r,fill,stroke,width=.35){
    c.beginPath();c.arc(x,y,r,0,2*Math.PI);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke();}
  }
  c.fillStyle='#594634';c.fillRect(0,0,100,100);c.fillStyle='#39352d';c.fillRect(2,2,96,96);
  for(let n=0;n<4;n++){c.save();c.translate(50,50);c.rotate(n*Math.PI/2);
    c.strokeStyle='#9e704e';c.lineWidth=.38;c.strokeRect(-31,27.7,62,4.6);
    for(const x of [-31,31])circle(x,30,2.4,'#a85e49','#764e36');c.restore();}
  circle(50,50,12,null,'#a1784e');circle(50,50,10.8,null,'#ad845c');circle(50,50,3,'#b28254');
  for(const [x,y] of Carrom.holes)circle(x,y,4.4,'#342c24','#bd9c6c',.7);
  const str=!moving && !g().result?Carrom.striker(s,s.player?pos:50):null;
  if(str && s.player){
    c.beginPath();c.moveTo(str.x,str.y);c.lineTo(str.x+Math.cos(angle)*36,str.y+Math.sin(angle)*36);
    c.strokeStyle='#b9e8c1';c.lineWidth=.6;c.setLineDash([1.5,1.3]);c.stroke();c.setLineDash([]);
  }
  for(const d of str?[...s.pieces,str]:s.pieces){
    const fill={w:'#fff4d3',b:'#131914',q:'#d16c5d',s:'#60937d'}[d.c];
    circle(d.x+.2,d.y+.5,d.r,'#28251f');circle(d.x,d.y,d.r,fill,'#b9a784');circle(d.x,d.y,d.r*.65,null,d.c==='b'?'#869283':'#b59a6b',.26);
  }
}
window.addEventListener('resize',()=>{if(page==='carrom')paint();});
home();
