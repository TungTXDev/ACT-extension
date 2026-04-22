import { useState } from 'react';
import { Form as AntForm, Button, message, Card, Typography, Divider, Input } from 'antd';
import { LogoutOutlined, CopyOutlined, RocketOutlined } from '@ant-design/icons';
import EmailInput from '../components/EmailInput';
import CourseSelect from '../components/CourseSelect';
import FolderSelect from '../components/FolderSelect';
import PlaylistSelect from '../components/PlaylistSelect';
import PermissionSelect from '../components/PermissionSelect';
import YouTubeAutomation from '../components/YouTubeAutomation';
import driveService from '../services/drive.service';
import playwrightService from '../services/playwright.service';
import { storage } from '../utils/storage';
import '../styles/Form.css';

const { Text } = Typography;

function Form({ user, onLogout }) {
    const [form] = AntForm.useForm();
    const [loading, setLoading] = useState(false);
    const [selectedFolder, setSelectedFolder] = useState(null);
    const [selectedPlaylist, setSelectedPlaylist] = useState(null);
    const [driveLink, setDriveLink] = useState(null);
    const [youtubeLink, setYoutubeLink] = useState(null);
    const [emails, setEmails] = useState([]);
    const [isAutomationRunning, setIsAutomationRunning] = useState(false);

    const onFinish = async (values) => {
        setLoading(true);

        try {
            // Validate required fields
            if (!values.email || values.email.length === 0) {
                message.error('Vui lòng nhập ít nhất 1 email');
                setLoading(false);
                return;
            }

            // Validate: phải chọn ít nhất 1 trong 2 (folder hoặc playlist)
            if (!values.folder && !values.playlist) {
                message.error('Vui lòng chọn ít nhất Google Drive hoặc YouTube Playlist');
                setLoading(false);
                return;
            }

            // STEP 1: Grant Drive permissions (nếu có chọn folder)
            if (values.folder) {
                const data = await driveService.grantPermissions(
                    values.folder,
                    values.email,
                    values.permission || 'reader',
                    values.course
                );

                if (data.success) {
                    message.success(`Đã cấp quyền Drive cho ${data.successCount} email!`);
                    if (data.failedEmails?.length > 0) {
                        message.warning(`${data.failedEmails.length} email thất bại`);
                    }

                    // Generate Drive folder link
                    const folderLink = `https://drive.google.com/drive/folders/${values.folder}`;
                    setDriveLink(folderLink);
                } else {
                    message.error(data.message || 'Cấp quyền Drive thất bại');
                    // Nếu có playlist, vẫn tiếp tục chạy YouTube automation
                    if (!values.playlist) {
                        setLoading(false);
                        return;
                    }
                }
            }

            // STEP 2: Run Playwright automation (nếu có chọn playlist)
            if (values.playlist) {
                message.info('⚠️ Vui lòng đóng TẤT CẢ cửa sổ Chrome trước!');
                await new Promise(resolve => setTimeout(resolve, 1000));

                setIsAutomationRunning(true);

                try {
                    message.info('Đang khởi động Playwright automation...');

                    const result = await playwrightService.runAutomation(
                        values.playlist,
                        values.email,
                        (progressData) => {
                            if (progressData.type === 'AUTOMATION_PROGRESS') {
                                window.dispatchEvent(new CustomEvent('automation-progress', {
                                    detail: progressData.data
                                }));
                            } else if (progressData.type === 'ERROR') {
                                message.error(progressData.data.log || 'Có lỗi xảy ra');
                            }
                        }
                    );

                    if (result.success) {
                        message.success('🎉 Hoàn thành! Đã thêm email vào YouTube videos!');

                        // Generate YouTube playlist link
                        const playlistLink = `https://studio.youtube.com/playlist/${values.playlist}/videos`;
                        setYoutubeLink(playlistLink);
                    } else {
                        message.error(`Lỗi YouTube automation: ${result.message}`);
                    }
                } catch (error) {
                    console.error('Playwright error:', error);
                    message.error('Có lỗi xảy ra khi chạy Playwright');
                } finally {
                    setIsAutomationRunning(false);
                }
            }

        } catch (error) {
            console.error('Error:', error);
            message.error('Lỗi khi xử lý');
        } finally {
            setLoading(false);
        }
    };

    const handleCopyLink = (link) => {
        if (link) {
            navigator.clipboard.writeText(link);
            message.success('Đã copy link!');
        }
    };

    const handleFolderChange = (value) => {
        setSelectedFolder(value);
    };

    const handlePlaylistChange = (value) => {
        setSelectedPlaylist(value);
    };

    const handleAutomationComplete = (result) => {
        setIsAutomationRunning(false);
        if (result.success) {
            message.success('Automation hoàn thành thành công!');
        }
    };

    const handleLogout = async () => {
        await storage.clearAuth();
        message.info('Đã đăng xuất');
        onLogout();
    };

    return (
        <div className="form-container">
            <Card className="form-card">
                {/* Header with User Info and Logout */}
                <div className="form-header">
                    <div className="user-info-header">
                        <div className="icon-wrapper">
                            <img
                                src="../public/imgs/logo.png"
                                alt="Logo"
                                className="header-icon"
                            />
                        </div>
                        <div className="user-details">
                            <Text strong className="user-name">
                                {user?.name || 'User Name'}
                            </Text>
                            <Text type="secondary" className="user-email">
                                {user?.email || 'user@example.com'}
                            </Text>
                        </div>
                    </div>
                    <Button
                        danger
                        type="text"
                        icon={<LogoutOutlined />}
                        onClick={handleLogout}
                        className="logout-btn-header"
                        title="Đăng xuất"
                    />
                </div>

                <Divider style={{ margin: '16px 0' }} />

                {/* Registration Form */}
                <AntForm
                    form={form}
                    layout="vertical"
                    onFinish={onFinish}
                    autoComplete="off"
                    onValuesChange={(changedValues, allValues) => {
                        // Update emails state khi user nhập
                        if (changedValues.email !== undefined) {
                            setEmails(changedValues.email || []);
                        }
                    }}
                >
                    <EmailInput />
                    <CourseSelect />
                    <FolderSelect value={selectedFolder} onChange={handleFolderChange} />

                    <PermissionSelect />

                    <Divider style={{ margin: '16px 0' }} />

                    <PlaylistSelect value={selectedPlaylist} onChange={handlePlaylistChange} />

                    <AntForm.Item style={{ marginBottom: 0, marginTop: '24px' }}>
                        <Button
                            type="primary"
                            htmlType="submit"
                            size="large"
                            loading={loading}
                            block
                            className="submit-btn"
                        >Xác nhận
                        </Button>
                    </AntForm.Item>

                    {/* Drive Link Display */}
                    {driveLink && (
                        <div style={{ marginTop: 16 }}>
                            <Text type="secondary" style={{ fontSize: 12 }}>
                                Google Drive Link
                            </Text>

                            <Input
                                value={driveLink}
                                readOnly
                                size="large"
                                suffix={
                                    <CopyOutlined
                                        onClick={() => handleCopyLink(driveLink)}
                                        style={{ cursor: 'pointer', color: '#1890ff' }}
                                    />
                                }
                            />
                        </div>
                    )}

                    {/* YouTube Link Display */}
                    {youtubeLink && (
                        <div style={{ marginTop: 16 }}>
                            <Text type="secondary" style={{ fontSize: 12 }}>
                                YouTube Playlist Link
                            </Text>

                            <Input
                                value={youtubeLink}
                                readOnly
                                size="large"
                                suffix={
                                    <CopyOutlined
                                        onClick={() => handleCopyLink(youtubeLink)}
                                        style={{ cursor: 'pointer', color: '#1890ff' }}
                                    />
                                }
                            />
                        </div>
                    )}
                </AntForm>

                {/* YouTube Automation Progress */}
                <YouTubeAutomation
                    isRunning={isAutomationRunning}
                    onComplete={handleAutomationComplete}
                />

                <div className="footer-note">
                    <Text type="secondary" style={{ fontSize: '12px' }}>
                        Made by FPT AI EZ
                    </Text>
                </div>
            </Card>
        </div>
    );
}

export default Form;
