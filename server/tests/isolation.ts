export function assertIsolatedTestDatabase() {
  if (process.env.NODE_ENV !== 'test' || !/^salesdesk_test_[a-zA-Z0-9_]+$/.test(process.env.DB_NAME || '')) {
    throw new Error('Tests require NODE_ENV=test and a dedicated salesdesk_test_* database.');
  }
}
