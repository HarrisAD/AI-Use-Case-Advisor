/**
 * TAU Marketing AI Use Case Advisor - Knowledge Base
 * Auto-generated from source files
 * Version: 1.0
 */

// Load knowledge base from JSON file
let KNOWLEDGE_BASE = null;

// Initialize knowledge base
async function initKnowledgeBase() {
    if (KNOWLEDGE_BASE) return KNOWLEDGE_BASE;

    try {
        const response = await fetch('knowledge.json');
        KNOWLEDGE_BASE = await response.json();
        console.log('✓ Knowledge base loaded successfully');
        return KNOWLEDGE_BASE;
    } catch (error) {
        console.error('Error loading knowledge base:', error);
        return null;
    }
}

// Helper functions to access knowledge base data
const KnowledgeBase = {
    async init() {
        return await initKnowledgeBase();
    },

    // Get AI impact by role and task data
    getAIImpactData() {
        if (!KNOWLEDGE_BASE) return [];
        return KNOWLEDGE_BASE.excel_files?.AI_Impact_by_Role_and_Task_matrix?.AI_Impact_by_Role_and_Task || [];
    },

    // Get job function task matrix
    getJobFunctionMatrix() {
        if (!KNOWLEDGE_BASE) return [];
        const matrix = KNOWLEDGE_BASE.excel_files?.Job_function_task_matrix;
        if (!matrix) return [];
        // Return first sheet data (adjust if multiple sheets needed)
        const firstSheet = Object.keys(matrix)[0];
        return matrix[firstSheet] || [];
    },

    // Get TAU rationale document
    getTAURationale() {
        if (!KNOWLEDGE_BASE) return null;
        return KNOWLEDGE_BASE.word_docs?.TAU_rationale || null;
    },

    // Get TAU use cases
    getTAUUseCases() {
        if (!KNOWLEDGE_BASE) return null;
        return KNOWLEDGE_BASE.word_docs?.TAU_USe_cases || null;
    },

    // Get TAU proof points
    getTAUProofPoints() {
        if (!KNOWLEDGE_BASE) return null;
        return KNOWLEDGE_BASE.word_docs?.TAU_USe_case_proof_points || null;
    },

    // Get Dell HTML content
    getDellContent() {
        if (!KNOWLEDGE_BASE) return null;
        return KNOWLEDGE_BASE.html_content?.Dell || null;
    },

    // Format knowledge base for LLM prompt
    formatForPrompt() {
        if (!KNOWLEDGE_BASE) return '';

        let prompt = '\n\n=== KNOWLEDGE BASE CONTEXT ===\n\n';

        // Add TAU Rationale summary
        const rationale = this.getTAURationale();
        if (rationale && rationale.paragraphs) {
            prompt += '## TAU Framework Rationale:\n';
            rationale.paragraphs.slice(0, 10).forEach(p => {
                if (p.text) prompt += `${p.text}\n`;
            });
            prompt += '\n';
        }

        // Add key AI impact metrics
        const impactData = this.getAIImpactData();
        if (impactData.length > 0) {
            prompt += '## AI Impact by Role and Task (Sample):\n';
            impactData.slice(0, 20).forEach(row => {
                if (row.Function && row.Task) {
                    prompt += `- ${row.Function} / ${row.Task}: ${row['Estimated Time Saved (%)']}% time saved\n`;
                }
            });
            prompt += '\n';
        }

        // Add use cases summary
        const useCases = this.getTAUUseCases();
        if (useCases && useCases.paragraphs) {
            prompt += '## TAU Use Cases:\n';
            useCases.paragraphs.slice(0, 15).forEach(p => {
                if (p.text && p.text.length > 20) prompt += `${p.text}\n`;
            });
            prompt += '\n';
        }

        // Add proof points
        const proofPoints = this.getTAUProofPoints();
        if (proofPoints && proofPoints.paragraphs) {
            prompt += '## Enterprise Proof Points:\n';
            proofPoints.paragraphs.slice(0, 25).forEach(p => {
                if (p.text && p.text.length > 30) prompt += `${p.text}\n`;
            });
            prompt += '\n';
        }

        prompt += '=== END KNOWLEDGE BASE ===\n\n';
        return prompt;
    },

    // Get structured data summary for display
    getSummary() {
        return {
            excelFiles: Object.keys(KNOWLEDGE_BASE?.excel_files || {}).length,
            wordDocs: Object.keys(KNOWLEDGE_BASE?.word_docs || {}).length,
            htmlFiles: Object.keys(KNOWLEDGE_BASE?.html_content || {}).length,
            aiImpactRecords: this.getAIImpactData().length,
            jobFunctionRecords: this.getJobFunctionMatrix().length
        };
    }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = KnowledgeBase;
}
