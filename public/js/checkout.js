(() => {
  const form = document.getElementById("bookingForm");
  if(!form) return;
  const fields = form.elements;
  const button = form.querySelector('button[type="submit"]');
  const message = document.getElementById("paymentStatus");
  const rate = Math.round(Number(form.dataset.price) * 100);
  const configured = form.dataset.paymentConfigured === "true"; const today=new Date(Date.now()+330*60000).toISOString().slice(0,10);fields.startDate.min=today;
  const currency = new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2,minimumFractionDigits:0});
  const pending = "Check My Bookings before trying again. If debited, do not pay again. Keep your payment reference and contact support if confirmation is delayed.";
  const originalButton=button.innerHTML; let busy = false;
  function refresh() {
    const nights = Math.max(0, (fields.endDate.valueAsNumber - fields.startDate.valueAsNumber) / 86400000 || 0);
    const rooms=Number(fields.rooms?.value||1); const amount = rate * nights * rooms;
    fields.expectedAmount.value = String(amount);
    document.getElementById("nightsCount").textContent=String(nights); const roomCost=document.getElementById("roomCost");if(roomCost)roomCost.textContent=currency.format(amount/100); const rc=document.getElementById("roomsCount");if(rc)rc.textContent=String(rooms);
    document.getElementById("totalPriceLabel").value=currency.format(amount/100);
    fields.startDate.setCustomValidity(fields.startDate.value&&fields.startDate.value<today?"Choose a current or future check-in date.":"");fields.endDate.min=fields.startDate.value?new Date(fields.startDate.valueAsNumber+86400000).toISOString().slice(0,10):today;fields.endDate.setCustomValidity(fields.startDate.value && fields.endDate.value && !nights ? "Choose a checkout date after check-in." : "");
    button.disabled = busy || !window.Razorpay || !configured; button.setAttribute("aria-busy",String(busy)); button.innerHTML=busy?"<span class=\"action-spinner\" aria-hidden=\"true\"></span> Please wait…":originalButton;
  }
  form.addEventListener("input", refresh); refresh();
  if (!configured) message.textContent="Payments are unavailable in this preview. Review your dates and total.";
  else if (!window.Razorpay) message.textContent="Razorpay could not load. Refresh to retry.";
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (busy || !window.Razorpay || !configured || !form.reportValidity()) return;
    busy = true; refresh(); message.textContent = "Preparing paymentΓÇª";
    let verifying = false;
    try {
      const response = await fetch(form.action, { method: "POST", body: new URLSearchParams(new FormData(form)) });
      if (response.redirected) throw Error("Please sign in again.");
      const order = await response.json();
      if (!response.ok || response.status===202) throw Error(order.error); if(order.redirect)return location.replace(order.redirect);
      const checkout = new Razorpay({
        ...order,
        modal: { ondismiss() { if (verifying) return; message.textContent = "Checkout closed. " + pending; busy = false; refresh(); } },
        handler: async result => {
          if(verifying)return; verifying = true; message.textContent = "Verifying paymentΓÇª";
          try {
            const check = await fetch("/bookings/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(result) });
            const data = await check.json();
            if (check.ok && data.redirect) return location.replace(data.redirect);
          } catch { /* webhook can finish independently */ }
          message.textContent = pending + " Reference " + result.razorpay_payment_id;
        }
      });
      checkout.on("payment.failed", () => { message.textContent = "Payment attempt failed. " + pending; });
      message.textContent = form.dataset.testMode === "true" ? "Complete the test payment in Razorpay. For Netbanking, choose Success in the demo bank tab, then return here." : "Complete payment in Razorpay."; checkout.open();
    } catch (error) { busy = false; refresh(); message.textContent = error.message || "Could not open checkout. Please retry."; }
  });
})();