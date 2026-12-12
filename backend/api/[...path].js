// Route the REST API paths to the Express application. More specific files under
// api/ (the queue consumer and cron endpoints) keep their own Vercel handlers.
module.exports = require('../src/app');

