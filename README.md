# 🧠 DataMind – AI-Powered Data Analytics Assistant

### Transform Raw Data into Meaningful Insights with AI

DataMind is a full-stack, AI-powered data analytics platform that simplifies data exploration and analysis. It enables users to upload datasets, automatically generate statistical insights, explore interactive visualizations, and ask natural-language questions through an integrated AI assistant.

---

## 🚀 Project Overview

Analyzing large datasets manually can be time-consuming and complicated.

**DataMind** addresses this challenge by combining automated data processing, interactive data visualization, and Generative AI in a single platform.

Users can upload CSV and Excel datasets, explore important statistical metrics, visualize data patterns, and interact with an AI assistant to obtain meaningful insights.

The platform is designed to make data analytics more accessible, efficient, and interactive.

---

## ✨ Key Features

### 📂 1. Dataset Management
- Upload CSV, XLS, and XLSX files.
- Store dataset information in a MySQL database.
- View and manage uploaded datasets.
- Search, select, and delete datasets.

### 📊 2. Automated Data Analytics
- Automatically analyze uploaded datasets.
- Calculate total, average, minimum, and maximum values.
- Generate median and standard deviation statistics.
- Identify missing and invalid values.
- Detect numeric and categorical columns.
- Generate recommended analysis metrics.

### 📈 3. Interactive Data Visualization
- Generate dynamic charts using Recharts.
- Explore numeric and categorical data.
- Visualize important metrics and comparisons.
- Understand patterns and trends through graphical representations.

### 🤖 4. AI-Powered Analytics Assistant
- Ask questions about uploaded datasets using natural language.
- Receive AI-generated analytical responses.
- Understand statistical results through conversational interactions.
- Use Google Gemini API for intelligent responses.

### 💬 5. Chat History Management
- Create new AI conversations.
- Access previous conversations.
- Maintain separate chat sessions for datasets.
- Delete unwanted conversations.

### 📄 6. PDF Report Generation
- Generate downloadable PDF analytics reports.
- Save generated reports.
- View previously generated reports.
## 📸 Application Screenshots

### Dashboard
![DataMind Dashboard](screenshots/Dashboard.png)

### My Datasets
![DataMind My Datasets](screenshots/My%20Dataset.png)

### AI Assistant
![DataMind AI Assistant](screenshots/AI%20Assistance.png)

### Reports
![DataMind Reports](screenshots/Reports.png)
- Manage report history.

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite, JavaScript |
| Styling | CSS |
| Backend | Node.js, Express.js |
| Database | MySQL |
| AI Integration | Google Gemini API |
| Data Processing | SheetJS (XLSX) |
| File Upload | Multer |
| Charts | Recharts |
| Icons | Lucide React |
| PDF Generation | jsPDF, jsPDF-AutoTable |
| Development Tools | VS Code, Git, GitHub, Postman |

---

## 🏗️ Application Architecture

```text
             USER
               |
               v
       REACT FRONTEND
          (Vite)
               |
               v
       EXPRESS BACKEND
          (Node.js)
               |
       +-------+--------+
       |       |        |
       v       v        v
     MySQL   Gemini   XLSX
   Database    API   Processing
       |       |        |
       +-------+--------+
               |
               v
       ANALYTICS RESULTS
               |
               v
       REACT DASHBOARD
               |
       +-------+--------+
       |       |        |
       v       v        v
     Charts   AI Chat   PDF Reports
```

---

## 🔄 Application Workflow

1. The user uploads a CSV or Excel dataset through the frontend.
2. React sends the uploaded file to the Express backend.
3. Multer handles file uploads.
4. SheetJS processes the uploaded dataset.
5. Dataset information is stored in MySQL.
6. The backend performs statistical analysis.
7. The frontend displays analytical results and interactive charts.
8. Users ask questions through the AI assistant.
9. Google Gemini generates responses using the available dataset context.
10. Users generate and manage PDF analytics reports.

---

## 📁 Project Structure

```text
AI-Data-Analytics-assistant/
│
├── backend/
│   ├── config/
│   │   └── db.js
│   │
│   ├── routes/
│   │   ├── analytics.js
│   │   ├── chat.js
│   │   ├── datasets.js
│   │   └── upload.js
│   │
│   ├── uploads/
│   ├── package.json
│   ├── server.js
│   └── .env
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
│   │
│   ├── package.json
│   └── index.html
│
├── .gitignore
└── README.md
```

---

## ⚙️ Installation and Setup

### Prerequisites

Install the following before running the project:

- Node.js
- MySQL Server
- Git
- Google Gemini API key

### 1. Clone the Repository

```bash
git clone https://github.com/yokesh1915/AI-Data-Analytics-assistant--HTC-.git
```

Navigate to the project directory:

```bash
cd AI-Data-Analytics-assistant--HTC-
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file inside the backend directory.

Configure the following environment variables:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=ai_data_analytics
PORT=5000
GEMINI_API_KEY=your_gemini_api_key
```

Replace the example values with your own database credentials and Gemini API key.

### 3. Database Setup

Open MySQL and execute:

```sql
CREATE DATABASE ai_data_analytics;
```

The application should use its existing database initialization and table structure.

### 4. Start the Backend Server

From the backend directory:

```bash
npm run dev
```

The backend server runs at:

```text
http://localhost:5000
```

### 5. Frontend Setup

Open a second terminal.

Navigate to the frontend directory from the project root:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the React development server:

```bash
npm run dev
```

Open the local URL displayed in the terminal by Vite.

---

## 🔐 Security

- Store API keys and database credentials in environment variables.
- Never upload `.env` files to GitHub.
- Do not expose API keys in frontend code.
- Use your own API credentials when running the application.

---

## 🔮 Future Enhancements

- Advanced predictive analytics.
- Additional chart types and visualization options.
- Support for more data formats.
- Improved AI-generated recommendations.
- Advanced data filtering and exploration.
- Cloud deployment and hosting.

---

## 👨‍💻 Author

**Yokeshwar Marimuthu**

GitHub: [@yokesh1915](https://github.com/yokesh1915)

---

## ⭐ Project

If you find this project interesting, consider giving the repository a star!

**DataMind – Making Data Analytics Smarter with AI.**
