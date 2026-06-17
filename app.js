const API_BASE_URL = 'http://localhost:8000';

// DOM Elements
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const topKSelect = document.getElementById('topK');
const loadingDiv = document.getElementById('loading');
const resultsDiv = document.getElementById('results');
const resultsList = document.getElementById('resultsList');
const errorDiv = document.getElementById('error');
const errorMessage = document.getElementById('errorMessage');

// Event Listeners
searchBtn.addEventListener('click', performSearch);
searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        performSearch();
    }
});

async function performSearch() {
    const query = searchInput.value.trim();
    const topK = parseInt(topKSelect.value);

    if (!query) {
        showError('Please enter a search query');
        return;
    }

    // Hide previous results and errors
    hideAll();
    showLoading();

    try {
        const response = await fetch(`${API_BASE_URL}/search`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                query: query,
                top_k: topK
            })
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        displayResults(data);

    } catch (error) {
        console.error('Search error:', error);
        if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
            showConnectionError();
        } else {
            showError(`Search failed: ${error.message}`);
        }
    }
}

function displayResults(data) {
    hideAll();
    
    if (!data.results || data.results.length === 0) {
        showError('No results found');
        return;
    }

    resultsList.innerHTML = '';

    // Display query language info
    const queryInfo = document.createElement('div');
    queryInfo.className = 'query-info';
    queryInfo.innerHTML = `
        <p><strong>Query Language Detected:</strong> <span class="lang-badge lang-${data.query_language}">${getLanguageName(data.query_language)}</span></p>
    `;
    resultsList.appendChild(queryInfo);

    // Calculate max score for normalization (cosine similarity: higher is better, range 0-1)
    const maxScore = Math.max(...data.scores);
    const minScore = Math.min(...data.scores);
    const scoreRange = maxScore - minScore || 1;

    data.results.forEach((result, index) => {
        const resultItem = document.createElement('div');
        resultItem.className = 'result-item';

        // Normalize score to 0-1 range (cosine similarity: higher = better)
        const normalizedScore = (data.scores[index] - minScore) / scoreRange;
        const percentage = Math.round(normalizedScore * 100);
        
        // Format category
        const category = formatCategory(data.categories[index]);
        const language = getLanguageName(data.languages[index]);

        resultItem.innerHTML = `
            <div class="result-header">
                <span class="lang-badge lang-${data.languages[index]}">${language}</span>
                <span class="category-badge">${category}</span>
            </div>
            <div class="result-text">${escapeHtml(result)}</div>
            <div class="result-score">
                <span>Similarity: ${percentage}%</span>
                <div class="score-bar">
                    <div class="score-fill" style="width: ${percentage}%"></div>
                </div>
                <span style="font-size: 0.75rem; opacity: 0.7;">(cosine: ${data.scores[index].toFixed(4)})</span>
            </div>
        `;

        resultsList.appendChild(resultItem);
    });

    resultsDiv.classList.remove('hidden');
}

function getLanguageName(code) {
    const languages = {
        'en': 'English',
        'hi': 'Hindi',
        'ta': 'Tamil',
        'ml': 'Malayalam',
        'te': 'Telugu',
        'es': 'Spanish',
        'fr': 'French',
        'de': 'German',
        'unknown': 'Unknown'
    };
    return languages[code] || code.toUpperCase();
}

function formatCategory(cat) {
    return cat.replace('_', ' ').split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

function showLoading() {
    loadingDiv.classList.remove('hidden');
    resultsDiv.classList.add('hidden');
    errorDiv.classList.add('hidden');
}

function showError(message) {
    errorDiv.innerHTML = `<p>${escapeHtml(message)}</p>`;
    errorDiv.classList.remove('hidden');
    loadingDiv.classList.add('hidden');
    resultsDiv.classList.add('hidden');
}

function hideAll() {
    loadingDiv.classList.add('hidden');
    resultsDiv.classList.add('hidden');
    errorDiv.classList.add('hidden');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Check API health on load
async function checkAPIHealth() {
    try {
        const response = await fetch(`${API_BASE_URL}/health`);
        if (response.ok) {
            console.log('API is healthy');
            // Hide any previous error messages
            errorDiv.classList.add('hidden');
            return true;
        }
    } catch (error) {
        console.warn('API health check failed:', error);
        showConnectionError();
        return false;
    }
}

function showConnectionError() {
    errorDiv.innerHTML = `
        <h3 style="margin-bottom: 1rem;">⚠️ Cannot Connect to Backend Server</h3>
        <p><strong>Problem:</strong> The frontend cannot reach the backend API at ${API_BASE_URL}</p>
        <p><strong>Solution:</strong> Please start the backend server:</p>
        <ol style="margin: 1rem 0; padding-left: 2rem;">
            <li>Open a terminal/command prompt</li>
            <li>Navigate to the project directory</li>
            <li>Run: <code style="background: var(--surface-light); padding: 0.25rem 0.5rem; border-radius: 4px;">python app.py</code></li>
            <li>Wait for "Application startup complete" message</li>
            <li>Refresh this page</li>
        </ol>
        <p><strong>Alternative:</strong> Use the start scripts:</p>
        <ul style="margin: 1rem 0; padding-left: 2rem;">
            <li>Windows: Run <code style="background: var(--surface-light); padding: 0.25rem 0.5rem; border-radius: 4px;">start_all.bat</code></li>
            <li>Or run <code style="background: var(--surface-light); padding: 0.25rem 0.5rem; border-radius: 4px;">python start_frontend.py</code> for frontend only</li>
        </ul>
    `;
    errorDiv.classList.remove('hidden');
}

// Check health when page loads
checkAPIHealth();

// Re-check health every 5 seconds if connection failed
let healthCheckInterval = setInterval(async () => {
    const isHealthy = await checkAPIHealth();
    if (isHealthy) {
        clearInterval(healthCheckInterval);
    }
}, 5000);

// Statistics and Evaluation
const loadStatsBtn = document.getElementById('loadStatsBtn');
const statsContent = document.getElementById('statsContent');
const evaluateBtn = document.getElementById('evaluateBtn');
const evaluationResults = document.getElementById('evaluationResults');

loadStatsBtn.addEventListener('click', loadStatistics);
evaluateBtn.addEventListener('click', runEvaluation);

async function loadStatistics() {
    try {
        const response = await fetch(`${API_BASE_URL}/stats`);
        if (!response.ok) throw new Error('Failed to load statistics');
        
        const data = await response.json();
        
        let langHtml = '<div class="stat-item"><strong>Languages:</strong><ul>';
        for (const [lang, info] of Object.entries(data.language_distribution)) {
            langHtml += `<li>${getLanguageName(lang)}: ${info.count} (${info.percentage}%)</li>`;
        }
        langHtml += '</ul></div>';
        
        let catHtml = '<div class="stat-item"><strong>Categories:</strong><ul>';
        for (const [cat, count] of Object.entries(data.categories)) {
            catHtml += `<li>${formatCategory(cat)}: ${count}</li>`;
        }
        catHtml += '</ul></div>';
        
        statsContent.innerHTML = `
            <div class="stat-item"><strong>Total Brochures:</strong> ${data.total_brochures}</div>
            ${langHtml}
            ${catHtml}
        `;
    } catch (error) {
        statsContent.innerHTML = `<p class="error-text">Failed to load statistics: ${error.message}</p>`;
    }
}

async function runEvaluation() {
    evaluateBtn.disabled = true;
    evaluateBtn.textContent = 'Evaluating...';
    evaluationResults.innerHTML = '<p>Running evaluation metrics...</p>';
    evaluationResults.classList.remove('hidden');
    
    try {
        const response = await fetch(`${API_BASE_URL}/evaluate`);
        if (!response.ok) throw new Error('Failed to run evaluation');
        
        const data = await response.json();
        const results = data.results;
        
        let html = '<table class="eval-table"><thead><tr><th>Dataset</th><th>Precision</th><th>Recall</th><th>F1-Score</th></tr></thead><tbody>';
        
        for (const [dataset, metrics] of Object.entries(results)) {
            html += `<tr>
                <td>${dataset}</td>
                <td>${metrics.precision.toFixed(2)}</td>
                <td>${metrics.recall.toFixed(2)}</td>
                <td>${metrics.f1_score.toFixed(2)}</td>
            </tr>`;
        }
        
        html += '</tbody></table>';
        evaluationResults.innerHTML = html;
    } catch (error) {
        evaluationResults.innerHTML = `<p class="error-text">Failed to run evaluation: ${error.message}</p>`;
    } finally {
        evaluateBtn.disabled = false;
        evaluateBtn.textContent = 'Run Evaluation';
    }
}

