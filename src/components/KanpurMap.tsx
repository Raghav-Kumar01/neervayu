import React from 'react';
import { MapPin, Compass, ShieldAlert, Navigation } from 'lucide-react';

interface KanpurMapProps {
  origin: string;
  predictedPlumeTrajectory: string;
  windDirection: string;
  windSpeedKmh: number;
  highRiskWardsInPath: string[];
  dominantColorHex: string;
}

interface WardNode {
  name: string;
  x: number;
  y: number;
  district: "Kanpur" | "Unnao";
}

// Local Ward Map Definitions for Kanpur-Unnao Ganga basin
const WARDS_DATABASE: WardNode[] = [
  // South-East vector (Jajmau / Chakeri / Rooma)
  { name: "Jajmau Ward", x: 300, y: 190, district: "Kanpur" },
  { name: "Chakeri Ward", x: 380, y: 240, district: "Kanpur" },
  { name: "Rooma Industrial Area", x: 450, y: 290, district: "Kanpur" },
  
  // South-West vector (Sajari / Kidwai Nagar / Juhi)
  { name: "Sajari Ward", x: 190, y: 280, district: "Kanpur" },
  { name: "Kidwai Nagar", x: 120, y: 260, district: "Kanpur" },
  { name: "Juhi Ward", x: 70, y: 240, district: "Kanpur" },
  
  // South vector (Cantt / Kalyanpur S)
  { name: "Cantt Ward", x: 170, y: 180, district: "Kanpur" },
  { name: "Kalyanpur South", x: 100, y: 150, district: "Kanpur" },
  
  // West / North-West vector
  { name: "Kalyanpur North", x: 80, y: 90, district: "Kanpur" },
  { name: "Armapur Estate", x: 110, y: 190, district: "Kanpur" },
  { name: "Rawatpur", x: 140, y: 130, district: "Kanpur" },
  { name: "Bithoor", x: 50, y: 40, district: "Kanpur" },
  { name: "Ganga Barrage Area", x: 160, y: 70, district: "Kanpur" },
  
  // North / North-East vector (Unnao side across river)
  { name: "Shuklaganj (Unnao)", x: 290, y: 90, district: "Unnao" },
  { name: "Katri Kalyanpur", x: 220, y: 90, district: "Kanpur" },
  { name: "Ganga Basin North", x: 310, y: 50, district: "Unnao" },
  { name: "Unnao Industrial District", x: 390, y: 100, district: "Unnao" },
  { name: "Shuklaganj East", x: 360, y: 130, district: "Unnao" },
  { name: "Ganga Basin East", x: 430, y: 160, district: "Unnao" },
  
  // East vector
  { name: "Katri Jajmau", x: 330, y: 140, district: "Kanpur" },
  { name: "Unnao South", x: 460, y: 200, district: "Unnao" },
  { name: "Jajmau East", x: 370, y: 170, district: "Kanpur" }
];

// Map predicted downwind direction to plume angles in SVG space (0 degrees is East, clockwise)
const TRAJECTORY_ANGLE_MAP: Record<string, number> = {
  "East": 0,
  "South-East": 45,
  "South": 90,
  "South-West": 135,
  "West": 180,
  "North-West": 225,
  "North": 270,
  "North-East": 315
};

export const KanpurMap: React.FC<KanpurMapProps> = ({
  origin,
  predictedPlumeTrajectory,
  windDirection,
  windSpeedKmh,
  highRiskWardsInPath,
  dominantColorHex,
}) => {
  // Determine coordinate of current origin
  let originX = 210;
  let originY = 140;

  if (origin.includes("Sajari")) {
    originX = 160;
    originY = 240;
  } else if (origin.includes("Wajidpur")) {
    originX = 320;
    originY = 160;
  } else if (origin.includes("Dadanagar")) {
    originX = 120;
    originY = 200;
  } else if (origin.includes("Panki")) {
    originX = 80;
    originY = 220;
  } else if (origin.includes("Sisamau")) {
    originX = 170;
    originY = 110;
  }

  const plumeAngle = TRAJECTORY_ANGLE_MAP[predictedPlumeTrajectory] ?? 45;
  const plumeLength = Math.max(60, Math.min(180, windSpeedKmh * 4.5 + 40));
  const plumeWidthAngle = 25; // opening arc degree width of the plume

  // Draw the plume wedge using SVG
  const angleRad = (plumeAngle * Math.PI) / 180;
  const leftAngleRad = ((plumeAngle - plumeWidthAngle) * Math.PI) / 180;
  const rightAngleRad = ((plumeAngle + plumeWidthAngle) * Math.PI) / 180;

  const targetX = originX + Math.cos(angleRad) * plumeLength;
  const targetY = originY + Math.sin(angleRad) * plumeLength;

  const leftX = originX + Math.cos(leftAngleRad) * plumeLength;
  const leftY = originY + Math.sin(leftAngleRad) * plumeLength;

  const rightX = originX + Math.cos(rightAngleRad) * plumeLength;
  const rightY = originY + Math.sin(rightAngleRad) * plumeLength;

  // Path of the plume wedge
  const plumePathD = `M ${originX} ${originY} L ${leftX} ${leftY} A ${plumeLength} ${plumeLength} 0 0 1 ${rightX} ${rightY} Z`;

  return (
    <div className="bg-slate-900/40 border border-slate-800 rounded-xl p-4 space-y-3 relative overflow-hidden h-full flex flex-col" id="kanpur-map-wrapper">
      {/* Map Header */}
      <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
        <div className="flex items-center gap-1.5">
          <MapPin className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-display font-bold tracking-tight text-white uppercase">
            Kanpur GIS Plume Dispersion Map
          </span>
        </div>
        <div className="flex items-center gap-1.5 font-mono text-[9px] text-slate-400">
          <Navigation className="w-3 h-3 text-emerald-400 animate-pulse" />
          <span>Active Simulation Sector</span>
        </div>
      </div>

      {/* Interactive GIS SVG Layer */}
      <div className="relative flex-1 min-h-0 bg-slate-950 rounded-lg border border-slate-900 overflow-hidden" id="gis-svg-layer">
        {/* Underlay Grid */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(16,185,129,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(16,185,129,0.015)_1px,transparent_1px)] bg-[size:20px_20px]" />

        <svg viewBox="0 0 500 330" className="w-full h-full select-none" width="100%" height="100%" id="kanpur-svg-map">
          {/* Legend Details */}
          <text x="15" y="25" fill="#475569" fontSize="7" fontFamily="monospace">MAP REF: KNP-GB-0629</text>
          <text x="15" y="35" fill="#475569" fontSize="7" fontFamily="monospace">SCALE: 1:75,000</text>

          {/* GANGA RIVER FLOW CHANNEL */}
          <path
            d="M -10 60 Q 150 90, 250 150 T 450 250 T 510 280"
            fill="none"
            stroke="#1d4ed8"
            strokeWidth="20"
            strokeLinecap="round"
            opacity="0.3"
          />
          <path
            d="M -10 60 Q 150 90, 250 150 T 450 250 T 510 280"
            fill="none"
            stroke="#3b82f6"
            strokeWidth="10"
            strokeLinecap="round"
            opacity="0.5"
          />
          <path
            d="M -10 60 Q 150 90, 250 150 T 450 250 T 510 280"
            fill="none"
            stroke="#60a5fa"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.75"
          />
          
          {/* Label River Ganga */}
          <path id="ganga-label-path" d="M 50 70 Q 150 90, 250 150" fill="none" />
          <text fill="#3b82f6" fontSize="7" fontFamily="sans-serif" fontWeight="bold" letterSpacing="1.5" opacity="0.6">
            <textPath href="#ganga-label-path" startOffset="30%">
              GANGA RIVER MAIN CANAL
            </textPath>
          </text>

          {/* DYNAMIC DISPERSION PLUME WEDGE */}
          {windSpeedKmh > 0 && (
            <>
              {/* Plume Outer Glow */}
              <path
                d={plumePathD}
                fill={`url(#plume-glow-${dominantColorHex.replace('#', '')})`}
                opacity="0.32"
                className="transition-all duration-500"
              />
              {/* Plume Contour Line */}
              <path
                d={plumePathD}
                fill="none"
                stroke={dominantColorHex}
                strokeWidth="1.5"
                strokeDasharray="4,4"
                opacity="0.6"
                className="transition-all duration-500"
              />
              {/* Core Plume Vector Arrow */}
              <line
                x1={originX}
                y1={originY}
                x2={targetX}
                y2={targetY}
                stroke={dominantColorHex}
                strokeWidth="2.5"
                strokeLinecap="round"
                opacity="0.8"
                className="transition-all duration-500"
              />
              {/* Direction Indicator */}
              <circle
                cx={targetX}
                cy={targetY}
                r="3"
                fill={dominantColorHex}
                className="animate-ping"
              />
            </>
          )}

          {/* KANPUR - UNNAO ADMINISTRATIVE BORDER LINE */}
          <path
            d="M 230 -10 Q 280 120, 310 180 T 490 340"
            fill="none"
            stroke="#334155"
            strokeWidth="1.5"
            strokeDasharray="5,10"
            opacity="0.5"
          />
          <text x="315" y="100" fill="#475569" fontSize="6" fontFamily="sans-serif" opacity="0.5" transform="rotate(60 315 100)">
            KANPUR-UNNAO BOUNDARY
          </text>

          {/* URBAN WARDS / TELEMETRY SENSORS */}
          {WARDS_DATABASE.map((ward) => {
            const isAtRisk = highRiskWardsInPath.some(
              w => w.toLowerCase().replace(/\s/g, '') === ward.name.toLowerCase().replace(/\s/g, '')
            );

            return (
              <g key={ward.name} className="transition-all duration-300">
                {/* At Risk Glow Radar */}
                {isAtRisk && (
                  <circle
                    cx={ward.x}
                    cy={ward.y}
                    r="12"
                    fill="#ef4444"
                    opacity="0.25"
                    className="animate-ping"
                    style={{ transformOrigin: `${ward.x}px ${ward.y}px`, animationDuration: '2.5s' }}
                  />
                )}
                
                {/* Ward Core Dot */}
                <circle
                  cx={ward.x}
                  cy={ward.y}
                  r={isAtRisk ? "5" : "3"}
                  fill={isAtRisk ? "#ef4444" : "#475569"}
                  stroke={isAtRisk ? "#fee2e2" : "#1e293b"}
                  strokeWidth={isAtRisk ? "1.5" : "1"}
                  className="transition-all duration-300"
                />

                {/* Ward Label Text */}
                <text
                  x={ward.x}
                  y={ward.y - 7}
                  fill={isAtRisk ? "#fca5a5" : "#64748b"}
                  fontSize={isAtRisk ? "7.5" : "6"}
                  fontFamily="monospace"
                  fontWeight={isAtRisk ? "bold" : "normal"}
                  textAnchor="middle"
                  className="transition-all duration-300"
                >
                  {ward.name.replace(" Ward", "").replace(" Industrial Area", "")}
                </text>
              </g>
            );
          })}

          {/* ACTIVE SIMULATION ORIGIN NODE */}
          <g>
            {/* Pulsing ring around discharge node */}
            <circle
              cx={originX}
              cy={originY}
              r="14"
              fill="none"
              stroke={dominantColorHex}
              strokeWidth="1.5"
              className="animate-pulse"
              style={{ transformOrigin: `${originX}px ${originY}px` }}
            />
            {/* Solid core pinpoint */}
            <circle
              cx={originX}
              cy={originY}
              r="6"
              fill={dominantColorHex}
              stroke="#0f172a"
              strokeWidth="2"
            />
            <text
              x={originX}
              y={originY + 16}
              fill="#ffffff"
              fontSize="7.5"
              fontFamily="sans-serif"
              fontWeight="bold"
              textAnchor="middle"
              className="bg-slate-950 px-1 rounded shadow"
            >
              OUTFLOW SOURCE
            </text>
          </g>

          {/* Gradient definitions */}
          <defs>
            <radialGradient id={`plume-glow-${dominantColorHex.replace('#', '')}`} cx="0" cy="0" r="1">
              <stop offset="0%" stopColor={dominantColorHex} stopOpacity="0.8" />
              <stop offset="40%" stopColor={dominantColorHex} stopOpacity="0.4" />
              <stop offset="100%" stopColor={dominantColorHex} stopOpacity="0" />
            </radialGradient>
          </defs>
        </svg>

        {/* HUD Wind compass overlay */}
        <div className="absolute bottom-3.5 left-3.5 bg-slate-900/90 border border-slate-800 rounded px-2.5 py-1.5 flex items-center gap-2 pointer-events-none">
          <Compass className="w-5 h-5 text-emerald-400 animate-spin" style={{ animationDuration: '10s' }} />
          <div className="flex flex-col">
            <span className="text-[7px] font-mono text-slate-500 uppercase">Wind origin</span>
            <span className="text-[9px] font-mono font-bold text-slate-200 uppercase">{windDirection}</span>
          </div>
        </div>

        {/* HUD Downwind Vector overlay */}
        <div className="absolute bottom-3.5 right-3.5 bg-slate-900/90 border border-slate-800 rounded px-2.5 py-1.5 flex flex-col pointer-events-none">
          <span className="text-[7px] font-mono text-slate-500 uppercase">Plume Vector</span>
          <span className="text-[9px] font-mono font-bold text-red-400 uppercase">{predictedPlumeTrajectory}</span>
        </div>
      </div>

      {/* Quick Map Metas */}
      <div className="grid grid-cols-2 gap-3 text-slate-400 font-mono text-[10px]">
        <div className="bg-slate-950 p-2 rounded border border-slate-900 flex flex-col justify-center">
          <span className="text-[8px] text-slate-500 uppercase">Estimated Speed of Plume</span>
          <span className="text-slate-200 font-bold">{windSpeedKmh} km/h (≈ {(windSpeedKmh / 3.6).toFixed(1)} m/s)</span>
        </div>
        <div className="bg-slate-950 p-2 rounded border border-slate-900 flex flex-col justify-center">
          <span className="text-[8px] text-slate-500 uppercase">Calculated Risk Radius</span>
          <span className="text-slate-200 font-bold">~ {Math.round(windSpeedKmh * 0.5 + 4)} kilometers</span>
        </div>
      </div>
    </div>
  );
};
