
import mongoose from "mongoose";
import { Cart } from "../models/cart.js";
import { Product } from "../models/product.js";

// ADD PRODUCT TO CART
export const addToCart = async (req, res, next) => {
    try {
        const { productId, variantId, quantity = 1 } = req.body;

        if (
            !mongoose.isValidObjectId(productId) ||
            !mongoose.isValidObjectId(variantId) ||
            !Number.isInteger(quantity) ||
            quantity <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid product, variant or quantity"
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

        const variant = product.variants.id(variantId);

        if (!variant) {
            return res.status(404).json({
                success: false,
                message: "Product variant not found"
            });
        }

        let cart = await Cart.findOne({
            user: req.user._id
        });

        if (!cart) {
            cart = new Cart({
                user: req.user._id,
                items: []
            });
        }

        const existingItem = cart.items.find(
            item =>
                item.product.toString() === productId &&
                item.variantId.toString() === variantId
        );

        const newQuantity = existingItem
            ? existingItem.quantity + quantity
            : quantity;

        if (newQuantity > variant.stock) {
            return res.status(400).json({
                success: false,
                message: `Only ${variant.stock} units are available`
            });
        }

        if (existingItem) {
            existingItem.quantity = newQuantity;
        } else {
            cart.items.push({
                product: productId,
                variantId,
                quantity
            });
        }

        await cart.save();

        return res.status(200).json({
            success: true,
            message: "Product added to cart",
            data: cart
        });

    } catch (error) {
        next(error);
    }
};

// GET CUSTOMER CART
export const getCart = async (req, res, next) => {
    try {
        const cart = await Cart.findOne({
            user: req.user._id
        }).populate("items.product");

        return res.status(200).json({
            success: true,
            data: cart || { items: [] }
        });

    } catch (error) {
        next(error);
    }
};

// UPDATE CART ITEM QUANTITY
export const updateCartQuantity = async (req, res, next) => {
    try {
        const { variantId } = req.params;
        const { quantity } = req.body;

        if (
            !mongoose.isValidObjectId(variantId) ||
            !Number.isInteger(quantity) ||
            quantity <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid variant ID or quantity"
            });
        }

        const cart = await Cart.findOne({
            user: req.user._id
        });

        if (!cart) {
            return res.status(404).json({
                success: false,
                message: "Cart not found"
            });
        }

        const cartItem = cart.items.find(
            item => item.variantId.toString() === variantId
        );

        if (!cartItem) {
            return res.status(404).json({
                success: false,
                message: "Cart item not found"
            });
        }

        const product = await Product.findById(cartItem.product);

        if (!product || !product.isActive) {
            return res.status(404).json({
                success: false,
                message: "Product not available"
            });
        }

        const variant = product.variants.id(variantId);

        if (!variant) {
            return res.status(404).json({
                success: false,
                message: "Product variant not found"
            });
        }

        if (quantity > variant.stock) {
            return res.status(400).json({
                success: false,
                message: `Only ${variant.stock} units are available`
            });
        }

        cartItem.quantity = quantity;
        await cart.save();

        return res.status(200).json({
            success: true,
            message: "Cart quantity updated",
            data: cart
        });

    } catch (error) {
        next(error);
    }
};

// REMOVE ITEM FROM CART
export const removeFromCart = async (req, res, next) => {
    try {
        const { variantId } = req.params;

        if (!mongoose.isValidObjectId(variantId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid variant ID"
            });
        }

        const cart = await Cart.findOneAndUpdate(
            { user: req.user._id },
            { $pull: { items: { variantId } } },
            { new: true }
        );

        if (!cart) {
            return res.status(404).json({
                success: false,
                message: "Cart not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Item removed from cart",
            data: cart
        });

    } catch (error) {
        next(error);
    }
};

// CLEAR CUSTOMER CART
export const clearCart = async (req, res, next) => {
    try {
        const cart = await Cart.findOneAndUpdate(
            { user: req.user._id },
            { $set: { items: [] } },
            { new: true }
        );

        return res.status(200).json({
            success: true,
            message: "Cart cleared successfully",
            data: cart || { items: [] }
        });

    } catch (error) {
        next(error);
    }
};