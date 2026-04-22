import { storage } from './storage';

const API_BASE_URL = 'http://localhost:3000/api';

class ApiClient {
    constructor(baseURL) {
        this.baseURL = baseURL;
    }

    async getAuthHeaders() {
        const token = await storage.getToken();
        return {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        };
    }

    async get(endpoint) {
        try {
            const headers = await this.getAuthHeaders();
            const response = await fetch(`${this.baseURL}${endpoint}`, {
                method: 'GET',
                headers
            });

            return await response.json();
        } catch (error) {
            console.error('GET request error:', error);
            throw error;
        }
    }

    async post(endpoint, data) {
        try {
            const headers = await this.getAuthHeaders();
            const response = await fetch(`${this.baseURL}${endpoint}`, {
                method: 'POST',
                headers,
                body: JSON.stringify(data)
            });

            return await response.json();
        } catch (error) {
            console.error('POST request error:', error);
            throw error;
        }
    }

    async put(endpoint, data) {
        try {
            const headers = await this.getAuthHeaders();
            const response = await fetch(`${this.baseURL}${endpoint}`, {
                method: 'PUT',
                headers,
                body: JSON.stringify(data)
            });

            return await response.json();
        } catch (error) {
            console.error('PUT request error:', error);
            throw error;
        }
    }

    async delete(endpoint) {
        try {
            const headers = await this.getAuthHeaders();
            const response = await fetch(`${this.baseURL}${endpoint}`, {
                method: 'DELETE',
                headers
            });

            return await response.json();
        } catch (error) {
            console.error('DELETE request error:', error);
            throw error;
        }
    }

    // POST request for Server-Sent Events (SSE) stream
    async postStream(endpoint, data) {
        try {
            const headers = await this.getAuthHeaders();
            const response = await fetch(`${this.baseURL}${endpoint}`, {
                method: 'POST',
                headers,
                body: JSON.stringify(data)
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`HTTP ${response.status}: ${errorText}`);
            }

            return response; // Trả về response để caller xử lý stream
        } catch (error) {
            console.error('POST stream request error:', error);
            throw error;
        }
    }
}

export default new ApiClient(API_BASE_URL);
