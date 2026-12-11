import React, { useState } from "react";
import {
  CalendarCheck2,
  Download,
  Search,
  FileEdit,
  X,
  FileText,
  Send
} from "lucide-react";

const subjectSummary = [
  { code: "CS301", name: "Data Communication", hours: 10, present: 8, absent: 0, od: 1, pct: "90%" },
  { code: "CS302", name: "Object Oriented Programming", hours: 10, present: 9, absent: 0, od: 1, pct: "100%" },
  { code: "CS303", name: "Software Engineering", hours: 10, present: 8, absent: 1, od: 1, pct: "90%" },
  { code: "MA301", name: "Numerical Methods", hours: 10, present: 8, absent: 1, od: 1, pct: "90%" }
];

const historyRecords = [
  { id: 1, date: "01 Dec 2026", subject: "Numerical Methods", code: "MA301", hour: 4, status: "Present" },
  { id: 2, date: "01 Dec 2026", subject: "Software Engineering", code: "CS303", hour: 3, status: "Present" },
  { id: 3, date: "01 Dec 2026", subject: "Object Oriented Programming", code: "CS302", hour: 2, status: "Present", corrected: true },
  { id: 4, date: "01 Dec 2026", subject: "Data Communication", code: "CS301", hour: 1, status: "Present" },
  { id: 5, date: "30 Nov 2026", subject: "Numerical Methods", code: "MA301", hour: 4, status: "Present" },
  { id: 6, date: "30 Nov 2026", subject: "Software Engineering", code: "CS303", hour: 3, status: "Absent" },
  { id: 7, date: "30 Nov 2026", subject: "Object Oriented Programming", code: "CS302", hour: 2, status: "Present" },
  { id: 8, date: "30 Nov 2026", subject: "Data Communication", code: "CS301", hour: 1, status: "Present" }
];

function StudentAttendance() {
  const [semester, setSemester] = useState("Semester 3");
  const [historyTab, setHistoryTab] = useState("Daily");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [modalRecord, setModalRecord] = useState(null);
  const [reason, setReason] = useState("");

  const filteredRecords = historyRecords.filter((r) => {
    const matchesSearch =
      r.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.date.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  const handleSubmitCorrection = (e) => {
    e.preventDefault();
    alert("Attendance correction letter submitted to class mentor!");
    setModalRecord(null);
    setReason("");
  };

  return (
    <div className="st-container">
      {/* Top Page Header */}
      <div className="st-page-header">
        <div className="st-page-title">
          <div className="st-title-icon">
            <CalendarCheck2 size={22} />
          </div>
          <div>
            <h1>Attendance</h1>
            <p>{semester}</p>
          </div>
        </div>

        <div className="st-page-actions">
          <select
            className="st-select"
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
          >
            <option>Semester 3</option>
            <option>Semester 2</option>
            <option>Semester 1</option>
          </select>

          <button
            type="button"
            className="st-primary-btn"
            onClick={() => alert("Downloading Attendance Report PDF...")}
          >
            <Download size={16} />
            <span>Download Attendance Report</span>
          </button>
        </div>
      </div>

      {/* Overview Card: Ring + 4 Stat Boxes */}
      <section className="st-card st-att-overview">
        <div className="st-ring-box">
          <svg className="st-ring-svg" viewBox="0 0 140 140">
            <circle className="st-ring-bg" cx="70" cy="70" r="56" />
            <circle
              className="st-ring-fill"
              cx="70"
              cy="70"
              r="56"
              strokeDasharray="351.8"
              strokeDashoffset={351.8 * (1 - 0.925)}
            />
          </svg>
          <div className="st-ring-center">
            <span className="st-ring-pct">92.5%</span>
            <span className="st-ring-sub">Attendance</span>
          </div>
          <p className="st-ring-req">Minimum required: 75%</p>
        </div>

        <div className="st-att-stats-grid">
          <div className="st-att-stat">
            <span className="st-att-stat-label">Present Hours</span>
            <h3 className="st-att-stat-num green">33</h3>
            <span className="st-att-stat-sub">of 40 hours</span>
          </div>

          <div className="st-att-stat">
            <span className="st-att-stat-label">Absent Hours</span>
            <h3 className="st-att-stat-num red">2</h3>
            <span className="st-att-stat-sub">of 40 hours</span>
          </div>

          <div className="st-att-stat">
            <span className="st-att-stat-label">OD Hours</span>
            <h3 className="st-att-stat-num amber">4</h3>
            <span className="st-att-stat-sub">of 40 hours</span>
          </div>

          <div className="st-att-stat">
            <span className="st-att-stat-label">Approved Leave Hours</span>
            <h3 className="st-att-stat-num blue">1</h3>
            <span className="st-att-stat-sub">of 40 hours</span>
          </div>
        </div>
      </section>

      {/* Subject-wise Attendance Table */}
      <section className="st-card">
        <div className="st-card-header">
          <h2>Subject-wise attendance</h2>
        </div>

        <div className="st-table-wrap">
          <table className="st-table">
            <thead>
              <tr>
                <th>SUBJECT</th>
                <th>HOURS</th>
                <th>PRESENT</th>
                <th>ABSENT</th>
                <th>OD</th>
                <th>%</th>
              </tr>
            </thead>
            <tbody>
              {subjectSummary.map((s) => (
                <tr key={s.code}>
                  <td className="st-bold">
                    {s.code} {s.name}
                  </td>
                  <td>{s.hours}</td>
                  <td>{s.present}</td>
                  <td>{s.absent}</td>
                  <td>{s.od}</td>
                  <td>
                    <span className="st-badge-green">{s.pct}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Attendance History Table */}
      <section className="st-card">
        <div className="st-updates-header">
          <h2>Attendance history</h2>

          <div className="st-tabs">
            {["Daily", "Subject-wise", "Monthly", "Semester-wise"].map((tab) => (
              <button
                key={tab}
                type="button"
                className={`st-tab ${historyTab === tab ? "active" : ""}`}
                onClick={() => setHistoryTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {historyTab === "Daily" && (
          <div className="st-date-row">
            <input
              type="date"
              className="st-date-input"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
            <span className="st-muted-sm">40 record(s)</span>
          </div>
        )}

        <div className="st-search-box">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search this table"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="st-table-wrap">
          <table className="st-table">
            <thead>
              <tr>
                <th>DATE</th>
                <th>SUBJECT</th>
                <th>COURSE CODE</th>
                <th>HOUR</th>
                <th>STATUS</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.map((rec) => (
                <tr key={rec.id}>
                  <td className="st-muted">{rec.date}</td>
                  <td className="st-bold">{rec.subject}</td>
                  <td className="st-muted">{rec.code}</td>
                  <td>{rec.hour}</td>
                  <td>
                    {rec.status === "Present" ? (
                      <div className="st-status-group">
                        <span className="st-badge-green">Present</span>
                        {rec.corrected && (
                          <span className="st-badge-blue">Corrected</span>
                        )}
                      </div>
                    ) : (
                      <span className="st-badge-red">Absent</span>
                    )}
                  </td>
                  <td className="st-right">
                    {rec.status === "Absent" && (
                      <button
                        type="button"
                        className="st-outline-btn"
                        onClick={() => setModalRecord(rec)}
                      >
                        <FileEdit size={14} />
                        <span>Request correction</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Attendance Correction Letter Modal */}
      {modalRecord && (
        <div className="st-modal-overlay">
          <div className="st-modal">
            <div className="st-modal-header">
              <h3>Attendance correction letter</h3>
              <button
                type="button"
                className="st-modal-close"
                onClick={() => setModalRecord(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="st-modal-banner">
              Marked absent on <strong>{modalRecord.date}</strong> ·{" "}
              {modalRecord.subject} · hour {modalRecord.hour}
            </div>

            <form onSubmit={handleSubmitCorrection}>
              <label className="st-modal-label">Reason for correction</label>
              <textarea
                className="st-modal-textarea"
                rows={4}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required
              />
              <p className="st-modal-hint">
                Explain why this absence is incorrect
              </p>

              <p className="st-modal-note">
                Generating or submitting this letter does not change your
                attendance. Your class mentor must approve the request first.
              </p>

              <div className="st-modal-actions">
                <button
                  type="button"
                  className="st-outline-btn"
                  onClick={() => alert("Generating Letter PDF...")}
                >
                  <FileText size={15} />
                  <span>Generate Letter PDF</span>
                </button>

                <button type="submit" className="st-primary-btn">
                  <Send size={15} />
                  <span>Submit to class mentor</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default StudentAttendance;