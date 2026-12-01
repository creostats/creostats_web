const nextConfig = {
  async redirects() {
    return [{ source: '/discover', destination: '/', permanent: false }];
  },
  experimental: {
    serverActions: { bodySizeLimit: '4mb' },
  },
};

export default nextConfig;
