(()=>{
 const $=s=>document.querySelector(s)
 const cover=$('.cover'),room=$('.room'),world=$('.world'),glass=$('.instruments'),copy=$('.room-copy')
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const clamp=x=>Math.max(0,Math.min(x,1))
 let frame=0,x=0,y=0
 function update(){
   frame=0
   const nav=$('nav'),edge=nav.offsetHeight, start=$('.journey').getBoundingClientRect().top
   const p=motion.matches?1:clamp((edge-start)/($('#studio').offsetTop*.91))
   const open=motion.matches||p>.58
   nav.classList.toggle('dark',(motion.matches?room.getBoundingClientRect().top<=edge+4:open)&&$('#about').getBoundingClientRect().top>edge)
   room.inert=!open
   cover.inert=!motion.matches&&open
   if(motion.matches){
     for(const e of [cover,room,world,glass,copy])e.removeAttribute('style')
     return
   }
   cover.style.opacity=1
   cover.style.transform='translateY('+(-9*p)+'%)'
   room.style.opacity=clamp(p*5)
   room.style.clipPath='none'
   room.style.opacity=p*p*(3-2*p)
   world.style.transform='translate3d('+(-x*5)+'px,'+(-y*4)+'px,0) scale('+(.8+.2*p)+')'
   glass.style.transform='translate3d('+x*12+'px,'+y*10+'px,'+(-260*(1-p))+'px) rotateY('+x*7+'deg) rotateX('+(-y*5)+'deg)'
   glass.style.opacity=clamp((p-.53)*3)
   copy.style.opacity=clamp((p-.53)*2.45)
   copy.style.transform='translateY('+(1-p)*60+'px)'
 }
 function queue(){if(!frame)frame=requestAnimationFrame(update)}
 for(const type of ['scroll','resize','pageshow'])addEventListener(type,queue,{passive:true})
 motion.addEventListener('change',queue)
 room.addEventListener('pointermove',e=>{
   if(motion.matches||e.pointerType==='touch')return
   x=e.clientX/innerWidth*2-1;y=e.clientY/innerHeight*2-1;queue()
 })
 room.addEventListener('pointerleave',()=>{x=y=0;queue()})
 for(const button of document.querySelectorAll('[data-open]'))button.onclick=()=>{
   button.focus({preventScroll:true})
   document.querySelectorAll('.details')[Number(button.dataset.open)].click()
 }
 update()
})()
