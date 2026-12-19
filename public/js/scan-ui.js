import { escapeHtml } from "./firebase-config.js";
import { submitMessageReport } from "./spam-engine.js";

/**
 * Renders the Security Audit Result card into containerEl and wires up
 * New Audit + Report False Positive / Report Missed Spam actions.
 */
export function renderScanResult(containerEl, scanData, originalText, user, onNewAudit) {
    const { score, result, resultImage, colorClass, borderClass, matchedWords, mlPrediction } = scanData;
    const catColor = mlPrediction.category === "spam" ? "text-red-400" : "text-green-400";
    const confidencePct = (mlPrediction.probability * 100).toFixed(2);

    let detailsHtml = "";
    if (score > 0) {
        const badgesHtml = matchedWords.length === 0
            ? `<span class="text-gray-500 text-xs italic">No keyword triggers (Caught by ML Brain)</span>`
            : matchedWords
                .map((word) => `<span class="bg-red-500/10 text-red-400 px-3 py-1.5 rounded-lg border border-red-500/20 text-xs font-bold uppercase tracking-tight">Triggered: ${escapeHtml(word)}</span>`)
                .join("");

        detailsHtml = `
            <div class="bg-black/40 rounded-2xl p-6 mb-8 text-left border border-white/10">
                <h3 class="text-blue-400 font-bold text-sm mb-3 uppercase">🔍 Detection Engine Found:</h3>
                <p class="text-gray-300 text-sm mb-3">
                    <strong>ML Brain Classification:</strong>
                    <span class="${catColor}">${escapeHtml(mlPrediction.category.toUpperCase())}</span>
                    (Confidence: ${confidencePct}%)
                </p>
                <p class="text-gray-400 text-sm mb-4 leading-relaxed italic">The following triggers were found in the scanned content:</p>
                <div class="flex flex-wrap gap-2">${badgesHtml}</div>
            </div>
        `;
    } else {
        detailsHtml = `
            <p class="text-gray-300 text-sm mb-3">
                <strong>ML Brain Classification:</strong>
                <span class="text-green-400">${escapeHtml(mlPrediction.category.toUpperCase())}</span>
                (Confidence: ${confidencePct}%)
            </p>
            <p class="text-gray-400 mb-8 leading-relaxed">No patterns from the global blocklist were identified. Your content is <b>Clean</b>.</p>
        `;
    }

    const reportAs = score > 0 ? "ham" : "spam";
    const reportBtnLabel = score > 0 ? "Report False Positive (Safe)" : "Report Missed Spam";
    const reportBtnHover = score > 0 ? "hover:bg-green-600/20 hover:border-green-500/50" : "hover:bg-red-600/20 hover:border-red-500/50";

    containerEl.innerHTML = `
        <div class="glass-card p-10 text-center border-2 ${borderClass} max-w-2xl mx-auto">
            <div class="flex justify-center mb-6">
                <img src="${escapeHtml(resultImage)}" alt="Result" class="w-32 h-32 object-contain">
            </div>
            <h2 class="text-gray-400 uppercase tracking-widest text-xs mb-4">Security Audit Finished</h2>
            <h1 class="text-4xl md:text-5xl font-black ${colorClass} mb-6">${escapeHtml(result)}</h1>
            ${detailsHtml}
            <div class="flex flex-wrap gap-4 justify-center mb-6">
                <button type="button" id="new-audit-btn"
                    class="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white px-10 py-3 rounded-xl font-bold transition shadow-lg shadow-blue-500/30">
                    New Audit
                </button>
            </div>
            <div class="border-t border-white/10 pt-6 mt-6">
                <p class="text-gray-400 text-sm mb-4">Think the Engine made a mistake? Help us improve:</p>
                <div id="report-area" class="flex flex-wrap gap-4 justify-center">
                    <button type="button" id="report-feedback-btn"
                        class="text-xs bg-black/40 ${reportBtnHover} border border-white/10 text-gray-300 px-4 py-2 rounded-lg transition">
                        ${reportBtnLabel}
                    </button>
                </div>
            </div>
        </div>
    `;

    containerEl.querySelector("#new-audit-btn").addEventListener("click", onNewAudit);
    containerEl.querySelector("#report-feedback-btn").addEventListener("click", async (e) => {
        const btn = e.currentTarget;
        btn.disabled = true;
        btn.textContent = "Submitting...";
        try {
            await submitMessageReport(originalText, reportAs, user);
            containerEl.querySelector("#report-area").innerHTML =
                `<span class="text-green-400 text-sm font-bold">Thank you! Your report has been submitted to the admin review queue.</span>`;
        } catch (err) {
            btn.disabled = false;
            btn.textContent = reportBtnLabel;
            alert("Could not submit report: " + err.message);
        }
    });
}
