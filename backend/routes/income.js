const Income = require('../models/Income');
module.exports = require('./transactions')(Income, 'income');
