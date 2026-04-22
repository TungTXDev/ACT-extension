/**
 * Content Script cho YouTube Studio
 * Tự động thao tác trên YouTube
 */

console.log('🎬 YouTube Automation Content Script loaded');

// YouTube Automation Class (inline để không cần import)
class YouTubeAutomation {
    constructor() {
        this.currentStep = 0;
        this.maxRetries = 10;
        this.retryDelay = 1000;
    }

    async waitForElement(selector, timeout = 10000) {
        const startTime = Date.now();
        while (Date.now() - startTime < timeout) {
            const element = document.querySelector(selector);
            if (element) return element;
            await this.sleep(500);
        }
        throw new Error(`Không tìm thấy element: ${selector}`);
    }

    async waitForAnyElement(selectors, timeout = 10000) {
        const startTime = Date.now();
        while (Date.now() - startTime < timeout) {
            for (const selector of selectors) {
                const element = document.querySelector(selector);
                if (element) return { element, selector };
            }
            await this.sleep(500);
        }
        throw new Error(`Không tìm thấy element nào`);
    }

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // Tìm element chứa text cụ thể
    findElementByText(text, tag = '*') {
        const elements = document.querySelectorAll(tag);
        for (const element of elements) {
            if (element.textContent.trim().toLowerCase().includes(text.toLowerCase())) {
                return element;
            }
        }
        return null;
    }

    // Tìm element có text chính xác (không có text con)
    findElementByExactText(text, tag = '*') {
        const elements = document.querySelectorAll(tag);
        for (const element of elements) {
            // Lấy text trực tiếp của element (không bao gồm children)
            const directText = Array.from(element.childNodes)
                .filter(node => node.nodeType === Node.TEXT_NODE)
                .map(node => node.textContent.trim())
                .join(' ');

            if (directText.toLowerCase() === text.toLowerCase() ||
                element.textContent.trim().toLowerCase() === text.toLowerCase()) {
                return element;
            }
        }
        return null;
    }

    // Tìm và click vào element chứa text
    async clickByText(text, description = '') {
        console.log(`🔍 Tìm và click: "${text}"`);

        // Thử tìm link trước
        let element = this.findElementByText(text, 'a');

        // Nếu không có link, tìm button
        if (!element) {
            element = this.findElementByText(text, 'button');
        }

        // Nếu vẫn không có, tìm bất kỳ element nào
        if (!element) {
            element = this.findElementByText(text);
        }

        if (element) {
            await this.clickElement(element, description || text);
            return true;
        }

        console.log(`❌ Không tìm thấy element với text: "${text}"`);
        return false;
    }

    async clickElement(element, description = '') {
        console.log(`🖱️ Click: ${description}`);
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        await this.sleep(500);
        element.click();
        await this.sleep(1000);
        console.log(`✅ Đã click: ${description}`);
        return true;
    }

    async getChannelId() {
        console.log('🔍 Lấy Channel ID...');

        // Lấy từ URL hiện tại
        const urlMatch = window.location.href.match(/\/channel\/(UC[\w-]+)/);
        if (urlMatch) {
            console.log(`✅ Channel ID: ${urlMatch[1]}`);
            return urlMatch[1];
        }

        // Hoặc tìm trong DOM
        const channelLink = document.querySelector('a[href*="/channel/UC"]');
        if (channelLink) {
            const match = channelLink.href.match(/\/channel\/(UC[\w-]+)/);
            if (match) {
                console.log(`✅ Channel ID: ${match[1]}`);
                return match[1];
            }
        }

        throw new Error('Không tìm thấy Channel ID');
    }

    async navigateToPlaylists() {
        console.log('🚀 Điều hướng trực tiếp đến Playlists...');

        try {
            const channelId = await this.getChannelId();
            const playlistsUrl = `https://studio.youtube.com/channel/${channelId}/content/playlists`;

            console.log(`📍 Đang chuyển đến: ${playlistsUrl}`);
            window.location.href = playlistsUrl;

            // Đợi trang load
            await this.sleep(3000);
            return true;
        } catch (error) {
            console.error('❌ Lỗi khi điều hướng:', error);
            return false;
        }
    }

    async clickYourVideos() {
        console.log('🎥 Bước 1: Click "Video của bạn"...');
        const selectors = [
            'ytcp-navigation-item[aria-label*="Your videos"]',
            'ytcp-navigation-item[aria-label*="Video của bạn"]',
            'a[href*="/channel"]',
            '#menu-item-0'
        ];
        const { element } = await this.waitForAnyElement(selectors);
        await this.clickElement(element, 'Video của bạn');
        await this.sleep(2000);
        return true;
    }

    async clickContentMenu() {
        console.log('📂 Bước 2: Click tab dọc "Nội dung"...');
        const selectors = [
            'a[href*="/content"]',
            'ytcp-navigation-item[aria-label*="Content"]',
            'ytcp-navigation-item[aria-label*="Nội dung"]',
            'tp-yt-paper-tab[aria-label*="Content"]',
            'tp-yt-paper-tab[aria-label*="Nội dung"]',
            '#menu-item-1'
        ];
        const { element } = await this.waitForAnyElement(selectors);
        await this.clickElement(element, 'Tab Nội dung');
        await this.sleep(2000);
        return true;
    }

    async clickPlaylistsTab() {
        console.log('📋 Bước 3: Click tab ngang "Danh sách phát"...');
        const selectors = [
            'tp-yt-paper-tab[aria-label*="Playlists"]',
            'tp-yt-paper-tab[aria-label*="Danh sách phát"]',
            'paper-tab[aria-label*="Playlists"]',
            '.ytcp-navigation-tabs paper-tab:nth-child(2)'
        ];
        const { element } = await this.waitForAnyElement(selectors, 5000);
        await this.clickElement(element, 'Tab Danh sách phát');
        await this.sleep(2000);
        return true;
    }

    async getPlaylists() {
        console.log('📝 Lấy danh sách playlist...');
        await this.sleep(2000);

        const playlistElements = document.querySelectorAll(
            'ytcp-playlist-row, .playlist-row, [id^="playlist-"]'
        );

        const playlists = [];
        playlistElements.forEach((element, index) => {
            const titleElement = element.querySelector(
                '.playlist-title, ytcp-text-dropdown-trigger, [id*="title"]'
            );

            // Lấy playlist ID từ href hoặc data attribute
            const linkElement = element.querySelector('a[href*="/playlist/"]');
            let playlistId = null;
            if (linkElement) {
                const href = linkElement.getAttribute('href');
                const match = href.match(/\/playlist\/([^/?]+)/);
                if (match) {
                    playlistId = match[1];
                }
            }

            if (titleElement) {
                playlists.push({
                    index,
                    title: titleElement.textContent.trim(),
                    id: playlistId,
                    element
                });
            }
        });

        console.log(`✅ Tìm thấy ${playlists.length} playlist`);
        return playlists;
    }

    async selectPlaylistById(playlistId) {
        console.log(`🎯 Tìm và click vào playlist ID: ${playlistId}`);

        // Đợi một chút để đảm bảo trang đã load
        await this.sleep(2000);

        // Tìm link có chứa playlist ID
        const playlistLink = document.querySelector(`a[href*="/playlist/${playlistId}"]`);

        if (playlistLink) {
            await this.clickElement(playlistLink, `Playlist ID: ${playlistId}`);

            // Đợi trang load
            await this.sleep(2000);

            // Chuyển sang tab Videos
            await this.navigateToVideosTab(playlistId);
            return true;
        }

        // Nếu không tìm thấy bằng selector, thử tìm trong danh sách
        const playlists = await this.getPlaylists();
        const targetPlaylist = playlists.find(p => p.id === playlistId);

        if (targetPlaylist) {
            await this.clickElement(targetPlaylist.element, `Playlist: ${targetPlaylist.title}`);

            // Đợi trang load
            await this.sleep(2000);

            // Chuyển sang tab Videos
            await this.navigateToVideosTab(playlistId);
            return true;
        }

        throw new Error(`Không tìm thấy playlist với ID: ${playlistId}`);
    }

    async navigateToVideosTab(playlistId) {
        console.log('📹 Chuyển sang tab Videos...');

        // Kiểm tra xem đã ở trang playlist chưa
        if (!window.location.href.includes('/playlist/')) {
            console.log('⚠️ Chưa ở trang playlist');
            return false;
        }

        // Kiểm tra xem đã ở tab Videos chưa
        if (window.location.href.includes('/videos')) {
            console.log('✅ Đã ở tab Videos');
            return true;
        }

        // Đợi trang load
        await this.sleep(1000);

        // Thử tìm và click vào tab "Videos" hoặc "Video"
        const videoTexts = ['Videos', 'Video', 'VIDEOS', 'VIDEO'];

        for (const text of videoTexts) {
            // Tìm trong các tab
            const tabs = document.querySelectorAll('tp-yt-paper-tab, [role="tab"], .tab, a');
            for (const tab of tabs) {
                if (tab.textContent.trim() === text ||
                    tab.getAttribute('aria-label')?.includes(text)) {
                    console.log(`✅ Tìm thấy tab Videos: "${tab.textContent.trim()}"`);
                    await this.clickElement(tab, 'Tab Videos');
                    await this.sleep(1000);
                    return true;
                }
            }
        }

        // Nếu không tìm thấy tab, điều hướng trực tiếp bằng URL
        console.log('🔄 Không tìm thấy tab, điều hướng trực tiếp...');
        const videosUrl = `https://studio.youtube.com/playlist/${playlistId}/videos`;
        window.location.href = videosUrl;
        return true;
    }

    async selectPlaylist(playlistNameOrIndex) {
        console.log(`🎯 Chọn playlist: ${playlistNameOrIndex}`);
        const playlists = await this.getPlaylists();

        if (playlists.length === 0) {
            throw new Error('Không tìm thấy playlist nào');
        }

        let targetPlaylist;
        if (typeof playlistNameOrIndex === 'number') {
            targetPlaylist = playlists[playlistNameOrIndex];
        } else {
            targetPlaylist = playlists.find(p =>
                p.title.toLowerCase().includes(playlistNameOrIndex.toLowerCase())
            );
        }

        if (!targetPlaylist) {
            throw new Error(`Không tìm thấy playlist: ${playlistNameOrIndex}`);
        }

        await this.clickElement(targetPlaylist.element, `Playlist: ${targetPlaylist.title}`);
        return true;
    }

    async runAutomation(playlistId = null) {
        console.log('🚀 Bắt đầu tự động hóa YouTube...');

        try {
            // Kiểm tra xem đã ở trang playlists chưa
            const isOnPlaylistsPage = window.location.href.includes('/content/playlists');
            const isOnPlaylistDetailPage = window.location.href.includes('/playlist/');

            if (!isOnPlaylistsPage && !isOnPlaylistDetailPage) {
                console.log('📍 Cần điều hướng đến trang playlists');

                // Lấy Channel ID và trả về để React component điều hướng
                const channelId = await this.getChannelId();
                const playlistsUrl = `https://studio.youtube.com/channel/${channelId}/content/playlists`;

                console.log(`📍 Cần chuyển đến: ${playlistsUrl}`);

                // Trả về URL để React component điều hướng
                return {
                    success: true,
                    needsNavigation: true,
                    targetUrl: playlistsUrl
                };
            }

            // Nếu đã ở trang playlist detail (edit hoặc videos)
            if (isOnPlaylistDetailPage) {
                console.log('✅ Đã ở trang playlist detail');

                // Kiểm tra xem có cần chuyển sang tab Videos không
                if (!window.location.href.includes('/videos')) {
                    console.log('🔄 Chuyển sang tab Videos...');

                    // Lấy playlist ID từ URL
                    const match = window.location.href.match(/\/playlist\/([^\/]+)/);
                    if (match) {
                        const currentPlaylistId = match[1];
                        await this.navigateToVideosTab(currentPlaylistId);
                        return { success: true, message: 'Đã chuyển sang tab Videos' };
                    }
                }

                console.log('✅ Đã ở tab Videos');
                return { success: true, message: 'Đã ở tab Videos' };
            }

            console.log('✅ Đã ở trang Playlists');

            // Lấy danh sách playlist
            const playlists = await this.getPlaylists();

            // Chọn playlist nếu có ID
            if (playlistId) {
                await this.selectPlaylistById(playlistId);
                return { success: true, message: 'Đã chọn playlist và chuyển sang tab Videos' };
            }

            console.log('✅ Hoàn thành tự động hóa!');
            return { success: true, playlists };
        } catch (error) {
            console.error('❌ Lỗi:', error);
            return { success: false, error: error.message };
        }
    }
}

// Khởi tạo automation
const automation = new YouTubeAutomation();

// Lắng nghe message từ extension
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log('📨 Nhận message:', request);

    if (request.action === 'START_YOUTUBE_AUTOMATION') {
        const playlistId = request.playlistId || null;
        console.log('🎯 Playlist ID:', playlistId);
        console.log('🚀 Bắt đầu chạy automation...');

        automation.runAutomation(playlistId)
            .then(result => {
                console.log('✅ Automation hoàn thành:', result);
                sendResponse(result);
            })
            .catch(error => {
                console.error('❌ Automation lỗi:', error);
                sendResponse({ success: false, error: error.message });
            });

        return true; // Giữ message channel mở cho async response
    }

    if (request.action === 'GET_PLAYLISTS') {
        console.log('📋 Lấy danh sách playlists...');

        automation.getPlaylists()
            .then(playlists => {
                console.log('✅ Đã lấy playlists:', playlists);
                sendResponse({ success: true, playlists });
            })
            .catch(error => {
                console.error('❌ Lỗi lấy playlists:', error);
                sendResponse({ success: false, error: error.message });
            });

        return true;
    }

    if (request.action === 'GET_CHANNEL_ID') {
        console.log('🔍 Lấy Channel ID...');

        automation.getChannelId()
            .then(channelId => {
                console.log('✅ Channel ID:', channelId);
                sendResponse({ success: true, channelId });
            })
            .catch(error => {
                console.error('❌ Lỗi lấy Channel ID:', error);
                sendResponse({ success: false, error: error.message });
            });

        return true;
    }

    console.log('⚠️ Action không xác định:', request.action);
    sendResponse({ success: false, error: 'Unknown action' });
    return false;
});

// Expose automation cho console (để test thủ công)
window.youtubeAutomation = automation;

console.log('✅ YouTube Automation ready!');
console.log('💡 Để test thủ công, gõ: youtubeAutomation.runAutomation()');
