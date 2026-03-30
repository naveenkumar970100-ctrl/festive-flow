import mongoose from "mongoose";
import dotenv from "dotenv";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import dns from "node:dns";
import Event from "./src/models/Event.js";
import Service from "./src/models/Service.js";
import User from "./src/models/User.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config();
const MONGO_URI = process.env.MONGO_URI;

async function checkData() {
  if (!MONGO_URI) {
    console.error("MONGO_URI not found in .env");
    process.exit(1);
  }

  try {
    dns.setDefaultResultOrder?.("ipv4first");
  } catch {}
  const customDns = (process.env.MONGO_DNS_SERVERS || "1.1.1.1,8.8.8.8")
    .split(/[,\s]+/)
    .map(s => s.trim())
    .filter(Boolean);
  if (customDns.length > 0) {
    try {
      dns.setServers(customDns);
      console.log("Using custom DNS servers:", customDns.join(", "));
    } catch (e) {
      console.warn("Failed to set custom DNS servers:", e?.message || e);
    }
  }

  try {
    const useDbName = process.env.MONGO_DB_NAME || undefined;
    await mongoose.connect(MONGO_URI, { dbName: useDbName });
    console.log(`Connected to MongoDB (Database: ${useDbName || 'default'})`);

    const eventCount = await Event.countDocuments();
    const serviceCount = await Service.countDocuments();
    const userCount = await User.countDocuments();

    console.log(`Total Events: ${eventCount}`);
    console.log(`Total Services: ${serviceCount}`);
    console.log(`Total Users: ${userCount}`);

    const users = await User.find();
    console.log("\nAll Users:");
    for (const u of users) {
      console.log(`- ${u.name} (${u.email}, ID: ${u._id}, Role: ${u.role})`);
    }

    const merchants = await User.find({ role: "merchant" });
    console.log("\nMerchants:");
    for (const merchant of merchants) {
      const mEvents = await Event.countDocuments({ createdBy: merchant._id });
      const mServices = await Service.countDocuments({ createdBy: merchant._id });
      console.log(`- ${merchant.name} (${merchant.email}, ID: ${merchant._id}): ${mEvents} events, ${mServices} services`);
    }

    const legacyEvents = await Event.countDocuments({ createdBy: { $exists: false } });
    const legacyServices = await Service.countDocuments({ createdBy: { $exists: false } });
    console.log(`\nLegacy Events (no createdBy): ${legacyEvents}`);
    console.log(`Legacy Services (no createdBy): ${legacyServices}`);

    process.exit(0);
  } catch (error) {
    console.error("Error:", error);
    process.exit(1);
  }
}

checkData();
