// Compilador gráfico para os contornos originais do catálogo Pyre (CC BY-SA 4.0).
// node scripts/print-art.cjs pasta-dos-contornos pasta-de-saida [filtro] (sharp 0.35)
const holes=require('./print-art-holes.json')
const fs=require('fs'), sharp=require('sharp'), [src,out]=process.argv.slice(2)
if(!src||!out||src===out)throw Error('Use diretórios distintos')
fs.mkdirSync(out,{recursive:true})
async function paint(file){
 const {data:a,info:{width:w,height:h}}=await sharp(src+'/'+file).extractChannel('alpha').raw().toBuffer({resolveWithObject:true})
 const n=w*h, outside=new Uint8Array(n), q=new Int32Array(n)
 let tail=0
 const r=Math.round(w*.011), wall=new Uint8Array(n), tmp=new Uint8Array(n)
 const grow=(from,to,on,r)=>{tmp.fill(0);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(from(y*w+x))tmp.fill(1,y*w+Math.max(0,x-r),y*w+Math.min(w,x+r+1))
  for(let i=0;i<n;i++)if(tmp[i])for(let j=-r;j<=r;j++)to[i+w*j]=on}
 grow(i=>a[i]>65,wall,1,r)
 function add(i){if(i>=0&&i<n&&!outside[i]&&!wall[i]){outside[i]=1;q[tail++]=i}}
 for(let x=0;x<w;x++){add(x);add(n-1-x)}
 for(let y=0;y<h;y++){add(w*y);add(w*y+w-1)}
 for(let p=0;p<tail;p++){let i=q[p];add(i-1);add(i+1);add(i-w);add(i+w)}
 // Vão cercado por equipamento, cabo ou braços é fundo, não corpo. Os pontos foram escolhidos olhando cada desenho.
 for(const [x,y] of holes[file.slice(0,-5)]??[]){tail=0;add(Math.round(y*(h-1))*w+Math.round(x*(w-1)));for(let p=0;p<tail;p++){const i=q[p];add(i-1);add(i+1);add(i-w);add(i+w)}}
 const core=outside.slice();grow(i=>core[i],outside,1,r)
 const b=Buffer.alloc(n*4),d=Math.max(2,Math.round(w*.011))
 // Linha sem nada pintado por perto (cabo, poste, pé de banco) fica clara para aparecer no preto.
 const filled=new Uint8Array(n),near=new Uint8Array(n)
 for(let i=0;i<n;i++)filled[i]=!outside[i]&&a[i]<65?1:0
 grow(i=>filled[i],near,1,w<300?3*r:r)
 for(let i=0;i<n;i++){
  const line=a[i]/255, k=4*i
  const side=outside[i+d+w*d], light=outside[i-d-w*d]
  const tone=light?4:side?3:outside[i-d*3-w*d*3]?2:1
  const base=[[0,0,0],[135,164,213],[188,210,248],[53,100,197],[241,248,255]][tone]
  const alpha=outside[i]?line:1, ink=near[i]?[10,27,58]:[188,210,248]
  for(let c=0;c<3;c++)b[k+c]=Math.round(base[c]+(ink[c]-base[c])*(outside[i]||!near[i]?1:line*.86))
  b[k+3]=Math.round(alpha*255)
 }
 await sharp(b,{raw:{width:w,height:h,channels:4}}).webp({quality:78,alphaQuality:80,effort:6}).toFile(out+'/'+file)
}
const files=fs.readdirSync(src).filter(f=>f.endsWith('.webp')&&(!process.argv[4]||new RegExp(process.argv[4]).test(f)))
Promise.all(Array.from({length:8},async()=>{while(files.length)await paint(files.pop())})).catch(e=>{console.error(e);process.exitCode=1})
