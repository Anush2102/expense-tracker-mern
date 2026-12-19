require('dotenv').config();
const mongoose = require('mongoose');

exports.connect = async () => {
  const uri = process.env.MONGO_URI_TEST;
  // Safety guard: never run tests (which delete data) against a non-test database
  if (!uri || !/-test(\?|$)/.test(uri)) {
    throw new Error('MONGO_URI_TEST must point to a database whose name ends in -test');
  }
  await mongoose.connect(uri);
};

exports.clear = async () => {
  for (const collection of Object.values(mongoose.connection.collections)) {
    await collection.deleteMany({});
  }
};

exports.close = async () => {
  await mongoose.disconnect();
};