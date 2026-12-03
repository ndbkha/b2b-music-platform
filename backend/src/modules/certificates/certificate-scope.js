const SCOPE_TEXT='Giấy chứng nhận chỉ có hiệu lực đối với các tác phẩm thuộc danh mục ủy quyền và phạm vi gói, được phát trực tiếp qua MusicB2B Web Player tại đúng địa chỉ ghi trên giấy phép. Không bao gồm nhạc từ YouTube, Spotify hoặc bất kỳ nguồn ngoài hệ thống.';
const catalogUrl=()=>new URL('/catalog',process.env.PUBLIC_APP_URL||process.env.CORS_ORIGIN||'http://localhost:3000').toString();
module.exports={SCOPE_TEXT,catalogUrl};
