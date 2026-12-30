const mapElement = document.getElementById('map');
const mapStatus = document.getElementById('mapStatus');

async function loadAreaMap() {
  try {
    const area = JSON.parse(mapElement.dataset.area || "null"); let location; if (Array.isArray(area)) location={lat:area[0],lon:area[1]}; else { const settings = new URLSearchParams({ format: 'json', q: mapElement.dataset.location, limit: '1' });
    const response = await fetch('https://nominatim.openstreetmap.org/search?' + settings, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error('Geocoding unavailable');
    [location] = await response.json(); }
    if (!location || !window.L) throw new Error('Map unavailable');

    const coordinates = [location.lat, location.lon];
    mapStatus.hidden = true;
    const map = L.map(mapElement, { scrollWheelZoom: true, dragging: true, touchZoom: true, doubleClickZoom: true }).setView(coordinates, 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    const pin = document.createElement('span');
    pin.textContent = mapElement.dataset.location;
    L.marker(coordinates, { alt: mapElement.dataset.location }).addTo(map).bindPopup(pin);
  } catch {
    mapStatus.hidden = false;
    mapStatus.textContent = 'The map is unavailable. You can still open directions in Google Maps.';
  }
}

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    loadAreaMap();
  }, { rootMargin: '200px' });
  observer.observe(mapElement);
} else {
  loadAreaMap();
}
