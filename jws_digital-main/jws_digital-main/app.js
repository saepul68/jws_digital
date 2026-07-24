// Unregister any active service workers on localhost to prevent origin interception
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then(function(registrations) {
    for (let registration of registrations) {
      registration.unregister().then(function(boolean) {
        console.log('Service worker unregistered:', boolean);
      });
    }
  });
}

// ==========================================
// CONSTANTS & INITIAL CONFIGURATION
// ==========================================
const DEFAULT_LAT = -6.3341;
const DEFAULT_LNG = 107.2932; // Telukjambe Timur, Karawang
const DEFAULT_LOC = "Telukjambe, Karawang";
const DEFAULT_METHOD = 20; // Kemenag RI

const LUXURIOUS_MOSQUES = [
  "assets/mosque-uae.png",       // Indeks 0 (UEA)
  "assets/mosque-turkey.png",    // Indeks 1 (Turki)
  "assets/mosque-morocco.png",   // Indeks 2 (Maroko)
  "assets/mosque-medina.png",    // Indeks 3 (Medina, Saudi Arabia)
  "assets/mosque-brunei.png",    // Indeks 4 (Brunei)
  "assets/mosque-indonesia.png"  // Indeks 5 (Bandung, Indonesia)
];

const ADHAN_SOURCES = {
  makkah: "https://www.islamcan.com/audio/adhan/azan2.mp3",
  madinah: "https://www.islamcan.com/audio/adhan/azan20.mp3",
  aqsa: "https://www.islamcan.com/audio/adhan/azan15.mp3",
  egypt: "https://www.islamcan.com/audio/adhan/azan3.mp3"
};

const POPULAR_CITIES_COORDS = {
  karawang: { lat: -6.3022, lng: 107.3046, name: "Karawang" },
  jakarta: { lat: -6.2088, lng: 106.8456, name: "Jakarta" },
  bandung: { lat: -6.9175, lng: 107.6191, name: "Bandung" },
  surabaya: { lat: -7.2575, lng: 112.7521, name: "Surabaya" },
  medan: { lat: 3.5952, lng: 98.6722, name: "Medan" },
  makassar: { lat: -5.1477, lng: 119.4327, name: "Makassar" },
  yogyakarta: { lat: -7.7956, lng: 110.3695, name: "Yogyakarta" },
  semarang: { lat: -6.9667, lng: 110.4167, name: "Semarang" }
};

// Map API prayer names to Indonesian display names (6 columns per reference photo)
const PRAYERS_CONFIG = [
  { key: "Fajr", label: "Subuh" },
  { key: "Sunrise", label: "Terbit" },
  { key: "Dhuhr", label: "Dzuhur" },
  { key: "Asr", label: "Ashar" },
  { key: "Maghrib", label: "Maghrib" },
  { key: "Isha", label: "Isya" }
];

// App State
let state = {
  latitude: parseFloat(localStorage.getItem("lat")) || DEFAULT_LAT,
  longitude: parseFloat(localStorage.getItem("lng")) || DEFAULT_LNG,
  locationName: localStorage.getItem("locationName") || DEFAULT_LOC,
  method: parseInt(localStorage.getItem("method")) || DEFAULT_METHOD,
  selectedAdhan: localStorage.getItem("selectedAdhan") || "makkah",
  volume: parseFloat(localStorage.getItem("volume")) || 0.8,
  adhanEnabled: localStorage.getItem("adhanEnabled") !== "false", // default ON
  timings: null,
  fetchedDateString: "", // Date string when times were fetched (for auto-updating)
  hijriDate: "",
  gregorianDate: "",
  nextPrayerName: "",
  nextPrayerTime: null,
  adhanPlaying: false,
  adhanTriggered: {}, // To prevent multiple adhan plays for the same prayer in a single day
  iqomahDelays: {
    Fajr: parseInt(localStorage.getItem("iqomah_Fajr")) || 12,
    Dhuhr: parseInt(localStorage.getItem("iqomah_Dhuhr")) || 10,
    Asr: parseInt(localStorage.getItem("iqomah_Asr")) || 10,
    Maghrib: parseInt(localStorage.getItem("iqomah_Maghrib")) || 8,
    Isha: parseInt(localStorage.getItem("iqomah_Isha")) || 10
  },
  iqomahActive: false,
  iqomahTimerId: null,
  iqomahOverlayTimeoutId: null,
  jamaahTimerId: null,
  jamaahActive: false,
  activities: [
    {
      name: localStorage.getItem("act_name_1") || "Kajian Tafsir Al-Qur'an",
      time: localStorage.getItem("act_time_1") || "Sabtu, Ba'da Subuh s.d Selesai"
    },
    {
      name: localStorage.getItem("act_name_2") || "Kajian Fiqih Kontemporer",
      time: localStorage.getItem("act_time_2") || "Ahad Pagi, 09.00 WIB s.d Selesai"
    },
    {
      name: localStorage.getItem("act_name_3") || "Tahsin & Tajwid Al-Qur'an",
      time: localStorage.getItem("act_time_3") || "Selasa, Ba'da Maghrib s.d Isya"
    }
  ],
  marqueeText: (localStorage.getItem("marqueeText") || "Selamat datang di Masjid Al-Musyawarah Telukjambe Karawang ★ Jangan lupa merapatkan dan meluruskan shaf shalat demi kesempurnaan berjamaah ★ Mohon menonaktifkan atau menyetel ponsel dalam mode hening selama berada di dalam masjid").replace(/\r?\n/g, " "),
  lastHour: -1,
  mosqueName: localStorage.getItem("mosqueName") || "Masjid Al-Musyawarah",
  mosqueAddress: localStorage.getItem("mosqueAddress") || "Jl. Raya Telukjambe, Timur Karawang - Jawa Barat",
  connectedSSID: localStorage.getItem("connectedSSID") || "Masjid_AlMusyawarah_HighSpeed"
};

// ==========================================
// DOM ELEMENTS
// ==========================================
const elLocationName = document.getElementById("currentLocationName");
const elDigitalClock = document.getElementById("digitalClock");
const elGregorianDate = document.getElementById("gregorianDate");
const elHijriDate = document.getElementById("hijriDate");
const elAmbientGlow = document.getElementById("ambientGlow");

// Action elements
const btnGeolocate = document.getElementById("btnGeolocate");
const btnSettingsToggle = document.getElementById("btnSettingsToggle");
const btnHeaderSettings = document.getElementById("btnHeaderSettings");
const btnCloseSettings = document.getElementById("btnCloseSettings");
const settingsPanel = document.getElementById("settingsPanel");
const citySearchInput = document.getElementById("citySearch");
const btnSearchCity = document.getElementById("btnSearchCity");
const popularCitySelect = document.getElementById("popularCitySelect");
const adhanSelect = document.getElementById("adhanSelect");
const methodSelect = document.getElementById("methodSelect");
const btnPlayTest = document.getElementById("btnPlayTest");
const volumeControl = document.getElementById("volumeControl");
const adhanAudio = document.getElementById("adhanAudio");
const btnForceSync = document.getElementById("btnForceSync");
const adhanToggle = document.getElementById("adhanToggle");

// ==========================================
// INITIALIZATION
// ==========================================
function init() {
  // Reset placeholder coordinates from previous geocoding bug
  if (state.latitude === 8.8888888 && state.longitude === 7.7777777) {
    state.latitude = DEFAULT_LAT;
    state.longitude = DEFAULT_LNG;
    state.locationName = DEFAULT_LOC;
    localStorage.setItem("lat", DEFAULT_LAT);
    localStorage.setItem("lng", DEFAULT_LNG);
    localStorage.setItem("locationName", DEFAULT_LOC);
  }

  // Sync state values to settings UI
  adhanSelect.value = state.selectedAdhan;
  methodSelect.value = state.method;
  volumeControl.value = state.volume;
  adhanAudio.volume = state.volume;
  adhanAudio.src = ADHAN_SOURCES[state.selectedAdhan];

  // Sync Iqomah settings to inputs
  document.getElementById("iqomahFajr").value = state.iqomahDelays.Fajr;

  // Sync adhan toggle state
  if (adhanToggle) {
    adhanToggle.checked = state.adhanEnabled;
    applyAdhanToggleUI(state.adhanEnabled);
  }
  document.getElementById("iqomahDhuhr").value = state.iqomahDelays.Dhuhr;
  document.getElementById("iqomahAsr").value = state.iqomahDelays.Asr;
  document.getElementById("iqomahMaghrib").value = state.iqomahDelays.Maghrib;
  document.getElementById("iqomahIsha").value = state.iqomahDelays.Isha;

  // Sync mosque identity inputs
  const inputMosqueName = document.getElementById("inputMosqueName");
  const inputMosqueAddress = document.getElementById("inputMosqueAddress");
  if (inputMosqueName) {
    inputMosqueName.value = state.mosqueName;
    document.getElementById("mosqueName").textContent = state.mosqueName;
  }
  if (inputMosqueAddress) {
    inputMosqueAddress.value = state.mosqueAddress;
    document.getElementById("mosqueAddress").textContent = state.mosqueAddress;
  }

  // Sync Wi-Fi inputs
  const wifiNetworkSelect = document.getElementById("wifiNetworkSelect");
  const wifiManualInput = document.getElementById("wifiManualInput");
  const wifiPasswordInput = document.getElementById("wifiPasswordInput");
  const btnConnectWifi = document.getElementById("btnConnectWifi");

  if (wifiNetworkSelect) {
    const presetOptions = Array.from(wifiNetworkSelect.options).map(o => o.value);
    if (presetOptions.includes(state.connectedSSID)) {
      wifiNetworkSelect.value = state.connectedSSID;
      wifiManualInput.classList.add("hidden");
    } else {
      wifiNetworkSelect.value = "custom";
      wifiManualInput.value = state.connectedSSID;
      wifiManualInput.classList.remove("hidden");
    }

    wifiNetworkSelect.addEventListener("change", (e) => {
      if (e.target.value === "custom") {
        wifiManualInput.classList.remove("hidden");
        wifiManualInput.value = "";
        wifiManualInput.focus();
      } else {
        wifiManualInput.classList.add("hidden");
      }
    });
  }

  // Event Listeners
  btnSettingsToggle.addEventListener("click", () => settingsPanel.classList.toggle("hidden"));
  if (btnHeaderSettings) {
    btnHeaderSettings.addEventListener("click", () => settingsPanel.classList.toggle("hidden"));
  }
  btnCloseSettings.addEventListener("click", () => settingsPanel.classList.add("hidden"));
  btnGeolocate.addEventListener("click", handleGeolocation);
  btnSearchCity.addEventListener("click", handleCitySearch);
  citySearchInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") handleCitySearch();
  });

  // Internet Connection Status Monitor
  window.addEventListener("online", updateConnectionStatus);
  window.addEventListener("offline", updateConnectionStatus);
  updateConnectionStatus();

  // Force Sync Button Click Listener
  if (btnForceSync) {
    btnForceSync.addEventListener("click", async () => {
      btnForceSync.innerHTML = `<div class="spinner" style="width: 14px; height: 14px; border-width: 2px; border-color: #000; margin-right: 0.5rem;"></div> &nbsp; Sinkronisasi...`;
      await fetchData();
      btnForceSync.innerHTML = `<i data-lucide="check" style="margin-right: 0.5rem;"></i> Sinkronisasi Selesai`;
      setTimeout(() => {
        btnForceSync.innerHTML = `<i data-lucide="refresh-cw" style="margin-right: 0.5rem;"></i> Sinkronisasi Internet`;
        lucide.createIcons();
      }, 2000);
      lucide.createIcons();
    });
  }

  if (popularCitySelect) {
    popularCitySelect.addEventListener("change", (e) => {
      const selectedCity = e.target.value;
      if (selectedCity) {
        citySearchInput.value = selectedCity;
        handleCitySearch();
        popularCitySelect.value = ""; // Reset dropdown selection after search
      }
    });
  }
  
  adhanSelect.addEventListener("change", (e) => {
    state.selectedAdhan = e.target.value;
    localStorage.setItem("selectedAdhan", state.selectedAdhan);
    adhanAudio.src = ADHAN_SOURCES[state.selectedAdhan];
    if (state.adhanPlaying) {
      adhanAudio.play();
    }
  });

  methodSelect.addEventListener("change", (e) => {
    state.method = parseInt(e.target.value);
    localStorage.setItem("method", state.method);
    fetchData();
  });

  volumeControl.addEventListener("input", (e) => {
    state.volume = parseFloat(e.target.value);
    localStorage.setItem("volume", state.volume);
    adhanAudio.volume = state.volume;
  });

  btnPlayTest.addEventListener("click", toggleTestAdhan);

  // Adzan ON/OFF toggle listener
  if (adhanToggle) {
    adhanToggle.addEventListener("change", () => {
      state.adhanEnabled = adhanToggle.checked;
      localStorage.setItem("adhanEnabled", state.adhanEnabled);
      applyAdhanToggleUI(state.adhanEnabled);
      if (!state.adhanEnabled && state.adhanPlaying) {
        stopAdzan();
      }
    });
  }

  // Bind change listeners to Iqomah inputs
  ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"].forEach(prayer => {
    const inputEl = document.getElementById(`iqomah${prayer}`);
    if (inputEl) {
      inputEl.addEventListener("change", (e) => {
        const val = Math.max(1, Math.min(30, parseInt(e.target.value) || 1));
        e.target.value = val;
        state.iqomahDelays[prayer] = val;
        localStorage.setItem(`iqomah_${prayer}`, val);
      });
    }
  });

  // Skip Iqomah click (skip = lewati jeda, TIDAK munculkan notif jamaah)
  const btnSkipIqomah = document.getElementById("btnSkipIqomah");
  if (btnSkipIqomah) {
    btnSkipIqomah.addEventListener("click", () => {
      closeIqomah(false); // false = skip, jangan tampilkan jamaah
      stopAdzan();
    });
  }

  // Skip Jamaah click
  const btnSkipJamaah = document.getElementById("btnSkipJamaah");
  if (btnSkipJamaah) {
    btnSkipJamaah.addEventListener("click", () => {
      closeJamaah();
    });
  }

  // Mosque Identity change listeners
  if (inputMosqueName) {
    inputMosqueName.addEventListener("input", (e) => {
      state.mosqueName = e.target.value;
      localStorage.setItem("mosqueName", e.target.value);
      const displayEl = document.getElementById("mosqueName");
      if (displayEl) displayEl.textContent = e.target.value;
    });
  }

  if (inputMosqueAddress) {
    inputMosqueAddress.addEventListener("input", (e) => {
      state.mosqueAddress = e.target.value;
      localStorage.setItem("mosqueAddress", e.target.value);
      const displayEl = document.getElementById("mosqueAddress");
      if (displayEl) displayEl.textContent = e.target.value;
    });
  }

  // Wi-Fi Connection Click handler (simulating connection)
  if (btnConnectWifi) {
    btnConnectWifi.addEventListener("click", () => {
      let targetSSID = wifiNetworkSelect.value;
      if (targetSSID === "custom") {
        targetSSID = wifiManualInput.value.trim();
      }
      if (!targetSSID) {
        alert("Pilih atau masukkan nama SSID Wi-Fi terlebih dahulu.");
        return;
      }

      // Simulate connection loading state
      btnConnectWifi.disabled = true;
      btnConnectWifi.innerHTML = `<div class="spinner" style="width: 14px; height: 14px; border-width: 2px; border-color: #000;"></div> &nbsp; Menyambungkan...`;
      
      setTimeout(() => {
        state.connectedSSID = targetSSID;
        localStorage.setItem("connectedSSID", targetSSID);
        
        // Show success state on button
        btnConnectWifi.innerHTML = `<i data-lucide="check"></i> Terhubung`;
        lucide.createIcons();

        // Update connection display status in the header
        updateConnectionStatus();

        setTimeout(() => {
          btnConnectWifi.disabled = false;
          btnConnectWifi.innerHTML = `Hubungkan`;
          wifiPasswordInput.value = ""; // Clear password input
        }, 1500);
      }, 1500);
    });
  }

  // Core Loops
  setInterval(updateClock, 1000);
  updateClock();

  // Load initial data
  fetchData();

  // Render initial activities
  renderActivities();

  // Activities inputs change listeners
  [1, 2, 3].forEach(idx => {
    const inputName = document.getElementById(`actName${idx}`);
    const inputTime = document.getElementById(`actTime${idx}`);

    if (inputName) {
      inputName.addEventListener("input", (e) => {
        state.activities[idx - 1].name = e.target.value;
        localStorage.setItem(`act_name_${idx}`, e.target.value);
        const displayEl = document.getElementById(`activityName${idx}`);
        if (displayEl) displayEl.textContent = e.target.value;
      });
    }

    if (inputTime) {
      inputTime.addEventListener("input", (e) => {
        state.activities[idx - 1].time = e.target.value;
        localStorage.setItem(`act_time_${idx}`, e.target.value);
        const displayEl = document.getElementById(`activityTime${idx}`);
        if (displayEl) displayEl.textContent = e.target.value;
      });
    }
  });

  // Render initial marquee
  renderMarquee();

  // Marquee input change listener
  const marqueeInput = document.getElementById("marqueeInput");
  if (marqueeInput) {
    marqueeInput.addEventListener("input", (e) => {
      const cleanVal = e.target.value.replace(/\r?\n/g, " ");
      state.marqueeText = cleanVal;
      localStorage.setItem("marqueeText", cleanVal);
      renderMarquee();
    });
  }

  // Start Slide Carousel
  startCarousel();
  updateHourlyBackground();
}

// ==========================================
// CLOCK & FORMATTER UTILITIES
// ==========================================
function updateClock() {
  const now = new Date();
  
  // Format Digital Clock: HH:MM:SS (Orbitron font)
  const hrs = String(now.getHours()).padStart(2, '0');
  const mins = String(now.getMinutes()).padStart(2, '0');
  const secs = String(now.getSeconds()).padStart(2, '0');
  elDigitalClock.textContent = `${hrs}:${mins}:${secs}`;

  // Format Gregorian Date: e.g., "Minggu, 3 Desember 2023"
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  elGregorianDate.textContent = now.toLocaleDateString('id-ID', options);

  // Automatic daily schedule update check
  const todayStr = now.toDateString();
  if (state.timings && state.fetchedDateString && state.fetchedDateString !== todayStr) {
    console.log("Tanggal berubah. Memperbarui jadwal shalat otomatis oleh sistem...");
    fetchData();
    return; // Skip updateCountdown on this tick to avoid racing against new fetch
  }

  // Update Countdown and active card highlight
  if (state.timings) {
    updateCountdown(now);
  }

  // Update background dynamically every hour
  updateHourlyBackground();
}

// Helper to check if location is in Telukjambe / Karawang
function isKarawangLocation(lat, lng, name) {
  const isNearKarawangCoords = Math.abs(lat - DEFAULT_LAT) < 0.15 && Math.abs(lng - DEFAULT_LNG) < 0.15;
  const isKarawangName = name.toLowerCase().includes("karawang") || name.toLowerCase().includes("telukjambe");
  return isNearKarawangCoords || isKarawangName;
}

// ==========================================
// DATA FETCHING & API HANDLING
// ==========================================
async function fetchData() {
  try {
    const isKarawang = isKarawangLocation(state.latitude, state.longitude, state.locationName);
    
    // Sourcing parameters: Karawang uses its actual coordinates and +2 minutes Kemenag safety buffer (ihtiyati)
    const fetchLat = state.latitude;
    const fetchLng = state.longitude;
    const tuneParam = isKarawang ? "&tune=2,2,2,2,2,2,2,2,2" : "";

    // Format local date as DD-MM-YYYY to query the correct local day
    const now = new Date();
    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const year = now.getFullYear();
    const dateString = `${day}-${month}-${year}`;

    // 1. Fetch Prayer Times
    const response = await fetch(
      `https://api.aladhan.com/v1/timings/${dateString}?latitude=${fetchLat}&longitude=${fetchLng}&method=${state.method}${tuneParam}`
    );
    const result = await response.json();
    
    if (result.code === 200 && result.data) {
      state.timings = result.data.timings;
      state.fetchedDateString = now.toDateString(); // Store the date of data fetch
      
      // Extract dates
      const hijri = result.data.date.hijri;
      state.hijriDate = `${hijri.day} ${hijri.month.en} ${hijri.year} H`;
      elHijriDate.textContent = state.hijriDate;
      
      // Save location label info with adjustment badge if tuned
      const adjustmentBadge = isKarawang ? ' <span class="adjustment-badge" title="Jadwal resmi Kemenag Karawang (ihtiyati +2m)">Kemenag</span>' : '';
      elLocationName.innerHTML = `${state.locationName}${adjustmentBadge}`;
      updateConnectionStatus();
      
      // Render times to static boxes
      renderPrayerGrid();
      
      // Calculate next prayer immediately
      updateCountdown(new Date());
    } else {
      throw new Error("Gagal memuat data dari server API.");
    }
  } catch (error) {
    console.error("API error:", error);
  }
}

// ==========================================
// GEOLOCATION & CITY SEARCH LOGIC
// ==========================================
function handleGeolocation() {
  if (!navigator.geolocation) {
    alert("Geolocation tidak didukung oleh browser Anda.");
    return;
  }

  btnGeolocate.innerHTML = `<div class="spinner" style="width: 14px; height: 14px; border-width: 2px; border-color: #000;"></div>`;
  
  navigator.geolocation.getCurrentPosition(
    async (position) => {
      state.latitude = position.coords.latitude;
      state.longitude = position.coords.longitude;
      
      // Reverse geocoding to get city name
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${state.latitude}&lon=${state.longitude}&zoom=10`
        );
        const geoData = await res.json();
        const address = geoData.address || {};
        state.locationName = address.city || address.town || address.state || "Lokasi Anda";
      } catch (err) {
        state.locationName = `Koordinat: ${state.latitude.toFixed(2)}, ${state.longitude.toFixed(2)}`;
      }

      // Save to storage
      localStorage.setItem("lat", state.latitude);
      localStorage.setItem("lng", state.longitude);
      localStorage.setItem("locationName", state.locationName);

      btnGeolocate.innerHTML = `<i data-lucide="locate"></i>`;
      lucide.createIcons();
      fetchData();
    },
    (error) => {
      console.warn("Geolocation error:", error);
      btnGeolocate.innerHTML = `<i data-lucide="locate"></i>`;
      lucide.createIcons();
      alert("Tidak dapat mendeteksi lokasi otomatis. Silakan cari kota Anda melalui Pengaturan.");
    },
    { enableHighAccuracy: true, timeout: 8000 }
  );
}

async function handleCitySearch() {
  const query = citySearchInput.value.trim();
  if (!query) {
    alert("Ketikkan nama kota terlebih dahulu.");
    return;
  }

  btnSearchCity.innerHTML = `<div class="spinner" style="width: 14px; height: 14px; border-width: 2px;"></div>`;
  
  try {
    let lat, lng, cityName;
    
    // Check if the query is in our local dictionary of popular Indonesian cities
    const cleanQuery = query.toLowerCase();
    if (POPULAR_CITIES_COORDS[cleanQuery]) {
      const cityData = POPULAR_CITIES_COORDS[cleanQuery];
      lat = cityData.lat;
      lng = cityData.lng;
      cityName = cityData.name;
    } else {
      // Use Nominatim search API for geocoding
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=id&limit=1`,
        { headers: { "User-Agent": "JadwalShalatKiosk/1.0" } }
      );
      const data = await res.json();
      
      if (data && data.length > 0) {
        lat = parseFloat(data[0].lat);
        lng = parseFloat(data[0].lon);
        cityName = data[0].name || query.charAt(0).toUpperCase() + query.slice(1);
      } else {
        throw new Error("Kota tidak ditemukan di peta");
      }
    }

    state.latitude = lat;
    state.longitude = lng;
    state.locationName = cityName;

    // Save
    localStorage.setItem("lat", state.latitude);
    localStorage.setItem("lng", state.longitude);
    localStorage.setItem("locationName", state.locationName);

    // Call fetchData to query Aladhan API with proper coords
    await fetchData();

    citySearchInput.value = "";
    settingsPanel.classList.add("hidden");
  } catch (err) {
    console.error("Search error:", err);
    alert(err.message || "Kota tidak ditemukan atau terjadi kesalahan jaringan. Silakan coba lagi.");
  } finally {
    btnSearchCity.innerHTML = `<i data-lucide="arrow-right"></i>`;
    lucide.createIcons();
  }
}

// ==========================================
// RENDER UI & CARD TEMPLATES
// ==========================================
function renderPrayerGrid() {
  if (!state.timings) return;
  
  PRAYERS_CONFIG.forEach(prayer => {
    const timeVal = state.timings[prayer.key];
    if (!timeVal) return;

    // Remove time zone notation if present e.g. "04:30 (WIB)" -> "04:30"
    const cleanedTime = timeVal.split(" ")[0];
    const el = document.getElementById(`time-${prayer.key.toLowerCase()}`);
    if (el) {
      el.textContent = cleanedTime;
    }
  });
}

// ==========================================
// COUNTDOWN TIMER & DYNAMIC THEMES
// ==========================================
function updateCountdown(now) {
  if (!state.timings) return;

  const prayerTimesList = [];
  
  // Parse all daily prayer times into Date objects
  PRAYERS_CONFIG.forEach(prayer => {
    const timeVal = state.timings[prayer.key];
    if (!timeVal) return;

    const [hours, minutes] = timeVal.split(" ")[0].split(":").map(Number);
    const dateObj = new Date(now);
    dateObj.setHours(hours, minutes, 0, 0);
    
    prayerTimesList.push({
      key: prayer.key,
      label: prayer.label,
      date: dateObj
    });
  });

  // Sort chronologically
  prayerTimesList.sort((a, b) => a.date - b.date);

  // Find next upcoming prayer
  let nextPrayer = prayerTimesList.find(p => p.date > now);
  
  // If all prayers today have passed, the next prayer is Fajr tomorrow
  if (!nextPrayer) {
    const fajrToday = prayerTimesList.find(p => p.key === "Fajr");
    const fajrTomorrow = new Date(fajrToday.date);
    fajrTomorrow.setDate(fajrTomorrow.getDate() + 1);
    
    nextPrayer = {
      key: "Fajr",
      label: "Subuh",
      date: fajrTomorrow
    };
  }

  // Find active prayer
  let activePrayer = null;
  const nextIndex = prayerTimesList.findIndex(p => p.key === nextPrayer.key);
  if (nextIndex === 0 || nextIndex === -1) {
    activePrayer = prayerTimesList[prayerTimesList.length - 1]; // Isha
  } else {
    activePrayer = prayerTimesList[nextIndex - 1];
  }

  // Update Body Background color overlay
  updateBodyTheme(activePrayer.key);

  // Highlight active prayer box in bottom bar
  document.querySelectorAll(".prayer-col").forEach(c => c.classList.remove("active"));
  const activeCard = document.getElementById(`card-${activePrayer.key.toLowerCase()}`);
  if (activeCard) {
    activeCard.classList.add("active");
  }

  // Robust check for Adzan trigger: check if any prayer today has arrived/passed and not yet triggered
  prayerTimesList.forEach(p => {
    if (p.key === "Sunrise") return; // Skip Sunrise adzan
    
    const todayStr = now.toDateString();
    const triggerKey = todayStr + "_" + p.key;
    
    // If now is past the prayer time, and it hasn't been triggered today
    if (now >= p.date && !state.adhanTriggered[triggerKey]) {
      const thirtyMins = 30 * 60 * 1000;
      // Trigger if it's less than 30 minutes late (to prevent playing adzan randomly on reload)
      if (now - p.date < thirtyMins) {
        state.adhanTriggered[triggerKey] = true;
        triggerAdzan(p.key, p.label);
      } else {
        // Mark as triggered anyway so it doesn't trigger later
        state.adhanTriggered[triggerKey] = true;
      }
    }
  });

  state.nextPrayerName = nextPrayer.label;
  state.nextPrayerTime = nextPrayer.date;
}

function updateBodyTheme(prayerKey) {
  document.body.className = "theme-kiosk"; // Maintain base kiosk class
  
  switch (prayerKey) {
    case "Fajr":
      document.body.classList.add("theme-fajr");
      break;
    case "Sunrise":
    case "Dhuhr":
      document.body.classList.add("theme-dhuhr");
      break;
    case "Asr":
      document.body.classList.add("theme-asr");
      break;
    case "Maghrib":
      document.body.classList.add("theme-maghrib");
      break;
    case "Isha":
      document.body.classList.add("theme-isha");
      break;
  }
}

// ==========================================
// ADHAN ON/OFF TOGGLE UI HELPER
// ==========================================
function applyAdhanToggleUI(enabled) {
  const label     = document.getElementById('adhanToggleLabel');
  const note      = document.getElementById('adhanToggleNote');
  const toggleRow = document.querySelector('.adzan-toggle-row');
  const adhanVoiceGroup   = adhanSelect ? adhanSelect.closest('.setting-group') : null;
  const audioControlGroup = btnPlayTest  ? btnPlayTest.closest('.setting-group')  : null;

  if (label) {
    label.textContent = enabled ? 'Aktif' : 'Mati';
    label.style.color = enabled ? '#22c55e' : 'rgba(255,255,255,0.35)';
  }

  if (note) {
    note.textContent = enabled
      ? 'Suara adzan akan berbunyi saat waktu shalat tiba.'
      : 'Suara adzan dimatikan. Overlay iqomah tetap berjalan.';
    note.style.color = enabled ? '' : '#f87171';
  }

  if (toggleRow) {
    toggleRow.style.borderColor = enabled
      ? 'rgba(34, 197, 94, 0.35)'
      : 'rgba(255,255,255,0.08)';
  }

  // Dim the voice selector & volume/play controls when OFF
  [adhanVoiceGroup, audioControlGroup].forEach(grp => {
    if (!grp) return;
    if (enabled) {
      grp.classList.remove('adhan-muted');
    } else {
      grp.classList.add('adhan-muted');
    }
  });
}

// ==========================================
// ADHAN AUDIO CONTROLLER & IQOMAH COUNTDOWN
// ==========================================
function triggerAdzan(prayerKey, prayerLabel) {
  // Automatically play Adhan audio
  playAdzan();
  
  // Show full screen Iqomah countdown overlay
  startIqomahCountdown(prayerKey, prayerLabel);
}

function playAdzan() {
  // Respect the ON/OFF toggle — skip play if adhan is disabled
  if (!state.adhanEnabled) {
    console.log("Adzan dimatikan (OFF) — tidak diputar.");
    return;
  }
  adhanAudio.src = ADHAN_SOURCES[state.selectedAdhan];
  adhanAudio.volume = state.volume;
  adhanAudio.play()
    .then(() => {
      state.adhanPlaying = true;
      btnPlayTest.innerHTML = `<i data-lucide="square"></i> Hentikan`;
      lucide.createIcons();
    })
    .catch(e => {
      console.warn("Audio autoplay blocked:", e);
    });
}

function stopAdzan() {
  adhanAudio.pause();
  adhanAudio.currentTime = 0;
  state.adhanPlaying = false;
  btnPlayTest.innerHTML = `<i data-lucide="play"></i> Tes Suara`;
  lucide.createIcons();
}

function toggleTestAdhan() {
  if (state.adhanPlaying) {
    stopAdzan();
  } else {
    playAdzan();
  }
}

function startIqomahCountdown(prayerKey, prayerLabel) {
  // Clear any existing iqomah timers
  if (state.iqomahTimerId) {
    clearInterval(state.iqomahTimerId);
    state.iqomahTimerId = null;
  }
  if (state.iqomahOverlayTimeoutId) {
    clearTimeout(state.iqomahOverlayTimeoutId);
    state.iqomahOverlayTimeoutId = null;
  }

  state.iqomahActive = true;
  const overlay = document.getElementById("iqomahOverlay");
  const timerDisplay = document.getElementById("iqomahTimer");
  const prayerNameDisplay = document.getElementById("iqomahPrayerName");

  if (!overlay || !timerDisplay || !prayerNameDisplay) return;

  prayerNameDisplay.textContent = prayerLabel;
  overlay.classList.remove("hidden");
  timerDisplay.classList.remove("sholat-time");

  const minutes = state.iqomahDelays[prayerKey] || 10;
  let remainingSeconds = minutes * 60;

  const updateDisplay = () => {
    const mins = String(Math.floor(remainingSeconds / 60)).padStart(2, '0');
    const secs = String(remainingSeconds % 60).padStart(2, '0');
    timerDisplay.textContent = `${mins}:${secs}`;
  };

  updateDisplay();

  state.iqomahTimerId = setInterval(() => {
    remainingSeconds--;
    if (remainingSeconds < 0) {
      clearInterval(state.iqomahTimerId);
      state.iqomahTimerId = null;
      stopAdzan();

      // Tutup overlay iqomah, lalu tampilkan notifikasi sholat berjamaah
      closeIqomah(true, prayerLabel);
    } else {
      updateDisplay();
    }
  }, 1000);
}

/**
 * Tutup overlay iqomah.
 * @param {boolean} showJamaah - Jika true, tampilkan notifikasi sholat berjamaah setelahnya.
 * @param {string}  prayerLabel - Nama shalat untuk ditampilkan di overlay jamaah.
 */
function closeIqomah(showJamaah = false, prayerLabel = '') {
  if (state.iqomahTimerId) {
    clearInterval(state.iqomahTimerId);
    state.iqomahTimerId = null;
  }
  if (state.iqomahOverlayTimeoutId) {
    clearTimeout(state.iqomahOverlayTimeoutId);
    state.iqomahOverlayTimeoutId = null;
  }
  state.iqomahActive = false;
  const overlay = document.getElementById("iqomahOverlay");
  if (overlay) {
    overlay.classList.add("hidden");
  }

  // Setelah overlay iqomah tutup (fade 600ms), tampilkan notifikasi jamaah
  if (showJamaah && prayerLabel) {
    setTimeout(() => {
      showJamaahNotification(prayerLabel);
    }, 650);
  }
}

// ==========================================
// SHOLAT BERJAMAAH NOTIFICATION
// ==========================================
const JAMAAH_DISPLAY_SECONDS = 10 * 60; // 10 menit

function showJamaahNotification(prayerLabel) {
  // Clear any existing jamaah timer
  if (state.jamaahTimerId) {
    clearInterval(state.jamaahTimerId);
    state.jamaahTimerId = null;
  }

  const overlay        = document.getElementById("jamaahOverlay");
  const prayerNameEl   = document.getElementById("jamaahPrayerName");
  const countdownEl    = document.getElementById("jamaahCountdown");

  if (!overlay || !prayerNameEl || !countdownEl) return;

  // Set prayer name
  prayerNameEl.textContent = prayerLabel;

  // Reset & show overlay
  state.jamaahActive = true;
  overlay.classList.remove("hidden");

  // Reinitialise the card animation on every show
  const card = overlay.querySelector(".jamaah-card");
  if (card) {
    card.style.animation = "none";
    void card.offsetWidth; // force reflow
    card.style.animation = "";
  }

  let remaining = JAMAAH_DISPLAY_SECONDS;

  const updateCountdown = () => {
    const m = String(Math.floor(remaining / 60)).padStart(2, '0');
    const s = String(remaining % 60).padStart(2, '0');
    countdownEl.textContent = `${m}:${s}`;
  };

  updateCountdown();

  state.jamaahTimerId = setInterval(() => {
    remaining--;
    if (remaining < 0) {
      clearInterval(state.jamaahTimerId);
      state.jamaahTimerId = null;
      closeJamaah();
    } else {
      updateCountdown();
    }
  }, 1000);
}

function closeJamaah() {
  if (state.jamaahTimerId) {
    clearInterval(state.jamaahTimerId);
    state.jamaahTimerId = null;
  }
  state.jamaahActive = false;
  const overlay = document.getElementById("jamaahOverlay");
  if (overlay) {
    overlay.classList.add("hidden");
  }
}

// ==========================================
// CAROUSEL LOGIC
// ==========================================
let currentSlide = 0;
let slideInterval;

function startCarousel() {
  const slides = document.querySelectorAll(".carousel-slides .slide");
  if (slides.length <= 1) return;
  
  const nextBtn = document.getElementById("nextSlide");
  const prevBtn = document.getElementById("prevSlide");

  const changeSlide = (direction) => {
    slides[currentSlide].classList.remove("active");
    if (direction === "next") {
      currentSlide = (currentSlide + 1) % slides.length;
    } else {
      currentSlide = (currentSlide - 1 + slides.length) % slides.length;
    }
    slides[currentSlide].classList.add("active");
  };

  slideInterval = setInterval(() => changeSlide("next"), 12000);

  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      clearInterval(slideInterval);
      changeSlide("next");
      slideInterval = setInterval(() => changeSlide("next"), 12000);
    });
  }

  if (prevBtn) {
    prevBtn.addEventListener("click", () => {
      clearInterval(slideInterval);
      changeSlide("prev");
      slideInterval = setInterval(() => changeSlide("next"), 12000);
    });
  }
}

// Background Carousel - Update Background Hourly
function updateHourlyBackground() {
  const now = new Date();
  const currentHour = now.getHours();
  
  if (state.lastHour !== currentHour) {
    state.lastHour = currentHour;
    const mosqueIndex = currentHour % LUXURIOUS_MOSQUES.length;
    const bgImage = LUXURIOUS_MOSQUES[mosqueIndex];
    
    const slides = document.querySelectorAll(".carousel-slides .slide");
    slides.forEach(slide => {
      slide.style.backgroundImage = `linear-gradient(rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.6)), url('${bgImage}')`;
    });
    console.log(`Background diperbarui otomatis untuk jam ${currentHour}:00 menggunakan ${bgImage}`);
  }
}

// Helper to update Internet Connection Status Indicator on UI
function updateConnectionStatus() {
  const elStatus = document.getElementById("connectionStatus");
  if (!elStatus) return;

  const latText = state.latitude.toFixed(4);
  const lngText = state.longitude.toFixed(4);
  const coordText = `LAT: ${latText} | LNG: ${lngText}`;

  if (navigator.onLine) {
    elStatus.className = "status-indicator online";
    elStatus.querySelector(".status-text").textContent = coordText;
    
    // Automatically re-fetch prayer times if they failed to load due to offline state
    if (!state.timings) {
      fetchData();
    }
  } else {
    elStatus.className = "status-indicator offline";
    elStatus.querySelector(".status-text").textContent = coordText;
  }
}

// Helper to render and sync activities on main UI and settings
function renderActivities() {
  state.activities.forEach((act, idx) => {
    const elName = document.getElementById(`activityName${idx + 1}`);
    const elTime = document.getElementById(`activityTime${idx + 1}`);
    if (elName) elName.textContent = act.name;
    if (elTime) elTime.textContent = act.time;

    const inputName = document.getElementById(`actName${idx + 1}`);
    const inputTime = document.getElementById(`actTime${idx + 1}`);
    if (inputName) inputName.value = act.name;
    if (inputTime) inputTime.value = act.time;
  });
}

// Helper to render and sync marquee on main UI and settings
function renderMarquee() {
  const container = document.getElementById("marqueeText");
  const input = document.getElementById("marqueeInput");
  if (!container) return;

  const textVal = state.marqueeText;
  container.innerHTML = `
    <span>${textVal}</span>
    <span class="star">★</span>
    <span>${textVal}</span>
    <span class="star">★</span>
  `;

  if (input) {
    input.value = textVal;
  }
}

// Run on page load
window.onload = init;
