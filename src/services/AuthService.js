import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import userRepository from '../repositories/UserRepository.js';
import roleRepository from '../repositories/RoleRepository.js';

const passwordPolicy = /^(?=.*[A-Z])(?=.*\d)(?=.*[#$%&*@])[A-Za-z\d#$%&*@]{8,}$/;

class AuthService {
  async signUp({ email, password, name, lastName, phoneNumber, birthdate, url_profile = '', address = '', roles = ['user'] }) {
    const existing = await userRepository.findByEmail(email);
    if (existing) {
      const err = new Error('El email ya está en uso');
      err.status = 400;
      throw err;
    }

    if (!passwordPolicy.test(password)) {
      const err = new Error('Contraseña inválida: mínimo 8 caracteres, 1 mayúscula, 1 dígito y 1 especial (# $ % & * @)');
      err.status = 400;
      throw err;
    }

    const hashed = await bcrypt.hash(password, parseInt(process.env.BCRYPT_SALT_ROUNDS || '10'));

    const roleDocs = [];
    for (const r of roles) {
      let roleDoc = await roleRepository.findByName(r);
      if (!roleDoc) roleDoc = await roleRepository.create({ name: r });
      roleDocs.push(roleDoc._id);
    }

    const user = await userRepository.create({
      email, password: hashed, name, lastName, phoneNumber,
      birthdate: new Date(birthdate), url_profile, address, roles: roleDocs
    });

    return { id: user._id, email: user.email, name: user.name };
  }

  async signIn({ email, password }) {
    const user = await userRepository.findByEmail(email);
    if (!user) throw new Error('Credenciales inválidas');

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) throw new Error('Credenciales inválidas');

    const token = jwt.sign(
      { sub: user._id, roles: user.roles.map(r => r.name) },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
    );

    return { token };
  }
}

export default new AuthService();
