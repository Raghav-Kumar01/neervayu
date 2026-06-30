import React from 'react';
import { Eye } from 'lucide-react';

interface WavelengthChartProps {
  colorHex: string;
  contaminantClass: "organic_sewage" | "inorganic_heavy_metal" | "none";
}

export const WavelengthChart: React.FC<WavelengthChartProps> = ({
  colorHex,
  contaminantClass
}) => {
  // Convert Hex to RGB to establish custom peaks on the wavelength chart
  const hex = colorHex.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16) || 0;
  const g = parseInt(hex.substring(2, 4), 16) || 0;
  const b = parseInt(hex.substring(4, 6), 16) || 0;

  // Compute peaks at different standard visual spectrum wavelengths (380nm to 750nm)
  // - Chromium (Inorganic Heavy Metal) usually peaks near 350-420nm (UV/Violet) and 540nm (Green)
  // - Sewage/Organic matter peaks near 254nm (UV) and decays smoothly in the visible spectrum
  // Let's generate a beautiful customized path using quadratic bezier curves
  const width = 500;
  const height = 120;
  
  // Custom points based on colors:
  const p1_y = height - Math.min(height - 10, (r / 255) * 80 + 10); // red peak (620-750nm)
  const p2_y = height - Math.min(height - 10, (g / 255) * 95 + 10); // green peak (495-570nm)
  const p3_y = height - Math.min(height - 10, (b / 255) * 85 + 10); // blue peak (450-495nm)

  // Draw smooth path
  // We have 5 main points across width (40, 140, 250, 360, 460)
  const x0 = 40;
  const y0 = height - 10;
  
  const x1 = 140;
  const y1 = p3_y; // Blue absorbance
  
  const x2 = 250;
  const y2 = p2_y; // Green absorbance
  
  const x3 = 360;
  const y3 = p1_y; // Red absorbance

  const x4 = 460;
  const y4 = height - 10;

  const pathD = `M ${x0} ${y0} C ${x1} ${y1}, ${x2} ${y2}, ${x3} ${y3} T ${x4} ${y4}`;

  return (
    <div className="bg-slate-950 p-3 rounded-xl border border-slate-900 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-mono tracking-wider text-slate-400 uppercase flex items-center gap-1">
          <Eye className="w-3.5 h-3.5 text-emerald-400" />
          Spectrophotometer Absorbance Spectrum (380nm - 750nm)
        </span>
        <div className="flex items-center gap-2">
          <span className="text-[9px] font-mono text-slate-500">Peak Absorbance:</span>
          <span className="text-[9px] font-mono font-bold text-emerald-400">
            {contaminantClass === 'inorganic_heavy_metal' ? '370nm / 540nm [Cr(VI)]' : contaminantClass === 'organic_sewage' ? '254nm / 410nm [BOD]' : '420nm [Refraction]'}
          </span>
        </div>
      </div>

      <div className="relative">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
          {/* Grid lines */}
          <line x1="40" y1="10" x2="40" y2={height - 10} stroke="#1e293b" strokeDasharray="3,3" />
          <line x1="140" y1="10" x2="140" y2={height - 10} stroke="#1e293b" strokeDasharray="3,3" />
          <line x1="250" y1="10" x2="250" y2={height - 10} stroke="#1e293b" strokeDasharray="3,3" />
          <line x1="360" y1="10" x2="360" y2={height - 10} stroke="#1e293b" strokeDasharray="3,3" />
          <line x1="460" y1="10" x2="460" y2={height - 10} stroke="#1e293b" strokeDasharray="3,3" />

          <line x1="40" y1={height - 10} x2="460" y2={height - 10} stroke="#334155" />
          <line x1="40" y1="10" x2="40" y2={height - 10} stroke="#334155" />

          {/* Wavelength colors indicator bar at bottom */}
          <rect x="40" y={height - 6} width="84" height="2" fill="#500050" />
          <rect x="124" y={height - 6} width="84" height="2" fill="#0000ff" />
          <rect x="208" y={height - 6} width="84" height="2" fill="#00ff00" />
          <rect x="292" y={height - 6} width="84" height="2" fill="#ffff00" />
          <rect x="376" y={height - 6} width="84" height="2" fill="#ff0000" />

          {/* Absorbance Curve Area */}
          <path
            d={`${pathD} L 460 ${height - 10} L 40 ${height - 10} Z`}
            fill={`url(#absorbance-grad-${colorHex.replace('#','')})`}
            opacity="0.2"
          />

          {/* Absorbance Curve Line */}
          <path
            d={pathD}
            fill="none"
            stroke={colorHex}
            strokeWidth="3.5"
            strokeLinecap="round"
            className="transition-all duration-500"
          />

          {/* Current color identifier pointer */}
          <circle cx="250" cy={p2_y} r="5" fill={colorHex} stroke="#ffffff" strokeWidth="1.5" />

          {/* Labels */}
          <text x="40" y={height + 12} fontSize="8" fontFamily="monospace" fill="#64748b" textAnchor="middle">380nm</text>
          <text x="140" y={height + 12} fontSize="8" fontFamily="monospace" fill="#64748b" textAnchor="middle">470nm</text>
          <text x="250" y={height + 12} fontSize="8" fontFamily="monospace" fill="#64748b" textAnchor="middle">550nm</text>
          <text x="360" y={height + 12} fontSize="8" fontFamily="monospace" fill="#64748b" textAnchor="middle">640nm</text>
          <text x="460" y={height + 12} fontSize="8" fontFamily="monospace" fill="#64748b" textAnchor="middle">750nm</text>

          <text x="15" y="15" fontSize="8" fontFamily="monospace" fill="#64748b" textAnchor="middle" transform="rotate(-90 15 15)">ABSORB</text>

          {/* Gradients definitions */}
          <defs>
            <linearGradient id={`absorbance-grad-${colorHex.replace('#','')}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={colorHex} />
              <stop offset="100%" stopColor="#020617" />
            </linearGradient>
          </defs>
        </svg>
      </div>
    </div>
  );
};
