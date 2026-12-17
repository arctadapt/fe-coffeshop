// QR Model 2, version 8-L, byte mode, mask 0. Fixed-size encoder for ASCII URLs.
// 2 Reed-Solomon blocks, each 97 data + 24 parity codewords. No remote QR service.
export function qrMatrix(url: string): boolean[][] {
  if (!/^[\x20-\x7e]+$/.test(url) || url.length > 192) throw new Error('Tautan QR terlalu panjang atau tidak valid.');
  const bits: number[] = [];
  const push = (n: number, width: number) => { for (let i=width-1;i>=0;i--) bits.push((n>>>i)&1); };
  push(4,4); push(url.length,8);
  for (let i=0;i<url.length;i++) push(url.charCodeAt(i),8);
  push(0,Math.min(4,1552-bits.length));
  while(bits.length%8) bits.push(0);
  const data: number[]=[];
  for(let i=0;i<bits.length;i+=8) data.push(bits.slice(i,i+8).reduce((a,b)=>(a<<1)|b,0));
  for(let i=0;data.length<194;i++) data.push(i%2?17:236);
  function mul(a:number,b:number){let r=0;while(b){if(b&1)r^=a;b>>>=1;a<<=1;if(a&256)a^=285;}return r;}
  let gen=[1], root=1;
  for(let i=0;i<24;i++){const next=Array(gen.length+1).fill(0) as number[];gen.forEach((v,j)=>{next[j]^=v;next[j+1]^=mul(v,root);});gen=next;root=mul(root,2);}
  function ecc(block:number[]){const work=[...block,...Array(24).fill(0)] as number[];for(let i=0;i<block.length;i++){const factor=work[i];for(let j=0;j<gen.length;j++)work[i+j]^=mul(gen[j],factor);}return work.slice(block.length);}
  const blocks=[data.slice(0,97),data.slice(97)], parity=blocks.map(ecc), words:number[]=[];
  for(let i=0;i<97;i++)for(const b of blocks)words.push(b[i]);
  for(let i=0;i<24;i++)for(const b of parity)words.push(b[i]);
  const n=49, m:Array<Array<boolean|null>>=Array.from({length:n},()=>Array(n).fill(null));
  function set(x:number,y:number,d:boolean){if(x>=0&&x<n&&y>=0&&y<n)m[y][x]=d;}
  for(const [cx,cy] of [[3,3],[45,3],[3,45]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy));set(cx+dx,cy+dy,d!==2&&d!==4);}
  for(const cy of [6,24,42])for(const cx of [6,24,42]){if(m[cy][cx]!==null)continue;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(cx+dx,cy+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);}
  for(let i=8;i<n-8;i++){if(m[6][i]===null)set(i,6,i%2===0);if(m[i][6]===null)set(6,i,i%2===0);}
  let version=8;for(let i=0;i<12;i++)version=(version<<1)^((version>>>11)*0x1f25);version|=8<<12;
  for(let i=0;i<18;i++){const a=n-11+i%3,b=Math.floor(i/3),v=((version>>>i)&1)!==0;set(a,b,v);set(b,a,v);}
  let format=8;for(let i=0;i<10;i++)format=(format<<1)^((format>>>9)*0x537);format=((8<<10)|format)^0x5412;
  const f=(i:number)=>((format>>>i)&1)!==0;
  for(let i=0;i<6;i++)set(8,i,f(i));set(8,7,f(6));set(8,8,f(7));set(7,8,f(8));
  for(let i=9;i<15;i++)set(14-i,8,f(i));
  for(let i=0;i<8;i++)set(n-1-i,8,f(i));
  for(let i=8;i<15;i++)set(8,n-15+i,f(i));set(8,n-8,true);
  let k=0;
  for(let right=n-1;right>=1;right-=2){if(right===6)right=5;for(let vert=0;vert<n;vert++){const y=((right+1)&2)===0?n-1-vert:vert;for(let j=0;j<2;j++){const x=right-j;if(m[y][x]!==null)continue;const v=k<words.length*8&&((words[k>>>3]>>>(7-(k&7)))&1)!==0;k++;set(x,y,v!==((x+y)%2===0));}}}
  if(k!==words.length*8)throw new Error('QR tidak dapat dibuat.');
  return m.map(row=>row.map(v=>v===true));
}
