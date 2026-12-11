import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";

const connectDB = async () => {
    try {
        const connection = mongoose.connect(process.env.MONGO_URI);

        console.log(`databse is connected successfully to ${mongoose.connection.host}`);
    } catch (error) {
        console.error("Database connection failed:", error.message);
        process.exit(1);
    }
}

export default connectDB();
