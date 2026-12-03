/** @type {import('next').NextConfig} */
const nextConfig = {};

if (process.env.GITHUB_PAGES === "true") {
	nextConfig.output = "export";
	nextConfig.basePath = process.env.NEXT_PUBLIC_BASE_PATH || "/b2b-music-platform";
	nextConfig.trailingSlash = true;
}

if (process.env.NEXT_DIST_DIR) {
	nextConfig.distDir = process.env.NEXT_DIST_DIR;
}

export default nextConfig;

