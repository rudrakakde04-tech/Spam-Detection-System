# Trilingual Spam Detection System (SafeInbox)

A cloud-native, web-based **Spam Detection System** designed to analyze message content for spam and phishing patterns across **English**, **Hindi (Devanagari)**, and **Marathi**. Hosted on **Firebase** (`https://safeinbox-spam-2026.web.app`), it pairs a client-side **Multinomial Naive Bayes ML Brain** with a dynamic **Cloud Firestore** keyword blocklist, audit analytics, and a crowdsourced review queue.

## 🚀 Features

- **Trilingual Hybrid Detection:** Combines a Unicode-aware Naive Bayes ML classifier (`public/js/spam-engine.js`) with dynamic "Red Flag" keyword matching across English, Hindi, and Marathi.
- **Role-Based Authentication:** Powered by **Firebase Authentication** (Email/Password + password reset) and **Cloud Firestore Security Rules** (`firestore.rules`) enforcing strict `user` vs. `admin` access boundaries.
- **User Workspace (`dashboard.html`):** Real-time message scanning (`SPAM DETECTED`, `SUSPICIOUS`, `SAFE CONTENT`), confidence score breakdown, matched keyword highlights, and feedback reporting (false positive / missed spam).
- **Admin Intelligence Panel (`admin-dashboard.html`):**
  - **Detection Engine:** Add/delete dynamic blocklist keywords (with Firestore-safe Base64url IDs and deduplication) and seed defaults.
  - **User Management:** View registered users and promote/demote roles.
  - **ML Training:** Add labeled `spam`/`ham` training samples and retrain the in-memory Naive Bayes model live.
  - **Analytics:** Live scan metrics and Chart.js doughnut visualization from `audit_logs`.
  - **Review Queue:** Atomically approve (`writeBatch`) or reject user-submitted feedback reports into `ml_training_data`.

## 🛠 Tech Stack

- **Frontend:** HTML5, Tailwind CSS (CDN), Custom Glassmorphism CSS (`public/css/style.css`), Chart.js, Native ES Modules
- **Machine Learning:** Client-side Multinomial Naive Bayes classifier (`SpamMLBrain` in `public/js/spam-engine.js`)
- **Backend & Hosting:** Firebase Hosting, Firebase Authentication, Cloud Firestore, Firestore Security Rules

## ⚙️ Firebase Setup & Deployment

1. Clone the repository:
   ```bash
   git clone https://github.com/rudrakakde04-tech/Spam-Detection-System.git
   cd Spam-Detection-System
   ```
2. Install/sign in to Firebase CLI and select your project in `.firebaserc`:
   ```bash
   firebase login
   firebase use <your-firebase-project-id>
   ```
3. Deploy Firestore rules/indexes, Auth config, and Hosting:
   ```bash
   firebase deploy --only firestore,auth,hosting
   ```
4. **GitHub Auto-Deploy (CI/CD):**
   - `.github/workflows/firebase-hosting-merge.yml` automatically deploys `public/` to `https://safeinbox-spam-2026.web.app` on every push to `main`.
   - `.github/workflows/firebase-hosting-pull-request.yml` creates a temporary preview URL on pull requests.
   - Add `FIREBASE_SERVICE_ACCOUNT_SAFEINBOX_SPAM_2026` under **GitHub Repository Settings → Secrets and variables → Actions**.
5. Bootstrap your initial admin user:
   - Register via `/register.html`.
   - In Firebase Console → Cloud Firestore → `users/{uid}`, update `role` from `"user"` to `"admin"`.
   - Sign in at `/login.html` as **System Administrator** and click **Seed Default Keywords & ML Samples** in the Detection Engine tab.

---
© 2026 Spam Detection System | Rudra Kakde
