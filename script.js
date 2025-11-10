/**
 * TAU Marketing AI Use Case Advisor - Main Script
 */

// ============================================
// STATE MANAGEMENT
// ============================================
const AppState = {
    apiKey: null,
    chatHistory: [],
    knowledgeBase: null,
    isProcessing: false,
};

// ============================================
// INITIALIZATION
// ============================================
document.addEventListener('DOMContentLoaded', async () => {
    console.log('TAU Use Case Advisor initializing...');

    // Load knowledge base
    AppState.knowledgeBase = await KnowledgeBase.init();
    if (AppState.knowledgeBase) {
        console.log('Knowledge base loaded:', KnowledgeBase.getSummary());
    }

    // Load saved API key
    loadApiKey();

    // Load chat history (optional - currently starting fresh each time)
    // loadChatHistory();

    // Attach event listeners
    attachEventListeners();

    console.log('✓ Application ready');
});

// ============================================
// API KEY MANAGEMENT
// ============================================
function loadApiKey() {
    const savedKey = localStorage.getItem(CONFIG.storage.apiKey);
    if (savedKey) {
        AppState.apiKey = savedKey;
        document.getElementById('apiKey').value = savedKey;
        showStatus('apiKeyStatus', CONFIG.messages.apiKeySaved, 'success');
    }
}

function saveApiKey() {
    const keyInput = document.getElementById('apiKey');
    const key = keyInput.value.trim();

    if (!key) {
        showStatus('apiKeyStatus', '⚠ Please enter an API key.', 'error');
        return;
    }

    if (!key.startsWith('sk-')) {
        showStatus('apiKeyStatus', '⚠ API key should start with "sk-"', 'error');
        return;
    }

    AppState.apiKey = key;
    localStorage.setItem(CONFIG.storage.apiKey, key);
    showStatus('apiKeyStatus', CONFIG.messages.apiKeySaved, 'success');
}

function clearApiKey() {
    AppState.apiKey = null;
    localStorage.removeItem(CONFIG.storage.apiKey);
    document.getElementById('apiKey').value = '';
    showStatus('apiKeyStatus', CONFIG.messages.apiKeyCleared, 'success');
}

function toggleApiKeyVisibility() {
    const keyInput = document.getElementById('apiKey');
    const toggleBtn = document.getElementById('toggleApiKey');

    if (keyInput.type === 'password') {
        keyInput.type = 'text';
        toggleBtn.textContent = '🔒';
    } else {
        keyInput.type = 'password';
        toggleBtn.textContent = '👁️';
    }
}

// ============================================
// EVENT LISTENERS
// ============================================
function attachEventListeners() {
    // API Key Management
    document.getElementById('saveApiKey').addEventListener('click', saveApiKey);
    document.getElementById('clearApiKey').addEventListener('click', clearApiKey);
    document.getElementById('toggleApiKey').addEventListener('click', toggleApiKeyVisibility);

    // Chat
    document.getElementById('sendMessage').addEventListener('click', sendMessage);
    document.getElementById('chatInput').addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && e.ctrlKey) {
            sendMessage();
        }
    });

    // Form
    document.getElementById('clearForm').addEventListener('click', clearForm);

    // PDF Export
    document.getElementById('exportPDF').addEventListener('click', exportToPDF);
}

// ============================================
// FORM DATA COLLECTION
// ============================================
function getFormData() {
    const data = {
        aiMaturity: document.getElementById('aiMaturity').value || document.getElementById('aiMaturityCustom').value,
        operatingModel: document.getElementById('operatingModel').value || document.getElementById('operatingModelCustom').value,
        markets: document.getElementById('markets').value || document.getElementById('marketsCustom').value,
        compliance: document.getElementById('compliance').value,
        category: document.getElementById('category').value || document.getElementById('categoryCustom').value,
        budget: document.getElementById('budget').value,
        teamSize: document.getElementById('teamSize').value,
        dataStrength: document.getElementById('dataStrength').value,
        cdp: document.getElementById('cdp').value,
        kpis: document.getElementById('kpis').value,
        channelMix: document.getElementById('channelMix').value,
    };

    // Filter out empty values
    return Object.fromEntries(
        Object.entries(data).filter(([_, value]) => value && value.trim() !== '')
    );
}

function formatFormDataForPrompt(formData) {
    if (Object.keys(formData).length === 0) {
        return '';
    }

    let formatted = '\n\n=== STRUCTURED INPUTS PROVIDED ===\n';
    if (formData.aiMaturity) formatted += `AI Maturity: ${formData.aiMaturity}\n`;
    if (formData.operatingModel) formatted += `Operating Model: ${formData.operatingModel}\n`;
    if (formData.markets) formatted += `Markets Served: ${formData.markets}\n`;
    if (formData.compliance) formatted += `Compliance Level: ${formData.compliance}\n`;
    if (formData.category) formatted += `Category: ${formData.category}\n`;
    if (formData.budget) formatted += `Annual Marketing Budget: $${formData.budget}\n`;
    if (formData.teamSize) formatted += `Team Size: ${formData.teamSize}\n`;
    if (formData.dataStrength) formatted += `1P Data Strength: ${formData.dataStrength}\n`;
    if (formData.cdp) formatted += `CDP in Place: ${formData.cdp}\n`;
    if (formData.kpis) formatted += `Primary KPIs: ${formData.kpis}\n`;
    if (formData.channelMix) formatted += `Channel Mix: ${formData.channelMix}\n`;
    formatted += '=== END STRUCTURED INPUTS ===\n\n';

    return formatted;
}

function clearForm() {
    document.getElementById('optionalInputsForm').reset();
}

// ============================================
// CHAT FUNCTIONALITY
// ============================================
function addMessageToChat(role, content) {
    const chatMessages = document.getElementById('chatMessages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `chat-message ${role === 'user' ? 'user-message' : 'bot-message'}`;

    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';

    if (role === 'assistant') {
        // Convert markdown-like formatting to HTML
        const formattedContent = formatMessageContent(content);
        contentDiv.innerHTML = formattedContent;

        // Check if this is a full report
        if (isFullReport(content)) {
            displayReport(content);
        }
    } else {
        contentDiv.innerHTML = `<p><strong>You:</strong></p><p>${escapeHtml(content)}</p>`;
    }

    messageDiv.appendChild(contentDiv);
    chatMessages.appendChild(messageDiv);

    // Scroll to bottom
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function isFullReport(content) {
    // Check if content contains 2+ report section keywords (more reliable detection)
    const matches = CONFIG.reportKeywords.filter(keyword =>
        content.includes(keyword)
    );

    console.log('Report detection - Matches found:', matches.length, matches);

    // If we have 2 or more section headers, it's likely a full report
    const isReport = matches.length >= 2;
    if (isReport) {
        console.log('✓ Full report detected! Triggering report display.');
    }

    return isReport;
}

function formatMessageContent(content) {
    // Improved markdown-to-HTML conversion for chat messages
    let html = '';
    const lines = content.split('\n');
    let inList = false;
    let inCodeBlock = false;
    let inTable = false;
    let tableLines = [];
    let currentParagraph = [];

    for (let i = 0; i < lines.length; i++) {
        let line = lines[i];

        // Code blocks
        if (line.startsWith('```')) {
            if (currentParagraph.length > 0) {
                html += '<p>' + formatInlineMarkdown(currentParagraph.join(' ')) + '</p>';
                currentParagraph = [];
            }
            if (inList) { html += '</ul>'; inList = false; }

            if (inCodeBlock) {
                html += '</code></pre>';
                inCodeBlock = false;
            } else {
                html += '<pre><code>';
                inCodeBlock = true;
            }
            continue;
        }

        if (inCodeBlock) {
            html += escapeHtml(line) + '\n';
            continue;
        }

        // Tables
        if (line.trim().startsWith('|')) {
            if (currentParagraph.length > 0) {
                html += '<p>' + formatInlineMarkdown(currentParagraph.join(' ')) + '</p>';
                currentParagraph = [];
            }
            if (inList) { html += '</ul>'; inList = false; }

            if (!inTable) {
                inTable = true;
                tableLines = [];
            }
            tableLines.push(line);
            continue;
        } else if (inTable) {
            // End of table
            html += formatMarkdownTable(tableLines);
            inTable = false;
            tableLines = [];
        }

        // Headers
        if (line.startsWith('### ')) {
            if (currentParagraph.length > 0) {
                html += '<p>' + formatInlineMarkdown(currentParagraph.join(' ')) + '</p>';
                currentParagraph = [];
            }
            if (inList) { html += '</ul>'; inList = false; }
            html += '<h3>' + escapeHtml(line.substring(4)) + '</h3>';
            continue;
        }
        if (line.startsWith('## ')) {
            if (currentParagraph.length > 0) {
                html += '<p>' + formatInlineMarkdown(currentParagraph.join(' ')) + '</p>';
                currentParagraph = [];
            }
            if (inList) { html += '</ul>'; inList = false; }
            html += '<h2>' + escapeHtml(line.substring(3)) + '</h2>';
            continue;
        }
        if (line.startsWith('# ')) {
            if (currentParagraph.length > 0) {
                html += '<p>' + formatInlineMarkdown(currentParagraph.join(' ')) + '</p>';
                currentParagraph = [];
            }
            if (inList) { html += '</ul>'; inList = false; }
            html += '<h1>' + escapeHtml(line.substring(2)) + '</h1>';
            continue;
        }

        // Lists
        if (line.match(/^[\-\*]\s/)) {
            if (currentParagraph.length > 0) {
                html += '<p>' + formatInlineMarkdown(currentParagraph.join(' ')) + '</p>';
                currentParagraph = [];
            }
            if (!inList) {
                html += '<ul>';
                inList = true;
            }
            html += '<li>' + formatInlineMarkdown(line.substring(2)) + '</li>';
            continue;
        }

        if (line.match(/^\d+\.\s/)) {
            if (currentParagraph.length > 0) {
                html += '<p>' + formatInlineMarkdown(currentParagraph.join(' ')) + '</p>';
                currentParagraph = [];
            }
            if (!inList) {
                html += '<ol>';
                inList = true;
            }
            html += '<li>' + formatInlineMarkdown(line.replace(/^\d+\.\s/, '')) + '</li>';
            continue;
        }

        // Close list if we hit a non-list line
        if (inList && line.trim() !== '' && !line.match(/^[\-\*\d]\s/)) {
            html += '</ul>';
            inList = false;
        }

        // Empty line - end paragraph
        if (line.trim() === '') {
            if (currentParagraph.length > 0) {
                html += '<p>' + formatInlineMarkdown(currentParagraph.join(' ')) + '</p>';
                currentParagraph = [];
            }
            continue;
        }

        // Regular text - add to current paragraph
        currentParagraph.push(line);
    }

    // Close any open tags
    if (inTable) html += formatMarkdownTable(tableLines);
    if (inList) html += '</ul>';
    if (inCodeBlock) html += '</code></pre>';
    if (currentParagraph.length > 0) {
        html += '<p>' + formatInlineMarkdown(currentParagraph.join(' ')) + '</p>';
    }

    return html;
}

function formatInlineMarkdown(text) {
    // Format inline elements (bold, italic, code, links)
    text = escapeHtml(text);

    // Bold
    text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

    // Italic
    text = text.replace(/\*(.+?)\*/g, '<em>$1</em>');

    // Inline code
    text = text.replace(/`(.+?)`/g, '<code>$1</code>');

    return text;
}

function formatInlineMarkdownWithBoldNumbers(text) {
    // Format inline elements and make numbers bold
    text = escapeHtml(text);

    // Bold
    text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

    // Italic
    text = text.replace(/\*(.+?)\*/g, '<em>$1</em>');

    // Inline code
    text = text.replace(/`(.+?)`/g, '<code>$1</code>');

    // Make numbers bold (including currency symbols and percentages)
    text = text.replace(/(£|€|\$)?([\d,]+(?:\.\d+)?)(m|k|%|x)?/gi, function(match, currency, number, suffix) {
        if (number) {
            const curr = currency || '';
            const suff = suffix || '';
            return `<strong>${curr}${number}${suff}</strong>`;
        }
        return match;
    });

    return text;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

async function sendMessage() {
    if (AppState.isProcessing) return;

    // Check API key
    if (!AppState.apiKey) {
        showChatStatus(CONFIG.messages.noApiKey);
        return;
    }

    // Get user input
    const chatInput = document.getElementById('chatInput');
    const userMessage = chatInput.value.trim();

    if (!userMessage) return;

    // Add user message to chat
    addMessageToChat('user', userMessage);
    chatInput.value = '';

    // Get form data
    const formData = getFormData();
    const formContext = formatFormDataForPrompt(formData);

    // Get knowledge base context
    const knowledgeContext = KnowledgeBase.formatForPrompt();

    // Build full user message with context
    const fullUserMessage = userMessage + formContext;

    // Add to history
    AppState.chatHistory.push({
        role: 'user',
        content: fullUserMessage,
    });

    // Show loading
    AppState.isProcessing = true;
    showChatStatus(CONFIG.messages.sendingMessage);
    document.getElementById('sendMessage').disabled = true;

    try {
        // Call OpenAI API
        const response = await callOpenAI(knowledgeContext);

        // Add assistant response to chat
        addMessageToChat('assistant', response);

        // Add to history
        AppState.chatHistory.push({
            role: 'assistant',
            content: response,
        });

        showChatStatus('');
    } catch (error) {
        console.error('Error calling OpenAI:', error);
        let errorMessage = CONFIG.messages.errorGeneric;

        if (error.message.includes('401')) {
            errorMessage = CONFIG.messages.errorApiKey;
        } else if (error.message.includes('network')) {
            errorMessage = CONFIG.messages.errorNetwork;
        }

        showChatStatus(errorMessage);
    } finally {
        AppState.isProcessing = false;
        document.getElementById('sendMessage').disabled = false;
    }
}

// ============================================
// OPENAI API INTEGRATION
// ============================================
async function callOpenAI(knowledgeContext) {
    const messages = [
        {
            role: 'system',
            content: CONFIG.systemPrompt + knowledgeContext,
        },
        ...AppState.chatHistory,
    ];

    const response = await fetch(CONFIG.openai.apiEndpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${AppState.apiKey}`,
        },
        body: JSON.stringify({
            model: CONFIG.openai.model,
            messages: messages,
            temperature: CONFIG.openai.temperature,
            max_tokens: CONFIG.openai.maxTokens,
        }),
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`API Error: ${response.status} - ${errorData.error?.message || 'Unknown error'}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
}

// ============================================
// REPORT DISPLAY
// ============================================
function displayReport(reportContent) {
    const reportSection = document.getElementById('reportSection');
    const reportContentDiv = document.getElementById('reportContent');

    // Store the report content for regeneration
    AppState.lastReportContent = reportContent;

    // Extract and backfill inputs from report
    backfillInputsFromReport(reportContent);

    // Format report content
    const formattedReport = formatReportContent(reportContent);
    reportContentDiv.innerHTML = formattedReport;

    // Show regenerate button
    showRegenerateButton();

    // Show report section
    reportSection.style.display = 'block';

    // Scroll to report
    reportSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function formatReportContent(content) {
    // Parse the markdown content into structured sections
    const sections = parseReportSections(content);

    // Build structured HTML using cards and sections
    let html = '';

    // Iterate through sections and format each appropriately
    sections.forEach(section => {
        if (section.type === 'assumptions') {
            html += formatAssumptionsSection(section.content);
        } else if (section.type === 'cfo-summary') {
            html += formatCFOSummary(section.content);
        } else if (section.type === 'table') {
            html += formatTableSection(section.title, section.content);
        } else if (section.type === 'standard') {
            html += formatStandardSection(section.title, section.content);
        }
    });

    return html;
}

function parseReportSections(content) {
    const sections = [];
    const lines = content.split('\n');
    let currentSection = null;
    let currentContent = [];

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        // Detect section headers
        if (line.startsWith('## ')) {
            // Save previous section
            if (currentSection) {
                sections.push({
                    type: detectSectionType(currentSection),
                    title: currentSection,
                    content: currentContent.join('\n')
                });
            }

            // Start new section
            currentSection = line.substring(3).trim();
            currentContent = [];
        } else {
            currentContent.push(line);
        }
    }

    // Save last section
    if (currentSection) {
        sections.push({
            type: detectSectionType(currentSection),
            title: currentSection,
            content: currentContent.join('\n')
        });
    }

    return sections;
}

function detectSectionType(title) {
    const titleLower = title.toLowerCase();
    if (titleLower.includes('assumption')) return 'assumptions';
    if (titleLower.includes('cfo') || titleLower.includes('summary')) return 'cfo-summary';
    if (titleLower.includes('task') || titleLower.includes('matrix') || titleLower.includes('pillar')) return 'table';
    return 'standard';
}

function formatAssumptionsSection(content) {
    const formatted = formatMarkdownToHTML(content);
    return `
        <section class="report-section">
            <div class="card assumptions-box">
                <h2><span class="section-icon">📋</span> Assumptions Used</h2>
                ${formatted}
            </div>
        </section>
    `;
}

function formatCFOSummary(content) {
    // Extract KPIs from content
    const kpis = extractKPIs(content);

    let html = '<section class="report-section">';

    // Primary KPIs (Year 1) - 4 boxes
    if (kpis.primary.length > 0) {
        html += '<div class="kpi-grid">';
        kpis.primary.forEach(kpi => {
            html += `
                <div class="kpi-box">
                    <div class="kpi-label">${escapeHtml(kpi.label)}</div>
                    <div class="kpi-value">${escapeHtml(kpi.value)}</div>
                </div>
            `;
        });
        html += '</div>';
    }

    // Value Breakdown - 4 boxes
    if (kpis.breakdown.length > 0) {
        html += '<div class="kpi-grid" style="margin-top: var(--spacing-lg);">';
        kpis.breakdown.forEach(kpi => {
            html += `
                <div class="kpi-box">
                    <div class="kpi-label">${escapeHtml(kpi.label)}</div>
                    <div class="kpi-value">${escapeHtml(kpi.value)}</div>
                </div>
            `;
        });
        html += '</div>';
    }

    // 3-Year Projection
    if (kpis.threeYear.length > 0) {
        html += '<div class="card" style="margin-top: var(--spacing-lg);"><h3>3-Year Projection</h3>';
        html += '<div class="kpi-grid">';
        kpis.threeYear.forEach(kpi => {
            html += `
                <div class="kpi-box">
                    <div class="kpi-label">${escapeHtml(kpi.label)}</div>
                    <div class="kpi-value">${escapeHtml(kpi.value)}</div>
                </div>
            `;
        });
        html += '</div></div>';
    }

    // Value Drivers
    if (kpis.drivers.length > 0) {
        html += '<div class="card" style="margin-top: var(--spacing-lg);"><h3>What\'s Driving Value</h3>';
        html += '<div class="card-grid-3">';
        kpis.drivers.forEach(driver => {
            html += `
                <div class="value-driver-card">
                    <h4>${escapeHtml(driver.title)}</h4>
                    <p>${escapeHtml(driver.description)}</p>
                </div>
            `;
        });
        html += '</div></div>';
    }

    // Fallback: if no KPIs extracted, show formatted content
    if (kpis.primary.length === 0 && kpis.breakdown.length === 0) {
        const formatted = formatMarkdownToHTML(content);
        html += `
            <div class="card">
                <h2><span class="section-icon">💰</span> CFO Case Summary</h2>
                ${formatted}
            </div>
        `;
    }

    html += '</section>';
    return html;
}

function extractKPIs(content) {
    const kpis = {
        primary: [],
        breakdown: [],
        threeYear: [],
        drivers: []
    };

    const lines = content.split('\n');
    let currentSection = '';

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();

        // Detect sections
        if (line.includes('Primary KPIs') || line.includes('Year 1')) {
            currentSection = 'primary';
            continue;
        } else if (line.includes('Value Breakdown')) {
            currentSection = 'breakdown';
            continue;
        } else if (line.includes('3-Year Projection')) {
            currentSection = 'threeYear';
            continue;
        } else if (line.includes('What\'s Driving Value') || line.includes('Driving Value')) {
            currentSection = 'drivers';
            continue;
        }

        // Extract KPI bullets (- Label: Value)
        if (line.startsWith('-') && line.includes(':') && currentSection !== 'drivers') {
            const parts = line.substring(1).split(':');
            if (parts.length >= 2) {
                const label = parts[0].trim();
                const value = parts.slice(1).join(':').trim();

                if (currentSection === 'primary') {
                    kpis.primary.push({ label, value });
                } else if (currentSection === 'breakdown') {
                    kpis.breakdown.push({ label, value });
                } else if (currentSection === 'threeYear') {
                    kpis.threeYear.push({ label, value });
                }
            }
        }

        // Extract value drivers (**Title**: Description)
        if (line.startsWith('**') && line.includes('**:') && currentSection === 'drivers') {
            const match = line.match(/\*\*(.+?)\*\*:\s*(.+)/);
            if (match) {
                kpis.drivers.push({
                    title: match[1].trim(),
                    description: match[2].trim()
                });
            }
        }
    }

    return kpis;
}

function formatTableSection(title, content) {
    const titleLower = title.toLowerCase();

    // Special handling for 6 Pillar Breakdown
    if (titleLower.includes('pillar')) {
        return format6PillarBreakdown(title, content);
    }

    // Regular table formatting
    const formatted = formatMarkdownToHTML(content);
    return `
        <section class="report-section">
            <div class="card table-card">
                <h2><span class="section-icon">📊</span> ${escapeHtml(title)}</h2>
                <div class="table-responsive">
                    ${formatted}
                </div>
            </div>
        </section>
    `;
}

function format6PillarBreakdown(title, content) {
    // Parse content to extract pillars
    const pillars = [];
    const lines = content.split('\n');
    let currentPillar = null;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmedLine = line.trim();

        // Check if line starts a new pillar (### Strategy, ### Ops, **Strategy**, etc.)
        if (trimmedLine.startsWith('###') || (trimmedLine.startsWith('**') && trimmedLine.endsWith('**') && trimmedLine.split('**').length === 3)) {
            if (currentPillar) {
                pillars.push(currentPillar);
            }
            const pillarName = trimmedLine.replace(/^###\s*/, '').replace(/^\*\*/, '').replace(/\*\*$/, '').trim();
            currentPillar = {
                name: pillarName,
                content: []
            };
        } else if (currentPillar && trimmedLine) {
            // Only add non-empty lines to content
            currentPillar.content.push(line);
        }
    }
    if (currentPillar && currentPillar.content.length > 0) {
        pillars.push(currentPillar);
    }

    // If we found structured pillars, render as cards
    if (pillars.length >= 3) {
        let html = '<section class="report-section">';
        html += `<h2 class="section-title"><span class="section-icon">🎯</span> ${escapeHtml(title)}</h2>`;
        html += '<div class="pillar-grid">';

        pillars.forEach(pillar => {
            html += `
                <div class="pillar-card">
                    <div class="pillar-header">
                        <h3 class="pillar-title">${escapeHtml(pillar.name)}</h3>
                    </div>
                    <div class="pillar-content">
                        ${formatMarkdownWithBoldNumbers(pillar.content.join('\n'))}
                    </div>
                </div>
            `;
        });

        html += '</div></section>';
        return html;
    }

    // Fallback to regular formatting
    const formatted = formatMarkdownToHTML(content);
    return `
        <section class="report-section">
            <div class="card">
                <h2><span class="section-icon">🎯</span> ${escapeHtml(title)}</h2>
                ${formatted}
            </div>
        </section>
    `;
}

function formatStandardSection(title, content) {
    const formatted = formatMarkdownToHTML(content);
    return `
        <section class="report-section">
            <div class="card">
                <h2>${escapeHtml(title)}</h2>
                ${formatted}
            </div>
        </section>
    `;
}

function formatMarkdownToHTML(markdown) {
    let html = '';
    const lines = markdown.split('\n');
    let inList = false;
    let inTable = false;
    let tableLines = [];
    let currentParagraph = [];

    for (let i = 0; i < lines.length; i++) {
        let line = lines[i].trim();

        if (!line) {
            if (currentParagraph.length > 0) {
                html += '<p>' + formatInlineMarkdown(currentParagraph.join(' ')) + '</p>';
                currentParagraph = [];
            }
            if (inList) {
                html += '</ul>';
                inList = false;
            }
            continue;
        }

        // Tables
        if (line.startsWith('|')) {
            if (!inTable) {
                inTable = true;
                tableLines = [];
            }
            tableLines.push(line);
            continue;
        } else if (inTable) {
            html += formatMarkdownTable(tableLines);
            inTable = false;
            tableLines = [];
        }

        // Headers
        if (line.startsWith('### ')) {
            if (currentParagraph.length > 0) {
                html += '<p>' + formatInlineMarkdown(currentParagraph.join(' ')) + '</p>';
                currentParagraph = [];
            }
            html += '<h3>' + escapeHtml(line.substring(4)) + '</h3>';
            continue;
        }

        // Lists
        if (line.match(/^[\-\*]\s/) || line.match(/^\d+\.\s/)) {
            if (currentParagraph.length > 0) {
                html += '<p>' + formatInlineMarkdown(currentParagraph.join(' ')) + '</p>';
                currentParagraph = [];
            }
            if (!inList) {
                html += '<ul>';
                inList = true;
            }
            const listText = line.replace(/^[\-\*]\s/, '').replace(/^\d+\.\s/, '');
            html += '<li>' + formatInlineMarkdown(listText) + '</li>';
            continue;
        }

        if (inList && !line.match(/^[\-\*]\s/)) {
            html += '</ul>';
            inList = false;
        }

        // Regular paragraph text
        currentParagraph.push(line);
    }

    // Close any open elements
    if (inTable) {
        html += formatMarkdownTable(tableLines);
    }
    if (inList) {
        html += '</ul>';
    }
    if (currentParagraph.length > 0) {
        html += '<p>' + formatInlineMarkdown(currentParagraph.join(' ')) + '</p>';
    }

    return html;
}

function formatMarkdownTable(lines) {
    if (lines.length < 2) return '';

    const headerLine = lines[0];
    const headers = headerLine.split('|').filter(c => c.trim()).map(h => h.trim());

    let html = '<table class="report-table">';
    html += '<thead><tr>';
    headers.forEach(h => {
        html += '<th>' + escapeHtml(h) + '</th>';
    });
    html += '</tr></thead><tbody>';

    // Skip separator line (line 1) and process data rows
    for (let i = 2; i < lines.length; i++) {
        const cells = lines[i].split('|').filter(c => c.trim()).map(c => c.trim());
        html += '<tr>';
        cells.forEach(c => {
            html += '<td>' + formatInlineMarkdown(c) + '</td>';
        });
        html += '</tr>';
    }

    html += '</tbody></table>';
    return html;
}

function formatMarkdownWithBoldNumbers(markdown) {
    // Same as formatMarkdownToHTML but uses formatInlineMarkdownWithBoldNumbers
    let html = '';
    const lines = markdown.split('\n');
    let inList = false;
    let inTable = false;
    let tableLines = [];
    let currentParagraph = [];

    for (let i = 0; i < lines.length; i++) {
        let line = lines[i].trim();

        if (!line) {
            if (currentParagraph.length > 0) {
                html += '<p>' + formatInlineMarkdownWithBoldNumbers(currentParagraph.join(' ')) + '</p>';
                currentParagraph = [];
            }
            if (inList) {
                html += '</ul>';
                inList = false;
            }
            continue;
        }

        // Tables
        if (line.startsWith('|')) {
            if (!inTable) {
                inTable = true;
                tableLines = [];
            }
            tableLines.push(line);
            continue;
        } else if (inTable) {
            html += formatMarkdownTable(tableLines);
            inTable = false;
            tableLines = [];
        }

        // Headers
        if (line.startsWith('### ')) {
            if (currentParagraph.length > 0) {
                html += '<p>' + formatInlineMarkdownWithBoldNumbers(currentParagraph.join(' ')) + '</p>';
                currentParagraph = [];
            }
            html += '<h3>' + escapeHtml(line.substring(4)) + '</h3>';
            continue;
        }

        // Lists
        if (line.match(/^[\-\*]\s/) || line.match(/^\d+\.\s/)) {
            if (currentParagraph.length > 0) {
                html += '<p>' + formatInlineMarkdownWithBoldNumbers(currentParagraph.join(' ')) + '</p>';
                currentParagraph = [];
            }
            if (!inList) {
                html += '<ul>';
                inList = true;
            }
            const listText = line.replace(/^[\-\*]\s/, '').replace(/^\d+\.\s/, '');
            html += '<li>' + formatInlineMarkdownWithBoldNumbers(listText) + '</li>';
            continue;
        }

        if (inList && !line.match(/^[\-\*]\s/)) {
            html += '</ul>';
            inList = false;
        }

        // Regular paragraph text
        currentParagraph.push(line);
    }

    // Close any open elements
    if (inTable) {
        html += formatMarkdownTable(tableLines);
    }
    if (inList) {
        html += '</ul>';
    }
    if (currentParagraph.length > 0) {
        html += '<p>' + formatInlineMarkdownWithBoldNumbers(currentParagraph.join(' ')) + '</p>';
    }

    return html;
}


// ============================================
// PDF EXPORT
// ============================================
async function exportToPDF() {
    // Get the report content
    const reportContent = document.getElementById('reportContent').innerHTML;

    // Fetch the CSS file
    let cssContent = '';
    try {
        const response = await fetch('style.css');
        cssContent = await response.text();
    } catch (e) {
        console.error('Could not load CSS:', e);
    }

    // Create a new window
    const reportWindow = window.open('', '_blank');

    // Build the complete HTML document
    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>TAU Marketing AI Business Case Report</title>
    <style>
        ${cssContent}

        /* Override for standalone report display */
        body {
            background-color: #f5f7fa !important;
        }

        .report-container {
            max-width: 1400px;
            margin: 0 auto;
            padding: 40px;
        }

        .report-header {
            text-align: center;
            margin-bottom: 40px;
            padding: 30px;
            background: linear-gradient(135deg, var(--color-navy) 0%, #1a252f 100%);
            border-radius: 16px;
            box-shadow: 0 8px 24px rgba(44, 62, 80, 0.15);
        }

        .report-header h1 {
            color: var(--color-white);
            font-size: 42px;
            margin: 0 0 12px 0;
            font-weight: 800;
            letter-spacing: -0.5px;
        }

        .report-header p {
            color: rgba(255, 255, 255, 0.85);
            font-size: 18px;
            margin: 0;
            font-weight: 500;
        }

        /* Print button */
        .print-button {
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(135deg, #7ED321 0%, #6bc516 100%);
            color: #ffffff !important;
            border: none;
            padding: 14px 28px;
            border-radius: 10px;
            font-size: 15px;
            font-weight: 600;
            cursor: pointer;
            box-shadow: 0 4px 16px rgba(126, 211, 33, 0.35);
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            z-index: 10000;
        }

        .print-button:hover {
            transform: translateY(-3px);
            box-shadow: 0 8px 24px rgba(126, 211, 33, 0.45);
            background: linear-gradient(135deg, #6bc516 0%, #5aad12 100%);
        }

        .print-button:active {
            transform: translateY(-1px);
        }

        @media print {
            body {
                background-color: white !important;
            }

            .print-button {
                display: none !important;
            }

            .report-container {
                padding: 0 !important;
            }

            .report-header {
                page-break-after: avoid;
                box-shadow: none !important;
            }

            .report-section {
                page-break-inside: avoid;
            }

            .pillar-card, .kpi-box, .value-driver-card {
                page-break-inside: avoid;
            }
        }
    </style>
</head>
<body>
    <button class="print-button" onclick="window.print()">🖨️ Print / Save as PDF</button>

    <div class="report-container">
        <div class="report-header">
            <h1>TAU Marketing AI Business Case</h1>
            <p>Generated ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>

        ${reportContent}
    </div>
</body>
</html>
    `;

    // Write the HTML to the new window
    reportWindow.document.write(htmlContent);
    reportWindow.document.close();
}

// ============================================
// BACKFILL & REGENERATE FUNCTIONS
// ============================================
function backfillInputsFromReport(reportContent) {
    // Extract assumptions section
    const sections = parseReportSections(reportContent);
    const assumptionsSection = sections.find(s => s.type === 'assumptions');

    if (!assumptionsSection) return;

    const content = assumptionsSection.content.toLowerCase();

    // Extract company type/category
    if (content.includes('b2c')) setInputValue('category', 'B2C');
    else if (content.includes('b2b')) setInputValue('category', 'B2B');
    else if (content.includes('cpg')) setInputValue('category', 'CPG');
    else if (content.includes('ecommerce') || content.includes('e-commerce')) setInputValue('category', 'eCommerce');

    // Extract budget - look for patterns like "$5M", "£5m", "$5,000,000"
    const budgetMatch = content.match(/[\$£€](\d+(?:,\d{3})*(?:\.\d+)?)\s*(?:m|million|k|thousand)?/i);
    if (budgetMatch) {
        let amount = budgetMatch[1].replace(/,/g, '');
        const unit = budgetMatch[0].toLowerCase();
        if (unit.includes('m')) amount = parseFloat(amount) * 1000000;
        else if (unit.includes('k')) amount = parseFloat(amount) * 1000;
        setInputValue('budget', Math.round(amount));
    }

    // Extract team size - look for patterns like "20 people", "team of 40"
    const teamMatch = content.match(/(?:team|headcount|staff).*?(\d+)\s*(?:people|fte|employees|staff)?/i);
    if (teamMatch) {
        setInputValue('teamSize', teamMatch[1]);
    }

    // Extract operating model
    if (content.includes('in-house') && content.includes('agency')) setInputValue('operatingModel', 'Hybrid');
    else if (content.includes('in-house')) setInputValue('operatingModel', 'In-house');
    else if (content.includes('agency')) setInputValue('operatingModel', 'Agency');

    // Extract markets
    if (content.includes('1 market') || content.includes('single market')) setInputValue('markets', '1');
    else if (content.match(/\d+\s*markets/)) {
        const marketsMatch = content.match(/(\d+)\s*markets/);
        const num = parseInt(marketsMatch[1]);
        if (num === 1) setInputValue('markets', '1');
        else if (num <= 5) setInputValue('markets', '2-5');
        else if (num <= 15) setInputValue('markets', '6-15');
        else setInputValue('markets', '16+');
    }

    console.log('✓ Inputs backfilled from report assumptions');
}

function setInputValue(inputId, value) {
    const input = document.getElementById(inputId);
    if (input && !input.value) { // Only set if currently empty
        input.value = value;
        input.style.backgroundColor = '#f0f9ff'; // Highlight that it was auto-filled
        setTimeout(() => {
            input.style.backgroundColor = '';
        }, 3000);
    }
}

function showRegenerateButton() {
    const reportSection = document.getElementById('reportSection');

    // Check if button already exists
    if (document.getElementById('regenerateButton')) return;

    // Create regenerate button
    const buttonContainer = document.createElement('div');
    buttonContainer.style.marginTop = 'var(--spacing-lg)';
    buttonContainer.style.textAlign = 'center';
    buttonContainer.innerHTML = `
        <button id="regenerateButton" class="btn-primary" style="min-width: 250px;">
            🔄 Update Inputs & Regenerate Report
        </button>
        <p style="color: var(--color-gray-600); font-size: 14px; margin-top: var(--spacing-sm);">
            Adjust the optional inputs on the left, then click to regenerate
        </p>
    `;

    // Insert before report content
    const reportContent = document.getElementById('reportContent');
    reportContent.parentNode.insertBefore(buttonContainer, reportContent);

    // Add click handler
    document.getElementById('regenerateButton').addEventListener('click', regenerateReport);
}

function collectFormInputs() {
    // Collect all form inputs from the sidebar
    const inputs = {
        category: document.getElementById('category')?.value || '',
        budget: document.getElementById('budget')?.value || '',
        teamSize: document.getElementById('teamSize')?.value || '',
        operatingModel: document.getElementById('operatingModel')?.value || '',
        markets: document.getElementById('markets')?.value || '',
        aiMaturity: document.getElementById('aiMaturity')?.value || '',
        dataPosture: document.getElementById('dataPosture')?.value || ''
    };

    // Format as readable text
    let text = '';
    if (inputs.category) text += `Category: ${inputs.category}\n`;
    if (inputs.budget) text += `Annual Budget: $${inputs.budget}\n`;
    if (inputs.teamSize) text += `Team Size: ${inputs.teamSize} people\n`;
    if (inputs.operatingModel) text += `Operating Model: ${inputs.operatingModel}\n`;
    if (inputs.markets) text += `Markets: ${inputs.markets}\n`;
    if (inputs.aiMaturity) text += `AI Maturity: ${inputs.aiMaturity}\n`;
    if (inputs.dataPosture) text += `Data Posture: ${inputs.dataPosture}\n`;

    return text || 'No specific inputs provided';
}

async function regenerateReport() {
    const button = document.getElementById('regenerateButton');
    const originalText = button.innerHTML;

    button.disabled = true;
    button.innerHTML = '⏳ Regenerating...';

    try {
        // Collect current form inputs
        const formInputs = collectFormInputs();

        // Create a new message asking for report regeneration
        const message = `Please regenerate the full business case report with these updated inputs:\n\n${formInputs}\n\nGenerate the complete report with all sections.`;

        // Add to chat history
        AppState.chatHistory.push({
            role: 'user',
            content: message
        });

        // Call OpenAI
        showChatStatus('Regenerating report...');
        const knowledgeContext = KnowledgeBase.formatForPrompt();
        const response = await callOpenAI(knowledgeContext);

        AppState.chatHistory.push({
            role: 'assistant',
            content: response
        });

        // Display updated report
        displayReport(response);

        showChatStatus('');

        // Scroll to top of report
        document.getElementById('reportSection').scrollIntoView({ behavior: 'smooth', block: 'start' });

    } catch (error) {
        console.error('Regeneration error:', error);
        button.innerHTML = '❌ Error - Try Again';
        setTimeout(() => {
            button.innerHTML = originalText;
            button.disabled = false;
        }, 3000);
    }
}

// ============================================
// UTILITY FUNCTIONS
// ============================================
function showStatus(elementId, message, type = '') {
    const statusEl = document.getElementById(elementId);
    statusEl.textContent = message;
    statusEl.className = 'status-message ' + type;

    if (message) {
        setTimeout(() => {
            statusEl.textContent = '';
            statusEl.className = 'status-message';
        }, 5000);
    }
}

function showChatStatus(message) {
    const statusEl = document.getElementById('chatStatus');
    statusEl.textContent = message;

    if (message.includes('...')) {
        statusEl.className = 'chat-status loading';
    } else {
        statusEl.className = 'chat-status';
    }
}

// ============================================
// CHAT HISTORY PERSISTENCE (Optional)
// ============================================
function saveChatHistory() {
    localStorage.setItem(CONFIG.storage.chatHistory, JSON.stringify(AppState.chatHistory));
}

function loadChatHistory() {
    const saved = localStorage.getItem(CONFIG.storage.chatHistory);
    if (saved) {
        try {
            AppState.chatHistory = JSON.parse(saved);
        } catch (e) {
            console.error('Error loading chat history:', e);
        }
    }
}

function clearChatHistory() {
    AppState.chatHistory = [];
    localStorage.removeItem(CONFIG.storage.chatHistory);
    const chatMessages = document.getElementById('chatMessages');
    chatMessages.innerHTML = '';
}
