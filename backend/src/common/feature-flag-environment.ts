export function featureFlagEnvironment() {
  const environment = process.env.NODE_ENV;
  return environment === 'test' || environment === 'production' ? environment : 'local';
}
