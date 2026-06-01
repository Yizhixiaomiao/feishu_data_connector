const express = require('express');
const path = require('path');

const router = express.Router();

router.get('/meta.json', (req, res) => {
  res.sendFile(path.join(__dirname, '../../public/meta.json'));
});

module.exports = router;
