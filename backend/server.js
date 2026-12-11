import dotenv from "dotenv";
dotenv.config();

import app from "./app.js";
import connectDB from "./config/db.js";

const PORT = process.env.PORT || 5000;

const serverStart = () => {
    connectDB;
    app.listen(PORT, () => {
        console.log(`Server is running on PORT: ${process.env.PORT}`);
    })
}

serverStart();