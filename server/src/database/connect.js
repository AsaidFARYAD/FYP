// MongoDB Atlas connection (SDD 4.7.2: one connection pool created at start-up;
// only the Express API connects to the database).
import mongoose from 'mongoose';

export async function connectDatabase(uri) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  return mongoose.connection;
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
}

// 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
export function databaseState() {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  return states[mongoose.connection.readyState] ?? 'unknown';
}
