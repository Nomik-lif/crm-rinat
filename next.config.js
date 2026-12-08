/** @type {import('next').NextConfig} */
const nextConfig = {
  // PWA support — will be added later
  experimental: {
    // Never reuse a page the browser already showed: after a save every screen must read fresh data.
    // This lets a save navigate once, without router.refresh() loading the page extra times.
    staleTimes: { dynamic: 0 },
  },
}

module.exports = nextConfig
