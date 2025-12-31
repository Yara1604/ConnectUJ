const mongoose = require('mongoose');

const TicketSchema = new mongoose.Schema({
  userId: { type: String, required: true }, // Links ticket to a User's _id
  title: String,
  category: String,
  priority: String,
  status: { type: String, default: 'Open' },
  description: String,
  responses: [{
    agent: String,
    message: String,
    time: String
  }]
}, { timestamps: true }); // Automatically adds 'createdAt' and 'updatedAt'

module.exports = mongoose.model('Ticket', TicketSchema);