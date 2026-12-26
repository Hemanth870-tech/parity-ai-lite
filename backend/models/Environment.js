const mongoose = require('mongoose');

const environmentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  envVars: [String],
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Environment', environmentSchema);
