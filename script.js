// =====================================================
//   SkyPulse Weather App - Main JavaScript
//   Uses OpenWeatherMap API (Free tier)
// =====================================================

// ---- API Configuration ----
// Replace this with your own API key from https://openweathermap.org/
const API_KEY = "fab138762a08a79aa3aa7456c25c2020";
const BASE_URL = "https://api.openweathermap.org/data/2.5";

// ---- App State ----
let currentTempCelsius = 0;   // Stores the raw Celsius temp for unit toggling
let currentUnit = "C";         // "C" or "F"
let recentCities = [];         // Stores recently searched city names

// ---- Initialize App ----
// When the page loads, get any saved recent cities from local storage
function init() {
  const saved = localStorage.getItem("recentCities");
  if (saved) {
    recentCities = JSON.parse(saved);
  }

  // Setup: listen for Enter key on the search input
  const input = document.getElementById("city-input");
  input.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
      searchCity();
    }
  });

  // Show/hide the clear button as user types
  input.addEventListener("input", function () {
    const clearBtn = document.getElementById("clear-btn");
    if (input.value.length > 0) {
      clearBtn.classList.remove("hidden");
    } else {
      clearBtn.classList.add("hidden");
    }
  });

  // Close dropdown if user clicks outside of it
  document.addEventListener("click", function (event) {
    const dropdown = document.getElementById("recent-dropdown");
    const inputArea = document.getElementById("city-input");
    if (!dropdown.contains(event.target) && event.target !== inputArea) {
      dropdown.classList.add("hidden");
    }
  });

  // Show dropdown when user clicks on the input (if there are recent cities)
  input.addEventListener("focus", function () {
    if (recentCities.length > 0) {
      showRecentDropdown();
    }
  });
}

// Run init when page loads
window.onload = init;


// =====================================================
//   SEARCH FUNCTIONS
// =====================================================

// Called when user clicks the "Search" button or presses Enter
function searchCity() {
  const input = document.getElementById("city-input");
  const cityName = input.value.trim();

  // Validate: do not allow empty search
  if (!cityName) {
    showError("Please enter a city name to search.");
    return;
  }

  // Validate: only allow letters, spaces, commas, and hyphens
  const validCityRegex = /^[a-zA-Z\s,\-]+$/;
  if (!validCityRegex.test(cityName)) {
    showError("Please enter a valid city name. Numbers and special characters are not allowed.");
    return;
  }

  // Close dropdown and hide clear btn
  document.getElementById("recent-dropdown").classList.add("hidden");

  // Fetch weather for the typed city
  getWeatherByCity(cityName);
}

// Called when user clicks "Use My Current Location"
function getCurrentLocation() {
  // Check if geolocation is supported by the browser
  if (!navigator.geolocation) {
    showError("Geolocation is not supported by your browser. Please search manually.");
    return;
  }

  showLoading(true);

  // Ask the browser for the user's coordinates
  navigator.geolocation.getCurrentPosition(
    function (position) {
      // Success: we have lat and lon
      const lat = position.coords.latitude;
      const lon = position.coords.longitude;
      getWeatherByCoords(lat, lon);
    },
    function (error) {
      // The user denied location access or there was an error
      showLoading(false);
      if (error.code === error.PERMISSION_DENIED) {
        showError("Location access was denied. Please allow location permission or search manually.");
      } else {
        showError("Unable to retrieve your location. Please try searching manually.");
      }
    }
  );
}

// Clear the search input
function clearInput() {
  const input = document.getElementById("city-input");
  input.value = "";
  document.getElementById("clear-btn").classList.add("hidden");
  document.getElementById("recent-dropdown").classList.add("hidden");
  input.focus();
}


// =====================================================
//   WEATHER API CALLS
// =====================================================

// Fetch weather data by city name
async function getWeatherByCity(cityName) {
  showLoading(true);

  try {
    // API call: current weather
    const currentResponse = await fetch(
      `${BASE_URL}/weather?q=${encodeURIComponent(cityName)}&appid=${API_KEY}&units=metric`
    );

    // Check if city was found
    if (!currentResponse.ok) {
      if (currentResponse.status === 404) {
        throw new Error(`City "${cityName}" was not found. Please check the spelling and try again.`);
      } else if (currentResponse.status === 401) {
        throw new Error("Invalid API key. Please check your API key configuration.");
      } else {
        throw new Error("Something went wrong while fetching weather data. Please try again.");
      }
    }

    const currentData = await currentResponse.json();

    // API call: 5-day forecast
    const forecastResponse = await fetch(
      `${BASE_URL}/forecast?q=${encodeURIComponent(cityName)}&appid=${API_KEY}&units=metric`
    );

    if (!forecastResponse.ok) {
      throw new Error("Could not fetch forecast data. Please try again.");
    }

    const forecastData = await forecastResponse.json();

    // Save city to recent searches (use the official name from API response)
    addToRecentCities(currentData.name);

    // Display the data
    displayCurrentWeather(currentData);
    displayForecast(forecastData);
    showLoading(false);

  } catch (error) {
    showLoading(false);
    showError(error.message);
  }
}

// Fetch weather data by coordinates (for current location)
async function getWeatherByCoords(lat, lon) {
  try {
    // API call: current weather by lat/lon
    const currentResponse = await fetch(
      `${BASE_URL}/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`
    );

    if (!currentResponse.ok) {
      if (currentResponse.status === 401) {
        throw new Error("Invalid API key. Please check your API key configuration.");
      } else {
        throw new Error("Could not fetch weather for your location. Please try again.");
      }
    }

    const currentData = await currentResponse.json();

    // API call: 5-day forecast by lat/lon
    const forecastResponse = await fetch(
      `${BASE_URL}/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`
    );

    if (!forecastResponse.ok) {
      throw new Error("Could not fetch forecast data. Please try again.");
    }

    const forecastData = await forecastResponse.json();

    // Save city to recent searches
    addToRecentCities(currentData.name);

    // Update the search input to show the detected city
    document.getElementById("city-input").value = currentData.name;
    document.getElementById("clear-btn").classList.remove("hidden");

    // Display the data
    displayCurrentWeather(currentData);
    displayForecast(forecastData);
    showLoading(false);

  } catch (error) {
    showLoading(false);
    showError(error.message);
  }
}


// =====================================================
//   DISPLAY FUNCTIONS
// =====================================================

// Display today's weather data on the card
function displayCurrentWeather(data) {
  // Store the raw celsius temp for unit toggling later
  currentTempCelsius = data.main.temp;
  currentUnit = "C";

  // Grab all the values from the API response
  const cityName = data.name + (data.sys.country ? ", " + data.sys.country : "");
  const humidity = data.main.humidity;
  const windSpeed = data.wind.speed;
  const feelsLike = data.main.feels_like;
  const condition = data.weather[0].description;
  const conditionMain = data.weather[0].main; // e.g., "Rain", "Clear", "Clouds"

  // Today's formatted date
  const todayDate = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  // Update DOM elements
  document.getElementById("city-name").textContent = cityName;
  document.getElementById("today-date").textContent = todayDate;
  document.getElementById("today-temp").textContent = Math.round(currentTempCelsius) + "°C";
  document.getElementById("today-humidity").textContent = humidity + "%";
  document.getElementById("today-wind").textContent = windSpeed + " m/s";
  document.getElementById("today-feels").textContent = Math.round(feelsLike) + "°C";
  document.getElementById("today-condition").textContent = condition;
  document.getElementById("today-icon").textContent = getWeatherEmoji(conditionMain, data.weather[0].icon);

  // Reset unit toggle to C
  document.getElementById("btn-celsius").classList.add("active-unit");
  document.getElementById("btn-fahrenheit").classList.remove("active-unit");

  // Apply dynamic background based on weather condition
  applyWeatherBackground(conditionMain, data.weather[0].icon);

  // Show rain overlay if it's raining
  const rainOverlay = document.getElementById("rain-overlay");
  if (conditionMain === "Rain" || conditionMain === "Drizzle" || conditionMain === "Thunderstorm") {
    rainOverlay.classList.remove("hidden");
  } else {
    rainOverlay.classList.add("hidden");
  }

  // Check for extreme temperature alert (above 40°C)
  if (currentTempCelsius > 40) {
    showHeatAlert(Math.round(currentTempCelsius), cityName);
  } else {
    closeHeatAlert();
  }

  // Show the weather content section, hide empty state
  document.getElementById("weather-content").classList.remove("hidden");
  document.getElementById("empty-state").classList.add("hidden");
}

// Display the 5-day forecast cards
function displayForecast(forecastData) {
  const forecastGrid = document.getElementById("forecast-grid");
  forecastGrid.innerHTML = ""; // Clear any previous forecast cards

  // The API returns forecasts every 3 hours.
  // We pick one forecast per day (around noon, 12:00) for 5 days.
  // We skip today and show the next 5 days.

  const dailyForecasts = [];
  const seenDates = new Set();
  const today = new Date().toDateString();

  for (let i = 0; i < forecastData.list.length; i++) {
    const item = forecastData.list[i];
    const itemDate = new Date(item.dt * 1000);
    const dateString = itemDate.toDateString();

    // Skip today
    if (dateString === today) continue;

    // Only add one entry per day (prefer the one closest to noon)
    if (!seenDates.has(dateString)) {
      seenDates.add(dateString);
      dailyForecasts.push(item);
    }

    // Stop when we have 5 days
    if (dailyForecasts.length === 5) break;
  }

  // Create a card for each day
  dailyForecasts.forEach(function (item) {
    const date = new Date(item.dt * 1000);
    const dateLabel = date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });

    const temp = Math.round(item.main.temp);
    const wind = item.wind.speed;
    const humidity = item.main.humidity;
    const conditionMain = item.weather[0].main;
    const icon = item.weather[0].icon;
    const emoji = getWeatherEmoji(conditionMain, icon);

    // Build the card HTML
    const card = document.createElement("div");
    card.classList.add("forecast-card");
    card.innerHTML = `
      <p class="forecast-date">${dateLabel}</p>
      <span class="forecast-icon">${emoji}</span>
      <p class="forecast-temp">${temp}°C</p>
      <div class="forecast-stat">
        <span></span>
        <span>${temp}°C</span>
      </div>
      <div class="forecast-stat">
        <span></span>
        <span>${wind} m/s</span>
      </div>
      <div class="forecast-stat">
        <span></span>
        <span>${humidity}%</span>
      </div>
    `;

    forecastGrid.appendChild(card);
  });
}


// =====================================================
//   TEMPERATURE UNIT TOGGLE
// =====================================================

// Switch between Celsius and Fahrenheit (only for today's temp)
function setUnit(unit) {
  if (unit === currentUnit) return; // No change needed

  currentUnit = unit;

  if (unit === "F") {
    // Convert Celsius to Fahrenheit: (C × 9/5) + 32
    const fahrenheit = (currentTempCelsius * 9) / 5 + 32;
    document.getElementById("today-temp").textContent = Math.round(fahrenheit) + "°F";
    document.getElementById("btn-fahrenheit").classList.add("active-unit");
    document.getElementById("btn-celsius").classList.remove("active-unit");
  } else {
    // Switch back to Celsius
    document.getElementById("today-temp").textContent = Math.round(currentTempCelsius) + "°C";
    document.getElementById("btn-celsius").classList.add("active-unit");
    document.getElementById("btn-fahrenheit").classList.remove("active-unit");
  }
}


// =====================================================
//   RECENT CITIES (LOCAL STORAGE)
// =====================================================

// Add a city to the recent searches list (max 6 cities)
function addToRecentCities(cityName) {
  // Remove if already in list (to avoid duplicates, move it to top)
  recentCities = recentCities.filter(function (c) {
    return c.toLowerCase() !== cityName.toLowerCase();
  });

  // Add to the beginning of the list
  recentCities.unshift(cityName);

  // Keep only the last 6 cities
  if (recentCities.length > 6) {
    recentCities = recentCities.slice(0, 6);
  }

  // Save to local storage
  localStorage.setItem("recentCities", JSON.stringify(recentCities));
}

// Show the dropdown with recent searches
function showRecentDropdown() {
  if (recentCities.length === 0) return;

  const list = document.getElementById("recent-list");
  list.innerHTML = ""; // Clear existing items

  recentCities.forEach(function (city) {
    const li = document.createElement("li");
    li.classList.add("recent-item");
    li.innerHTML = `<span></span> <span>${city}</span>`;

    // When user clicks a recent city, search for it
    li.addEventListener("click", function () {
      document.getElementById("city-input").value = city;
      document.getElementById("clear-btn").classList.remove("hidden");
      document.getElementById("recent-dropdown").classList.add("hidden");
      getWeatherByCity(city);
    });

    list.appendChild(li);
  });

  document.getElementById("recent-dropdown").classList.remove("hidden");
}

// Clear all recent cities
function clearRecentCities() {
  recentCities = [];
  localStorage.removeItem("recentCities");
  document.getElementById("recent-dropdown").classList.add("hidden");
}


// =====================================================
//   WEATHER BACKGROUND & EMOJI HELPERS
// =====================================================

// Return an emoji based on the weather condition
function getWeatherEmoji(conditionMain, iconCode) {
  // Check if it's night (icon codes ending in 'n' are night icons)
  const isNight = iconCode && iconCode.endsWith("n");

  switch (conditionMain) {
    case "Clear":
      return isNight ? "" : "";
    case "Clouds":
      return isNight ? "" : "";
    case "Rain":
      return "";
    case "Drizzle":
      return "";
    case "Thunderstorm":
      return "";
    case "Snow":
      return "";
    case "Mist":
    case "Fog":
    case "Haze":
      return "";
    case "Dust":
    case "Sand":
      return "";
    case "Smoke":
      return "";
    default:
      return "";
  }
}

// Apply a dynamic body background class based on weather
function applyWeatherBackground(conditionMain, iconCode) {
  const body = document.getElementById("app-body");

  // Remove all weather classes first
  body.classList.remove("weather-rainy", "weather-sunny", "weather-cloudy", "weather-clear-night");

  const isNight = iconCode && iconCode.endsWith("n");

  if (conditionMain === "Rain" || conditionMain === "Drizzle" || conditionMain === "Thunderstorm") {
    body.classList.add("weather-rainy");
  } else if (conditionMain === "Clear" && isNight) {
    body.classList.add("weather-clear-night");
  } else if (conditionMain === "Clear") {
    body.classList.add("weather-sunny");
  } else if (conditionMain === "Clouds") {
    body.classList.add("weather-cloudy");
  }
}


// =====================================================
//   UI HELPER FUNCTIONS
// =====================================================

// Show or hide the  loading spinner
function showLoading(isLoading) {
  const loading = document.getElementById("loading");
  const weatherContent = document.getElementById("weather-content");
  const emptyState = document.getElementById("empty-state");

  if (isLoading) {
    loading.classList.remove("hidden");
    weatherContent.classList.add("hidden");
    emptyState.classList.add("hidden");
  } else {
    loading.classList.add("hidden");
  }
}

// Show the error popup with a  custom message
function showError(message) {
  const popup = document.getElementById("error-popup");
  document.getElementById("error-message").textContent = message;
  popup.classList.remove("hidden");

  // Auto-hide after 5 seconds
  setTimeout(function () {
    closeError();
  }, 5000);
}

// Close the error popup
function closeError() {
  document.getElementById("error-popup").classList.add("hidden");
}

// Show extreme  heat alert
function showHeatAlert(temp, city) {
  const alert = document.getElementById("heat-alert");
  document.getElementById("heat-alert-message").textContent =
    `Current temperature in ${city} is ${temp}°C. Stay hydrated and avoid direct sunlight!`;
  alert.classList.remove("hidden");
}

// Close the heat  alert
function closeHeatAlert() {
  document.getElementById("heat-alert").classList.add("hidden");
}
