/**
 * Progress Reporter Utility
 * Gửi progress updates từ content script/background về UI
 */

export class ProgressReporter {
    constructor() {
        this.totalSteps = 5;
        this.currentStepIndex = 0;
    }

    sendProgress(data) {
        const message = {
            type: 'AUTOMATION_PROGRESS',
            data: {
                ...data,
                timestamp: Date.now()
            }
        };

        // Gửi message đến extension popup/UI
        try {
            chrome.runtime.sendMessage(message);
        } catch (error) {
            console.error('Failed to send progress:', error);
        }
    }

    startStep(stepIndex, title, description = '') {
        this.currentStepIndex = stepIndex;
        const progress = Math.round((stepIndex / this.totalSteps) * 100);

        this.sendProgress({
            stepIndex,
            step: title,
            status: 'process',
            description,
            progress,
            log: `🚀 Bắt đầu: ${title}`
        });
    }

    updateStep(description, log = null) {
        const progress = Math.round((this.currentStepIndex / this.totalSteps) * 100);

        this.sendProgress({
            stepIndex: this.currentStepIndex,
            status: 'process',
            description,
            progress,
            log: log || description
        });
    }

    completeStep(stepIndex, title, description = '') {
        const progress = Math.round(((stepIndex + 1) / this.totalSteps) * 100);

        this.sendProgress({
            stepIndex,
            step: title,
            status: 'finish',
            description,
            progress,
            log: `✅ Hoàn thành: ${title}`
        });
    }

    errorStep(stepIndex, title, error) {
        this.sendProgress({
            stepIndex,
            step: title,
            status: 'error',
            description: error,
            progress: Math.round((stepIndex / this.totalSteps) * 100),
            log: `❌ Lỗi: ${error}`
        });
    }

    finish() {
        this.sendProgress({
            stepIndex: this.totalSteps - 1,
            status: 'finish',
            progress: 100,
            log: '🎉 Hoàn thành tất cả!'
        });
    }

    log(message, type = 'info') {
        this.sendProgress({
            log: message,
            type
        });
    }
}

export default ProgressReporter;
