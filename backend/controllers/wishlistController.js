
import mongoose from "mongoose";
import { Wishlist } from "../models/wishlist.js";
import { Product } from "../models/product.js";

// ADD PRODUCT TO WISHLIST
export const addToWishlist = async (req, res, next) => {
    try {
        const { productId } = req.body;

        if (!mongoose.isValidObjectId(productId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        const product = await Product.findOne({
            _id: productId,
            isActive: true
        });

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        let wishlist = await Wishlist.findOne({
            user: req.user._id
        });

        if (!wishlist) {
            wishlist = await Wishlist.create({
                user: req.user._id,
                products: [productId]
            });
        } else {
            const alreadyExists = wishlist.products.some(
                id => id.toString() === productId
            );

            if (alreadyExists) {
                return res.status(409).json({
                    success: false,
                    message: "Product already in wishlist"
                });
            }

            wishlist.products.push(productId);
            await wishlist.save();
        }

        return res.status(200).json({
            success: true,
            message: "Product added to wishlist",
            data: wishlist
        });

    } catch (error) {
        next(error);
    }
};

// GET CUSTOMER WISHLIST
export const getWishlist = async (req, res, next) => {
    try {
        const wishlist = await Wishlist.findOne({
            user: req.user._id
        }).populate("products");

        return res.status(200).json({
            success: true,
            data: wishlist || { products: [] }
        });

    } catch (error) {
        next(error);
    }
};

// REMOVE PRODUCT FROM WISHLIST
export const removeFromWishlist = async (req, res, next) => {
    try {
        const { productId } = req.params;

        if (!mongoose.isValidObjectId(productId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        const wishlist = await Wishlist.findOneAndUpdate(
            { user: req.user._id },
            { $pull: { products: productId } },
            { new: true }
        ).populate("products");

        if (!wishlist) {
            return res.status(404).json({
                success: false,
                message: "Wishlist not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Product removed from wishlist",
            data: wishlist
        });

    } catch (error) {
        next(error);
    }
};