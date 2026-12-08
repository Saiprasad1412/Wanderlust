(() => {
  const form = document.getElementById("bookingForm");
  const fields = form.elements;
  const button = form.querySelector('button[type="submit"]');
  const message = document.getElementById("paymentStatus");
  const rate = Math.round(Number(fields.expectedAmount.dataset.price) * 100);
  const pending = "Check My Bookings before trying again. If debited, do not pay again. Keep your payment reference and contact support if confirmation is delayed.";
  let busy = false;
  function refresh() {
    const nights = Math.max(0, (fields.endDate.valueAsNumber - fields.startDate.valueAsNumber) / 86400000 || 0);
    const breakfast = document.getElementById("breakfast").checked ? 200 * nights : 0;
    const pickup = document.getElementById("pickup").checked ? 500 : 0;
    const amount = rate * nights + (breakfast + pickup) * 100;
    fields.expectedAmount.value = String(amount);
    for (const [id, value] of Object.entries({ nightsCount: nights, breakfastCost: breakfast,
      pickupCost: pickup, totalPriceLabel: (amount / 100).toFixed(2) })) {
      document.getElementById(id).textContent = value;
    }
    fields.endDate.setCustomValidity(nights ? "" : "Choose a checkout date after check-in.");
    button.disabled = busy || !window.Razorpay;
  }
  form.addEventListener("input", refresh);
  refresh();
  if (!window.Razorpay) message.textContent = "Razorpay could not load. Refresh to retry.";
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (busy || !window.Razorpay) return;
    busy = true;
    refresh();
    message.textContent = "Preparing payment…";
    let verifying = false;
    try {
      const response = await fetch(form.action, { method: "POST", body: new URLSearchParams(new FormData(form)) });
      if (response.redirected) throw Error("Please sign in again.");
      const order = await response.json();
      if (!response.ok) throw Error(order.error);
      const checkout = new Razorpay({
        ...order,
        modal: { ondismiss() {
          if (verifying) return;
          message.textContent = "Checkout closed. " + pending;
          busy = false;
          refresh();
        } },
        handler: async result => {
          verifying = true;
          message.textContent = "Verifying payment…";
          try {
            const check = await fetch("/bookings/verify", { method: "POST",
              headers: { "Content-Type": "application/json" }, body: JSON.stringify(result) });
            const data = await check.json();
            if (check.ok && data.redirect) return location.replace(data.redirect);
          } catch { /* The webhook can finish confirmation independently. */ }
          message.textContent = pending + " Reference " + result.razorpay_payment_id;
        }
      });
      checkout.on("payment.failed", () => { message.textContent = "Payment attempt failed. " + pending; });
      message.textContent = "Complete payment in Razorpay.";
      checkout.open();
    } catch (error) {
      busy = false;
      refresh();
      message.textContent = error.message || "Could not open checkout. Please retry.";
    }
  });
})();
