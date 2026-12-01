import mongoose from 'mongoose';
let pending;
export default function connectDB(uri) {
  if (mongoose.connection.readyState === 1) return Promise.resolve(mongoose.connection);
  if (!pending)
    pending = mongoose
      .connect(uri, { serverSelectionTimeoutMS: 10000, autoIndex: false })
      .catch((error) => {
        pending = undefined;
        throw error;
      });
  return pending;
}
