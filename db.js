import fs from 'fs';
import path from 'path';

const DB_DIR = path.resolve('data');
const DB_FILE = path.join(DB_DIR, 'db.json');

// Ensure database directory and file exist
function initializeDb() {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({ sessions: {} }, null, 2), 'utf8');
  }
}

// Read database contents
function readDb() {
  initializeDb();
  try {
    const data = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Error reading DB, resetting database:', err);
    return { sessions: {} };
  }
}

// Write database contents
function writeDb(data) {
  initializeDb();
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('Error writing to DB:', err);
  }
}

export const db = {
  // Get session by ID, or create a default session if not found
  getSession(sessionId) {
    const data = readDb();
    if (!data.sessions[sessionId]) {
      data.sessions[sessionId] = {
        id: sessionId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        currentStep: 0,
        idea: {
          startupName: '',
          problem: '',
          targetUser: '',
          solution: '',
          uvp: '',
          businessModel: ''
        },
        chatHistory: [],
        evaluation: null,
        feasibility: null,
        personas: null,
        mvp: null,
        pitch: null,
        iterations: [] // Track history of ideas
      };
      writeDb(data);
    }
    return data.sessions[sessionId];
  },

  // Save session details
  saveSession(sessionId, sessionData) {
    const data = readDb();
    data.sessions[sessionId] = {
      ...data.sessions[sessionId],
      ...sessionData,
      updatedAt: new Date().toISOString()
    };
    writeDb(data);
    return data.sessions[sessionId];
  },

  // List all sessions (for loading previous projects)
  listSessions() {
    const data = readDb();
    return Object.values(data.sessions).map(s => ({
      id: s.id,
      startupName: s.idea?.startupName || 'Unnamed Project',
      updatedAt: s.updatedAt,
      currentStep: s.currentStep
    })).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  },

  // Delete/reset session
  deleteSession(sessionId) {
    const data = readDb();
    if (data.sessions[sessionId]) {
      delete data.sessions[sessionId];
      writeDb(data);
      return true;
    }
    return false;
  }
};
