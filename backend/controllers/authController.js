import { User } from "../models/user.js"
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export const registerUser = async (req, res) => {
    try {
        const { name, email, phone, password, confirmPassword, isAccepted } = req.body;

        // check validations

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof phone !== "string" ||
            typeof password !== "string" ||
            typeof confirmPassword !== "string" ||
            !name.trim() ||
            !email.trim() ||
            !phone.trim() ||
            !password ||
            !confirmPassword ||
            !isAccepted
        ) {
            return res.status(400).json({
                success: false,
                message: "All the fields are mandatory"
            })
        }

        const trimmedName = name.trim();
        if (trimmedName.length < 3 || trimmedName.length > 12) {
            return res.status(400).json({
                success: false,
                message: "Name must be between 3 and 12 characters"
            })
        }

        const normalizedEmail = email.trim().toLowerCase();
        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        if (!emailRegex.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Invalid email id",
            })
        }

        const trimmedPhone = phone.trim();
        const phoneRegex = /^[6-9]\d{9}$/;
        if (!phoneRegex.test(trimmedPhone)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid 10-digit Indian mobile number"
            })
        }

        const passwordRegex = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
        if (!passwordRegex.test(password)) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters and include uppercase, lowercase, number, and special character"
            })
        }

        if (isAccepted !== true) {
            return res.status(400).json({
                success: false,
                message: "Please accept terms and conditions"
            })
        }

        if (password !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "Passwords should match"
            })
        }
        // check existing user
        const existingUser = await User.findOne({
            $or: [{ email: normalizedEmail }, { phone: trimmedPhone }]
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: existingUser.email === normalizedEmail
                    ? "User already exists"
                    : "This mobile number already exists",
            })
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const user = await User.create({
            name: trimmedName,
            email: normalizedEmail,
            phone: trimmedPhone,
            password: hashedPassword,
            isAccepted: true,
        })

        return res.status(201).json({
            success: true,
            message: "Registration successful",
            data: {
                name: user.name,
                email: user.email,
                phone: user.phone,
                isAccepted: user.isAccepted,
            }
        })

    } catch (error) {
        if (error?.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: Object.values(error.errors)[0]?.message || "Validation failed"
            })
        }
        if (error?.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "User with this email or mobile number already exists"
            })
        }
        return res.status(500).json({
            success: false,
            message: "Something went wrong!"
        })
    }
}

export const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
            return res.status(400).json({
                success: false,
                message: "Please fill all the credentials"
            })
        }

        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        if (!emailRegex.test(email.trim())) {
            return res.status(400).json({
                success: false,
                message: "Invalid email ID"
            })
        }

        const existingUser = await User.findOne({ email: email.trim().toLowerCase() }).select("+password");

        if (!existingUser) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password!"
            })
        }


        const isPasswordMatched = await bcrypt.compare(
            password,
            existingUser.password
        );

        if (!isPasswordMatched) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            })
        }

        // generate jwt

        const token = jwt.sign({
            id: existingUser._id,
            role: existingUser.role
        },
            process.env.JWT_SECRET_KEY,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || "7d",
            }
        )

        // store jwt in http only cookies

        res.cookie("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000
        })

        return res.status(200).json({
            success: true,
            message: "Login successful",
            data: {
                name: existingUser.name,
                email: existingUser.email,
                phone: existingUser.phone,
                role: existingUser.role,
            }
        })

    } catch (error) {
        console.error("Login error", error);
        return res.status(500).json({
            success: false,
            message: "Login unsuccessful"
        })
    }
}

export const logoutUser = async (req, res) => {
    try {
        res.clearCookie("token", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/"
        });

        return res.status(200).json({
            success: true,
            message: "Logged out successfully"
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const getCurrentUser = async (req, res) => {
    try {
        return res.status(200).json({
            success: true,
            message: "User fetched successfully",
            data: req.user
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};