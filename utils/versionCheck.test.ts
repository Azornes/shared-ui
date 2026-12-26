import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatVersionTag,
  parseVersionTuple,
  compareVersionStrings,
  resolveVersionStatus,
  extractGitHubRepo,
  extractVersionFromManifest,
  buildDefaultVersionSources,
  isResourceVersionCheckable,
  createResourceVersionChecker,
  type VersionFetchLike,
} from './versionCheck.ts';

test('formatVersionTag, parseVersionTuple, compareVersionStrings, and resolveVersionStatus handle SemVer accurately', () => {
  assert.equal(formatVersionTag('3.1.0'), 'v3.1.0');
  assert.equal(formatVersionTag('v1.8.1'), 'v1.8.1');
  assert.equal(formatVersionTag('   '), '');

  assert.deepEqual(parseVersionTuple('v3.10.2'), [3, 10, 2]);
  assert.deepEqual(parseVersionTuple('invalid'), []);

  assert.equal(compareVersionStrings('1.8.1', '1.10.0'), -1);
  assert.equal(compareVersionStrings('3.1.0', '3.1.0'), 0);
  assert.equal(compareVersionStrings('3.2.0', '3.1.9'), 1);
  assert.equal(compareVersionStrings('1.8', '1.8.0'), 0);

  assert.equal(resolveVersionStatus('1.8.1', '1.9.0'), 'update_available');
  assert.equal(resolveVersionStatus('3.1.0', '3.1.0'), 'current');
  assert.equal(resolveVersionStatus('3.2.0', '3.1.0'), 'current');
  assert.equal(resolveVersionStatus('3.1.0', null), 'unavailable');
  assert.equal(resolveVersionStatus('3.1.0', ''), 'unavailable');
});

test('extractGitHubRepo parses repo URLs and ignores non-repo subpages such as /issues', () => {
  assert.deepEqual(extractGitHubRepo('https://github.com/example/demo-app'), {
    owner: 'example',
    repo: 'demo-app',
  });
  assert.deepEqual(extractGitHubRepo('https://github.com/Azornes/shared-ui.git'), {
    owner: 'Azornes',
    repo: 'shared-ui',
  });
  assert.equal(extractGitHubRepo('https://github.com/example/demo-app/issues'), null);
  assert.equal(extractGitHubRepo('https://example.com/docs'), null);
});

test('extractVersionFromManifest parses JSON, TOML, GitHub Releases, and GitHub Tags lists', () => {
  assert.equal(extractVersionFromManifest('{"name":"shared-ui","version":"1.8.1"}', 'json'), '1.8.1');
  assert.equal(extractVersionFromManifest('{"tag_name":"v3.2.0"}', 'json'), '3.2.0');
  assert.equal(
    extractVersionFromManifest('[project]\nname = "resolver"\nversion = "2.4.1"\n', 'toml'),
    '2.4.1'
  );
  assert.equal(
    extractVersionFromManifest(
      JSON.stringify([{ name: 'v1.8.0' }, { name: 'v1.10.0' }, { name: 'v1.9.2' }]),
      'github-tags'
    ),
    '1.10.0'
  );
});

test('buildDefaultVersionSources orders raw manifests before GitHub Releases and Tags fallbacks', () => {
  const sources = buildDefaultVersionSources('https://github.com/example/demo-app', {
    rawManifestUrls: ['https://raw.githubusercontent.com/example/demo-app/master/src-tauri/tauri.conf.json'],
  });
  assert.equal(sources.length, 3);
  assert.equal(sources[0].url, 'https://raw.githubusercontent.com/example/demo-app/master/src-tauri/tauri.conf.json');
  assert.equal(sources[0].maxAttempts, 3);
  assert.equal(sources[1].url, 'https://api.github.com/repos/example/demo-app/releases/latest');
  assert.equal(sources[2].url, 'https://api.github.com/repos/example/demo-app/tags?per_page=10');

  assert.equal(isResourceVersionCheckable('https://github.com/example/demo-app/issues', undefined), false);
  assert.equal(isResourceVersionCheckable('https://github.com/example/demo-app', '3.1.0', false), false);
  assert.equal(isResourceVersionCheckable('https://github.com/example/demo-app', '3.1.0'), true);
});

test('createResourceVersionChecker retries primary raw manifest, falls back on failure, and caches only successes', async () => {
  let clock = 10_000;
  const calls: string[] = [];

  const isRawGithub = (u: string) => {
    try {
      return new URL(u).hostname === 'raw.githubusercontent.com';
    } catch {
      return false;
    }
  };

  const mockFetch: VersionFetchLike = async (url) => {
    calls.push(url);
    if (isRawGithub(url)) {
      // Simulate transient 502 on attempt 1, then success on attempt 2
      const rawCalls = calls.filter(isRawGithub).length;
      if (rawCalls === 1) {
        return { ok: false, status: 502, text: async () => '' };
      }
      return { ok: true, status: 200, text: async () => '{"version":"1.9.0"}' };
    }
    return { ok: false, status: 404, text: async () => '' };
  };

  const checker = createResourceVersionChecker({
    fetchImpl: mockFetch,
    now: () => clock,
    defaultCacheTtlMs: 60_000,
    defaultFailureRetryMs: 10_000,
  });

  const target = {
    key: 'shared-ui',
    label: 'shared-ui',
    href: 'https://github.com/Azornes/shared-ui',
    currentVersion: '1.8.1',
    config: {
      rawManifestUrls: ['https://raw.githubusercontent.com/Azornes/shared-ui/main/package.json'],
    },
  };

  const first = await checker.check(target);
  assert.equal(first.status, 'update_available');
  assert.equal(first.latestVersion, '1.9.0');
  assert.equal(first.fromCache, false);
  assert.equal(calls.length, 2);

  // Within TTL: served from cache without additional network requests
  clock += 5_000;
  const second = await checker.check(target);
  assert.equal(second.fromCache, true);
  assert.equal(second.latestVersion, '1.9.0');
  assert.equal(calls.length, 2);

  // Force bypasses cache
  const forced = await checker.check(target, { force: true });
  assert.equal(forced.fromCache, false);
  assert.equal(calls.length, 3);
});

test('createResourceVersionChecker does NOT cache failed checks and falls back to GitHub Tags / custom fallback', async () => {
  let clock = 100_000;
  let allowTags = false;
  const calls: string[] = [];

  const mockFetch: VersionFetchLike = async (url) => {
    calls.push(url);
    if (url.includes('/tags') && allowTags) {
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify([{ name: 'v3.1.0' }]),
      };
    }
    return { ok: false, status: 404, text: async () => '' };
  };

  const checker = createResourceVersionChecker({
    fetchImpl: mockFetch,
    now: () => clock,
    defaultFailureRetryMs: 30_000,
  });

  const target = {
    key: 'demo-app',
    label: 'Demo App',
    href: 'https://github.com/example/demo-app',
    currentVersion: '3.1.0',
  };

  const failed = await checker.check(target);
  assert.equal(failed.status, 'unavailable');
  assert.equal(failed.latestVersion, null);
  assert.equal(checker.getCached('demo-app'), null);

  // Within failure backoff window without force: does not spam network
  const callsAfterFail = calls.length;
  clock += 5_000;
  const backedOff = await checker.check(target);
  assert.equal(backedOff.status, 'unavailable');
  assert.equal(calls.length, callsAfterFail);

  // After failure backoff window expires (or with force), retries and succeeds via Tags fallback
  allowTags = true;
  clock += 35_000;
  const recovered = await checker.check(target);
  assert.equal(recovered.status, 'current');
  assert.equal(recovered.latestVersion, '3.1.0');
  assert.ok(checker.getCached('demo-app'));
});

test('aborted check does not poison failure backoff or block immediate remount check (StrictMode)', async () => {
  let fetchCount = 0;

  const mockFetch: VersionFetchLike = async (_url, init) => {
    fetchCount += 1;
    if (init?.signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    if (fetchCount === 1) {
      return await new Promise((_resolve, reject) => {
        init?.signal?.addEventListener(
          'abort',
          () => reject(new DOMException('Aborted', 'AbortError')),
          { once: true }
        );
      });
    }
    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ version: '1.9.0' }),
    };
  };

  const checker = createResourceVersionChecker({
    fetchImpl: mockFetch,
    defaultFailureRetryMs: 300_000,
  });

  const target = {
    key: 'shared-ui',
    label: 'shared-ui',
    href: 'https://github.com/Azornes/shared-ui',
    currentVersion: '1.8.1',
    config: {
      rawManifestUrls: ['https://raw.githubusercontent.com/Azornes/shared-ui/main/package.json'],
    },
  };

  const controller1 = new AbortController();
  const firstPromise = checker.check(target, { signal: controller1.signal });
  controller1.abort();

  // Immediately simulate StrictMode remount before first promise even settles
  const controller2 = new AbortController();
  const secondResult = await checker.check(target, { signal: controller2.signal });
  await firstPromise;

  assert.equal(secondResult.status, 'update_available');
  assert.equal(secondResult.latestVersion, '1.9.0');
  assert.equal(fetchCount, 2);
});

test('compareVersionStrings handles prerelease precedence and github-tags prefers stable over prerelease', () => {
  assert.equal(compareVersionStrings('1.9.0-rc.1', '1.9.0'), -1);
  assert.equal(compareVersionStrings('1.9.0', '1.9.0-rc.1'), 1);
  assert.equal(compareVersionStrings('1.9.0-beta.2', '1.9.0-beta.10'), -1);
  assert.equal(compareVersionStrings('1.9.0-alpha.1', '1.9.0-beta.1'), -1);
  assert.equal(resolveVersionStatus('1.9.0', '1.9.0-rc.1'), 'current');
  assert.equal(resolveVersionStatus('1.9.0-rc.1', '1.9.0'), 'update_available');

  assert.equal(
    extractVersionFromManifest(
      JSON.stringify([{ name: 'v1.9.0-rc.2' }, { name: 'v1.9.0' }, { name: 'v1.8.1' }]),
      'github-tags'
    ),
    '1.9.0'
  );
});

test('extractVersionFromManifest supports nested JSON manifests (Tauri v1, crates.io, PyPI, npm)', () => {
  assert.equal(extractVersionFromManifest('{"package":{"version":"2.0.1"}}', 'json'), '2.0.1');
  assert.equal(
    extractVersionFromManifest('{"crate":{"max_stable_version":"2.5.0","newest_version":"2.6.0-rc.1"}}', 'json'),
    '2.5.0'
  );
  assert.equal(extractVersionFromManifest('{"info":{"version":"1.4.2"}}', 'json'), '1.4.2');
  assert.equal(extractVersionFromManifest('{"dist-tags":{"latest":"4.3.4"}}', 'json'), '4.3.4');
});

test('createResourceVersionChecker deduplicates concurrent requests for the same resource key', async () => {
  let fetchCount = 0;
  let releaseFetch!: () => void;

  const mockFetch: VersionFetchLike = async () => {
    fetchCount += 1;
    await new Promise<void>((resolve) => {
      releaseFetch = resolve;
    });
    return { ok: true, status: 200, text: async () => '{"version":"1.9.0"}' };
  };

  const checker = createResourceVersionChecker({ fetchImpl: mockFetch });
  const target = {
    key: 'shared-ui',
    label: 'shared-ui',
    href: 'https://github.com/Azornes/shared-ui',
    currentVersion: '1.8.1',
    config: {
      rawManifestUrls: ['https://raw.githubusercontent.com/Azornes/shared-ui/main/package.json'],
    },
  };

  const p1 = checker.check(target);
  const p2 = checker.check(target);
  releaseFetch();
  const [r1, r2] = await Promise.all([p1, p2]);

  assert.equal(fetchCount, 1);
  assert.equal(r1.latestVersion, '1.9.0');
  assert.equal(r2.latestVersion, '1.9.0');
});


