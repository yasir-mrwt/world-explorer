let currentTheme = localStorage.getItem("currentTheme") || "light";

const themeIcon = document.querySelector("#theme-icon");
const themeText = document.querySelector("#theme-text");
const themeToggleBtn = document.querySelector(".theme-toggle");
const searchInput = document.querySelector("#searchInput");
const searchBtn = document.querySelector("#searchBtn");
const searchSection = document.querySelector("#searchSection");
const searchResults = document.querySelector("#searchResults");
const countryTemplate = document.querySelector("#country-card-template");
const favoritesGrid = document.querySelector("#favoritesGrid");

let fvtCountries = JSON.parse(localStorage.getItem("favorites")) || [];
const searchSuggestions = document.getElementById("searchSuggestions");
const randomBtn = document.getElementById("randombtn");

// Load search history or initialize empty array
let searchHistory = JSON.parse(localStorage.getItem("searchHistory")) || [];

// THEME SETUP
function initializeTheme() {
  document.documentElement.setAttribute("data-theme", currentTheme);

  if (currentTheme === "light") {
    themeIcon.className = "fas fa-moon";
    themeText.textContent = "Dark Mode";
  } else {
    themeIcon.className = "fas fa-sun";
    themeText.textContent = "Light Mode";
  }
  localStorage.setItem("currentTheme", currentTheme);
}

//theme toggling function
function toggleTheme() {
  currentTheme = currentTheme === "light" ? "dark" : "light";
  initializeTheme();
}

themeToggleBtn.addEventListener("click", toggleTheme);
initializeTheme();

searchInput.addEventListener("input", showSuggestions);

document.addEventListener("click", (e) => {
  if (
    !searchInput.contains(e.target) &&
    !searchSuggestions.contains(e.target)
  ) {
    searchSuggestions.style.display = "none";
  }
});

//creating a template function to pass country data to it
function displayCountries(countries) {
  if (!Array.isArray(countries)) {
    searchResults.innerHTML =
      "<p class='error-msg notification notification-error'>❌ Country not found!</p>";
    return;
  }

  searchResults.innerHTML = "";

  countries.forEach((country) => {
    const clone = countryTemplate.content.cloneNode(true);

    clone.querySelector(".flag-img").src = country.flags.png;
    clone.querySelector(".flag-img").alt = `Flag of ${country.name.common}`;
    clone.querySelector(".country-name").textContent = country.name.common;
    clone.querySelector(".capital-value").textContent = country.capital
      ? country.capital[0]
      : "N/A";
    clone.querySelector(".population-value").textContent =
      country.population.toLocaleString();
    clone.querySelector(".currency-value").textContent = country.currencies
      ? Object.values(country.currencies)[0]?.name || "N/A"
      : "N/A";
    clone.querySelector(".languages-value").textContent = country.languages
      ? Object.values(country.languages).join(", ")
      : "N/A";
    clone.querySelector(".region-value").textContent = country.region;

    const card = clone.querySelector(".country-card");
    card.addEventListener("click", (e) => {
      if (e.target.closest(".favorite-btn")) return;
      card.classList.toggle("flipped");
    });

    const favBtn = clone.querySelector(".favorite-btn");
    favBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      addToFavorites({
        name: country.name.common,
        flag: country.flags.png,
      });
    });

    searchResults.appendChild(clone);
  });
}

// Show search suggestions
function showSuggestions() {
  const query = searchInput.value.toLowerCase();
  searchSuggestions.innerHTML = "";

  if (!query) {
    searchSuggestions.style.display = "none";
    return;
  }

  const matches = searchHistory
    .filter((item) => typeof item === "string")
    .filter((item) => item.toLowerCase().includes(query));

  if (matches.length === 0) {
    searchSuggestions.style.display = "none";
    return;
  }

  matches.forEach((item) => {
    const div = document.createElement("div");
    div.className = "suggestion-item";
    div.textContent = item;
    div.onclick = () => {
      searchInput.value = item;
      searchCountry();
    };
    searchSuggestions.appendChild(div);
  });

  searchSuggestions.style.display = "block";
}

//searching country functionality
function searchCountry() {
  let searchedCountry = searchInput.value.trim();
  if (!searchedCountry) return;

  // Add to search history if not there
  if (!searchHistory.includes(searchedCountry.toLowerCase())) {
    searchHistory.unshift(searchedCountry.toLowerCase());
    searchHistory = searchHistory.slice(0, 10); // keep last 10
    localStorage.setItem("searchHistory", JSON.stringify(searchHistory));
  }

  searchSuggestions.style.display = "none";
  searchResults.innerHTML = "";
  searchSection.style.display = "block";

  fetch(
    `https://restcountries.com/v3.1/name/${searchedCountry}?fields=name,capital,region,population,languages,currencies,flags`
  )
    .then((res) => {
      if (!res.ok) {
        if (res.status === 404) {
          throw new Error("notfound");
        }
        throw new Error("network");
      }
      return res.json();
    })
    .then((data) => {
      if (!Array.isArray(data) || data.length === 0) {
        showNotification("Country not found!", "error");
        return;
      }
      displayCountries(data);
    })
    .catch((err) => {
      if (err.message === "notfound") {
        showNotification("Country not found!", "error");
      } else {
        showNotification("⚠️ Something went wrong. Please try again!", "error");
      }
    });
}

// Update randomCountry to use the same display function
async function randomCountry() {
  try {
    const res = await fetch(
      "https://restcountries.com/v3.1/all?fields=name,capital,region,population,languages,currencies,flags"
    );
    const allCountries = await res.json();
    const randomIndex = Math.floor(Math.random() * allCountries.length);
    const randomCountry = allCountries[randomIndex];

    // Show section and display the random country
    searchResults.innerHTML = "";
    searchSection.style.display = "block";
    displayCountries([randomCountry]);
    showNotification(`Exploring ${randomCountry.name.common}! 🎲`, "info");
  } catch (error) {
    console.error("Error fetching random country:", error);
    searchResults.innerHTML =
      "<p class='error-msg notification notification-error'>⚠️ Failed to fetch random country. Try again!</p>";
  }
}

//shorthand countries given searching
function searchSpecificCountry(countryName) {
  searchInput.value = countryName;
  searchCountry();
  searchSection.scrollIntoView({ behavior: "smooth" });
}

randomBtn.addEventListener("click", randomCountry);

//fvt countries display show when screen is loaded
function renderFvt() {
  favoritesGrid.innerHTML = "";
  if (fvtCountries.length === 0) {
    favoritesGrid.innerHTML = `
      <div class="empty-state">
        <i class="fas fa-heart-broken"></i>
        <p>No favorites yet! Search for countries and add them to your favorites.</p>
      </div>
    `;
    return;
  }

  fvtCountries.forEach((fav) => {
    const card = document.createElement("div");
    card.classList.add("favorite-item");
    card.innerHTML = `
      <button class="remove-favorite" data-name="${fav.name}">×</button>
      <img src="${fav.flag}" alt="${fav.name}" class="favorite-flag"/>
      <p>${fav.name}</p>
    `;
    favoritesGrid.appendChild(card);
  });

  // Remove button listeners
  document.querySelectorAll(".remove-favorite").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const name = e.target.dataset.name;
      fvtCountries = fvtCountries.filter((f) => f.name !== name);
      localStorage.setItem("favorites", JSON.stringify(fvtCountries));
      renderFvt();
      showNotification("Removed from favorites!", "info");
    });
  });
}

//adding country to fvt
function addToFavorites(country) {
  if (fvtCountries.some((f) => f.name === country.name)) return;
  fvtCountries.push(country);
  localStorage.setItem("favorites", JSON.stringify(fvtCountries));
  renderFvt();
  showNotification("Added to favorites!", "success");
}

// notification functionality
function showNotification(message, type = "info") {
  // Remove existing notification if any
  const existing = document.querySelector(".notification");
  if (existing) {
    existing.remove();
  }

  const notification = document.createElement("div");
  notification.className = `notification notification-${type}`;

  const icon = type === "success" ? "✅" : type === "error" ? "❌" : "ℹ️";
  notification.innerHTML = `${icon} ${message}`;

  document.body.appendChild(notification);

  // Animate in
  setTimeout(() => {
    notification.style.transform = "translateX(0)";
  }, 100);

  // Animate out and remove
  setTimeout(() => {
    notification.style.transform = "translateX(100%)";
    setTimeout(() => {
      notification.remove();
    }, 300);
  }, 3000);
}

//initialization
renderFvt();

// add functionality to enter key to search
searchInput.addEventListener("keypress", function (event) {
  if (event.key === "Enter") {
    event.preventDefault();
    searchCountry();
  }
});

// add functionality to search btn for searching
searchBtn.addEventListener("click", searchCountry);
