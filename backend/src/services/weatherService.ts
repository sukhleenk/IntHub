import axios from 'axios';
import { withRetry } from '../utils/retry';
import { NormalizedRecord } from '../types';

const BASE_URL = 'https://api.openweathermap.org/data/2.5';

interface WeatherResponse {
  name: string;
  main: {
    temp: number;
    feels_like: number;
    humidity: number;
    pressure: number;
  };
  weather: Array<{ description: string; icon: string }>;
  wind: { speed: number };
  sys: { country: string };
  dt: number;
}

export async function fetchWeatherData(
  apiKey: string,
  cities: string[]
): Promise<{ raw: WeatherResponse; normalized: NormalizedRecord }[]> {
  const results: { raw: WeatherResponse; normalized: NormalizedRecord }[] = [];

  for (const city of cities) {
    const raw = await withRetry(
      async () => {
        const res = await axios.get<WeatherResponse>(`${BASE_URL}/weather`, {
          params: { q: city, appid: apiKey, units: 'metric' },
          timeout: 10000,
        });
        return res.data;
      },
      `weather:${city}`,
      { maxAttempts: 3, baseDelayMs: 2000 }
    );

    const normalized: NormalizedRecord = {
      title: `${raw.name}, ${raw.sys.country}`,
      value: raw.main.temp,
      unit: '°C',
      category: 'weather',
      timestamp: new Date(raw.dt * 1000).toISOString(),
      metadata: {
        feelsLike: raw.main.feels_like,
        humidity: raw.main.humidity,
        pressure: raw.main.pressure,
        windSpeed: raw.wind.speed,
        description: raw.weather[0]?.description ?? '',
        icon: raw.weather[0]?.icon ?? '',
      },
    };

    results.push({ raw, normalized });
  }

  return results;
}
