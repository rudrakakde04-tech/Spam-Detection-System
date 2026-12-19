# Trilingual Spam Detection System (SafeInbox)

**Live Demo:** [https://safeinbox-spam-2026.web.app/](https://safeinbox-spam-2026.web.app/)

A cloud-native, web-based **Spam Detection System** designed to analyze message content for spam and phishing patterns across **English**, **Hindi (Devanagari)**, and **Marathi**. Hosted on **Firebase**, it pairs a client-side **Multinomial Naive Bayes ML Brain** with a dynamic **Cloud Firestore** keyword blocklist, audit analytics, and a crowdsourced review queue.

## 🚀 Features

- **Trilingual Hybrid Detection:** Combines a Unicode-aware Naive Bayes ML classifier (`public/js/spam-engine.js`) with dynamic "Red Flag" keyword matching across English, Hindi, and Marathi.
- **Role-Based Authentication:** Powered by **Firebase Authentication** (Email/Password + password reset) and **Cloud Firestore Security Rules** (`firestore.rules`) enforcing strict user vs. admin access boundaries.
- **User Workspace (`dashboard.html`):** Real-time message scanning (`SPAM DETECTED`, `SUSPICIOUS`, `SAFE CONTENT`), confidence score breakdown, matched keyword highlights, and feedback reporting (false positive / missed spam).
- **Admin Intelligence Panel (`admin-dashboard.html`):**
  - **Detection Engine:** Add/delete dynamic blocklist keywords (with Firestore-safe Base64url IDs and deduplication) and seed defaults.
  - **User Management:** View registered users and promote/demote roles.
  - **ML Training:** Add labeled spam / ham training samples and retrain the in-memory Naive Bayes model live.
  - **Analytics:** Live scan metrics and Chart.js doughnut visualization from `audit_logs`.
  - **Review Queue:** Atomically approve (`writeBatch`) or reject user-submitted feedback reports into `ml_training_data`.

## 🛠 Tech Stack

- **Frontend:** HTML5, Tailwind CSS (CDN), Custom Glassmorphism CSS (`public/css/style.css`), Chart.js, Native ES Modules
- **Machine Learning:** Client-side Multinomial Naive Bayes classifier (`SpamMLBrain` in `public/js/spam-engine.js`)
- **Backend & Hosting:** Firebase Hosting, Firebase Authentication, Cloud Firestore, Firestore Security Rules
- **Build & CI/CD:** Node.js / npm (`package.json`, `scripts/`), GitHub Actions

## 📂 Project Structure

```text
Spam-Detection-System/
├── .github/workflows/       # GitHub Actions CI/CD for Firebase Hosting
├── public/                  # Static frontend assets, HTML pages, CSS, and JS
├── scripts/                 # Build and deployment helper scripts
├── .firebaserc              # Firebase project alias configuration
├── firebase.json            # Firebase Hosting, Firestore, and Auth config
├── firestore.indexes.json   # Firestore composite index definitions
├── firestore.rules          # Cloud Firestore role-based security rules
├── package.json             # npm scripts and project dependencies
└── package-lock.json        # Locked dependency versions
