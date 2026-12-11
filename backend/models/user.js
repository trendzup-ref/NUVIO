import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        trim: true,
        required: true,
        minLength: [3, "name should atleast contain 3 characters"],
        maxLength: [12, "name should only contain maximum 8 characters"],
    },
    email: {
        type: String,
        trim: true,
        required: true,
        unique: true,
        lowercase: true,
        match: [
            /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
            "Please enter a valid email address"
        ]
    },
    phone: {
        type: String,
        trim: true,
        required: true,
        unique: [true, "This mobile number already exists"],
        match: [
            /^[6-9]\d{9}$/,
            "Please enter a valid 10-digit Indian mobile number"
        ]

    },
    password: {
        type: String,
        trim: true,
        required: true,
        select: false,

    },
    isAccepted: {
        type: Boolean,
        default: false,
        required: [true, "Please accept terms and condition"],
        validate: {
            validator: function (value) {
                return value === true;
            },
            message: "You must accept Terms & Conditions",
        }
    },
    role: {
        type: String,
        enum: ["customer", "admin"],
        default: "customer",
    }
});

export const User = mongoose.model("User", userSchema);