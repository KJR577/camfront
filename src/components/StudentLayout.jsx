import React, { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  ChevronRight,
  Bell,
  GraduationCap,
  LayoutGrid,
  CalendarCheck2,
  ClipboardCheck,
  Award,
  AlertCircle,
  BookOpen,
  FilePlus2,
  History,
  User,
  LogOut,
  X
} from "lucide-react";
import "../styles/student.css";

const navItems = [
  { label: "Dashboard", path: "/student", icon: LayoutGrid, end: true },
  { label: "Attendance", path: "/student/attendance", icon: CalendarCheck2 },
  { label: "Result", path: "/student/result", icon: ClipboardCheck },
  { label: "Result History", path: "/student/result-history", icon: Award },
  { label: "Arrear Management", path: "/student/arrears", icon: AlertCircle },
  { label: "Study Materials", path: "/student/materials", icon: BookOpen },
  { label: "Leave Request", path: "/student/leave-request", icon: FilePlus2 },
  { label: "Leave History", path: "/student/leave-history", icon: History },
  { label: "Updates", path: "/student/updates", icon: Bell, badge: 1 }
];

function StudentLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("campus360_student_dno");
    navigate("/login/student");
  };

  return (
    <div className="st-shell">
      {/* Top Navigation Bar */}
      <header className="st-topbar">
        <div className="st-topbar-left">
          <button
            type="button"
            className="st-menu-btn"
            onClick={() => setSidebarOpen(true)}
          >
            <ChevronRight size={15} />
            <span>Menu</span>
          </button>

          <div className="st-college-info">
            <span className="st-college-name">Campus360 Demo College</span>
            <span className="st-college-role">Student</span>
          </div>
        </div>

        <div className="st-topbar-right">
          <button
            type="button"
            className="st-notif-btn"
            onClick={() => navigate("/student")}
            aria-label="Notifications"
          >
            <Bell size={19} />
            <span className="st-notif-dot">1</span>
          </button>

          <div
            className="st-user-chip"
            onClick={() => navigate("/student/profile")}
          >
            <img
              src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80"
              alt="Arun Kumar"
              className="st-avatar-sm"
            />
            <span className="st-user-name">Arun Kumar</span>
          </div>
        </div>
      </header>

      {/* Backdrop Overlay */}
      {sidebarOpen && (
        <div
          className="st-backdrop"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Slide-out Navigation Sidebar */}
      <aside className={`st-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="st-sidebar-header">
          <div className="st-sidebar-brand">
            <GraduationCap size={26} className="st-brand-icon" />
            <span>
              Campus<span className="st-brand-accent">360</span>
            </span>
          </div>
          <button
            type="button"
            className="st-sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <div className="st-sidebar-section-label">STUDENT</div>

        <nav className="st-sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `st-nav-item ${isActive ? "active" : ""}`
                }
              >
                <Icon size={18} />
                <span className="st-nav-label">{item.label}</span>
                {item.badge && (
                  <span className="st-nav-badge">{item.badge}</span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="st-sidebar-footer">
          <NavLink
            to="/student/profile"
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `st-nav-item ${isActive ? "active" : ""}`
            }
          >
            <User size={18} />
            <span className="st-nav-label">My profile</span>
          </NavLink>

          <button
            type="button"
            className="st-nav-item st-logout-btn"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            <span className="st-nav-label">Log out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="st-main">
        <Outlet />
      </main>
    </div>
  );
}

export default StudentLayout;