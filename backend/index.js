const express = require('express');
const app = express();

app.use(require('./src/app'));
app.createApp = require('./src/appFactory').createApp;

module.exports = app;

