// Content script to bridge between web page and extension

console.log('🔌 Extension content script loaded on:', window.location.href)

// Listen for messages from web page
window.addEventListener('message', (event) => {
    // Only accept messages from same window
    if (event.source !== window) return

    if (event.data.type === 'TO_EXTENSION') {
        console.log('📨 Content script received message from page:', event.data)

        // Forward to background script
        chrome.runtime.sendMessage(
            {
                type: event.data.action,
                payload: event.data.payload
            },
            (response) => {
                console.log('📥 Background script response:', response)

                // Send response back to page
                window.postMessage({
                    type: 'FROM_EXTENSION',
                    action: event.data.action,
                    response: response
                }, '*')
            }
        )
    }
})

console.log('✅ Content script ready to receive messages')
