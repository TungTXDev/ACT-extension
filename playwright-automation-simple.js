/**
 * Playwright Automation với Progress Tracking
 * Phiên bản dùng MutationObserver - không timeout mù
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
        this.report({ stepIndex, step: title, status: 'process', description, progress, log: `🚀 Bắt đầu: ${title}` });
    }

    updateStep(stepIndex, description, log = null) {
        const progress = Math.round((stepIndex / this.totalSteps) * 100);
        this.report({ stepIndex, status: 'process', description, progress, log: log || description });
    }

    completeStep(stepIndex, title, description = '') {
        const progress = Math.round(((stepIndex + 1) / this.totalSteps) * 100);
        this.report({ stepIndex, step: title, status: 'finish', description, progress, log: `✅ Hoàn thành: ${title}` });
    }

    errorStep(stepIndex, title, error) {
        this.report({ stepIndex, step: title, status: 'error', description: error, progress: Math.round((stepIndex / this.totalSteps) * 100), log: `❌ Lỗi: ${error}` });
    }

    finish(successCount, failCount) {
        this.report({ stepIndex: this.totalSteps - 1, status: 'finish', progress: 100, log: `🎉 Hoàn thành! Thành công: ${successCount}, Thất bại: ${failCount}` });
    }

    log(message) {
        this.report({ log: message });
    }
}

// ─────────────────────────────────────────────
// Scroll Helpers
// ─────────────────────────────────────────────

async function scrollToTop(page, waitMs = 800) {
    await page.evaluate(() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    await page.waitForTimeout(waitMs);
}

// ─────────────────────────────────────────────
// MutationObserver Helpers
// ─────────────────────────────────────────────

/**
 * Inject MutationObserver vào page, lắng nghe cho đến khi
 * selector xuất hiện visible thì set window[flagName] = true
 */
async function injectObserver(page, flagName, selector) {
    await page.evaluate(({ flagName, selector }) => {
        // Reset flag và cleanup observer cũ nếu có
        window[flagName] = false;
        if (window[flagName + '_observer']) {
            window[flagName + '_observer'].disconnect();
            delete window[flagName + '_observer'];
        }

        // Check ngay nếu element đã có sẵn
        const existing = [...document.querySelectorAll(selector)]
            .filter(el => el.offsetParent !== null)[0];
        if (existing) {
            window[flagName] = true;
            return;
        }

        // Chưa có thì observe DOM changes
        const observer = new MutationObserver(() => {
            const el = [...document.querySelectorAll(selector)]
                .filter(el => el.offsetParent !== null)[0];
            if (el) {
                window[flagName] = true;
                observer.disconnect();
                delete window[flagName + '_observer'];
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['style', 'class']
        });

        window[flagName + '_observer'] = observer;
    }, { flagName, selector });
}

/**
 * Chờ flag được set true bởi MutationObserver, rồi reset
 */
async function waitForFlag(page, flagName, timeout = 15000) {
    await page.waitForFunction(
        (flag) => window[flag] === true,
        flagName,
        { timeout }
    );
    await page.evaluate((flagName) => {
        if (window[flagName + '_observer']) {
            window[flagName + '_observer'].disconnect();
            delete window[flagName + '_observer'];
        }
        window[flagName] = false;
    }, flagName);
}

/**
 * Click element visible đầu tiên khớp selector
 * Bỏ qua các element cũ ẩn còn sót trong DOM
 */
async function clickVisible(page, selector) {
    await page.evaluate((selector) => {
        const el = [...document.querySelectorAll(selector)]
            .filter(el => el.offsetParent !== null)[0];
        if (el) el.click();
        else throw new Error(`Không tìm thấy element visible: ${selector}`);
    }, selector);
}

/**
 * Dọn sạch toàn bộ panel/dialog cũ còn trong DOM
 */
async function hardResetUI(page) {
    await page.evaluate(() => {
        // remove tất cả dialog/overlay
        document.querySelectorAll(`
            tp-yt-iron-overlay-backdrop,
            ytcp-video-section-dialog,
            ytcp-privacy-settings-dialog
        `).forEach(el => el.remove());

        // reset observer
        Object.keys(window)
            .filter(k => k.includes('__'))
            .forEach(k => delete window[k]);
    });

    // spam ESC để chắc chắn đóng UI
    for (let i = 0; i < 3; i++) {
        try { await page.keyboard.press('Escape'); } catch (_) { }
        await page.waitForTimeout(200);
    }

    await page.waitForTimeout(500);
}

async function retry(fn, retries = 3, delay = 1000) {
    let lastError;
    for (let i = 0; i < retries; i++) {
        try {
            return await fn();
        } catch (err) {
            lastError = err;
            console.log(`🔁 Retry ${i + 1}/${retries}: ${err.message}`);
            await new Promise(res => setTimeout(res, delay));
        }
    }
    throw lastError;
}

async function safeClick(page, selector) {
    await retry(async () => {

        // chờ overlay biến mất
        await page.evaluate(() => {
            document.querySelectorAll('tp-yt-iron-overlay-backdrop')
                .forEach(el => el.remove());
        });

        const success = await page.evaluate((selector) => {
            const el = [...document.querySelectorAll(selector)]
                .find(el => el.offsetParent !== null);
            if (!el) return false;
            el.click();
            return true;
        }, selector);

        if (!success) throw new Error(`Không click được: ${selector}`);
    });
}

async function waitVisible(page, selector, timeout = 15000) {
    await page.waitForFunction((selector) => {
        const el = [...document.querySelectorAll(selector)]
            .find(el => el.offsetParent !== null);
        return !!el;
    }, selector, { timeout });
}

async function waitNoOverlay(page) {
    await page.waitForFunction(() => {
        const backdrop = document.querySelector('tp-yt-iron-overlay-backdrop.opened');
        return !backdrop;
    }, { timeout: 10000 });
}

async function removeOverlay(page) {
    await page.evaluate(() => {
        document.querySelectorAll('tp-yt-iron-overlay-backdrop')
            .forEach(el => el.remove());
    });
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

    async processVideo(videoIndex, videoTitle, currentVideoNum, totalVideos) {
        return await retry(async () => {

            this.progress.log(`🎬 Video ${currentVideoNum}/${totalVideos}: ${videoTitle}`);

            // luôn lấy DOM mới
            const videoRows = await this.page.$$('ytcp-video-row');
            const videoRow = videoRows[videoIndex];
            if (!videoRow) throw new Error('Không tìm thấy video row');

            await videoRow.scrollIntoViewIfNeeded();
            await this.page.waitForTimeout(500);

            // ───────── STEP 1: mở visibility panel ─────────
            const editableDiv = await videoRow.$('div.icon-text-edit-triangle-wrap.editable');
            if (editableDiv) {
                await editableDiv.click();
            } else {
                const privateSpan = await videoRow.$('span.label-span');
                if (privateSpan) await privateSpan.click();
                else throw new Error('Không click được visibility');
            }

            // chờ nút "Chỉnh sửa"
            await waitVisible(this.page, 'button[aria-label="Chỉnh sửa"]');

            // ───────── STEP 2: mở form email ─────────
            await safeClick(this.page, 'button[aria-label="Chỉnh sửa"]');

            await waitVisible(this.page, 'input[aria-label="Người được mời"]');

            // ───────── STEP 3: nhập email ─────────
            for (const email of this.config.emails) {

                await this.page.evaluate((email) => {
                    const input = [...document.querySelectorAll('input[aria-label="Người được mời"]')]
                        .find(el => el.offsetParent !== null);

                    if (!input) throw new Error('Không tìm thấy input email');

                    input.focus();

                    const setter = Object.getOwnPropertyDescriptor(
                        window.HTMLInputElement.prototype,
                        'value'
                    ).set;

                    setter.call(input, email);

                    input.dispatchEvent(new Event('input', { bubbles: true }));
                    input.dispatchEvent(new Event('change', { bubbles: true }));
                }, email);

                // hành vi user thật
                await this.page.keyboard.press('Enter');
                await this.page.keyboard.press('Tab'); // 🔥 bắt buộc để confirm chip

                await this.page.waitForTimeout(500);

                this.progress.log(`  ✅ ${email}`);
            }

            // ───────── STEP 4: click Xong ─────────
            await safeClick(this.page, 'button[aria-label="Xong"]');

            // ───────── STEP 5: chờ và click Lưu ─────────
            await waitVisible(this.page, 'button[aria-label="Lưu"]:not([disabled])');

            await safeClick(this.page, 'button[aria-label="Lưu"]:not([disabled])');
            await this.page.waitForTimeout(800);
            // ───────── STEP 6: chờ dialog đóng thật ─────────
            await this.page.waitForFunction(() => {
                const dlg = document.querySelector('ytcp-privacy-settings-dialog');
                return !dlg || dlg.offsetParent === null;
            }, { timeout: 15000 });

            this.progress.log(`  💾 Done`);

            return true;

        }, 3);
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
                const success = await this.processVideo(
                    video.index,
                    video.title,
                    i + 1,
                    privateVideos.length
                );

                if (success) successCount++;
                else failCount++;

                // Dọn sạch state sau mỗi video
                try { await this.page.keyboard.press('Escape'); } catch (_) { }
                await this.page.waitForTimeout(500);
                await hardResetUI(this.page);

                // Delay tự nhiên rồi scroll về đầu
                await this.page.waitForTimeout(1500);
                await scrollToTop(this.page, 800);
                await this.page.waitForTimeout(1000);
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