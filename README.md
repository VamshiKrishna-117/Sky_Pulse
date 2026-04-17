SkyPulse - Weather Forecast App

SkyPulse is a simple weather app built using HTML, Tailwind CSS, and vanilla JavaScript. It uses the OpenWeatherMap API to fetch current weather data and a 5-day forecast for any city. The focus of this project is to keep things clean, easy to understand, and beginner-friendly.

Features
Search weather by city name and get results instantly
Option to use your current location
Stores your last 6 searched cities for quick access
5-day forecast with temperature, wind, and humidity
Toggle between Celsius and Fahrenheit
Shows a heat alert when temperature goes above 40°C
Background changes based on weather conditions
Custom error messages instead of default alerts
Basic input validation to avoid wrong searches
Responsive design that works on mobile, tablet, and desktop
Tech Stack
HTML for structure
Tailwind CSS for styling
Custom CSS for animations and themes
JavaScript for logic and API handling
OpenWeatherMap API for weather data
Local Storage to save recent searches
Google Fonts for typography


Setup:

First, create a free account on the OpenWeatherMap website and generate an API key. It may take some time to activate.

Then open the script.js file and replace the placeholder API key with your own key.

After that, just open the index.html file in your browser. No installation or build setup is required.

Project Structure:

The project is kept simple:

index.html contains the layout
style.css handles custom styles and backgrounds
script.js includes all logic and API calls
README.md explains the project


How to Use:
Enter a city name and press Enter or click search
Use the location button to get weather for your area
Click the input again to see recent searches
Switch between °C and °F from the current weather section
Scroll down to view the 5-day forecast


Notes:
API key activation can take some time
Location feature may need HTTPS in some browsers
Forecast is simplified to one main reading per day