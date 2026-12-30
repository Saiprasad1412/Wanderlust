(()=>{
 for(const notice of document.querySelectorAll(".app-notice")){
   let timer,closed=false;
   const dismiss=()=>{if(closed)return;closed=true;clearTimeout(timer);notice.classList.add("notice-leaving");setTimeout(()=>{const parent=notice.parentElement;notice.remove();if(parent&&!parent.querySelector(".app-notice"))parent.remove()},260)};
   notice.querySelector(".notice-close")?.addEventListener("click",dismiss);
   const delay=Number(notice.dataset.autoDismiss);
   if(Number.isFinite(delay)&&delay>0)timer=setTimeout(dismiss,delay);
 }
})();