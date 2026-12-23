const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function(app) {
  app.use(
    '/api',
    createProxyMiddleware({
      target: 'http://localhost:3039',
      changeOrigin: true,
      onProxyReq(proxyReq, req, res) {
        console.log('[Proxy] ▶️', req.method, req.url);
      },
      onProxyRes(proxyRes, req, res) {
        console.log('[Proxy] ⬇️', req.method, req.url, '->', proxyRes.statusCode);
      }
    })
  );
};