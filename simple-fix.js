/**
 * Simple Fix: Click vào item thứ 2 trong dropdown (thường là "Chỉnh sửa")
 * Thay vì tìm theo text/aria-label
 */

// Thay thế phần click "Chỉnh sửa" trong file chính bằng code này:

// SAU KHI CLICK "RIÊNG TƯ" VÀ ĐỢI 1500MS:

// Cách 1: Click vào item thứ 2 trong dropdown
const dropdownItems = await this.page.$$('tp-yt-paper-listbox ytcp-ve');
if (dropdownItems && dropdownItems.length >= 2) {
    await dropdownItems[1].click({ force: true }); // Item thứ 2 (index 1)
    console.log('✅ Đã click item thứ 2 trong dropdown');
} else {
    // Fallback: tìm theo text
    const editBtn = await this.page.$('ytcp-button:has-text("Chỉnh sửa")');
    if (editBtn) {
        await editBtn.click({ force: true });
        console.log('✅ Đã click "Chỉnh sửa" (fallback)');
    }
}
