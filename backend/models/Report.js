const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  sourceEnv: String,
  targetEnv: String,
  missingInTarget: [String],
  extraInTarget: [String],
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Report', reportSchema);
