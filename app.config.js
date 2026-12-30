// Only the explicitly selected Play build may consume an owner-confirmed version code.
// No account credentials, Play secrets or Supabase service keys are used here.
const { checkedPlayVersion } = require('./lib/playReleaseConfig.cjs');
module.exports = ({ config }) => {
  if (process.env.PAWSTORY_PLAY_BUILD !== '1' && process.env.EAS_BUILD_PROFILE !== 'production') return config;
  return { ...config, android: { ...config.android, versionCode: checkedPlayVersion(process.env) } };
};
