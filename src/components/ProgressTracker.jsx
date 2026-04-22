import { useState, useEffect } from 'react';
import { Card, Steps, Progress, Alert, List, Tag, Space, Typography } from 'antd';
import {
    LoadingOutlined,
    CheckCircleOutlined,
    CloseCircleOutlined,
    ClockCircleOutlined,
    RocketOutlined,
    WarningOutlined,
    InfoCircleOutlined,
    TrophyOutlined
} from '@ant-design/icons';

const { Text } = Typography;

const ProgressTracker = ({ isRunning, onComplete }) => {
    const [currentStep, setCurrentStep] = useState(0);
    const [progress, setProgress] = useState(0);
    const [logs, setLogs] = useState([]);
    const [status, setStatus] = useState('process'); // process, finish, error
    const [steps, setSteps] = useState([
        { title: 'Khởi tạo', status: 'wait', description: '' },
        { title: 'Điều hướng', status: 'wait', description: '' },
        { title: 'Xử lý videos', status: 'wait', description: '' },
        { title: 'Thêm emails', status: 'wait', description: '' },
        { title: 'Hoàn thành', status: 'wait', description: '' }
    ]);

    useEffect(() => {
        // Lắng nghe progress updates từ window events
        const handleProgress = (event) => {
            if (event.detail) {
                updateProgress(event.detail);
            }
        };

        window.addEventListener('automation-progress', handleProgress);

        // Cleanup
        return () => {
            window.removeEventListener('automation-progress', handleProgress);
        };
    }, []);

    const updateProgress = (data) => {
        const { step, stepIndex, progress: prog, log, status: stepStatus, description } = data;

        // Update current step
        if (stepIndex !== undefined) {
            setCurrentStep(stepIndex);
        }

        // Update progress percentage
        if (prog !== undefined) {
            setProgress(prog);
        }

        // Update steps status
        if (step && stepIndex !== undefined) {
            setSteps(prevSteps => {
                const newSteps = [...prevSteps];
                newSteps[stepIndex] = {
                    ...newSteps[stepIndex],
                    status: stepStatus || 'process',
                    description: description || ''
                };
                return newSteps;
            });
        }

        // Add log with icon
        if (log) {
            setLogs(prevLogs => [
                ...prevLogs,
                {
                    time: new Date().toLocaleTimeString(),
                    message: log,
                    type: getLogType(log),
                    icon: getLogIcon(log)
                }
            ]);
        }

        // Update overall status
        if (stepStatus === 'error') {
            setStatus('error');
        } else if (stepStatus === 'finish' && stepIndex === steps.length - 1) {
            setStatus('finish');
            if (onComplete) {
                onComplete({ success: true });
            }
        }
    };

    const getLogType = (message) => {
        if (message.includes('Lỗi') || message.includes('thất bại') || message.includes('Error')) {
            return 'error';
        }
        if (message.includes('Hoàn thành') || message.includes('Done') || message.includes('Clicked') || message.includes('Verified')) {
            return 'success';
        }
        if (message.includes('Retry') || message.includes('không verify')) {
            return 'warning';
        }
        if (message.includes('Bắt đầu') || message.includes('Video')) {
            return 'start';
        }
        if (message.includes('Hoàn thành!')) {
            return 'finish';
        }
        return 'info';
    };

    const getLogIcon = (message) => {
        const type = getLogType(message);
        switch (type) {
            case 'error':
                return <CloseCircleOutlined style={{ color: '#ff4d4f', fontSize: '16px' }} />;
            case 'success':
                return <CheckCircleOutlined style={{ color: '#52c41a', fontSize: '16px' }} />;
            case 'warning':
                return <WarningOutlined style={{ color: '#faad14', fontSize: '16px' }} />;
            case 'start':
                return <RocketOutlined style={{ color: '#722ed1', fontSize: '16px' }} />;
            case 'finish':
                return <TrophyOutlined style={{ color: '#52c41a', fontSize: '16px' }} />;
            default:
                return <InfoCircleOutlined style={{ color: '#1890ff', fontSize: '16px' }} />;
        }
    };

    const getStepIcon = (stepStatus) => {
        switch (stepStatus) {
            case 'finish':
                return <CheckCircleOutlined />;
            case 'error':
                return <CloseCircleOutlined />;
            case 'process':
                return <LoadingOutlined />;
            default:
                return <ClockCircleOutlined />;
        }
    };

    if (!isRunning && logs.length === 0) {
        return null;
    }

    return (
        <Card
            title="Tiến độ Automation"
            style={{ marginTop: 16 }}
            extra={
                <Tag color={status === 'finish' ? 'success' : status === 'error' ? 'error' : 'processing'}>
                    {status === 'finish' ? 'Hoàn thành' : status === 'error' ? 'Lỗi' : 'Đang chạy'}
                </Tag>
            }
        >
            <Space direction="vertical" style={{ width: '100%' }} size="large">
                {/* Progress Bar */}
                <Progress
                    percent={progress}
                    status={status === 'error' ? 'exception' : status === 'finish' ? 'success' : 'active'}
                    strokeColor={{
                        '0%': '#722ed1',
                        '100%': '#52c41a',
                    }}
                />

                {/* Steps */}
                <Steps
                    current={currentStep}
                    status={status}
                    items={steps.map((step, index) => ({
                        title: step.title,
                        description: step.description,
                        status: step.status,
                        icon: getStepIcon(step.status)
                    }))}
                    direction="vertical"
                    size="small"
                />

                {/* Logs */}
                {logs.length > 0 && (
                    <Card
                        title="Chi tiết thực thi"
                        size="small"
                        style={{ maxHeight: 300, overflow: 'auto', backgroundColor: '#fafafa' }}
                        bodyStyle={{ padding: '8px 12px' }}
                    >
                        <List
                            size="small"
                            dataSource={logs}
                            renderItem={(log, index) => (
                                <List.Item
                                    style={{
                                        padding: '6px 0',
                                        borderBottom: index === logs.length - 1 ? 'none' : '1px solid #f0f0f0'
                                    }}
                                >
                                    <Space align="start" style={{ width: '100%' }}>
                                        {log.icon}
                                        <div style={{ flex: 1 }}>
                                            <Text
                                                style={{
                                                    fontSize: '13px',
                                                    color: log.type === 'error' ? '#ff4d4f' :
                                                        log.type === 'success' ? '#52c41a' :
                                                            log.type === 'warning' ? '#faad14' : '#262626'
                                                }}
                                            >
                                                {log.message}
                                            </Text>
                                            <br />
                                            <Text type="secondary" style={{ fontSize: '11px' }}>
                                                {log.time}
                                            </Text>
                                        </div>
                                    </Space>
                                </List.Item>
                            )}
                        />
                    </Card>
                )}

                {/* Status Alert */}
                {status === 'finish' && (
                    <Alert
                        message="Automation hoàn thành!"
                        description="Tất cả các bước đã được thực hiện thành công."
                        type="success"
                        showIcon
                    />
                )}

                {status === 'error' && (
                    <Alert
                        message="Có lỗi xảy ra"
                        description="Vui lòng kiểm tra logs để biết chi tiết."
                        type="error"
                        showIcon
                    />
                )}
            </Space>
        </Card>
    );
};

export default ProgressTracker;
