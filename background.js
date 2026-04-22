// Background script to handle messages from content script

console.log('🚀 Extension background script loaded')

// Listen for messages from content script (not external)
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log('📨 Received message:', request)
    console.log('📨 Sender:', sender)

    if (request.type === 'AUTH_SUCCESS') {
        console.log('🔐 AUTH_SUCCESS received')
        const { token, user } = request.payload
        console.log('🔐 Token:', token ? 'exists' : 'missing')
        console.log('🔐 User:', user)

        chrome.storage.local.set(
            {
                token: token,
                user: JSON.stringify(user)
            },
            () => {
                console.log('✅ Auth data saved to extension storage')
                console.log('✅ Saved user:', user)
                sendResponse({ success: true })
            }
        )
        return true // Keep message channel open for async response
    }

    if (request.type === 'LOGOUT') {
        console.log('🚪 LOGOUT received')
        chrome.storage.local.remove(['token', 'user'], () => {
            console.log('✅ Auth data cleared from extension storage')
            sendResponse({ success: true })
        })
        return true
    }

    // Không xử lý message này - để content script khác xử lý
    console.log('⚠️ Unknown message type (ignoring):', request.type)
    return false // Không giữ channel mở
})
