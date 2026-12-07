
import React from "react";
import { Link } from "react-router-dom";
import {
  GraduationCap,
  Users,
  ShieldCheck,
  ArrowRight,
  BookOpen
} from "lucide-react";

const roles = [
  {
    name: "Student",
    path: "/login/student",
    description: "Access attendance, academic results and student services.",
    icon: GraduationCap
  },
  {
    name: "Staff",
    path: "/login/staff",
    description: "Manage attendance, study materials and academic activities.",
    icon: Users
  },
  {
    name: "Admin",
    path: "/login/admin",
    description: "Manage college administration and monitor performance.",
    icon: ShieldCheck
  }
];

function Landing() {
  return (
    <div className="landing">

      <nav className="navbar">
        <Link to="/" className="brand">
          <GraduationCap size={35} />
          <span>Campus<span className="brand-blue">360</span></span>
        </Link>

        <span className="nav-text">
          COLLEGE MANAGEMENT SYSTEM
        </span>
      </nav>

      <section className="hero">

        <div className="hero-icon">
          <BookOpen size={35} />
        </div>

        <p className="welcome">WELCOME TO CAMPUS360</p>

        <h1>
          Smart Campus.<br />
          <span>Better Future.</span>
        </h1>

        <p className="hero-description">
          A smarter way to manage academic activities,
          attendance and college administration.
        </p>

        <h2 className="select-title">
          Select Your Login
        </h2>

        <div className="role-container">

          {roles.map((role) => {
            const Icon = role.icon;

            return (
              <Link
                to={role.path}
                className="role-card"
                key={role.name}
              >
                <div className="role-icon">
                  <Icon size={32} />
                </div>

                <h3>{role.name}</h3>

                <p>{role.description}</p>

                <div className="role-link">
                  Continue to Login
                  <ArrowRight size={18} />
                </div>
              </Link>
            );
          })}

        </div>

      </section>

      <footer className="footer">
        © {new Date().getFullYear()} Campus360. All Rights Reserved.
      </footer>

    </div>
  );
}

export default Landing;
