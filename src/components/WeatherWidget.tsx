import { Thermometer, Droplets, Wind, CloudRain, Sun } from "lucide-react";

interface WeatherWidgetProps {
  data: {
    air_temperature?: number;
    track_temperature?: number;
    humidity?: number;
    rainfall?: boolean;
    wind_speed?: number;
    wind_direction?: number;
  }[];
  title?: string;
}

function windDirectionLabel(deg?: number): string {
  if (deg === undefined) return "\u2014";
  const dirs = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  const index = Math.round(((deg % 360) / 360) * 16) % 16;
  return `${dirs[index]} (${deg}\u00b0)`;
}

export default function WeatherWidget({ data, title = "Track Weather" }: WeatherWidgetProps) {
  const latest = data.length > 0 ? data[data.length - 1] : null;

  return (
    <div
      className="p-4"
      style={{
        backgroundColor: "#1A1C23",
        border: "1px solid rgba(255, 255, 255, 0.05)",
        borderRadius: 0,
      }}
    >
      <p
        className="text-[10px] font-bold uppercase tracking-widest mb-3"
        style={{ color: "#67676D", fontFamily: "var(--font-display)" }}
      >
        {title}
      </p>

      {!latest ? (
        <p className="text-xs" style={{ color: "#67676D" }}>
          No weather data available
        </p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {/* Air Temperature */}
          <div className="flex items-start gap-2">
            <Thermometer className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "#E8002D" }} />
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider" style={{ color: "#67676D", fontFamily: "var(--font-display)" }}>
                Air Temp
              </p>
              <p className="text-sm font-semibold text-white tabular-nums mt-0.5">
                {latest.air_temperature !== undefined ? `${latest.air_temperature}\u00b0C` : "\u2014"}
              </p>
            </div>
          </div>

          {/* Track Temperature */}
          <div className="flex items-start gap-2">
            <Thermometer className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "#f59e0b" }} />
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider" style={{ color: "#67676D", fontFamily: "var(--font-display)" }}>
                Track Temp
              </p>
              <p className="text-sm font-semibold text-white tabular-nums mt-0.5">
                {latest.track_temperature !== undefined ? `${latest.track_temperature}\u00b0C` : "\u2014"}
              </p>
            </div>
          </div>

          {/* Rain */}
          <div className="flex items-start gap-2">
            {latest.rainfall ? (
              <CloudRain className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "#60a5fa" }} />
            ) : (
              <Sun className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "#fbbf24" }} />
            )}
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider" style={{ color: "#67676D", fontFamily: "var(--font-display)" }}>
                Rain
              </p>
              <p className="text-sm font-semibold text-white mt-0.5">
                {latest.rainfall ? "Yes" : "No"}
              </p>
            </div>
          </div>

          {/* Wind Speed */}
          <div className="flex items-start gap-2">
            <Wind className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "#34d399" }} />
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider" style={{ color: "#67676D", fontFamily: "var(--font-display)" }}>
                Wind
              </p>
              <p className="text-sm font-semibold text-white tabular-nums mt-0.5">
                {latest.wind_speed !== undefined ? `${latest.wind_speed} m/s` : "\u2014"}
              </p>
            </div>
          </div>

          {/* Wind Direction */}
          <div className="flex items-start gap-2">
            <Wind className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "#6ee7b7" }} />
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider" style={{ color: "#67676D", fontFamily: "var(--font-display)" }}>
                Wind Dir
              </p>
              <p className="text-sm font-semibold text-white mt-0.5">
                {windDirectionLabel(latest.wind_direction)}
              </p>
            </div>
          </div>

          {/* Humidity */}
          <div className="flex items-start gap-2">
            <Droplets className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "#60a5fa" }} />
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider" style={{ color: "#67676D", fontFamily: "var(--font-display)" }}>
                Humidity
              </p>
              <p className="text-sm font-semibold text-white tabular-nums mt-0.5">
                {latest.humidity !== undefined ? `${latest.humidity}%` : "\u2014"}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
