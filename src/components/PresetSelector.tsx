import React from 'react';
import { Camera, ShieldAlert, CheckCircle, FlameKindling } from 'lucide-react';
import { PresetSample } from '../types';

interface PresetSelectorProps {
  selectedPresetId: string;
  onSelectPreset: (id: string) => void;
}

export const WATER_PRESETS: PresetSample[] = [
  {
    id: "tannery-effluent-1",
    title: "Jajmau Chrome Tannery Drain",
    location: "Jajmau Industrial Area, Kanpur",
    description: "Two rusted iron conduits discharging acidic, greenish-yellow chemical effluents carrying highly toxic Hexavalent Chromium [Cr(VI)].",
    colorHex: "#B5A642",
    defaultSeverity: 95,
    contaminantClass: "inorganic_heavy_metal",
    imageUrl: "https://images.unsplash.com/photo-1590069261209-f8e9b8642343?auto=format&fit=crop&q=80&w=400"
  },
  {
    id: "municipal-canal-1",
    title: "Sajari Sewage Bypass Canal",
    location: "Sajari Drain outlet, Kanpur",
    description: "Untreated municipal sewer canal choked with gray-green organic slurry, releasing heavy methane [CH4] and hydrogen sulfide [H2S] outgassing.",
    colorHex: "#5A625C",
    defaultSeverity: 75,
    contaminantClass: "organic_sewage",
    imageUrl: "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&q=80&w=400"
  },
  {
    id: "black-sludge-1",
    title: "Wajidpur Tannery Black Water",
    location: "Wajidpur Outflow Basin, Kanpur",
    description: "Deep violet-black coal-tar dye complex and concentrated sulphide bath liquors discharging directly into the Ganga River mainstream.",
    colorHex: "#1E202F",
    defaultSeverity: 98,
    contaminantClass: "inorganic_heavy_metal",
    imageUrl: "https://images.unsplash.com/photo-1525498128493-380d1990a112?auto=format&fit=crop&q=80&w=400"
  },
  {
    id: "foamy-brown-1",
    title: "Dadanagar Industrial Foam Drain",
    location: "Dadanagar Industrial Zone, Kanpur",
    description: "Chocolate-brown chemical waste stream topped with thick, stable billows of toxic white chemical foam caused by heavy industrial surfactant discharge.",
    colorHex: "#4E3524",
    defaultSeverity: 85,
    contaminantClass: "organic_sewage",
    imageUrl: "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&q=80&w=400"
  },
  {
    id: "grey-sludge-1",
    title: "Katri Sandbank Sludge Outlet",
    location: "Katri Kalyanpur Outer Banks, Kanpur",
    description: "Four circular concrete pipes spewing dense grey ash-silt, hair-shavings, and leather fleshing pulp directly onto the sandy riverbed.",
    colorHex: "#7D8489",
    defaultSeverity: 82,
    contaminantClass: "organic_sewage",
    imageUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&q=80&w=400"
  }
];

export const PresetSelector: React.FC<PresetSelectorProps> = ({
  selectedPresetId,
  onSelectPreset,
}) => {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-xs font-mono tracking-wider text-slate-400 uppercase flex items-center gap-1.5">
          <Camera className="w-3.5 h-3.5 text-emerald-400" />
          Forensic Presets / Spectrograph library
        </label>
        <span className="text-[10px] font-mono text-emerald-400/80 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
          5 Sites Calibrated
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
        {WATER_PRESETS.map((preset) => {
          const isSelected = selectedPresetId === preset.id;
          const isHeavyMetal = preset.contaminantClass === 'inorganic_heavy_metal';
          
          return (
            <button
              key={preset.id}
              onClick={() => onSelectPreset(preset.id)}
              className={`relative flex flex-col text-left rounded-lg overflow-hidden border transition-all duration-300 ${
                isSelected
                  ? 'border-emerald-500 bg-emerald-950/20 shadow-[0_0_15px_rgba(16,185,129,0.15)] ring-1 ring-emerald-500/30'
                  : 'border-slate-800 bg-slate-900/45 hover:border-slate-700 hover:bg-slate-900/70'
              }`}
              id={`preset-btn-${preset.id}`}
              type="button"
            >
              {/* Spectrometric Scope Viewport */}
              <div className="relative h-24 bg-slate-950 flex items-center justify-center overflow-hidden">
                {/* Simulated photo representing the scene with styled background filters */}
                <div 
                  className="absolute inset-0 opacity-40 transition-transform duration-500" 
                  style={{
                    backgroundColor: preset.colorHex,
                    backgroundImage: `radial-gradient(circle at center, transparent 30%, rgba(0,0,0,0.8) 100%)`,
                  }}
                />
                
                {/* Scope reticle lines */}
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  {/* Crosshairs */}
                  <div className="w-6 h-[1px] bg-emerald-500/40" />
                  <div className="h-6 w-[1px] bg-emerald-500/40 absolute" />
                  
                  {/* Scope Box */}
                  <div className="border border-emerald-500/25 w-16 h-12 rounded relative flex items-center justify-center">
                    <span className="text-[8px] font-mono text-emerald-400/50 absolute top-0 left-1 font-bold">ROI</span>
                    <span className="text-[8px] font-mono text-emerald-400/40 absolute bottom-0.5 right-1">AUTO</span>
                  </div>
                  
                  {/* Grid overlay */}
                  <div className="absolute inset-0 bg-[linear-gradient(rgba(16,185,129,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(16,185,129,0.03)_1px,transparent_1px)] bg-[size:10px_10px]" />
                </div>

                {/* HUD Overlay text */}
                <div className="absolute top-1.5 left-2 flex flex-col pointer-events-none">
                  <span className="text-[9px] font-mono font-bold tracking-tight text-white/90">
                    {preset.id.substring(0, 10).toUpperCase()}
                  </span>
                  <span className="text-[7px] font-mono text-slate-400 flex items-center gap-0.5">
                    <span className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
                    CAM_01_FEED
                  </span>
                </div>

                {/* Color block representing isolated region */}
                <div className="absolute bottom-1.5 right-2 px-1.5 py-0.5 bg-slate-950/80 rounded border border-slate-800 pointer-events-none flex items-center gap-1">
                  <div className="w-2.5 h-2.5 rounded-sm border border-white/20" style={{ backgroundColor: preset.colorHex }} />
                  <span className="text-[8px] font-mono text-white tracking-wider">{preset.colorHex}</span>
                </div>

                {/* Severity Tag */}
                <div className="absolute top-1.5 right-2 pointer-events-none">
                  <span className={`text-[8px] font-mono px-1 rounded border font-semibold ${
                    isHeavyMetal 
                      ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' 
                      : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  }`}>
                    {preset.contaminantClass === 'inorganic_heavy_metal' ? 'METAL' : 'SEWAGE'}
                  </span>
                </div>
              </div>

              {/* Text metadata */}
              <div className="p-2.5 flex-1 flex flex-col justify-between border-t border-slate-950">
                <div className="space-y-1">
                  <div className="flex items-start justify-between gap-1">
                    <h3 className="text-xs font-display font-semibold text-slate-100 line-clamp-1">
                      {preset.title}
                    </h3>
                  </div>
                  <p className="text-[10px] text-slate-400 line-clamp-2 leading-relaxed">
                    {preset.description}
                  </p>
                </div>

                <div className="mt-2.5 pt-2 border-t border-slate-950 flex items-center justify-between text-[9px] font-mono text-slate-500">
                  <span className="truncate max-w-[80px]">{preset.location.split(',')[0]}</span>
                  <span className={`font-semibold flex items-center gap-0.5 ${
                    preset.defaultSeverity > 90 ? 'text-red-400' : 'text-amber-400'
                  }`}>
                    HZD: {preset.defaultSeverity}%
                  </span>
                </div>
              </div>

              {/* Selection check indicator */}
              {isSelected && (
                <div className="absolute top-2 left-2 bg-emerald-500 text-slate-950 p-0.5 rounded-full z-10">
                  <CheckCircle className="w-3 h-3 text-emerald-950 stroke-[3px]" />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
