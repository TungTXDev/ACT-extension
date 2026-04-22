import { useState } from 'react';
import { Form as AntForm, Button, message, Card, Typography, Divider, Input } from 'antd';
import { LogoutOutlined, CopyOutlined } from '@ant-design/icons';
import EmailInput from '../components/EmailInput';
import CourseSelect from '../components/CourseSelect';
import FolderSelect from '../components/FolderSelect';
import PlaylistSelect from '../components/PlaylistSelect';
import PermissionSelect from '../components/PermissionSelect';
import YouTubeAutomation from '../components/YouTubeAutomation';
import driveService from '../services/drive.service';
import { storage } from '../utils/storage';
import '../styles/Form.css';

const { Text } = Typography;

function Form({ user, onLogout }) {
    const [form] = AntForm.useForm();
    const [loading, setLoading] = useState(false);
    const [selectedFolder, setSelectedFolder] = useState(null);
    const [selectedPlaylist, setSelectedPlaylist] = useState(null);
    const [driveLink, setDriveLink] = useState(null);
    const [emails, setEmails] = useState([]);

    const onFinish = async (values) => {
        setLoading(true);

        try {
            // Validate required fields
            if (!values.email || values.email.length === 0) {
                message.error('Vui lòng nhập ít nhất 1 email');
                return;
            }

            if (!values.folder) {
                message.error('Vui lòng chọn folder');
                return;
            }

            // Call API to grant permissions
            const data = await driveService.grantPermissions(
                values.folder,
                values.email,
                values.permission || 'reader',
                values.course
            );

            if (data.success) {
                message.success(`Đã cấp quyền cho ${data.successCount} email thành công!`);
                if (data.failedEmails?.length > 0) {
                    message.warning(`${data.failedEmails.length} email thất bại`);
                }

                // Generate Drive folder link
                const folderLink = `https://drive.google.com/drive/folders/${values.folder}`;
                setDriveLink(folderLink);

                // Don't reset form to keep the link visible
                // form.resetFields();
            } else {
                message.error(data.message || 'Cấp quyền thất bại');
            }
        } catch (error) {
            console.error('Error granting permissions:', error);
            message.error('Lỗi khi cấp quyền');
        } finally {
            setLoading(false);
        }
    };

    const handleCopyLink = () => {
        if (driveLink) {
            navigator.clipboard.writeText(driveLink);
            message.success('Đã copy link!');
        }
    };



    const handleFolderChange = (value) => {
        setSelectedFolder(value);
    };

    const handlePlaylistChange = (value) => {
        setSelectedPlaylist(value);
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
                        >
                            Xác nhận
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
                                        onClick={handleCopyLink}
                                        style={{ cursor: 'pointer', color: '#1890ff' }}
                                    />
                                }
                            />
                        </div>
                    )}
                </AntForm>

                {/* YouTube Automation Section */}
                <YouTubeAutomation
                    selectedPlaylistId={selectedPlaylist}
                    emails={emails}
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
