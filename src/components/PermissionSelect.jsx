import { Form, Radio } from 'antd';
import { LockOutlined } from '@ant-design/icons';

function PermissionSelect({ value, onChange }) {
    const permissions = [
        { value: 'reader', name: 'Viewer', label: 'Viewer - Chỉ xem' },
        { value: 'commenter', name: 'Commenter', label: 'Commenter - Xem và comment' },
        { value: 'writer', name: 'Editor', label: 'Editor - Xem, comment và chỉnh sửa' },
        { value: 'owner', name: 'Owner', label: 'Owner - Toàn quyền' }
    ];

    return (
        <Form.Item
            label={
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <LockOutlined />
                    Quyền truy cập
                </span>
            }
            name="permission"
            initialValue="reader"
        >
            <Radio.Group value={value} onChange={onChange}>
                {permissions.map(perm => (
                    <Radio key={perm.value} value={perm.value}>
                        {perm.name}
                    </Radio>
                ))}
            </Radio.Group>
        </Form.Item>
    );
}

export default PermissionSelect;
