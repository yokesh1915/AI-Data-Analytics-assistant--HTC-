# DataMind – AI-Powered Data Analytics Assistant

An AI-powered data analytics platform that helps users upload datasets, explore data, generate visualizations, and get intelligent insights through an AI assistant.

## Overview

DataMind is a full-stack web application designed to simplify data analysis. Users can upload CSV and Excel files, automatically analyze their data, visualize important metrics, and interact with an AI assistant to understand their datasets.

The application combines data processing, visualization, and Generative AI to make data analytics easier and more accessible.

## Key Features

- **Dataset Upload:** Upload CSV, XLS, and XLSX files.
- **Automated Data Analysis:** Calculate totals, averages, minimums, maximums, medians, and other statistical summaries.
- **Interactive Visualizations:** Explore datasets through dynamic charts.
- **AI Analytics Assistant:** Ask questions about uploaded datasets and receive AI-generated answers.
- **Dataset Management:** View, search, select, and delete uploaded datasets.
- **Chat History:** Create and manage previous AI conversations.
- **PDF Reports:** Generate downloadable PDF analytics reports.
- **Report History:** Save and manage previously generated reports.

## Technology Stack

### Frontend
- React.js
- Vite
- JavaScript
- CSS
- Recharts
- Lucide React

### Backend
- Node.js
- Express.js
- MySQL
- Multer
- SheetJS (XLSX)

### Artificial Intelligence
- Google Gemini API

### Tools
- Visual Studio Code
- Git
- GitHub
- Postman

## Project Structure

```text
AI-Data-Analytics-assistant/
│
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── routes/
│   │   ├── analytics.js
│   │   ├── chat.js
│   │   ├── datasets.js
│   │   └── upload.js
│   ├── package.json
│   ├── server.js
│   └── sample-sales.csv
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   ├── main.jsx
│   │   └── reportStorage.js
│   ├── package.json
│   └── index.html
│
└── .gitignore
```

## Application Workflow

1. The user uploads a CSV or Excel dataset.
2. The frontend sends the file to the Express backend.
3. The backend processes the dataset and stores dataset information in MySQL.
4. Analytics are calculated from the uploaded data.
5. The frontend displays statistics and interactive charts.
6. Users can ask questions through the AI assistant.
7. Google Gemini generates responses based on the dataset context.
8. Users can generate and manage PDF reports.

## Installation and Setup

### Prerequisites

Install the following:

- Node.js
- MySQL Server
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/yokesh1915/AI-Data-Analytics-assistant--HTC-.git
```

```bash
cd AI-Data-Analytics-assistant--HTC-
```

### 2. Configure the Backend

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder.

Add your own configuration:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=ai_data_analytics
PORT=5000
GEMINI_API_KEY=your_gemini_api_key
```

Create the MySQL database:

```sql
CREATE DATABASE ai_data_analytics;
```

Start the backend:

```bash
npm run dev
```

### 3. Configure the Frontend

Open another terminal from the project root:

```bash
cd frontend
npm install
npm run dev
```

Open the local frontend address displayed by Vite in your browser.

## Security

- API keys and database credentials must be stored in environment variables.
- Never upload `.env` files to GitHub.
- Use your own API key and database credentials when running the application.

## Future Enhancements

- Advanced predictive analytics.
- More interactive visualization options.
- Support for additional data formats.
- Improved AI-powered recommendations.
- Cloud deployment.

## Author

**Yokeshwar Marimuthu**

GitHub: [yokesh1915](https://github.com/yokesh1915)

---

Developed as an AI-powered data analytics project.
