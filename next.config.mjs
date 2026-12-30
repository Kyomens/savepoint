/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverActions: { bodySizeLimit: '6mb' },
    // as fontes das imagens de compartilhar vão junto no deploy
    outputFileTracingIncludes: { '/api/cartao/**': ['./assets/*.ttf'] },
  },
  eslint: { ignoreDuringBuilds: true },
};
export default nextConfig;
