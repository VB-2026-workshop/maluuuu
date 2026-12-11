import * as T from 'three';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export function createWorldRenderer(){
  const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.18;
  const gl=renderer.getContext();
  const floatColor=renderer.extensions.has('EXT_color_buffer_float') ||
    renderer.extensions.has('EXT_color_buffer_half_float');
  let target=floatColor?new T.WebGLRenderTarget(1,1,{
    type:T.HalfFloatType,colorSpace:T.LinearSRGBColorSpace,depthBuffer:true,stencilBuffer:false,
  }):null;
  const output=target?new OutputPass():null;
  if(output) output.renderToScreen=true;

  return {
    renderer,
    get hdr(){return Boolean(target);},
    resize(w,h){
      renderer.setSize(w,h,false);
      if(!target || target.width===w && target.height===h) return;
      target.setSize(w,h);
      renderer.setRenderTarget(target);
      const complete=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
      renderer.setRenderTarget(null);
      if(!complete){
        target.dispose();
        target=null;
        output.dispose();
      }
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
