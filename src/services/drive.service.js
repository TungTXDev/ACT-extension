import api from '../utils/api';

class DriveService {
    // Get all folders from Google Drive
    async getFolders() {
        try {
            const data = await api.get('/drive/folders');
            return data;
        } catch (error) {
            console.error('Get folders error:', error);
            throw error;
        }
    }

    // Grant permissions to a folder for multiple emails
    async grantPermissions(folderId, emails, role = 'reader', course = null) {
        try {
            const data = await api.post('/drive/grant-permissions', {
                folderId,
                emails,
                role,
                course
            });
            return data;
        } catch (error) {
            console.error('Grant permissions error:', error);
            throw error;
        }
    }
}

export default new DriveService();
