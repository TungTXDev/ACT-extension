import { useState, useEffect } from 'react';
import { Card, Steps, Progress, Alert, List, Tag, Space } from 'antd';
import {
    LoadingOutlined,
    CheckCircleOutlined,
    CloseCircleOutlined,
    ClockCircleOutlined
} from '@ant-design/icons';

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

        // Add log
        if (log) {
            setLogs(prevLogs => [
                ...prevLogs,
                {
                    time: new Date().toLocaleTimeString(),
                    message: log,
                    type: stepStatus === 'error' ? 'error' : 'info'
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
                        '0%': '#108ee9',
                        '100%': '#87d068',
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
                        title="Chi tiết"
                        size="small"
                        style={{ maxHeight: 300, overflow: 'auto' }}
                    >
                        <List
                            size="small"
                            dataSource={logs}
                            renderItem={(log) => (
                                <List.Item>
                                    <Space>
                                        <Tag color={log.type === 'error' ? 'error' : 'default'}>
                                            {log.time}
                                        </Tag>
                                        <span style={{
                                            color: log.type === 'error' ? '#ff4d4f' : 'inherit',
                                            fontSize: '12px'
                                        }}>
                                            {log.message}
                                        </span>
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
