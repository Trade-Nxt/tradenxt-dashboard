import { execSync } from 'child_process';

// DEPLOY_ENV replaces AWS_BRANCH. Set it in Vercel project settings:
//   dev  → development
//   uat  → uat
//   prod → production
const env = process.env.DEPLOY_ENV || process.env.AWS_BRANCH || 'dev';
const mode = env === 'uat' ? 'uat' : env === 'prod' || env === 'production' ? 'production' : 'development';

console.log(`Building tradenxt-dashboard with mode: ${mode} (env: ${env})`);
execSync(`npx vite build --mode ${mode}`, { stdio: 'inherit' });
