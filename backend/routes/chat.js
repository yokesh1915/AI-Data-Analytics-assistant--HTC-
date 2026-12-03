const express = require("express");
const XLSX = require("xlsx");
const path = require("path");
const fs = require("fs");

const db = require("../config/db");

const router = express.Router();


// =====================================
// 1. GEMINI INITIALIZATION
// =====================================

const getGeminiAI = async () => {

    if (!process.env.GEMINI_API_KEY) {
        throw new Error("Gemini API key is missing in .env file");
    }

    const { GoogleGenAI } = await import("@google/genai");

    return new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY
    });

};


// =====================================
// 2. HELPER FUNCTIONS
// =====================================

const wait = (ms) => {
    return new Promise(resolve => setTimeout(resolve, ms));
};


const toNumber = (value) => {

    if (typeof value === "number" && Number.isFinite(value)) {
        return value;
    }

    if (typeof value !== "string" || value.trim() === "") {
        return null;
    }

    let cleanedValue = value.trim();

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


const isEmptyValue = (value) => {

    return (
        value === null ||
        value === undefined ||
        (typeof value === "string" && value.trim() === "")
    );

};


const isIdentifierColumn = (column) => {

    return /(^id$|id$|_id$|code$|zip|postal|phone|mobile)/i.test(
        column.replace(/\s/g, "")
    );

};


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


// =====================================
// 3. GEMINI RETRY MECHANISM
// =====================================

const generateAIResponse = async (ai, prompt) => {

    const MAX_ATTEMPTS = 3;

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {

        try {

            console.log(
                `Gemini request attempt ${attempt}/${MAX_ATTEMPTS}`
            );

            const response = await ai.models.generateContent({

                model: "gemini-3.5-flash-lite",

                contents: prompt

            });

            if (!response.text) {
                throw new Error("Gemini returned an empty response");
            }

            return response.text;

        } catch (error) {

            const status = Number(
                error.status ||
                error.code ||
                error.response?.status ||
                0
            );

            const retryableErrors = [429, 500, 502, 503, 504];

            if (
                !retryableErrors.includes(status) ||
                attempt === MAX_ATTEMPTS
            ) {
                throw error;
            }

            const delay = 1000 * Math.pow(2, attempt - 1);

            console.log(
                `Gemini temporarily unavailable. Retrying in ${delay / 1000} seconds...`
            );

            await wait(delay);

        }

    }

};


// =====================================
// 4. FULL DATASET ANALYSIS
// =====================================

const analyzeCompleteDataset = (data, message) => {

    const columns = Object.keys(data[0]);

    const numericColumns = [];
    const categoricalColumns = [];
    const identifierColumns = [];

    // Identify column types

    columns.forEach(column => {

        if (isIdentifierColumn(column)) {

            identifierColumns.push(column);
            return;

        }

        const values = data
            .map(row => row[column])
            .filter(value => !isEmptyValue(value));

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
    // NUMERIC STATISTICS
    // =====================================

    const numericSummary = {};

    numericColumns.forEach(column => {

        const values = data
            .map(row => toNumber(row[column]))
            .filter(value => value !== null);

        if (values.length === 0) return;

        const total = values.reduce(
            (sum, value) => sum + value,
            0
        );

        const average = total / values.length;

        const variance = values.reduce(
            (sum, value) => sum + Math.pow(value - average, 2),
            0
        ) / values.length;

        const highest = values.reduce(
            (max, value) => Math.max(max, value),
            -Infinity
        );

        const lowest = values.reduce(
            (min, value) => Math.min(min, value),
            Infinity
        );

        numericSummary[column] = {

            total: Number(total.toFixed(2)),

            average: Number(average.toFixed(2)),

            highest,

            lowest,

            median: calculateMedian(values),

            standardDeviation: Number(
                Math.sqrt(variance).toFixed(2)
            ),

            validRecords: values.length,

            missingRecords: data.filter(
                row => isEmptyValue(row[column])
            ).length

        };

    });


    // =====================================
    // CATEGORY ANALYSIS
    // =====================================

    const categorySummary = {};

    categoricalColumns.forEach(categoryColumn => {

        const uniqueValues = new Set();

        data.forEach(row => {

            if (!isEmptyValue(row[categoryColumn])) {

                uniqueValues.add(
                    String(row[categoryColumn]).trim()
                );

            }

        });

        categorySummary[categoryColumn] = {

            uniqueValues: uniqueValues.size,

            breakdowns: {}

        };


        // Calculate every numeric metric
        // using all available records.

        numericColumns.forEach(numericColumn => {

            const groups = {};

            data.forEach(row => {

                const category = isEmptyValue(row[categoryColumn])
                    ? "Unknown"
                    : String(row[categoryColumn]).trim();

                const value = toNumber(row[numericColumn]);

                if (value === null) return;

                if (!groups[category]) {

                    groups[category] = {
                        total: 0,
                        count: 0
                    };

                }

                groups[category].total += value;

                groups[category].count++;

            });


            const results = Object.entries(groups).map(
                ([category, stats]) => ({

                    category,

                    total: Number(stats.total.toFixed(2)),

                    count: stats.count,

                    average: Number(
                        (stats.total / stats.count).toFixed(2)
                    )

                })
            );


            results.sort(
                (a, b) => b.total - a.total
            );


            categorySummary[categoryColumn].breakdowns[numericColumn] = {

                totalGroups: results.length,

                topGroups: results.slice(0, 15)

            };

        });

    });


    // =====================================
    // HIGHEST AND LOWEST RECORDS
    // =====================================

    const extremeRecords = {};

    numericColumns.forEach(column => {

        const validRecords = data
            .map((row, index) => ({

                rowNumber: index + 1,

                value: toNumber(row[column]),

                record: row

            }))
            .filter(item => item.value !== null);


        const sorted = [...validRecords].sort(
            (a, b) => b.value - a.value
        );


        extremeRecords[column] = {

            highestRecords: sorted.slice(0, 5),

            lowestRecords: sorted.slice(-5).reverse()

        };

    });


    // =====================================
    // DATA QUALITY
    // =====================================

    let missingValues = 0;

    let invalidValues = 0;

    columns.forEach(column => {

        data.forEach(row => {

            const value = row[column];

            if (isEmptyValue(value)) {

                missingValues++;

            } else if (
                numericColumns.includes(column) &&
                toNumber(value) === null
            ) {

                invalidValues++;

            }

        });

    });


    // =====================================
    // MATCH RELEVANT RECORDS
    // =====================================

    const stopWords = new Set([

        "the", "what", "which", "who", "when",
        "where", "how", "why", "is", "are",
        "was", "were", "can", "could", "would",
        "should", "show", "tell", "give", "find",
        "get", "for", "from", "with", "that",
        "this", "and", "or", "all", "me",
        "about", "please", "much", "many"

    ]);


    const keywords = message
        .toLowerCase()
        .match(/[a-z0-9]+/g) || [];

    const usefulKeywords = keywords.filter(
        word => word.length > 2 && !stopWords.has(word)
    );


    let relevantRecords = [];

    if (usefulKeywords.length > 0) {

        relevantRecords = data
            .map((row, index) => ({

                rowNumber: index + 1,

                record: row,

                score: usefulKeywords.reduce(
                    (score, keyword) => {

                        const matches = Object.values(row).some(
                            value =>
                                String(value ?? "")
                                    .toLowerCase()
                                    .includes(keyword)
                        );

                        return score + (matches ? 1 : 0);

                    },
                    0
                )

            }))
            .filter(item => item.score > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, 30)
            .map(({ rowNumber, record }) => ({
                rowNumber,
                record
            }));

    }


    // =====================================
    // FINAL DATASET CONTEXT
    // =====================================

    return {

        datasetInformation: {

            totalRecords: data.length,

            totalColumns: columns.length,

            columnNames: columns,

            numericColumns,

            categoricalColumns,

            identifierColumns

        },

        numericSummary,

        categorySummary,

        extremeRecords,

        dataQuality: {

            totalCells: data.length * columns.length,

            missingValues,

            invalidValues

        },

        relevantRecords

    };

};


// =====================================
// 5. AI CHAT API
// =====================================

router.post("/", async (req, res) => {

    try {

        const { datasetId, message } = req.body;


        // Validate request

        if (
            !datasetId ||
            !message ||
            typeof message !== "string" ||
            !message.trim()
        ) {

            return res.status(400).json({

                success: false,

                message: "Dataset ID and message are required"

            });

        }


        // =====================================
        // FETCH DATASET FROM MYSQL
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
        // READ COMPLETE DATASET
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


        console.log("Reading complete dataset...");


        const workbook = XLSX.readFile(filePath);

        const worksheet = workbook.Sheets[
            workbook.SheetNames[0]
        ];


        const data = XLSX.utils.sheet_to_json(

            worksheet,

            {
                defval: null
            }

        );


        if (data.length === 0) {

            return res.status(400).json({

                success: false,

                message: "Uploaded dataset is empty"

            });

        }


        console.log(
            `Complete dataset loaded: ${data.length} records`
        );


        // =====================================
        // ANALYZE ALL RECORDS
        // =====================================

        console.log("Analyzing complete dataset...");


        const datasetContext = analyzeCompleteDataset(
            data,
            message
        );


        console.log("Dataset analysis completed.");


        // =====================================
        // INITIALIZE GEMINI
        // =====================================

        const ai = await getGeminiAI();


        // =====================================
        // AI INSTRUCTIONS
        // =====================================

        const instructions = `

You are DataMind, an intelligent AI-powered data analytics assistant.

Your job is to help users understand and analyze their uploaded datasets.

COMPLETE DATASET INFORMATION:

${JSON.stringify(datasetContext)}

IMPORTANT RULES:

1. The backend has analyzed ALL ${data.length} records.

2. Numerical statistics and category breakdowns were
   calculated using the complete dataset.

3. NEVER claim that only a sample of 500 records was analyzed.

4. Use the provided numericSummary for numerical questions.

5. Use categorySummary for category-wise comparisons.

6. Use extremeRecords to identify the highest and lowest records.

7. Use relevantRecords when answering questions about
   particular records.

8. Never invent statistics, records, names or values.

9. Do not calculate totals using only relevantRecords.
   They are matching records, not the complete dataset.

10. If the requested information is not available
    in the supplied context, clearly explain that limitation.

11. Do not confuse record count with the sum of a metric.

12. Explain calculations in simple language.

13. Support different datasets including sales,
    employees, students, finance and customer data.

14. Understand natural language questions.

15. For questions unrelated to the dataset,
    respond naturally while remaining focused on analytics.

16. Use headings and bullet points whenever useful.

17. Clearly distinguish between total, average and count.

You are DataMind. Be accurate, helpful and professional.

        `;


        // =====================================
        // SEND QUESTION TO GEMINI
        // =====================================

        const prompt = `

${instructions}

USER QUESTION:

${message}

        `;


        const answer = await generateAIResponse(
            ai,
            prompt
        );


        // =====================================
        // SEND RESPONSE TO FRONTEND
        // =====================================

        return res.json({

            success: true,

            answer,

            dataset: {

                id: dataset.id,

                fileName: dataset.file_name,

                totalRecords: data.length,

                totalColumns: datasetContext.datasetInformation.totalColumns

            }

        });


    } catch (error) {

        console.error("Gemini Chat Error:", error);

        return res.status(500).json({

            success: false,

            message: "AI assistant failed to respond",

            error: error.message

        });

    }

});


module.exports = router;