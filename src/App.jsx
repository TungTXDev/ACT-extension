import { useState, useEffect } from 'react';
import Login from './pages/Login';
import Form from './pages/Form';
import { storage } from './utils/storage';
import './App.css';

function App() {
    const [currentPage, setCurrentPage] = useState('loading'); // 'loading', 'login', 'form'
    const [user, setUser] = useState(null);

    // Check for existing auth on mount
    useEffect(() => {
        const checkAuth = async () => {
            try {
                const token = await storage.getToken();
                const savedUser = await storage.getUser();

                if (token && savedUser) {
                    console.log('✅ Found existing auth:', savedUser);
                    setUser(savedUser);
                    setCurrentPage('form');
                } else {
                    setCurrentPage('login');
                }
            } catch (error) {
                console.error('Error checking auth:', error);
                setCurrentPage('login');
            }
        };

        checkAuth();

        // Listen for storage changes (when FE sends auth data)
        const handleStorageChange = (changes, areaName) => {
            if (areaName === 'local') {
                if (changes.token && changes.user) {
                    console.log('🔄 Auth data updated from web app');
                    const newUser = JSON.parse(changes.user.newValue);
                    setUser(newUser);
                    setCurrentPage('form');
                }
            }
        };

        chrome.storage.onChanged.addListener(handleStorageChange);

        return () => {
            chrome.storage.onChanged.removeListener(handleStorageChange);
        };
    }, []);

    const handleLoginSuccess = (userData) => {
        setUser(userData);
        setCurrentPage('form');
    };

    const handleLogout = async () => {
        await storage.clearAuth();
        setUser(null);
        setCurrentPage('login');
    };

    return (
        <>
            {currentPage === 'loading' && (
                <div style={{
                    width: '600px',
                    height: '600px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'linear-gradient(135deg, #f8f9fa 0%, #f0f2f5 100%)'
                }}>
                    <div style={{ textAlign: 'center' }}>
                        <div style={{
                            width: '40px',
                            height: '40px',
                            border: '4px solid #1890ff',
                            borderTopColor: 'transparent',
                            borderRadius: '50%',
                            animation: 'spin 1s linear infinite',
                            margin: '0 auto 16px'
                        }}></div>
                        <p style={{ color: '#666', fontSize: '14px' }}>Đang tải...</p>
                    </div>
                </div>
            )}
            {currentPage === 'login' && (
                <Login onLoginSuccess={handleLoginSuccess} />
            )}
            {currentPage === 'form' && (
                <Form user={user} onLogout={handleLogout} />
            )}
        </>
    );
}

export default App;
