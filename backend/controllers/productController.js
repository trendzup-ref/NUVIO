
import mongoose from "mongoose";
import { Product } from "../models/product.js";
import { Category } from "../models/category.js";

const createSlug = (name) =>
    name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const validateAndNormalizeVariants = (variants) => {
    if (!Array.isArray(variants) || variants.length === 0) {
        return { error: "At least one product variant is required" };
    }

    const normalized = [];
    for (const v of variants) {
        if (!v || typeof v !== "object" || Array.isArray(v)) {
            return { error: "Invalid variant object" };
        }
        if (typeof v.sku !== "string" || !v.sku.trim()) {
            return { error: "Every variant must have a valid SKU" };
        }
        if (typeof v.mrp !== "number" || Number.isNaN(v.mrp) || v.mrp < 0) {
            return { error: `Variant ${v.sku.trim()}: MRP must be a non-negative number` };
        }
        if (typeof v.price !== "number" || Number.isNaN(v.price) || v.price < 0) {
            return { error: `Variant ${v.sku.trim()}: Selling price must be a non-negative number` };
        }
        if (v.price > v.mrp) {
            return { error: `Variant ${v.sku.trim()}: Selling price cannot be greater than MRP` };
        }
        const stock = v.stock === undefined ? 0 : v.stock;
        if (!Number.isInteger(stock) || stock < 0) {
            return { error: `Variant ${v.sku.trim()}: Stock must be a non-negative whole number` };
        }

        const item = {
            sku: v.sku.trim().toUpperCase(),
            mrp: v.mrp,
            price: v.price,
            stock
        };
        if (v._id && mongoose.isValidObjectId(v._id)) item._id = v._id;
        if (typeof v.size === "string") item.size = v.size.trim();
        if (typeof v.color === "string") item.color = v.color.trim();
        if (typeof v.material === "string") item.material = v.material.trim();
        normalized.push(item);
    }

    return { variants: normalized };
};

export const createProduct = async (req, res, next) => {
    try {
        const { name, description, images, category, variants, isFeatured } = req.body;

        if (
            typeof name !== "string" ||
            !name.trim() ||
            typeof description !== "string" ||
            !description.trim() ||
            !category ||
            !variants?.length
        ) {
            return res.status(400).json({
                success: false,
                message: "Name, description, category and variants are required"
            });
        }

        if (
            images !== undefined &&
            (!Array.isArray(images) || images.some(img => typeof img !== "string"))
        ) {
            return res.status(400).json({
                success: false,
                message: "Images must be an array of strings"
            });
        }

        if (!mongoose.isValidObjectId(category)) {
            return res.status(400).json({
                success: false,
                message: "Invalid category ID"
            });
        }

        const categoryExists = await Category.findOne({
            _id: category,
            isActive: true
        });
        if (!categoryExists) {
            return res.status(404).json({
                success: false,
                message: "Category not found"
            });
        }

        const slug = createSlug(name);

        const existingProduct = await Product.findOne({ slug });

        if (existingProduct) {
            return res.status(409).json({
                success: false,
                message: "A product with this name already exists"
            });
        }

        const variantCheck = validateAndNormalizeVariants(variants);
        if (variantCheck.error) {
            return res.status(400).json({
                success: false,
                message: variantCheck.error
            });
        }

        const normalizedVariants = variantCheck.variants;

        const skus = normalizedVariants.map(variant => variant.sku);
        if (new Set(skus).size !== skus.length) {
            return res.status(409).json({
                success: false,
                message: "Duplicate SKUs in product variants"
            });
        }

        const existingSKU = await Product.findOne({
            "variants.sku": { $in: skus }
        });

        if (existingSKU) {
            return res.status(409).json({
                success: false,
                message: "One or more SKUs already exist"
            });
        }

        const product = await Product.create({
            name: name.trim(),
            slug,
            description: description.trim(),
            images,
            category,
            variants: normalizedVariants,
            ...(typeof isFeatured === "boolean" ? { isFeatured } : {})
        });

        return res.status(201).json({
            success: true,
            message: "Product created successfully",
            data: product
        });
    } catch (error) {
        next(error);
    }
};

export const getAllProducts = async (req, res, next) => {
    try {
        const products = await Product.find({ isActive: true })
            .populate("category", "name slug")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: products.length,
            data: products
        });
    } catch (error) {
        next(error);
    }
};

export const getSingleProduct = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        const product = await Product.findById(id)
            .populate("category", "name slug");

        if (!product || !product.isActive) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        return res.status(200).json({
            success: true,
            data: product
        });
    } catch (error) {
        next(error);
    }
};

export const updateProduct = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        const { name, description, images, category, variants, isActive, isFeatured } = req.body;
        const updates = {};

        if (name !== undefined) {
            if (typeof name !== "string" || !name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Product name must be a non-empty string"
                });
            }
            const newSlug = createSlug(name);
            const duplicate = await Product.findOne({ _id: { $ne: id }, slug: newSlug });
            if (duplicate) {
                return res.status(409).json({
                    success: false,
                    message: "A product with this name already exists"
                });
            }
            updates.name = name.trim();
        }

        if (description !== undefined) {
            if (typeof description !== "string" || !description.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Description must be a non-empty string"
                });
            }
            updates.description = description.trim();
        }

        if (images !== undefined) {
            if (!Array.isArray(images) || images.some(img => typeof img !== "string")) {
                return res.status(400).json({
                    success: false,
                    message: "Images must be an array of strings"
                });
            }
            updates.images = images;
        }

        if (isActive !== undefined) {
            if (typeof isActive !== "boolean") {
                return res.status(400).json({
                    success: false,
                    message: "isActive must be a boolean"
                });
            }
            updates.isActive = isActive;
        }

        if (isFeatured !== undefined) {
            if (typeof isFeatured !== "boolean") {
                return res.status(400).json({
                    success: false,
                    message: "isFeatured must be a boolean"
                });
            }
            updates.isFeatured = isFeatured;
        }

        if (category !== undefined) {
            if (!mongoose.isValidObjectId(category)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid category ID"
                });
            }

            const categoryExists = await Category.findById(category);

            if (!categoryExists) {
                return res.status(404).json({
                    success: false,
                    message: "Category not found"
                });
            }
            updates.category = category;
        }

        if (variants !== undefined) {
            const variantCheck = validateAndNormalizeVariants(variants);
            if (variantCheck.error) {
                return res.status(400).json({
                    success: false,
                    message: variantCheck.error
                });
            }

            const normalizedVariants = variantCheck.variants;
            const skus = normalizedVariants.map(v => v.sku);

            if (new Set(skus).size !== skus.length) {
                return res.status(409).json({
                    success: false,
                    message: "Duplicate SKUs in product variants"
                });
            }

            const existingSKU = await Product.findOne({
                _id: { $ne: id },
                "variants.sku": { $in: skus }
            });

            if (existingSKU) {
                return res.status(409).json({
                    success: false,
                    message: "One or more SKUs already exist"
                });
            }

            updates.variants = normalizedVariants;
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No valid fields provided for update"
            });
        }

        const product = await Product.findByIdAndUpdate(
            id,
            { $set: updates },
            { new: true, runValidators: true }
        ).populate("category", "name slug");

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Product updated successfully",
            data: product
        });
    } catch (error) {
        next(error);
    }
};

export const deleteProduct = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        const product = await Product.findByIdAndUpdate(
            id,
            { isActive: false },
            { new: true }
        );

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Product deleted successfully"
        });
    } catch (error) {
        next(error);
    }
};