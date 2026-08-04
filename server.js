import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { db } from './services/db.js';
import { ai } from './services/ai.js';

// Setup environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Helper middleware to get API key from request headers
function getApiKey(req) {
  return req.headers['x-api-key'] || process.env.GEMINI_API_KEY;
}

// 1. Session Management
app.get('/api/session', (req, res) => {
  const sessionId = req.query.sessionId || 'default-session';
  try {
    const session = db.getSession(sessionId);
    res.json(session);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve or create session.' });
  }
});

app.post('/api/session/reset', (req, res) => {
  const { sessionId } = req.body;
  if (!sessionId) {
    return res.status(400).json({ error: 'sessionId is required.' });
  }
  try {
    db.deleteSession(sessionId);
    const newSession = db.getSession(sessionId);
    res.json(newSession);
  } catch (error) {
    res.status(500).json({ error: 'Failed to reset session.' });
  }
});

app.post('/api/session/update-idea', (req, res) => {
  const { sessionId, idea } = req.body;
  if (!sessionId || !idea) {
    return res.status(400).json({ error: 'sessionId and idea data are required.' });
  }
  try {
    const session = db.getSession(sessionId);
    session.idea = { ...session.idea, ...idea };
    db.saveSession(sessionId, session);
    res.json(session);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update startup idea.' });
  }
});

// 2. Chat with Startup Mentor
app.post('/api/chat', async (req, res) => {
  const { sessionId, message } = req.body;
  if (!sessionId || !message) {
    return res.status(400).json({ error: 'sessionId and message are required.' });
  }

  try {
    const session = db.getSession(sessionId);
    const apiKey = getApiKey(req);
    
    // Add user message to history
    session.chatHistory.push({ role: 'user', content: message, timestamp: new Date().toISOString() });
    
    // Call AI to get mentor response
    const reply = await ai.chatWithMentor(session.chatHistory, session.idea, message, apiKey);
    
    // Add assistant reply to history
    session.chatHistory.push({ role: 'assistant', content: reply, timestamp: new Date().toISOString() });
    
    db.saveSession(sessionId, session);
    res.json({ reply, chatHistory: session.chatHistory });
  } catch (error) {
    console.error('Error in chat:', error);
    res.status(500).json({ error: error.message || 'Failed to communicate with mentor.' });
  }
});

// 3. Idea Evaluation Form Processor
app.post('/api/evaluate', async (req, res) => {
  const { sessionId } = req.body;
  if (!sessionId) {
    return res.status(400).json({ error: 'sessionId is required.' });
  }

  try {
    const session = db.getSession(sessionId);
    const apiKey = getApiKey(req);
    
    const evaluation = await ai.evaluateIdea(session.idea, apiKey);
    
    // Save to session database
    session.evaluation = evaluation;
    
    // If it's a new evaluation, check if it exists in iterations and save
    const currentIdeaJson = JSON.stringify(session.idea);
    const isAlreadySaved = session.iterations.some(it => JSON.stringify(it.idea) === currentIdeaJson);
    if (!isAlreadySaved && session.idea.startupName) {
      session.iterations.push({
        timestamp: new Date().toISOString(),
        idea: { ...session.idea },
        evaluationSummary: evaluation.assessment
      });
    }

    db.saveSession(sessionId, session);
    res.json(evaluation);
  } catch (error) {
    console.error('Error in evaluate:', error);
    res.status(500).json({ error: error.message || 'Failed to evaluate startup idea.' });
  }
});

// 4. Feasibility Scorer
app.post('/api/feasibility', async (req, res) => {
  const { sessionId } = req.body;
  if (!sessionId) {
    return res.status(400).json({ error: 'sessionId is required.' });
  }

  try {
    const session = db.getSession(sessionId);
    const apiKey = getApiKey(req);
    
    const feasibility = await ai.scoreFeasibility(session.idea, apiKey);
    
    session.feasibility = feasibility;
    db.saveSession(sessionId, session);
    res.json(feasibility);
  } catch (error) {
    console.error('Error in feasibility:', error);
    res.status(500).json({ error: error.message || 'Failed to score feasibility.' });
  }
});

// 5. Customer Persona Generator
app.post('/api/persona', async (req, res) => {
  const { sessionId } = req.body;
  if (!sessionId) {
    return res.status(400).json({ error: 'sessionId is required.' });
  }

  try {
    const session = db.getSession(sessionId);
    const apiKey = getApiKey(req);
    
    const personas = await ai.generatePersona(session.idea, apiKey);
    
    session.personas = personas;
    db.saveSession(sessionId, session);
    res.json(personas);
  } catch (error) {
    console.error('Error in personas:', error);
    res.status(500).json({ error: error.message || 'Failed to generate personas.' });
  }
});

// 6. MVP Feature Suggester
app.post('/api/mvp', async (req, res) => {
  const { sessionId } = req.body;
  if (!sessionId) {
    return res.status(400).json({ error: 'sessionId is required.' });
  }

  try {
    const session = db.getSession(sessionId);
    const apiKey = getApiKey(req);
    
    const mvp = await ai.suggestMVP(session.idea, apiKey);
    
    session.mvp = mvp;
    db.saveSession(sessionId, session);
    res.json(mvp);
  } catch (error) {
    console.error('Error in MVP:', error);
    res.status(500).json({ error: error.message || 'Failed to suggest MVP features.' });
  }
});

// 7. Pitch Script Builder
app.post('/api/pitch', async (req, res) => {
  const { sessionId } = req.body;
  if (!sessionId) {
    return res.status(400).json({ error: 'sessionId is required.' });
  }

  try {
    const session = db.getSession(sessionId);
    const apiKey = getApiKey(req);
    
    const pitch = await ai.buildPitchScript(session.idea, apiKey);
    
    session.pitch = pitch;
    db.saveSession(sessionId, session);
    res.json(pitch);
  } catch (error) {
    console.error('Error in pitch:', error);
    res.status(500).json({ error: error.message || 'Failed to build pitch script.' });
  }
});

// 8. Session History (All Projects)
app.get('/api/history', (req, res) => {
  try {
    const list = db.listSessions();
    res.json(list);
  } catch (error) {
    res.status(500).json({ error: 'Failed to list session history.' });
  }
});

app.delete('/api/session/:id', (req, res) => {
  const { id } = req.params;
  try {
    db.deleteSession(id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete session.' });
  }
});

// Start Express Server
app.listen(PORT, () => {
  console.log(`========================================================`);
  console.log(`🚀 Startup Mentor Server is running locally on port ${PORT}`);
  console.log(`🔗 Access the app at: http://localhost:${PORT}`);
  console.log(`========================================================`);
});
