(()=>{
 const form=document.querySelector(".stay-book-form");if(!form)return;
 const checkIn=form.elements.startDate,checkOut=form.elements.endDate,estimate=form.querySelector(".stay-estimate"),nightsLabel=document.querySelector("#stayNightCount"),totalLabel=document.querySelector("#stayNightTotal");
 const today=new Date(Date.now()+330*60000).toISOString().slice(0,10),currency=new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2,minimumFractionDigits:0});
 checkIn.min=today;
 function update(){
    const validStart=checkIn.value&&checkIn.value>=today;
    const next=validStart?new Date(checkIn.valueAsNumber+86400000).toISOString().slice(0,10):new Date(Date.parse(today)+86400000).toISOString().slice(0,10);
    checkOut.min=next;checkIn.setCustomValidity(checkIn.value&&!validStart?"Choose today or a future check-in date.":"");
    const nights=(checkOut.valueAsNumber-checkIn.valueAsNumber)/86400000;
    const valid=validStart&&checkOut.value&&nights>=1;
    checkOut.setCustomValidity(checkOut.value&&validStart&&nights<1?"Check-out must be after check-in.":"");
    estimate.hidden=!valid;if(valid){nightsLabel.textContent=nights+" "+(nights===1?"night":"nights")+" × "+currency.format(Number(form.dataset.nightlyRate));totalLabel.textContent=currency.format(Math.round(Number(form.dataset.nightlyRate)*100)*nights/100);}
 }
 form.addEventListener("input",update);update();
})();