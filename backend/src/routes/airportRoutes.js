const express = require('express');
const { searchAirports } = require('../utils/airports');

const router = express.Router();

router.get('/', (req, res) => {
  const q = req.query.q || '';
  const airports = searchAirports(q);
  res.json({
    success: true,
    data: { airports },
  });
});

module.exports = router;
