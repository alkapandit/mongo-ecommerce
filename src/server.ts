// import "dotenv/config";
import dotenv from "dotenv";
dotenv.config({ path: ".env" });
dotenv.config({ path: ".env.local", override: true });

import app from "./app";
import { connectDB } from "./common/config/db";

const PORT = process.env.PORT;

// Server start
const startServer = async () => {
  try {
    await connectDB();
    console.log("✅ Database Connected (MongoDB)");

    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("❌ Server startup failed", error);
    process.exit(1);
  }
};

startServer();
