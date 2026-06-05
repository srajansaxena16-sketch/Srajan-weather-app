const GRADIENTS = {
  clear_day:    'linear-gradient(135deg, #38bdf8, #3b82f6, #4f46e5)',
  clear_night:  'linear-gradient(135deg, #1e1b4b, #312e81, #0f172a)',
  cloudy:       'linear-gradient(135deg, #94a3b8, #64748b, #334155)',
  fog:          'linear-gradient(135deg, #cbd5e1, #94a3b8, #475569)',
  drizzle:      'linear-gradient(135deg, #64748b, #3b82f6, #334155)',
  rain:         'linear-gradient(135deg, #475569, #1d4ed8, #1e293b)',
  snow:         'linear-gradient(135deg, #e0e7ff, #c7d2fe, #a5b4fc)',
  thunder:      'linear-gradient(135deg, #1e293b, #312e81, #0f172a)',
  default:      'linear-gradient(135deg, #1a237e, #0d1b4b, #0a0e24)',
};

function getWeatherMeta(code, isDay) {
  if (code === 0)         return isDay ? { emoji:'☀️', condition:'Clear Sky',      desc:'Bright and sunny',       gradient: GRADIENTS.clear_day }
                                       : { emoji:'🌙', condition:'Clear Sky',      desc:'Clear night sky',        gradient: GRADIENTS.clear_night };
  if (code === 1)         return { emoji:'🌤️', condition:'Mainly Clear',   desc:'Mostly sunny',           gradient: GRADIENTS.clear_day };
  if (code === 2)         return { emoji:'⛅',  condition:'Partly Cloudy',  desc:'Partly cloudy skies',    gradient: GRADIENTS.cloudy };
  if (code === 3)         return { emoji:'☁️',  condition:'Overcast',       desc:'Cloudy throughout',      gradient: GRADIENTS.cloudy };
  if (code >= 45 && code <= 48) return { emoji:'🌫️', condition:'Foggy',     desc:'Foggy conditions',       gradient: GRADIENTS.fog };
  if (code >= 51 && code <= 55) return { emoji:'🌦️', condition:'Drizzle',   desc:'Light drizzle',          gradient: GRADIENTS.drizzle };
  if (code >= 61 && code <= 65) return { emoji:'🌧️', condition:'Rain',      desc: code<=62?'Moderate rain':'Heavy rain', gradient: GRADIENTS.rain };
  if (code >= 71 && code <= 77) return { emoji:'❄️',  condition:'Snow',      desc:'Snowy conditions',       gradient: GRADIENTS.snow };
  if (code >= 80 && code <= 82) return { emoji:'🌦️', condition:'Showers',   desc:'Scattered showers',      gradient: GRADIENTS.rain };
  if (code >= 85 && code <= 86) return { emoji:'🌨️', condition:'Snow Showers', desc:'Scattered snow showers', gradient: GRADIENTS.snow };
  if (code >= 95 && code <= 99) return { emoji:'⛈️', condition:'Thunderstorm', desc:'Thunderstorm activity', gradient: GRADIENTS.thunder };
  return { emoji:'🌡️', condition:'Unknown', desc:'Conditions unavailable', gradient: GRADIENTS.default };
}

async function geocodeCity(city) {
  const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=5&language=en&format=json`);
  if (!res.ok) throw new Error('Geocoding request failed');
  const data = await res.json();
  if (!data.results || data.results.length === 0) throw new Error(`City "${city}" not found. Try a different spelling.`);
  return data.results;
}

async function fetchWeather(geo) {
  const params = new URLSearchParams({
    latitude: geo.latitude,
    longitude: geo.longitude,
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day,uv_index,precipitation_probability,visibility,surface_pressure',
    wind_speed_unit: 'kmh',
    timezone: 'auto',
  });
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
  if (!res.ok) throw new Error('Weather request failed');
  return res.json();
}

function setLoading(on) {
  const btn = document.getElementById('searchBtn');
  btn.disabled = on;
  btn.textContent = on ? '...' : 'Search';
}

function showError(msg) {
  document.getElementById('errorBox').classList.remove('hidden');
  document.getElementById('errorMsg').textContent = msg;
}

function clearError() {
  document.getElementById('errorBox').classList.add('hidden');
}

function showEmpty() {
  document.getElementById('emptyState').classList.remove('hidden');
  document.getElementById('weatherCard').classList.add('hidden');
  document.getElementById('suggestionBox').classList.add('hidden');
}

function showSuggestions(results) {
  document.getElementById('emptyState').classList.add('hidden');
  document.getElementById('weatherCard').classList.add('hidden');
  const box = document.getElementById('suggestionBox');
  const list = document.getElementById('suggestionList');
  box.classList.remove('hidden');
  list.innerHTML = '';
  results.forEach(geo => {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.innerHTML = `<span>📍</span><div><div class="sug-name">${geo.name}</div><div class="sug-sub">${[geo.admin1, geo.country].filter(Boolean).join(', ')}</div></div>`;
    btn.onclick = () => loadWeather(geo);
    li.appendChild(btn);
    list.appendChild(li);
  });
}

function displayWeather(geo, data) {
  const c = data.current;
  const meta = getWeatherMeta(c.weather_code, c.is_day);

  document.body.style.background = meta.gradient;

  document.getElementById('weatherEmoji').textContent = meta.emoji;
  document.getElementById('cityName').textContent = `${geo.name}, ${geo.country}`;
  document.getElementById('tempValue').textContent = Math.round(c.temperature_2m);
  document.getElementById('condition').textContent = meta.condition;
  document.getElementById('description').textContent = meta.desc;
  document.getElementById('feelsLike').textContent = `Feels like ${Math.round(c.apparent_temperature)}°C`;
  document.getElementById('humidity').textContent = `${Math.round(c.relative_humidity_2m)} %`;
  document.getElementById('wind').textContent = `${Math.round(c.wind_speed_10m)} km/h`;
  document.getElementById('pressure').textContent = `${Math.round(c.surface_pressure)} hPa`;
  document.getElementById('visibility').textContent = `${Math.round(c.visibility / 1000)} km`;
  document.getElementById('precip').textContent = `${Math.round(c.precipitation_probability)} %`;
  document.getElementById('uv').textContent = Math.round(c.uv_index);
  document.getElementById('coords').textContent = `${geo.latitude.toFixed(2)}°N · ${geo.longitude.toFixed(2)}°E · powered by Open-Meteo`;

  document.getElementById('emptyState').classList.add('hidden');
  document.getElementById('suggestionBox').classList.add('hidden');
  document.getElementById('weatherCard').classList.remove('hidden');
}

async function loadWeather(geo) {
  setLoading(true);
  clearError();
  document.getElementById('suggestionBox').classList.add('hidden');
  try {
    const data = await fetchWeather(geo);
    displayWeather(geo, data);
  } catch (e) {
    showError(e.message || 'Failed to load weather.');
    showEmpty();
  } finally {
    setLoading(false);
  }
}

async function handleSearch() {
  const city = document.getElementById('cityInput').value.trim();
  if (!city) return;
  setLoading(true);
  clearError();
  document.getElementById('weatherCard').classList.add('hidden');
  document.getElementById('emptyState').classList.add('hidden');
  try {
    const results = await geocodeCity(city);
    if (results.length === 1) {
      await loadWeather(results[0]);
    } else {
      setLoading(false);
      showSuggestions(results);
    }
  } catch (e) {
    showError(e.message || 'Something went wrong.');
    showEmpty();
    setLoading(false);
  }
}

document.getElementById('cityInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') handleSearch();
});
