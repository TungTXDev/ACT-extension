import { Button, Card, Typography, Space } from 'antd';
import { GoogleOutlined } from '@ant-design/icons';
import '../styles/Login.css';

const { Title, Text } = Typography;

function Login({ onLoginSuccess }) {
    const handleGoogleLogin = () => {
        // Open web app for login
        const newWindow = window.open(
            'http://localhost:3001/',
            '_blank',
            'width=600,height=700'
        );

        if (newWindow) {
            newWindow.focus();
        }
    };

    return (
        <div className="login-container">
            <Card className="login-card">
                <div className="login-header">
                    <div className="icon-wrapper">
                        <img
                            src="../public/imgs/logo.png"
                            alt="Logo"
                            className="header-icon"
                        />
                    </div>
                    <Title level={3} className="login-title">
                        Access Control Tool
                    </Title>
                    <Text type="secondary" className="login-subtitle">
                        Đăng nhập để quản lý quyền truy cập
                    </Text>
                </div>

                <Button
                    type="primary"
                    size="large"
                    icon={<GoogleOutlined />}
                    onClick={handleGoogleLogin}
                    block
                    className="google-login-btn"
                >
                    Đăng nhập với Google
                </Button>

                <div className="footer-note" style={{ marginTop: '16px', marginBottom: '8px' }}>
                    <Text type="secondary" style={{ fontSize: '13px' }}>
                        Đăng nhập qua web app sẽ tự động đồng bộ với extension
                    </Text>
                </div>

                <div className="footer-note">
                    <Text type="secondary">
                        Made by FPT AI EZ
                    </Text>
                </div>
            </Card>
        </div>
    );
}

export default Login;
