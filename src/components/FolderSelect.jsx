import { useState, useEffect } from 'react';
import { Form, Select, message } from 'antd';
import { FolderOutlined } from '@ant-design/icons';
import driveService from '../services/drive.service';

function FolderSelect({ value, onChange }) {
    const [folders, setFolders] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        fetchFolders();
    }, []);

    const fetchFolders = async () => {
        setLoading(true);
        try {
            const data = await driveService.getFolders();

            if (data.success) {
                const folderOptions = data.folders.map(folder => ({
                    value: folder.id,
                    label: (
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <FolderOutlined />
                            {folder.name}
                        </span>
                    )
                }));
                setFolders(folderOptions);
            } else {
                message.error(data.message || 'Không thể tải danh sách folder');
            }
        } catch (error) {
            console.error('Error fetching folders:', error);
            message.error('Lỗi khi tải danh sách folder');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Form.Item
            label={
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <FolderOutlined />
                    Google Drive Folder
                </span>
            }
            name="folder"
        >
            <Select
                placeholder="Chọn folder lưu trữ"
                size="large"
                className="folder-select"
                value={value}
                onChange={onChange}
                loading={loading}
                style={{ width: '100%' }}
                options={folders}
                showSearch
                filterOption={(input, option) =>
                    (option?.label?.props?.children?.[1] || '')
                        .toLowerCase()
                        .includes(input.toLowerCase())
                }
            />
        </Form.Item>
    );
}

export default FolderSelect;
