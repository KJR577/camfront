import { useState } from "react";
import { Link, useParams, Navigate, useNavigate } from "react-router-dom";
import {
  GraduationCap,
  Users,
  ShieldCheck,
  Eye,
  EyeOff,
  LockKeyhole,
  ArrowLeft
} from "lucide-react";

const loginDetails = {
  student: {
    title: "Student Login",
    subtitle: "Login to your student account",
    label: "Registration Number / DNO",
    placeholder: "Enter your DNO",
    icon: GraduationCap
  },
  staff: {
    title: "Staff Login",
    subtitle: "Login to your staff account",
    label: "Staff ID",
    placeholder: "Enter your Staff ID",
    icon: Users
  },
  admin: {
    title: "Admin Login",
    subtitle: "Login to your administrator account",
    label: "Admin ID",
    placeholder: "Enter your Admin ID",
    icon: ShieldCheck
  }
};

function LoginForm({ role, details }) {
  const navigate = useNavigate();

  const [userId, setUserId] = useState(role === "student" ? "24ucs554" : "");
  const [password, setPassword] = useState(role === "student" ? "kenvin577" : "");
  const [showPassword, setShowPassword] = useState(false);

  const Icon = details.icon;

  const handleLogin = (e) => {
    e.preventDefault();

    if (role === "student") {
      if (userId.trim().toLowerCase() === "24ucs554" && password === "kenvin577") {
        localStorage.setItem("campus360_student_dno", "24ucs554");
        navigate("/student");
      } else {
        alert("Invalid Student DNO or Password. Use 24ucs554 / kenvin577.");
      }
      return;
    }

    alert("Frontend demonstration only. Backend authentication is not connected.");
  };

  return (
    <div className="login-page">
      <div className="login-wrapper">
        <Link to="/" className="back-link">
          <ArrowLeft size={18} />
          Back to Home
        </Link>

        <div className="login-card">
          <Link to="/" className="login-brand">
            <GraduationCap size={35} />
            <span>Campus<span>360</span></span>
          </Link>

          <div className="login-icon">
            <Icon size={32} />
          </div>

          <h1>{details.title}</h1>
          <p className="login-subtitle">{details.subtitle}</p>
          <div className="login-divider"></div>

          <form onSubmit={handleLogin}>
            <div className="input-group">
              <label htmlFor="userId">{details.label}</label>
              <input
                id="userId"
                type="text"
                placeholder={details.placeholder}
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                required
              />
            </div>

            <div className="input-group">
              <label htmlFor="password">Password</label>
              <div className="password-field">
                <LockKeyhole size={18} />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="eye-button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            <div className="forgot-password">
              <a href="#forgot-password">Forgot Password?</a>
            </div>

            <button type="submit" className="login-btn">
              Login
              <ArrowLeft className="login-arrow" size={18} />
            </button>
          </form>

          <div className="secure-text">
            <LockKeyhole size={14} />
            Secure Login
          </div>
        </div>

        <p className="login-footer">© {new Date().getFullYear()} Campus360</p>
      </div>
    </div>
  );
}

function Login() {
  const { role } = useParams();
  const details = loginDetails[role];

  if (!details) {
    return <Navigate to="/" replace />;
  }

  return <LoginForm key={role} role={role} details={details} />;
}

export default Login;