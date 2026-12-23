"use strict";
const pad = $("#pad"), sound = $("#sound");
let finger = null, direction = null;
function setButton(key, pressed) {
  if (!emulator) return;
  emulator["setJoyp"+key](pressed);
  document.querySelector('[data-key="'+key+'"],[data-dir="'+key+'"]').classList.toggle("active",pressed);
}
function turn(next) {
  if (direction === next) return;
  if (direction) setButton(direction,false);
  direction = next;
  if (direction) setButton(direction,true);
}
function steer(e) {
  if (e.pointerId !== finger) return;
  const rect = pad.getBoundingClientRect();
  const x=(e.clientX-rect.left)/rect.width-.5, y=(e.clientY-rect.top)/rect.height-.5;
  const d=Math.max(Math.abs(x),Math.abs(y));
  turn(d<.105||d>.8?null:Math.abs(x)>Math.abs(y)?(x<0?"Left":"Right"):(y<0?"Up":"Down"));
}
pad.onpointerdown=e=>{
  if (!emulator||finger!==null) return;
  finger=e.pointerId;
  pad.setPointerCapture(finger);
  steer(e);
};
pad.onpointermove=steer;
pad.onlostpointercapture=pad.onpointerup=pad.onpointercancel=e=>{
  if (e.pointerId===finger) { turn(null);finger=null; }
};
const resetters=[];
for(const el of document.querySelectorAll("[data-key]")){
  let id=null, start=0, timer;
  const key=el.dataset.key;
  function reset(){clearTimeout(timer);id=null;setButton(key,false);}
  resetters.push(reset);
  el.onpointerdown=e=>{
    if(!emulator||id!==null)return;
    clearTimeout(timer);
    id=e.pointerId;start=performance.now();
    el.setPointerCapture(id);
    setButton(key,true);
  };
  el.onpointerup=e=>{
    if(id!==e.pointerId)return;
    id=null;
    timer=setTimeout(reset,Math.max(0,85-performance.now()+start));
  };
  el.onpointercancel=el.onlostpointercapture=e=>{if(id===e.pointerId)reset();};
  el.onclick=e=>{if(e.detail===0&&emulator){setButton(key,true);timer=setTimeout(reset,85);}};
}
sound.onclick=()=>{
  vm.volume=vm.volume?0:.5;
  sound.setAttribute("aria-pressed",String(!vm.volume));
  sound.setAttribute("aria-label",vm.volume?"Mute sound":"Enable sound");
};
function release(){
  finger=null;turn(null);resetters.forEach(fn=>fn());
  if(emulator)emulator.windowBlur();
}
window.addEventListener("pointerdown",()=>{if(emulator)emulator.audio.startPlayback();});
window.addEventListener("blur",release);
window.addEventListener("pagehide",()=>{release();vm.updateExtRam();});
document.addEventListener("visibilitychange",()=>{
  if(document.hidden){release();vm.updateExtRam();vm.paused=true;}
  else vm.paused=false;
});
document.addEventListener("contextmenu",e=>e.preventDefault());
// Safari can override the viewport zoom limits. Block its native gestures
// without suppressing individual pointer events on the game controls.
for (const event of ["gesturestart","gesturechange","gestureend"]) {
  document.addEventListener(event,e=>e.preventDefault(),{passive:false});
}
document.addEventListener("touchmove",e=>{
  if(e.touches.length>1)e.preventDefault();
},{passive:false});
