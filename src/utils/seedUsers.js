import bcrypt from 'bcrypt';
import userRepository from '../repositories/UserRepository.js';
import roleRepository from '../repositories/RoleRepository.js';

export default async function seedUsers() {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  const exists = await userRepository.findByEmail(adminEmail);
  if (exists) return;

  let adminRole = await roleRepository.findByName('admin');
  if (!adminRole) adminRole = await roleRepository.create({ name: 'admin' });

  const hashed = await bcrypt.hash(adminPassword, parseInt(process.env.BCRYPT_SALT_ROUNDS || '10'));

  await userRepository.create({
    email: adminEmail,
    password: hashed,
    roles: [adminRole._id],
    name: 'Admin',
    lastName: 'System',
    phoneNumber: '999999999',
    birthdate: new Date('1990-01-01'),
    url_profile: '',
    address: 'HQ'
  });

  console.log(`Admin creado: ${adminEmail}`);
}
