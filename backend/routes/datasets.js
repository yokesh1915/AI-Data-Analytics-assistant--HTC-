const express = require("express");
const fs = require("fs");
const path = require("path");

const db = require("../config/db");

const router = express.Router();

// =====================================
// GET ALL DATASETS
// =====================================

router.get("/", async (req, res) => {
    try {

        const [datasets] = await db.execute(
            `SELECT
                id,
                file_name,
                total_rows,
                total_columns,
                columns_info,
                uploaded_at
            FROM datasets
            ORDER BY uploaded_at DESC`
        );

        res.json({
            success: true,
            totalDatasets: datasets.length,
            datasets
        });

    } catch (error) {

        console.error("Fetch Datasets Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch datasets",
            error: error.message
        });

    }
});


// =====================================
// DELETE DATASET
// =====================================

router.delete("/:id", async (req, res) => {
    try {

        const datasetId = req.params.id;

        // Find dataset
        const [datasets] = await db.execute(
            "SELECT * FROM datasets WHERE id = ?",
            [datasetId]
        );

        if (datasets.length === 0) {

            return res.status(404).json({
                success: false,
                message: "Dataset not found"
            });

        }

        const dataset = datasets[0];

        // Resolve uploaded file path
        const filePath = dataset.file_path
            ? path.resolve(__dirname, "..", dataset.file_path)
            : null;

        // Delete uploaded file if it exists
        if (filePath && fs.existsSync(filePath)) {

            fs.unlinkSync(filePath);

        }

        // Delete database record
        await db.execute(
            "DELETE FROM datasets WHERE id = ?",
            [datasetId]
        );

        res.json({
            success: true,
            message: "Dataset deleted successfully!"
        });

    } catch (error) {

        console.error("Delete Dataset Error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to delete dataset",
            error: error.message
        });

    }
});

module.exports = router;