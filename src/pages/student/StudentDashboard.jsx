import React, { useState } from "react";
import {
  BookOpen,
  Award,
  AlertTriangle,
  FileText,
  Calendar,
  Newspaper,
  Bell,
  ClipboardList
} from "lucide-react";

const courses = [
  { id: 1, name: "Data Communication", code: "CS301", credits: 4 },
  { id: 2, name: "Object Oriented Programming", code: "CS302", credits: 4 },
  { id: 3, name: "Software Engineering", code: "CS303", credits: 3 },
  { id: 4, name: "Numerical Methods", code: "MA301", credits: 3 },
  { id: 5, name: "Web Technology", code: "CS304", credits: 3 }
];

function StudentDashboard() {
  const [activeTab, setActiveTab] = useState("events");
  const studentDno = localStorage.getItem("campus360_student_dno") || "24ucs554";

  return (
    <div className="st-container">
      {/* Blue Hero Banner */}
      <section className="st-hero-banner">
        <p className="st-hero-welcome">Welcome back</p>
        <div className="st-hero-title-row">
          <h1>Arun Kumar</h1>
          <span className="st-sem-pill">Semester 3</span>
        </div>

        <div className="st-hero-meta-grid">
          <div className="st-meta-item">
            <span className="st-meta-label">REGISTRATION NO. / DNO</span>
            <span className="st-meta-value">{studentDno}</span>
          </div>
          <div className="st-meta-item">
            <span className="st-meta-label">DEPARTMENT</span>
            <span className="st-meta-value">Computer Science</span>
          </div>
          <div className="st-meta-item">
            <span className="st-meta-label">PROGRAMME</span>
            <span className="st-meta-value">B.Sc Computer Science</span>
          </div>
          <div className="st-meta-item">
            <span className="st-meta-label">SECTION</span>
            <span className="st-meta-value">A</span>
          </div>
          <div className="st-meta-item">
            <span className="st-meta-label">ACADEMIC YEAR</span>
            <span className="st-meta-value">2026-2027</span>
          </div>
          <div className="st-meta-item">
            <span className="st-meta-label">CLASS MENTOR</span>
            <span className="st-meta-value">Dr. Meena R</span>
          </div>
        </div>
      </section>

      {/* Semester 3 Courses Card */}
      <section className="st-card">
        <div className="st-card-header">
          <BookOpen size={18} className="st-icon-blue" />
          <h2>Semester 3 Courses</h2>
        </div>

        <div className="st-table-wrap">
          <table className="st-table">
            <thead>
              <tr>
                <th>#</th>
                <th>COURSE NAME</th>
                <th>COURSE CODE</th>
                <th>CREDITS</th>
              </tr>
            </thead>
            <tbody>
              {courses.map((c) => (
                <tr key={c.id}>
                  <td className="st-muted">{c.id}</td>
                  <td className="st-bold">{c.name}</td>
                  <td className="st-muted">{c.code}</td>
                  <td className="st-muted">{c.credits}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 6 KPI Stat Cards */}
      <section className="st-kpi-grid">
        <div className="st-kpi-card">
          <div className="st-kpi-icon blue">
            <Award size={20} />
          </div>
          <div>
            <p className="st-kpi-label">Previous Semester SGPA (Sem 2)</p>
            <h3 className="st-kpi-value">8.44</h3>
          </div>
        </div>

        <div className="st-kpi-card">
          <div className="st-kpi-icon green">
            <Award size={20} />
          </div>
          <div>
            <p className="st-kpi-label">Overall CGPA</p>
            <h3 className="st-kpi-value">8.43</h3>
            <span className="st-kpi-sub">From your saved semester results</span>
          </div>
        </div>

        <div className="st-kpi-card">
          <div className="st-kpi-icon red">
            <AlertTriangle size={20} />
          </div>
          <div>
            <p className="st-kpi-label">Total Pending Arrears</p>
            <h3 className="st-kpi-value">0</h3>
          </div>
        </div>

        <div className="st-kpi-card">
          <div className="st-kpi-icon amber">
            <FileText size={20} />
          </div>
          <div>
            <p className="st-kpi-label">CIA Arrears</p>
            <h3 className="st-kpi-value">0</h3>
          </div>
        </div>

        <div className="st-kpi-card">
          <div className="st-kpi-icon amber">
            <FileText size={20} />
          </div>
          <div>
            <p className="st-kpi-label">SEM Arrears</p>
            <h3 className="st-kpi-value">0</h3>
          </div>
        </div>

        <div className="st-kpi-card">
          <div className="st-kpi-icon blue">
            <Calendar size={20} />
          </div>
          <div>
            <p className="st-kpi-label">Leave Days (Current Semester)</p>
            <h3 className="st-kpi-value">2</h3>
            <span className="st-kpi-sub">Approved leave only</span>
          </div>
        </div>
      </section>

      {/* Campus Updates Tabs Card */}
      <section className="st-card">
        <div className="st-updates-header">
          <h2>Campus Updates</h2>

          <div className="st-tabs">
            <button
              type="button"
              className={`st-tab ${activeTab === "events" ? "active" : ""}`}
              onClick={() => setActiveTab("events")}
            >
              <Calendar size={14} />
              <span>Upcoming Events</span>
              <span className="st-tab-pill">2</span>
            </button>

            <button
              type="button"
              className={`st-tab ${activeTab === "news" ? "active" : ""}`}
              onClick={() => setActiveTab("news")}
            >
              <Newspaper size={14} />
              <span>Latest News</span>
            </button>

            <button
              type="button"
              className={`st-tab ${activeTab === "notifications" ? "active" : ""}`}
              onClick={() => setActiveTab("notifications")}
            >
              <Bell size={14} />
              <span>Recent Notifications</span>
              <span className="st-tab-pill">1</span>
            </button>

            <button
              type="button"
              className={`st-tab ${activeTab === "leaves" ? "active" : ""}`}
              onClick={() => setActiveTab("leaves")}
            >
              <ClipboardList size={14} />
              <span>Leave Requests</span>
            </button>
          </div>
        </div>

        {activeTab === "events" && (
          <div className="st-events-grid">
            <div className="st-event-box">
              <div className="st-event-icon">
                <Calendar size={18} />
              </div>
              <div>
                <h4>Annual Tech Symposium</h4>
                <p className="st-event-date">18 Dec 2026 · Main Auditorium</p>
                <p className="st-event-desc">
                  Paper presentations, project expo and a coding contest.
                </p>
              </div>
            </div>

            <div className="st-event-box">
              <div className="st-event-icon">
                <Calendar size={18} />
              </div>
              <div>
                <h4>Industry Visit</h4>
                <p className="st-event-date">22 Dec 2026 · Off campus</p>
                <p className="st-event-desc">Visit to a software company.</p>
              </div>
            </div>
          </div>
        )}

        {activeTab === "news" && (
          <div className="st-empty-tab">
            No latest news announcements for Semester 3.
          </div>
        )}

        {activeTab === "notifications" && (
          <div className="st-notif-list">
            <div className="st-notif-row">
              <div className="st-notif-left">
                <span className="st-blue-dot"></span>
                <div>
                  <div className="st-notif-title">
                    Attendance correction approved{" "}
                    <span className="st-new-badge">New</span>
                  </div>
                  <p className="st-muted-sm">
                    Your correction request for Object Oriented Programming (Hour 2) was approved.
                  </p>
                </div>
              </div>
              <span className="st-muted-sm">07 Dec, 03:49 pm</span>
            </div>

            <div className="st-notif-row">
              <div className="st-notif-left">
                <span className="st-gray-dot"></span>
                <div>
                  <div className="st-notif-title">Enter your semester marks</div>
                  <p className="st-muted-sm">
                    Please open the Result page, enter your CIA and SEM marks and calculate your SGPA and CGPA.
                  </p>
                </div>
              </div>
              <span className="st-muted-sm">02 Dec, 09:00 am</span>
            </div>
          </div>
        )}

        {activeTab === "leaves" && (
          <div className="st-table-wrap">
            <table className="st-table">
              <thead>
                <tr>
                  <th>REASON</th>
                  <th>DATES</th>
                  <th>DAYS</th>
                  <th>STATUS</th>
                  <th>MENTOR RESPONSE</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="st-bold">Medical Leave</td>
                  <td className="st-muted">23 Nov 2026 – 24 Nov 2026</td>
                  <td className="st-muted">2</td>
                  <td>
                    <span className="st-badge-green">Approved</span>
                  </td>
                  <td className="st-muted">Approved. Get well soon.</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default StudentDashboard;