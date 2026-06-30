import { Router } from 'express';
import {
  listIncidentsHandler,
  getIncidentHandler,
  deleteIncidentHandler,
  sseEventsHandler,
  analyzeIncidentHandler,
  broadcastIncidentHandler
} from '../controllers/incidentController.js';

const router = Router();

// Route: Get all incident reports in db
router.get('/incidents', listIncidentsHandler);

// Route: Get specific incident details
router.get('/incidents/:id', getIncidentHandler);

// Route: Delete an incident
router.delete('/incidents/:id', deleteIncidentHandler);

// Route: Trigger colorimetric analysis & plume trajectory modeling
router.post('/incidents/analyze', analyzeIncidentHandler);

// Route: Manually broadcast Twilio SMS alert
router.post('/incidents/broadcast', broadcastIncidentHandler);

// Route: Server-Sent Events (SSE) connection stream for real-time frontend push
router.get('/events', sseEventsHandler);

export default router;
