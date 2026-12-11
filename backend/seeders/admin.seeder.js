
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { User } from "../models/user.js";

// Load environment variables
dotenv.config();

// Main function to create admin
const createAdmin = async () => {
    try {
        // 1. Check MongoDB connection string
        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI is missing in .env file");
        }

        // 2. Connect to MongoDB
        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB connected successfully");

        // 3. Check whether admin credentials exist
        const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PHONE, ADMIN_PASSWORD } = process.env;

        if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PHONE || !ADMIN_PASSWORD) {
            throw new Error("Admin environment variables are missing");
        }

        // 4. Check whether an admin already exists
        const existingAdmin = await User.findOne({
            email: ADMIN_EMAIL.toLowerCase()
        });

        if (existingAdmin) {
            existingAdmin.password = await bcrypt.hash(ADMIN_PASSWORD, 12);
            await existingAdmin.save();

            console.log("Existing admin password updated successfully!");
            return;
        }

        // 5. Create admin document
        const admin = new User({
            name: ADMIN_NAME,
            email: ADMIN_EMAIL.toLowerCase(),
            phone: ADMIN_PHONE,
            password: await bcrypt.hash(ADMIN_PASSWORD, 12), confirmPassword: ADMIN_PASSWORD,
            isAccepted: true,
            role: "admin"
        });

        // 6. Validate all fields, including confirmPassword
        await admin.validate();

        // 7. Remove confirmPassword before database insertion
        admin.confirmPassword = undefined;

        // 8. Save admin in MongoDB
        // Existing User model should hash the password in its pre-save hook.
        await admin.save({ validateBeforeSave: false });

        console.log("Admin created successfully!");

    } catch (error) {
        console.error("Admin seeding failed:", error.message);

    } finally {
        // 9. Close MongoDB connection
        await mongoose.disconnect();
        console.log("MongoDB connection closed");
    }
};

// Execute function
createAdmin();