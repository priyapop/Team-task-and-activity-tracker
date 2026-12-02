import express from "express";
import { errorHandler } from "./middleware/error.middleware";
import router from "./routes/auth.routes";
import projectRouter from "./routes/project.routes";
import cors from "cors"

const app = express();


app.use(express.json());
app.use(cors({ origin: 'http://localhost:3001' }))

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", router);
app.use("/api/projects", projectRouter);

app.use(errorHandler);
export default app;
