
const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();
const connectDB = require("./config/db");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "..")));

app.get("/api/test", (req, res) => {
    res.json({
        message: "InkSpace backend is working.",
        database: "connected"
    });
});

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/blogs", require("./routes/blogRoutes"));

app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    if (error.type === "entity.parse.failed") {
        return res.status(400).json({ message: "The request body must be valid JSON." });
    }

    if (error.name === "ValidationError" || error.name === "CastError") {
        return res.status(400).json({ message: "The submitted data is invalid." });
    }

    console.error("API request failed:", error.name || "Error");
    res.status(500).json({ message: "An unexpected server error occurred." });
});

const PORT = process.env.PORT || 5000;

async function startServer() {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is missing. Add it to backend/.env before starting the server.");
    }

    await connectDB();
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
}

if (require.main === module) {
    startServer().catch((error) => {
        console.error("Failed to start InkSpace backend:", error.message);
        process.exitCode = 1;
    });
}

module.exports = app;
