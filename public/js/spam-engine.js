import {
    collection,
    getDocs,
    addDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
import { db } from "./firebase-config.js";

/**
 * Default seed keywords (from schema.sql) used as fallback if Firestore has no keywords yet.
 */
export const DEFAULT_KEYWORDS = [
    "lottery",
    "winner",
    "jackpot",
    "free money",
    "congratulations",
    "cash prize",
    "million dollars",
    "claim now",
    "urgent"
];

/**
 * Default training samples (from setup_db.sql) used as fallback if Firestore training set is empty.
 */
export const DEFAULT_TRAINING_DATA = [
    { text_content: "Congratulations you have won a lottery", category: "spam" },
    { text_content: "Claim your free money now", category: "spam" },
    { text_content: "You are the lucky winner of a million dollars", category: "spam" },
    { text_content: "Urgent cash prize waiting for you", category: "spam" },
    { text_content: "Click here to claim your jackpot", category: "spam" },
    { text_content: "Make money fast working from home", category: "spam" },
    { text_content: "This is not a scam, you won", category: "spam" },
    { text_content: "Hi there, how are you doing today?", category: "ham" },
    { text_content: "Let's meet for lunch tomorrow", category: "ham" },
    { text_content: "The project deadline has been extended", category: "ham" },
    { text_content: "Can you please review the attached document?", category: "ham" },
    { text_content: "Happy birthday to you", category: "ham" },
    { text_content: "I will call you later this evening", category: "ham" },
    { text_content: "Please find the invoice attached", category: "ham" }
];

/**
 * Unicode-aware tokenizer supporting English, Hindi, Marathi, and numeric tokens.
 */
function tokenize(text) {
    if (!text) return [];
    const normalized = text.toLowerCase().trim();
    try {
        const matches = normalized.match(/[\p{L}\p{M}\p{N}]+/gu);
        return matches || [];
    } catch {
        return normalized.split(/\s+/).filter(Boolean);
    }
}

/**
 * Multinomial Naive Bayes classifier (mirroring SpamMLBrain.java behavior).
 */
export class SpamMLBrain {
    constructor() {
        this.classDocCounts = { spam: 0, ham: 0 };
        this.classWordCounts = { spam: {}, ham: {} };
        this.classTotalWords = { spam: 0, ham: 0 };
        this.vocabulary = new Set();
        this.trainedSampleCount = 0;
    }

    train(samples) {
        this.classDocCounts = { spam: 0, ham: 0 };
        this.classWordCounts = { spam: {}, ham: {} };
        this.classTotalWords = { spam: 0, ham: 0 };
        this.vocabulary = new Set();
        this.trainedSampleCount = 0;

        for (const sample of samples) {
            const cat = sample.category === "spam" ? "spam" : "ham";
            const tokens = tokenize(sample.text_content);
            if (tokens.length === 0) continue;

            this.classDocCounts[cat]++;
            this.trainedSampleCount++;
            for (const token of tokens) {
                this.vocabulary.add(token);
                this.classWordCounts[cat][token] = (this.classWordCounts[cat][token] || 0) + 1;
                this.classTotalWords[cat]++;
            }
        }
    }

    predict(text) {
        const totalDocs = this.classDocCounts.spam + this.classDocCounts.ham;
        if (totalDocs === 0) {
            return { category: "ham", probability: 0.5 };
        }

        const tokens = tokenize(text);
        const vocabSize = Math.max(this.vocabulary.size, 1);

        const logProbs = {};
        for (const cat of ["spam", "ham"]) {
            const prior = (this.classDocCounts[cat] + 1) / (totalDocs + 2);
            let logProb = Math.log(prior);
            const denom = this.classTotalWords[cat] + vocabSize;

            for (const token of tokens) {
                const count = this.classWordCounts[cat][token] || 0;
                logProb += Math.log((count + 1) / denom);
            }
            logProbs[cat] = logProb;
        }

        // Log-sum-exp softmax for calibrated probability
        const maxLog = Math.max(logProbs.spam, logProbs.ham);
        const expSpam = Math.exp(logProbs.spam - maxLog);
        const expHam = Math.exp(logProbs.ham - maxLog);
        const sumExp = expSpam + expHam;

        const probSpam = expSpam / sumExp;
        const probHam = expHam / sumExp;

        if (probSpam >= probHam) {
            return { category: "spam", probability: probSpam };
        }
        return { category: "ham", probability: probHam };
    }
}

export const mlBrain = new SpamMLBrain();
let isModelLoaded = false;

/**
 * Loads ML training samples from Firestore (falling back to defaults) and trains the model.
 */
export async function loadAndTrainModel(force = false) {
    if (isModelLoaded && !force) return mlBrain.trainedSampleCount;

    let samples = [];
    try {
        const snap = await getDocs(collection(db, "ml_training_data"));
        snap.forEach((docSnap) => {
            const data = docSnap.data();
            if (data.text_content && data.category) {
                samples.push({
                    text_content: data.text_content,
                    category: data.category
                });
            }
        });
    } catch (err) {
        console.warn("Could not read ml_training_data from Firestore, using defaults:", err);
    }

    if (samples.length === 0) {
        samples = DEFAULT_TRAINING_DATA;
    }

    mlBrain.train(samples);
    isModelLoaded = true;
    return mlBrain.trainedSampleCount;
}

/**
 * Loads dynamic blocklist keywords from Firestore (falling back to defaults).
 */
export async function fetchSpamKeywords() {
    const keywords = [];
    try {
        const snap = await getDocs(collection(db, "spam_keywords"));
        snap.forEach((docSnap) => {
            const data = docSnap.data();
            if (data.word) {
                keywords.push({ id: docSnap.id, word: String(data.word).toLowerCase() });
            }
        });
    } catch (err) {
        console.warn("Could not read spam_keywords from Firestore, using defaults:", err);
    }

    if (keywords.length === 0) {
        return DEFAULT_KEYWORDS.map((w) => ({ id: w, word: w }));
    }
    return keywords;
}

/**
 * Runs the hybrid ML + Keyword detection engine and writes an audit log to Firestore.
 */
export async function runSpamScan(content, user) {
    await loadAndTrainModel(false);
    const mlPrediction = mlBrain.predict(content);

    let score = 0;
    if (mlPrediction.category === "spam" && mlPrediction.probability > 0.6) {
        score += 2;
    }

    const keywords = await fetchSpamKeywords();
    const lowerContent = content.toLowerCase();
    const matchedWords = [];

    for (const kw of keywords) {
        if (kw.word && lowerContent.includes(kw.word)) {
            score += 1;
            matchedWords.push(kw.word);
        }
    }

    let result;
    let resultImage;
    let colorClass;
    let borderClass;

    if (score >= 2) {
        result = "SPAM DETECTED";
        resultImage = "images/spam.png";
        colorClass = "text-red-500";
        borderClass = "border-red-500/30";
    } else if (score === 1) {
        result = "SUSPICIOUS";
        resultImage = "images/suspicious.png";
        colorClass = "text-yellow-500";
        borderClass = "border-yellow-500/30";
    } else {
        result = "SAFE CONTENT";
        resultImage = "images/safemail.png";
        colorClass = "text-green-500";
        borderClass = "border-green-500/30";
    }

    // Write audit log if signed in
    if (user && content.trim()) {
        try {
            const logEntry = {
                userId: user.uid,
                text_content: content.slice(0, 10000),
                score,
                result,
                scan_date: serverTimestamp()
            };
            if (user.email) {
                logEntry.userEmail = user.email;
            }
            await addDoc(collection(db, "audit_logs"), logEntry);
        } catch (err) {
            console.error("Failed to record audit log:", err);
        }
    }

    return {
        score,
        result,
        resultImage,
        colorClass,
        borderClass,
        matchedWords,
        mlPrediction
    };
}

/**
 * Submits user feedback to the reported_messages collection.
 */
export async function submitMessageReport(content, reportedAs, user) {
    if (!user) throw new Error("Authentication required");
    await addDoc(collection(db, "reported_messages"), {
        text_content: content.slice(0, 10000),
        reported_as: reportedAs === "spam" ? "spam" : "ham",
        status: "pending",
        reportedBy: user.uid,
        createdAt: serverTimestamp()
    });
}
