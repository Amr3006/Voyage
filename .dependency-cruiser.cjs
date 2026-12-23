module.exports = {
  forbidden: [
    { name: 'no-cycles', severity: 'error', from: {}, to: { circular: true } },
    {
      name: 'domain-is-independent', severity: 'error',
      from: { path: '/domain/' },
      to: { path: '/(application|infrastructure|presentation)/|node_modules/(@nestjs|pg)/' },
    },
    {
      name: 'application-avoids-adapters', severity: 'error',
      from: { path: '/application/' }, to: { path: '/(infrastructure|presentation)/' },
    },
    {
      name: 'no-sync-imports', severity: 'error',
      from: { path: '/modules/', pathNot: '/modules/sync/' },
      to: { path: '/modules/sync/' },
    },
  ],
  options: { doNotFollow: { path: 'node_modules' }, tsPreCompilationDeps: true },
};
