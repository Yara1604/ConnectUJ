require('dotenv').config();
const { GoogleGenerativeAI } = require("@google/generative-ai");

async function listMyModels() {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  
  try {
    console.log("Connecting to Google AI...");
    // 1. Ask for the list of models
    // Note: If this fails, your API Key is the problem.
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${process.env.GEMINI_API_KEY}`
    );
    const data = await response.json();

    if (data.error) {
        console.error("❌ API Error:", data.error.message);
        return;
    }

    console.log("\n✅ AVAILABLE MODELS:");
    const chatModels = data.models.filter(m => m.supportedGenerationMethods.includes("generateContent"));
    
    chatModels.forEach(model => {
        // We only care about models that can Chat
        console.log(`- ${model.name.replace('models/', '')}`);
    });

    console.log("\n👉 Please pick one of the names above for your server.js");

  } catch (error) {
    console.error("❌ Network Error:", error.message);
  }
}

listMyModels();