Deployment quick notes (Render, single service):
- Root Directory: utakah-backend
- Build Command: npm install
- Start Command: npm start
- Node: 18+
Required env vars (Render dashboard): MONGODB_URI, JWT_SECRET (32+ chars), NODE_ENV=production, COOKIE_SECURE=true, COOKIE_SAME_SITE=lax, SERVE_STATIC=true, ALLOWED_ORIGINS=https://YOUR-RENDER-URL.onrender.com, FRONTEND_URL=https://YOUR-RENDER-URL.onrender.com
Atlas: Network Access allow 0.0.0.0/0 (or Render egress IPs), DB user has readWrite on utakah_db.
