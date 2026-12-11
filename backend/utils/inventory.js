
import mongoose from "mongoose";
import { Product } from "../models/product.js";

export const checkStockAvailability = async (
    productId,
    variantId,
    quantity
) => {
    // Validate IDs
    if (
        !mongoose.isValidObjectId(productId) ||
        !mongoose.isValidObjectId(variantId)
    ) {
        throw new Error("Invalid product or variant ID");
    }

    // Validate quantity
    if (!Number.isInteger(quantity) || quantity <= 0) {
        throw new Error("Quantity must be a positive whole number");
    }

    // Find the product and its selected variant
    const product = await Product.findOne({
        _id: productId,
        isActive: true,
        variants: {
            $elemMatch: {
                _id: variantId
            }
        }
    });

    if (!product) {
        throw new Error("Product or variant not found");
    }

    const variant = product.variants.id(variantId);

    // Check available stock
    if (variant.stock < quantity) {
        throw new Error(
            `Only ${variant.stock} units are available`
        );
    }

    return {
        product,
        variant,
        availableStock: variant.stock
    };
};


export const deductVariantStock = async (
    productId,
    variantId,
    quantity,
    session
) => {
    if (
        !mongoose.isValidObjectId(productId) ||
        !mongoose.isValidObjectId(variantId)
    ) {
        throw new Error("Invalid product or variant ID");
    }

    if (!Number.isInteger(quantity) || quantity <= 0) {
        throw new Error("Invalid purchase quantity");
    }

    const result = await Product.updateOne(
        {
            _id: productId,
            isActive: true,

            variants: {
                $elemMatch: {
                    _id: variantId,
                    stock: { $gte: quantity }
                }
            }
        },
        {
            $inc: {
                "variants.$.stock": -quantity
            }
        },
        { session }
    );

    if (result.modifiedCount === 0) {
        throw new Error(
            "Insufficient stock or product variant unavailable"
        );
    }
};