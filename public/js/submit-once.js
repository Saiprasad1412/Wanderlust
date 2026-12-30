(()=>{
  const forms=document.querySelectorAll(".stay-book-form,.review-form-modern");
  for(const form of forms){
    const button=form.querySelector("button[type=submit]");if(!button)continue;
    const original=button.innerHTML;let pending=false;
    function reset(){pending=false;button.disabled=false;button.innerHTML=original;button.removeAttribute("aria-busy");}
    form.addEventListener("submit",event=>{
      if(pending){event.preventDefault();return;}
      if(event.defaultPrevented||!form.checkValidity())return;
      pending=true;button.disabled=true;button.setAttribute("aria-busy","true");
      button.innerHTML='<span class="action-spinner" aria-hidden="true"></span> '+(form.matches(".review-form-modern")?"Posting review…":"Opening checkout…");
    });
    window.addEventListener("pageshow",reset);
  }
})();