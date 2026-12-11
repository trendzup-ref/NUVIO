
import express from "express";

import {
    createOrder,
    getMyOrders,
    getAllOrders,
    getSingleOrder
} from "../controllers/orderController.js";

import {
    protect,
    authorizeRoles
} from "../middlewares/authMiddleware.js";

const router = express.Router();

router.use(protect);

router.post("/", authorizeRoles("customer"), createOrder);
router.get("/my-orders", authorizeRoles("customer"), getMyOrders);
router.get("/", authorizeRoles("admin"), getAllOrders);
router.get("/:id", getSingleOrder);

export default router;