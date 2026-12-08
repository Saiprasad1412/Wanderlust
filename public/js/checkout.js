const form = document.getElementById('bookingForm');
const { startDate, endDate, breakfast, pickup, totalPriceInput } = form.elements;
const nightsCount = document.getElementById('nightsCount');
const breakfastCost = document.getElementById('breakfastCost');
const pickupCost = document.getElementById('pickupCost');
const totalPriceLabel = document.getElementById('totalPriceLabel');
const price = Number(form.dataset.price);
const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 });

function updateTotal() {
  const days = (endDate.valueAsNumber - startDate.valueAsNumber) / 86400000;
  const nights = days > 0 ? days : 0;
  const breakfastCharge = breakfast.checked ? 200 * nights : 0;
  const pickupCharge = pickup.checked ? 500 : 0;
  const total = Number((price * nights + breakfastCharge + pickupCharge).toFixed(2));
  endDate.setCustomValidity(startDate.value && endDate.value && !nights ? 'Check-out must be after check-in.' : '');
  nightsCount.textContent = nights;
  breakfastCost.textContent = currency.format(breakfastCharge);
  pickupCost.textContent = currency.format(pickupCharge);
  totalPriceLabel.value = currency.format(total);
  totalPriceInput.value = total;
}

form.addEventListener('input', updateTotal);
updateTotal();
