import cors from "cors";
import express from "express";
import helmet from "helmet";
import { demoHtml, demoJs } from "./demo";
import { errorHandler, notFoundHandler } from "./middleware/error";
import authRoutes from "./routes/auth";
import userRoutes from "./routes/users";

export const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "100kb" }));

app.get("/", (_req, res) => res.type("html").send(demoHtml));
app.get("/demo.js", (_req, res) => res.type("application/javascript").send(demoJs));
app.get("/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);

app.use(notFoundHandler);
app.use(errorHandler);
