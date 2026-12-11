import * as T from 'three';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const profiles={
  hdr:{scale:.9,maxWidth:1024,maxHeight:768},
  film:{scale:.75,maxWidth:896,maxHeight:640},
  grain:{scale:.55,maxWidth:650,maxHeight:480},
};

export function createWorldRenderer(){
  const renderer=new T.WebGLRenderer({powerPreference:'high-performance'});
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.18;
  const gl=renderer.getContext();
  let hdrAvailable=renderer.extensions.has('EXT_color_buffer_float') ||
    renderer.extensions.has('EXT_color_buffer_half_float');
  let quality=hdrAvailable?'hdr':'film';
  let selected='auto';
  let viewportWidth=1,viewportHeight=1;
  let sampleTime=0,sampleFrames=0;
  let target,output;

  function resetSample(){
    sampleTime=0;
    sampleFrames=0;
  }

  function applyQuality(next){
    quality=next;
    const {scale,maxWidth,maxHeight}=profiles[quality];
    const factor=Math.min(scale,maxWidth/viewportWidth,maxHeight/viewportHeight);
    const width=Math.max(1,Math.floor(viewportWidth*factor));
    const height=Math.max(1,Math.floor(viewportHeight*factor));
    if(renderer.domElement.width!==width || renderer.domElement.height!==height) renderer.setSize(width,height,false);
    if(quality!=='hdr'){
      target?.dispose();
      target=null;
      if(output) output.uniforms.tDiffuse.value=null;
      return;
    }
    if(target?.width===width && target.height===height) return;
    if(target) target.setSize(width,height);
    else target=new T.WebGLRenderTarget(width,height,{
      type:T.HalfFloatType,colorSpace:T.LinearSRGBColorSpace,depthBuffer:true,stencilBuffer:false,
    });
    renderer.setRenderTarget(target);
    const complete=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
    renderer.setRenderTarget(null);
    if(!complete){
      hdrAvailable=false;
      applyQuality('film');
      return;
    }
    output??=new OutputPass();
    output.renderToScreen=true;
  }

  return {
    renderer,
    get quality(){return quality;},
    get hdrAvailable(){return hdrAvailable;},
    resize(width,height){
      viewportWidth=width;
      viewportHeight=height;
      applyQuality(quality);
      resetSample();
    },
    select(mode){
      selected=mode;
      applyQuality(mode==='auto'||mode==='hdr'?(hdrAvailable?'hdr':'film'):mode);
      resetSample();
    },
    adapt(elapsed){
      if(elapsed<=0){resetSample();return false;}
      if(selected!=='auto' || quality==='grain') return false;
      sampleTime+=Math.min(elapsed,200);
      sampleFrames++;
      if(sampleTime<1800) return false;
      const slow=sampleTime>24*sampleFrames;
      resetSample();
      // Keep the lower quality until the player reselects Auto to avoid switching during play.
      if(!slow) return false;
      applyQuality(quality==='hdr'?'film':'grain');
      return true;
    },
    draw(scene,camera,exposure,dt,overlay){
      renderer.toneMappingExposure=T.MathUtils.damp(renderer.toneMappingExposure,exposure,2.2,dt);
      renderer.setRenderTarget(target);
      renderer.render(scene,camera);
      if(overlay){
        const wasAutoClearing=renderer.autoClear;
        renderer.autoClear=false;
        renderer.clearDepth();
        try{renderer.render(overlay,camera);}finally{renderer.autoClear=wasAutoClearing;}
      }
      if(target) output.render(renderer,null,target);
    },
  };
}
