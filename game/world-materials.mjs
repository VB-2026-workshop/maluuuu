import * as T from 'three';

export function randomSeed(seed) {
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

export function textureMaterial(kind,color,repeat=1) {
  const settings={
    concrete:[151,27,10], ceramic:[162,39,13], sand:[138,21,13], bark:[125,33,19],
    linen:[152,25,13], wood:[144,34,14], tile:[167,19,8], sea:[116,18,22],
  };
  const [base,contrast,grain]=settings[kind];
  const rnd=randomSeed(95881+kind.charCodeAt(0)*771);
  const canvas=document.createElement('canvas');
  const width=canvas.width=256;
  canvas.height=width;
  const ctx=canvas.getContext('2d');
  const image=ctx.createImageData(width,width);
  const octaves=[4,8,19,48].map(size=>({size, values:Array.from({length:size*size},rnd)}));
  function sample(o,u,v) {
    const x=u*o.size, y=v*o.size, i=Math.floor(x), j=Math.floor(y);
    const fx=x-i, fy=y-j;
    const a=fx*fx*(3-2*fx), b=fy*fy*(3-2*fy);
    const at=(xx,yy)=>o.values[(xx%o.size)+(yy%o.size)*o.size];
    return T.MathUtils.lerp(T.MathUtils.lerp(at(i,j),at(i+1,j),a),T.MathUtils.lerp(at(i,j+1),at(i+1,j+1),a),b);
  }
  for(let y=0;y<width;y++) for(let x=0;x<width;x++){
    const u=x/width,v=y/width;
    let mottling=0;
    octaves.forEach((o,i)=>{mottling+=(sample(o,u,v)-.5)*[1.55,1.0,.79,.52][i];});
    let shade=base+mottling*contrast+(rnd()-.5)*grain;
    if(kind==='linen') shade+=((x%3===0?12:-4)+(y%3===0?8:-4));
    if(kind==='wood' || kind==='bark') shade+=11*Math.sin((u+sample(octaves[1],u,v*.25)*.16)*310);
    if(kind==='tile'){
      const seam=x%64<3 || y%64<3;
      shade+=seam?-53:9;
    }
    const at=(y*width+x)*4;
    image.data[at]=shade+4;
    image.data[at+1]=shade;
    image.data[at+2]=shade-5;
    image.data[at+3]=255;
  }
  ctx.putImageData(image,0,0);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.set(repeat,repeat);
  return new T.MeshStandardMaterial({map,color,roughness:kind==='tile'?.79:.96});
}

export function solid(color, options={}) {
  return new T.MeshStandardMaterial({ color, roughness:.92, ...options });
}

export function glowMaterial(color) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d');
  const gradient=ctx.createRadialGradient(32,32,0,32,32,31);
  gradient.addColorStop(0,'#ffffffb8');
  gradient.addColorStop(.15,'#ffffff62');
  gradient.addColorStop(.43,'#ffffff1c');
  gradient.addColorStop(1,'#ffffff00');
  ctx.fillStyle=gradient;
  ctx.fillRect(0,0,64,64);
  return new T.SpriteMaterial({map:new T.CanvasTexture(canvas),color,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
}
