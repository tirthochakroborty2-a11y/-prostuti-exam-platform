const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const errorHandler = require("./middleware/errorHandler");
const { success } = require("./utils/response");
const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/user");
const adminRoutes = require("./routes/admin");
const examRoutes = require("./routes/exams");
const attemptRoutes = require("./routes/attempts");
const filterRoutes = require("./routes/filters");
const miscRoutes = require("./routes/misc");
const adminMiscRoutes = require("./routes/adminMisc");
const customExamRoutes = require("./routes/customExams");

const app = express();

// Trust proxy — for Render/production
app.set("trust proxy", 1);

app.use(helmet());
const allowedOrigins = [
  process.env.FRONTEND_URL,
  "https://prostuti.icu",
  "https://www.prostuti.icu",
  "http://localhost:3000",
].filter(Boolean);

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin) return callback(null, true); // mobile apps, curl
      if (allowedOrigins.includes(origin)) return callback(null, true);
      console.log("CORS blocked:", origin);
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV !== "test") app.use(morgan("dev"));

app.get("/", (req, res) =>
  success(res, { name: "Prostuti API", version: "5.0.0" }, "API running")
);
app.get("/api/health", (req, res) =>
  success(res, { status: "ok", time: new Date().toISOString() }, "Healthy")
);

app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/admin", adminMiscRoutes);
app.use("/api/exams", examRoutes);
app.use("/api/attempts", attemptRoutes);
app.use("/api/filters", filterRoutes);
app.use("/api", miscRoutes);
app.use("/api/custom-exams", customExamRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: "Endpoint not found", errors: [] });
});

app.use(errorHandler);

module.exports = app;
