import { WeatherForecastExtended } from "./weather-forecast-extended";

declare global {
  interface Window {
    customCards: Array<Object>;
  }
}

customElements.define("weather-forecast-extended-kirrawee-card", WeatherForecastExtended);

window.customCards = window.customCards || [];
window.customCards.push({
  type: "weather-forecast-extended-kirrawee-card",
  name: "Weather Forecast Extended - Kirrawee",
  description: "Weather forecast with hourly rain details and a kids' outfit recommendation",
});
