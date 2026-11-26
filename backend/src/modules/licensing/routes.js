const router = require('express').Router();
const db = require('../../config/db');
const {
  verifyAccessToken,
  requireRoles
} = require('../../middlewares/auth.middleware');
const orders = require('./orders');
const {
  TERMS_VERSION,
  fail
} = require('./policy');
const handle = fn => async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    await fn(req, res);
  } catch (error) {
    if (!error.status) console.error('[Licensing]', error);
    res.status(error.status || 500).json({
      success: false,
      error: error.status ? error.message : 'Không thể xử lý cấp phép. Vui lòng thử lại.'
    });
  }
};
router.get('/plans', handle(async (_req, res) => res.json({
  success: true,
  terms_version: TERMS_VERSION,
  mock_payments_enabled: process.env.NODE_ENV !== 'production' && process.env.ENABLE_MOCK_PAYMENTS === 'true',
  data: (await db.query('SELECT * FROM subscription_plans WHERE active=TRUE ORDER BY price,id')).rows
})));
router.get('/certificates/verify/:certificateCode', require('../certificates/certificates.controller').verify);
router.use(verifyAccessToken);
router.get('/orders', requireRoles('BUSINESS', 'ADMIN'), handle(async (req, res) => res.json({
  success: true,
  data: await orders.list(req.user)
})));
router.post('/orders', requireRoles('BUSINESS'), handle(async (req, res) => res.status(201).json({
  success: true,
  data: await orders.create(req.user.id, req.body)
})));
router.post('/orders/:id/confirm', requireRoles('BUSINESS', 'ADMIN'), handle(async (req, res) => {
  if (!/^[1-9]\d*$/.test(req.params.id)) throw fail(400, 'Mã đơn không hợp lệ.');
  res.json({
    success: true,
    data: await orders.activate(Number(req.params.id), req.user, {
      mock: true
    })
  });
}));
router.post('/admin/orders/:id/activate', requireRoles('ADMIN'), handle(async (req, res) => {
  if (!/^[1-9]\d*$/.test(req.params.id)) throw fail(400, 'Mã đơn không hợp lệ.');
  res.json({
    success: true,
    data: await orders.activate(Number(req.params.id), req.user)
  });
}));
router.get('/songs/stream/:id', requireRoles('BUSINESS', 'ADMIN', 'ARTIST'), require('../audio/audio.controller').streamAudio);
const plans = require('./plans');
router.get('/admin/plans', requireRoles('ADMIN'), handle(async (_req, res) => res.json({
  success: true,
  data: (await db.query('SELECT * FROM subscription_plans ORDER BY id')).rows
})));
router.post('/admin/plans', requireRoles('ADMIN'), handle(async (req, res) => {
  try {
    res.status(201).json({
      success: true,
      data: await plans.create(req.body)
    });
  } catch (e) {
    if (e.code === '23505') throw fail(409, 'Mã gói đã tồn tại.');
    throw e;
  }
}));
router.put('/admin/plans/:id', requireRoles('ADMIN'), handle(async (req, res) => res.json({
  success: true,
  data: await plans.update(Number(req.params.id) || 0, req.body)
})));
router.delete('/admin/plans/:id', requireRoles('ADMIN'), handle(async (req, res) => res.json({
  success: true,
  data: await plans.remove(Number(req.params.id) || 0)
})));
const plays = require('./plays');
const royalties = require('./royalties');
router.post('/play-sessions', requireRoles('BUSINESS'), handle(async (req, res) => res.status(201).json({
  success: true,
  data: await plays.start(req.user.id, Number(req.body.track_id))
})));
router.post('/track-play', requireRoles('BUSINESS'), handle(async (req, res) => res.json({
  success: true,
  data: await plays.record(req.user.id, req.body)
})));
router.put('/admin/royalty-splits/:id', requireRoles('ADMIN'), handle(async (req, res) => res.json({
  success: true,
  data: await royalties.splits(Number(req.params.id), req.body.splits)
})));
router.post('/admin/royalties/settle', requireRoles('ADMIN'), handle(async (req, res) => res.json({
  success: true,
  data: await royalties.settle(req.user.id, req.body)
})));
router.get('/payouts', requireRoles('ADMIN', 'ARTIST'), handle(async (req, res) => res.json({
  success: true,
  data: (await db.query(`SELECT p.*,
    (SELECT COALESCE(SUM(other.net_amount),0)>=200000 FROM payouts other WHERE other.artist_id=p.artist_id AND other.status='pending') AS balance_eligible
    FROM payouts p WHERE ($1::boolean OR p.artist_id=$2) ORDER BY p.period_month DESC,p.id DESC LIMIT 500`, [req.user.role === 'ADMIN', req.user.id])).rows
})));
router.patch('/admin/payouts/:id/paid', requireRoles('ADMIN'), handle(async (req, res) => res.json({
  success: true,
  data: await royalties.markPaid(Number(req.params.id), req.body.payment_reference)
})));
module.exports = router;
