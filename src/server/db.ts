import fs from 'fs';
import path from 'path';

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
  
  // Additional frontend meta
  imagePresetId?: string;
  customImageBase64?: string;

  // UrbanIQ Node Additions
  issueCategory?: "Environmental Fumes/Water Waste" | "Roads & Pavement Infrastructure" | "Public Utilities (Streetlights/Grid)";
  assignedDepartment?: string;
  titleSummary?: string;
  hazardIndex?: number;
}

const PRESETS: Incident[] = [
  {
    id: "incident-1",
    timestamp: "2026-06-29T07:41:29-07:00",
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
    colorimetricReasoning: "The effluent exhibits a distinct yellow-green chromatic signature under ambient daylight, highly characteristic of hexavalent chromium and heavy metal contamination from industrial tannery discharge.",
    predictedPlumeTrajectory: "South-East",
    estimatedSpeedOfSpreadKmh: 14,
    highRiskWardsInPath: ["Jajmau Ward", "Chakeri Ward", "Rooma Industrial Area"],
    timeToImpactMinutes: 30,
    dispersionRiskLevel: "High",
    plumeModelingReasoning: "A steady north-west wind vector of 14 km/h transports the hazardous plume towards the south-east. A low planetary boundary layer height of 400 meters severely restricts vertical dispersion, trapping ground-level contaminants and intensifying downwind exposure risks.",
    automatedAuthorityAction: "Halt municipal water intake downriver, deploy containment booms, and issue immediate safety advisories for south-eastern downwind wards.",
    imagePresetId: "tannery-effluent-1"
  },
  {
    id: "incident-2",
    timestamp: "2026-06-28T14:32:10-07:00",
    origin: "Sajari Sewage Treatment Bypass, Kanpur",
    windDirection: "North-East",
    windSpeedKmh: 8,
    temperatureC: 31,
    humidityPercent: 72,
    pblhM: 350,
    turbidityEstimate: "high",
    chromaticAnomalyDetected: true,
    dominantColorHex: "#4A4E3D",
    suspectedContaminantClass: "organic_sewage",
    hazardSeverityScore: 78,
    colorimetricReasoning: "A dark gray-brown coloration with high turbidity suggests untreated organic sewage discharge from a major municipal bypass outlet.",
    predictedPlumeTrajectory: "South-West",
    estimatedSpeedOfSpreadKmh: 8,
    highRiskWardsInPath: ["Sajari Ward", "Kidwai Nagar", "Juhi Ward"],
    timeToImpactMinutes: 52,
    dispersionRiskLevel: "Critical",
    plumeModelingReasoning: "A slow North-East wind of 8 km/h causes sluggish transport, but an extremely low PBLH of 350m traps volatile organic compounds (VOCs) and hydrogen sulfide at ground level, posing critical inhalation and contact risks.",
    automatedAuthorityAction: "Initiate emergency sewage diversion gates, alert local public health authorities, and notify water treatment facilities in downwind zones.",
    imagePresetId: "municipal-sewage-1"
  },
  {
    id: "incident-3",
    timestamp: "2026-06-27T10:15:00-07:00",
    origin: "Wajidpur Chromium Reclamation Plant, Kanpur",
    windDirection: "West",
    windSpeedKmh: 18,
    temperatureC: 36,
    humidityPercent: 55,
    pblhM: 850,
    turbidityEstimate: "medium",
    chromaticAnomalyDetected: true,
    dominantColorHex: "#2E5A44",
    suspectedContaminantClass: "inorganic_heavy_metal",
    hazardSeverityScore: 88,
    colorimetricReasoning: "A bright green-tinted stream carrying high levels of chrome-liquor discharge indicative of chemical tannery preprocessing filters failing.",
    predictedPlumeTrajectory: "East",
    estimatedSpeedOfSpreadKmh: 18,
    highRiskWardsInPath: ["Katri Jajmau", "Unnao South", "Shuklaganj East"],
    timeToImpactMinutes: 20,
    dispersionRiskLevel: "Medium",
    plumeModelingReasoning: "Stronger westerly winds of 18 km/h distribute the plume quickly eastward. A high planetary boundary layer height of 850m aids atmospheric dilution, keeping ground-level concentrations relatively moderate.",
    automatedAuthorityAction: "Activate plant emergency shutoff valves, mobilize chromium neutralization chemicals, and alert downwind communities near Katri Jajmau.",
    imagePresetId: "wajidpur-chrome-1"
  }
];

let database: Incident[] = [...PRESETS];

const DB_PATH = path.join(process.cwd(), 'incidents.json');

// Try loading from file system
try {
  if (fs.existsSync(DB_PATH)) {
    const rawData = fs.readFileSync(DB_PATH, 'utf-8');
    database = JSON.parse(rawData);
  } else {
    fs.writeFileSync(DB_PATH, JSON.stringify(database, null, 2));
  }
} catch (e) {
  console.warn("Could not load/save database file. Falling back to robust in-memory database.", e);
}

export const getIncidents = (): Incident[] => {
  return [...database];
};

export const getIncidentById = (id: string): Incident | undefined => {
  return database.find(inc => inc.id === id);
};

export const saveIncident = (incident: Incident): Incident => {
  // Check if exists
  const idx = database.findIndex(inc => inc.id === incident.id);
  if (idx !== -1) {
    database[idx] = incident;
  } else {
    database.unshift(incident); // Store at beginning
  }
  
  // Persist to disk
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(database, null, 2));
  } catch (e) {
    console.error("Could not write database to file.", e);
  }
  
  return incident;
};

export const deleteIncident = (id: string): boolean => {
  const initialLength = database.length;
  database = database.filter(inc => inc.id !== id);
  if (database.length !== initialLength) {
    try {
      fs.writeFileSync(DB_PATH, JSON.stringify(database, null, 2));
    } catch (e) {
      console.error("Could not write database after deletion.", e);
    }
    return true;
  }
  return false;
};
