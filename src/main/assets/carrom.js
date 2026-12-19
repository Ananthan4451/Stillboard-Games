'use strict';
const Carrom = (() => {
  const holes=[[6,6],[94,6],[6,94],[94,94]], radius=2.45;
  function disc(x,y,c){return {x,y,c,r:c==='s'?3.25:radius,vx:0,vy:0};}
  function start(){
    const pieces=[disc(50,50,'q')];
    for(let ring=1;ring<=2;ring++){
      for(let j=0;j<ring*6;j++){
        const a=Math.floor(j/ring)*Math.PI/3, f=(j%ring)/ring;
        pieces.push(disc(50+5.12*ring*((1-f)*Math.cos(a)+f*Math.cos(a+Math.PI/3)),50+5.12*ring*((1-f)*Math.sin(a)+f*Math.sin(a+Math.PI/3)),j%2?'b':'w'));
      }
    }
    return {pieces,player:true,note:'Break the rack. You play ivory.',shots:0,hits:0,pots:0};
  }
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  function free(s,p){return s.pieces.every(d=>distance(p,d)>=p.r+d.r+0.05);}
  function striker(s,x){
    const y=s.player?80:20;
    for(let n=0;n<=124;n++){
      const pos=x+(n%2?1:-1)*Math.ceil(n/2);
      if(pos<19 || pos>81) continue;
      const p=disc(pos,y,'s'); if(free(s,p)) return p;
    }
    return null;
  }
  function launch(s,str,angle,power){
    const speed=22+power*0.86;
    str.vx=Math.cos(angle)*speed; str.vy=Math.sin(angle)*speed;
    s.pieces.push(str);
    return {sunk:[],hit:false,queenReady:!s.pieces.some(d=>d.c===(s.player?'w':'b'))};
  }
  function step(s,shot,dt){
    const friction=Math.pow(0.39,dt);
    for(const d of s.pieces){
      d.x+=d.vx*dt; d.y+=d.vy*dt;
      d.vx*=friction; d.vy*=friction;
      if(Math.hypot(d.vx,d.vy)<1.3) d.vx=d.vy=0;
    }
    for(let i=s.pieces.length-1;i>=0;i--){
      const d=s.pieces[i];
      if(holes.some(([x,y])=>Math.hypot(x-d.x,y-d.y)<4.4)){
        shot.sunk.push(d.c); s.pieces.splice(i,1); continue;
      }
      for(const [k,v] of [['x','vx'],['y','vy']]){
        const lo=2+d.r,hi=98-d.r;
        if(d[k]<lo){d[k]=lo; d[v]=Math.abs(d[v])*0.82;}
        if(d[k]>hi){d[k]=hi; d[v]=-Math.abs(d[v])*0.82;}
      }
    }
    for(let i=0;i<s.pieces.length;i++) for(let j=i+1;j<s.pieces.length;j++){
      const a=s.pieces[i],b=s.pieces[j],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),over=a.r+b.r-len;
      if(over<=0) continue;
      const nx=len?dx/len:1,ny=len?dy/len:0;
      a.x-=nx*over/2; a.y-=ny*over/2; b.x+=nx*over/2; b.y+=ny*over/2;
      const impulse=((a.vx-b.vx)*nx+(a.vy-b.vy)*ny)*0.93;
      if(impulse<=0) continue;
      if((a.c==='s' || b.c==='s') && (a.c===(s.player?'w':'b') || b.c===(s.player?'w':'b') || (shot.queenReady && (a.c==='q'||b.c==='q')))) shot.hit=true;
      a.vx-=impulse*nx; a.vy-=impulse*ny; b.vx+=impulse*nx; b.vy+=impulse*ny;
    }
    return s.pieces.some(d=>d.vx || d.vy);
  }
  function settle(s,shot){
    s.pieces=s.pieces.filter(d=>d.c!=='s');
    const foul=shot.sunk.includes('s'), queen=shot.sunk.includes('q'), own=shot.sunk.filter(c=>c===(s.player?'w':'b')).length;
    if(s.player){s.shots++; if(!foul && shot.hit)s.hits++; if(!foul)s.pots+=own;}
    if(queen && shot.queenReady && !foul) return s.player?'You win the queen':'Computer wins the queen';
    if(queen){
      outer: for(let ring=0;ring<9;ring++) for(let k=0;k<Math.max(1,ring*6);k++){
        const a=2*Math.PI*k/(ring*6||1),p=disc(50+5.2*ring*Math.cos(a),50+5.2*ring*Math.sin(a),'q');
        if(free(s,p)){s.pieces.push(p); break outer;}
      }
    }
    s.note=foul?'Striker pocketed. Turn passes.':queen?'Queen returned to the board.':own?'Good pocket. Shoot again.':'Turn passes.';
    if(foul || !own) s.player=!s.player;
    return '';
  }
  function aim(s,pct){
    const color=s.pieces.some(d=>d.c==='b')?'b':'q';
    let best=null;
    for(const x of [20,30,40,50,60,70,80]){
      const str=striker(s,x); if(!str) continue;
      for(const d of s.pieces.filter(d=>d.c===color)) for(const [hx,hy] of holes){
        const h=Math.hypot(hx-d.x,hy-d.y), ux=(hx-d.x)/h,uy=(hy-d.y)/h;
        const tx=d.x-ux*(d.r+str.r),ty=d.y-uy*(d.r+str.r),dx=tx-str.x,dy=ty-str.y,l=Math.hypot(dx,dy)||1;
        let cost=l*0.28+h*0.45+90*(1-(dx*ux+dy*uy)/l);
        for(const o of s.pieces) if(o!==d){
          const along=((o.x-str.x)*dx+(o.y-str.y)*dy)/l;
          if(along>0 && along<l && Math.abs((o.x-str.x)*dy-(o.y-str.y)*dx)/l<o.r+str.r) cost+=38;
          const proj=(o.x-d.x)*ux+(o.y-d.y)*uy;
          if(proj>0 && proj<h && Math.abs((o.x-d.x)*uy-(o.y-d.y)*ux)<o.r+d.r) cost+=30;
        }
        if(!best || cost<best.cost) best={cost,str,angle:Math.atan2(dy,dx),power:Math.min(100,(l+h)*1.12)};
      }
    }
    if(best) best.angle+=(Math.random()-0.5)*(0.27*(1-pct/100)+0.008);
    return best;
  }
  return {start,striker,launch,step,settle,aim,holes};
})();
