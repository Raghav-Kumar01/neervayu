export interface Incident {
  id: string;
  timestamp: string;
  // Meteorological inputs
  origin: string;
  windDirection: string;
  windSpeedKmh: number;
  temperatureC: number;
  humidityPercent: number;
  pblhM: number;
  
  // Colorimetric outputs (Spectrophotometer)
  turbidityEstimate: "high" | "medium" | "low";
  chromaticAnomalyDetected: boolean;
  dominantColorHex: string;
  suspectedContaminantClass: "organic_sewage" | "inorganic_heavy_metal" | "none";
  hazardSeverityScore: number;
  colorimetricReasoning: string;
  
  // Dispersion outputs (Plume modeling)
  predictedPlumeTrajectory: string;
  estimatedSpeedOfSpreadKmh: number;
  highRiskWardsInPath: string[];
  timeToImpactMinutes: number;
  dispersionRiskLevel: "Critical" | "High" | "Medium" | "Low";
  plumeModelingReasoning: string;
  automatedAuthorityAction: string;
  
  // Meta
  imagePresetId?: string;
  customImageBase64?: string;

  // UrbanIQ Node Additions
  issueCategory?: "Environmental Fumes/Water Waste" | "Roads & Pavement Infrastructure" | "Public Utilities (Streetlights/Grid)";
  assignedDepartment?: string;
  titleSummary?: string;
  hazardIndex?: number;
}

export interface AnalysisPayload {
  origin?: string;
  windDirection?: string;
  windSpeedKmh?: number;
  temperatureC?: number;
  humidityPercent?: number;
  pblhM?: number;
  latitude?: number;
  longitude?: number;
  imagePresetId?: string;
  customImageBase64?: string;
}

export interface PresetSample {
  id: string;
  title: string;
  location: string;
  description: string;
  colorHex: string;
  defaultSeverity: number;
  contaminantClass: "organic_sewage" | "inorganic_heavy_metal" | "none";
  imageUrl: string; // fallback SVG representation or styling description
}
