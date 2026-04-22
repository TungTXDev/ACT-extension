import api from '../utils/api';

class YoutubeService {
    // Get all playlists (including private)
    async getPlaylists() {
        try {
            const data = await api.get('/youtube/playlists');
            return data;
        } catch (error) {
            console.error('Get playlists error:', error);
            throw error;
        }
    }

    // Get videos in a playlist
    async getPlaylistVideos(playlistId) {
        try {
            const data = await api.get(`/youtube/playlists/${playlistId}/videos`);
            return data;
        } catch (error) {
            console.error('Get playlist videos error:', error);
            throw error;
        }
    }
}

export default new YoutubeService();
