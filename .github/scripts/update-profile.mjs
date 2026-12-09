import fs from 'node:fs';
import path from 'node:path';

const USERNAME = 'mohammedmukhlis-cell';
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';

const DARK_COLORS = {
  Kotlin: '#FCD34D',
  TypeScript: '#E2E8F0',
  'C++': '#F59E0B',
  Go: '#94A3B8',
  Java: '#D97706',
  Python: '#CBD5E1',
  Shell: '#A7F3D0',
  CSS: '#71717A',
  JavaScript: '#FDE68A',
  HTML: '#A1A1AA',
};

const LIGHT_COLORS = {
  Kotlin: '#B45309',
  TypeScript: '#1E293B',
  'C++': '#D97706',
  Go: '#64748B',
  Java: '#92400E',
  Python: '#334155',
  Shell: '#047857',
  CSS: '#52525B',
  JavaScript: '#CA8A04',
  HTML: '#475569',
};

const esc = (str) =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

async function ghGet(url) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'profile-updater',
  };
  if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`;
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`GitHub API ${res.status} on ${url}`);
  return res.json();
}

function buildStatsSvg({ theme, publicRepos, releaseCount, langCount, latestLabel, top4, restPct }) {
  const isDark = theme === 'dark';
  const palette = isDark ? DARK_COLORS : LIGHT_COLORS;
  const labelColor = isDark ? '#71717A' : '#64748B';
  const valueColor = isDark ? '#F8FAFC' : '#0F172A';
  const accentColor = isDark ? '#FDE68A' : '#B45309';
  const ruleColor = isDark ? '#FFFFFF' : '#0F172A';
  const ruleOpacity = isDark ? '0.10' : '0.12';
  const trackOpacity = isDark ? '0.08' : '0.08';
  const mutedText = isDark ? '#A1A1AA' : '#475569';

  const barWidth = 860;
  let barX = 0;
  const segments =
    restPct >= 0.4
      ? [...top4, { name: 'Other', pct: restPct, color: isDark ? '#3F3F46' : '#CBD5E1' }]
      : top4.map((l) => ({ ...l, color: palette[l.name] || '#64748B' }));

  const finalSegments = segments.map((s) => ({
    ...s,
    color: s.name === 'Other' ? s.color : palette[s.name] || s.color,
  }));

  const barRects = finalSegments
    .map((seg, idx) => {
      const w =
        idx === finalSegments.length - 1
          ? Math.max(2, barWidth - barX)
          : Math.max(4, (seg.pct / 100) * barWidth);
      const rect = `<rect x="${barX.toFixed(1)}" y="78" width="${w.toFixed(1)}" height="5" fill="${esc(seg.color)}"/>`;
      barX += w;
      return rect;
    })
    .join('\n      ');

  const legendItems = top4
    .map((l) => {
      const col = palette[l.name] || '#64748B';
      const pct = l.pct >= 1 ? `${l.pct.toFixed(1)}%` : `${l.pct.toFixed(2)}%`;
      return { name: l.name, pct, color: col };
    });

  const legendSvg = legendItems
    .map((item, idx) => {
      const x = idx * 215;
      return `<g transform="translate(${x}, 102)">
      <circle cx="4" cy="4" r="3.5" fill="${esc(item.color)}"/>
      <text x="15" y="8" class="sans" font-size="11.5" font-weight="600" fill="${valueColor}">${esc(item.name)}<tspan class="mono" font-weight="400" fill="${mutedText}">  ${esc(item.pct)}</tspan></text>
    </g>`;
    })
    .join('\n    ');

  return `<svg width="860" height="122" viewBox="0 0 860 122" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <clipPath id="barClip_${theme}">
      <rect x="0" y="78" width="${barWidth}" height="5" rx="2.5"/>
    </clipPath>
    <clipPath id="growClip_${theme}">
      <rect x="0" y="76" width="${barWidth}" height="9">
        <animate attributeName="width" values="0;${barWidth}" dur="1.1s" calcMode="spline" keyTimes="0;1" keySplines="0.22 1 0.36 1" fill="freeze"/>
      </rect>
    </clipPath>
    <style>
      .sans { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
      @keyframes fadeUp {
        from { opacity: 0; transform: translateY(4px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .m1 { animation: fadeUp 0.55s ease-out 0.05s both; }
      .m2 { animation: fadeUp 0.55s ease-out 0.14s both; }
      .m3 { animation: fadeUp 0.55s ease-out 0.23s both; }
      .m4 { animation: fadeUp 0.55s ease-out 0.32s both; }
    </style>
  </defs>

  <line x1="0" y1="1" x2="860" y2="1" stroke="${ruleColor}" stroke-opacity="${ruleOpacity}" stroke-width="1"/>

  <g class="m1">
    <text x="0" y="28" class="mono" font-size="10" fill="${labelColor}" letter-spacing="0.8">REPOSITORIES</text>
    <text x="0" y="54" class="sans" font-size="22" font-weight="700" fill="${valueColor}">${esc(publicRepos)}</text>
  </g>

  <line x1="196" y1="18" x2="196" y2="56" stroke="${ruleColor}" stroke-opacity="${ruleOpacity}" stroke-width="1"/>

  <g class="m2">
    <text x="220" y="28" class="mono" font-size="10" fill="${labelColor}" letter-spacing="0.8">RELEASES</text>
    <text x="220" y="54" class="sans" font-size="22" font-weight="700" fill="${accentColor}">${esc(releaseCount)}</text>
  </g>

  <line x1="416" y1="18" x2="416" y2="56" stroke="${ruleColor}" stroke-opacity="${ruleOpacity}" stroke-width="1"/>

  <g class="m3">
    <text x="440" y="28" class="mono" font-size="10" fill="${labelColor}" letter-spacing="0.8">LANGUAGES</text>
    <text x="440" y="54" class="sans" font-size="22" font-weight="700" fill="${valueColor}">${esc(langCount)}</text>
  </g>

  <line x1="636" y1="18" x2="636" y2="56" stroke="${ruleColor}" stroke-opacity="${ruleOpacity}" stroke-width="1"/>

  <g class="m4">
    <text x="660" y="28" class="mono" font-size="10" fill="${labelColor}" letter-spacing="0.8">LATEST FOCUS</text>
    <text x="660" y="53" class="sans" font-size="18" font-weight="700" fill="${valueColor}">${esc(latestLabel)}</text>
  </g>

  <!-- Seamless animated language distribution bar -->
  <rect x="0" y="78" width="${barWidth}" height="5" rx="2.5" fill="${ruleColor}" fill-opacity="${trackOpacity}"/>
  <g clip-path="url(#barClip_${theme})">
    <g clip-path="url(#growClip_${theme})">
      ${barRects}
    </g>
  </g>

  ${legendSvg}
</svg>
`;
}

async function main() {
  const user = await ghGet(`https://api.github.com/users/${USERNAME}`);
  const repos = await ghGet(`https://api.github.com/users/${USERNAME}/repos?per_page=100&sort=updated`);

  const publicRepos = Array.isArray(repos) ? repos.filter((r) => !r.archived) : [];
  const allReleases = [];
  const langBytes = {};

  for (const repo of publicRepos) {
    if (repo.name === USERNAME) continue;
    try {
      const langs = await ghGet(repo.languages_url);
      for (const [lang, bytes] of Object.entries(langs)) {
        langBytes[lang] = (langBytes[lang] || 0) + Number(bytes || 0);
      }
    } catch {
      // Ignore individual language fetch errors
    }

    try {
      const releases = await ghGet(
        `https://api.github.com/repos/${USERNAME}/${repo.name}/releases?per_page=10`,
      );
      if (Array.isArray(releases)) {
        for (const rel of releases) {
          allReleases.push({
            repoName: repo.name === 'mukhlis-money-ledger-app' ? 'The Watcher' : repo.name,
            tag: rel.tag_name,
            url: rel.html_url,
            publishedAt: (rel.published_at || rel.created_at || '').slice(0, 10),
          });
        }
      }
    } catch {
      // Ignore repos without releases
    }
  }

  allReleases.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

  const latestActive =
    publicRepos.find((r) => r.name !== USERNAME) || publicRepos[0] || { name: USERNAME };
  const latestLabel =
    latestActive.name === 'mukhlis-money-ledger-app' ? 'The Watcher' : latestActive.name;

  const sortedLangs = Object.entries(langBytes).sort((a, b) => b[1] - a[1]);
  const totalBytes = Math.max(
    1,
    sortedLangs.reduce((sum, [, b]) => sum + b, 0),
  );

  const top4 = sortedLangs.slice(0, 4).map(([name, bytes]) => ({
    name,
    pct: (bytes / totalBytes) * 100,
  }));
  const topSum = top4.reduce((s, l) => s + l.pct, 0);
  const restPct = Math.max(0, 100 - topSum);

  const metrics = {
    publicRepos: user.public_repos ?? publicRepos.length,
    releaseCount: allReleases.length,
    langCount: sortedLangs.length,
    latestLabel,
    top4,
    restPct,
  };

  const outDir = path.resolve(process.cwd(), 'assets');
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'stats-dark.svg'), buildStatsSvg({ theme: 'dark', ...metrics }), 'utf8');
  fs.writeFileSync(path.join(outDir, 'stats-light.svg'), buildStatsSvg({ theme: 'light', ...metrics }), 'utf8');

  // Update Latest Releases block in README.md between markers
  const readmePath = path.resolve(process.cwd(), 'README.md');
  if (fs.existsSync(readmePath)) {
    const readme = fs.readFileSync(readmePath, 'utf8');
    const releaseLines =
      allReleases.length > 0
        ? allReleases
            .slice(0, 4)
            .map((r) => `- **[${r.repoName} ${r.tag}](${r.url})** — ${r.publishedAt}`)
            .join('\n')
        : '- No public releases yet.';
    const updated = readme.replace(
      /<!-- releases:start -->[\s\S]*?<!-- releases:end -->/,
      `<!-- releases:start -->\n${releaseLines}\n<!-- releases:end -->`,
    );
    fs.writeFileSync(readmePath, updated, 'utf8');
  }

  console.log(`Updated stats-dark.svg, stats-light.svg, and ${allReleases.length} releases in README.md.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
