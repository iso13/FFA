import isCI from 'is-ci';

// Coerce env vars to numbers with sensible CI defaults
const RETRY = Number(process.env.RETRY ?? (isCI ? 1 : 0));
const PARALLEL = Number(process.env.PARALLEL ?? 1);

export default {
  // Feature files
  paths: [process.env.FEATURE_PATH || 'src/features/**/*.feature'],

  // Support & step definitions
  require: [
    'src/support/tracer.ts',
    'src/support/world.ts',
    'src/support/hooks.ts',
    process.env.STEP_PATH || 'src/steps/**/*.steps.ts'
  ],

  // Runtime loaders:
  // - tsconfig-paths/register enables TS path aliases at runtime
  // - tsx/cjs transpiles TS on the fly for Cucumber
  requireModule: ['tsconfig-paths/register', 'tsx/cjs'],

  // Reporters
  format: [
    'progress',
    'json:reports/cucumber/cucumber_report.json',
    'html:reports/cucumber/cucumber_report.html',
    'junit:reports/cucumber/cucumber_report.xml'
  ],
  formatOptions: { snippetInterface: 'async-await' },

  // Retries & parallelism
  retry: RETRY,
  parallel: PARALLEL
};
