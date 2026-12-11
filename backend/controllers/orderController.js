
import mongoose from "mongoose";
import { Product } from "../models/product.js";
import { Order } from "../models/order.js";
import { Cart } from "../models/cart.js";
import { deductVariantStock } from "../utils/inventory.js";

const createHttpError = (message, statusCode) => {
    const err = new Error(message);
    err.statusCode = statusCode;
    return err;
};

const isValidShippingAddress = (address) => {
    if (typeof address === "string") {
        return address.trim().length > 0;
    }
    if (address && typeof address === "object" && !Array.isArray(address)) {
        const values = Object.values(address);
        return values.length > 0 && values.some(v => typeof v === "string" && v.trim().length > 0);
    }
    return false;
};

// CREATE ORDER
export const createOrder = async (req, res, next) => {
    const session = await mongoose.startSession();

    try {
        const { items, shippingAddress } = req.body;

        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Order items are required"
            });
        }

        if (!isValidShippingAddress(shippingAddress)) {
            return res.status(400).json({
                success: false,
                message: "Valid shipping address is required"
            });
        }

        let createdOrder;

        await session.withTransaction(async () => {
            const orderItems = [];
            let totalAmount = 0;

            for (const item of items) {
                const { productId, variantId, quantity } = item;

                if (
                    !mongoose.isValidObjectId(productId) ||
                    !mongoose.isValidObjectId(variantId) ||
                    !Number.isInteger(quantity) ||
                    quantity <= 0
                ) {
                    throw createHttpError("Invalid order item details", 400);
                }

                const product = await Product.findOne({
                    _id: productId,
                    isActive: true
                }).session(session);

                if (!product) {
                    throw createHttpError("Product not found", 404);
                }

                const variant = product.variants.id(variantId);

                if (!variant) {
                    throw createHttpError("Product variant not found", 404);
                }

                try {
                    await deductVariantStock(
                        productId,
                        variantId,
                        quantity,
                        session
                    );
                } catch (stockErr) {
                    throw createHttpError(stockErr.message, 400);
                }

                const itemTotal = variant.price * quantity;
                totalAmount += itemTotal;

                orderItems.push({
                    product: product._id,
                    variantId: variant._id,
                    productName: product.name,
                    sku: variant.sku,
                    quantity,
                    price: variant.price,
                    mrp: variant.mrp
                });
            }

            const orders = await Order.create(
                [{
                    user: req.user._id,
                    items: orderItems,
                    shippingAddress,
                    totalAmount
                }],
                { session }
            );

            createdOrder = orders[0];

            // Clear the cart after successful order creation
            await Cart.updateOne(
                { user: req.user._id },
                { $set: { items: [] } },
                { session }
            );
        });

        return res.status(201).json({
            success: true,
            message: "Order placed successfully",
            data: createdOrder
        });

    } catch (error) {
        if (error.statusCode) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message
            });
        }
        next(error);
    } finally {
        await session.endSession();
    }
};

// GET CUSTOMER ORDERS
export const getMyOrders = async (req, res, next) => {
    try {
        const orders = await Order.find({
            user: req.user._id
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: orders.length,
            data: orders
        });

    } catch (error) {
        next(error);
    }
};

// GET ALL ORDERS - ADMIN
export const getAllOrders = async (req, res, next) => {
    try {
        const orders = await Order.find()
            .populate("user", "name email")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: orders.length,
            data: orders
        });

    } catch (error) {
        next(error);
    }
};

// GET SINGLE ORDER
export const getSingleOrder = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID"
            });
        }

        const filter = req.user.role === "admin"
            ? { _id: id }
            : { _id: id, user: req.user._id };

        const order = await Order.findOne(filter);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        return res.status(200).json({
            success: true,
            data: order
        });

    } catch (error) {
        next(error);
    }
};