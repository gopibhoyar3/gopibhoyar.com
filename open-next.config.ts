// OpenNext configuration for deploying Next.js 15 to AWS
// Docs: https://opennext.js.org
// open-next is installed at deploy time via npx open-next@latest build
// Type is inlined here to avoid a devDependency requirement
type OpenNextConfig = {
  default?: {
    override?: {
      wrapper?: string;
    };
  };
};

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const config: OpenNextConfig = {
  default: {
    // Main server Lambda function (handles API routes + SSR)
    override: {
      wrapper: "aws-lambda", // Buffered mode — required for API Gateway (streaming only works with Function URLs)
    },
  },
  // Assets are automatically uploaded to S3 by the deploy script
};

export default config;
