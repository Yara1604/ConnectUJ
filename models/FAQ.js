const mongoose = require('mongoose');

const FAQSchema = new mongoose.Schema({
  category: String,
  question: String,
  answer: String
});

module.exports = mongoose.model('FAQ', FAQSchema);