const DB_NAME = 'DataMindReportsDB';
const DB_VERSION = 1;
const STORE_NAME = 'reports';

// Open or create the IndexedDB database
const openReportDatabase = () => {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('IndexedDB is not supported by this browser.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, {
          keyPath: 'id'
        });

        store.createIndex('generatedAt', 'generatedAt', {
          unique: false
        });

        store.createIndex('datasetId', 'datasetId', {
          unique: false
        });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(request.error || new Error('Unable to open report database.'));
    };
  });
};

// Save a generated PDF report
export const saveReport = async (report) => {
  const db = await openReportDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');

    transaction.objectStore(STORE_NAME).put(report);

    transaction.oncomplete = () => {
      db.close();
      resolve(true);
    };

    transaction.onerror = () => {
      const error = transaction.error;
      db.close();
      reject(error || new Error('Unable to save report.'));
    };

    transaction.onabort = () => {
      const error = transaction.error;
      db.close();
      reject(error || new Error('Report saving was cancelled.'));
    };
  });
};

// Retrieve all saved reports
export const getReports = async () => {
  const db = await openReportDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const request = transaction.objectStore(STORE_NAME).getAll();

    request.onsuccess = () => {
      const reports = request.result || [];

      reports.sort(
        (a, b) =>
          new Date(b.generatedAt).getTime() -
          new Date(a.generatedAt).getTime()
      );

      resolve(
        reports.map(({ pdfBlob, ...metadata }) => metadata)
      );
    };

    request.onerror = () => {
      reject(request.error || new Error('Unable to retrieve reports.'));
    };

    transaction.oncomplete = () => {
      db.close();
    };

    transaction.onerror = () => {
      db.close();
    };
  });
};

// Retrieve a particular PDF report
export const getReportById = async (reportId) => {
  const db = await openReportDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');

    const request = transaction
      .objectStore(STORE_NAME)
      .get(reportId);

    request.onsuccess = () => {
      resolve(request.result || null);
    };

    request.onerror = () => {
      reject(request.error || new Error('Unable to retrieve PDF report.'));
    };

    transaction.oncomplete = () => {
      db.close();
    };

    transaction.onerror = () => {
      db.close();
    };
  });
};

// Delete a saved PDF report
export const deleteReport = async (reportId) => {
  const db = await openReportDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');

    transaction.objectStore(STORE_NAME).delete(reportId);

    transaction.oncomplete = () => {
      db.close();
      resolve(true);
    };

    transaction.onerror = () => {
      const error = transaction.error;
      db.close();
      reject(error || new Error('Unable to delete report.'));
    };

    transaction.onabort = () => {
      const error = transaction.error;
      db.close();
      reject(error || new Error('Report deletion was cancelled.'));
    };
  });
};