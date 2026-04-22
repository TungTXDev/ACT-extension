/**
 * Extract relevant HTML để debug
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
        chromeUserDataDir: 'C:\\Users\\Acer\\AppData\\Local\\Google\\Chrome\\User Data',
        chromeProfileName: 'Default'
    };
}

async function extractHTML() {
    console.log('🚀 Khởi động browser...');
    
    const browser = await chromium.launchPersistentContext(
        `${CONFIG.chromeUserDataDir}\\${CONFIG.chromeProfileName}`,
        {
            channel: 'chrome',
            headless: false,
            slowMo: 100,
            viewport: { width: 1280, height: 720 }
        }
    );
    
    const page = browser.pages()[0] || await browser.newPage();
    
    console.log('📂 Mở playlist...');
    const url = `https://studio.youtube.com/playlist/${CONFIG.playlistId}/videos`;
    await page.goto(url, { waitUntil: 'networkidle' });
    
    await page.waitForTimeout(2000);
    
    console.log('🔍 Tìm video private đầu tiên...');
    await page.waitForSelector('ytcp-video-row');
    
    const privateVideoIndex = await page.evaluate(() => {
        const rows = Array.from(document.querySelectorAll('ytcp-video-row'));
        for (let i = 0; i < rows.length; i++) {
            const labelSpan = rows[i].querySelector('span.label-span');
            const text = labelSpan ? labelSpan.textContent.trim() : '';
            if (text === 'Riêng tư' || text === 'Private') {
                return i;
            }
        }
        return -1;
    });
    
    if (privateVideoIndex === -1) {
        console.log('❌ Không tìm thấy video private');
        await browser.close();
        return;
    }
    
    console.log(`✅ Tìm thấy video private tại index ${privateVideoIndex}`);
    
    // Extract HTML của video row
    const videoRowHTML = await page.evaluate((index) => {
        const 