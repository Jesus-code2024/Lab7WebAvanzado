// src/server.js
import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';

import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/users.routes.js';
import seedRoles from './utils/seedRoles.js';
import seedUsers from './utils/seedUsers.js';
import expressLayouts from 'express-ejs-layouts';

// Configurar variables de entorno
dotenv.config();
const app = express();

// Resolver __dirname (para ES Modules)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(expressLayouts);
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.set('layout', 'layout'); // layout.ejs base

// Health check (Render usa esto para verificar si está viva tu app)
app.get('/health', (_, res) => {
  res.json({ ok: true, env: process.env.NODE_ENV || 'development' });
});

// Rutas API
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);

// Vistas
app.get('/', (_, res) => res.redirect('/signIn'));
app.get('/signIn', (_, res) => res.render('signIn'));
app.get('/signUp', (_, res) => res.render('signUp'));
app.get('/profile', (_, res) => res.render('profile'));
app.get('/dashboard', (_, res) => res.render('dashboard_user'));
app.get('/admin', (_, res) => res.render('dashboard_admin'));
app.get('/403', (_, res) => res.render('403'));
app.use((_, res) => res.status(404).render('404'));

// Conexión a MongoDB y arranque del servidor
const PORT = process.env.PORT || 3000;
const URI = process.env.MONGODB_URI;

async function startServer() {
  try {
    // Configuración recomendada para Atlas
    await mongoose.connect(URI, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 15000,
      socketTimeoutMS: 45000,
    });

    console.log('✅ Conectado a MongoDB Atlas');

    // Ejecutar seeds solo si la conexión es exitosa
    await seedRoles();
    await seedUsers();

    // Iniciar servidor
    app.listen(PORT, () => {
      console.log(`🚀 Servidor corriendo en el puerto ${PORT}`);
    });

    // Manejo elegante de cierre (Render/Heroku)
    process.on('SIGINT', async () => {
      await mongoose.connection.close();
      console.log('🔌 Conexión Mongo cerrada (SIGINT)');
      process.exit(0);
    });
    process.on('SIGTERM', async () => {
      await mongoose.connection.close();
      console.log('🔌 Conexión Mongo cerrada (SIGTERM)');
      process.exit(0);
    });
  } catch (error) {
    console.error('❌ Error al conectar con MongoDB:', error.message);
    process.exit(1);
  }
}

startServer();
