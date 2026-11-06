export const STOREFRONT_STORAGE_KEY = "b2b_storefront_workspace";

export const STOREFRONT_PLANS = {
  starter: {
    key: "starter",
    name: "Starter",
    price: 0,
    priceLabel: "Miễn phí",
    storage: "500 GB",
    storageGb: 500,
    members: 5,
  },
  business: {
    key: "business",
    name: "Business",
    price: 1490000,
    priceLabel: "1.490.000 đ",
    storage: "5 TB",
    storageGb: 5120,
    members: 25,
  },
};

export const STOREFRONT_CERTIFICATES = [
  {
    code: "B2B-MUS-2026-0018",
    title: "Thư viện nhạc cửa hàng Minh Anh",
    scope: "Nhạc nền thương mại",
    issuedAt: "12/08/2026",
    expiresAt: "12/08/2027",
  },
  {
    code: "B2B-MUS-2026-0012",
    title: "Bộ nhận diện âm thanh mùa hè",
    scope: "Nhạc quảng cáo tại điểm bán",
    issuedAt: "04/06/2026",
    expiresAt: "04/06/2027",
  },
  {
    code: "B2B-MUS-2025-0094",
    title: "Playlist không gian tiếp khách",
    scope: "Nhạc nền thương mại",
    issuedAt: "21/11/2025",
    expiresAt: "21/11/2026",
  },
];