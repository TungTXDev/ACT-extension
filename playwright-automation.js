/**
 * Playwright Automation với Progress Tracking
 */

import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let CONFIG;
const configPath = path.join(__dirname, '../BE/playwright-config.json');
try {
    CONFIG = JSON.parse(fs.readFileSync(configPath, 'utf8'));
} catch {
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

class ProgressReporter {
    constructor() { this.totalSteps = 5; }
    report(data) { console.log(`[PROGRESS] ${JSON.stringify(data)}`); }
    startStep(stepIndex, title, description = '') {
        this.report({ stepIndex, step: title, status: 'process', description, progress: Math.round((stepIndex / this.totalSteps) * 100), log: `Bắt đầu: ${title}` });
    }
    completeStep(stepIndex, title, description = '') {
        this.report({ stepIndex, step: title, status: 'finish', description, progress: Math.round(((stepIndex + 1) / this.totalSteps) * 100), log: `Hoàn thành: ${title}` });
    }
    errorStep(stepIndex, title, error) {
        this.report({ stepIndex, step: title, status: 'error', description: error, progress: Math.round((stepIndex / this.totalSteps) * 100), log: `Lỗi: ${error}` });
    }
    finish(s, f) {
        this.report({ stepIndex: this.totalSteps - 1, status: 'finish', progress: 100, log: `Hoàn thành! Thành công: ${s}, Thất bại: ${f}` });
    }
    log(msg) { this.report({ log: msg }); }
}

async function scrollToTop(page, waitMs = 600) {
    await page.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: 'instant' }));
    await page.waitForTimeout(waitMs);
}

async function hardResetUI(page) {
    for (let i = 0; i < 3; i++) {
        try { await page.keyboard.press('Escape'); } catch (_) { }
        await page.waitForTimeout(150);
    }
    await page.evaluate(() => {
        ['tp-yt-iron-overlay-backdrop', 'ytcp-video-section-dialog',
            'ytcp-privacy-settings-dialog', 'ytcp-video-visibility-edit-popup']
            .forEach(sel => document.querySelectorAll(sel).forEach(el => el.remove()));
    });
    await page.waitForTimeout(600);
}

async function waitVisible(page, selector, timeout = 15000) {
    await page.waitForFunction(
        (sel) => !!([...document.querySelectorAll(sel)].find(e => e.offsetParent !== null)),
        selector, { timeout }
    );
}

async function safeClick(page, selector, timeout = 15000) {
    await waitVisible(page, selector, timeout);
    await page.evaluate(() =>
        document.querySelectorAll('tp-yt-iron-overlay-backdrop').forEach(el => el.remove())
    );
    await page.evaluate((sel) => {
        const el = [...document.querySelectorAll(sel)].find(e => e.offsetParent !== null);
        if (!el) throw new Error(`safeClick: không tìm thấy "${sel}"`);
        el.click();
    }, selector);
}

async function retry(fn, retries = 3, delay = 1500) {
    let lastError;
    for (let i = 0; i < retries; i++) {
        try { return await fn(); }
        catch (err) {
            lastError = err;
            console.log(`Retry ${i + 1}/${retries}: ${err.message}`);
            await new Promise(r => setTimeout(r, delay));
        }
    }
    throw lastError;
}

class YouTubeAutomation {
    constructor(config) {
        this.config = config;
        this.browser = null;
        this.page = null;
        this.progress = new ProgressReporter();
    }

    async init() {
        this.progress.startStep(0, 'Khởi tạo', 'Đang khởi động browser...');
        this.browser = await chromium.launchPersistentContext(
            `${this.config.chromeUserDataDir}\\${this.config.chromeProfileName}`,
            { channel: 'chrome', headless: false, slowMo: this.config.slowMo, viewport: { width: 1280, height: 720 }, args: ['--disable-blink-features=AutomationControlled'] }
        );
        this.page = this.browser.pages()[0] || await this.browser.newPage();
        this.progress.completeStep(0, 'Khởi tạo', 'Browser đã sẵn sàng');
    }

    async navigateToPlaylist() {
        this.progress.startStep(1, 'Điều hướng', 'Đang mở trang playlist...');
        await this.page.goto(`https://studio.youtube.com/playlist/${this.config.playlistId}/videos`, { waitUntil: 'networkidle' });
        this.progress.completeStep(1, 'Điều hướng', 'Đã vào trang playlist');
    }

    async checkLogin() {
        this.progress.log('Kiểm tra đăng nhập...');
        await this.page.waitForTimeout(1000);
        const url = this.page.url();
        if (url.includes('accounts.google.com') || url.includes('login')) {
            await this.page.waitForURL('**/studio.youtube.com/**', { timeout: 300000 });
        }
        this.progress.log('Đã đăng nhập');
    }

    async getPrivateVideos() {
        this.progress.startStep(2, 'Xử lý videos', 'Đang tìm videos private...');
        await this.page.waitForSelector('ytcp-video-row', { timeout: 10000 });
        await this.page.waitForTimeout(500);

        let prev = 0, attempts = 0;
        while (attempts < 10) {
            const cur = await this.page.$$eval('ytcp-video-row', r => r.length);
            if (cur === prev) break;
            prev = cur;
            await this.page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
            await this.page.waitForTimeout(600);
            attempts++;
        }

        const videos = await this.page.$$eval('ytcp-video-row', rows =>
            rows.map((row, i) => {
                const label = row.querySelector('span.label-span.style-scope.ytcp-video-row');
                const vis = label ? label.textContent.trim() : '';
                const titleEl = row.querySelector('[id*="video-title"]');
                return {
                    index: i,
                    title: titleEl ? titleEl.textContent.trim() : `Video ${i + 1}`,
                    isPrivate: vis === 'Riêng tư' || vis === 'Private',
                };
            })
        );

        const privateVideos = videos.filter(v => v.isPrivate);
        this.progress.completeStep(2, 'Xử lý videos', `Tìm thấy ${privateVideos.length} videos private`);
        await scrollToTop(this.page, 500);
        return privateVideos;
    }

    async findRow(videoTitle) {
        await this.page.waitForSelector('ytcp-video-row', { timeout: 10000 });
        return this.page.evaluate((title) => {
            const row = [...document.querySelectorAll('ytcp-video-row')]
                .find(r => r.querySelector('[id*="video-title"]')?.textContent.trim() === title);
            if (!row) return false;
            row.scrollIntoView({ behavior: 'instant', block: 'center' });
            return true;
        }, videoTitle);
    }

    async processVideo(videoTitle, num, total) {
        return await retry(async () => {
            this.progress.log(`Video ${num}/${total}: ${videoTitle}`);

            await hardResetUI(this.page);
            await scrollToTop(this.page, 500);

            // STEP 1 — Tìm row
            const found = await this.findRow(videoTitle);
            if (!found) throw new Error(`Không tìm thấy row: "${videoTitle}"`);
            await this.page.waitForTimeout(400);

            // STEP 2 — Click visibility button
            const clicked = await this.page.evaluate((title) => {
                const row = [...document.querySelectorAll('ytcp-video-row')]
                    .find(r => r.querySelector('[id*="video-title"]')?.textContent.trim() === title);
                if (!row) return 'no-row';
                const btn = row.querySelector('div.icon-text-edit-triangle-wrap.editable')
                    || row.querySelector('span.label-span');
                if (!btn) return 'no-target';
                btn.click();
                return btn.tagName;
            }, videoTitle);
            if (clicked === 'no-row' || clicked === 'no-target')
                throw new Error(`Click visibility thất bại: ${clicked}`);

            await this.page.waitForTimeout(1200);

            // STEP 3 — Detect UI state và click đúng nút
            // YouTube hiển thị 2 trường hợp:
            //   TH1: "Chỉnh sửa"     → video chưa có email → click để mở form
            //   TH2: "Chia sẻ riêng tư" → video đã có email → click để mở form
            const uiState = await this.page.evaluate(() => {
                const visible = (sel) => [...document.querySelectorAll(sel)]
                    .find(e => e.offsetParent !== null);
                return {
                    hasEditBtn: !!visible('button[aria-label="Chỉnh sửa"]'),
                    hasShareBtn: !!visible('button[aria-label="Chia sẻ riêng tư"]'),
                    hasEmailInput: !!visible('input[aria-label="Người được mời"]'),
                };
            });

            console.log(`  [STEP 3] UI state:`, JSON.stringify(uiState));

            if (uiState.hasEditBtn) {
                // Video chưa có email — flow bình thường
                await safeClick(this.page, 'button[aria-label="Chỉnh sửa"]');
                console.log('  [STEP 3] Clicked Chỉnh sửa');
            } else if (uiState.hasShareBtn) {
                // Video đã có email → click "Chia sẻ riêng tư" để mở form thêm email
                await safeClick(this.page, 'button[aria-label="Chia sẻ riêng tư"]');
                console.log('  [STEP 3] Clicked Chia sẻ riêng tư');
            } else if (uiState.hasEmailInput) {
                // Form đã mở sẵn
                console.log('  [STEP 3] Form đã mở sẵn');
            } else {
                throw new Error('Không tìm thấy nút mở form email (Chỉnh sửa / Chia sẻ riêng tư)');
            }

            // STEP 4 — Chờ input email
            await waitVisible(this.page, 'input[aria-label="Người được mời"]');
            console.log('  [STEP 4] Input email visible');

            // STEP 5 — Nhập email
            for (const email of this.config.emails) {
                await this.page.evaluate((email) => {
                    const input = [...document.querySelectorAll('input[aria-label="Người được mời"]')]
                        .find(el => el.offsetParent !== null);
                    if (!input) throw new Error('Không tìm thấy input email');
                    input.focus();
                    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')
                        .set.call(input, email);
                    input.dispatchEvent(new Event('input', { bubbles: true }));
                    input.dispatchEvent(new Event('change', { bubbles: true }));
                }, email);
                await this.page.keyboard.press('Enter');
                await this.page.waitForTimeout(800); // Tăng thời gian chờ

                // Verify email đã được thêm vào list
                const emailAdded = await this.page.evaluate((email) => {
                    const chips = [...document.querySelectorAll('ytcp-chip-bar ytcp-chip')];
                    return chips.some(chip => chip.textContent.includes(email));
                }, email);

                if (!emailAdded) {
                    throw new Error(`Email ${email} không được thêm vào list`);
                }

                this.progress.log(`${email}`);
            }

            // Chờ thêm để đảm bảo UI đã update
            await this.page.waitForTimeout(1000);

            // STEP 6 — Click Xong
            await safeClick(this.page, 'button[aria-label="Xong"]');
            console.log('  [STEP 6] Xong');

            // STEP 7 — Click Lưu
            await waitVisible(this.page, 'button[aria-label="Lưu"]:not([disabled])');
            await safeClick(this.page, 'button[aria-label="Lưu"]:not([disabled])');
            console.log('  [STEP 7] Clicked Lưu');

            // Chờ button Lưu biến mất hoặc disabled (đang xử lý)
            await this.page.waitForFunction(() => {
                const saveBtn = [...document.querySelectorAll('button[aria-label="Lưu"]')]
                    .find(el => el.offsetParent !== null);
                return !saveBtn || saveBtn.disabled;
            }, { timeout: 5000 }).catch(() => {
                console.log('  [STEP 7] Button Lưu không disabled, tiếp tục...');
            });

            // STEP 8 — Chờ dialog đóng HOÀN TOÀN
            await this.page.waitForFunction(() => {
                const dlg = document.querySelector('ytcp-privacy-settings-dialog');
                return !dlg || dlg.offsetParent === null;
            }, { timeout: 20000 });
            console.log('  [STEP 8] Dialog đóng');

            // Chờ thêm để YouTube server xử lý
            await this.page.waitForTimeout(2000);

            await this.page.waitForSelector('ytcp-video-row', { timeout: 10000 });
            await this.page.waitForTimeout(1500); // Tăng thời gian chờ UI stable

            // Verify email đã được lưu bằng cách check lại video
            const verified = await this.page.evaluate((title) => {
                const row = [...document.querySelectorAll('ytcp-video-row')]
                    .find(r => r.querySelector('[id*="video-title"]')?.textContent.trim() === title);
                if (!row) return false;

                // Check xem có text "Chia sẻ riêng tư" không (có nghĩa là đã có email)
                const shareBtn = row.querySelector('button[aria-label="Chia sẻ riêng tư"]');
                return !!shareBtn;
            }, videoTitle);

            if (!verified) {
                console.log('Không verify được email đã lưu, có thể cần kiểm tra lại');
            } else {
                console.log('Verified: Email đã được lưu');
            }

            this.progress.log(`Done`);
            return true;

        }, 3, 1500);
    }

    async run() {
        try {
            await this.init();
            await this.navigateToPlaylist();
            await this.checkLogin();

            const privateVideos = await this.getPrivateVideos();
            if (privateVideos.length === 0) {
                this.progress.log('Không có video private nào');
                this.progress.finish(0, 0);
                return;
            }

            this.progress.startStep(3, 'Thêm emails', `Bắt đầu xử lý ${privateVideos.length} videos...`);
            let ok = 0, fail = 0;

            for (let i = 0; i < privateVideos.length; i++) {
                const video = privateVideos[i];
                try {
                    await this.processVideo(video.title, i + 1, privateVideos.length);
                    ok++;
                } catch (err) {
                    this.progress.log(`  "${video.title}": ${err.message}`);
                    fail++;
                }
                await hardResetUI(this.page);
                await scrollToTop(this.page, 500);
            }

            this.progress.completeStep(3, 'Thêm emails', `Đã xử lý ${privateVideos.length} videos`);
            this.progress.finish(ok, fail);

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

new YouTubeAutomation(CONFIG).run();