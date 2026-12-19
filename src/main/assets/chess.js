'use strict';
const Chess = (() => {
  const start = () => ({b:[...'rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR'], w:true, rights:'KQkq', ep:-1, half:0});
  const val = {p:100,n:315,b:330,r:500,q:900,k:0};
  const white = p => p !== '.' && p === p.toUpperCase();
  const knight = [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
  const diag = [[1,1],[1,-1],[-1,1],[-1,-1]], line = [[1,0],[-1,0],[0,1],[0,-1]], dirs = [...diag,...line];
  const at = (x,y) => x>=0 && x<8 && y>=0 && y<8 ? y*8+x : -1;
  function attacked(b,i,w) {
    const x=i%8,y=i>>3, pc=p=>w?p.toUpperCase():p;
    for (const dx of [-1,1]) if (b[at(x+dx,y+(w?1:-1))]===pc('p')) return true;
    for (const [dx,dy] of knight) if (b[at(x+dx,y+dy)]===pc('n')) return true;
    for (let d=0;d<8;d++) {
      const [dx,dy]=dirs[d];
      for (let n=1;;n++) {
        const t=at(x+n*dx,y+n*dy);
        if(t<0) break;
        const p=b[t];
        if(p==='.') continue;
        if(p===pc('q') || p===pc(d<4?'b':'r') || (n===1 && p===pc('k'))) return true;
        break;
      }
    }
    return false;
  }
  const check = s => attacked(s.b,s.b.indexOf(s.w?'K':'k'),!s.w);
  function moves(s) {
    const {b,w}=s, out=[];
    for(let i=0;i<64;i++){
      if(b[i]==='.' || white(b[i])!==w) continue;
      const p=b[i].toLowerCase(), x=i%8,y=i>>3;
      function add(t) {
        if(t<0 || (b[t]!=='.' && white(b[t])===w)) return false;
        if(p==='p' && (t<8 || t>=56)) for(const u of 'qnrb') out.push([i,t,u]);
        else out.push([i,t]);
        return b[t]==='.';
      }
      if(p==='p'){
        const dy=w?-1:1, t=at(x,y+dy);
        if(b[t]==='.') { add(t); if(y===(w?6:1) && b[i+16*dy]==='.') add(i+16*dy); }
        for(const dx of [-1,1]) {
          const c=at(x+dx,y+dy);
          if(c>=0 && (b[c]!=='.' || c===s.ep)) add(c);
        }
      } else {
        for(const [dx,dy] of (p==='n'?knight:p==='b'?diag:p==='r'?line:dirs)){
          for(let n=1;add(at(x+n*dx,y+n*dy)) && p!=='k' && p!=='n';n++) {}
        }
        if(p==='k' && !check(s)) for(const side of [1,-1]){
          const right=side===1?'K':'Q';
          if(!s.rights.includes(w?right:right.toLowerCase())) continue;
          if(b[i+side]!=='.' || b[i+side*2]!=='.' || (side<0 && b[i-3]!=='.')) continue;
          if(!attacked(b,i+side,!w)) add(i+2*side);
        }
      }
    }
    return out.filter(m=>{const n=play(s,m); return !attacked(n.b,n.b.indexOf(w?'K':'k'),!w);});
  }
  function play(s,[i,t,u]){
    const b=s.b.slice(), p=b[i].toLowerCase(), cap=b[t]!=='.';
    let rights=s.rights;
    b[t]=u?(s.w?u.toUpperCase():u):b[i]; b[i]='.';
    if(p==='k'){
      rights=rights.replace(s.w?/[KQ]/g:/[kq]/g,'');
      if(Math.abs(t-i)===2){ const r=t>i?i+3:i-4; b[(t+i)/2]=b[r]; b[r]='.'; }
    }
    for(const [pos,r] of [[0,'q'],[7,'k'],[56,'Q'],[63,'K']]) if(i===pos || t===pos) rights=rights.replace(r,'');
    if(p==='p' && t===s.ep) b[t+(s.w?8:-8)]='.';
    return {b,w:!s.w,rights,ep:p==='p' && Math.abs(t-i)===16?(t+i)/2:-1,half:cap || p==='p'?0:s.half+1};
  }
  function key(s){return s.b.join('')+s.w+s.rights+(s.ep>=0 && moves(s).some(m=>m[1]===s.ep && s.b[m[0]].toLowerCase()==='p' && m[0]%8!==s.ep%8)?s.ep:-1);}
  function end(s,history,humanWhite=true){
    if(!moves(s).length) return check(s)?(s.w===humanWhite?'Computer wins by checkmate':'You win by checkmate'):'Draw by stalemate';
    if(s.half>=100) return 'Draw by fifty-move rule';
    if(history.filter(k=>k===history[history.length-1]).length>=3) return 'Draw by repetition';
    const minor=s.b.flatMap((p,i)=>/[bn]/i.test(p)?[i]:[]);
    if(!s.b.some(p=>/[prq]/i.test(p)) && (minor.length<2 || minor.every(i=>s.b[i].toLowerCase()==='b' && ((i%8+(i>>3))%2)===(minor[0]%8+(minor[0]>>3))%2))) return 'Draw by insufficient material';
    return '';
  }
  function score(s){
    let v=0;
    s.b.forEach((piece,i)=>{
      if(piece==='.') return;
      const w=white(piece),p=piece.toLowerCase(), y=i>>3;
      const center=7-Math.abs(3.5-i%8)-Math.abs(3.5-y);
      v+=(w?1:-1)*(val[p]+(p==='p'?4*(w?6-y:y-1)+center*2:'nb'.includes(p)?center*7:p==='k'?-center*3:center));
    }); return v;
  }
  function ranked(s,depth){
    function search(s,d,a,b){
      if(!d) return score(s)*(s.w?1:-1);
      const legal=moves(s);
      if(!legal.length) return check(s)?-100000-d:0;
      legal.sort((m,n)=>(val[s.b[n[1]].toLowerCase()]||0)-(val[s.b[m[1]].toLowerCase()]||0));
      let best=-Infinity;
      for(const m of legal){ best=Math.max(best,-search(play(s,m),d-1,-b,-a)); a=Math.max(a,best); if(a>=b) break; }
      return best;
    }
    return moves(s).map(m=>({m,v:-search(play(s,m),depth-1,-Infinity,Infinity)})).sort((a,b)=>b.v-a.v);
  }
  function choose(s,pct){
    const rows=ranked(s,pct<30?1:pct<80?2:3);
    const noise=195*(1-pct/100)**2;
    return rows.map(r=>({...r,v:r.v+Math.random()*noise})).sort((a,b)=>b.v-a.v)[0].m;
  }
  return {start,moves,play,key,end,check,ranked,choose};
})();
