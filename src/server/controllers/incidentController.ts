import { Request, Response } from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import twilio from 'twilio';
import { getIncidents, saveIncident, getIncidentById, deleteIncident, Incident } from '../db.js';

const twilioInit = (twilio as any).default || twilio;

// Initialize Gemini Client lazily if key is available
let aiClient: any = null;
let aiClientInitialized = false;

export const getAiClient = (): any => {
  if (!aiClientInitialized) {
    aiClientInitialized = true;
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey !== 'MY_GEMINI_API_KEY' && apiKey.trim() !== '') {
      try {
        aiClient = new GoogleGenAI({
          apiKey: apiKey,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build',
            }
          }
        });
        console.log("NeerVayu: UrbanIQ Node Gemini AI client successfully initialized server-side.");
      } catch (err) {
        console.error("Error initializing Gemini client:", err);
      }
    } else {
      console.log("No Gemini API key detected. Operating in localized model mode.");
    }
  }
  return aiClient;
};

// Initialize Twilio client lazily
let twilioClient: any = null;
let twilioInitialized = false;

export const getTwilioClient = (): any => {
  if (!twilioInitialized) {
    twilioInitialized = true;
    const twilioAccountSid = process.env.TWILIO_ACCOUNT_SID;
    const twilioAuthToken = process.env.TWILIO_AUTH_TOKEN;
    if (twilioAccountSid && twilioAuthToken && twilioAccountSid.trim() !== "" && twilioAuthToken.trim() !== "") {
      try {
        twilioClient = twilioInit(twilioAccountSid, twilioAuthToken);
        console.log("Twilio SMS alert engine successfully initialized server-side.");
      } catch (err) {
        console.error("Error initializing Twilio Client:", err);
      }
    } else {
      console.log("Twilio credentials missing. SMS alerting simulated.");
    }
  }
  return twilioClient;
};

// Keep track of connected SSE clients
interface SSEClient {
  id: string;
  res: Response;
}
let sseClients: SSEClient[] = [];

// Map wind directions to opposite cardinal plume trajectories (downwind)
const WIND_TO_PLUME_MAP: Record<string, string> = {
  "North": "South",
  "North-East": "South-West",
  "East": "West",
  "South-East": "North-West",
  "South": "North",
  "South-West": "North-East",
  "West": "East",
  "North-West": "South-East"
};

// Map trajectories to downwind wards at risk in Kanpur
const TRAJECTORY_WARDS_MAP: Record<string, string[]> = {
  "South": ["Cantt Ward", "Kalyanpur South", "Chakeri Ward"],
  "South-West": ["Sajari Ward", "Kidwai Nagar", "Juhi Ward"],
  "West": ["Kalyanpur North", "Armapur Estate", "Rawatpur"],
  "North-West": ["Bithoor", "Kalyanpur North", "Ganga Barrage Area"],
  "North": ["Shuklaganj (Unnao)", "Katri Kalyanpur", "Ganga Basin North"],
  "North-East": ["Unnao Industrial District", "Shuklaganj East", "Ganga Basin East"],
  "East": ["Katri Jajmau", "Unnao South", "Jajmau East"],
  "South-East": ["Jajmau Ward", "Chakeri Ward", "Rooma Industrial Area"]
};

// Kanpur industrial hotspots with accurate coordinates
const KANPUR_HOTSPOTS = [
  { name: "Jajmau Tannery Cluster, Kanpur", latitude: 26.4640, longitude: 80.4150 },
  { name: "Sajari Sewage Treatment Bypass, Kanpur", latitude: 26.4170, longitude: 80.3700 },
  { name: "Wajidpur Chromium Reclamation Plant, Kanpur", latitude: 26.4520, longitude: 80.3950 },
  { name: "Dadanagar Industrial Canal, Kanpur", latitude: 26.4420, longitude: 80.3110 },
  { name: "Panki Thermal Ash Pond, Kanpur", latitude: 26.4780, longitude: 80.2450 },
  { name: "Sisamau Nala Outlet, Kanpur", latitude: 26.4820, longitude: 80.3450 }
];

// Helper: Haversine distance formula
function getDistanceFromLatLonInKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth radius in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2); 
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)); 
  return R * c;
}

// Helper: Translate degrees to Cardinal winds
const getWindDirectionFromDegrees = (deg: number): string => {
  const directions = ["North", "North-East", "East", "South-East", "South", "South-West", "West", "North-West"];
  const index = Math.round(((deg % 360) / 45)) % 8;
  return directions[index];
};

const getContaminantLabel = (cClass: string) => {
  if (cClass === 'inorganic_heavy_metal') return "Hexavalent Chromium / Inorganic Heavy Metal";
  if (cClass === 'organic_sewage') return "Untreated Municipal Organic Sewage (BOD)";
  return "None / Natural River Baseline";
};

// Preset baseline specs for local colorimetric matching
const CIVIC_PRESETS: Record<string, {
  issue_category: "Environmental Fumes/Water Waste" | "Roads & Pavement Infrastructure" | "Public Utilities (Streetlights/Grid)";
  title_summary: string;
  assigned_department: string;
  hazard_index: number;
  turbidity_estimate: "high" | "medium" | "low";
  chromatic_anomaly_detected: boolean;
  dominant_color_hex: string;
  suspected_contaminant_class: "organic_sewage" | "inorganic_heavy_metal" | "none";
  hazard_severity_score: number;
  colorimetric_reasoning: string;
}> = {
  "kanpur-wastewater": {
    issue_category: "Environmental Fumes/Water Waste",
    title_summary: "Toxic Chrome Effluent Discharge in Ganga Basin",
    assigned_department: "Kanpur Municipal Sewerage Division",
    hazard_index: 95,
    turbidity_estimate: "high",
    chromatic_anomaly_detected: true,
    dominant_color_hex: "#B5A642",
    suspected_contaminant_class: "inorganic_heavy_metal",
    hazard_severity_score: 95,
    colorimetric_reasoning: "The fluid stream exhibits a severe greenish-yellow hexavalent chromium signature, indicative of untreated industrial tannery effluent bypassing filters directly into the municipal waterway."
  },
  "tannery-effluent-1": {
    issue_category: "Environmental Fumes/Water Waste",
    title_summary: "Toxic Chrome Effluent Discharge in Ganga Basin",
    assigned_department: "Kanpur Municipal Sewerage Division",
    hazard_index: 95,
    turbidity_estimate: "high",
    chromatic_anomaly_detected: true,
    dominant_color_hex: "#B5A642",
    suspected_contaminant_class: "inorganic_heavy_metal",
    hazard_severity_score: 95,
    colorimetric_reasoning: "The fluid stream exhibits a severe greenish-yellow hexavalent chromium signature, indicative of untreated industrial tannery effluent bypassing filters directly into the municipal waterway."
  },
  "municipal-canal-1": {
    issue_category: "Environmental Fumes/Water Waste",
    title_summary: "Untreated Organic Sewage Bypass Canal",
    assigned_department: "Kanpur Municipal Sewerage Division",
    hazard_index: 75,
    turbidity_estimate: "high",
    chromatic_anomaly_detected: true,
    dominant_color_hex: "#5A625C",
    suspected_contaminant_class: "organic_sewage",
    hazard_severity_score: 75,
    colorimetric_reasoning: "A highly turbid, dark gray-green appearance indicating heavy organic load, high biochemical oxygen demand (BOD), and active municipal sewage bypass."
  },
  "black-sludge-1": {
    issue_category: "Environmental Fumes/Water Waste",
    title_summary: "Tannery Spent Dye liquor Outflow",
    assigned_department: "Kanpur Environmental Protection Board",
    hazard_index: 98,
    turbidity_estimate: "high",
    chromatic_anomaly_detected: true,
    dominant_color_hex: "#1E202F",
    suspected_contaminant_class: "inorganic_heavy_metal",
    hazard_severity_score: 98,
    colorimetric_reasoning: "An opaque, blue-black sulfuric stream indicates highly toxic tannery dye waste and spent bath liquors containing elevated chrome-tanning complexes."
  },
  "foamy-brown-1": {
    issue_category: "Environmental Fumes/Water Waste",
    title_summary: "Dadanagar Industrial Foam Discharge",
    assigned_department: "Kanpur Central Effluent Control Cell",
    hazard_index: 85,
    turbidity_estimate: "high",
    chromatic_anomaly_detected: true,
    dominant_color_hex: "#4E3524",
    suspected_contaminant_class: "organic_sewage",
    hazard_severity_score: 85,
    colorimetric_reasoning: "A thick, coffee-brown liquid carrying persistent white foam blankets indicates high surfactant levels, complex organic sewage, and industrial detergent waste."
  },
  "grey-sludge-1": {
    issue_category: "Environmental Fumes/Water Waste",
    title_summary: "Katri sandbank sludge pipeline breach",
    assigned_department: "Kanpur Municipal Sewerage Division",
    hazard_index: 82,
    turbidity_estimate: "high",
    chromatic_anomaly_detected: true,
    dominant_color_hex: "#7D8489",
    suspected_contaminant_class: "organic_sewage",
    hazard_severity_score: 82,
    colorimetric_reasoning: "Dense, ash-grey sludge and suspended silt pouring directly onto the riverbed suggests heavy particulate municipal and leather-shaving waste mixtures."
  },
  "severe-pothole": {
    issue_category: "Roads & Pavement Infrastructure",
    title_summary: "Severe Deep Pothole Structural Road Failure",
    assigned_department: "PWD Road Maintenance Wing",
    hazard_index: 84,
    turbidity_estimate: "low",
    chromatic_anomaly_detected: false,
    dominant_color_hex: "#434343",
    suspected_contaminant_class: "none",
    hazard_severity_score: 84,
    colorimetric_reasoning: "Structural failure in pavement asphalt has formed a deep pothole with exposed aggregate, creating an immediate kinetic safety hazard for two-wheeled transit vehicles."
  },
  "broken-streetlight": {
    issue_category: "Public Utilities (Streetlights/Grid)",
    title_summary: "Total Streetlight Grid Luminaire Outage",
    assigned_department: "KESCO Streetlight Grid Authority",
    hazard_index: 72,
    turbidity_estimate: "low",
    chromatic_anomaly_detected: false,
    dominant_color_hex: "#121212",
    suspected_contaminant_class: "none",
    hazard_severity_score: 72,
    colorimetric_reasoning: "An entire street segment's luminaire housing is dark due to active ballast failure, creating severe night-time visibility reductions and safety risks."
  }
};

/**
 * Controller: List all incident reports
 */
export const listIncidentsHandler = (req: Request, res: Response) => {
  try {
    const incidents = getIncidents();
    res.json(incidents);
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to list incidents." });
  }
};

/**
 * Controller: Get specific incident details
 */
export const getIncidentHandler = (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    const incident = getIncidentById(id);
    if (!incident) {
      return res.status(404).json({ error: `Incident with ID ${id} not found.` });
    }
    res.json(incident);
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to retrieve incident." });
  }
};

/**
 * Controller: Delete incident and broadcast removal
 */
export const deleteIncidentHandler = (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    const success = deleteIncident(id);
    if (!success) {
      return res.status(404).json({ error: `Incident with ID ${id} not found.` });
    }
    
    // Broadcast event so frontends instantly remove it from their lists
    broadcastEvent('incident_deleted', { id });
    
    res.json({ message: "Incident deleted successfully.", id });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to delete incident." });
  }
};

/**
 * Controller: SSE Connection Endpoint
 */
export const sseEventsHandler = (req: Request, res: Response) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no' // Prevent proxy buffering
  });
  
  // Send initial keep-alive
  res.write(': sse connection established\n\n');
  
  const clientId = Date.now().toString();
  const newClient: SSEClient = { id: clientId, res };
  sseClients.push(newClient);
  console.log(`SSE Client connected. Active clients: ${sseClients.length}`);
  
  // Set up periodic heartbeat ping every 15 seconds to keep connection alive on Cloud Run
  const heartbeatInterval = setInterval(() => {
    try {
      res.write(': heartbeat keep-alive\n\n');
    } catch (err) {
      console.error("Error sending SSE heartbeat ping:", err);
    }
  }, 15000);
  
  req.on('close', () => {
    clearInterval(heartbeatInterval);
    sseClients = sseClients.filter(client => client.id !== clientId);
    console.log(`SSE Client disconnected. Active clients: ${sseClients.length}`);
  });
};

/**
 * Helper: Broadcast SSE event to all connected dashboards
 */
const broadcastEvent = (eventType: string, data: any) => {
  sseClients.forEach(client => {
    try {
      client.res.write(`event: ${eventType}\n`);
      client.res.write(`data: ${JSON.stringify(data)}\n\n`);
    } catch (err) {
      console.error("Failed to broadcast to SSE client:", err);
    }
  });
};

/**
 * Controller: Main analytical controller
 * Receives meteorological data, plus an optional preset ID or custom base64 image,
 * analyzes colorimetry, models spatial plume dispersion, stores result, and broadcasts over SSE.
 */
export const analyzeIncidentHandler = async (req: Request, res: Response) => {
  try {
    const {
      origin: inputOrigin,
      windDirection: inputWindDirection,
      windSpeedKmh: inputWindSpeedKmh,
      temperatureC: inputTemperatureC,
      humidityPercent: inputHumidityPercent,
      pblhM = 400,
      imagePresetId = "tannery-effluent-1",
      customImageBase64,
      latitude,
      longitude
    } = req.body;

    let origin = inputOrigin || "Jajmau Tannery Cluster, Kanpur";
    let lat = latitude ? Number(latitude) : 26.4499;
    let lng = longitude ? Number(longitude) : 80.3319;

    // A. Proximity computation to nearest industrial hotspot if coordinates are active
    if (latitude && longitude) {
      let minDistance = Infinity;
      let nearestHotspot = KANPUR_HOTSPOTS[0];
      for (const hotspot of KANPUR_HOTSPOTS) {
        const dist = getDistanceFromLatLonInKm(lat, lng, hotspot.latitude, hotspot.longitude);
        if (dist < minDistance) {
          minDistance = dist;
          nearestHotspot = hotspot;
        }
      }
      origin = `${nearestHotspot.name} (${minDistance.toFixed(2)} km from detected GPS)`;
      lat = nearestHotspot.latitude;
      lng = nearestHotspot.longitude;
    }

    // B. Automated Meteorological Fetch from Open-Meteo
    let windSpeedKmh = inputWindSpeedKmh !== undefined ? Number(inputWindSpeedKmh) : 14;
    let windDirection = inputWindDirection || "North-West";
    let temperatureC = inputTemperatureC !== undefined ? Number(inputTemperatureC) : 34;
    let humidityPercent = inputHumidityPercent !== undefined ? Number(inputHumidityPercent) : 65;

    try {
      console.log(`Querying live meteorological metrics from Open-Meteo for Kanpur area [${lat}, ${lng}]...`);
      const weatherRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m`);
      if (weatherRes.ok) {
        const weatherData = await weatherRes.json();
        if (weatherData && weatherData.current) {
          const cur = weatherData.current;
          if (cur.temperature_2m !== undefined && cur.temperature_2m !== null) {
            temperatureC = Math.round(cur.temperature_2m);
          }
          if (cur.relative_humidity_2m !== undefined && cur.relative_humidity_2m !== null) {
            humidityPercent = Math.round(cur.relative_humidity_2m);
          }
          if (cur.wind_speed_10m !== undefined && cur.wind_speed_10m !== null) {
            windSpeedKmh = Math.round(cur.wind_speed_10m);
          }
          if (cur.wind_direction_10m !== undefined && cur.wind_direction_10m !== null) {
            windDirection = getWindDirectionFromDegrees(cur.wind_direction_10m);
          }
          console.log(`Live meteorological synchronization complete. Temperature: ${temperatureC}°C, Wind Speed: ${windSpeedKmh} km/h, Wind Direction: ${windDirection}`);
        }
      }
    } catch (weatherErr) {
      console.error("Open-Meteo synchronization failed. Defaulting to local model variables:", weatherErr);
    }

    console.log(`Processing report from origin: ${origin}, preset: ${imagePresetId}`);

    // --- SECTION 1: UPGRADED GEMINI MULTIMODAL GENERALIZED CIVIC ANALYSIS ---
    let analysisResult: any = null;
    const activeAiClient = getAiClient();

    if (activeAiClient && (customImageBase64 || imagePresetId)) {
      try {
        console.log("Analyzing sample using Gemini server-side vision AI as generalized civic analyzer...");
        let promptText = `
Perform a zero-shot civic and environmental intelligence analysis of the provided media/sample image or description. 
First, classify the issue into exactly one of our structured taxonomy categories:
1. "Environmental Fumes/Water Waste" (for fluid spills, wastewater, toxic fumes, river pollution, sewage, etc.)
2. "Roads & Pavement Infrastructure" (for potholes, sidewalk damage, missing guardrails, collapsed roads, aggregate exposure, etc.)
3. "Public Utilities (Streetlights/Grid)" (for broken streetlights, exposed power lines, grid failure, transformer leakage, etc.)

Provide a short, high-impact title summary, assign it to the responsible municipal department (e.g. 'Kanpur Municipal Sewerage Division', 'PWD Road Maintenance Wing', or 'KESCO Streetlight Grid Authority'), estimate a Hazard Index from 1-100 based on public safety risk, isolate the dominant color hex, and provide a clear engineering description of the findings.

Produce your response strictly in the requested JSON schema.
`;

        let contents: any[] = [];
        
        if (customImageBase64) {
          const cleanBase64 = customImageBase64.replace(/^data:image\/\w+;base64,/, '');
          contents.push({
            inlineData: {
              mimeType: "image/jpeg",
              data: cleanBase64
            }
          });
        } else {
          const desc = CIVIC_PRESETS[imagePresetId] || CIVIC_PRESETS["kanpur-wastewater"];
          promptText += `\nFor this analysis, evaluate an issue matching this description: ${desc.colorimetric_reasoning}. Centered at color ${desc.dominant_color_hex}. Preset category: ${desc.issue_category}.`;
        }

        contents.push(promptText);

        const aiResponse = await activeAiClient.models.generateContent({
          model: "gemini-3.5-flash",
          contents: contents,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                issue_category: { type: Type.STRING, description: "Must be 'Environmental Fumes/Water Waste', 'Roads & Pavement Infrastructure', or 'Public Utilities (Streetlights/Grid)'" },
                title_summary: { type: Type.STRING, description: "Short descriptive title, e.g. 'Jajmau Chromium Tannery Spill'" },
                assigned_department: { type: Type.STRING, description: "Assigned municipal department route" },
                hazard_index: { type: Type.INTEGER, description: "Hazard/Severity rating from 1 to 100" },
                turbidity_estimate: { type: Type.STRING, description: "Must be 'high', 'medium', or 'low'. Default to 'low' for non-water issues." },
                chromatic_anomaly_detected: { type: Type.BOOLEAN },
                dominant_color_hex: { type: Type.STRING, description: "Dominant color hex, e.g. #B5A642" },
                suspected_contaminant_class: { type: Type.STRING, description: "Must be 'organic_sewage', 'inorganic_heavy_metal', or 'none'" },
                hazard_severity_score: { type: Type.INTEGER, description: "Match hazard_index" },
                colorimetric_reasoning: { type: Type.STRING, description: "Scientific or civic reasoning." }
              },
              required: [
                "issue_category",
                "title_summary",
                "assigned_department",
                "hazard_index",
                "turbidity_estimate",
                "chromatic_anomaly_detected",
                "dominant_color_hex",
                "suspected_contaminant_class",
                "hazard_severity_score",
                "colorimetric_reasoning"
              ]
            },
            systemInstruction: "You are NeerVayu: UrbanIQ Node, an expert civic and environmental forensic AI operating in Kanpur. Categorize and analyze issues accurately and concisely."
          }
        });

        if (aiResponse.text) {
          analysisResult = JSON.parse(aiResponse.text.trim());
          console.log("Successfully retrieved response from Gemini API:", analysisResult);
        }
      } catch (geminiErr) {
        console.error("Gemini Vision AI call failed. Falling back to localized database.", geminiErr);
      }
    }

    // B. Fallback to localized database if Gemini fails or is inactive
    if (!analysisResult) {
      console.log("Using localized civic-environmental preset database...");
      const matchingPreset = CIVIC_PRESETS[imagePresetId] || CIVIC_PRESETS["kanpur-wastewater"];
      analysisResult = {
        issue_category: matchingPreset.issue_category,
        title_summary: matchingPreset.title_summary,
        assigned_department: matchingPreset.assigned_department,
        hazard_index: matchingPreset.hazard_index,
        turbidity_estimate: matchingPreset.turbidity_estimate,
        chromatic_anomaly_detected: matchingPreset.chromatic_anomaly_detected,
        dominant_color_hex: matchingPreset.dominant_color_hex,
        suspected_contaminant_class: matchingPreset.suspected_contaminant_class,
        hazard_severity_score: matchingPreset.hazard_severity_score,
        colorimetric_reasoning: matchingPreset.colorimetric_reasoning
      };
    }

    // --- SECTION 2: METEOROLOGICAL DISPERSION OR MAINTENANCE ROUTING ---
    const isWaterSpill = analysisResult.issue_category === "Environmental Fumes/Water Waste";
    
    let predictedPlumeTrajectory = "N/A - Localized";
    let estimatedSpeedOfSpreadKmh = 0;
    let highRiskWardsInPath: string[] = [];
    let timeToImpactMinutes = 0;
    let dispersionRiskLevel: "Critical" | "High" | "Medium" | "Low" = "Low";
    let plumeModelingReasoning = "N/A - Non-dispersion infrastructure issue.";
    let automatedAuthorityAction = `Automated maintenance ticket dispatched directly to ${analysisResult.assigned_department}.`;

    if (isWaterSpill) {
      predictedPlumeTrajectory = WIND_TO_PLUME_MAP[windDirection] || "South-East";
      estimatedSpeedOfSpreadKmh = Number(windSpeedKmh);
      
      // Outputting trajectory cones for Jajmau, Chakeri, and Rooma Wards
      highRiskWardsInPath = TRAJECTORY_WARDS_MAP[predictedPlumeTrajectory] || ["Jajmau Ward", "Chakeri Ward", "Rooma Industrial Area"];
      
      // Ensure these wards are prominently shown in water issue paths
      if (!highRiskWardsInPath.includes("Jajmau Ward") && predictedPlumeTrajectory === "South-East") {
        highRiskWardsInPath.unshift("Jajmau Ward", "Chakeri Ward", "Rooma Industrial Area");
      }

      const averageDistanceKm = 7;
      timeToImpactMinutes = Math.max(5, Math.round((averageDistanceKm / Math.max(1, estimatedSpeedOfSpreadKmh)) * 60));

      if (pblhM < 500) {
        dispersionRiskLevel = windSpeedKmh < 10 ? "Critical" : "High";
      } else if (pblhM < 800) {
        dispersionRiskLevel = windSpeedKmh < 10 ? "High" : "Medium";
      } else {
        dispersionRiskLevel = windSpeedKmh < 15 ? "Medium" : "Low";
      }

      plumeModelingReasoning = `A steady ${windDirection.toLowerCase()} wind vector of ${windSpeedKmh} km/h transports the hazardous plume towards the ${predictedPlumeTrajectory.toLowerCase()}. A boundary layer height of ${pblhM} meters ${pblhM < 500 ? "restricts vertical dispersion, trapping ground-level contaminants" : "facilitates vertical mixing"}.`;

      if (analysisResult.suspected_contaminant_class === "inorganic_heavy_metal") {
        automatedAuthorityAction = `Halt municipal water intake downriver, deploy heavy metal containment filters, and issue immediate safety advisories for ${predictedPlumeTrajectory.toLowerCase()} downwind wards.`;
      } else {
        automatedAuthorityAction = `Deploy active chlorine disinfection blocks, close downriver aquaculture sites, and activate containment booms to control pathogen dispersion in ${predictedPlumeTrajectory.toLowerCase()} wards.`;
      }
    }

    // --- SECTION 3: DATABASE SAVE AND SSE BROADCAST ---
    const newIncident: Incident = {
      id: `incident-${Date.now()}`,
      timestamp: new Date().toISOString(),
      origin,
      windDirection,
      windSpeedKmh,
      temperatureC,
      humidityPercent,
      pblhM,
      
      turbidityEstimate: analysisResult.turbidity_estimate,
      chromaticAnomalyDetected: analysisResult.chromatic_anomaly_detected,
      dominantColorHex: analysisResult.dominant_color_hex,
      suspectedContaminantClass: analysisResult.suspected_contaminant_class,
      hazardSeverityScore: analysisResult.hazard_severity_score,
      colorimetricReasoning: analysisResult.colorimetric_reasoning,
      
      predictedPlumeTrajectory,
      estimatedSpeedOfSpreadKmh,
      highRiskWardsInPath,
      timeToImpactMinutes,
      dispersionRiskLevel,
      plumeModelingReasoning,
      automatedAuthorityAction,
      
      imagePresetId,
      customImageBase64,

      // UrbanIQ additions
      issueCategory: analysisResult.issue_category,
      assignedDepartment: analysisResult.assigned_department,
      titleSummary: analysisResult.title_summary,
      hazardIndex: analysisResult.hazard_index
    };

    // Save report in db
    saveIncident(newIncident);

    // Broadcast instant update to all active SSE dashboards
    broadcastEvent('new_incident_alert', newIncident);

    // Trigger Twilio SMS alert synchronously (real or simulated)
    const activeTwilioClient = getTwilioClient();
    const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;
    const myPhoneNumber = process.env.MY_PHONE_NUMBER;

    if (activeTwilioClient && twilioPhoneNumber && myPhoneNumber) {
      let smsBody = "";
      if (newIncident.issueCategory === "Environmental Fumes/Water Waste") {
        smsBody = `🚨 NEERVAYU ENVIRONMENT ALERT: A ${newIncident.dispersionRiskLevel} Risk Plume modeled in Kanpur!
Origin: ${newIncident.origin}
Contaminant: ${getContaminantLabel(newIncident.suspectedContaminantClass)}
Est. Time to Impact: ~${newIncident.timeToImpactMinutes} mins
High-Risk Wards: ${newIncident.highRiskWardsInPath.join(', ')}
Action: ${newIncident.automatedAuthorityAction}`;
      } else {
        smsBody = `👷 NEERVAYU CIVIC ASSIGNMENT: New ticket generated!
Ticket ID: ${newIncident.id}
Title: ${newIncident.titleSummary}
Category: ${newIncident.issueCategory}
Hazard Index: ${newIncident.hazardIndex}/100
Assigned Dept: ${newIncident.assignedDepartment}
Details: ${newIncident.colorimetricReasoning}`;
      }

      console.log("Sending SMS alert via Twilio...");
      activeTwilioClient.messages.create({
        body: smsBody,
        from: twilioPhoneNumber,
        to: myPhoneNumber
      })
      .then((msg: any) => console.log(`Twilio SMS Alert dispatched. Message SID: ${msg.sid}`))
      .catch((err: any) => console.error("Twilio SMS transmission failed:", err));
    } else {
      console.log("Twilio credentials or destination numbers missing. Skipping SMS dispatch.");
    }

    // Return the response matching the exact structured JSON requested
    res.json({
      predicted_plume_trajectory: newIncident.predictedPlumeTrajectory,
      estimated_speed_of_spread_kmh: newIncident.estimatedSpeedOfSpreadKmh,
      high_risk_wards_in_path: newIncident.highRiskWardsInPath,
      time_to_impact_minutes: newIncident.timeToImpactMinutes,
      dispersion_risk_level: newIncident.dispersionRiskLevel,
      plume_modeling_reasoning: newIncident.plumeModelingReasoning,
      automated_authority_action: newIncident.automatedAuthorityAction,
      color_analysis: analysisResult,
      incident_id: newIncident.id
    });

  } catch (error: any) {
    console.error("Analytical engine error:", error);
    res.status(500).json({ error: error.message || "An unexpected error occurred during modeling." });
  }
};

/**
 * Controller: Manually broadcast Twilio SMS alert for an existing incident
 */
export const broadcastIncidentHandler = async (req: Request, res: Response) => {
  try {
    const { id } = req.body;
    const incident = getIncidentById(id);
    if (!incident) {
      return res.status(404).json({ error: `Incident with ID ${id} not found.` });
    }

    let smsDispatched = false;
    let smsDetails = "";

    const activeTwilioClient = getTwilioClient();
    const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;
    const myPhoneNumber = process.env.MY_PHONE_NUMBER;

    if (activeTwilioClient && twilioPhoneNumber && myPhoneNumber) {
      let smsBody = "";
      if (incident.issueCategory === "Environmental Fumes/Water Waste") {
        smsBody = `🚨 NEERVAYU ENVIRONMENT ALERT: A ${incident.dispersionRiskLevel} Risk Plume modeled in Kanpur!
Origin: ${incident.origin}
Contaminant: ${getContaminantLabel(incident.suspectedContaminantClass)}
Est. Time to Impact: ~${incident.timeToImpactMinutes} mins
High-Risk Wards: ${incident.highRiskWardsInPath.join(', ')}
Action: ${incident.automatedAuthorityAction}`;
      } else {
        smsBody = `👷 NEERVAYU CIVIC ASSIGNMENT: New ticket generated!
Ticket ID: ${incident.id}
Title: ${incident.titleSummary}
Category: ${incident.issueCategory}
Hazard Index: ${incident.hazardIndex}/100
Assigned Dept: ${incident.assignedDepartment}
Details: ${incident.colorimetricReasoning}`;
      }

      console.log("Broadcasting crisis SMS alert via Twilio...");
      try {
        const msg = await activeTwilioClient.messages.create({
          body: smsBody,
          from: twilioPhoneNumber,
          to: myPhoneNumber
        });
        console.log(`Twilio SMS Alert manually dispatched. Message SID: ${msg.sid}`);
        smsDispatched = true;
        smsDetails = `Dispatched successfully (SID: ${msg.sid})`;
      } catch (err: any) {
        console.error("Twilio SMS manual transmission failed:", err);
        smsDetails = `Twilio Error: ${err.message}`;
      }
    } else {
      console.log("Twilio credentials missing. Simulating SMS broadcast.");
      smsDispatched = true;
      smsDetails = "Simulated successfully (Credentials missing)";
    }

    res.json({
      success: true,
      dispatched: smsDispatched,
      details: smsDetails,
      message: `Emergency SMS report broadcast complete for Kanpur ${incident.predictedPlumeTrajectory} wards.`
    });
  } catch (error: any) {
    console.error("Error during manual SMS broadcast:", error);
    res.status(500).json({ error: error.message || "Failed to broadcast SMS." });
  }
};
