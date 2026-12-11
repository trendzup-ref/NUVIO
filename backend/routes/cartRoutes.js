
import express from "express";
import {
    addToCart,
    getCart,
    updateCartQuantity,
    removeFromCart,
    clearCart
} from "../controllers/cartController.js";

import { protect, authorizeRoles } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.use(protect, authorizeRoles("customer"));

router.post("/", addToCart);
router.get("/", getCart);
router.patch("/:variantId", updateCartQuantity);
router.delete("/:variantId", removeFromCart);
router.delete("/", clearCart);

export default router;