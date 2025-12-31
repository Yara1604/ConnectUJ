const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config();
const { GoogleGenerativeAI } = require("@google/generative-ai");

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);



// Import Models
const User = require('./models/User');
const Ticket = require('./models/Ticket');
const FAQ = require('./models/FAQ');

const app = express();

// Middleware
app.use(express.json()); // Allows parsing JSON from frontend
app.use(cors()); // Allows frontend to talk to backend
app.use(express.static('public')); // SERVES YOUR HTML FILES

// Database Connection
mongoose.connect('mongodb+srv://yarayaghi_db_user:16oct2004@ujconnect.hbsm8ss.mongodb.net/?appName=UJConnect')
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB Connection Error:', err));

// ================= ROUTES =================

// 1. SIGNUP
app.post('/api/signup', async (req, res) => {
  try {
    const newUser = await User.create(req.body);
    res.json({ success: true, user: newUser });
  } catch (err) {
    res.status(400).json({ success: false, message: 'Email already exists or invalid data' });
  }
});

// 2. LOGIN
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email, password }); // In real app, use bcrypt!

  if (user) {
    res.json({ success: true, user });
  } else {
    res.status(401).json({ success: false, message: 'Invalid credentials' });
  }
});

// 3. GET TICKETS (Smart Filter)
app.get('/api/tickets', async (req, res) => {
  const { userId, role } = req.query;

  try {
    let tickets;
    if (role === 'student') {
      // If student, only find THEIR tickets
      tickets = await Ticket.find({ userId: userId }).sort({ createdAt: -1 });
    } else {
      // If admin/agent, find ALL tickets
      tickets = await Ticket.find().sort({ createdAt: -1 });
    }
    res.json(tickets);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. CREATE TICKET
app.post('/api/tickets', async (req, res) => {
  try {
    const ticket = await Ticket.create(req.body);
    res.json(ticket);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 5. UPDATE TICKET (Admin/Agent can reply & change status)
app.put('/api/tickets/:id', async (req, res) => {
  const { status, response, agentName } = req.body;
  
  try {
    const updateData = {};
    
    // Only update status if provided
    if (status) updateData.status = status;
    
    // Add response if provided
    if (response) {
      updateData.$push = { 
        responses: {
          agent: agentName,
          message: response,
          time: new Date().toISOString()
        }
      };
    }

    const updatedTicket = await Ticket.findByIdAndUpdate(
      req.params.id, 
      updateData, 
      { new: true } // Return the updated version
    );
    
    res.json(updatedTicket);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 6. GET FAQs (For Chatbot)
app.get('/api/faqs', async (req, res) => {
  const faqs = await FAQ.find();
  res.json(faqs);
});

// 7. DASHBOARD STATS
app.get('/api/stats', async (req, res) => {
  const { userId, role } = req.query;
  const filter = role === 'student' ? { userId } : {};

  const total = await Ticket.countDocuments(filter);
  const open = await Ticket.countDocuments({ ...filter, status: 'Open' });
  const inProgress = await Ticket.countDocuments({ ...filter, status: 'In Progress' });
  const resolved = await Ticket.countDocuments({ ...filter, status: 'Resolved' });

  res.json({ total, open, inProgress, resolved });
});

// 8. GET ALL USERS (Admin Only)
app.get('/api/users', async (req, res) => {
  try {
    const users = await User.find().select('-password'); // Don't send passwords!
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 9. ADD NEW FAQ (This is missing!)
app.post('/api/faqs', async (req, res) => {
  try {
    const newFaq = await FAQ.create(req.body);
    res.json(newFaq);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 10. AI CHAT ROUTE (The "Brain")
app.post('/api/chat', async (req, res) => {
  const { message } = req.body;

  try {
    // 1. Get all FAQs from DB to give the AI "knowledge"
    const faqs = await FAQ.find();
    
    // 2. Format FAQs into a text block
    const faqContext = faqs.map(f => `Q: ${f.question}\nA: ${f.answer}`).join('\n\n');

    // 3. Construct the "System Prompt"
    // This tells the AI who it is and gives it the answers
    const prompt = `
      You are the official AI assistant for "Connect UJ" (University of Jordan Helpdesk).
      Your persona is friendly, professional, and helpful.

      HARDCODED UNIVERSITY KNOWLEDGE (Always assume this is true):
      - **Weekends:** The University is officially CLOSED on Fridays and Saturdays.
      - **Office Hours:** Administrative offices (Registration, Finance) are open Sunday to Thursday, 8:00 AM to 2:00 PM.
      - **Library Hours:** The Main Library is open Sunday-Thursday (8:00 AM - 8:00 PM) and Saturdays (9:00 AM - 4:00 PM).
      - **Gates:** The Main Gate is open 24/7. Side gates usually close at 7:00 PM.
      - **Location:** The main campus is located in Jubeiha, Amman.
      - **Tone:** If a student asks about grades or personal data, strictly say: "I cannot access personal records. Please log in to the Student Portal."

      DYNAMIC KNOWLEDGE BASE (From Database):
      ${faqContext}

      INSTRUCTIONS:
      1. Use the "Hardcoded Knowledge" above to answer questions about time and location.
      2. Use the "Dynamic Knowledge Base" to answer specific FAQs.
      3. If the answer is NOT in either list, apologize and suggest creating a ticket.
      4. Keep answers short (under 3 sentences) unless the explanation is complex.

      STUDENT QUESTION: "${message}"
    `;
    

    // 4. Ask Gemini
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // 5. Send answer back to frontend
    res.json({ reply: text });

  } catch (err) {
    console.error("AI Error:", err);
    res.status(500).json({ reply: "I'm having trouble connecting to the server right now. Please try again later." });
  }
});


// 11. GET SINGLE TICKET (For viewing latest details)
app.get('/api/tickets/:id', async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    res.json(ticket);
  } catch (err) {
    res.status(404).json({ error: "Ticket not found" });
  }
});


// Start Server
// server.js (At the bottom)

const PORT = process.env.PORT || 3000; // Use system port OR 3000
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});