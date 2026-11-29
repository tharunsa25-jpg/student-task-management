import { useState, useEffect } from 'react';
import { FileDown } from 'lucide-react';
import api from '../services/api';

const ReportsPage = () => {
  const [students, setStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState('');
  const [period, setPeriod] = useState('all');

  useEffect(() => {
    api.get('/students').then((res) => {
      const list = res.data.students || [];
      setStudents(list);
      if (list.length > 0) setSelectedStudent(list[0].id);
    });
  }, []);

  const triggerDownload = async (url, filename) => {
    const res = await api.get(url, { responseType: 'blob' });
    const blobUrl = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = blobUrl;
    a.setAttribute('download', filename);
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div>
      <div style={{ marginBottom: '20px' }}>
        <h2 style={{ fontSize: '1.35rem', fontWeight: 800 }}>Academic Report Generator</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
          Export live MongoDB student and class performance reports in PDF or CSV format
        </p>
      </div>

      <div className="card" style={{ marginBottom: '20px' }}>
        <div className="form-group" style={{ maxWidth: '280px', marginBottom: 0 }}>
          <label className="form-label">Report Timeframe</label>
          <select className="form-select" value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option value="all">All Time</option>
            <option value="weekly">Weekly (Last 7 Days)</option>
            <option value="monthly">Monthly (Last 30 Days)</option>
          </select>
        </div>
      </div>

      <div className="charts-grid">
        <div className="card">
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '10px' }}>Complete Class Report</h3>
          <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
            Includes all registered students, completion percentages, overdue counts, and performance scores.
          </p>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => triggerDownload(`/reports/class?format=pdf&period=${period}`, `class-report-${period}.pdf`)}
            >
              <FileDown size={16} /> Download PDF
            </button>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => triggerDownload(`/reports/class?format=csv&period=${period}`, `class-report-${period}.csv`)}
            >
              <FileDown size={16} /> Download CSV
            </button>
          </div>
        </div>

        <div className="card">
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '10px' }}>Individual Student Report</h3>
          <div className="form-group">
            <label className="form-label">Select Student</label>
            <select
              className="form-select"
              value={selectedStudent}
              onChange={(e) => setSelectedStudent(e.target.value)}
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.studentId || s.email})
                </option>
              ))}
            </select>
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              className="btn btn-primary btn-sm"
              disabled={!selectedStudent}
              onClick={() =>
                triggerDownload(
                  `/reports/student/${selectedStudent}?format=pdf&period=${period}`,
                  `student-report-${selectedStudent}.pdf`
                )
              }
            >
              <FileDown size={16} /> Download PDF
            </button>
            <button
              className="btn btn-secondary btn-sm"
              disabled={!selectedStudent}
              onClick={() =>
                triggerDownload(
                  `/reports/student/${selectedStudent}?format=csv&period=${period}`,
                  `student-report-${selectedStudent}.csv`
                )
              }
            >
              <FileDown size={16} /> Download CSV
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportsPage;
