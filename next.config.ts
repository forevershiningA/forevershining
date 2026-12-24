import type { NextConfig } from 'next';
import createMDX from '@next/mdx';
import { type CodeHikeConfig } from 'codehike/mdx';
import { createRequire } from 'node:module';

const sentryConfig = createRequire(`${process.cwd()}/next.config.ts`)(
  '@sentry/nextjs/config',
) as {
  withSentryConfig: (
    config: NextConfig,
    options: {
      org: string;
      project: string;
      tunnelRoute: string;
      authToken?: string;
      silent: boolean;
      sourcemaps?: { disable: boolean };
      release?: {
        name?: string;
        deploy?: false | { env: string; url?: string };
      };
    },
  ) => NextConfig;
};
const { withSentryConfig } = sentryConfig;
const sentryReleaseName =
  process.env.SENTRY_RELEASE ||
  process.env.VERCEL_GIT_COMMIT_SHA ||
  process.env.GITHUB_SHA;

const nextConfig = () =>
  ({
    // Next.js 16 isolates development in <distDir>/dev.
    distDir:
      process.env.DESIGNER_MCP_PILOT === '1'
        ? '.next-openbot-pilot'
        : process.env.DESIGN_PREVIEW_CAPTURE === '1'
          ? '.next-design-previews'
          : '.next',
    pageExtensions: ['js', 'jsx', 'mdx', 'ts', 'tsx'],
    typescript: { ignoreBuildErrors: true },
    // Optimize production build
    reactStrictMode: true,
    poweredByHeader: false,
    agentRules: false,
    experimental: {
      agentUpgrade: false,
      cpus: 1,
      // Reduce peak Webpack memory on constrained build machines.
      webpackMemoryOptimizations: true,
      // Keep compilation in the main process on Vercel to avoid the combined
      // memory overhead of the Next.js coordinator and its Webpack worker.
      webpackBuildWorker: process.env.VERCEL !== '1',
      // Optimize for faster builds
      optimizePackageImports: [
        '@react-three/drei',
        '@react-three/fiber',
        'three',
      ],
    },
    webpack: (config, { dev }) => {
      const vercelBuild = process.env.VERCEL === '1' && !dev;
      // Limit concurrent module work on Vercel's standard build machines.
      const override = Number(process.env.WEBPACK_PARALLELISM || '');
      config.parallelism =
        Number.isInteger(override) && override > 0
          ? override
          : vercelBuild
            ? 1
            : config.parallelism;
      if (vercelBuild) {
        // Avoid retaining and serializing Webpack's persistent compilation cache.
        config.cache = false;
      }

      // Do not trigger file watching / hot recompilation on generated drafts, outputs, or test scripts
      config.watchOptions = {
        ...(config.watchOptions || {}),
        ignored: ['**/output/**', '**/scratch/**', '**/.git/**'],
      };

      return config;
    },
    // Exclude large static assets from serverless functions
    // NOTE: These files are still publicly accessible, just not bundled with serverless functions
    outputFileTracingExcludes: {
      '*': [
        'public/ml/**/*',
        'public/designs/**/*', // Canonical rollout artifacts are static assets; do not bundle in functions
        'public/gallery/**/*', // Memorial gallery photos are served statically, never read by functions
        'public/images/template-previews/**/*', // Static 3D template renders served from CDN, never traced in functions
        'public/shapes/**/*',
        'public/additions/**/*',
        'public/png/**/*', // 343 MB motifs + 34 MB emblems
        'public/emblems/**/*', // 33 MB
        'public/hdri/**/*', // 27 MB HDR files
        'public/saved-designs/**/*', // 20 MB screenshots
        'public/screenshots/**/*', // 245 MB 3D screenshots + thumbnails
        'public/textures/**/*', // 17 MB
        'public/json/firstnames_*.json', // 15 MB
        'public/backgrounds/**/*', // Large background images
        'public/data/**/*', // Design data
        'node_modules/@img/**/*', // Sharp dependencies (32 MB)
        'node_modules/@swc/**/*', // SWC compiler binaries
        'node_modules/three/**/*', // Three.js source (compiled separately)
        'node_modules/esbuild/**/*', // esbuild binaries
        '.next/cache/**/*', // Build cache
      ],
    },
    turbopack: { root: process.cwd() },
    images: {
      remotePatterns: [
        { protocol: 'https', hostname: '**.vercel.app' },
        { protocol: 'https', hostname: 'www.forevershining.com.au' },
      ],
      formats: ['image/avif', 'image/webp'],
      qualities: [75, 90, 100],
    },
    // Enable compression
    compress: true,
    // Performance monitoring
    logging: { fetches: { fullUrl: true } },
    // Headers for caching static assets
    async redirects() {
      return [
        {
          source: '/:path*',
          has: [{ type: 'host', value: 'www.forevershining.org' }],
          destination: 'https://forevershining.org/:path*',
          permanent: true,
        },
        {
          source: '/select-product/:path+',
          destination: '/select-product',
          permanent: true,
        },
        {
          source: '/products/bronze-plaque/:path*',
          destination: '/memorials/plaques',
          permanent: true,
        },
        {
          source:
            '/products/:headstone(laser-etched-black-granite-headstone|traditional-engraved-headstone)/:path*',
          destination: '/memorials/headstones',
          permanent: true,
        },
        {
          source: '/products/:path*',
          destination: '/memorials',
          permanent: true,
        },
        { source: '/seo', destination: '/designs', permanent: true },
        ...['pricing', 'buying-guide'].map((slug) => ({
          source: `/designs/guide/${slug}`,
          destination: `/memorials/${slug}`,
          permanent: true as const,
        })),
        {
          source: '/designs/guide/cemetery-regulations',
          destination: '/memorials/cemetery-requirements',
          permanent: true,
        },
      ];
    },
    async headers() {
      return [
        {
          source: '/:path*',
          headers: [
            {
              key: 'Content-Security-Policy-Report-Only',
              value: [
                "default-src 'self'",
                "base-uri 'self'",
                "object-src 'none'",
                "frame-ancestors 'self'",
                "form-action 'self' https://checkout.stripe.com",
                // Next.js development bundles evaluate source maps for debugging.
                `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''} https://js.stripe.com`,
                "style-src 'self' 'unsafe-inline'",
                "img-src 'self' data: blob: https:",
                "font-src 'self' data:",
                "connect-src 'self' https://api.stripe.com https://*.stripe.com",
                "frame-src 'self' https://js.stripe.com https://hooks.stripe.com https://checkout.stripe.com",
                "media-src 'self' blob:",
                "worker-src 'self' blob:",
                'report-uri /api/csp-report',
                'report-to csp-endpoint',
              ].join('; '),
            },
            {
              key: 'Reporting-Endpoints',
              value: 'csp-endpoint="/api/csp-report"',
            },
            { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
            { key: 'X-Content-Type-Options', value: 'nosniff' },
            {
              key: 'Referrer-Policy',
              value: 'strict-origin-when-cross-origin',
            },
            {
              key: 'Permissions-Policy',
              value: 'camera=(), microphone=(), geolocation=()',
            },
          ],
        },
        {
          source: '/xml/:path*',
          headers: [
            {
              key: 'Cache-Control',
              value: 'public, max-age=86400, stale-while-revalidate=604800',
            },
          ],
        },
        {
          source: '/json/:path*',
          headers: [
            {
              key: 'Cache-Control',
              value: 'public, max-age=86400, stale-while-revalidate=604800',
            },
          ],
        },
        {
          source: '/shapes/:path*',
          headers: [
            {
              key: 'Cache-Control',
              value: 'public, max-age=31536000, immutable',
            },
          ],
        },
        {
          source: '/ml/:path*',
          headers: [
            {
              key: 'Cache-Control',
              value: 'public, max-age=604800, stale-while-revalidate=2592000', // 1 week cache, 30 day stale
            },
          ],
        },
      ];
    },
  }) satisfies NextConfig;

const codeHikeConfig = {
  components: { code: 'MyCode', inlineCode: 'MyInlineCode' },
} satisfies CodeHikeConfig;

const withMDX = createMDX({
  options: {
    remarkPlugins: [['remark-codehike', codeHikeConfig]],
    recmaPlugins: [['recma-codehike', codeHikeConfig]],
  },
});

export default () =>
  withMDX(
    withSentryConfig(nextConfig(), {
      org: 'forever-shining',
      project: 'forever-shining-nextjs',
      tunnelRoute: '/sentry-tunnel',
      authToken: process.env.SENTRY_AUTH_TOKEN,
      silent: !process.env.CI,
      // Source map generation increases peak memory on standard Vercel builders.
      sourcemaps: {
        disable:
          process.env.VERCEL === '1' &&
          process.env.SENTRY_BUILD_SOURCEMAPS !== '1',
      },
      release: {
        name: sentryReleaseName,
        deploy:
          process.env.VERCEL_ENV === 'production'
            ? {
                env: 'production',
                url: process.env.VERCEL_URL
                  ? `https://${process.env.VERCEL_URL}`
                  : undefined,
              }
            : false,
      },
    }),
  );
