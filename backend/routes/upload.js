const express = require("express");
const multer = require("multer");
const XLSX = require("xlsx");
const path = require("path");
const fs = require("fs");

const db = require("../config/db");

const router = express.Router();

// Ensure uploads directory exists
const uploadDirectory = path.join(__dirname, "..", "uploads");

if (!fs.existsSync(uploadDirectory)) {
    fs.mkdirSync(uploadDirectory, { recursive: true });
}

// Configure file storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDirectory);
    },

    filename: (req, file, cb) => {
        const uniqueName =
            Date.now() +
            "-" +
            Math.round(Math.random() * 1E9) +
            path.extname(file.originalname).toLowerCase();

        cb(null, uniqueName);
    }
});

// File upload configuration
const upload = multer({
    storage: storage,

    limits: {
        fileSize: 10 * 1024 * 1024
    },

    fileFilter: (req, file, cb) => {
        const allowedExtensions = [".csv", ".xls", ".xlsx"];

        const extension = path.extname(file.originalname).toLowerCase();

        if (!allowedExtensions.includes(extension)) {
            return cb(
                new Error("Only CSV and Excel files are allowed")
            );
        }

        cb(null, true);
    }
});

// Upload dataset API
router.post("/", (req, res) => {

    // Handle Multer errors separately
    upload.single("dataset")(req, res, async (uploadError) => {

        if (uploadError) {

            let statusCode = 400;
            let message = uploadError.message;

            if (uploadError.code === "LIMIT_FILE_SIZE") {
                statusCode = 413;
                message = "File size exceeds the 10 MB limit.";
            }

            return res.status(statusCode).json({
                success: false,
                message: message
            });
        }

        let filePath = null;

        try {

            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    message: "Please upload a dataset"
                });
            }

            filePath = req.file.path;

            // Read uploaded dataset
            let workbook;

            try {
                workbook = XLSX.readFile(filePath);
            } catch (parseError) {

                return res.status(400).json({
                    success: false,
                    message: "Invalid or corrupted dataset. Please upload a valid CSV or Excel file."
                });
            }

            // Check whether workbook contains sheets
            if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "The uploaded file does not contain any worksheets."
                });
            }

            const sheetName = workbook.SheetNames[0];

            const worksheet = workbook.Sheets[sheetName];

            if (!worksheet) {
                return res.status(400).json({
                    success: false,
                    message: "Unable to read the uploaded worksheet."
                });
            }

            // Convert worksheet into JSON
            const data = XLSX.utils.sheet_to_json(worksheet, {
                defval: null
            });

            // Check empty dataset
            if (data.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "The uploaded dataset is empty."
                });
            }

            const columns = Object.keys(data[0]);

            // Check whether dataset contains columns
            if (columns.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "The uploaded dataset does not contain valid columns."
                });
            }

            const statistics = {
                totalRows: data.length,
                totalColumns: columns.length,
                columns: columns
            };

            // Save dataset information in MySQL
            const [result] = await db.execute(
                `INSERT INTO datasets
                (file_name, file_path, total_rows, total_columns, columns_info)
                VALUES (?, ?, ?, ?, ?)`,
                [
                    req.file.originalname,
                    filePath,
                    statistics.totalRows,
                    statistics.totalColumns,
                    JSON.stringify(columns)
                ]
            );

            // Successful response
            return res.status(201).json({
                success: true,
                message: "Dataset uploaded successfully!",
                datasetId: result.insertId,
                fileName: req.file.originalname,
                statistics,
                preview: data.slice(0, 5)
            });

        } catch (error) {

            console.error("Upload Error:", error);

            return res.status(500).json({
                success: false,
                message: "Dataset upload failed. Please try again."
            });

        } finally {

            // Remove uploaded file if processing failed
            if (res.statusCode !== 201 && filePath && fs.existsSync(filePath)) {
                try {
                    fs.unlinkSync(filePath);
                } catch (deleteError) {
                    console.error("File cleanup error:", deleteError);
                }
            }
        }
    });
});

module.exports = router;