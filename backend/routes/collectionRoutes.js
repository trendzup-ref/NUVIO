
import express from "express";
import {
    createCollection,
    getAllCollections,
    getSingleCollection,
    updateCollection,
    deleteCollection
} from "../controllers/collectionController.js";

import { protect, authorizeRoles } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.get("/", getAllCollections);
router.get("/:id", getSingleCollection);

router.post("/", protect, authorizeRoles("admin"), createCollection);
router.put("/:id", protect, authorizeRoles("admin"), updateCollection);
router.delete("/:id", protect, authorizeRoles("admin"), deleteCollection);

export default router;