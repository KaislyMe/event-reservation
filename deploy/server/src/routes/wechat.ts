import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import { signToken } from '../middleware/auth';
import { queryOne, execute } from '../db-helpers';
import { config } from '../config';

const router = Router();

// Get WeChat OAuth redirect URL
router.get('/url', (req: Request, res: Response) => {
  const { redirect } = req.query;
  const redirectUri = redirect || '/';
  const state = crypto.randomBytes(8).toString('hex');

  const url = `https://open.weixin.qq.com/connect/oauth2/authorize?appid=${config.wechat.appId}&redirect_uri=${encodeURIComponent(config.baseUrl + '/api/auth/wechat/callback')}&response_type=code&scope=snsapi_base&state=${state}#wechat_redirect`;

  // Store state → redirect mapping (simple in-memory, use Redis in production)
  (req.app as any).wechatStates = (req.app as any).wechatStates || {};
  (req.app as any).wechatStates[state] = redirectUri;

  res.json({ url, state });
});

// WeChat OAuth callback
router.get('/callback', async (req: Request, res: Response) => {
  const { code, state } = req.query;

  if (!code) {
    return res.redirect(config.baseUrl + '/login?error=wechat_failed');
  }

  try {
    // Exchange code for access token
    const tokenUrl = `https://api.weixin.qq.com/sns/oauth2/access_token?appid=${config.wechat.appId}&secret=${config.wechat.appSecret}&code=${code}&grant_type=authorization_code`;
    const tokenRes = await fetch(tokenUrl);
    const tokenData = await tokenRes.json() as any;

    if (tokenData.errcode) {
      console.error('[WECHAT] Token error:', tokenData);
      return res.redirect(config.baseUrl + '/login?error=wechat_failed');
    }

    const openid = tokenData.openid;

    // Find or create user
    let user = queryOne("SELECT id, username, email, role, created_at FROM users WHERE wechat_openid = ?", [openid]);

    if (!user) {
      // Create a new user with placeholder username/email
      const username = `wx_${openid.slice(-8)}`;
      const email = `${openid}@wechat.local`;
      const userId = execute(
        "INSERT INTO users (username, email, password_hash, role, wechat_openid) VALUES (?, ?, ?, 'user', ?)",
        [username, email, '', openid]
      );
      user = { id: userId, username, email, role: 'user', created_at: new Date().toISOString() };
    }

    const jwt = signToken(user);

    // Get the original redirect URL
    const redirectUri = ((req.app as any).wechatStates || {})[state as string] || '/';
    res.redirect(config.baseUrl + redirectUri + `?token=${jwt}`);
  } catch (err) {
    console.error('[WECHAT] Callback error:', err);
    res.redirect(config.baseUrl + '/login?error=wechat_failed');
  }
});

// JSSDK config (for WeChat JS-SDK initialization)
router.post('/jsconfig', (req: Request, res: Response) => {
  const { url } = req.body;
  if (!url) { res.status(400).json({ error: '缺少 url 参数' }); return; }

  const noncestr = crypto.randomBytes(16).toString('hex');
  const timestamp = Math.floor(Date.now() / 1000);
  const ticket = (req.app as any).wechatJsTicket || '';

  // Build signature
  const signStr = `jsapi_ticket=${ticket}&noncestr=${noncestr}&timestamp=${timestamp}&url=${url}`;
  const signature = crypto.createHash('sha1').update(signStr).digest('hex');

  res.json({
    appId: config.wechat.appId,
    timestamp,
    nonceStr: noncestr,
    signature,
  });
});

export default router;
