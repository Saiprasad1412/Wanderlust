(()=>{
  const fields=[...document.querySelectorAll('.stay-book-form input[type="date"],#bookingForm input[type="date"]')];
  if(!fields.length)return;
  const dayMs=86400000, today=new Date(Date.now()+330*60000).toISOString().slice(0,10);
  const iso=d=>d.toISOString().slice(0,10), date=s=>new Date(s+"T00:00:00Z"), monthStart=d=>new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1));
  const monthName=new Intl.DateTimeFormat("en-IN",{month:"long",year:"numeric",timeZone:"UTC"}), dayName=new Intl.DateTimeFormat("en-IN",{dateStyle:"full",timeZone:"UTC"});
  const label=input=>input.name==="startDate"?"Check-in":"Check-out";
  const popup=document.createElement("section");popup.className="stay-calendar-popup";popup.hidden=true;popup.id="stayCalendar";popup.setAttribute("role","dialog");popup.setAttribute("aria-label","Choose travel date");document.body.append(popup);
  let active=null,month=null,trigger=null;
  function close(restore=false){if(!active)return;popup.hidden=true;trigger.setAttribute("aria-expanded","false");const old=trigger;active=trigger=null;if(restore)old.focus()}
  function place(){if(!active)return;const rect=trigger.getBoundingClientRect(),w=popup.offsetWidth,h=popup.offsetHeight;popup.style.left=Math.max(10,Math.min(rect.right-w,innerWidth-w-10))+"px";popup.style.top=Math.max(10,Math.min(rect.bottom+8,innerHeight-h-10))+"px";if(rect.bottom+h+8>innerHeight&&rect.top>=h+8)popup.style.top=(rect.top-h-8)+"px"}
  function makeButton(text,cls,description){const b=document.createElement("button");b.type="button";b.className=cls;b.textContent=text;if(description)b.setAttribute("aria-label",description);return b}
  function render(focusDate){
    if(!active)return;popup.replaceChildren();
    const form=active.form,min=active.min||today,start=form.elements.startDate.value,end=form.elements.endDate.value;
    const header=document.createElement("div");header.className="stay-calendar-header";
    const previous=makeButton("‹","stay-calendar-nav","Previous month"),next=makeButton("›","stay-calendar-nav","Next month"),heading=document.createElement("div");heading.className="stay-calendar-heading";
    const small=document.createElement("small");small.textContent=label(active);const strong=document.createElement("strong");strong.textContent=monthName.format(month);heading.append(small,strong);
    previous.disabled=+month<=+monthStart(date(min));previous.onclick=()=>{month=new Date(Date.UTC(month.getUTCFullYear(),month.getUTCMonth()-1,1));render();popup.querySelector(".stay-calendar-nav:not(:disabled)")?.focus()};next.onclick=()=>{month=new Date(Date.UTC(month.getUTCFullYear(),month.getUTCMonth()+1,1));render();popup.querySelector(".stay-calendar-nav:last-child")?.focus()};header.append(previous,heading,next);popup.append(header);
    const grid=document.createElement("div");grid.className="stay-calendar-grid";["Mo","Tu","We","Th","Fr","Sa","Su"].forEach(day=>{const s=document.createElement("span");s.className="stay-calendar-weekday";s.textContent=day;grid.append(s)});
    const offset=(month.getUTCDay()+6)%7,last=new Date(Date.UTC(month.getUTCFullYear(),month.getUTCMonth()+1,0)).getUTCDate();
    for(let i=0;i<offset;i++)grid.append(document.createElement("span"));
    for(let i=1;i<=last;i++){
      const d=new Date(Date.UTC(month.getUTCFullYear(),month.getUTCMonth(),i)),value=iso(d),b=makeButton(String(i),"stay-calendar-day",dayName.format(d));
      b.dataset.date=value;b.disabled=value<min||!!(active.max&&value>active.max);
      if(value===today)b.classList.add("today");
      if(start&&end&&value>start&&value<end)b.classList.add("in-range");
      if(value===start||value===end)b.classList.add("range-edge");
      if(value===active.value){b.classList.add("selected");b.setAttribute("aria-pressed","true")}else b.setAttribute("aria-pressed","false");
      b.onclick=()=>{const input=active;input.value=value;const other=input.form.elements.endDate;if(input.name==="startDate"&&other.value&&other.value<=value)other.value="";input.dispatchEvent(new Event("input",{bubbles:true}));input.dispatchEvent(new Event("change",{bubbles:true}));close(true)};
      b.onkeydown=e=>{const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];if(!delta)return;e.preventDefault();const target=iso(new Date(+d+delta*dayMs));if(target<min)return;month=monthStart(date(target));render(target)};
      grid.append(b);
    }
    popup.append(grid);const footer=document.createElement("div");footer.className="stay-calendar-footer";const hint=document.createElement("span");hint.textContent="Choose "+label(active).toLowerCase()+" date";const dismiss=makeButton("Close","stay-calendar-close","Close calendar");dismiss.onclick=()=>close(true);footer.append(hint,dismiss);popup.append(footer);place();
    if(focusDate)popup.querySelector('[data-date="'+focusDate+'"]')?.focus();
  }
  for(const input of fields){
    const wrap=document.createElement("div");wrap.className="stay-calendar-field";input.before(wrap);wrap.append(input);
    const button=makeButton("","stay-calendar-trigger","Open "+label(input).toLowerCase()+" calendar");button.innerHTML='<i class="bi bi-calendar3" aria-hidden="true"></i>';button.setAttribute("aria-haspopup","dialog");button.setAttribute("aria-controls","stayCalendar");button.setAttribute("aria-expanded","false");wrap.append(button);
    button.onclick=()=>{if(active===input){close(true);return}close();active=input;trigger=button;month=monthStart(date(input.value&&input.value>=(input.min||today)?input.value:input.min||today));popup.hidden=false;button.setAttribute("aria-expanded","true");render();(popup.querySelector(".selected:not(:disabled)")||popup.querySelector(".stay-calendar-day:not(:disabled)")||popup.querySelector(".stay-calendar-nav:last-child"))?.focus()};
    input.addEventListener("keydown",e=>{if(e.key==="ArrowDown"&&e.altKey){e.preventDefault();button.click()}});
  }
  document.addEventListener("pointerdown",e=>{if(active&&!popup.contains(e.target)&&!trigger.contains(e.target))close()});
  document.addEventListener("keydown",e=>{if(active&&e.key==="Escape"){e.preventDefault();close(true)}});
  window.addEventListener("resize",place);window.addEventListener("scroll",place,true);
})();