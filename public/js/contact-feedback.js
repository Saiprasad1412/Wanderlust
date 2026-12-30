(()=>{const form=document.getElementById("feedbackForm");if(!form)return;
const topic=document.getElementById("feedbackTopic"),message=document.getElementById("feedbackMessage"),status=document.getElementById("feedbackStatus");
form.addEventListener("submit",async e=>{e.preventDefault();const text=message.value.trim();if(!text)return;const email=form.dataset.supportEmail,subject="WanderLust: "+topic.value;
 if(email){window.location.href="mailto:"+email+"?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(text);status.textContent="Email draft prepared.";return}
 try{await navigator.clipboard.writeText(subject+"\n\n"+text);status.textContent="Feedback copied."}catch{message.focus();message.select();status.textContent="Select and copy your feedback."}
});
})();