const express = require('express');
const mongoose = require('mongoose');
const Environment = require('../models/Environment');
const Report = require('../models/Report');

const router = express.Router();

router.post('/compare', async (req, res, next) => {
  const { sourceEnvId, targetEnvId } = req.body || {};
  if (
    !mongoose.isValidObjectId(sourceEnvId)
    || !mongoose.isValidObjectId(targetEnvId)
    || sourceEnvId === targetEnvId
  ) {
    return res.status(400).json({ error: 'Provide distinct, valid sourceEnvId and targetEnvId values' });
  }

  try {
    const [sourceEnv, targetEnv] = await Promise.all([
      Environment.findById(sourceEnvId),
      Environment.findById(targetEnvId),
    ]);

    if (!sourceEnv || !targetEnv) {
      return res.status(404).json({ error: 'Source or target environment not found' });
    }
    if (
      !Array.isArray(sourceEnv.envVars)
      || sourceEnv.envVars.some(value => typeof value !== 'string')
      || !Array.isArray(targetEnv.envVars)
      || targetEnv.envVars.some(value => typeof value !== 'string')
    ) {
      return res.status(500).json({ error: 'Environment data is invalid' });
    }

    const sourceVars = new Set(sourceEnv.envVars);
    const targetVars = new Set(targetEnv.envVars);
    const report = await Report.create({
      sourceEnv: sourceEnv.name,
      targetEnv: targetEnv.name,
      missingInTarget: [...sourceVars].filter(value => !targetVars.has(value)),
      extraInTarget: [...targetVars].filter(value => !sourceVars.has(value)),
    });
    return res.status(201).json(report);
  } catch (error) {
    return next(error);
  }
});

router.get('/', async (req, res, next) => {
  try {
    return res.json(await Report.find());
  } catch (error) {
    return next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid report ID' });
  }

  try {
    const report = await Report.findByIdAndDelete(req.params.id);
    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }
    return res.json({ message: 'Report deleted' });
  } catch (error) {
    return next(error);
  }
});

router.use((error, req, res, next) => {
  console.error(error);
  return res.status(500).json({ error: 'Internal server error' });
});

module.exports = router;
