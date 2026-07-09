import mongoose from "mongoose";

const connectDB = async () => {
  try {
    console.log("Mongo URI:", process.env.MONGODB_URI);

    const conn = await mongoose.connect(process.env.MONGODB_URI);

    console.log("MongoDB Connected:", conn.connection.host);
  } catch (error) {
    console.error("FULL ERROR:");
    console.error(error);
    console.error("STACK:");
    console.error(error.stack);
    process.exit(1);
  }
};

export default connectDB;