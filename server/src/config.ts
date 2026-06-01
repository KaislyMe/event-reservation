export const config = {
  wechat: {
    appId: process.env.WECHAT_APP_ID || '',
    appSecret: process.env.WECHAT_APP_SECRET || '',
    token: process.env.WECHAT_TOKEN || '',
  },
  jwtSecret: process.env.JWT_SECRET || 'event-reservation-secret-dev',
  baseUrl: process.env.BASE_URL || 'http://localhost:5173',
};
