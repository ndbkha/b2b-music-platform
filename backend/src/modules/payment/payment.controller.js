const SubscriptionModel = require("../../models/subscription.model");

const sendError = (res, status, message) => {
    return res.status(status).json({
        success: false,
        error: message,
        message,
    });
};

exports.mockCheckout = async (req, res) => {
    try {
        const rawPaymentMethod = req.body?.payment_method ?? "MOCK_PAYMENT";
        const paymentMethod =
            typeof rawPaymentMethod === "string" ? rawPaymentMethod.trim().toUpperCase() : "";

        if (paymentMethod !== "MOCK_PAYMENT") {
            return sendError(res, 400, "Phương thức thanh toán chỉ hỗ trợ MOCK_PAYMENT");
        }

        const orders = (await SubscriptionModel.checkoutCart(req.user, { paymentMethod })).map((order) =>
            order.certificate
                ? {
                      ...order,
                      // Point at the authenticated certificates API instead of the
                      // stored static path, which is no longer served publicly.
                      certificate: {
                          ...order.certificate,
                          pdf_file_path: `/api/certificates/download/${order.certificate.certificate_code}`,
                      },
                  }
                : order,
        );
        const totalAmount = orders.reduce((sum, order) => sum + Number(order.total_bill_amount), 0);

        return res.status(201).json({
            success: true,
            message: "Thanh toán thành công",
            data: {
                orders,
                total_orders: orders.length,
                total_amount: Number(totalAmount.toFixed(2)),
            },
        });
    } catch (error) {
        if (error.statusCode === 400) {
            return sendError(res, 400, error.message);
        }
        console.error("[Mock Checkout Error]:", error);
        return sendError(res, 500, "Lỗi máy chủ khi xử lý thanh toán");
    }
};

exports.getPaymentHistory = async (req, res) => {
    try {
        const history = await SubscriptionModel.findPaymentHistoryByUserId(req.user.id);
        return res.status(200).json({
            success: true,
            data: history,
        });
    } catch (error) {
        console.error("[Payment History Error]:", error);
        return sendError(res, 500, "Lỗi máy chủ khi lấy lịch sử thanh toán");
    }
};
