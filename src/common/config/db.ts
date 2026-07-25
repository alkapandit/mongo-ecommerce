import mongoose from "mongoose";

mongoose.set("strictQuery", true);

export const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI is not defined in the environment");
  }

  await mongoose.connect(uri);
};

export default mongoose;
