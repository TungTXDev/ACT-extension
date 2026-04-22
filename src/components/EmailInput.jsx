import { Form, Select, message } from 'antd';
import { MailOutlined } from '@ant-design/icons';
import React from 'react';

function EmailInput() {
    // Validate email format
    const isValidEmail = (email) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    };

    // Custom validator for email list
    const validateEmails = (_, value) => {
        if (!value || value.length === 0) {
            return Promise.reject(new Error('Vui lòng nhập ít nhất một email!'));
        }

        const invalidEmails = value.filter(email => !isValidEmail(email));
        if (invalidEmails.length > 0) {
            return Promise.reject(new Error(`Email không hợp lệ: ${invalidEmails.join(', ')}`));
        }

        return Promise.resolve();
    };

    return (
        <Form.Item
            label={
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>

                    <span style={{ color: '#ff4d4f' }}>*</span>
                    <MailOutlined />
                    Email học viên
                    <Form.Item noStyle shouldUpdate>
                        {({ getFieldValue }) => {
                            const emails = getFieldValue('email') || [];
                            return emails.length > 0 ? (
                                <span style={{ marginLeft: '2px', color: '#1890ff', fontWeight: 'normal' }}>
                                    ({emails.length})
                                </span>
                            ) : null;
                        }}
                    </Form.Item>
                </span>
            }
            name="email"
            rules={[
                { validator: validateEmails }
            ]}
        >
            <EmailSelect />
        </Form.Item>
    );
}

// Separate component to handle Select logic
function EmailSelect({ value = [], onChange }) {
    const MAX_EMAILS = 50;

    // Validate email format
    const isValidEmail = (email) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    };

    // Handle paste event to split emails from Google Sheets
    const handlePaste = (e) => {
        e.preventDefault();
        const pastedText = e.clipboardData.getData('text');

        // Split by whitespace, newlines, commas, semicolons
        const pastedEmails = pastedText
            .split(/[\s,;]+/)
            .map(email => email.trim())
            .filter(email => email.length > 0);

        // Validate and filter emails
        const validEmails = [];
        const invalidEmails = [];

        pastedEmails.forEach(email => {
            if (isValidEmail(email)) {
                validEmails.push(email);
            } else {
                invalidEmails.push(email);
            }
        });

        // Remove duplicates
        const uniqueEmails = [...new Set([...value, ...validEmails])];
        const duplicateCount = (value.length + validEmails.length) - uniqueEmails.length;

        // Check if exceeds max limit
        if (uniqueEmails.length > MAX_EMAILS) {
            message.error(`Chỉ được phép thêm tối đa ${MAX_EMAILS} email! Hiện tại có ${uniqueEmails.length} email.`);
            return;
        }

        // Update form value
        onChange?.(uniqueEmails);

        // Show feedback
        if (invalidEmails.length > 0) {
            message.warning(`${invalidEmails.length} email không hợp lệ đã bị bỏ qua`);
        }
        if (duplicateCount > 0) {
            message.info(`Đã loại bỏ ${duplicateCount} email trùng lặp`);
        }
        if (validEmails.length > 0) {
            message.success(`Đã thêm ${validEmails.length} email hợp lệ`);
        }
    };

    // Handle change event
    const handleChange = (newValue) => {
        // Check if exceeds max limit
        if (newValue.length > MAX_EMAILS) {
            message.error(`Chỉ được phép thêm tối đa ${MAX_EMAILS} email!`);
            return;
        }

        // Remove duplicates
        const uniqueEmails = [...new Set(newValue)];
        if (uniqueEmails.length !== newValue.length) {
            message.info('Đã loại bỏ email trùng lặp');
        }
        onChange?.(uniqueEmails);
    };

    // Handle edit email
    const handleEditEmail = (oldEmail, newEmail) => {
        if (!newEmail || newEmail.trim() === '') {
            // If empty, remove the email
            const updatedEmails = value.filter(email => email !== oldEmail);
            onChange?.(updatedEmails);
            return;
        }

        const trimmedEmail = newEmail.trim();

        // Check if email is valid
        if (!isValidEmail(trimmedEmail)) {
            message.error('Email không hợp lệ!');
            return;
        }

        // Check for duplicates
        if (trimmedEmail !== oldEmail && value.includes(trimmedEmail)) {
            message.warning('Email này đã tồn tại!');
            return;
        }

        // Update the email
        const updatedEmails = value.map(email => email === oldEmail ? trimmedEmail : email);
        onChange?.(updatedEmails);
        message.success('Đã cập nhật email!');
    };

    // Custom tag render to show valid emails in blue and invalid in red
    const tagRender = (props) => {
        const { label, closable, onClose } = props;
        const isValid = isValidEmail(label);

        return (
            <EditableTag
                label={label}
                isValid={isValid}
                closable={closable}
                onClose={onClose}
                onEdit={handleEditEmail}
            />
        );
    };

    return (
        <Select
            mode="tags"
            size="large"
            placeholder="Nhập hoặc paste danh sách email "
            value={value}
            onChange={handleChange}
            onPaste={handlePaste}
            tokenSeparators={[' ', ',', ';']}
            className="custom-input"
            tagRender={tagRender}
            open={false}
            suffixIcon={null}
            style={{ width: '100%' }}
        />
    );
}

// Editable tag component
function EditableTag({ label, isValid, closable, onClose, onEdit }) {
    const [isEditing, setIsEditing] = React.useState(false);
    const [editValue, setEditValue] = React.useState(label);
    const inputRef = React.useRef(null);

    React.useEffect(() => {
        if (isEditing && inputRef.current) {
            inputRef.current.focus();
        }
    }, [isEditing]);

    const handleDoubleClick = (e) => {
        e.stopPropagation();
        setIsEditing(true);
        setEditValue(label);
    };

    const handleBlur = () => {
        setIsEditing(false);
        if (editValue !== label) {
            onEdit(label, editValue);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            setIsEditing(false);
            if (editValue !== label) {
                onEdit(label, editValue);
            }
        } else if (e.key === 'Escape') {
            setIsEditing(false);
            setEditValue(label);
        }
    };

    if (isEditing) {
        return (
            <span
                style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    padding: '0 4px',
                    height: '24px',
                    marginRight: '2px',
                    marginTop: '2px',
                    marginBottom: '2px',
                    backgroundColor: '#fff',
                    border: '1px solid #1890ff',
                    borderRadius: '4px',
                }}
            >
                <input
                    ref={inputRef}
                    type="text"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onBlur={handleBlur}
                    onKeyDown={handleKeyDown}
                    style={{
                        border: 'none',
                        outline: 'none',
                        fontSize: '14px',
                        width: `${Math.max(editValue.length * 8, 100)}px`,
                        padding: '0 4px',
                    }}
                />
            </span>
        );
    }

    return (
        <span
            onDoubleClick={handleDoubleClick}
            style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '0 8px',
                height: '24px',
                marginRight: '2px',
                marginTop: '2px',
                marginBottom: '2px',
                backgroundColor: isValid ? '#e6f7ff' : '#fff2f0',
                border: `1px solid ${isValid ? '#1890ff' : '#ff4d4f'}`,
                borderRadius: '4px',
                color: isValid ? '#1890ff' : '#ff4d4f',
                fontSize: '14px',
                cursor: 'pointer',
            }}
            title="Double-click để chỉnh sửa"
        >
            <span>{label}</span>
            {closable && (
                <span
                    onClick={onClose}
                    style={{
                        marginLeft: '4px',
                        cursor: 'pointer',
                        fontSize: '12px',
                    }}
                >
                    ×
                </span>
            )}
        </span>
    );
}

export default EmailInput;
