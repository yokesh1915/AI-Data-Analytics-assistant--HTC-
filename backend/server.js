const express = require("express");
const cors = require("cors");
require("dotenv").config();

const db = require("./config/db");

// Import API routes
const uploadRoutes = require("./routes/upload");
const analyticsRoutes = require("./routes/analytics");
const chatRoutes = require("./routes/chat");
const datasetsRoutes = require("./routes/datasets");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// =====================================
// API ROUTES
// =====================================

app.use("/api/upload", uploadRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/datasets", datasetsRoutes);

// =====================================
// TEST API
// =====================================

app.get("/", (req, res) => {

    res.json({
        message: "AI Data Analytics Backend is running!"
    });

});

// =====================================
// TEST MYSQL CONNECTION
// =====================================

app.get("/api/test-db", async (req, res) => {

    try {

        const [result] = await db.query(
            "SELECT 1 AS connected"
        );

        res.json({

            success: true,

            message: "MySQL connected successfully!",

            data: result

        });

    } catch (error) {

        console.error("Database Error:", error.message);

        res.status(500).json({

            success: false,

            message: "MySQL connection failed"

        });

    }

});

// =====================================
// START SERVER
// =====================================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {

    console.log(
        `Server running on http://localhost:${PORT}`
    );

});