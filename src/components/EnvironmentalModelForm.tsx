import React, { useState } from 'react';
import { Wind, Thermometer, Droplets, Compass, ShieldAlert, Upload, HelpCircle } from 'lucide-react';
import { AnalysisPayload } from '../types';

interface EnvironmentalModelFormProps {
  onSubmit: (payload: AnalysisPayload) => void;
  isLoading: boolean;
  selectedPresetId: string;
}

const WIND_DIRECTIONS = [
  "North",
  "North-East",
  "East",
  "South-East",
  "South",
  "South-West",
  "West",
  "North-West"
];

const KANPUR_INCIDENT_ORIGINS = [
  "Jajmau Tannery Cluster, Kanpur",
  "Sajari Sewage Treatment Bypass, Kanpur",
  "Wajidpur Chromium Reclamation Plant, Kanpur",
  "Dadanagar Industrial Canal, Kanpur",
  "Panki Thermal Ash Pond, Kanpur",
  "Sisamau Nala Outlet, Kanpur"
];

export const EnvironmentalModelForm: React.FC<EnvironmentalModelFormProps> = ({
  onSubmit,
  isLoading,
  selectedPresetId,
}) => {
  const [origin, setOrigin] = useState("Jajmau Tannery Cluster, Kanpur");
  const [windDirection, setWindDirection] = useState("North-West");
  const [windSpeedKmh, setWindSpeedKmh] = useState(14);
  const [temperatureC, setTemperatureC] = useState(34);
  const [humidityPercent, setHumidityPercent] = useState(65);
  const [pblhM, setPblhM] = useState(400); // Planetary Boundary Layer Height (PBLH)
  const [customImageBase64, setCustomImageBase64] = useState<string | undefined>(undefined);
  const [customImageName, setCustomImageName] = useState<string>("");

  // Handle image upload and convert to base64
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 8 * 1024 * 1024) {
        alert("Maximum image upload size is 8MB for telemetry reasons.");
        return;
      }
      setCustomImageName(file.name);
      const reader = new FileReader();
      reader.onloadend = () => {
        setCustomImageBase64(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const clearCustomImage = () => {
    setCustomImageBase64(undefined);
    setCustomImageName("");
  };

  const handleTriggerModeling = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      origin,
      windDirection,
      windSpeedKmh,
      temperatureC,
      humidityPercent,
      pblhM,
      imagePresetId: customImageBase64 ? undefined : selectedPresetId,
      customImageBase64
    });
  };

  return (
    <form onSubmit={handleTriggerModeling} className="space-y-4 bg-slate-900/60 p-4 rounded-xl border border-slate-800">
      <div className="flex items-center gap-1.5 border-b border-slate-800 pb-3">
        <Wind className="w-4 h-4 text-emerald-400" />
        <h2 className="text-sm font-display font-bold tracking-tight text-white uppercase">
          Meteorological & Forensic Inputs
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Left Side: Environment Location & Uploads */}
        <div className="space-y-4">
          {/* Incident Origin */}
          <div className="space-y-1">
            <label className="text-[10px] font-mono tracking-wider text-slate-400 uppercase flex items-center justify-between">
              <span>Simulation Incident Origin Point</span>
              <span className="text-emerald-500 font-bold">KANPUR DISTRICT</span>
            </label>
            <select
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 font-medium focus:border-emerald-500 focus:outline-none transition-all duration-200"
              id="origin-select"
            >
              {KANPUR_INCIDENT_ORIGINS.map((location) => (
                <option key={location} value={location}>{location}</option>
              ))}
            </select>
          </div>

          {/* Planetary Boundary Layer Height (PBLH) */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-mono tracking-wider text-slate-400 uppercase flex items-center gap-1">
                Planetary Boundary Layer Height (PBLH)
                <span className="group relative cursor-pointer">
                  <HelpCircle className="w-3 h-3 text-slate-500 hover:text-emerald-400" />
                  <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 w-48 p-2 bg-slate-950 border border-slate-800 rounded text-[9px] font-sans text-slate-300 shadow-xl opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-50 normal-case leading-tight">
                    Lower planetary boundary layers (e.g. 300m-400m) restrict vertical air dispersion, trapping chemical odors, particulates, and hazardous plumes close to the ground.
                  </span>
                </span>
              </label>
              <span className={`text-[10px] font-mono font-bold ${
                pblhM < 500 ? 'text-rose-400' : pblhM < 800 ? 'text-amber-400' : 'text-emerald-400'
              }`}>
                {pblhM} meters ({pblhM < 500 ? 'Low/Severe Ground Trapping' : pblhM < 800 ? 'Moderate' : 'High/Diluted'})
              </span>
            </div>
            <input
              type="range"
              min="200"
              max="1500"
              step="50"
              value={pblhM}
              onChange={(e) => setPblhM(Number(e.target.value))}
              className="w-full accent-emerald-500 cursor-pointer h-1 bg-slate-800 rounded-lg appearance-none"
              id="pblh-slider"
            />
            <div className="flex justify-between text-[8px] font-mono text-slate-500">
              <span>200m (Severe)</span>
              <span>800m (Average)</span>
              <span>1500m (Diluted)</span>
            </div>
          </div>

          {/* Custom Spectrometer Upload */}
          <div className="space-y-1.5 pt-1">
            <label className="text-[10px] font-mono tracking-wider text-slate-400 uppercase flex items-center gap-1">
              <Upload className="w-3 h-3 text-emerald-400" />
              Upload Custom Water Sample (Gemini-AI Zero-Shot)
            </label>
            
            <div className="flex items-center gap-2">
              {!customImageBase64 ? (
                <label className="flex-1 flex items-center justify-center gap-2 border border-dashed border-slate-800 hover:border-emerald-500/50 bg-slate-950/40 rounded-lg py-3 cursor-pointer transition-all duration-200">
                  <span className="text-[11px] font-mono text-slate-400 hover:text-emerald-400 flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5" />
                    Upload photograph to analyze...
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                    id="custom-sample-file"
                  />
                </label>
              ) : (
                <div className="flex-1 flex items-center justify-between bg-emerald-950/20 border border-emerald-500/30 rounded-lg px-3 py-2 text-xs">
                  <div className="flex items-center gap-2 truncate">
                    <div className="w-6 h-6 rounded overflow-hidden border border-emerald-500/40 flex-shrink-0">
                      <img src={customImageBase64} alt="Custom upload" className="w-full h-full object-cover" />
                    </div>
                    <span className="font-mono text-emerald-300 truncate text-[10px]">{customImageName || "Custom_Sample.jpg"}</span>
                  </div>
                  <button
                    type="button"
                    onClick={clearCustomImage}
                    className="text-[9px] font-mono text-rose-400 hover:text-rose-300 px-1.5 py-0.5 rounded border border-rose-500/20 hover:border-rose-500/40 transition-all duration-150"
                  >
                    Clear File
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Wind Vectors, Temperature & Humidity */}
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {/* Wind Vector Direction */}
            <div className="space-y-1">
              <label className="text-[10px] font-mono tracking-wider text-slate-400 uppercase flex items-center gap-1">
                <Compass className="w-3 h-3 text-emerald-400" />
                Wind Origin Direction
              </label>
              <select
                value={windDirection}
                onChange={(e) => setWindDirection(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 font-medium focus:border-emerald-500 focus:outline-none transition-all duration-200"
                id="wind-dir-select"
              >
                {WIND_DIRECTIONS.map((dir) => (
                  <option key={dir} value={dir}>{dir} (Blowing from {dir})</option>
                ))}
              </select>
            </div>

            {/* Wind Speed */}
            <div className="space-y-1">
              <label className="text-[10px] font-mono tracking-wider text-slate-400 uppercase flex items-center justify-between">
                <span>Wind Speed</span>
                <span className="font-mono text-emerald-400 font-bold">{windSpeedKmh} km/h</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min="3"
                  max="45"
                  value={windSpeedKmh}
                  onChange={(e) => setWindSpeedKmh(Number(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer h-1 bg-slate-800 rounded-lg appearance-none"
                  id="wind-speed-slider"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Ambient Temperature */}
            <div className="space-y-1">
              <label className="text-[10px] font-mono tracking-wider text-slate-400 uppercase flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <Thermometer className="w-3 h-3 text-emerald-400" />
                  Temperature
                </span>
                <span className="font-mono text-white">{temperatureC}°C</span>
              </label>
              <input
                type="range"
                min="15"
                max="48"
                value={temperatureC}
                onChange={(e) => setTemperatureC(Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer h-1 bg-slate-800 rounded-lg appearance-none"
                id="temp-slider"
              />
            </div>

            {/* Ambient Humidity */}
            <div className="space-y-1">
              <label className="text-[10px] font-mono tracking-wider text-slate-400 uppercase flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <Droplets className="w-3 h-3 text-emerald-400" />
                  Humidity
                </span>
                <span className="font-mono text-white">{humidityPercent}%</span>
              </label>
              <input
                type="range"
                min="20"
                max="95"
                value={humidityPercent}
                onChange={(e) => setHumidityPercent(Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer h-1 bg-slate-800 rounded-lg appearance-none"
                id="humidity-slider"
              />
            </div>
          </div>

          {/* Model Dispatch Actions */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading}
              className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-mono font-bold tracking-wider uppercase border shadow-lg transition-all duration-300 ${
                isLoading
                  ? 'bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-400 hover:shadow-[0_0_20px_rgba(16,185,129,0.3)]'
              }`}
              id="run-simulation-btn"
            >
              {isLoading ? (
                <>
                  <span className="w-4 h-4 border-2 border-slate-500 border-t-transparent rounded-full animate-spin" />
                  Modeling Spatio-Temporal Plume...
                </>
              ) : (
                <>
                  <ShieldAlert className="w-4 h-4 stroke-[2.5]" />
                  Execute Analytical Dispersion Model
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
};
