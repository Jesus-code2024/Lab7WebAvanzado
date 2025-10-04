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


dotenv.config();
const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(expressLayouts);
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.set('layout', 'layout'); // layout.ejs como base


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

// Conexión Mongo + seed
const PORT = process.env.PORT || 3000;
mongoose.connect(process.env.MONGODB_URI, { autoIndex: true })
  .then(async () => {
    console.log('Mongo connected');
    await seedRoles();
    await seedUsers();
    app.listen(PORT, () => console.log(`Servidor corriendo en el puerto ${PORT}`));
  })
  .catch(err => {
    console.error('Error al conectar con Mongo:', err);
    process.exit(1);
  });
