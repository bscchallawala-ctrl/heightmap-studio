// Image processing: browser aur node dono mein chalta hai
export function box(a,w,h,r){const t=new Float32Array(a.length),o=new Float32Array(a.length);
 const run=(s,d,n,m,step,line)=>{for(let j=0;j<m;j++){const b=j*line;let sum=0;const at=i=>s[b+Math.min(n-1,Math.max(0,i))*step];
  for(let i=-r;i<=r;i++)sum+=at(i);for(let i=0;i<n;i++){d[b+i*step]=sum/(2*r+1);sum+=at(i+r+1)-at(i-r)}}};
 run(a,t,w,h,1,w);run(t,o,h,w,w,1);return o}
export function guided(x,w,h,r,eps){const m=box(x,w,h,r),xx=box(x.map(v=>v*v),w,h,r);
 const a=m.map((v,i)=>{const q=Math.max(xx[i]-v*v,0);return q/(q+eps)}),b=m.map((v,i)=>v-a[i]*v);
 const A=box(a,w,h,r),B=box(b,w,h,r);return x.map((v,i)=>A[i]*v+B[i])}
export function plainMask(g,w,h,tol=12/255){const edge=[];for(let x=0;x<w;x++)edge.push(g[x],g[(h-1)*w+x]);for(let y=0;y<h;y++)edge.push(g[y*w],g[y*w+w-1]);
 const bg=edge.sort((a,b)=>a-b)[edge.length>>1],m=new Uint8Array(w*h).fill(1),st=[];
 const add=i=>{if(m[i]&&Math.abs(g[i]-bg)<=tol){m[i]=0;st.push(i)}};
 for(let x=0;x<w;x++){add(x);add((h-1)*w+x)}for(let y=0;y<h;y++){add(y*w);add(y*w+w-1)}
 while(st.length){const i=st.pop(),x=i%w;if(x)add(i-1);if(x<w-1)add(i+1);if(i>=w)add(i-w);if(i<w*(h-1))add(i+w)}return m}
export function resize(s,sw,sh,w,h){const o=new Float32Array(w*h);for(let y=0;y<h;y++){const fy=Math.max(0,(y+.5)*sh/h-.5),y0=Math.min(sh-1,fy|0),y1=Math.min(sh-1,y0+1),ty=fy-y0;
 for(let x=0;x<w;x++){const fx=Math.max(0,(x+.5)*sw/w-.5),x0=Math.min(sw-1,fx|0),x1=Math.min(sw-1,x0+1),tx=fx-x0;
  o[y*w+x]=(s[y0*sw+x0]*(1-tx)+s[y0*sw+x1]*tx)*(1-ty)+(s[y1*sw+x0]*(1-tx)+s[y1*sw+x1]*tx)*ty}}return o}
function norm(d,m){const v=[];for(let i=0;i<d.length;i+=7)if(m[i])v.push(d[i]);v.sort((a,b)=>a-b);
 const lo=v[v.length*.005|0]??0,hi=v[v.length*.995|0]??1,k=Math.max(hi-lo,1e-6);return d.map(x=>Math.min(1,Math.max(0,(x-lo)/k)))}
export function heightmap(gray,depth,mask,w,h,p){const n=w*h,L=Math.max(w,h),r=Math.max(1,L/500|0),s=Math.max(2,L/30|0);
 let d=norm(depth,mask),N=0,sy=0,sd=0,syy=0,syd=0,top=h,bot=0;
 for(let i=0;i<n;i++)if(mask[i]){const row=i/w|0,y=row/h;N++;sy+=y;sd+=d[i];syy+=y*y;syd+=y*d[i];if(row<top)top=row;if(row>bot)bot=row}
 const slope=Math.max(0,(N*syd-sy*sd)/(N*syy-sy*sy||1));d=d.map((v,i)=>v-p.tilt*slope*((i/w|0)/h-.5));
 const mf=Float32Array.from(mask),near=box(d.map((v,i)=>v*mf[i]),w,h,s),cnt=box(mf,w,h,s);
 d=norm(d.map((v,i)=>v+p.relief*(v-near[i]/Math.max(cnt[i],1e-3))),mask);
 let sum=0;for(let i=0;i<n;i++)if(mask[i])sum+=gray[i];const mean=sum/(N||1);
 let g=gray.map((v,i)=>mask[i]?v:mean);if(p.smooth>0)g=guided(g,w,h,r,(.008*p.smooth)**2);
 const blur=box(box(g,w,h,Math.max(1,L/250|0)),w,h,Math.max(1,L/250|0));
 let out=d.map((v,i)=>{const t=Math.min(1,Math.max(0,(((i/w|0)-top)/Math.max(bot-top,1)-.45)/.55)),
  low=v*(1-p.bottom*t*t*(3-2*t)),fine=Math.min(.25,Math.max(-.25,g[i]-blur[i]));
  return p.floor+(.95-p.floor)*low**p.gamma+2*p.detail*fine});
 if(p.smooth>0)out=guided(out,w,h,r,(.004*p.smooth)**2);
 return out.map((v,i)=>mask[i]?Math.min(1,Math.max(0,v)):0)}
const CRC=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
export async function png16(z,w,h){const raw=new Uint8Array(h*(w*2+1));
 for(let y=0,o=0;y<h;y++){o++;for(let x=0;x<w;x++){const v=Math.round(z[y*w+x]*65535);raw[o++]=v>>8;raw[o++]=v&255}}
 const data=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
 const chunk=(type,d)=>{const b=new Uint8Array(d.length+12),v=new DataView(b.buffer);v.setUint32(0,d.length);b.set([...type].map(c=>c.charCodeAt(0)),4);b.set(d,8);
  let c=~0;for(let i=4;i<d.length+8;i++)c=CRC[(c^b[i])&255]^(c>>>8);v.setUint32(d.length+8,~c>>>0);return b};
 const hd=new Uint8Array(13),v=new DataView(hd.buffer);v.setUint32(0,w);v.setUint32(4,h);hd[8]=16;
 return new Blob([new Uint8Array([137,80,78,71,13,10,26,10]),chunk('IHDR',hd),chunk('IDAT',data),chunk('IEND',new Uint8Array(0))],{type:'image/png'})}
export function stl(z,w,h,width,depth,base){const step=width/(w-1),tris=4*(w-1)*(h-1)+4*(w-1)+4*(h-1);
 const b=new ArrayBuffer(84+tris*50),v=new DataView(b);v.setUint32(80,tris,true);let o=84;
 const P=(x,y,top)=>[x*step,(h-1-y)*step,top?z[y*w+x]*depth+base:0];
 const tri=(...t)=>{o+=12;for(const p of t)for(const c of p){v.setFloat32(o,c,true);o+=4}o+=2};
 const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d)};
 for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){quad(P(x,y,1),P(x,y+1,1),P(x+1,y+1,1),P(x+1,y,1));quad(P(x+1,y,0),P(x+1,y+1,0),P(x,y+1,0),P(x,y,0))}
 const wall=(a,b)=>quad([a[0],a[1],a[2]],[a[0],a[1],0],[b[0],b[1],0],b);
 for(let x=0;x<w-1;x++){wall(P(x,h-1,1),P(x+1,h-1,1));wall(P(x+1,0,1),P(x,0,1))}
 for(let y=0;y<h-1;y++){wall(P(w-1,y+1,1),P(w-1,y,1));wall(P(0,y,1),P(0,y+1,1))}
 return new Blob([b],{type:'model/stl'})}
