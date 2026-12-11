import React, { useState } from "react";
import { User, Camera } from "lucide-react";

function StudentProfile() {
  const studentDno = localStorage.getItem("campus360_student_dno") || "24ucs554";
  const [photo, setPhoto] = useState(
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=240&auto=format&fit=crop&q=80"
  );

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhoto(URL.createObjectURL(file));
    }
  };

  return (
    <div className="st-container">
      {/* Page Header */}
      <div className="st-page-header">
        <div className="st-page-title">
          <div className="st-title-icon">
            <User size={22} />
          </div>
          <h1>My profile</h1>
        </div>
      </div>

      {/* Two-Column Profile Grid */}
      <div className="st-profile-grid">
        {/* Left Avatar Card */}
        <section className="st-card st-profile-left">
          <img src={photo} alt="Arun Kumar" className="st-profile-avatar" />
          <h3 className="st-profile-name">Arun Kumar</h3>

          <label className="st-outline-btn st-upload-label">
            <Camera size={15} />
            <span>Change photo</span>
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              hidden
            />
          </label>
        </section>

        {/* Right Details Card */}
        <section className="st-card st-profile-right">
          <h2>Details</h2>

          <div className="st-details-grid">
            <div className="st-detail-item">
              <span className="st-detail-label">NAME</span>
              <span className="st-detail-value">Arun Kumar</span>
            </div>

            <div className="st-detail-item">
              <span className="st-detail-label">EMAIL</span>
              <span className="st-detail-value">student1@campus360.demo</span>
            </div>

            <div className="st-detail-item">
              <span className="st-detail-label">REGISTRATION NO. / DNO</span>
              <span className="st-detail-value">{studentDno}</span>
            </div>

            <div className="st-detail-item">
              <span className="st-detail-label">DEPARTMENT</span>
              <span className="st-detail-value">Computer Science</span>
            </div>

            <div className="st-detail-item">
              <span className="st-detail-label">PROGRAMME</span>
              <span className="st-detail-value">B.Sc Computer Science</span>
            </div>

            <div className="st-detail-item">
              <span className="st-detail-label">SECTION</span>
              <span className="st-detail-value">A</span>
            </div>

            <div className="st-detail-item">
              <span className="st-detail-label">CURRENT SEMESTER</span>
              <span className="st-detail-value">3</span>
            </div>

            <div className="st-detail-item">
              <span className="st-detail-label">ACADEMIC YEAR</span>
              <span className="st-detail-value">2026-2027</span>
            </div>

            <div className="st-detail-item">
              <span className="st-detail-label">CLASS MENTOR</span>
              <span className="st-detail-value">Dr. Meena R</span>
            </div>

            <div className="st-detail-item">
              <span className="st-detail-label">PHONE</span>
              <span className="st-detail-value">9000000000</span>
            </div>
          </div>

          <div className="st-profile-divider"></div>

          <p className="st-profile-note">
            To change your password, log out and use{" "}
            <strong>Forgot Password</strong> on your login page. A secure
            reset link will be sent to your registered email.
          </p>
        </section>
      </div>
    </div>
  );
}

export default StudentProfile;
