import { useState, useEffect } from 'react';
import { Form, Select, message, Tag } from 'antd';
import { YoutubeOutlined, LockOutlined, UnlockOutlined, EyeInvisibleOutlined } from '@ant-design/icons';
import youtubeService from '../services/youtube.service';

function PlaylistSelect({ value, onChange }) {
    const [playlists, setPlaylists] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        fetchPlaylists();
    }, []);

    const fetchPlaylists = async () => {
        setLoading(true);
        try {
            const data = await youtubeService.getPlaylists();

            if (data.success) {
                const playlistOptions = data.playlists.map(playlist => ({
                    value: playlist.id,
                    label: (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1 }}>
                                <YoutubeOutlined style={{ color: '#ff0000' }} />
                                <span style={{ flex: 1 }}>{playlist.title}</span>
                            </span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <Tag color="blue" style={{ margin: 0 }}>
                                    {playlist.itemCount} videos
                                </Tag>
                                {getPrivacyIcon(playlist.privacyStatus)}
                            </div>
                        </div>
                    ),
                    searchText: playlist.title,
                    privacyStatus: playlist.privacyStatus,
                    itemCount: playlist.itemCount
                }));
                setPlaylists(playlistOptions);
            } else {
                message.error(data.message || 'Không thể tải danh sách playlist');
            }
        } catch (error) {
            console.error('Error fetching playlists:', error);
            message.error('Lỗi khi tải danh sách playlist');
        } finally {
            setLoading(false);
        }
    };

    const getPrivacyIcon = (privacyStatus) => {
        switch (privacyStatus) {
            case 'public':
                return <UnlockOutlined style={{ color: '#52c41a' }} title="Public" />;
            case 'private':
                return <LockOutlined style={{ color: '#ff4d4f' }} title="Private" />;
            case 'unlisted':
                return <EyeInvisibleOutlined style={{ color: '#faad14' }} title="Unlisted" />;
            default:
                return null;
        }
    };

    return (
        <Form.Item
            label={
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <YoutubeOutlined style={{ color: '#ff0000' }} />
                    YouTube Playlist
                </span>
            }
            name="playlist"
        >
            <Select
                placeholder="Chọn playlist YouTube"
                size="large"
                className="playlist-select"
                value={value}
                onChange={onChange}
                loading={loading}
                style={{ width: '100%' }}
                options={playlists}
                showSearch
                filterOption={(input, option) =>
                    (option?.searchText || '')
                        .toLowerCase()
                        .includes(input.toLowerCase())
                }
                optionLabelProp="label"
            />
        </Form.Item>
    );
}

export default PlaylistSelect;
