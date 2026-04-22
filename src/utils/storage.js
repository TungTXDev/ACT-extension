// Chrome Extension Storage Helper

export const storage = {
    // Get item from chrome.storage.local
    async get(key) {
        return new Promise((resolve) => {
            chrome.storage.local.get([key], (result) => {
                resolve(result[key])
            })
        })
    },

    // Set item to chrome.storage.local
    async set(key, value) {
        return new Promise((resolve) => {
            chrome.storage.local.set({ [key]: value }, () => {
                resolve()
            })
        })
    },

    // Remove item from chrome.storage.local
    async remove(key) {
        return new Promise((resolve) => {
            chrome.storage.local.remove([key], () => {
                resolve()
            })
        })
    },

    // Clear all items
    async clear() {
        return new Promise((resolve) => {
            chrome.storage.local.clear(() => {
                resolve()
            })
        })
    },

    // Auth specific methods
    async getToken() {
        return await this.get('token')
    },

    async setToken(token) {
        await this.set('token', token)
    },

    async getUser() {
        const userStr = await this.get('user')
        return userStr ? JSON.parse(userStr) : null
    },

    async setUser(user) {
        await this.set('user', JSON.stringify(user))
    },

    async clearAuth() {
        await this.remove('token')
        await this.remove('user')
    }
}
