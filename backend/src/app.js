const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const authRoutes = require('./routes/auth.routes');
const publicRoutes = require('./routes/public.routes');
const offersRoutes = require('./routes/offers.routes');
const couponsRoutes = require('./routes/coupons.routes');
const merchantRoutes = require('./routes/merchant.routes');
const adminRoutes = require('./routes/admin.routes');

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/v1/', limiter);

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'localji-backend' });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1', publicRoutes);
app.use('/api/v1', offersRoutes);
app.use('/api/v1', couponsRoutes);
app.use('/api/v1/merchant', merchantRoutes);
app.use('/api/v1/admin', adminRoutes);

app.use((err, _req, res, _next) => {
  console.error('Unhandled backend error:', err);
  res.status(500).json({
    success: 0,
    status: 'error',
    message: 'Internal server error',
  });
});

module.exports = app;
