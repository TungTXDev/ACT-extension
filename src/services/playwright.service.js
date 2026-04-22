import api from '../utils/api';

class PlaywrightService {
    async runAutomation(playlistId, emails, onProgress) {
        try {
            console.log('🚀 Calling Playwright API');
            console.log('  Playlist:', playlistId);
            console.log('  Emails:', emails.length, 'emails');

            // Dùng api.postStream() để gọi SSE endpoint
            const response = await api.postStream('/playwright/run', { playlistId, emails });

            console.log('📡 Response status:', response.status);
            console.log('📡 Response type:', response.headers.get('content-type'));

            // Check if it's SSE
            const contentType = response.headers.get('content-type');
            if (!contentType || !contentType.includes('text/event-stream')) {
                console.warn('⚠️ Not SSE response, content-type:', contentType);
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let buffer = '';
            let messageCount = 0;

            console.log('📖 Starting to read stream...');

            while (true) {
                const { done, value } = await reader.read();

                if (done) {
                    console.log('✅ Stream completed, total messages:', messageCount);
                    break;
                }

                buffer += decoder.decode(value, { stream: true });
                const messages = buffer.split('\n\n');
                buffer = messages.pop() || '';

                for (const message of messages) {
                    if (message.startsWith('data: ')) {
                        messageCount++;
                        try {
                            const data = JSON.parse(message.substring(6));
                            console.log(`📨 Message ${messageCount}:`, data.type);

                            if (onProgress) {
                                onProgress(data);
                            }

                            if (data.type === 'ERROR') {
                                console.error('❌ Automation error:', data.data);
                            }

                            if (data.type === 'COMPLETE') {
                                console.log('🎉 Automation complete:', data.data);
                                return {
                                    success: data.data.success,
                                    message: data.data.message
                                };
                            }
                        } catch (e) {
                            console.error('❌ Parse error:', e.message);
                            console.error('   Message:', message.substring(0, 100));
                        }
                    }
                }
            }

            return { success: true, message: 'Automation completed' };

        } catch (error) {
            console.error('❌ Fatal error in runAutomation:');
            console.error('   Message:', error.message);
            console.error('   Stack:', error.stack);
            throw error;
        }
    }

    async getStatus() {
        try {
            const data = await api.get('/playwright/status');
            return data;
        } catch (error) {
            console.error('Get status error:', error);
            throw error;
        }
    }
}

export default new PlaywrightService();
