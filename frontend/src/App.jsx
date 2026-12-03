
import { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

import {
  LayoutDashboard,
  Database,
  MessageSquare,
  FileBarChart,
  Settings,
  Bell,
  Search,
  Upload,
  Users,
  ShoppingCart,
  DollarSign,
  Send,
  Bot,
  Menu,
  X,
  Trash2,
  RefreshCw,
  FileSpreadsheet,
  CalendarDays,
  Plus,
  Download,
  FileText
} from 'lucide-react';

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';

import {
  saveReport,
  getReports,
  getReportById,
  deleteReport
} from './reportStorage';

import './App.css';

const API_URL = 'http://localhost:5000/api';

const CHART_COLORS = [
  '#6366f1',
  '#06b6d4',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#ec4899',
  '#14b8a6'
];

function App() {

  const [activePage, setActivePage] = useState('Dashboard');
  const [message, setMessage] = useState('');
  const [mobileMenu, setMobileMenu] = useState(false);

  const [analytics, setAnalytics] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);
  const [uploadMessage, setUploadMessage] = useState('');
  const [error, setError] = useState('');

  // Dataset management
  const [datasets, setDatasets] = useState([]);
  const [loadingDatasets, setLoadingDatasets] = useState(false);
  const [datasetSearch, setDatasetSearch] = useState('');
  const [deletingDataset, setDeletingDataset] = useState(null);
  const [datasetError, setDatasetError] = useState('');
  const [datasetMessage, setDatasetMessage] = useState('');

  // AI Chat
  const [chatMessages, setChatMessages] = useState([]);
  const [sendingMessage, setSendingMessage] = useState(false);

  // Chat history
  const [chatSessions, setChatSessions] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem('dataMindChatHistory') || '[]'
      );
    } catch {
      return [];
    }
  });

  const [activeChatId, setActiveChatId] = useState(null);

  // Dynamic charts
  const [chartMetric, setChartMetric] = useState('');
  const [chartCategory, setChartCategory] = useState('');

  // PDF report
  const [generatingReport, setGeneratingReport] = useState(false);
  const [reportMessage, setReportMessage] = useState('');
  const [reportError, setReportError] = useState('');

  // Report History - IndexedDB
  const [reportHistory, setReportHistory] = useState([]);
  const [loadingReportHistory, setLoadingReportHistory] = useState(false);
  const [reportHistoryError, setReportHistoryError] = useState('');
  const [deletingReportId, setDeletingReportId] = useState(null);

  const fileInputRef = useRef(null);
  const analyticsRequestId = useRef(0);

  // Save chat history
  useEffect(() => {
    localStorage.setItem(
      'dataMindChatHistory',
      JSON.stringify(chatSessions)
    );
  }, [chatSessions]);

  const navigation = [
    { name: 'Dashboard', icon: LayoutDashboard },
    { name: 'My Datasets', icon: Database },
    { name: 'AI Assistant', icon: MessageSquare },
    { name: 'Reports', icon: FileBarChart },
    { name: 'Settings', icon: Settings }
  ];

  const formatNumber = (value) => {
    return Number(value || 0).toLocaleString('en-IN', {
      maximumFractionDigits: 2
    });
  };

  const formatDate = (date) => {
    if (!date) return 'N/A';

    return new Date(date).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short'
    });
  };

  const isCurrencyMetric = (column) => {
    return /salary|sales|revenue|profit|amount|price|cost/i.test(
      column || ''
    );
  };

  const formatMetricValue = (value, column) => {
    const formatted = formatNumber(value);

    return isCurrencyMetric(column)
      ? `₹${formatted}`
      : formatted;
  };

  // =====================================
  // FETCH ANALYTICS
  // =====================================

  const fetchAnalytics = async (datasetId) => {

    const requestId = ++analyticsRequestId.current;

    try {
      setLoadingAnalytics(true);
      setError('');

      const response = await fetch(
        `${API_URL}/analytics/${datasetId}`
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || 'Unable to fetch analytics'
        );
      }

      if (requestId !== analyticsRequestId.current) {
        return false;
      }

      setAnalytics(result);

      localStorage.setItem(
        'selectedDatasetId',
        String(result.dataset.id)
      );

      return true;

    } catch (err) {

      if (requestId === analyticsRequestId.current) {
        setError(err.message);
      }

      return false;

    } finally {

      if (requestId === analyticsRequestId.current) {
        setLoadingAnalytics(false);
      }

    }
  };

  useEffect(() => {
    const savedDatasetId = localStorage.getItem(
      'selectedDatasetId'
    );

    fetchAnalytics(savedDatasetId || 1);
  }, []);

  // =====================================
  // FETCH DATASETS
  // =====================================

  const fetchDatasets = async () => {

    try {
      setLoadingDatasets(true);
      setDatasetError('');

      const response = await fetch(`${API_URL}/datasets`);
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || 'Unable to load datasets'
        );
      }

      setDatasets(result.datasets || []);

    } catch (err) {

      setDatasetError(err.message);

    } finally {

      setLoadingDatasets(false);

    }
  };

  useEffect(() => {
    if (activePage === 'My Datasets') {
      fetchDatasets();
    }
  }, [activePage]);

  // =====================================
  // REPORT HISTORY FUNCTIONS
  // =====================================

  const fetchReportHistory = async () => {
    try {
      setLoadingReportHistory(true);
      setReportHistoryError('');
      const reports = await getReports();
      setReportHistory(reports || []);
    } catch (err) {
      console.error('Report history error:', err);
      setReportHistoryError(err.message || 'Unable to load report history.');
    } finally {
      setLoadingReportHistory(false);
    }
  };

  useEffect(() => {
    if (activePage === 'Reports') fetchReportHistory();
  }, [activePage]);

  const downloadSavedReport = async (reportId) => {
    try {
      setReportHistoryError('');
      const report = await getReportById(reportId);
      if (!report || !report.pdfBlob) {
        throw new Error('The saved PDF file could not be found.');
      }
      const downloadUrl = URL.createObjectURL(report.pdfBlob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = report.fileName || 'DataMind_Report.pdf';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
    } catch (err) {
      console.error('Report download error:', err);
      setReportHistoryError(err.message || 'Unable to download this report.');
    }
  };

  const handleDeleteReport = async (reportId) => {
    const confirmed = window.confirm('Are you sure you want to delete this saved report?');
    if (!confirmed) return;
    try {
      setDeletingReportId(reportId);
      setReportHistoryError('');
      await deleteReport(reportId);
      await fetchReportHistory();
    } catch (err) {
      console.error('Report deletion error:', err);
      setReportHistoryError(err.message || 'Unable to delete this report.');
    } finally {
      setDeletingReportId(null);
    }
  };

  // =====================================
  // CHAT SESSION MANAGEMENT
  // =====================================

  const saveChatSession = (
    chatId,
    messages,
    firstMessage,
    currentDataset
  ) => {

    setChatSessions(prev => {

      const existingChat = prev.find(
        chat => chat.id === chatId
      );

      const newSession = {
        id: chatId,
        title: existingChat?.title ||
          firstMessage.substring(0, 45),
        datasetId: currentDataset.id,
        datasetName: currentDataset.fileName,
        messages,
        updatedAt: new Date().toISOString()
      };

      if (existingChat) {
        return [
          newSession,
          ...prev.filter(chat => chat.id !== chatId)
        ];
      }

      return [newSession, ...prev];
    });
  };

  const startNewChat = () => {
    setChatMessages([]);
    setActiveChatId(null);
    setMessage('');
    setActivePage('AI Assistant');
  };

  const openPreviousChat = async (chat) => {

    if (sendingMessage) return;

    if (
      Number(localStorage.getItem('selectedDatasetId')) !==
      Number(chat.datasetId)
    ) {
      const success = await fetchAnalytics(chat.datasetId);

      if (!success) return;
    }

    setActiveChatId(chat.id);
    setChatMessages(chat.messages || []);
    setMessage('');
    setActivePage('AI Assistant');
  };

  const deleteChat = (chatId) => {

    const confirmed = window.confirm(
      'Are you sure you want to delete this conversation?'
    );

    if (!confirmed) return;

    setChatSessions(prev =>
      prev.filter(chat => chat.id !== chatId)
    );

    if (activeChatId === chatId) {
      setChatMessages([]);
      setActiveChatId(null);
      setMessage('');
    }
  };

  // =====================================
  // DATASET UPLOAD
  // =====================================

  const handleFileUpload = async (event) => {

    const file = event.target.files[0];

    if (!file) return;

    const allowedExtensions = ['csv', 'xls', 'xlsx'];

    const extension = file.name
      .split('.')
      .pop()
      .toLowerCase();

    if (!allowedExtensions.includes(extension)) {
      setError('Please upload a CSV or Excel file.');
      event.target.value = '';
      return;
    }

    const formData = new FormData();
    formData.append('dataset', file);

    try {

      setUploading(true);
      setUploadMessage('');
      setError('');

      const response = await fetch(`${API_URL}/upload`, {
        method: 'POST',
        body: formData
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || 'Dataset upload failed'
        );
      }

      setUploadMessage(
        'Dataset uploaded successfully! Generating analytics...'
      );

      const success = await fetchAnalytics(result.datasetId);

      if (!success) {
        throw new Error(
          'Dataset uploaded, but analytics could not be loaded.'
        );
      }

      setChatMessages([]);
      setActiveChatId(null);

      setUploadMessage(
        'Dataset uploaded and analyzed successfully!'
      );

      fetchDatasets();

    } catch (err) {

      setError(err.message);
      setUploadMessage('');

    } finally {

      setUploading(false);
      event.target.value = '';

    }
  };

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  // =====================================
  // SELECT DATASET
  // =====================================

  const handleSelectDataset = async (datasetId) => {

    localStorage.setItem(
      'selectedDatasetId',
      String(datasetId)
    );

    const success = await fetchAnalytics(datasetId);

    if (success) {

      setChatMessages([]);
      setActiveChatId(null);

      setDatasetMessage('Dataset selected successfully!');

      setActivePage('Dashboard');

      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });
    }
  };

  // =====================================
  // DELETE DATASET
  // =====================================

  const handleDeleteDataset = async (datasetId, fileName) => {

    const confirmed = window.confirm(
      `Are you sure you want to delete "${fileName}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {

      setDeletingDataset(datasetId);
      setDatasetError('');
      setDatasetMessage('');

      const response = await fetch(
        `${API_URL}/datasets/${datasetId}`,
        { method: 'DELETE' }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || 'Unable to delete dataset'
        );
      }

      const remainingDatasets = datasets.filter(
        item => Number(item.id) !== Number(datasetId)
      );

      setDatasets(remainingDatasets);

      setDatasetMessage('Dataset deleted successfully!');

      setChatSessions(prev =>
        prev.filter(
          chat => Number(chat.datasetId) !== Number(datasetId)
        )
      );

      if (
        Number(localStorage.getItem('selectedDatasetId')) ===
        Number(datasetId)
      ) {

        if (remainingDatasets.length > 0) {
          await fetchAnalytics(remainingDatasets[0].id);
        } else {
          setAnalytics(null);
          localStorage.removeItem('selectedDatasetId');
          setChatMessages([]);
          setActiveChatId(null);
          setError('');
        }
      }

    } catch (err) {

      setDatasetError(err.message);

    } finally {

      setDeletingDataset(null);

    }
  };

  // =====================================
  // AI CHAT
  // =====================================

  const handleSendMessage = async () => {

    const userMessage = message.trim();

    if (!userMessage || sendingMessage) return;

    if (!dataset?.id) {

      setChatMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          content: 'Please upload a dataset before asking questions.'
        }
      ]);

      return;
    }

    const chatId = activeChatId || (
      window.crypto?.randomUUID
        ? window.crypto.randomUUID()
        : `chat-${Date.now()}`
    );

    setActiveChatId(chatId);

    const userChat = {
      role: 'user',
      content: userMessage
    };

    const updatedMessages = [
      ...chatMessages,
      userChat
    ];

    setChatMessages(updatedMessages);

    saveChatSession(
      chatId,
      updatedMessages,
      userMessage,
      dataset
    );

    setMessage('');
    setSendingMessage(true);

    try {

      const response = await fetch(`${API_URL}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          datasetId: dataset.id,
          message: userMessage
        })
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error ||
          result.message ||
          'AI request failed'
        );
      }

      const assistantChat = {
        role: 'assistant',
        content: result.answer
      };

      const finalMessages = [
        ...updatedMessages,
        assistantChat
      ];

      setChatMessages(finalMessages);

      saveChatSession(
        chatId,
        finalMessages,
        userMessage,
        dataset
      );

    } catch (err) {

      const errorChat = {
        role: 'assistant',
        content: `Error: ${err.message}`
      };

      const finalMessages = [
        ...updatedMessages,
        errorChat
      ];

      setChatMessages(finalMessages);

      saveChatSession(
        chatId,
        finalMessages,
        userMessage,
        dataset
      );

    } finally {

      setSendingMessage(false);

    }
  };

  // =====================================
  // DYNAMIC ANALYTICS VARIABLES
  // =====================================

  const dataset = analytics?.dataset;
  const recommendedAnalysis = analytics?.recommendedAnalysis;

  const metric = recommendedAnalysis?.metric;
  const category = recommendedAnalysis?.category;

  const metricSummary = metric
    ? analytics?.summary?.[metric]
    : null;

  const categoryGroups = recommendedAnalysis?.groups || {};

  const numericColumns = analytics?.columnTypes?.numeric || [];
  const categoricalColumns = analytics?.columnTypes?.categorical || [];

  // Currently selected chart data for PDF reports
  const selectedChartGroups =
    chartCategory && chartMetric
      ? analytics?.breakdowns?.[chartCategory]?.[chartMetric] || {}
      : {};

  const selectedMetricSummary = chartMetric
    ? analytics?.summary?.[chartMetric]
    : null;

  const selectedCategoryEntries = Object.entries(selectedChartGroups)
    .sort((a, b) => Number(b[1]) - Number(a[1]));

  // =====================================
  // DYNAMIC CHARTS
  // =====================================

  useEffect(() => {

    if (!analytics) {
      setChartMetric('');
      setChartCategory('');
      return;
    }

    const availableMetrics =
      analytics.columnTypes?.numeric || [];

    const availableCategories =
      analytics.columnTypes?.categorical || [];

    const defaultMetric =
      availableMetrics.includes(
        analytics.recommendedAnalysis?.metric
      )
        ? analytics.recommendedAnalysis.metric
        : availableMetrics[0] || '';

    const defaultCategory =
      availableCategories.includes(
        analytics.recommendedAnalysis?.category
      )
        ? analytics.recommendedAnalysis.category
        : availableCategories[0] || '';

    setChartMetric(defaultMetric);
    setChartCategory(defaultCategory);

  }, [analytics]);

  const chartData =
    chartCategory && chartMetric
      ? Object.entries(
          analytics?.breakdowns?.[chartCategory]?.[chartMetric] || {}
        ).map(([name, value]) => ({
          name,
          value: Number(value) || 0
        }))
      : [];

  // Keep charts readable when a category contains many unique values
  // (for example, 6,000 different customer names).
  // The full dataset and its calculations remain unchanged.
  const MAX_CHART_CATEGORIES = 10;
  const sortedChartData = [...chartData].sort(
    (a, b) => b.value - a.value
  );
  const chartDisplayData = (() => {
    if (sortedChartData.length <= MAX_CHART_CATEGORIES) {
      return sortedChartData;
    }

    const topCategories = sortedChartData.slice(0, MAX_CHART_CATEGORIES);
    const otherTotal = sortedChartData
      .slice(MAX_CHART_CATEGORIES)
      .reduce((sum, item) => sum + item.value, 0);

    return [
      ...topCategories,
      { name: 'Other', value: otherTotal }
    ];
  })();

  const pieTooltipFormatter = (value) => {
    return formatMetricValue(value, chartMetric);
  };

  const filteredDatasets = datasets.filter(item =>
    item.file_name
      .toLowerCase()
      .includes(datasetSearch.toLowerCase())
  );

  // =====================================
  // PDF REPORT GENERATION
  // =====================================

  const generatePDFReport = async () => {

    if (!analytics || !dataset) {
      setReportError('Please select a dataset before generating a report.');
      return;
    }

    try {

      setGeneratingReport(true);
      setReportMessage('');
      setReportError('');

      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      const margin = 15;
      let y = 20;

      const addFooter = () => {

        const totalPages = doc.internal.getNumberOfPages();

        for (let i = 1; i <= totalPages; i++) {

          doc.setPage(i);

          doc.setFontSize(8);
          doc.setTextColor(120);

          doc.text(
            'Generated by DataMind AI Analytics Platform',
            margin,
            pageHeight - 10
          );

          doc.text(
            `Page ${i} of ${totalPages}`,
            pageWidth - margin,
            pageHeight - 10,
            { align: 'right' }
          );
        }
      };

      const checkPageSpace = (requiredSpace) => {
        const usableBottom = pageHeight - 22;

        if (y + requiredSpace > usableBottom) {
          doc.addPage();
          y = 20;
        }
      };

      // REPORT HEADER

      doc.setFillColor(79, 70, 229);

      doc.rect(
        0,
        0,
        pageWidth,
        48,
        'F'
      );

      doc.setTextColor(255, 255, 255);

      doc.setFontSize(23);
      doc.setFont('helvetica', 'bold');

      doc.text('DataMind Analytics Report', margin, 21);

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');

      doc.text(
        'AI-Powered Dataset Analysis',
        margin,
        30
      );

      doc.setFontSize(9);

      doc.text(
        `Generated: ${new Date().toLocaleString('en-IN')}`,
        margin,
        39
      );

      y = 60;

      // DATASET OVERVIEW

      doc.setTextColor(40, 40, 40);
      doc.setFontSize(15);
      doc.setFont('helvetica', 'bold');

      doc.text('1. Dataset Overview', margin, y);

      y += 7;

      autoTable(doc, {
        startY: y,
        theme: 'grid',
        pageBreak: 'avoid',
        rowPageBreak: 'avoid',
        head: [['Property', 'Details']],
        body: [
          ['Dataset Name', dataset.fileName || 'N/A'],
          ['Dataset ID', String(dataset.id || 'N/A')],
          ['Total Records', formatNumber(dataset.totalRows)],
          ['Total Columns', formatNumber(dataset.totalColumns)],
          [
            'Column Names',
            (dataset.columns || []).join(', ') || 'N/A'
          ]
        ],
        margin: { left: margin, right: margin },
        styles: {
          fontSize: 9,
          cellPadding: 3,
          overflow: 'linebreak'
        },
        headStyles: {
          fillColor: [79, 70, 229]
        }
      });

      y = doc.lastAutoTable.finalY + 12;

      // STATISTICAL SUMMARY

      checkPageSpace(55);

      doc.setFontSize(15);
      doc.setFont('helvetica', 'bold');

      doc.text('2. Statistical Summary', margin, y);

      y += 7;

      const summaryRows = Object.entries(
        analytics.summary || {}
      ).map(([column, values]) => [
        column,
        formatNumber(values.total),
        formatNumber(values.average),
        formatNumber(values.highest),
        formatNumber(values.lowest),
        formatNumber(values.count)
      ]);

      if (summaryRows.length > 0) {

        autoTable(doc, {
          startY: y,
          theme: 'grid',
          pageBreak: 'avoid',
          rowPageBreak: 'avoid',
          head: [[
            'Column',
            'Total',
            'Average',
            'Highest',
            'Lowest',
            'Count'
          ]],
          body: summaryRows,
          margin: { left: margin, right: margin },
          styles: {
            fontSize: 8,
            cellPadding: 2.5
          },
          headStyles: {
            fillColor: [79, 70, 229]
          }
        });

        y = doc.lastAutoTable.finalY + 12;

      } else {

        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');

        doc.text(
          'No numeric statistics available.',
          margin,
          y + 5
        );

        y += 15;
      }

      // CATEGORY ANALYSIS

      // Build the rows before using their length to calculate page space.
      const categoryRows = selectedCategoryEntries.map(([name, value]) => [
        name,
        formatNumber(value)
      ]);

      const estimatedCategoryTableHeight = Math.min(
        categoryRows.length * 8 + 24,
        pageHeight - 45
      );
      checkPageSpace(Math.max(35, estimatedCategoryTableHeight));

      doc.setFontSize(15);
      doc.setFont('helvetica', 'bold');

      doc.text('3. Category-wise Analysis', margin, y);

      y += 7;

      if (categoryRows.length > 0) {

        autoTable(doc, {
          startY: y,
          theme: 'grid',
          pageBreak: 'avoid',
          rowPageBreak: 'avoid',
          head: [[
            chartCategory || 'Category',
            `Total ${chartMetric || 'Value'}`
          ]],
          body: categoryRows,
          margin: { left: margin, right: margin },
          styles: {
            fontSize: 9,
            cellPadding: 3
          },
          headStyles: {
            fillColor: [79, 70, 229]
          }
        });

        y = doc.lastAutoTable.finalY + 12;

      } else {

        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');

        doc.text(
          'No category breakdown available.',
          margin,
          y + 5
        );

        y += 15;
      }

      // VISUAL BAR CHART

      checkPageSpace(25 + Math.min(categoryRows.length, 10) * 12);

      doc.setFontSize(15);
      doc.setFont('helvetica', 'bold');

      doc.text('4. Visual Analysis', margin, y);

      y += 10;

      if (categoryRows.length > 0) {

        const maxValue = Math.max(
          ...selectedCategoryEntries.map(([, value]) => Number(value) || 0)
        );

        const barWidth = 105;
        const labelWidth = 45;
        const barHeight = 7;
        const rowGap = 12;

        selectedCategoryEntries.slice(0, 10).forEach(([name, rawValue]) => {

          checkPageSpace(14);

          const value = Number(rawValue) || 0;

          const width = maxValue > 0
            ? (value / maxValue) * barWidth
            : 0;

          doc.setFontSize(8);
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(50, 50, 50);

          doc.text(
            String(name).substring(0, 25),
            margin,
            y + 5
          );

          doc.setFillColor(230, 230, 240);

          doc.roundedRect(
            margin + labelWidth,
            y,
            barWidth,
            barHeight,
            1,
            1,
            'F'
          );

          doc.setFillColor(99, 102, 241);

          if (width > 0) {
            doc.roundedRect(
              margin + labelWidth,
              y,
              width,
              barHeight,
              1,
              1,
              'F'
            );
          }

          doc.setTextColor(50, 50, 50);

          doc.text(
            formatNumber(value),
            margin + labelWidth + barWidth + 3,
            y + 5
          );

          y += rowGap;

        });

        y += 8;

      } else {

        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');

        doc.text(
          'No visual analysis available.',
          margin,
          y
        );

        y += 12;
      }

      // DATA QUALITY

      const quality = analytics.dataQuality;

      if (quality) {

        checkPageSpace(75);

        doc.setFontSize(15);
        doc.setFont('helvetica', 'bold');

        doc.text('5. Data Quality Summary', margin, y);

        y += 7;

        autoTable(doc, {
          startY: y,
          theme: 'grid',
          pageBreak: 'avoid',
          rowPageBreak: 'avoid',
          head: [['Quality Metric', 'Value']],
          body: [
            ['Total Rows', formatNumber(quality.totalRows)],
            ['Total Columns', formatNumber(quality.totalColumns)],
            ['Total Cells', formatNumber(quality.totalCells)],
            ['Missing Values', formatNumber(quality.missingValues)],
            ['Invalid Values', formatNumber(quality.invalidValues)],
            ['Completeness', `${quality.completeness}%`]
          ],
          margin: { left: margin, right: margin },
          styles: {
            fontSize: 9,
            cellPadding: 3
          },
          headStyles: {
            fillColor: [79, 70, 229]
          }
        });

        y = doc.lastAutoTable.finalY + 12;
      }

      // REPORT CONCLUSION
      // Wrap the summary manually and draw each line as a separate text
      // operation. This avoids the character-spacing issue seen when some
      // PDF viewers render jsPDF text arrays after AutoTable content.

      const conclusion = selectedMetricSummary
        ? `The dataset ${dataset.fileName} contains ${formatNumber(dataset.totalRows)} records. The selected metric is ${chartMetric}. The total ${chartMetric} is ${formatMetricValue(selectedMetricSummary.total, chartMetric)}, with an average of ${formatMetricValue(selectedMetricSummary.average, chartMetric)}. The highest recorded ${chartMetric} is ${formatMetricValue(selectedMetricSummary.highest, chartMetric)} and the lowest is ${formatMetricValue(selectedMetricSummary.lowest, chartMetric)}. The selected category is ${chartCategory || 'not selected'}.`
        : `The dataset ${dataset.fileName} contains ${formatNumber(dataset.totalRows)} records and ${formatNumber(dataset.totalColumns)} columns.`;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(60, 60, 60);

      const summaryMaxWidth = pageWidth - margin * 2 - 4;
      const summaryLines = [];
      let currentSummaryLine = '';

      conclusion.split(/\s+/).forEach((word) => {
        const candidate = currentSummaryLine
          ? `${currentSummaryLine} ${word}`
          : word;

        if (
          currentSummaryLine &&
          doc.getTextWidth(candidate) > summaryMaxWidth
        ) {
          summaryLines.push(currentSummaryLine);
          currentSummaryLine = word;
        } else {
          currentSummaryLine = candidate;
        }
      });

      if (currentSummaryLine) {
        summaryLines.push(currentSummaryLine);
      }

      const summaryLineHeight = 5;
      const summaryRequiredSpace = 8 + summaryLines.length * summaryLineHeight + 8;
      checkPageSpace(summaryRequiredSpace);

      doc.setFontSize(15);
      doc.setFont('helvetica', 'bold');
      doc.text('6. Report Summary', margin, y);

      y += 8;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(60, 60, 60);

      summaryLines.forEach((line) => {
        // Explicitly use normal character spacing and left alignment.
        if (typeof doc.setCharSpace === 'function') {
          doc.setCharSpace(0);
        }

        doc.text(line, margin, y, { align: 'left' });
        y += summaryLineHeight;
      });

      y += 3;

      // FOOTERS

      addFooter();

      // SAVE PDF IN INDEXEDDB AND DOWNLOAD

      const safeFileName = String(dataset.fileName || 'dataset')
        .replace(/\.[^/.]+$/, '')
        .replace(/[^a-z0-9-_]/gi, '_');

      const reportFileName = `DataMind_Report_${safeFileName}.pdf`;
      const reportId = window.crypto?.randomUUID?.() ||
        `report-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const pdfBlob = doc.output('blob');

      const report = {
        id: reportId,
        fileName: reportFileName,
        datasetId: dataset.id,
        datasetName: dataset.fileName,
        metric: chartMetric || '',
        category: chartCategory || '',
        generatedAt: new Date().toISOString(),
        pdfBlob
      };

      let savedToHistory = false;
      try {
        await saveReport(report);
        savedToHistory = true;
        await fetchReportHistory();
      } catch (storageError) {
        console.error('Unable to save report to IndexedDB:', storageError);
      }

      const downloadUrl = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = reportFileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);

      setReportMessage(savedToHistory
        ? 'PDF report generated, downloaded and saved to Report History!'
        : 'PDF report generated and downloaded, but could not be saved to Report History.');

    } catch (err) {

      console.error('PDF generation error:', err);

      setReportError(
        err.message || 'Unable to generate PDF report.'
      );

    } finally {

      setGeneratingReport(false);

    }
  };

  // =====================================
  // MAIN UI
  // =====================================

  return (

    <div className="app-container">

      {/* SIDEBAR */}

      <aside className={`sidebar ${mobileMenu ? 'mobile-open' : ''}`}>

        <div className="brand">

          <div className="brand-icon">
            <Database size={25} />
          </div>

          <div>
            <h2>DataMind</h2>
            <span>AI Analytics Platform</span>
          </div>

          <button
            className="mobile-close"
            onClick={() => setMobileMenu(false)}
          >
            <X />
          </button>

        </div>

        <div className="nav-section">

          <p className="nav-label">WORKSPACE</p>

          {navigation.map((item) => {

            const Icon = item.icon;

            return (

              <button
                key={item.name}
                className={`nav-item ${
                  activePage === item.name ? 'active' : ''
                }`}
                onClick={() => {
                  setActivePage(item.name);
                  setMobileMenu(false);
                }}
              >

                <Icon size={19} />

                <span>{item.name}</span>

              </button>

            );

          })}

        </div>

        <div className="sidebar-bottom">

          <div className="upgrade-card">
            <Bot size={24} />

            <h3>AI-Powered Analytics</h3>

            <p>
              Turn your data into meaningful business insights.
            </p>
          </div>

          <div className="profile">
            <div className="avatar">Y</div>

            <div>
              <h4>Admin User</h4>
              <span>Administrator</span>
            </div>
          </div>

        </div>

      </aside>

      {/* MAIN CONTENT */}

      <main className="main-content">

        {/* TOPBAR */}

        <header className="topbar">

          <div className="topbar-left">

            <button
              className="mobile-menu"
              onClick={() => setMobileMenu(true)}
            >
              <Menu />
            </button>

            <div>
              <h2>{activePage}</h2>

              <p>
                Welcome back! Here's your analytics overview.
              </p>
            </div>

          </div>

          <div className="topbar-right">

            <div className="search-box">
              <Search size={18} />
              <input placeholder="Search..." />
            </div>

            <button className="notification">
              <Bell size={20} />
              <span></span>
            </button>

            <div className="avatar">Y</div>

          </div>

        </header>

        {/* =====================================
            DASHBOARD PAGE
        ===================================== */}

        {activePage === 'Dashboard' && (

          <div className="dashboard">

            <div className="welcome-section">

              <div>
                <h1>Analytics Overview</h1>

                <p>
                  Monitor your business performance with AI-powered insights.
                </p>
              </div>

              <button
                className="upload-button"
                onClick={openFilePicker}
                disabled={uploading}
              >
                <Upload size={18} />
                {uploading ? 'Uploading...' : 'Upload Dataset'}
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xls,.xlsx"
                hidden
                onChange={handleFileUpload}
              />

            </div>

            {uploadMessage && (
              <div className="upload-status">
                {uploadMessage}
              </div>
            )}

            {error && (
              <div className="upload-error">
                {error}
              </div>
            )}

            {datasetMessage && (
              <div className="upload-status">
                {datasetMessage}
              </div>
            )}

            {/* STATISTICS */}

            <div className="stats-grid">

              <div className="stat-card">
                <div className="stat-top">
                  <span>Total {metric || 'Value'}</span>
                  <div className="stat-icon purple">
                    <DollarSign />
                  </div>
                </div>

                <h2>
                  {loadingAnalytics
                    ? 'Loading...'
                    : metricSummary
                      ? formatMetricValue(metricSummary.total, metric)
                      : 'N/A'}
                </h2>

                <p className="growth">Total calculated value</p>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Average {metric || 'Value'}</span>
                  <div className="stat-icon blue">
                    <ShoppingCart />
                  </div>
                </div>

                <h2>
                  {loadingAnalytics
                    ? 'Loading...'
                    : metricSummary
                      ? formatMetricValue(metricSummary.average, metric)
                      : 'N/A'}
                </h2>

                <p className="growth">Average per numeric record</p>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Top {category || 'Category'}</span>
                  <div className="stat-icon orange">
                    <Users />
                  </div>
                </div>

                <h2>
                  {loadingAnalytics
                    ? 'Loading...'
                    : recommendedAnalysis?.highest?.name || 'N/A'}
                </h2>

                <p className="growth">
                  {recommendedAnalysis?.highest
                    ? formatMetricValue(
                        recommendedAnalysis.highest.value,
                        metric
                      )
                    : 'No category data'}
                </p>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Dataset Records</span>
                  <div className="stat-icon green">
                    <Database />
                  </div>
                </div>

                <h2>
                  {loadingAnalytics
                    ? 'Loading...'
                    : formatNumber(dataset?.totalRows)}
                </h2>

                <p className="growth">Total dataset rows</p>
              </div>

            </div>

            {/* MAIN GRID */}

            <div className="content-grid">

              <div className="panel upload-panel">

                <div className="panel-heading">
                  <div>
                    <h3>Upload Your Dataset</h3>
                    <p>Start analyzing your data with AI.</p>
                  </div>

                  <Database size={22} />
                </div>

                <div className="drop-area">

                  <div className="upload-icon">
                    <Upload size={30} />
                  </div>

                  <h3>Upload your data file</h3>

                  <p>
                    Choose a CSV or Excel file from your computer.
                  </p>

                  <button
                    className="browse-button"
                    onClick={openFilePicker}
                    disabled={uploading}
                  >
                    {uploading ? 'Uploading...' : 'Browse Files'}
                  </button>

                  <span>
                    Supported formats: CSV, XLS, XLSX
                  </span>

                </div>

              </div>

              {/* DASHBOARD AI ASSISTANT */}

              <div className="panel assistant-panel">

                <div className="panel-heading">

                  <div className="assistant-title">

                    <div className="ai-icon">
                      <Bot size={22} />
                    </div>

                    <div>
                      <h3>AI Assistant</h3>
                      <p>Ask questions about your data</p>
                    </div>

                  </div>

                  <button
                    className="view-all"
                    onClick={() => setActivePage('AI Assistant')}
                  >
                    Open Chat
                  </button>

                </div>

                <div className="chat-body">

                  {chatMessages.length === 0 && (

                    <>
                      <div className="ai-message">
                        <Bot size={18} />

                        <p>
                          Hello! I'm your AI analytics assistant.
                          Upload a dataset and ask me anything about your data.
                        </p>
                      </div>

                      <div className="suggestions">

                        <button
                          onClick={() => setMessage('Analyze my dataset')}
                        >
                          Analyze my dataset
                        </button>

                        <button
                          onClick={() => setMessage(
                            `Which ${category || 'category'} has the highest ${metric || 'value'}?`
                          )}
                        >
                          Highest category
                        </button>

                      </div>
                    </>
                  )}

                  {chatMessages.map((chat, index) => (

                    <div
                      key={index}
                      className={
                        chat.role === 'user'
                          ? 'user-message'
                          : 'ai-message'
                      }
                    >

                      {chat.role === 'assistant' && <Bot size={18} />}

                      {chat.role === 'assistant' ? (
                        <div className="markdown-content">
                          <ReactMarkdown>
                            {chat.content}
                          </ReactMarkdown>
                        </div>
                      ) : (
                        <p>{chat.content}</p>
                      )}

                    </div>

                  ))}

                  {sendingMessage && (
                    <div className="ai-message">
                      <Bot size={18} />
                      <p>Analyzing your data...</p>
                    </div>
                  )}

                </div>

                <div className="chat-input">

                  <input
                    type="text"
                    placeholder="Ask anything about your data..."
                    value={message}
                    onChange={e => setMessage(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        handleSendMessage();
                      }
                    }}
                  />

                  <button
                    onClick={handleSendMessage}
                    disabled={sendingMessage || !message.trim()}
                  >
                    <Send size={18} />
                  </button>

                </div>

              </div>

            </div>

            {/* DYNAMIC CHARTS */}

            <div className="panel recent-panel">

              <div className="panel-heading">
                <div>
                  <h3>Dynamic Data Visualizations</h3>
                  <p>Explore your dataset using interactive charts.</p>
                </div>

                <FileBarChart size={24} />
              </div>

              <div style={{
                display: 'flex',
                gap: '15px',
                flexWrap: 'wrap',
                margin: '20px 0'
              }}>

                <div style={{ flex: 1, minWidth: '180px' }}>

                  <label style={{
                    display: 'block',
                    marginBottom: '8px',
                    fontWeight: '600'
                  }}>
                    Select Metric
                  </label>

                  <select
                    value={chartMetric}
                    onChange={e => setChartMetric(e.target.value)}
                    disabled={numericColumns.length === 0}
                    style={{
                      width: '100%',
                      padding: '11px',
                      borderRadius: '8px',
                      border: '1px solid #ddd',
                      background: 'white'
                    }}
                  >
                    {numericColumns.map(column => (
                      <option key={column} value={column}>
                        {column}
                      </option>
                    ))}
                  </select>

                </div>

                <div style={{ flex: 1, minWidth: '180px' }}>

                  <label style={{
                    display: 'block',
                    marginBottom: '8px',
                    fontWeight: '600'
                  }}>
                    Select Category
                  </label>

                  <select
                    value={chartCategory}
                    onChange={e => setChartCategory(e.target.value)}
                    disabled={categoricalColumns.length === 0}
                    style={{
                      width: '100%',
                      padding: '11px',
                      borderRadius: '8px',
                      border: '1px solid #ddd',
                      background: 'white'
                    }}
                  >
                    {categoricalColumns.map(column => (
                      <option key={column} value={column}>
                        {column}
                      </option>
                    ))}
                  </select>

                </div>

              </div>

              {loadingAnalytics ? (

                <p style={{ padding: '30px', textAlign: 'center' }}>
                  Loading chart data...
                </p>

              ) : numericColumns.length === 0 ||
                   categoricalColumns.length === 0 ||
                   chartData.length === 0 ? (

                <p style={{ padding: '30px', textAlign: 'center' }}>
                  No suitable numeric and categorical columns are available
                  for generating charts.
                </p>

              ) : (

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                  gap: '25px',
                  marginTop: '20px'
                }}>

                  {/* BAR CHART */}

                  <div style={{
                    minWidth: 0,
                    padding: '15px',
                    border: '1px solid #eee',
                    borderRadius: '12px'
                  }}>

                    <h3 style={{
                      marginBottom: '20px',
                      fontSize: '16px'
                    }}>
                      {chartMetric} by {chartCategory}
                    </h3>

                    <ResponsiveContainer width="100%" height={320}>

                      <BarChart
                        data={chartDisplayData}
                        margin={{
                          top: 10,
                          right: 10,
                          left: 10,
                          bottom: 55
                        }}
                      >

                        <CartesianGrid strokeDasharray="3 3" />

                        <XAxis
                          dataKey="name"
                          angle={-35}
                          textAnchor="end"
                          interval="preserveStartEnd"
                          height={75}
                          tick={{ fontSize: 11 }}
                          tickFormatter={value =>
                            String(value).length > 14
                              ? `${String(value).slice(0, 14)}…`
                              : value
                          }
                        />

                        <YAxis
                          tickFormatter={value => formatNumber(value)}
                          tick={{ fontSize: 11 }}
                        />

                        <Tooltip
                          formatter={value => [
                            formatMetricValue(value, chartMetric),
                            chartMetric
                          ]}
                        />

                        <Legend />

                        <Bar
                          dataKey="value"
                          name={chartMetric}
                          fill="#6366f1"
                          radius={[6, 6, 0, 0]}
                        />

                      </BarChart>

                    </ResponsiveContainer>

                  </div>

                  {/* PIE CHART */}

                  <div style={{
                    minWidth: 0,
                    padding: '15px',
                    border: '1px solid #eee',
                    borderRadius: '12px'
                  }}>

                    <h3 style={{
                      marginBottom: '20px',
                      fontSize: '16px'
                    }}>
                      {chartMetric} Distribution
                    </h3>

                    <ResponsiveContainer width="100%" height={320}>

                      <PieChart>

                        <Pie
                          data={chartDisplayData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="45%"
                          outerRadius={105}
                          paddingAngle={2}
                          label={({ name, percent }) =>
                            `${name} (${(percent * 100).toFixed(1)}%)`
                          }
                        >

                          {chartDisplayData.map((entry, index) => (
                            <Cell
                              key={`cell-${index}`}
                              fill={CHART_COLORS[index % CHART_COLORS.length]}
                            />
                          ))}

                        </Pie>

                        <Tooltip formatter={pieTooltipFormatter} />
                        <Legend />

                      </PieChart>

                    </ResponsiveContainer>

                  </div>

                </div>

              )}

            </div>

            {/* CATEGORY ANALYSIS */}

            <div className="panel recent-panel">

              <div className="panel-heading">
                <div>
                  <h3>
                    {metric && category
                      ? `${metric} by ${category}`
                      : 'Dataset Analysis'}
                  </h3>

                  <p>Automatically generated category breakdown</p>
                </div>
              </div>

              <div className="table-wrapper">

                <table>
                  <thead>
                    <tr>
                      <th>{category || 'Category'}</th>
                      <th>Total {metric || 'Value'}</th>
                    </tr>
                  </thead>

                  <tbody>

                    {Object.entries(categoryGroups).length > 0 ? (

                      Object.entries(categoryGroups)
                        .sort((a, b) => b[1] - a[1])
                        .map(([name, value]) => (
                          <tr key={name}>
                            <td>{name}</td>
                            <td>{formatMetricValue(value, metric)}</td>
                          </tr>
                        ))

                    ) : (

                      <tr>
                        <td colSpan="2">
                          No category breakdown available.
                        </td>
                      </tr>

                    )}

                  </tbody>
                </table>

              </div>

            </div>

            {/* RECENT DATASET */}

            <div className="panel recent-panel">

              <div className="panel-heading">
                <div>
                  <h3>Recent Dataset</h3>
                  <p>Your currently selected dataset</p>
                </div>

                <button
                  className="view-all"
                  onClick={() => setActivePage('My Datasets')}
                >
                  View All
                </button>
              </div>

              <div className="table-wrapper">

                <table>
                  <thead>
                    <tr>
                      <th>Dataset Name</th>
                      <th>Type</th>
                      <th>Records</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>

                    {dataset ? (

                      <tr>
                        <td>{dataset.fileName}</td>

                        <td>
                          {dataset.fileName
                            .split('.')
                            .pop()
                            .toUpperCase()}
                        </td>

                        <td>{formatNumber(dataset.totalRows)}</td>

                        <td>
                          <span className="status">Analyzed</span>
                        </td>
                      </tr>

                    ) : (

                      <tr>
                        <td colSpan="4">
                          {loadingAnalytics
                            ? 'Loading dataset...'
                            : 'No dataset available.'}
                        </td>
                      </tr>

                    )}

                  </tbody>
                </table>

              </div>

            </div>

          </div>

        )}

        {/* =====================================
            MY DATASETS PAGE
        ===================================== */}

        {activePage === 'My Datasets' && (

          <div className="dashboard">

            <div className="welcome-section">

              <div>
                <h1>My Datasets</h1>
                <p>
                  Manage, search and analyze your uploaded datasets.
                </p>
              </div>

              <button
                className="upload-button"
                onClick={fetchDatasets}
                disabled={loadingDatasets}
              >
                <RefreshCw size={18} />
                {loadingDatasets ? 'Refreshing...' : 'Refresh'}
              </button>

            </div>

            {/* DATASET SUMMARY */}

            <div className="stats-grid">

              <div className="stat-card">
                <div className="stat-top">
                  <span>Total Datasets</span>
                  <div className="stat-icon purple">
                    <Database />
                  </div>
                </div>

                <h2>{datasets.length}</h2>
                <p className="growth">Uploaded datasets</p>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Total Records</span>
                  <div className="stat-icon blue">
                    <FileSpreadsheet />
                  </div>
                </div>

                <h2>
                  {formatNumber(
                    datasets.reduce(
                      (total, item) =>
                        total + Number(item.total_rows || 0),
                      0
                    )
                  )}
                </h2>

                <p className="growth">Across all datasets</p>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Total Columns</span>
                  <div className="stat-icon orange">
                    <FileBarChart />
                  </div>
                </div>

                <h2>
                  {formatNumber(
                    datasets.reduce(
                      (total, item) =>
                        total + Number(item.total_columns || 0),
                      0
                    )
                  )}
                </h2>

                <p className="growth">Across all datasets</p>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Latest Upload</span>
                  <div className="stat-icon green">
                    <CalendarDays />
                  </div>
                </div>

                <h2 style={{ fontSize: '17px' }}>
                  {datasets.length > 0
                    ? formatDate(datasets[0].uploaded_at)
                    : 'N/A'}
                </h2>

                <p className="growth">Most recent dataset</p>
              </div>

            </div>

            {/* DATASET TABLE */}

            <div className="panel recent-panel">

              <div className="panel-heading">
                <div>
                  <h3>Uploaded Datasets</h3>
                  <p>Select a dataset to view its analytics.</p>
                </div>
              </div>

              <div className="search-box" style={{
                margin: '20px 0',
                maxWidth: '400px'
              }}>
                <Search size={18} />

                <input
                  type="text"
                  placeholder="Search datasets by filename..."
                  value={datasetSearch}
                  onChange={e => setDatasetSearch(e.target.value)}
                />
              </div>

              {datasetMessage && (
                <div className="upload-status">
                  {datasetMessage}
                </div>
              )}

              {datasetError && (
                <div className="upload-error">
                  {datasetError}
                </div>
              )}

              <div className="table-wrapper">

                <table>
                  <thead>
                    <tr>
                      <th>Dataset Name</th>
                      <th>Records</th>
                      <th>Columns</th>
                      <th>Upload Date</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>

                    {loadingDatasets ? (

                      <tr>
                        <td colSpan="5">Loading datasets...</td>
                      </tr>

                    ) : filteredDatasets.length > 0 ? (

                      filteredDatasets.map(item => (

                        <tr key={item.id}>

                          <td>
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '10px'
                            }}>
                              <FileSpreadsheet size={20} />

                              <div>
                                <strong>{item.file_name}</strong>

                                <div style={{
                                  fontSize: '12px',
                                  opacity: 0.7
                                }}>
                                  Dataset ID: {item.id}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td>{formatNumber(item.total_rows)}</td>
                          <td>{formatNumber(item.total_columns)}</td>
                          <td>{formatDate(item.uploaded_at)}</td>

                          <td>
                            <div style={{
                              display: 'flex',
                              gap: '8px',
                              flexWrap: 'wrap'
                            }}>

                              <button
                                className="browse-button"
                                onClick={() => handleSelectDataset(item.id)}
                              >
                                Analyze
                              </button>

                              <button
                                onClick={() => handleDeleteDataset(
                                  item.id,
                                  item.file_name
                                )}
                                disabled={deletingDataset === item.id}
                                title="Delete dataset"
                                style={{
                                  padding: '9px',
                                  border: 'none',
                                  borderRadius: '8px',
                                  cursor: 'pointer',
                                  color: '#dc2626',
                                  background: '#fee2e2'
                                }}
                              >
                                {deletingDataset === item.id
                                  ? 'Deleting...'
                                  : <Trash2 size={18} />}
                              </button>

                            </div>
                          </td>

                        </tr>

                      ))

                    ) : (

                      <tr>
                        <td colSpan="5" style={{
                          textAlign: 'center',
                          padding: '30px'
                        }}>
                          {datasetSearch
                            ? 'No matching datasets found.'
                            : 'No datasets uploaded yet.'}
                        </td>
                      </tr>

                    )}

                  </tbody>
                </table>

              </div>

              <p style={{
                marginTop: '15px',
                fontSize: '13px'
              }}>
                Showing {filteredDatasets.length} of {datasets.length} datasets.
              </p>

            </div>

          </div>

        )}

        {/* =====================================
            DEDICATED AI ASSISTANT
        ===================================== */}

        {activePage === 'AI Assistant' && (

          <div className="dashboard">

            <div className="welcome-section">

              <div>
                <h1>AI Data Assistant</h1>
                <p>
                  Ask questions and discover insights from your datasets.
                </p>
              </div>

              <button
                className="upload-button"
                onClick={startNewChat}
                disabled={sendingMessage}
              >
                <Plus size={18} />
                New Chat
              </button>

            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(220px, 280px) minmax(0, 1fr)',
              gap: '20px',
              minHeight: '650px'
            }}>

              {/* CHAT HISTORY */}

              <div className="panel" style={{
                padding: '18px',
                height: '650px',
                overflowY: 'auto'
              }}>

                <h3 style={{ marginBottom: '18px' }}>
                  <MessageSquare
                    size={18}
                    style={{
                      display: 'inline',
                      marginRight: '8px',
                      verticalAlign: 'middle'
                    }}
                  />
                  Chat History
                </h3>

                {chatSessions.length === 0 ? (

                  <p style={{
                    color: '#888',
                    fontSize: '14px',
                    padding: '15px 0'
                  }}>
                    No previous conversations yet.
                  </p>

                ) : (

                  chatSessions.map(chat => (

                    <div
                      key={chat.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '10px',
                        marginBottom: '8px',
                        borderRadius: '8px',
                        background:
                          activeChatId === chat.id
                            ? '#eef2ff'
                            : '#f8fafc',
                        border:
                          activeChatId === chat.id
                            ? '1px solid #c7d2fe'
                            : '1px solid #eee'
                      }}
                    >

                      <button
                        onClick={() => openPreviousChat(chat)}
                        style={{
                          flex: 1,
                          minWidth: 0,
                          textAlign: 'left',
                          border: 'none',
                          background: 'transparent',
                          cursor: 'pointer',
                          padding: '5px'
                        }}
                      >

                        <strong style={{
                          display: 'block',
                          fontSize: '13px',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}>
                          {chat.title}
                        </strong>

                        <span style={{
                          display: 'block',
                          marginTop: '5px',
                          fontSize: '11px',
                          color: '#888'
                        }}>
                          {chat.datasetName}
                        </span>

                        <span style={{
                          display: 'block',
                          marginTop: '3px',
                          fontSize: '10px',
                          color: '#999'
                        }}>
                          {formatDate(chat.updatedAt)}
                        </span>

                      </button>

                      <button
                        onClick={() => deleteChat(chat.id)}
                        title="Delete conversation"
                        style={{
                          border: 'none',
                          background: 'transparent',
                          color: '#dc2626',
                          cursor: 'pointer',
                          padding: '6px'
                        }}
                      >
                        <Trash2 size={16} />
                      </button>

                    </div>

                  ))

                )}

              </div>

              {/* CHAT WINDOW */}

              <div className="panel assistant-panel" style={{
                display: 'flex',
                flexDirection: 'column',
                minWidth: 0,
                height: '650px'
              }}>

                <div className="panel-heading">

                  <div className="assistant-title">

                    <div className="ai-icon">
                      <Bot size={23} />
                    </div>

                    <div>
                      <h3>DataMind AI</h3>

                      <p>
                        {dataset
                          ? `Connected to ${dataset.fileName}`
                          : 'Upload a dataset to get started'}
                      </p>
                    </div>

                  </div>

                </div>

                <div className="chat-body" style={{
                  flex: 1,
                  overflowY: 'auto',
                  minHeight: 0,
                  padding: '20px'
                }}>

                  {chatMessages.length === 0 && (

                    <div style={{
                      textAlign: 'center',
                      padding: '40px 15px'
                    }}>

                      <div className="ai-icon" style={{
                        margin: '0 auto 18px',
                        width: '55px',
                        height: '55px'
                      }}>
                        <Bot size={30} />
                      </div>

                      <h2 style={{ marginBottom: '10px' }}>
                        Hello! I'm DataMind.
                      </h2>

                      <p style={{
                        color: '#888',
                        marginBottom: '25px'
                      }}>
                        Ask me anything about your uploaded dataset.
                      </p>

                      <div className="suggestions" style={{
                        justifyContent: 'center',
                        flexWrap: 'wrap'
                      }}>

                        <button
                          onClick={() => setMessage('Analyze my dataset')}
                        >
                          Analyze my dataset
                        </button>

                        <button
                          onClick={() => setMessage(
                            'What are the important insights in this dataset?'
                          )}
                        >
                          Important insights
                        </button>

                        <button
                          onClick={() => setMessage(
                            'Which category has the highest profit?'
                          )}
                        >
                          Highest profit category
                        </button>

                      </div>

                    </div>

                  )}

                  {chatMessages.map((chat, index) => (

                    <div
                      key={index}
                      className={
                        chat.role === 'user'
                          ? 'user-message'
                          : 'ai-message'
                      }
                    >

                      {chat.role === 'assistant' && <Bot size={18} />}

                      {chat.role === 'assistant' ? (
                        <div className="markdown-content">
                          <ReactMarkdown>
                            {chat.content}
                          </ReactMarkdown>
                        </div>
                      ) : (
                        <p>{chat.content}</p>
                      )}

                    </div>

                  ))}

                  {sendingMessage && (
                    <div className="ai-message">
                      <Bot size={18} />
                      <p>DataMind is analyzing your dataset...</p>
                    </div>
                  )}

                </div>

                <div className="chat-input" style={{
                  padding: '15px',
                  borderTop: '1px solid #eee'
                }}>

                  <input
                    type="text"
                    placeholder="Ask DataMind anything about your data..."
                    value={message}
                    onChange={e => setMessage(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        handleSendMessage();
                      }
                    }}
                    disabled={sendingMessage}
                  />

                  <button
                    onClick={handleSendMessage}
                    disabled={sendingMessage || !message.trim()}
                  >
                    <Send size={18} />
                  </button>

                </div>

              </div>

            </div>

          </div>

        )}

        {/* =====================================
            REPORTS PAGE
        ===================================== */}

        {activePage === 'Reports' && (

          <div className="dashboard">

            <div className="welcome-section">

              <div>
                <h1>Analytics Reports</h1>

                <p>
                  Generate and download professional PDF reports
                  for your selected dataset.
                </p>
              </div>

              <button
                className="upload-button"
                onClick={generatePDFReport}
                disabled={generatingReport || !dataset || loadingAnalytics}
              >

                {generatingReport ? (
                  <RefreshCw size={18} />
                ) : (
                  <Download size={18} />
                )}

                {generatingReport
                  ? 'Generating PDF...'
                  : 'Generate PDF Report'}

              </button>

            </div>

            {reportMessage && (
              <div className="upload-status">
                {reportMessage}
              </div>
            )}

            {reportError && (
              <div className="upload-error">
                {reportError}
              </div>
            )}

            {loadingAnalytics ? (

              <div className="panel recent-panel">
                <p>Loading dataset analytics...</p>
              </div>

            ) : !dataset ? (

              <div className="panel recent-panel">
                <FileText size={35} />

                <h3>No dataset selected</h3>

                <p>
                  Please upload or select a dataset before generating
                  a PDF report.
                </p>

                <button
                  className="browse-button"
                  onClick={() => setActivePage('My Datasets')}
                >
                  View My Datasets
                </button>
              </div>

            ) : (

              <>

                {/* REPORT DATASET OVERVIEW */}

                <div className="panel recent-panel">

                  <div className="panel-heading">

                    <div>
                      <h3>Report Preview</h3>

                      <p>
                        The following information will be included
                        in your PDF report.
                      </p>
                    </div>

                    <FileBarChart size={24} />

                  </div>

                  <div className="stats-grid">

                    <div className="stat-card">
                      <div className="stat-top">
                        <span>Total Records</span>
                        <Database />
                      </div>

                      <h2>{formatNumber(dataset.totalRows)}</h2>
                    </div>

                    <div className="stat-card">
                      <div className="stat-top">
                        <span>Total Columns</span>
                        <FileSpreadsheet />
                      </div>

                      <h2>{formatNumber(dataset.totalColumns)}</h2>
                    </div>

                    <div className="stat-card">
                      <div className="stat-top">
                        <span>Numeric Columns</span>
                        <FileBarChart />
                      </div>

                      <h2>{numericColumns.length}</h2>
                    </div>

                    <div className="stat-card">
                      <div className="stat-top">
                        <span>Categorical Columns</span>
                        <Users />
                      </div>

                      <h2>{categoricalColumns.length}</h2>
                    </div>

                  </div>

                  <div style={{
                    marginTop: '20px',
                    padding: '20px',
                    background: '#f8fafc',
                    borderRadius: '10px'
                  }}>

                    <h3 style={{ marginBottom: '12px' }}>
                      Selected Dataset
                    </h3>

                    <p>
                      <strong>File Name:</strong> {dataset.fileName}
                    </p>

                    <p>
                      <strong>Dataset ID:</strong> {dataset.id}
                    </p>

                    <p>
                      <strong>Columns:</strong>{' '}
                      {(dataset.columns || []).join(', ')}
                    </p>

                  </div>

                </div>

                {/* STATISTICAL PREVIEW */}

                <div className="panel recent-panel">

                  <div className="panel-heading">
                    <div>
                      <h3>Statistical Summary</h3>

                      <p>
                        Numeric column calculations included in the report.
                      </p>
                    </div>
                  </div>

                  <div className="table-wrapper">

                    <table>

                      <thead>
                        <tr>
                          <th>Column</th>
                          <th>Total</th>
                          <th>Average</th>
                          <th>Highest</th>
                          <th>Lowest</th>
                        </tr>
                      </thead>

                      <tbody>

                        {Object.entries(analytics.summary || {}).length > 0
                          ? Object.entries(analytics.summary).map(
                              ([column, values]) => (

                                <tr key={column}>
                                  <td>{column}</td>
                                  <td>{formatMetricValue(values.total, column)}</td>
                                  <td>{formatMetricValue(values.average, column)}</td>
                                  <td>{formatMetricValue(values.highest, column)}</td>
                                  <td>{formatMetricValue(values.lowest, column)}</td>
                                </tr>

                              )
                            )
                          : (
                            <tr>
                              <td colSpan="5">
                                No numeric summary available.
                              </td>
                            </tr>
                          )}

                      </tbody>

                    </table>

                  </div>

                </div>

                {/* CATEGORY PREVIEW */}

                <div className="panel recent-panel">

                  <div className="panel-heading">
                    <div>
                      <h3>Category-wise Analysis</h3>

                      <p>
                        Category breakdown included in the PDF report.
                      </p>
                    </div>
                  </div>

                  <div className="table-wrapper">

                    <table>

                      <thead>
                        <tr>
                          <th>{chartCategory || 'Category'}</th>
                          <th>{chartMetric || 'Value'}</th>
                        </tr>
                      </thead>

                      <tbody>
                        {selectedCategoryEntries.length > 0
                          ? selectedCategoryEntries.map(([name, value]) => (
                              <tr key={name}>
                                <td>{name}</td>
                                <td>{formatMetricValue(value, chartMetric)}</td>
                              </tr>
                            ))
                          : (
                            <tr>
                              <td colSpan="2">No category breakdown available for the selected chart.</td>
                            </tr>
                          )}
                      </tbody>

                    </table>

                  </div>

                </div>

                {/* DATA QUALITY PREVIEW */}

                {analytics.dataQuality && (

                  <div className="panel recent-panel">

                    <div className="panel-heading">
                      <div>
                        <h3>Data Quality</h3>

                        <p>
                          Data completeness and validation summary.
                        </p>
                      </div>
                    </div>

                    <div className="stats-grid">

                      <div className="stat-card">
                        <span>Completeness</span>
                        <h2>
                          {analytics.dataQuality.completeness}%
                        </h2>
                      </div>

                      <div className="stat-card">
                        <span>Missing Values</span>
                        <h2>
                          {formatNumber(
                            analytics.dataQuality.missingValues
                          )}
                        </h2>
                      </div>

                      <div className="stat-card">
                        <span>Invalid Values</span>
                        <h2>
                          {formatNumber(
                            analytics.dataQuality.invalidValues
                          )}
                        </h2>
                      </div>

                      <div className="stat-card">
                        <span>Total Cells</span>
                        <h2>
                          {formatNumber(
                            analytics.dataQuality.totalCells
                          )}
                        </h2>
                      </div>

                    </div>

                  </div>

                )}

                {/* DOWNLOAD BUTTON */}

                <div className="panel recent-panel" style={{
                  textAlign: 'center',
                  padding: '35px'
                }}>

                  <div className="ai-icon" style={{
                    margin: '0 auto 15px',
                    width: '55px',
                    height: '55px'
                  }}>
                    <FileText size={27} />
                  </div>

                  <h2>Ready to Generate Your Report?</h2>

                  <p style={{
                    color: '#888',
                    margin: '12px 0 22px'
                  }}>
                    Your PDF will contain dataset information,
                    statistical calculations, category analysis,
                    visualizations and data quality details.
                  </p>

                  <button
                    className="upload-button"
                    onClick={generatePDFReport}
                    disabled={generatingReport}
                    style={{
                      margin: '0 auto'
                    }}
                  >
                    <Download size={18} />

                    {generatingReport
                      ? 'Generating PDF...'
                      : 'Download PDF Report'}
                  </button>

                </div>

              </>

            )}

            {/* REPORT HISTORY - STORED IN BROWSER INDEXEDDB */}
            <div className="panel recent-panel" style={{ marginTop: '25px' }}>
              <div className="panel-heading">
                <div>
                  <h3>Report History</h3>
                  <p>Previously generated PDF reports saved in this browser.</p>
                </div>
                <button
                  className="browse-button"
                  onClick={fetchReportHistory}
                  disabled={loadingReportHistory}
                  style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                  <RefreshCw size={16} />
                  {loadingReportHistory ? 'Refreshing...' : 'Refresh'}
                </button>
              </div>

              {reportHistoryError && (
                <div className="upload-error">{reportHistoryError}</div>
              )}

              {loadingReportHistory ? (
                <p style={{ padding: '20px', color: '#888' }}>Loading report history...</p>
              ) : reportHistory.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '30px', color: '#888' }}>
                  <FileText size={32} />
                  <p style={{ marginTop: '10px' }}>No reports saved yet. Generate a PDF report to see it here.</p>
                </div>
              ) : (
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Report</th>
                        <th>Dataset</th>
                        <th>Selected Metric</th>
                        <th>Selected Category</th>
                        <th>Generated</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportHistory.map(report => (
                        <tr key={report.id}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <FileText size={18} />
                              <span>{report.fileName}</span>
                            </div>
                          </td>
                          <td>{report.datasetName || 'N/A'}</td>
                          <td>{report.metric || 'N/A'}</td>
                          <td>{report.category || 'N/A'}</td>
                          <td>{formatDate(report.generatedAt)}</td>
                          <td>
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                              <button
                                className="browse-button"
                                onClick={() => downloadSavedReport(report.id)}
                                style={{ display: 'flex', alignItems: 'center', gap: '5px' }}
                              >
                                <Download size={15} /> Download
                              </button>
                              <button
                                onClick={() => handleDeleteReport(report.id)}
                                disabled={deletingReportId === report.id}
                                title="Delete saved report"
                                style={{
                                  padding: '9px', border: 'none', borderRadius: '8px',
                                  cursor: 'pointer', color: '#dc2626', background: '#fee2e2'
                                }}
                              >
                                {deletingReportId === report.id ? 'Deleting...' : <Trash2 size={17} />}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

          </div>

        )}

        {/* =====================================
            SETTINGS PAGE
        ===================================== */}

        {activePage === 'Settings' && (

          <div className="placeholder-page">

            <Settings size={42} />

            <h2>Settings</h2>

            <p>
              This section will be developed in the next phase.
            </p>

            <button
              onClick={() => setActivePage('Dashboard')}
            >
              Back to Dashboard
            </button>

          </div>

        )}

      </main>

    </div>

  );

}

export default App;
