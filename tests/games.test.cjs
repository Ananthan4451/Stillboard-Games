const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
function load(file, name) {
  const source = fs.readFileSync(path.join(__dirname, '..', 'src', 'main', 'assets', file + '.js'), 'utf8');
  return Function(source + ';return ' + name)();
}
const chess = load('chess', 'Chess'), carrom = load('carrom', 'Carrom'), progress = load('profile', 'Progress');
const poker = load('poker','Poker');

test('poker selects the best five, compares kickers and recognises board ties',()=>{
  const score=text=>poker.value(text.split(' ').map(c=>'cdhs'.indexOf(c[1])*13+'23456789TJQKA'.indexOf(c[0])));
  const wheel=score('As 2h 3d 4s 5h Qs Jh');
  assert.equal(poker.category(wheel),'Straight');
  assert.ok(score('2s 3h 4d 5s 6h Qs Jh')>wheel);
  assert.equal(poker.category(score('Ac Ad Ah Kc Kd Kh 2h')),'Full house');
  assert.ok(score('Ac Ad Kh Js 9h 4d 2s')>score('Ac Ad Kh Js 8h 4d 2s'));
  assert.equal(score('Th Jh Qh Kh Ah 2s 3c'),score('Th Jh Qh Kh Ah 5c 9s'));
});

test('blind option, alternating dealer, capped betting and chip conservation',()=>{
  const s=poker.start();
  assert.equal(new Set([...s.deck,...s.hole.flat()]).size,52);
  assert.deepEqual(s.stack,[195,190]);
  poker.act(s,'call');assert.equal(s.board.length,0);assert.equal(s.turn,1);
  poker.act(s,'check');assert.equal(s.board.length,3);assert.equal(s.turn,1);
  for(let i=0;i<4;i++)poker.act(s,'raise');
  assert.deepEqual(poker.choices(s).map(a=>a.id),['fold','call']);
  poker.act(s,'call');assert.equal(s.board.length,4);
  while(!s.done)poker.act(s,'check');
  assert.equal(s.show,true);assert.equal(s.stack[0]+s.stack[1],400);
  poker.deal(s);assert.equal(s.turn,1);poker.act(s,'fold');assert.equal(s.show,false);
  assert.equal(s.stack[0]+s.stack[1],400);
});

test('short-stack blind and matched all-in run out the board without a side pot',()=>{
  const s=poker.start();
  s.stack=[393,7];s.dealer=0;poker.deal(s);
  assert.equal(poker.choices(s).find(a=>a.id==='call').cost,2);
  poker.act(s,'call');
  assert.equal(s.board.length,5);assert.equal(s.done,true);
  assert.equal(s.stack[0]+s.stack[1],400);
  s.stack=[1,399];poker.deal(s);
  assert.equal(s.done,true);assert.equal(s.stack[0]+s.stack[1],400);
});

test('opening move tree and checkmate', () => {
  function count(s, depth) {
    return depth === 0 ? 1 : chess.moves(s).reduce((n,m) => n + count(chess.play(s,m), depth-1), 0);
  }
  let s = chess.start();
  assert.equal(count(s, 3), 8902);
  for (const [i,t] of [[53,45],[12,28],[54,38],[3,39]]) {
    s = chess.play(s, chess.moves(s).find(m => m[0]===i && m[1]===t));
  }
  assert.equal(chess.end(s, [chess.key(s)]), 'Computer wins by checkmate');
  assert.equal(chess.end(s, [chess.key(s)], false), 'You win by checkmate');
});

test('special moves: en passant, both castling sides and promotion choices', () => {
  let s = chess.start();
  for (const [i,t] of [[52,36],[8,16],[36,28],[11,27],[28,19]]) {
    s = chess.play(s, chess.moves(s).find(m => m[0]===i && m[1]===t));
  }
  assert.equal(s.b[27], '.');
  s = chess.start();
  for(const i of [57,58,59,61,62]) s.b[i]='.';
  for(const [t,r] of [[58,59],[62,61]]) {
    assert.equal(chess.play(s,chess.moves(s).find(m=>m[0]===60 && m[1]===t)).b[r], 'R');
  }
  s.b[8]='P';s.b[0]='.';
  assert.equal(chess.moves(s).filter(m=>m[0]===8 && m[1]===0).length,4);
});

test('carrom break contacts the rack, settles, and the computer can line up a shot', () => {
  const s=carrom.start(),str=carrom.striker(s,55);
  const shot=carrom.launch(s,str,-Math.PI/2,80);
  let t=0;
  while(carrom.step(s,shot,1/120)) assert.ok(++t<1000);
  assert.ok(shot.hit);
  carrom.settle(s,shot);
  assert.equal(s.shots,1);
  assert.equal(s.pieces.some(d=>d.c==='s'),false);
  s.player=false;
  assert.ok(Number.isFinite(carrom.aim(s,5).angle));
});

test('early queen is returned; a clean queen after clearing your colour wins', () => {
  const s=carrom.start();s.pieces=s.pieces.filter(d=>d.c!=='q');
  assert.equal(carrom.settle(s,{sunk:['q'],queenReady:false,hit:false}),'');
  assert.equal(s.pieces.filter(p=>p.c==='q').length,1);
  s.player=true;
  assert.equal(carrom.settle(s,{sunk:['q'],queenReady:true,hit:true}),'You win the queen');
});

test('only an explicit advance after winning changes level; reset keeps lifetime totals', () => {
  const p=progress.fresh();
  for(const result of [0,0.5,1,1]){
    progress.record(p,result,1);
    assert.equal(p.pct,5);
    if(result!==1)assert.equal(progress.advance(p,false),false);
  }
  for(let level=2;level<=151;level++){
    assert.ok(progress.advance(p,true));
    assert.equal(p.level,level);
    progress.record(p,1,1);
  }
  progress.reset(p);
  assert.deepEqual([p.level,p.pct,p.games,p.wins],[1,5,154,152]);
});

test('live complexity changes slowly, is bounded, and never advances a level',()=>{
  const p=progress.fresh();
  for(let n=0;n<5;n++)progress.observe(p,1);
  assert.equal(p.pct,5);
  progress.observe(p,1);assert.equal(p.pct,6);
  for(let n=0;n<120;n++)progress.observe(p,1);
  assert.equal(p.pct,9);assert.equal(p.level,1);
  for(let n=0;n<120;n++)progress.observe(p,0);
  assert.equal(p.pct,5);
  p.level=200;
  for(let n=0;n<900;n++)progress.observe(p,1);
  assert.equal(p.pct,100);assert.equal(p.level,200);
});

test('old profiles retain their level, complexity and stats across migration and reload',()=>{
  const p={pct:94,games:49,wins:32,form:.8};
  progress.migrate(p);
  assert.deepEqual([p.level,p.pct,p.games,p.wins],[10,94,49,32]);
  progress.observe(p,1);progress.advance(p,true);
  const loaded=JSON.parse(JSON.stringify(p));progress.migrate(loaded);
  assert.equal(loaded.level,11);assert.equal(loaded.samples,1);
});

test('poker rates folding a guaranteed winner below raising before seeing any opponent cards',()=>{
  const actions=[{id:'call',cost:10},{id:'fold'},{id:'raise'}],args=[[12,11],[10,9,8,14,27],actions,50];
  assert.equal(poker.decisionQuality(...args,'raise'),1);
  assert.equal(poker.decisionQuality(...args,'fold'),0);
});
