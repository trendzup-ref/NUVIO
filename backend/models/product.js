
import mongoose from "mongoose";

// Each variant represents a separately purchasable version
// of the same product.
const variantSchema = new mongoose.Schema({
    sku: {
        type: String,
        required: true,
        trim: true,
        uppercase: true
    },

    size: {
        type: String,
        trim: true
    },

    color: {
        type: String,
        trim: true
    },

    material: {
        type: String,
        trim: true
    },

    mrp: {
        type: Number,
        required: true,
        min: 0
    },

    price: {
        type: Number,
        required: true,
        min: 0,
        validate: {
            validator: function (value) {
                return value <= this.mrp;
            },
            message: "Selling price cannot be greater than MRP"
        }
    },

    stock: {
        type: Number,
        required: true,
        min: 0,
        default: 0,
        validate: {
            validator: Number.isInteger,
            message: "Stock must be a whole number"
        }
    }
}, { timestamps: true });

// Calculate discount instead of storing duplicate data.
variantSchema.virtual("discountPercentage").get(function () {
    if (!this.mrp || this.mrp <= 0) return 0;

    return Math.round(
        ((this.mrp - this.price) / this.mrp) * 100
    );
});

const productSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },

    slug: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    description: {
        type: String,
        required: true,
        trim: true
    },

    images: [{
        type: String,
        trim: true
    }],

    category: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Category",
        required: true
    },

    variants: {
        type: [variantSchema],
        validate: [
            {
                validator: variants => variants.length > 0,
                message: "At least one variant is required"
            },
            {
                validator: variants => {
                    const skus = variants.map(v => v.sku.toUpperCase());
                    return new Set(skus).size === skus.length;
                },
                message: "Duplicate SKU values are not allowed in a product"
            }
        ]
    },

    isActive: {
        type: Boolean,
        default: true
    },

    isFeatured: {
        type: Boolean,
        default: false
    }

}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});


export const Product = mongoose.model("Product", productSchema);