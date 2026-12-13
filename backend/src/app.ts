import cors from "cors";
import express from "express";
import { authRoutes } from "./presentation/shared/authRoutes.js";

export const app = express();

app.use(cors({ origin: process.env.CLIENT_ORIGIN ?? "http://127.0.0.1:5173" }));
app.use(express.json({ limit: "32kb" }));
app.use("/api/auth", authRoutes);
