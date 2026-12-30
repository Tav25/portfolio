(() => {
 'use strict';
 const N=7,K=6,MAX=20;
 const names=['Blue diamond','Yellow triangle','Green emerald','Purple crystal','Pink circle','Orange shield'];
 const el=id=>document.getElementById(id);
 let board=[],score=0,moves=MAX,best=0,selected=null,hint=[],active=0;
 const index=(r,c)=>r*N+c;
 const adjacent=(a,b)=>Math.abs(Math.floor(a/N)-Math.floor(b/N))+Math.abs(a%N-b%N)===1;
 const swap=(a,b)=>{[board[a],board[b]]=[board[b],board[a]];};
 const random=()=>Math.floor(Math.random()*K);
 function matches(){
  const m=new Set();
  for(let r=0;r<N;r++)for(let c=0;c<N;c++){
   const i=index(r,c),v=board[i];if(v===null)continue;
   if(c===0||board[i-1]!==v){let k=c+1;while(k<N&&board[index(r,k)]===v)k++;if(k-c>=3)for(let q=c;q<k;q++)m.add(index(r,q));}
   if(r===0||board[i-N]!==v){let k=r+1;while(k<N&&board[index(k,c)]===v)k++;if(k-r>=3)for(let q=r;q<k;q++)m.add(index(q,c));}
  }return m;
 }
 function findSwap(){
  for(let i=0;i<board.length;i++)for(const j of [i+1,i+N]){
   if(j>=board.length||!adjacent(i,j)||board[i]===board[j])continue;
   swap(i,j);const hit=matches().size;swap(i,j);if(hit)return [i,j];
  }return null;
 }
 function fill(){
  for(let c=0;c<N;c++){let w=N-1;for(let r=N-1;r>=0;r--){const v=board[index(r,c)];if(v!==null)board[index(w--,c)]=v;}while(w>=0)board[index(w--,c)]=random();}
 }
 function newBoard(){
  for(let attempt=0;attempt<100;attempt++){
   board=Array(N*N).fill(null);
   for(let r=0;r<N;r++)for(let c=0;c<N;c++){const blocked=[];if(c>=2&&board[index(r,c-1)]===board[index(r,c-2)])blocked.push(board[index(r,c-1)]);if(r>=2&&board[index(r-1,c)]===board[index(r-2,c)])blocked.push(board[index(r-1,c)]);const pool=Array.from({length:K},(_,v)=>v).filter(v=>!blocked.includes(v));board[index(r,c)]=pool[Math.floor(Math.random()*pool.length)];}
   if(findSwap())return;
  }
  // Guaranteed valid adjacent swap creates three blue gems across first row.
  board=Array.from({length:N*N},(_,i)=>(Math.floor(i/N)+i%N)%K);
  board[0]=0;board[1]=1;board[2]=0;board[N+1]=0;
 }
 function status(msg){el('gameStatus').textContent=msg;}
 function render(focus=false){
  el('score').textContent=score;el('moves').textContent=moves;el('best').textContent=best;
  const container=el('board');container.replaceChildren();
  board.forEach((v,i)=>{
   const b=document.createElement('button');b.type='button';b.className='gem';b.dataset.kind=v;b.dataset.position=i;b.tabIndex=i===active?0:-1;
   b.setAttribute('aria-label',names[v]+', row '+(Math.floor(i/N)+1)+', column '+(i%N+1));b.setAttribute('aria-pressed',String(selected===i));
   if(selected===i)b.classList.add('selected');if(hint.includes(i))b.classList.add('hint');
   const shape=document.createElement('span');shape.className='gem-shape';shape.setAttribute('aria-hidden','true');b.append(shape);b.addEventListener('click',()=>select(i));b.addEventListener('keydown',e=>navigate(e,i));container.append(b);
  });
  el('hint').disabled=moves===0;
  if(focus)container.children[active]?.focus();
 }
 function navigate(e,i){
  const directions={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]};
  if(!(e.key in directions))return;e.preventDefault();const [dr,dc]=directions[e.key];const r=Math.floor(i/N)+dr,c=i%N+dc;if(r<0||r>=N||c<0||c>=N)return;active=index(r,c);render(true);
 }
 function select(i){
  active=i;hint=[];
  if(moves===0){status('Game complete. Start a new game to play again.');render(true);return;}
  if(selected===null){selected=i;status('Gem selected. Choose an adjacent gem.');render(true);return;}
  if(selected===i){selected=null;status('Selection cleared.');render(true);return;}
  if(!adjacent(selected,i)){selected=i;status('New selection. Choose an adjacent gem.');render(true);return;}
  const a=selected,b=i;selected=null;swap(a,b);let hits=matches();
  if(!hits.size){swap(a,b);status('No match. Swap reversed; no move used.');render(true);return;}
  moves--;let earned=0,cascades=0;
  while(hits.size && cascades<24){cascades++;earned+=hits.size*10*cascades;for(const pos of hits)board[pos]=null;fill();hits=matches();}
  score+=earned;best=Math.max(best,score);
  let shuffled=false;if(hits.size||(!findSwap()&&moves>0)){newBoard();shuffled=true;}
  status('+'+earned+' points · '+cascades+' cascade'+(cascades===1?'':'s')+(shuffled?' · Board refreshed':'')+(moves===0?' · Game complete.':''));
  render(true);
 }
 function reset(){score=0;moves=MAX;selected=null;hint=[];active=0;newBoard();status('Select a gem and an adjacent gem.');render();}
 el('newGame').addEventListener('click',reset);
 el('hint').addEventListener('click',()=>{const found=findSwap();if(!found){newBoard();hint=findSwap()||[];}else hint=found;selected=null;status('Highlighted gems form a valid swap.');render();});
 reset();
})();
