/** Pre-filled on login/register while testing. Clear before production release. */
export const DEV_AUTH: {
  name: string;
  email: string;
  password: string;
  setupSecret: string;
} = {
  name: 'LifeLog',
  email: 'lifelog@gmail.com',
  password: 'password123',
  setupSecret: 'lifelog-dev-setup-secret-change-me',
};
