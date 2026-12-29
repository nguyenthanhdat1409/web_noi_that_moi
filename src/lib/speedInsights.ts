/** Bỏ query/hash khỏi URL trước khi gửi số liệu: trang đặt hàng có mã đơn (?ma=), trang tìm kiếm có từ khoá (?q=). */
export const stripQuery = <T extends { url: string }>(event: T): T => ({ ...event, url: event.url.split(/[?#]/)[0] });
