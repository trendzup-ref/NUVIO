
import mongoose from "mongoose";
import { Collection } from "../models/collection.js";
import { Product } from "../models/product.js";

const createSlug = (name) =>
    name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const createCollection = async (req, res, next) => {
    try {
        const { name, description, image, products = [] } = req.body;

        if (typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Collection name is required"
            });
        }

        if (description !== undefined && typeof description !== "string") {
            return res.status(400).json({
                success: false,
                message: "Description must be a string"
            });
        }

        if (image !== undefined && typeof image !== "string") {
            return res.status(400).json({
                success: false,
                message: "Image must be a string"
            });
        }

        if (!Array.isArray(products) ||
            products.some(id => !mongoose.isValidObjectId(id))) {
            return res.status(400).json({
                success: false,
                message: "Invalid products list"
            });
        }

        const trimmedName = name.trim();
        const slug = createSlug(trimmedName);

        const existingCollection = await Collection.findOne({ slug });

        if (existingCollection) {
            return res.status(409).json({
                success: false,
                message: "Collection already exists"
            });
        }

        const uniqueIds = [...new Set(products.map(String))];
        const validProducts = await Product.countDocuments({
            _id: { $in: uniqueIds },
            isActive: true
        });

        if (validProducts !== uniqueIds.length) {
            return res.status(400).json({
                success: false,
                message: "One or more products do not exist or are inactive"
            });
        }

        const collection = await Collection.create({
            name: trimmedName,
            slug,
            description: description?.trim(),
            image: image?.trim(),
            products: uniqueIds
        });

        return res.status(201).json({
            success: true,
            message: "Collection created successfully",
            data: collection
        });
    } catch (error) {
        next(error);
    }
};

export const getAllCollections = async (req, res, next) => {
    try {
        const collections = await Collection.find({ isActive: true })
            .populate("products", "name slug images variants")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: collections.length,
            data: collections
        });
    } catch (error) {
        next(error);
    }
};

export const getSingleCollection = async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid collection ID"
            });
        }

        const collection = await Collection.findById(req.params.id)
            .populate("products", "name slug images variants");

        if (!collection || !collection.isActive) {
            return res.status(404).json({
                success: false,
                message: "Collection not found"
            });
        }

        return res.status(200).json({
            success: true,
            data: collection
        });
    } catch (error) {
        next(error);
    }
};

export const updateCollection = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid collection ID"
            });
        }

        const { name, description, image, products, isActive } = req.body;
        const updates = {};

        if (name !== undefined) {
            if (typeof name !== "string" || !name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Collection name must be a non-empty string"
                });
            }
            const trimmedName = name.trim();
            const slug = createSlug(trimmedName);
            const duplicate = await Collection.findOne({ _id: { $ne: id }, slug });
            if (duplicate) {
                return res.status(409).json({
                    success: false,
                    message: "Collection already exists"
                });
            }
            updates.name = trimmedName;
        }

        if (description !== undefined) {
            if (typeof description !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Description must be a string"
                });
            }
            updates.description = description.trim();
        }

        if (image !== undefined) {
            if (typeof image !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Image must be a string"
                });
            }
            updates.image = image.trim();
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

        if (products !== undefined) {
            if (!Array.isArray(products) ||
                products.some(prodId => !mongoose.isValidObjectId(prodId))) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid products list"
                });
            }

            const uniqueIds = [...new Set(products.map(String))];
            const validProducts = await Product.countDocuments({
                _id: { $in: uniqueIds },
                isActive: true
            });

            if (validProducts !== uniqueIds.length) {
                return res.status(400).json({
                    success: false,
                    message: "One or more products do not exist or are inactive"
                });
            }

            updates.products = uniqueIds;
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No valid fields provided for update"
            });
        }

        const collection = await Collection.findByIdAndUpdate(
            id,
            { $set: updates },
            { new: true, runValidators: true }
        ).populate("products", "name slug images variants");

        if (!collection) {
            return res.status(404).json({
                success: false,
                message: "Collection not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Collection updated successfully",
            data: collection
        });
    } catch (error) {
        next(error);
    }
};

export const deleteCollection = async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid collection ID"
            });
        }

        const collection = await Collection.findByIdAndDelete(req.params.id);

        if (!collection) {
            return res.status(404).json({
                success: false,
                message: "Collection not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Collection deleted successfully"
        });
    } catch (error) {
        next(error);
    }
};