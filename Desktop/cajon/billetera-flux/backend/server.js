import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';

import authRoutes from './routes/authRoutes.js';
import transaccionesRoutes from './routes/transaccionesRoutes.js';
import clientesRoutes from './routes/clientes.js';
import retirosRoutes from './routes/retirosRoutes.js';
import notificacionesRoutes from './routes/notificacionesRoutes.js';
import configRoutes from './routes/configRoutes.js';
import refreshRoutes from './routes/refreshRoutes.js';
import { MercadoPagoConfig, Preference } from 'mercadopago';
import mercadoRoutes from './routes/mercadoRoutes.js';
import { scheduleCuponCleanup } from './services/cuponCleanup.js';
import { apiRateLimiter, authRateLimiter, preventParameterPollution, sanitizeAndBlockMalicious, securityHeaders, strictJson, globalRateLimiter } from './middleware/security.js';

dotenv.config();
const app = express();

// Agrego las credenciales
const client = new MercadoPagoConfig({ accessToken: 'MP_ACCESS_TOKEN' });
app.use(express.urlencoded({ extended: true }));

app.use(
  cors({
    origin: (origin, cb) => {
      const allowed = (process.env.CORS_ORIGINS || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      // Permitir requests sin origin (curl, postman) y si no hay allowlist configurada
      if (!origin || allowed.length === 0) return cb(null, true);
      if (allowed.includes(origin)) return cb(null, true);
      return cb(new Error('CORS: origin no permitido'), false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(securityHeaders());
app.use(globalRateLimiter());
app.use(preventParameterPollution());
app.use(apiRateLimiter());
app.use(strictJson());
app.use(express.json({ limit: '100kb' }));
app.use(sanitizeAndBlockMalicious());

app.use('/api/auth', authRateLimiter(), authRoutes);
app.use('/api/transacciones', transaccionesRoutes);
app.use('/api/clientes', clientesRoutes);
app.use('/api/retiros', retirosRoutes);
app.use('/api/notificaciones', notificacionesRoutes);
app.use('/api/config', configRoutes);
app.use('/api/refresh', refreshRoutes);

app.use('/api/mercadopago', mercadoRoutes);

scheduleCuponCleanup();

app.use(
  '/public',
  express.static(path.join(process.cwd(), '../frontend/public'))
);

app.get('/', (req, res) => res.json({ ok: true }));

const port = process.env.PORT || 4000;
app.listen(port, () =>
  console.log(`Servidor backend corriendo en puerto ${port}`)
);
