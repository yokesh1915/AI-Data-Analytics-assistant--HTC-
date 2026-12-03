const express = require("express");
const XLSX = require("xlsx");
const fs = require("fs");
const path = require("path");

const db = require("../config/db");

const router = express.Router();

// =====================================
// 1. NUMBER CONVERSION
// =====================================

const toNumber = (value) => {

    if (typeof value === "number" && Number.isFinite(value)) {
        return value;
    }

    if (typeof value !== "string" || value.trim() === "") {
        return null;
    }

    let cleanedValue = value.trim();

    // Handle negative numbers in brackets: (500)
    const isNegative = /^\(.*\)$/.test(cleanedValue);

    cleanedValue = cleanedValue
        .replace(/[₹$€£,%\s]/g, "")
        .replace(/[()]/g, "");

    const number = Number(cleanedValue);

    if (!Number.isFinite(number)) {
        return null;
    }

    return isNegative ? -number : number;
};


// =====================================
// 2. COLUMN DETECTION HELPERS
// =====================================

const isDateColumn = (column) => {
    return /date|time|timestamp/i.test(column);
};

const isIdentifierColumn = (column) => {
    return /(^id$|id$|_id$|code$|zip|postal|phone|mobile)/i.test(
        column.replace(/\s/g, "")
    );
};

const isEmptyValue = (value) => {
    return (
        value === null ||
        value === undefined ||
        (typeof value === "string" && value.trim() === "")
    );
};


// =====================================
// 3. STATISTICS HELPERS
// =====================================

const calculateMedian = (values) => {

    const sorted = [...values].sort((a, b) => a - b);

    const middle = Math.floor(sorted.length / 2);

    if (sorted.length % 2 === 0) {
        return Number(
            ((sorted[middle - 1] + sorted[middle]) / 2).toFixed(2)
        );
    }

    return Number(sorted[middle].toFixed(2));
};


const calculateStandardDeviation = (values) => {

    if (values.length === 0) return 0;

    const average =
        values.reduce((sum, value) => sum + value, 0) / values.length;

    const variance =
        values.reduce(
            (sum, value) => sum + Math.pow(value - average, 2),
            0
        ) / values.length;

    return Number(Math.sqrt(variance).toFixed(2));
};


// =====================================
// 4. ANALYTICS API
// =====================================

router.get("/:id", async (req, res) => {

    try {

        const datasetId = req.params.id;

        // Validate dataset ID
        if (!/^\d+$/.test(datasetId)) {

            return res.status(400).json({
                success: false,
                message: "Invalid dataset ID"
            });

        }


        // =====================================
        // STEP 1: FETCH DATASET
        // =====================================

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


        // =====================================
        // STEP 2: READ DATASET FILE
        // =====================================

        const filePath = path.resolve(
            __dirname,
            "..",
            dataset.file_path
        );

        if (!fs.existsSync(filePath)) {

            return res.status(404).json({
                success: false,
                message: "Dataset file not found"
            });

        }

        const workbook = XLSX.readFile(filePath);

        const worksheet =
            workbook.Sheets[workbook.SheetNames[0]];

        const data = XLSX.utils.sheet_to_json(
            worksheet,
            {
                defval: null
            }
        );

        if (data.length === 0) {

            return res.status(400).json({
                success: false,
                message: "Dataset is empty"
            });

        }


        // =====================================
        // STEP 3: IDENTIFY COLUMNS
        // =====================================

        const columns = Object.keys(data[0]);

        const numericColumns = [];
        const categoricalColumns = [];
        const identifierColumns = [];
        const dateColumns = [];

        columns.forEach(column => {

            const values = data
                .map(row => row[column])
                .filter(value => !isEmptyValue(value));

            if (isDateColumn(column)) {

                dateColumns.push(column);
                return;

            }

            if (isIdentifierColumn(column)) {

                identifierColumns.push(column);
                return;

            }

            const numericValues = values
                .map(value => toNumber(value))
                .filter(value => value !== null);

            const numericRatio = values.length > 0
                ? numericValues.length / values.length
                : 0;

            if (
                numericValues.length > 0 &&
                numericRatio >= 0.7
            ) {

                numericColumns.push(column);

            } else {

                categoricalColumns.push(column);

            }

        });


        // =====================================
        // STEP 4: NUMERIC STATISTICS
        // =====================================

        const summary = {};

        numericColumns.forEach(column => {

            const allValues = data.map(row =>
                row[column]
            );

            const values = allValues
                .map(value => toNumber(value))
                .filter(value => value !== null);

            if (values.length === 0) return;

            const total = values.reduce(
                (sum, value) => sum + value,
                0
            );

            const average = total / values.length;

            summary[column] = {

                total: Number(total.toFixed(2)),

                average: Number(average.toFixed(2)),

                highest: Math.max(...values),

                lowest: Math.min(...values),

                median: calculateMedian(values),

                standardDeviation:
                    calculateStandardDeviation(values),

                count: values.length,

                missingCount: allValues.filter(
                    value => isEmptyValue(value)
                ).length,

                invalidCount: allValues.filter(
                    value =>
                        !isEmptyValue(value) &&
                        toNumber(value) === null
                ).length

            };

        });


        // =====================================
        // STEP 5: CATEGORY BREAKDOWNS
        // =====================================

        const breakdowns = {};

        categoricalColumns.forEach(categoryColumn => {

            breakdowns[categoryColumn] = {};

            numericColumns.forEach(numericColumn => {

                const groups = {};

                data.forEach(row => {

                    const category = isEmptyValue(row[categoryColumn])
                        ? "Unknown"
                        : String(row[categoryColumn]).trim();

                    const value = toNumber(row[numericColumn]);

                    if (value !== null) {

                        groups[category] =
                            (groups[category] || 0) + value;

                    }

                });

                Object.keys(groups).forEach(category => {

                    groups[category] =
                        Number(groups[category].toFixed(2));

                });

                breakdowns[categoryColumn][numericColumn] = groups;

            });

        });


        // =====================================
        // STEP 6: AUTOMATIC METRIC SELECTION
        // =====================================

        const preferredMetrics = [

            "revenue",
            "sales",
            "profit",
            "salary",
            "amount",
            "price",
            "cost",
            "quantity"

        ];

        const findPreferredColumn = (
            availableColumns,
            preferences
        ) => {

            for (const preference of preferences) {

                const match = availableColumns.find(column =>
                    column.toLowerCase().includes(preference)
                );

                if (match) return match;

            }

            return null;

        };


        const numericMetric =
            findPreferredColumn(
                numericColumns,
                preferredMetrics
            ) ||
            numericColumns[0] ||
            null;


        // =====================================
        // STEP 7: AUTOMATIC CATEGORY SELECTION
        // =====================================

        const preferredCategories = [

            "category",
            "department",
            "region",
            "product",
            "city",
            "type",
            "status",
            "country"

        ];

        const categoryColumn =
            findPreferredColumn(
                categoricalColumns,
                preferredCategories
            ) ||
            categoricalColumns.find(column =>
                new Set(
                    data.map(row => row[column])
                ).size > 1
            ) ||
            categoricalColumns[0] ||
            null;


        // =====================================
        // STEP 8: RECOMMENDED ANALYSIS
        // =====================================

        let recommendedAnalysis = null;

        if (numericMetric && categoryColumn) {

            const groups =
                breakdowns[categoryColumn]?.[numericMetric] || {};

            const sortedGroups = Object.entries(groups)
                .sort((a, b) => b[1] - a[1]);

            recommendedAnalysis = {

                metric: numericMetric,

                category: categoryColumn,

                groups,

                highest: sortedGroups.length > 0
                    ? {
                        name: sortedGroups[0][0],
                        value: sortedGroups[0][1]
                    }
                    : null,

                lowest: sortedGroups.length > 0
                    ? {
                        name: sortedGroups[sortedGroups.length - 1][0],
                        value: sortedGroups[sortedGroups.length - 1][1]
                    }
                    : null

            };

        }


        // =====================================
        // STEP 9: DATA QUALITY REPORT
        // =====================================

        let totalMissingValues = 0;
        let totalInvalidValues = 0;

        columns.forEach(column => {

            data.forEach(row => {

                const value = row[column];

                if (isEmptyValue(value)) {

                    totalMissingValues++;

                } else if (
                    numericColumns.includes(column) &&
                    toNumber(value) === null
                ) {

                    totalInvalidValues++;

                }

            });

        });

        const totalCells = data.length * columns.length;

        const dataQuality = {

            totalRows: data.length,

            totalColumns: columns.length,

            totalCells,

            missingValues: totalMissingValues,

            invalidValues: totalInvalidValues,

            completeness: Number(
                (
                    ((totalCells - totalMissingValues) / totalCells) * 100
                ).toFixed(2)
            )

        };


        // =====================================
        // STEP 10: SEND RESPONSE
        // =====================================

        res.json({

            success: true,

            message: "Analytics generated successfully!",

            dataset: {

                id: dataset.id,

                fileName: dataset.file_name,

                totalRows: data.length,

                totalColumns: columns.length,

                columns

            },

            columnTypes: {

                numeric: numericColumns,

                categorical: categoricalColumns,

                identifiers: identifierColumns,

                dates: dateColumns

            },

            summary,

            breakdowns,

            recommendedAnalysis,

            dataQuality

        });

    } catch (error) {

        console.error("Analytics Error:", error);

        res.status(500).json({

            success: false,

            message: "Failed to generate analytics",

            error: error.message

        });

    }

});

module.exports = router;