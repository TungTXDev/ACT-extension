/**
 * Playwright Automation với Progress Tracking
 * Phiên bản có hiển thị tiến độ real-time
 */

import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load config
let CONFIG;
const configPath = path.join(__dirname, '../BE/playwright-config.json');

try {
    const configFile = fs.readFileSync(configPath, 'utf8');
    CONFIG = JSON.parse(configFile);
} catch (error) {
    CONFIG = {
        playlistId: 'PL1CR4DWZUxNIcNN0wkHcw3TfePYDho5og',
        emails: ['user1@example.com', 'user2@example.com'],
        channelId: 'UC28Wkbq-VMctRL3EudQDbig',
        headless: false,
        slowMo: 100,
        chromeUserDataDir: 'C:\\Users\\Acer\\AppData\\Local\\Google\\Chrome\\User Data',
        chromeProfileName: 'Default'
    };
}

// ─────────────────────────────────────────────
// Progress Reporter
// ─────────────────────────────────────────────

class ProgressReporter {
    constructor() {
        this.totalSteps = 5;
    }

    report(data) {
        console.log(`[PROGRESS] ${JSON.stringify(data)}`);
    }

    startStep(stepIndex, title, description = '') {
        const progress = Math.round((stepIndex / this.totalSteps) * 100);
        this.report({
            stepIndex,
            step: title,
            status: 'process',
            description,
            progress,
            log: `🚀 Bắt đầu: ${title}`
        });
    }

    updateStep(stepIndex, description, log = null) {
        const progress = Math.round((stepIndex / this.totalSteps) * 100);
        this.report({
            stepIndex,
            status: 'process',
            description,
            progress,
            log: log || description
        });
    }

    completeStep(stepIndex, title, description = '') {
        const progress = Math.round(((stepIndex + 1) / this.totalSteps) * 100);
        this.report({
            stepIndex,
            step: title,
            status: 'finish',
            description,
            progress,
            log: `✅ Hoàn thành: ${title}`
        });
    }

    errorStep(stepIndex, title, error) {
        this.report({
            stepIndex,
            step: title,
            status: 'error',
            description: error,
            progress: Math.round((stepIndex / this.totalSteps) * 100),
            log: `❌ Lỗi: ${error}`
        });
    }

    finish(successCount, failCount) {
        this.report({
            stepIndex: this.totalSteps - 1,
            status: 'finish',
            progress: 100,
            log: `🎉 Hoàn thành! Thành công: ${successCount}, Thất bại: ${failCount}`
        });
    }

    log(message) {
        this.report({
            log: message
        });
    }
}

// ─────────────────────────────────────────────
// Scroll Helpers
// ─────────────────────────────────────────────

async function disableScrollListeners(page) {
    await page.evaluate(() => {
        if (window.__scrollListenersDisabled) return;
        window.__originalAddEventListener = window.addEventListener;
        window.addEventListener = function (type, listener, options) {
            if (type === 'scroll' || type === 'wheel' || type === 'touchmove') {
                return;
            }
            return window.__originalAddEventListener.call(this, type, listener, options);
        };
        window.__scrollListenersDisabled = true;
    });
}

async function enableScrollListeners(page) {
    await page.evaluate(() => {
        if (!window.__scrollListenersDisabled) return;
        if (window.__originalAddEventListener) {
            window.addEventListener = window.__originalAddEventListener;
            window.__scrollListenersDisabled = false;
        }
    });
}

async function lockScroll(page, currentScrollY = null) {
    await page.evaluate((scrollY) => {
        const y = scrollY !== null ? scrollY : window.scrollY;
        window.__lockedScrollY = y;
        window.__lockedScrollX = window.scrollX;
        document.documentElement.style.setProperty('overflow', 'hidden', 'important');
        document.body.style.setProperty('overflow', 'hidden', 'important');
        document.body.style.position = 'fixed';
        document.body.style.top = `-${y}px`;
        document.body.style.left = `-${window.__lockedScrollX}px`;
        document.body.style.width = '100%';
    }, currentScrollY);
}

async function unlockScroll(page) {
    await page.evaluate(() => {
        const y = window.__lockedScrollY || 0;
        const x = window.__lockedScrollX || 0;
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.left = '';
        document.body.style.width = '';
        document.documentElement.style.removeProperty('overflow');
        document.body.style.removeProperty('overflow');
        window.scrollTo({ top: y, left: x, behavior: 'instant' });
    });
    await page.evaluate(() =>
        new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    );
    await page.waitForTimeout(300);
}

async function scrollToElement(page, elementHandle, waitMs = 800) {
    await disableScrollListeners(page);

    const scrollInfo = await page.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        const absoluteTop = rect.top + window.scrollY;
        const currentScrollY = window.scrollY;
        let targetY = absoluteTop - 180;
        const maxScrollY = document.body.scrollHeight - window.innerHeight;
        targetY = Math.max(0, Math.min(targetY, maxScrollY));
        return { currentScrollY, targetY, needsScroll: Math.abs(targetY - currentScrollY) > 5 };
    }, elementHandle);

    if (!scrollInfo.needsScroll) {
        await enableScrollListeners(page);
        await lockScroll(page, scrollInfo.currentScrollY);
        return scrollInfo.currentScrollY;
    }

    await page.evaluate((targetY) => {
        window.scrollTo({ top: targetY, left: 0, behavior: 'instant' });
        return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }, scrollInfo.targetY);

    await page.waitForTimeout(waitMs);
    await lockScroll(page, scrollInfo.targetY);
    await enableScrollListeners(page);

    return scrollInfo.targetY;
}

async function scrollToTop(page, waitMs = 800) {
    await page.evaluate(() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    await page.waitForTimeout(waitMs);
}

// ─────────────────────────────────────────────
// Main Automation Class
// ─────────────────────────────────────────────

class YouTubeAutomation {
    constructor(config) {
        this.config = config;
        this.browser = null;
        this.page = null;
        this.progress = new ProgressReporter();
    }

    async init() {
        this.progress.startStep(0, 'Khởi tạo', 'Đang khởi động browser...');

        try {
            this.browser = await chromium.launchPersistentContext(
                `${this.config.chromeUserDataDir}\\${this.config.chromeProfileName}`,
                {
                    channel: 'chrome',
                    headless: false,
                    slowMo: this.config.slowMo,
                    viewport: { width: 1280, height: 720 },
                    args: ['--disable-blink-features=AutomationControlled']
                }
            );
            this.page = this.browser.pages()[0] || await this.browser.newPage();

            this.progress.completeStep(0, 'Khởi tạo', 'Browser đã sẵn sàng');
        } catch (error) {
            this.progress.errorStep(0, 'Khởi tạo', error.message);
            throw error;
        }
    }

    async navigateToPlaylist() {
        this.progress.startStep(1, 'Điều hướng', 'Đang mở trang playlist...');

        const url = `https://studio.youtube.com/playlist/${this.config.playlistId}/videos`;
        await this.page.goto(url, { waitUntil: 'networkidle' });

        await this.page.evaluate(() => {
            document.documentElement.style.overflowY = 'scroll';
        });

        this.progress.completeStep(1, 'Điều hướng', 'Đã vào trang playlist');
    }

    async checkLogin() {
        this.progress.log('🔐 Kiểm tra đăng nhập...');

        await this.page.waitForTimeout(1000);
        const currentUrl = this.page.url();

        if (currentUrl.includes('accounts.google.com') || currentUrl.includes('login')) {
            this.progress.log('⚠️ Chưa đăng nhập! Vui lòng đăng nhập...');
            await this.page.waitForURL('**/studio.youtube.com/**', { timeout: 300000 });
            this.progress.log('✅ Đã đăng nhập thành công!');
        } else {
            this.progress.log('✅ Đã đăng nhập');
        }
    }

    async getPrivateVideos() {
        this.progress.startStep(2, 'Xử lý videos', 'Đang tìm videos private...');

        await this.page.waitForSelector('ytcp-video-row', { timeout: 10000 });
        await this.page.waitForTimeout(500);

        this.progress.log('📜 Scroll để load hết videos...');
        let previousCount = 0;
        let scrollAttempts = 0;

        while (scrollAttempts < 10) {
            const currentCount = await this.page.$$eval('ytcp-video-row', rows => rows.length);
            if (currentCount === previousCount) break;
            previousCount = currentCount;

            await this.page.evaluate(() => {
                window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' });
                return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            });

            await this.page.waitForTimeout(600);
            scrollAttempts++;
        }

        const videos = await this.page.$$eval('ytcp-video-row', (rows) => {
            return Array.from(rows).map((row, index) => {
                const labelSpan = row.querySelector('span.label-span.style-scope.ytcp-video-row');
                const visibilityText = labelSpan ? labelSpan.textContent.trim() : '';
                const isPrivate = visibilityText === 'Riêng tư' || visibilityText === 'Private';
                const titleElement = row.querySelector('[id*="video-title"]');
                const title = titleElement ? titleElement.textContent.trim() : `Video ${index + 1}`;
                return { index, title, isPrivate, visibilityText };
            });
        });

        const privateVideos = videos.filter(v => v.isPrivate);

        this.progress.completeStep(2, 'Xử lý videos', `Tìm thấy ${privateVideos.length} videos private`);

        await scrollToTop(this.page, 500);
        return privateVideos;
    }

    // ─────────────────────────────────────────────
    // FIX: Dọn sạch state sau mỗi video
    // ─────────────────────────────────────────────

    async waitForPanelClosed() {
        await this.page.evaluate(() => {
            document.querySelectorAll('tp-yt-iron-overlay-backdrop').forEach(el => el.remove());
            document.querySelectorAll('ytcp-video-section-dialog').forEach(el => el.remove());
            document.querySelectorAll('ytcp-privacy-settings-dialog').forEach(el => el.remove());
        });
        await this.page.waitForTimeout(500);
    }

    // Helper chờ input xuất hiện
    async waitForEmailInput(maxWaitMs = 10000) {
        const interval = 500;
        const maxTries = maxWaitMs / interval;

        for (let i = 0; i < maxTries; i++) {
            const found = await this.page.evaluate(() => {
                const input = [...document.querySelectorAll('input[aria-label="Người được mời"]')]
                    .filter(el => el.offsetParent !== null)[0];
                return !!input;
            });
            if (found) return;
            await this.page.waitForTimeout(interval);
        }
        throw new Error('Input email không xuất hiện sau ' + maxWaitMs + 'ms');
    }

    async addEmailsToVideo(videoIndex, videoTitle, currentVideoNum, totalVideos) {
        this.progress.updateStep(
            3,
            `Video ${currentVideoNum}/${totalVideos}: ${videoTitle}`,
            `🎬 Xử lý video ${currentVideoNum}/${totalVideos}: ${videoTitle}`
        );

        try {
            const videoRows = await this.page.$$('ytcp-video-row');
            if (!videoRows[videoIndex]) {
                throw new Error(`Không tìm thấy video row tại index ${videoIndex}`);
            }

            const videoRow = videoRows[videoIndex];

            // Scroll đến row để force YouTube render đầy đủ
            await videoRow.scrollIntoViewIfNeeded();
            await this.page.waitForTimeout(1500);

            // Click "Riêng tư"
            const editableDiv = await videoRow.$('div.icon-text-edit-triangle-wrap.editable');
            if (editableDiv) {
                await editableDiv.click();
            } else {
                const privateSpan = await videoRow.$('span.label-span');
                if (privateSpan) await privateSpan.click();
                else throw new Error('Không thể click vào visibility section');
            }

            await this.page.waitForTimeout(2000); // chờ panel mở

            // Xóa backdrop
            await this.page.evaluate(() => {
                document.querySelectorAll('tp-yt-iron-overlay-backdrop').forEach(bd => bd.remove());
            });

            // Click "Chỉnh sửa"
            await this.page.evaluate(() => {
                const btns = [...document.querySelectorAll('button[aria-label="Chỉnh sửa"]')]
                    .filter(b => b.offsetParent !== null);
                if (btns[0]) btns[0].click();
            });

            await this.page.waitForTimeout(3000); // chờ form email mở

            // Fill từng email
            for (const email of this.config.emails) {
                await this.page.evaluate((email) => {
                    const input = [...document.querySelectorAll('input[aria-label="Người được mời"]')]
                        .filter(el => el.offsetParent !== null)[0];
                    if (!input) throw new Error('Input email không tìm thấy');
                    input.focus();
                    input.value = email;
                    input.dispatchEvent(new Event('input', { bubbles: true }));
                }, email);

                await this.page.waitForTimeout(500);

                await this.page.evaluate(() => {
                    const input = [...document.querySelectorAll('input[aria-label="Người được mời"]')]
                        .filter(el => el.offsetParent !== null)[0];
                    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, bubbles: true }));
                    input.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', keyCode: 13, bubbles: true }));
                });

                await this.page.waitForTimeout(1500); // chờ email thành chip
                this.progress.log(`  ✅ Đã thêm: ${email}`);
            }

            await this.page.waitForTimeout(1000);

            // Click "Xong"
            await this.page.evaluate(() => {
                const btns = [...document.querySelectorAll('button[aria-label="Xong"]')]
                    .filter(b => b.offsetParent !== null);
                if (btns[0]) btns[0].click();
            });

            await this.page.waitForTimeout(1500);

            // Click "Lưu"
            await this.page.evaluate(() => {
                const btns = [...document.querySelectorAll('button[aria-label="Lưu"]')]
                    .filter(b => b.offsetParent !== null && !b.disabled);
                if (btns[0]) btns[0].click();
            });

            await this.page.waitForTimeout(3000); // chờ save xong
            return true;

        } catch (error) {
            this.progress.log(`❌ Lỗi video ${currentVideoNum}: ${error.message}`);
            return false;
        }
    }

    async run() {
        try {
            await this.init();
            await this.navigateToPlaylist();
            await this.checkLogin();

            const privateVideos = await this.getPrivateVideos();

            if (privateVideos.length === 0) {
                this.progress.log('ℹ️ Không có video private nào');
                this.progress.finish(0, 0);
                return;
            }

            this.progress.startStep(3, 'Thêm emails', `Bắt đầu xử lý ${privateVideos.length} videos...`);

            let successCount = 0;
            let failCount = 0;

            for (let i = 0; i < privateVideos.length; i++) {
                const video = privateVideos[i];
                const success = await this.addEmailsToVideo(
                    video.index,
                    video.title,
                    i + 1,
                    privateVideos.length
                );

                // Trong run(), sau mỗi video
                if (success) successCount++;
                else failCount++;

                await this.page.keyboard.press('Escape');
                await this.page.waitForTimeout(500);
                await this.waitForPanelClosed();

                // Delay tự nhiên như người dùng - quan sát kết quả rồi mới tiếp
                await this.page.waitForTimeout(2000);

                await scrollToTop(this.page, 1000);

                // Chờ page ổn định hẳn
                await this.page.waitForTimeout(1500);
            }

            this.progress.completeStep(3, 'Thêm emails', `Đã xử lý ${privateVideos.length} videos`);
            this.progress.finish(successCount, failCount);

        } catch (error) {
            this.progress.errorStep(4, 'Hoàn thành', error.message);
        } finally {
            if (this.browser) {
                await this.page.waitForTimeout(2000);
                await this.browser.close();
            }
        }
    }
}

// Run automation
const automation = new YouTubeAutomation(CONFIG);
automation.run();