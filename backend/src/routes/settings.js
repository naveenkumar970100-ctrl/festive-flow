import express from "express";
import Settings from "../models/Settings.js";
import { verifyToken } from "../middleware/auth.js";

const router = express.Router();

// GET /api/settings/platform — public, returns platformName + supportEmail
router.get("/platform", async (_req, res) => {
  try {
    const [nameDoc, emailDoc] = await Promise.all([
      Settings.findOne({ key: "platformName" }),
      Settings.findOne({ key: "supportEmail" }),
    ]);
    res.json({
      platformName: nameDoc?.value || "TilluEvents",
      supportEmail: emailDoc?.value || "hello@TilluEvents.com",
    });
  } catch (e) {
    res.status(500).json({ message: "Failed to load settings" });
  }
});

// POST /api/settings/platform — admin only
router.post("/platform", verifyToken, async (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ message: "Forbidden" });
  const { platformName, supportEmail } = req.body;
  if (!platformName?.trim()) return res.status(400).json({ message: "Platform name required" });
  try {
    await Promise.all([
      Settings.findOneAndUpdate(
        { key: "platformName" },
        { value: platformName.trim() },
        { upsert: true, new: true }
      ),
      Settings.findOneAndUpdate(
        { key: "supportEmail" },
        { value: (supportEmail || "").trim() },
        { upsert: true, new: true }
      ),
    ]);
    res.json({ success: true, platformName: platformName.trim(), supportEmail: (supportEmail || "").trim() });
  } catch (e) {
    res.status(500).json({ message: "Failed to save settings" });
  }
});

export default router;
