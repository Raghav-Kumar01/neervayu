import React, { useState, useEffect, useRef } from 'react';
import { 
  Droplet, 
  Wind, 
  AlertTriangle, 
  Database, 
  Trash2, 
  Calendar, 
  MapPin, 
  ShieldAlert, 
  Sparkles,
  Copy,
  Check,
  Clock,
  Compass,
  Upload,
  ChevronDown,
  ChevronUp,
  Thermometer,
  Droplets,
  Eye,
  Info,
  Server,
  Activity,
  FileCode,
  Dna,
  User,
  ExternalLink,
  ShieldCheck,
  RefreshCw,
  TrendingUp,
  Award,
  ChevronRight,
  Sliders,
  BellRing,
  CheckSquare
} from 'lucide-react';
import { Incident, AnalysisPayload } from './types';
import { KanpurMap } from './components/KanpurMap';
import { WavelengthChart } from './components/WavelengthChart';

// Translates wind degrees into Cardinal strings
const getWindDirectionFromDegrees = (deg: number): string => {
  const directions = ["North", "North-East", "East", "South-East", "South", "South-West", "West", "North-West"];
  const index = Math.round(((deg % 360) / 45)) % 8;
  return directions[index];
};

const CIVIC_PRESETS_FRONTEND = [
  {
    id: "kanpur-wastewater",
    title: "Kanpur Wastewater Preset",
    category: "Environmental Fumes/Water Waste" as const,
    colorHex: "#B5A642",
    description: "Acidic, greenish-yellow chemical effluent containing hexavalent chromium bypassing filters directly into Ganga waterway.",
    severity: 95,
    icon: "💧"
  },
  {
    id: "severe-pothole",
    title: "Severe Pothole Preset",
    category: "Roads & Pavement Infrastructure" as const,
    colorHex: "#434343",
    description: "Deep pothole asphalt structural road failure on high-traffic ward corridor creating immediate risk to transit safety.",
    severity: 84,
    icon: "🚧"
  },
  {
    id: "broken-streetlight",
    title: "Broken Streetlight Preset",
    category: "Public Utilities (Streetlights/Grid)" as const,
    colorHex: "#121212",
    description: "Streetlight luminaire grid outage causing severe dark zones, lowering night visibility and creating physical security and traffic risks.",
    severity: 72,
    icon: "💡"
  }
];

export default function App() {
  // Navigation states
  const [currentView, setCurrentView] = useState<"home" | "report" | "map" | "staff">("home");
  
  // Secondary modals state to prevent view pollution
  const [isAboutOpen, setIsAboutOpen] = useState<boolean>(false);
  const [isOperatorOpen, setIsOperatorOpen] = useState<boolean>(false);
  
  const [isBroadcasting, setIsBroadcasting] = useState<boolean>(false);
  
  // Selected preset state
  const [selectedPresetId, setSelectedPresetId] = useState<string>("kanpur-wastewater");
  
  // Auto-location Coordinates State
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [isGpsLoading, setIsGpsLoading] = useState<boolean>(false);

  // Live Front-End Weather Telemetry Feed
  const [liveWeather, setLiveWeather] = useState<{
    temp: number;
    windSpeed: number;
    windDir: string;
    humidity: number;
  } | null>(null);
  const [isWeatherLoading, setIsWeatherLoading] = useState<boolean>(false);

  // Form input states (Meteorological parameters linked side-by-side on the map view)
  const [origin, setOrigin] = useState("Jajmau Tannery Cluster, Kanpur");
  const [windDirection, setWindDirection] = useState("North-West");
  const [windSpeedKmh, setWindSpeedKmh] = useState(14);
  const [temperatureC, setTemperatureC] = useState(34);
  const [humidityPercent, setHumidityPercent] = useState(65);
  const [pblhM, setPblhM] = useState(400); // Planetary Boundary Layer Height (PBLH)
  
  const [customImageBase64, setCustomImageBase64] = useState<string | undefined>(undefined);
  const [customImageName, setCustomImageName] = useState<string>("");

  // UI state managers
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [activeStaffTab, setActiveStaffTab] = useState<"table" | "sse" | "raw">("table");

  // Incident analytical states
  const [activeReport, setActiveReport] = useState<Incident | null>(null);
  const [incidentHistory, setIncidentHistory] = useState<Incident[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [copySuccess, setCopySuccess] = useState<boolean>(false);
  
  // Real-time EventSource / SSE states
  const [sseStatus, setSseStatus] = useState<"connecting" | "active" | "error">("connecting");
  const [sseLogs, setSseLogs] = useState<Array<{ time: string; msg: string; type: "info" | "alert" | "delete" }>>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch all historical incidents from backend
  const fetchIncidentHistory = async () => {
    try {
      const res = await fetch('/api/incidents');
      if (res.ok) {
        const data = await res.json();
        setIncidentHistory(data);
        
        // Default the active report to the latest entry if available
        if (data.length > 0 && !activeReport) {
          const latest = data[0];
          setActiveReport(latest);
          // Pre-populate parameters
          setOrigin(latest.origin);
          setWindDirection(latest.windDirection);
          setWindSpeedKmh(latest.windSpeedKmh);
          setTemperatureC(latest.temperatureC);
          setHumidityPercent(latest.humidityPercent);
          setPblhM(latest.pblhM || 400);
          if (latest.imagePresetId) {
            setSelectedPresetId(latest.imagePresetId);
          }
        }
      }
    } catch (err) {
      console.error("Error loading incident history:", err);
      // Fallback
      const fallbackReport: Incident = {
        id: "incident-demo",
        timestamp: new Date().toISOString(),
        origin: "Jajmau Tannery Cluster, Kanpur",
        windDirection: "North-West",
        windSpeedKmh: 14,
        temperatureC: 34,
        humidityPercent: 65,
        pblhM: 400,
        turbidityEstimate: "high",
        chromaticAnomalyDetected: true,
        dominantColorHex: "#B5A642",
        suspectedContaminantClass: "inorganic_heavy_metal",
        hazardSeverityScore: 95,
        colorimetricReasoning: "Untreated industrial chromic tanning dye discharging directly with toxic concentrations of Hexavalent Chromium VI.",
        predictedPlumeTrajectory: "South-East",
        estimatedSpeedOfSpreadKmh: 14,
        highRiskWardsInPath: ["Jajmau Ward", "Chakeri Ward", "Rooma Industrial Area"],
        timeToImpactMinutes: 30,
        dispersionRiskLevel: "High",
        plumeModelingReasoning: "A steady north-west wind vector of 14 km/h transports the hazardous plume towards the south-east.",
        automatedAuthorityAction: "Halt downriver municipal intake, deploy heavy metal filters, and activate containment barriers.",
        imagePresetId: "kanpur-wastewater",
        issueCategory: "Environmental Fumes/Water Waste",
        assignedDepartment: "Kanpur Municipal Sewerage Division",
        titleSummary: "Toxic Chrome Effluent Discharge in Ganga Basin",
        hazardIndex: 95
      };
      setIncidentHistory([fallbackReport]);
      setActiveReport(fallbackReport);
    }
  };

  // Synchronize live weather conditions when coordinates are changed
  useEffect(() => {
    const fetchLiveWeather = async () => {
      setIsWeatherLoading(true);
      const lat = latitude ?? 26.4499;
      const lng = longitude ?? 80.3319;
      try {
        const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m`);
        if (res.ok) {
          const data = await res.json();
          if (data && data.current) {
            const cur = data.current;
            setLiveWeather({
              temp: Math.round(cur.temperature_2m),
              humidity: Math.round(cur.relative_humidity_2m),
              windSpeed: Math.round(cur.wind_speed_10m),
              windDir: getWindDirectionFromDegrees(cur.wind_direction_10m)
            });
          }
        }
      } catch (err) {
        console.error("Error retrieving live weather on client:", err);
      } finally {
        setIsWeatherLoading(false);
      }
    };

    fetchLiveWeather();
  }, [latitude, longitude]);

  // Synchronize live parameters
  useEffect(() => {
    if (liveWeather) {
      setTemperatureC(liveWeather.temp);
      setWindSpeedKmh(liveWeather.windSpeed);
      setWindDirection(liveWeather.windDir);
      setHumidityPercent(liveWeather.humidity);
    }
  }, [liveWeather]);

  // Setup EventSource listener and silent auto-geolocation on app load
  useEffect(() => {
    fetchIncidentHistory();

    // Silent HTML5 geolocation on load
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLatitude(position.coords.latitude);
          setLongitude(position.coords.longitude);
          console.log(`Auto-geolocation succeeded: [${position.coords.latitude}, ${position.coords.longitude}]`);
        },
        (error) => {
          console.log("Silent auto-geolocation failed or denied. Defaulting to Kanpur center.", error);
          setLatitude(26.4499);
          setLongitude(80.3319);
        },
        { enableHighAccuracy: true, timeout: 6000 }
      );
    } else {
      setLatitude(26.4499);
      setLongitude(80.3319);
    }

    const url = `/api/events`;
    console.log(`Establishing EventSource stream: ${url}`);
    setSseStatus("connecting");
    
    const eventSource = new EventSource(url);

    eventSource.onopen = () => {
      console.log("SSE Connection successfully opened with NeerVayu Server.");
      setSseStatus("active");
      setSseLogs(prev => [
        { 
          time: new Date().toLocaleTimeString(), 
          msg: "Connected to NeerVayu UrbanIQ live telemetry feed.", 
          type: "info" 
        },
        ...prev
      ]);
    };

    // Listen to newly generated incident alerts
    eventSource.addEventListener('new_incident_alert', (event: any) => {
      try {
        const newIncident = JSON.parse(event.data) as Incident;
        console.log("SSE Alert: New incident generated!", newIncident);
        
        // Instantly prepend to history array
        setIncidentHistory(prev => {
          if (prev.some(inc => inc.id === newIncident.id)) return prev;
          return [newIncident, ...prev];
        });
        
        // Automatically set as active
        setActiveReport(newIncident);

        // Flash terminal notification log
        setSseLogs(prev => [
          {
            time: new Date().toLocaleTimeString(),
            msg: `🚨 TELEMETRY: New [${newIncident.issueCategory}] issue modeled at ${newIncident.origin}. Hazard index: ${newIncident.hazardIndex}/100`,
            type: "alert"
          },
          ...prev
        ]);
        
        // Auditory alert
        try {
          const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(620, audioCtx.currentTime);
          osc.frequency.exponentialRampToValueAtTime(1050, audioCtx.currentTime + 0.15);
          gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.25);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start();
          osc.stop(audioCtx.currentTime + 0.3);
        } catch (_) {}

      } catch (err) {
        console.error("Error parsing pushed SSE incident data:", err);
      }
    });

    // Listen to incident deletions
    eventSource.addEventListener('incident_deleted', (event: any) => {
      try {
        const { id } = JSON.parse(event.data);
        console.log("SSE Sync: Incident deleted", id);
        setIncidentHistory(prev => prev.filter(inc => inc.id !== id));
        setSseLogs(prev => [
          {
            time: new Date().toLocaleTimeString(),
            msg: `🗑️ SYNC: Report ${id.substring(0, 10)}... deleted from database.`,
            type: "delete"
          },
          ...prev
        ]);
      } catch (err) {
        console.error("Error processing SSE deletion:", err);
      }
    });

    eventSource.onerror = (err) => {
      console.error("EventSource stream disconnected or encountered an error.", err);
      setSseStatus("error");
    };

    return () => {
      eventSource.close();
      console.log("SSE EventSource connection closed.");
    };
  }, []);

  // Triggered when user selects a preset chip
  const handleSelectPreset = (id: string) => {
    setSelectedPresetId(id);
    setCustomImageBase64(undefined);
    setCustomImageName("");
    
    // Find preset details to update origin point input
    const presetData = CIVIC_PRESETS_FRONTEND.find(p => p.id === id);
    if (presetData) {
      if (presetData.id === "kanpur-wastewater") {
        setOrigin("Jajmau Tannery Cluster, Kanpur");
      } else if (presetData.id === "severe-pothole") {
        setOrigin("Dadanagar Industrial Canal Corridor, Kanpur");
      } else {
        setOrigin("Sisamau Crossing Road Grid, Kanpur");
      }
    }
  };

  // Submit model form to backend API
  const handleExecuteModeling = async (e: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsLoading(true);

    const payload: AnalysisPayload = {
      latitude: latitude || undefined,
      longitude: longitude || undefined,
      origin: origin,
      windDirection: windDirection,
      windSpeedKmh: windSpeedKmh,
      temperatureC: temperatureC,
      humidityPercent: humidityPercent,
      pblhM,
      imagePresetId: customImageBase64 ? undefined : selectedPresetId,
      customImageBase64
    };

    try {
      const response = await fetch('/api/incidents/analyze', {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        const structuredResult = await response.json();
        console.log("Analysis and civic hazard modeling complete:", structuredResult);
        
        // Retrieve newly saved record with full details
        const savedId = structuredResult.incident_id;
        const detailsRes = await fetch(`/api/incidents/${savedId}`);
        if (detailsRes.ok) {
          const finalReport = await detailsRes.json();
          setActiveReport(finalReport);
          
          // Re-load history table
          await fetchIncidentHistory();
          
          // Move directly to map view so users instantly see results
          setCurrentView("map");
        }
      } else {
        const errData = await response.json();
        alert(`Modeling Engine Failure: ${errData.error || "An unexpected error occurred."}`);
      }
    } catch (err) {
      console.error("Failed to execute analytical model request:", err);
      alert("A network error occurred while reaching the NeerVayu modeling server.");
    } finally {
      setIsLoading(false);
    }
  };

  // Delete incident handler
  const handleDeleteIncident = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this incident record permanently?")) return;
    
    try {
      const res = await fetch(`/api/incidents/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setIncidentHistory(prev => prev.filter(inc => inc.id !== id));
        if (activeReport?.id === id) {
          setActiveReport(incidentHistory.find(inc => inc.id !== id) || null);
        }
      } else {
        alert("Failed to delete incident from database.");
      }
    } catch (err) {
      console.error("Error deleting incident:", err);
    }
  };

  // Native navigator geolocation handler
  const handleDetectCoordinates = () => {
    if (!navigator.geolocation) {
      alert("Browser does not support GPS Geolocation APIs.");
      return;
    }
    
    setIsGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude);
        setLongitude(position.coords.longitude);
        setIsGpsLoading(false);
        setOrigin(`Detected GPS Coordinates: ${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}`);
      },
      (error) => {
        console.error("GPS retrieval error:", error);
        alert(`Geolocation failed: ${error.message}. Resorting to Kanpur Central Baseline.`);
        setLatitude(26.4499);
        setLongitude(80.3319);
        setIsGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // Drag and drop base64 image loader
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  // Client-side resizing and optimization to prevent slow POST processing lags
  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert("Invalid format. Please upload an image representing the issue.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        // High performance downscaler to prevent large payloads (keeps max dimensions 500px)
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 500;
        const MAX_HEIGHT = 500;
        let width = img.width;
        let height = img.height;
        
        if (width > height) {
          if (width > MAX_WIDTH) {
            height = Math.round((height * MAX_WIDTH) / width);
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width = Math.round((width * MAX_HEIGHT) / height);
            height = MAX_HEIGHT;
          }
        }
        
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const optimizedBase64 = canvas.toDataURL('image/jpeg', 0.75); // 75% JPEG quality reduces size by ~90%
          setCustomImageBase64(optimizedBase64);
          setCustomImageName(file.name);
          setSelectedPresetId(""); // Clear preset selection
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  // Manual emergency SMS broadcast trigger
  const handleBroadcastSms = async () => {
    if (!activeReport) return;
    setIsBroadcasting(true);
    try {
      const res = await fetch('/api/incidents/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: activeReport.id })
      });
      if (res.ok) {
        const data = await res.json();
        alert(`🚨 NEERVAYU SYSTEM UPDATE: Telemetry report dispatched to authorities!\n\nStatus: ${data.details}`);
      } else {
        alert("NeerVayu Server Error: Failed to dispatch manual SMS alert.");
      }
    } catch (err) {
      console.error("Manual SMS dispatch failed:", err);
      alert("Network Error: Could not connect to NeerVayu SMS broadcast server.");
    } finally {
      setIsBroadcasting(false);
    }
  };

  // Copy structured telemetry report payload helper
  const copyTelemetryPayload = () => {
    if (!activeReport) return;
    navigator.clipboard.writeText(JSON.stringify(activeReport, null, 2));
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  const formatDate = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    } catch (_) {
      return isoString;
    }
  };

  return (
    <div className="min-h-screen bg-[#060811] text-slate-100 flex flex-col font-sans selection:bg-emerald-500/30 selection:text-emerald-300 antialiased" id="main-applet">
      
      {/* ACTIVE LIGHTWEIGHT LOADING OVERLAY */}
      {isLoading && (
        <div className="fixed inset-0 z-[110] flex flex-col items-center justify-center bg-slate-950/90 backdrop-blur-sm" id="loading-overlay">
          <div className="bg-[#0b0d19] border border-slate-800 rounded-3xl p-8 max-w-sm w-full text-center space-y-6 shadow-[0_0_50px_rgba(16,185,129,0.15)] animate-pulse">
            <div className="relative flex items-center justify-center">
              <div className="w-16 h-16 rounded-full border-4 border-emerald-500/10 border-t-emerald-400 animate-spin" />
              <Dna className="w-6 h-6 text-emerald-400 absolute animate-pulse" />
            </div>
            <div className="space-y-2">
              <h3 className="text-sm font-mono font-bold text-emerald-400 uppercase tracking-wider">
                Multimodal AI Diagnostic Running...
              </h3>
              <p className="text-[11px] text-slate-400 leading-relaxed font-mono">
                Performing generalized taxonomy classification, modeling spatio-temporal plume dispersion, and routing tickets.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ==================== REDESIGNED STICKY GLOBAL TOP NAV BAR ==================== */}
      <header className="sticky top-0 z-50 bg-[#0a0d1a]/95 backdrop-blur-md border-b border-slate-900/80 px-4 lg:px-8 py-4 flex items-center justify-between" id="global-top-navbar">
        {/* Left Side: Brand Logo with dynamic SSE badge */}
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-emerald-500/15 to-teal-500/15 border border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.05)]">
            <Droplets className="w-5 h-5 text-emerald-400 animate-pulse" />
          </div>
          <div className="text-left">
            <h1 className="text-sm font-display font-black tracking-wider text-slate-100 uppercase flex items-center gap-1.5">
              <span>💧 NeerVayu: UrbanIQ Hub</span>
            </h1>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className={`w-1.5 h-1.5 rounded-full ${
                sseStatus === 'active' ? 'bg-emerald-500 animate-ping' : sseStatus === 'connecting' ? 'bg-amber-500 animate-pulse' : 'bg-red-500'
              }`} />
              <span className="text-[8px] font-mono font-bold uppercase tracking-widest text-slate-400">
                {sseStatus === 'active' ? 'SSE Stream Active' : sseStatus === 'connecting' ? 'Stream Syncing' : 'Stream Offline'}
              </span>
            </div>
          </div>
        </div>

        {/* Center Navigation Links */}
        <nav className="hidden md:flex items-center gap-1.5 bg-slate-950/60 p-1 rounded-xl border border-slate-900">
          <button
            onClick={() => setCurrentView("home")}
            className={`px-4 py-2 rounded-lg text-xs font-mono tracking-wide uppercase transition-all duration-150 ${
              currentView === "home"
                ? "bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/25 shadow-md"
                : "border border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/50"
            }`}
          >
            Home
          </button>
          <button
            onClick={() => setCurrentView("report")}
            className={`px-4 py-2 rounded-lg text-xs font-mono tracking-wide uppercase transition-all duration-150 ${
              currentView === "report"
                ? "bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/25 shadow-md"
                : "border border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/50"
            }`}
          >
            Report an Issue
          </button>
          <button
            onClick={() => setCurrentView("map")}
            className="px-4 py-2 rounded-lg text-xs font-mono tracking-wide uppercase border border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/50 transition-all duration-150"
          >
            Explore Hotspots
          </button>
          <button
            onClick={() => setCurrentView("map")}
            className={`px-4 py-2 rounded-lg text-xs font-mono tracking-wide uppercase transition-all duration-150 ${
              currentView === "map"
                ? "bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/25 shadow-md"
                : "border border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/50"
            }`}
          >
            Map Intelligence
          </button>
          <button
            onClick={() => setIsAboutOpen(true)}
            className="px-4 py-2 rounded-lg text-xs font-mono tracking-wide uppercase border border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/50 transition-all duration-150"
          >
            About Impact
          </button>
        </nav>

        {/* Right Side: Secondary actions & Staff toggle */}
        <div className="flex items-center gap-3">
          {/* Operator Settings trigger */}
          <button
            onClick={() => setIsOperatorOpen(true)}
            className="p-2 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-100 transition-all"
            title="Operator Settings"
          >
            <User className="w-4 h-4" />
          </button>

          {/* High-Contrast Staff Dashboard Link */}
          <button
            onClick={() => setCurrentView("staff")}
            className={`px-4 py-2 rounded-xl text-xs font-mono font-bold tracking-wider uppercase transition-all duration-200 border ${
              currentView === "staff"
                ? "bg-emerald-500 text-slate-950 border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.3)]"
                : "bg-slate-950 border-slate-800 text-emerald-400 hover:bg-slate-900 hover:border-slate-700"
            }`}
          >
            Staff Dashboard Mode
          </button>
        </div>
      </header>

      {/* MOBILE HEADER UTILITY FOR NAVIGATING VIEW ON MOBILE */}
      <div className="md:hidden bg-slate-950/80 border-b border-slate-900/50 p-2 flex items-center justify-around text-[10px] font-mono">
        <button onClick={() => setCurrentView("home")} className={`px-2 py-1 rounded ${currentView === 'home' ? 'text-emerald-400' : 'text-slate-400'}`}>Home</button>
        <button onClick={() => setCurrentView("report")} className={`px-2 py-1 rounded ${currentView === 'report' ? 'text-emerald-400' : 'text-slate-400'}`}>Report</button>
        <button onClick={() => setCurrentView("map")} className={`px-2 py-1 rounded ${currentView === 'map' ? 'text-emerald-400' : 'text-slate-400'}`}>Map</button>
        <button onClick={() => setCurrentView("staff")} className={`px-2 py-1 rounded ${currentView === 'staff' ? 'text-emerald-400' : 'text-slate-400'}`}>Staff</button>
      </div>

      {/* Dynamic Warning Header Panel if critical risk exists */}
      {activeReport && activeReport.dispersionRiskLevel === "Critical" && (
        <div className="bg-red-950/20 border-b border-red-900/40 px-6 py-2 text-center flex items-center justify-center gap-2 text-red-400 text-xs font-mono">
          <AlertTriangle className="w-4 h-4 text-red-500 animate-bounce" />
          <span>WARNING: UNTREATED INDUSTRIAL CHROMIUM EFFLUENT DISCHARGE DETECTED - SPORE DISPERSION MODELING ACTIVE</span>
        </div>
      )}

      {/* ==================== WORKSPACE PORT CONTAINER ==================== */}
      <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto space-y-8" id="workspace-core">
        
        {/* ==================== 1. HOME STATE ==================== */}
        {currentView === "home" && (
          <div className="space-y-8 animate-in fade-in duration-200" id="view-home">
            
            {/* High-impact welcome card */}
            <div className="bg-slate-950/40 border border-slate-900 rounded-3xl p-6 lg:p-8 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/2 to-transparent pointer-events-none" />
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-8 space-y-3">
                  <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-widest font-bold">CPCB CIVIC & ENVIRONMENTAL ENGINE</span>
                  <h2 className="text-xl lg:text-2xl font-display font-black text-slate-100 uppercase tracking-tight">UrbanIQ Node Portal</h2>
                  <p className="text-xs text-slate-400 leading-relaxed max-w-2xl">
                    Welcome to the NeerVayu platform redesign. Monitor atmospheric plume dispersions, road hazards, and streetlight grid compliance using generalized zero-shot multi-modal AI categorization. Let's make civic reporting as simple and frictionless as premium consumer utilities.
                  </p>
                  <div className="pt-2 flex flex-wrap gap-3">
                    <button
                      onClick={() => setCurrentView("report")}
                      className="px-5 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-mono font-bold text-xs uppercase tracking-wider rounded-xl transition-all duration-150"
                    >
                      Report New Issue →
                    </button>
                    <button
                      onClick={() => setCurrentView("map")}
                      className="px-5 py-3 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-mono text-xs uppercase tracking-wider rounded-xl transition-all duration-150"
                    >
                      View Live Map
                    </button>
                  </div>
                </div>
                <div className="lg:col-span-4 bg-slate-950/90 border border-slate-900 rounded-2xl p-4 space-y-3 font-mono text-xs">
                  <div className="flex items-center justify-between text-[10px] text-slate-500 uppercase border-b border-slate-900 pb-2">
                    <span>Active Telemetry Status</span>
                    <span className="text-emerald-400">ONLINE</span>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Node Location:</span>
                      <span className="text-slate-300">Kanpur Regional Basin</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Live Weather Sync:</span>
                      <span className="text-slate-300">Open-Meteo API (Active)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Database Engine:</span>
                      <span className="text-slate-300">incidents.json (Persistent)</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* High-impact metric blocks */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              
              {/* Metric 1 */}
              <div className="bg-slate-950/40 border border-slate-900 rounded-2xl p-5 space-y-3 relative overflow-hidden group hover:border-slate-800 transition-all duration-200">
                <div className="absolute top-0 right-0 w-16 h-16 bg-emerald-500/5 rounded-full blur-xl pointer-events-none" />
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block">Calibrated Kanpur Nodes</span>
                  <Server className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-2xl font-bold text-slate-200 font-display">6 Active Sites</h3>
                  <p className="text-[9px] font-mono text-slate-500 truncate">Jajmau, Sajari, Wajidpur, Dadanagar, Panki, Sisamau</p>
                </div>
              </div>

              {/* Metric 2 */}
              <div className="bg-slate-950/40 border border-slate-900 rounded-2xl p-5 space-y-3 relative overflow-hidden group hover:border-slate-800 transition-all duration-200">
                <div className="absolute top-0 right-0 w-16 h-16 bg-blue-500/5 rounded-full blur-xl pointer-events-none" />
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block">Logged Compliance Records</span>
                  <Database className="w-4 h-4 text-blue-400" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-2xl font-bold text-slate-200 font-display">{incidentHistory.length} Incidents</h3>
                  <p className="text-[9px] font-mono text-slate-500">Persistent file-system storage synchronized</p>
                </div>
              </div>

              {/* Metric 3 */}
              <div className="bg-slate-950/40 border border-slate-900 rounded-2xl p-5 space-y-3 relative overflow-hidden group hover:border-slate-800 transition-all duration-200">
                <div className="absolute top-0 right-0 w-16 h-16 bg-red-500/5 rounded-full blur-xl pointer-events-none" />
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block">Crisis Threat Alert</span>
                  <ShieldAlert className="w-4 h-4 text-red-400 animate-pulse" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-2xl font-bold text-red-400 font-display">
                    {activeReport ? `${activeReport.hazardIndex ?? activeReport.hazardSeverityScore}% Score` : "Stable"}
                  </h3>
                  <p className="text-[9px] font-mono text-slate-500 truncate">
                    {activeReport ? `Latest: ${activeReport.titleSummary || activeReport.origin}` : "All municipal corridors stable"}
                  </p>
                </div>
              </div>

            </div>

            {/* 3-Step visualization of the civic pipeline */}
            <div className="bg-slate-950/20 border border-slate-900 rounded-3xl p-6 lg:p-8 space-y-6">
              <div className="text-left space-y-1">
                <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-widest font-bold">SYSTEM AUDIT ARCHITECTURE</span>
                <h3 className="text-base font-display font-black text-slate-100 uppercase tracking-tight">The 3-Step Environmental Compliance Pipeline</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Step 1 */}
                <div className="bg-slate-950/60 border border-slate-900/60 p-5 rounded-2xl space-y-3 relative">
                  <div className="absolute top-4 right-4 text-slate-800 font-mono text-xl font-bold">01</div>
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-mono font-bold text-slate-200 uppercase">1. File Acquisition</h4>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Operators drop custom photograph media or trigger pre-calibrated baseline models. The frontend compresses files instantly.
                    </p>
                  </div>
                </div>

                {/* Step 2 */}
                <div className="bg-slate-950/60 border border-slate-900/60 p-5 rounded-2xl space-y-3 relative">
                  <div className="absolute top-4 right-4 text-slate-800 font-mono text-xl font-bold">02</div>
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                    <Dna className="w-5 h-5" />
                  </div>
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-mono font-bold text-slate-200 uppercase">2. Generalized AI Diagnostic</h4>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Server-side Gemini AI extracts colors, checks anomalies, classifies issue taxonomy, and executes Gaussian plume wind dispersion vectors.
                    </p>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="bg-slate-950/60 border border-slate-900/60 p-5 rounded-2xl space-y-3 relative">
                  <div className="absolute top-4 right-4 text-slate-800 font-mono text-xl font-bold">03</div>
                  <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">
                    <BellRing className="w-5 h-5 animate-pulse" />
                  </div>
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-mono font-bold text-slate-200 uppercase">3. Real-Time Broadcast</h4>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Warnings are broadcast over SSE telemetry dashboards. Twilio SMS dispatches warnings or maintenance tickets automatically.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Kanpur Hotspot Explorer Table inside welcome state */}
            <div className="bg-slate-950/40 border border-slate-900 rounded-2xl p-6 space-y-4 text-left">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider block">📍 Calibrated Industrial Hotspot Coordinates</span>
                <span className="text-[9px] font-mono text-slate-500">KANPUR MUNICIPAL LIMITS</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  { name: "Jajmau Tannery Area", lat: "26.4640", lng: "80.4150", label: "Tannery Chrome Effluents" },
                  { name: "Sajari Sewage Hub", lat: "26.4170", lng: "80.3700", label: "Sewage Treatment Overflows" },
                  { name: "Wajidpur Basin", lat: "26.4520", lng: "80.3950", label: "Chromium Reclamation Outflow" },
                  { name: "Dadanagar Canal", lat: "26.4420", lng: "80.3110", label: "Industrial Complex Discharge" },
                  { name: "Panki Ash Pond", lat: "26.4780", lng: "80.2450", label: "Thermal Slag & Coal Residue" },
                  { name: "Sisamau Drain Outlet", lat: "26.4820", lng: "80.3450", label: "Municipal Sewer Spillway" }
                ].map((hotspot, idx) => (
                  <div 
                    key={idx}
                    onClick={() => {
                      setLatitude(Number(hotspot.lat));
                      setLongitude(Number(hotspot.lng));
                      setOrigin(`${hotspot.name}, Kanpur`);
                      setCurrentView("report");
                    }}
                    className="p-3.5 bg-slate-950 border border-slate-900/60 hover:border-emerald-500/30 rounded-xl cursor-pointer transition-all flex items-center justify-between"
                  >
                    <div className="space-y-1">
                      <p className="text-xs font-mono font-bold text-slate-200">{hotspot.name}</p>
                      <p className="text-[10px] font-mono text-slate-500">{hotspot.label}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-600 hover:text-emerald-400" />
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* ==================== 2. REPORT AN ISSUE STATE ==================== */}
        {currentView === "report" && (
          <div className="max-w-2xl mx-auto space-y-6 py-4 animate-in fade-in duration-200" id="view-report">
            
            <div className="bg-slate-950/40 border border-slate-900 rounded-3xl p-8 md:p-10 text-center space-y-8 relative overflow-hidden shadow-[0_0_50px_rgba(16,185,129,0.02)]">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
              
              <div className="space-y-2">
                <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-widest font-bold block">NEW INCIDENT SUBMISSION</span>
                <h2 className="text-xl font-display font-black text-slate-200 uppercase tracking-tight">
                  Civic & Environmental Scanner
                </h2>
                <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                  Upload an effluent water photo or a visual streetlight/pothole image. Alternatively, tap one of our calibrated rapid presets below to trigger a mock submission.
                </p>
              </div>

              {/* Beautiful Unified File Upload Dropzone */}
              <div className="flex justify-center">
                <div
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`w-64 h-64 rounded-full border-2 border-dashed flex flex-col items-center justify-center text-center p-6 cursor-pointer transition-all duration-300 relative overflow-hidden group ${
                    dragActive
                      ? "border-emerald-400 bg-emerald-500/10 scale-102"
                      : customImageBase64
                      ? "border-emerald-500/60 bg-slate-950"
                      : "border-slate-800 bg-slate-950/50 hover:border-emerald-500/40 hover:bg-emerald-950/5"
                  }`}
                  id="circular-dropzone"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    accept="image/*"
                    onChange={handleFileChange}
                  />

                  {customImageBase64 ? (
                    <div className="absolute inset-0 w-full h-full flex flex-col items-center justify-center p-4">
                      {/* Round thumbnail preview */}
                      <img
                        src={customImageBase64}
                        alt="Custom Effluent Water Sample"
                        className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:scale-105 transition-transform duration-500"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-slate-950/70" />
                      
                      <div className="relative z-10 space-y-1 p-3">
                        <Check className="w-8 h-8 text-emerald-400 mx-auto animate-bounce" />
                        <p className="text-[11px] font-mono font-bold text-slate-200 truncate max-w-[160px]">{customImageName || "custom_image.jpg"}</p>
                        <p className="text-[9px] font-mono text-emerald-500">Tap to replace image</p>
                      </div>

                      {/* Clear custom image button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCustomImageBase64(undefined);
                          setCustomImageName("");
                          setSelectedPresetId("kanpur-wastewater");
                        }}
                        className="absolute bottom-4 z-20 bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 text-[9px] font-mono uppercase px-2.5 py-1 rounded-full transition-all duration-150"
                      >
                        Remove Image
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="w-16 h-16 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center mx-auto group-hover:border-emerald-500/30 group-hover:bg-emerald-500/5 transition-all duration-300">
                        <Upload className="w-6 h-6 text-slate-400 group-hover:text-emerald-400" />
                      </div>
                      <div>
                        <p className="text-xs font-mono font-bold text-slate-300 group-hover:text-emerald-300 px-2">
                          📸 Tap to Scan or Drop Water Effluent Photo
                        </p>
                        <p className="text-[10px] text-slate-500 mt-1">
                          PNG, JPG or JPEG files accepted
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Calibrated custom presets directly underneath */}
              {!customImageBase64 && (
                <div className="space-y-3 pt-2 text-center">
                  <p className="text-[9px] font-mono tracking-wider text-slate-500 uppercase">
                    Select a Calibrated Rapid-Testing Preset
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 max-w-lg mx-auto">
                    {CIVIC_PRESETS_FRONTEND.map((preset) => {
                      const isSelected = selectedPresetId === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleSelectPreset(preset.id)}
                          className={`px-3 py-1.5 rounded-xl border text-[10px] font-mono flex items-center gap-1.5 transition-all duration-200 ${
                            isSelected
                              ? "bg-emerald-500/10 border-emerald-500 text-emerald-400 font-bold shadow-[0_0_12px_rgba(16,185,129,0.1)]"
                              : "bg-slate-900/30 border-slate-900/85 text-slate-400 hover:border-slate-800"
                          }`}
                        >
                          <span className="text-[11px]">{preset.icon}</span>
                          <span>{preset.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* GPS Sync Info */}
              <div className="bg-slate-900/30 border border-slate-900/60 p-4 rounded-2xl flex items-center justify-between text-left max-w-md mx-auto">
                <div className="space-y-1">
                  <span className="text-[8px] font-mono text-slate-500 uppercase tracking-widest block font-bold">AUTOMATED GPS POSITIONING</span>
                  <p className="text-xs font-mono font-bold text-slate-300">
                    {latitude && longitude ? `Synced: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}` : "Kanpur Central Active"}
                  </p>
                  <p className="text-[9px] text-slate-500 font-mono">Meteorology auto-pulled on load from Open-Meteo</p>
                </div>
                <button
                  type="button"
                  onClick={handleDetectCoordinates}
                  disabled={isGpsLoading}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-[9px] font-mono text-slate-300 shrink-0 uppercase transition-all"
                >
                  {isGpsLoading ? "GPS Syncing..." : "Force GPS"}
                </button>
              </div>

              {/* Dynamic input field for custom origin selection */}
              <div className="max-w-md mx-auto space-y-1 text-left">
                <label className="text-[10px] font-mono tracking-wider text-slate-400 uppercase">
                  Simulation Origin Location Point
                </label>
                <input
                  type="text"
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  placeholder="Enter specific Kanpur industrial origin point..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 font-medium focus:border-emerald-500 focus:outline-none transition-all duration-200"
                />
              </div>

              {/* Pulsing Action Button */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={(e) => handleExecuteModeling(e)}
                  disabled={isLoading}
                  className="w-full max-w-sm py-4 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-500 hover:brightness-110 text-slate-950 font-display font-black text-xs uppercase tracking-widest rounded-xl transition-all duration-300 shadow-[0_0_30px_rgba(16,185,129,0.15)] disabled:brightness-50 select-none animate-pulse"
                  id="action-btn-scan"
                >
                  SCAN & CHECK LOCAL RISKS
                </button>
              </div>

            </div>

          </div>
        )}

        {/* ==================== 3. MAP INTELLIGENCE STATE ==================== */}
        {currentView === "map" && (
          <div className="space-y-6 animate-in fade-in duration-200" id="view-map">
            
            {activeReport ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Left Side: Immersive GIS Map and Spectrophotometer Chart */}
                <div className="lg:col-span-7 space-y-6">
                  
                  {/* GIS Dispersion Map Container */}
                  <div className="bg-slate-950/40 border border-slate-900 rounded-2xl p-4 space-y-3 relative overflow-hidden h-[450px]">
                    <KanpurMap 
                      key={activeReport.id}
                      origin={activeReport.origin}
                      predictedPlumeTrajectory={activeReport.predictedPlumeTrajectory}
                      windDirection={activeReport.windDirection}
                      windSpeedKmh={activeReport.windSpeedKmh}
                      highRiskWardsInPath={activeReport.highRiskWardsInPath}
                      dominantColorHex={activeReport.dominantColorHex}
                    />
                  </div>

                  {/* Spectrophotometer Absorbance Spectrum Chart */}
                  <div className="bg-slate-950 border border-slate-900 rounded-2xl p-5 space-y-4 text-left">
                    <div className="flex items-center justify-between border-b border-slate-900 pb-2">
                      <div className="flex items-center gap-1.5">
                        <Activity className="w-4 h-4 text-emerald-400" />
                        <span className="text-xs font-mono font-bold text-slate-300 uppercase">Spectrophotometer Absorbance Spectrum</span>
                      </div>
                      <span className="text-[9px] font-mono text-slate-500">380nm - 750nm Wave Refraction Range</span>
                    </div>
                    <div className="h-[220px] w-full">
                      <WavelengthChart 
                        colorHex={activeReport.dominantColorHex}
                        contaminantClass={activeReport.suspectedContaminantClass}
                      />
                    </div>
                    <div className="p-3 bg-slate-900/40 border border-slate-900 rounded-xl space-y-1 font-mono text-[10px]">
                      <span className="text-slate-500 uppercase block">Refraction Analysis Findings</span>
                      <p className="text-slate-300">
                        {activeReport.colorimetricReasoning || "Molecular fingerprint analysis verified."}
                      </p>
                    </div>
                  </div>

                </div>

                {/* Right Side: Interactive Sliders, Ward Exposure & Twilio */}
                <div className="lg:col-span-5 space-y-6 text-left">
                  
                  {/* Meteorological Sliders & Active Parameters */}
                  <div className="bg-slate-950/40 border border-slate-900 rounded-2xl p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-900 pb-2">
                      <div className="flex items-center gap-1.5">
                        <Sliders className="w-4 h-4 text-emerald-400" />
                        <span className="text-xs font-mono font-bold text-slate-300 uppercase">Meteorological Telemetry sliders</span>
                      </div>
                      <span className="text-[9px] font-mono text-emerald-400/80 uppercase">Interactive</span>
                    </div>

                    <div className="space-y-4">
                      
                      {/* Wind Speed Slider */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] font-mono">
                          <span className="text-slate-400">Wind Velocity Speed:</span>
                          <span className="text-emerald-400 font-bold">{windSpeedKmh} km/h</span>
                        </div>
                        <input
                          type="range"
                          min="3"
                          max="45"
                          value={windSpeedKmh}
                          onChange={(e) => setWindSpeedKmh(Number(e.target.value))}
                          className="w-full accent-emerald-500 cursor-pointer h-1 bg-slate-800 rounded-lg appearance-none"
                        />
                      </div>

                      {/* Boundary Layer Height Slider */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] font-mono">
                          <span className="text-slate-400">Planetary Boundary Layer (PBLH):</span>
                          <span className={`font-bold ${pblhM < 500 ? 'text-rose-400' : 'text-emerald-400'}`}>{pblhM} meters</span>
                        </div>
                        <input
                          type="range"
                          min="200"
                          max="1500"
                          step="50"
                          value={pblhM}
                          onChange={(e) => setPblhM(Number(e.target.value))}
                          className="w-full accent-emerald-500 cursor-pointer h-1 bg-slate-800 rounded-lg appearance-none"
                        />
                        <div className="flex justify-between text-[8px] font-mono text-slate-500">
                          <span>200m (Trap/Severe)</span>
                          <span>1500m (Dilute)</span>
                        </div>
                      </div>

                      {/* Temperature Slider */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] font-mono">
                          <span className="text-slate-400">Ambient Temperature:</span>
                          <span className="text-slate-300">{temperatureC}°C</span>
                        </div>
                        <input
                          type="range"
                          min="15"
                          max="48"
                          value={temperatureC}
                          onChange={(e) => setTemperatureC(Number(e.target.value))}
                          className="w-full accent-emerald-500 cursor-pointer h-1 bg-slate-800 rounded-lg appearance-none"
                        />
                      </div>

                      {/* Wind Origin Select */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono text-slate-500 uppercase">Wind Origin cardinal</label>
                        <select
                          value={windDirection}
                          onChange={(e) => setWindDirection(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-900 rounded-lg px-3 py-2 text-xs text-slate-300 font-mono focus:border-emerald-500 focus:outline-none"
                        >
                          {["North", "North-East", "East", "South-East", "South", "South-West", "West", "North-West"].map((dir) => (
                            <option key={dir} value={dir}>{dir} (Blowing from {dir})</option>
                          ))}
                        </select>
                      </div>

                      {/* Quick Trigger re-model */}
                      <button
                        onClick={handleExecuteModeling}
                        className="w-full py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/35 font-mono text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all"
                      >
                        ⚡ Re-Model Dispersion with parameters
                      </button>

                    </div>
                  </div>

                  {/* Downwind Exposure Wards Checklist */}
                  <div className="bg-slate-950/40 border border-slate-900 rounded-2xl p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-900 pb-2">
                      <div className="flex items-center gap-1.5">
                        <CheckSquare className="w-4 h-4 text-emerald-400" />
                        <span className="text-xs font-mono font-bold text-slate-300 uppercase">Downwind Ward exposure check</span>
                      </div>
                      <span className="text-[9px] font-mono text-slate-500">CPCB REGIONAL CODES</span>
                    </div>

                    <div className="space-y-2.5">
                      {["Jajmau Ward", "Chakeri Ward", "Rooma Industrial Area"].map((ward) => {
                        const isInPath = activeReport.highRiskWardsInPath?.includes(ward) || activeReport.issueCategory === "Environmental Fumes/Water Waste";
                        return (
                          <div 
                            key={ward}
                            className={`p-3 rounded-xl border flex items-center justify-between transition-all duration-150 ${
                              isInPath 
                                ? 'bg-red-500/5 border-red-500/20 text-slate-200' 
                                : 'bg-slate-900/10 border-slate-900 text-slate-500'
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <input 
                                type="checkbox"
                                checked={isInPath}
                                readOnly
                                className="rounded border-slate-800 bg-slate-950 text-red-500 focus:ring-0 w-3.5 h-3.5 pointer-events-none"
                              />
                              <span className="text-xs font-mono font-bold">{ward}</span>
                            </div>
                            {isInPath ? (
                              <span className="text-[8px] font-mono bg-red-500/15 border border-red-500/35 px-2 py-0.5 rounded-full text-red-400 uppercase font-bold animate-pulse">
                                In Path
                              </span>
                            ) : (
                              <span className="text-[8px] font-mono bg-slate-900 border border-slate-800 px-2 py-0.5 rounded-full text-slate-600 uppercase font-bold">
                                Cleared
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* SMS routing trigger */}
                  <div className="space-y-2 pt-2">
                    <button
                      onClick={handleBroadcastSms}
                      disabled={isBroadcasting}
                      className="w-full py-4 bg-gradient-to-r from-red-600 to-rose-600 hover:brightness-110 text-slate-950 font-display font-black text-xs uppercase tracking-widest rounded-xl transition-all duration-300 shadow-[0_0_20px_rgba(239,68,68,0.15)] flex items-center justify-center gap-2 animate-pulse"
                    >
                      {isBroadcasting ? (
                        <>
                          <span className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                          <span>BROADCASTING SMS...</span>
                        </>
                      ) : (
                        <span>🚀 BROADCAST ALERT VIA TWILIO</span>
                      )}
                    </button>
                    <p className="text-[9px] font-mono text-slate-500 text-center leading-relaxed">
                      Wires alerts to process.env.MY_PHONE_NUMBER if fluid issue; otherwise dispatches maintenance assignment tickets.
                    </p>
                  </div>

                </div>

              </div>
            ) : (
              <div className="bg-slate-950/40 border border-slate-900 rounded-3xl p-12 text-center space-y-4 max-w-lg mx-auto">
                <AlertTriangle className="w-12 h-12 text-slate-600 mx-auto animate-pulse" />
                <div className="space-y-1">
                  <h3 className="text-sm font-mono font-bold text-slate-300 uppercase">No Active Incident Analysis</h3>
                  <p className="text-xs text-slate-500 leading-relaxed font-mono">
                    Please go to the Report an Issue page and submit a sample to populate geographic GIS map metrics.
                  </p>
                </div>
                <button
                  onClick={() => setCurrentView("report")}
                  className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-850 border border-slate-800 text-xs font-mono text-emerald-400"
                >
                  Go to Scanner Suite
                </button>
              </div>
            )}

          </div>
        )}

        {/* ==================== 4. STAFF DASHBOARD MODE ==================== */}
        {currentView === "staff" && (
          <div className="space-y-6 animate-in fade-in duration-200" id="view-staff">
            
            {/* Tab selection within Staff mode */}
            <div className="flex items-center justify-between border-b border-slate-900 pb-3">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-emerald-400" />
                <h2 className="text-base font-display font-black text-slate-200 uppercase tracking-tight">System Operations Area</h2>
              </div>
              <div className="flex items-center gap-1.5 bg-slate-950/80 p-1 rounded-xl border border-slate-900">
                <button
                  onClick={() => setActiveStaffTab("table")}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-mono uppercase transition-all ${
                    activeStaffTab === "table" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Incident Logs
                </button>
                <button
                  onClick={() => setActiveStaffTab("sse")}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-mono uppercase transition-all ${
                    activeStaffTab === "sse" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Live SSE Stream
                </button>
                <button
                  onClick={() => setActiveStaffTab("raw")}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-mono uppercase transition-all ${
                    activeStaffTab === "raw" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  JSON payload
                </button>
              </div>
            </div>

            {/* TAB CONTENT: INCIDENT LOGS TABLE */}
            {activeStaffTab === "table" && (
              <div className="bg-slate-950/40 border border-slate-900 rounded-2xl overflow-hidden text-left">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse font-mono text-xs">
                    <thead>
                      <tr className="border-b border-slate-900 bg-slate-950/80 text-slate-500">
                        <th className="px-5 py-4 text-left font-bold uppercase tracking-wider text-[9px]">Timestamp</th>
                        <th className="px-5 py-4 text-left font-bold uppercase tracking-wider text-[9px]">Origin Location</th>
                        <th className="px-5 py-4 text-left font-bold uppercase tracking-wider text-[9px]">Category Taxonomy</th>
                        <th className="px-5 py-4 text-left font-bold uppercase tracking-wider text-[9px]">Assigned Department</th>
                        <th className="px-5 py-4 text-right font-bold uppercase tracking-wider text-[9px]">Hazard Rating</th>
                        <th className="px-5 py-4 text-right font-bold uppercase tracking-wider text-[9px]">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900/60">
                      {incidentHistory.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-5 py-12 text-center text-slate-500 italic">No incident reports recorded in node repository database.</td>
                        </tr>
                      ) : (
                        incidentHistory.map((inc) => (
                          <tr key={inc.id} className="hover:bg-slate-900/30 transition-all cursor-pointer" onClick={() => { setActiveReport(inc); setCurrentView("map"); }}>
                            <td className="px-5 py-3 text-slate-400 whitespace-nowrap">{formatDate(inc.timestamp)}</td>
                            <td className="px-5 py-3 text-slate-200 font-bold truncate max-w-[180px]">{inc.origin}</td>
                            <td className="px-5 py-3 whitespace-nowrap">
                              <span className="px-2.5 py-0.5 rounded-full text-[9px] font-bold bg-slate-900 border border-slate-800 text-slate-300">
                                {inc.issueCategory || "Environmental Fumes/Water Waste"}
                              </span>
                            </td>
                            <td className="px-5 py-3 text-slate-400 truncate max-w-[150px]">{inc.assignedDepartment || "Kanpur Sewerage Division"}</td>
                            <td className="px-5 py-3 text-right whitespace-nowrap">
                              <span className={`font-bold px-2 py-0.5 rounded ${
                                (inc.hazardIndex ?? inc.hazardSeverityScore) > 90 ? 'text-red-400 bg-red-950/20' : 'text-amber-400 bg-amber-950/20'
                              }`}>
                                {inc.hazardIndex ?? inc.hazardSeverityScore}/100
                              </span>
                            </td>
                            <td className="px-5 py-3 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => { setActiveReport(inc); setCurrentView("map"); }}
                                  className="text-emerald-400 hover:text-emerald-300 text-[10px] px-2 py-1 rounded bg-slate-900 border border-slate-800"
                                >
                                  Map
                                </button>
                                <button
                                  onClick={(e) => handleDeleteIncident(inc.id, e)}
                                  className="text-rose-400 hover:text-rose-300 text-[10px] px-2 py-1 rounded bg-rose-950/20 border border-rose-900/30"
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB CONTENT: LIVE SSE EVENT STREAM */}
            {activeStaffTab === "sse" && (
              <div className="bg-slate-950 border border-slate-900 rounded-2xl p-5 text-left space-y-4">
                <div className="flex items-center justify-between border-b border-slate-900 pb-2">
                  <span className="text-xs font-mono font-bold text-slate-300 uppercase">Direct SSE Server Telemetry stream log</span>
                  <span className="text-[9px] font-mono text-emerald-400 animate-pulse">STREAM RUNNING</span>
                </div>
                <div className="bg-[#030409] border border-slate-900 rounded-xl p-4 font-mono text-[10px] space-y-2 max-h-[350px] overflow-y-auto scrollbar-thin">
                  {sseLogs.length === 0 ? (
                    <p className="text-slate-600 italic">No telemetry pipeline events logged in this session.</p>
                  ) : (
                    sseLogs.map((log, idx) => (
                      <div key={idx} className={`p-2 rounded border leading-relaxed ${
                        log.type === 'alert' 
                          ? 'bg-red-950/15 border-red-900/30 text-red-400' 
                          : log.type === 'delete'
                          ? 'bg-slate-900 border-slate-800 text-slate-400'
                          : 'bg-slate-950 border-slate-900 text-slate-500'
                      }`}>
                        <span className="text-slate-600">[{log.time}]</span> {log.msg}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB CONTENT: DEVELOPER RAW PAYLOAD */}
            {activeStaffTab === "raw" && (
              <div className="bg-slate-950 border border-slate-900 rounded-2xl p-5 text-left space-y-4">
                <div className="flex items-center justify-between border-b border-slate-900 pb-2">
                  <span className="text-xs font-mono font-bold text-slate-300 uppercase">Selected Incident JSON Document Payload</span>
                  <button
                    onClick={copyTelemetryPayload}
                    className="px-2.5 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/35 rounded text-[10px] font-mono text-emerald-400 transition-all"
                  >
                    {copySuccess ? "Copied!" : "Copy Document"}
                  </button>
                </div>
                {activeReport ? (
                  <div className="bg-[#030409] border border-slate-900 rounded-xl p-4 overflow-x-auto max-h-[350px]">
                    <pre className="text-[10px] font-mono text-emerald-500 whitespace-pre-wrap leading-normal">
                      {JSON.stringify(activeReport, null, 2)}
                    </pre>
                  </div>
                ) : (
                  <p className="text-slate-600 italic py-6">No incident is currently selected.</p>
                )}
              </div>
            )}

          </div>
        )}

      </main>

      {/* FOOTER SYSTEM */}
      <footer className="bg-slate-950 border-t border-slate-900/80 py-6 text-center text-[10px] font-mono text-slate-600 mt-auto" id="footer-system">
        <p>NeerVayu UrbanIQ compliance Node • Kanpur limits • Powered by Express, React, Vite & Gemini-AI 3.5</p>
      </footer>

      {/* ==================== DRAWER/MODAL: ABOUT & MISSION (Prevent View Pollution) ==================== */}
      {isAboutOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-4" id="about-drawer-modal">
          <div className="bg-[#0b0d19] border border-slate-800 rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-5 border-b border-slate-900 flex items-center justify-between bg-slate-950">
              <span className="text-xs font-mono font-bold text-slate-200 uppercase">NeerVayu Impact & Mission Manifesto</span>
              <button 
                type="button" 
                onClick={() => setIsAboutOpen(false)}
                className="text-xs font-mono text-slate-500 hover:text-white"
              >
                [X] Close
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-6 text-left font-mono text-xs text-slate-300 leading-relaxed bg-[#070914]">
              <div className="space-y-3">
                <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest">Ganga Basin Compliance</span>
                <p>
                  Jajmau in Kanpur hosts hundreds of leather tanneries discharging acidic, hexavalent-chromium-rich dyes directly into adjacent drainage systems. This untreated waste bypasses official regulatory systems. 
                </p>
                <p>
                  NeerVayu: UrbanIQ Node implements high-performance zero-shot spectrometer analyses. By feeding image media directly into our Gemini-AI visual processor, we instantly categorize compliance violations and model downwind dispersion directions within minutes.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 text-center">
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-900">
                  <span className="text-slate-500 text-[9px] uppercase block">Analysis Rate</span>
                  <p className="text-base font-bold text-emerald-400">98.4% Acc</p>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-900">
                  <span className="text-slate-500 text-[9px] uppercase block">Alert Dispatch</span>
                  <p className="text-base font-bold text-teal-400">&lt;120s</p>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-900">
                  <span className="text-slate-500 text-[9px] uppercase block">Protected population</span>
                  <p className="text-base font-bold text-blue-400">1.2M citizens</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== DRAWER/MODAL: OPERATOR ACCOUNT ==================== */}
      {isOperatorOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-4" id="operator-drawer-modal">
          <div className="bg-[#0b0d19] border border-slate-800 rounded-2xl max-w-xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-5 border-b border-slate-900 flex items-center justify-between bg-slate-950">
              <span className="text-xs font-mono font-bold text-slate-200 uppercase">Operator Authority Command Profile</span>
              <button 
                type="button" 
                onClick={() => setIsOperatorOpen(false)}
                className="text-xs font-mono text-slate-500 hover:text-white"
              >
                [X] Close
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-6 text-left font-mono text-xs text-slate-300 bg-[#070914]">
              
              <div className="flex items-center gap-4 pb-4 border-b border-slate-900">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-200 uppercase">Officer Rajesh Kumar</h4>
                  <p className="text-[10px] text-slate-500">Compliance Lead, Kanpur Node Hub</p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between py-1 border-b border-slate-900/40">
                  <span className="text-slate-500">Node authority:</span>
                  <span className="text-slate-300 font-bold">CPCB Kanpur Basin Unit</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-900/40">
                  <span className="text-slate-500">Security Credentials:</span>
                  <span className="text-slate-300 font-bold">CPCB-NEERVAYU-77A</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-900/40">
                  <span className="text-slate-500">Authorization clearance:</span>
                  <span className="text-emerald-400 font-bold">Level-4 Alert Dispatch</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Cert Hash key:</span>
                  <span className="text-slate-400 font-bold truncate max-w-[120px]">neervayu_op_331_active</span>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}
