import { useState } from 'react';
import { Button, message, Card, Space, List, Alert } from 'antd';
import { PlayCircleOutlined, YoutubeOutlined, ReloadOutlined, RocketOutlined } from '@ant-design/icons';
import playwrightService from '../services/playwright.service';
import ProgressTracker from './ProgressTracker';

const YouTubeAutomation = ({ selectedPlaylistId, emails }) => {
    const [loading, setLoading] = useState(false);
    const [playlists, setPlaylists] = useState([]);
    const [playwrightLoading, setPlaywrightLoading] = useState(false);
    const [isAutomationRunning, setIsAutomationRunning] = useState(false);

    const runPlaywrightAutomation = async () => {
        if (!selectedPlaylistId) {
            message.error('Vui lòng chọn playlist trước!');
            return;
        }

        if (!emails || emails.length === 0) {
            message.error('Vui lòng nhập email trước!');
            return;
        }

        console.log('📧 Emails to send:', emails);
        console.log('📋 Playlist ID:', selectedPlaylistId);

        setPlaywrightLoading(true);
        setIsAutomationRunning(true);

        try {
            message.info('Đang khởi động Playwright automation...');
            message.info('⚠️ Vui lòng đóng TẤT CẢ cửa sổ Chrome trước!');

            // Gọi service với callback để nhận progress
            const result = await playwrightService.runAutomation(
                selectedPlaylistId,
                emails,
                (progressData) => {
                    // Gửi progress đến ProgressTracker component
                    if (progressData.type === 'AUTOMATION_PROGRESS') {
                        // Dispatch custom event để ProgressTracker nhận được
                        window.dispatchEvent(new CustomEvent('automation-progress', {
                            detail: progressData.data
                        }));
                    } else if (progressData.type === 'ERROR') {
                        message.error(progressData.data.log || 'Có lỗi xảy ra');
                    }
                }
            );

            if (result.success) {
                message.success('Playwright automation hoàn thành!');
            } else {
                message.error(`Lỗi: ${result.message}`);
            }
        } catch (error) {
            console.error('Playwright error:', error);
            message.error('Có lỗi xảy ra khi chạy Playwright');
        } finally {
            setPlaywrightLoading(false);
            setIsAutomationRunning(false);
        }
    };

    const handleAutomationComplete = (result) => {
        setIsAutomationRunning(false);
        if (result.success) {
            message.success('Automation hoàn thành thành công!');
        }
    };

    const startAutomation = async (playlistId = null) => {
        setLoading(true);

        try {
            const targetPlaylistId = playlistId || selectedPlaylistId;

            // Lấy tab YouTube Studio hiện tại
            let tabs = await chrome.tabs.query({
                url: 'https://studio.youtube.com/*'
            });

            let tab;

            if (tabs.length === 0) {
                message.info('Đang mở YouTube Studio...');
                tab = await chrome.tabs.create({
                    url: 'https://studio.youtube.com',
                    active: true
                });
                message.info('Vui lòng đợi trang load xong rồi bấm nút lại');
                setLoading(false);
                return;
            }

            tab = tabs[0];
            await chrome.tabs.update(tab.id, { active: true });
            await chrome.windows.update(tab.windowId, { focused: true });

            console.log('🚀 Gửi message START_YOUTUBE_AUTOMATION');
            console.log('Tab URL:', tab.url);
            console.log('Playlist ID:', targetPlaylistId);

            // Gửi message với timeout
            const response = await new Promise((resolve, reject) => {
                const timeout = setTimeout(() => {
                    reject(new Error('Timeout - Content script không phản hồi'));
                }, 15000);

                chrome.tabs.sendMessage(tab.id, {
                    action: 'START_YOUTUBE_AUTOMATION',
                    playlistId: targetPlaylistId
                }, (response) => {
                    clearTimeout(timeout);
                    if (chrome.runtime.lastError) {
                        console.error('Chrome runtime error:', chrome.runtime.lastError);
                        reject(chrome.runtime.lastError);
                    } else {
                        console.log('Response:', response);
                        resolve(response);
                    }
                });
            });

            if (response && response.success) {
                if (response.needsNavigation) {
                    // Điều hướng từ React component
                    console.log('🔄 Điều hướng đến:', response.targetUrl);
                    message.info('Đang chuyển đến trang Playlists...');

                    await chrome.tabs.update(tab.id, { url: response.targetUrl });

                    // Đợi trang load
                    await new Promise(resolve => setTimeout(resolve, 3000));

                    message.success('Đã vào trang Playlists!');

                    // Nếu có playlist ID, thử chọn luôn
                    if (targetPlaylistId) {
                        message.info('Đang chọn playlist...');
                        await new Promise(resolve => setTimeout(resolve, 2000));

                        try {
                            const selectResponse = await new Promise((resolve, reject) => {
                                const timeout = setTimeout(() => {
                                    reject(new Error('Timeout'));
                                }, 10000);

                                chrome.tabs.sendMessage(tab.id, {
                                    action: 'START_YOUTUBE_AUTOMATION',
                                    playlistId: targetPlaylistId
                                }, (response) => {
                                    clearTimeout(timeout);
                                    if (chrome.runtime.lastError) {
                                        reject(chrome.runtime.lastError);
                                    } else {
                                        resolve(response);
                                    }
                                });
                            });

                            if (selectResponse && selectResponse.success) {
                                message.success('Đã chọn playlist!');
                            }
                        } catch (err) {
                            console.error('Lỗi chọn playlist:', err);
                            message.warning('Vui lòng bấm nút lại để chọn playlist');
                        }
                    }
                } else {
                    message.success('Tự động hóa thành công!');
                    if (response.playlists) {
                        setPlaylists(response.playlists);
                    }
                }
            } else {
                message.error(`Lỗi: ${response?.error || 'Unknown error'}`);
            }

            setLoading(false);

        } catch (error) {
            console.error('Error:', error);
            message.error('Có lỗi xảy ra: ' + error.message);
            setLoading(false);
        }
    };

    const getPlaylists = async () => {
        setLoading(true);

        try {
            const tabs = await chrome.tabs.query({
                url: 'https://studio.youtube.com/*'
            });

            if (tabs.length === 0) {
                message.warning('Vui lòng mở YouTube Studio trước!');
                setLoading(false);
                return;
            }

            const tab = tabs[0];

            const response = await new Promise((resolve, reject) => {
                const timeout = setTimeout(() => {
                    reject(new Error('Timeout'));
                }, 10000);

                chrome.tabs.sendMessage(tab.id, {
                    action: 'GET_PLAYLISTS'
                }, (response) => {
                    clearTimeout(timeout);
                    if (chrome.runtime.lastError) {
                        reject(chrome.runtime.lastError);
                    } else {
                        resolve(response);
                    }
                });
            });

            if (response && response.success) {
                setPlaylists(response.playlists);
                message.success(`Tìm thấy ${response.playlists.length} playlist`);
            } else {
                message.error(`Lỗi: ${response?.error || 'Unknown error'}`);
            }

            setLoading(false);

        } catch (error) {
            console.error('Error:', error);
            message.error('Có lỗi xảy ra: ' + error.message);
            setLoading(false);
        }
    };

    return (
        <Card
            title={
                <Space>
                    <YoutubeOutlined style={{ color: '#ff0000' }} />
                    <span>YouTube Automation</span>
                </Space>
            }
            style={{ marginTop: 16 }}
        >
            <Space direction="vertical" style={{ width: '100%' }} size="middle">
                <Alert
                    message="Hướng dẫn sử dụng"
                    description={
                        selectedPlaylistId
                            ? `Playlist đã chọn: ${selectedPlaylistId}. Bấm nút để tự động vào playlist này.`
                            : "Chọn playlist ở trên hoặc bấm nút để xem danh sách playlist"
                    }
                    type={selectedPlaylistId ? "success" : "info"}
                    showIcon
                    style={{ fontSize: '12px' }}
                />

                <Button
                    type="primary"
                    icon={<PlayCircleOutlined />}
                    onClick={() => startAutomation()}
                    loading={loading}
                    block
                    size="large"
                    disabled={!selectedPlaylistId}
                >
                    {selectedPlaylistId ? 'Tự động vào Playlist đã chọn' : 'Vui lòng chọn Playlist trước'}
                </Button>

                <Button
                    type="primary"
                    danger
                    icon={<RocketOutlined />}
                    onClick={runPlaywrightAutomation}
                    loading={playwrightLoading}
                    block
                    size="large"
                    disabled={!selectedPlaylistId || !emails || emails.length === 0}
                    style={{ background: '#722ed1', borderColor: '#722ed1' }}
                >
                    🚀 Playwright: Tự động thêm Email vào Videos
                </Button>

                <Button
                    icon={<ReloadOutlined />}
                    onClick={getPlaylists}
                    loading={loading}
                    block
                >
                    Lấy danh sách Playlist
                </Button>

                {playlists.length > 0 && (
                    <List
                        size="small"
                        header={<div><strong>Danh sách Playlist ({playlists.length})</strong></div>}
                        bordered
                        dataSource={playlists}
                        renderItem={(item) => (
                            <List.Item
                                actions={[
                                    <Button
                                        type="link"
                                        size="small"
                                        onClick={() => startAutomation(item.id)}
                                        key="select"
                                    >
                                        Chọn
                                    </Button>
                                ]}
                            >
                                <div style={{ fontSize: '13px' }}>
                                    {item.title}
                                    <span style={{ color: '#999', marginLeft: 8 }}>
                                        (ID: {item.id})
                                    </span>
                                </div>
                            </List.Item>
                        )}
                        style={{ maxHeight: 300, overflow: 'auto' }}
                    />
                )}

                {/* Progress Tracker */}
                <ProgressTracker
                    isRunning={isAutomationRunning}
                    onComplete={handleAutomationComplete}
                />
            </Space>
        </Card>
    );
};

export default YouTubeAutomation;
