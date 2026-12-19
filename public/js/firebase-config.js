import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyCei_F1gRQlIAJPRreCa3CkZ3ddkh0VzuQ",
    authDomain: "safeinbox-spam-2026.firebaseapp.com",
    projectId: "safeinbox-spam-2026",
    storageBucket: "safeinbox-spam-2026.firebasestorage.app",
    messagingSenderId: "646792913866",
    appId: "1:646792913866:web:83dd34778a2fb5cfd96533"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

/**
 * Escapes HTML special characters to prevent XSS when rendering untrusted text.
 */
export function escapeHtml(str) {
    if (str == null) return "";
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

/**
 * Shows the full-screen page loader with an optional custom status message.
 */
export function showPageLoader(message) {
    const loader = document.getElementById("page-loader");
    if (!loader) return;
    if (message) {
        const textEl = loader.querySelector(".loader-text");
        if (textEl) textEl.textContent = message;
    }
    loader.classList.remove("loader-hidden");
}

/**
 * Hides the full-screen page loader.
 */
export function hidePageLoader(delayMs = 350) {
    const loader = document.getElementById("page-loader");
    if (!loader) return;
    setTimeout(() => {
        loader.classList.add("loader-hidden");
    }, delayMs);
}

/**
 * Signs out the current user and redirects to login page.
 */
export async function logoutUser() {
    showPageLoader("Signing Out...");
    await signOut(auth);
    window.location.href = "login.html?status=loggedout";
}

/**
 * Ensures user is authenticated (and optionally has 'admin' role) before revealing the page.
 * Returns { user, profile } on success or redirects.
 */
export function requireAuth({ requiredRole = null } = {}) {
    return new Promise((resolve) => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            unsubscribe();
            if (!user) {
                window.location.href = "login.html?error=auth_required";
                return;
            }
            let profile = { username: user.displayName || user.email, email: user.email, role: "user" };
            try {
                const snap = await getDoc(doc(db, "users", user.uid));
                if (snap.exists()) {
                    profile = snap.data();
                }
            } catch (err) {
                console.error("Failed to fetch user profile:", err);
            }

            if (requiredRole === "admin" && profile.role !== "admin") {
                window.location.href = "dashboard.html?error=admin_only";
                return;
            }
            resolve({ user, profile });
        });
    });
}
