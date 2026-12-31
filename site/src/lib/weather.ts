/** What the sky over a place does in one hour. `clouds` is how much of it they cover, from 0 to 1. */
export type Report = { sky: "rain" | "snow" | null; clouds: number };
/** The next hours of a forecast, each with the moment it begins, in milliseconds. */
export type Hours = [begins: number, report: Report][];
type Step = { time: string; data: { instant: { details: { cloud_area_fraction?: number; air_temperature?: number } }; next_1_hours?: { summary: { symbol_code: string } }; next_6_hours?: { summary: { symbol_code: string } } } };
export type Forecast = { properties: { timeseries: Step[] } };

/** The hours that the map needs from an answer of MET Norway. Their symbols are words such as "lightrainshowers_day". */
export function hoursOf(forecast: Forecast, many = 12): Hours {
  return forecast.properties.timeseries.slice(0, many).map(({ time, data }) => {
    const symbol = (data.next_1_hours ?? data.next_6_hours)?.summary.symbol_code ?? "", { cloud_area_fraction: cover, air_temperature: warm = 5 } = data.instant.details;
    const sky = /snow/.test(symbol) ? "snow" : /sleet/.test(symbol) ? (warm <= 0 ? "snow" : "rain") : /rain/.test(symbol) ? "rain" : null;
    return [Date.parse(time), { sky, clouds: symbol === "fog" ? 1 : Math.min(1, Math.max(0, (cover ?? 40) / 100)) }];
  });
}
/** The hour that a moment falls in, or null when the forecast doesn't reach it. */
export function reportAt(hours: Hours, now: number): Report | null {
  const last = hours.filter(([begins]) => begins <= now).at(-1) ?? hours.find(([begins]) => begins - now < 3600_000);
  return last && now - last[0] < 2 * 3600_000 ? last[1] : null;
}
