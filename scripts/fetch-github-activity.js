"use strict";
const fs = require("fs");
const upath = require("upath");

const USERNAME = process.env.GITHUB_USERNAME || "Sharjeel-Khan";
const TOKEN = process.env.GH_STATS_TOKEN || process.env.GITHUB_TOKEN || "";

const HEADERS = {
  Accept: "application/vnd.github+json",
  "User-Agent": "sharjeel-khan-portfolio-updater",
  "X-GitHub-Api-Version": "2022-11-28",
};
if (TOKEN) {
  HEADERS.Authorization = `Bearer ${TOKEN}`;
}

async function fetchJson(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: { ...HEADERS, ...(options.headers || {}) },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status} for ${url}: ${body.slice(0, 200)}`);
  }
  return res.json();
}

function repoNameFromApiUrl(repoUrl) {
  if (!repoUrl) return "";
  const m = repoUrl.match(/\/repos\/([^/]+\/[^/]+)$/);
  return m ? m[1] : "";
}

async function fetchCalendarGraphQL() {
  if (!TOKEN) return null;
  const query = `
    query($login: String!) {
      user(login: $login) {
        contributionsCollection {
          totalCommitContributions
          totalPullRequestContributions
          totalPullRequestReviewContributions
          totalIssueContributions
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
                contributionLevel
              }
            }
          }
        }
      }
    }
  `;
  const data = await fetchJson("https://api.github.com/graphql", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { login: USERNAME } }),
  });

  const col = data?.data?.user?.contributionsCollection;
  if (!col || !col.contributionCalendar) return null;

  const levelMap = {
    NONE: 0,
    FIRST_QUARTILE: 1,
    SECOND_QUARTILE: 2,
    THIRD_QUARTILE: 3,
    FOURTH_QUARTILE: 4,
  };

  return {
    totalContributions: col.contributionCalendar.totalContributions,
    totalCommits: col.totalCommitContributions,
    totalPrs: col.totalPullRequestContributions,
    totalReviews: col.totalPullRequestReviewContributions,
    totalIssues: col.totalIssueContributions,
    weeks: col.contributionCalendar.weeks.map((w) =>
      w.contributionDays.map((d) => ({
        date: d.date,
        count: d.contributionCount,
        level: levelMap[d.contributionLevel] ?? 0,
      }))
    ),
  };
}

async function fetchCalendarPublicFallback() {
  const res = await fetch(
    `https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(USERNAME)}?y=last`,
    { headers: { "User-Agent": "sharjeel-khan-portfolio-updater" } }
  );
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching public contributions calendar`);
  }
  const data = await res.json();
  const days = Array.isArray(data.contributions) ? data.contributions : [];
  if (days.length === 0) return null;

  // Group chronological days into Sun..Sat weeks
  const weeks = [];
  let currentWeek = [];
  for (const d of days) {
    const dt = new Date(`${d.date}T00:00:00Z`);
    const weekday = dt.getUTCDay(); // 0 = Sun
    if (weekday === 0 && currentWeek.length > 0) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
    currentWeek.push({
      date: d.date,
      count: d.count || 0,
      level: d.level || 0,
    });
  }
  if (currentWeek.length > 0) weeks.push(currentWeek);

  const totalContributions =
    (data.total && typeof data.total.lastYear === "number"
      ? data.total.lastYear
      : days.reduce((sum, d) => sum + (d.count || 0), 0));

  return { totalContributions, weeks };
}

async function fetchCalendar() {
  if (TOKEN) {
    try {
      const gql = await fetchCalendarGraphQL();
      if (gql && gql.weeks && gql.weeks.length > 0) return gql;
    } catch (err) {
      console.warn("GraphQL calendar unavailable, trying public fallback:", err.message);
    }
  }
  return fetchCalendarPublicFallback().catch((err) => {
    console.warn("Public calendar fallback unavailable:", err.message);
    return null;
  });
}

async function main() {
  const [user, authoredPrs, reviewedPrs, llvmPrs, llvmReviews, publicEvents, calendar] =
    await Promise.all([
      fetchJson(`https://api.github.com/users/${USERNAME}`),
      fetchJson(
        `https://api.github.com/search/issues?q=author:${USERNAME}+type:pr&sort=updated&order=desc&per_page=15`
      ),
      fetchJson(
        `https://api.github.com/search/issues?q=reviewed-by:${USERNAME}+type:pr+-author:${USERNAME}&sort=updated&order=desc&per_page=15`
      ),
      fetchJson(
        `https://api.github.com/search/issues?q=author:${USERNAME}+type:pr+repo:llvm/llvm-project&per_page=1`
      ),
      fetchJson(
        `https://api.github.com/search/issues?q=reviewed-by:${USERNAME}+type:pr+repo:llvm/llvm-project+-author:${USERNAME}&per_page=1`
      ),
      fetchJson(
        `https://api.github.com/users/${USERNAME}/events/public?per_page=40`
      ).catch(() => []),
      fetchCalendar(),
    ]);

  const activity = [];
  const seenKeys = new Set();

  const pushUnique = (item, dedupeKey) => {
    const key = dedupeKey || `${item.repo}:${item.ref}`;
    if (!item.title || !item.url || seenKeys.has(key)) return;
    seenKeys.add(key);
    activity.push(item);
  };

  // 1. Authored PRs (highest priority for a given repo + PR number)
  for (const pr of authoredPrs.items || []) {
    const repo = repoNameFromApiUrl(pr.repository_url);
    const isMerged = Boolean(pr.pull_request && pr.pull_request.merged_at);
    const status = isMerged
      ? "Merged"
      : pr.state === "open"
      ? "Open"
      : "Closed";
    pushUnique(
      {
        kind: "pr",
        status,
        repo,
        title: pr.title,
        ref: `#${pr.number}`,
        url: pr.html_url,
        date: pr.updated_at || pr.created_at,
      },
      `${repo}:#${pr.number}`
    );
  }

  // 2. Reviewed PRs (by others)
  for (const pr of reviewedPrs.items || []) {
    const repo = repoNameFromApiUrl(pr.repository_url);
    pushUnique(
      {
        kind: "review",
        status: "Reviewed",
        repo,
        title: pr.title,
        ref: `#${pr.number}`,
        url: pr.html_url,
        date: pr.updated_at || pr.created_at,
      },
      `${repo}:#${pr.number}`
    );
  }

  // 3. Recent public push / issue / comment events (deduplicated per issue/PR/commit)
  for (const ev of publicEvents || []) {
    const repo = ev.repo ? ev.repo.name : "";
    if (ev.type === "PushEvent" && ev.payload && Array.isArray(ev.payload.commits)) {
      const commits = ev.payload.commits.slice().reverse();
      for (const c of commits.slice(0, 2)) {
        const msg = (c.message || "").split("\n")[0].trim();
        if (!msg || msg.startsWith("Merge ")) continue;
        const sha = (c.sha || "").slice(0, 7);
        pushUnique(
          {
            kind: "commit",
            status: "Commit",
            repo,
            title: msg,
            ref: sha,
            url: `https://github.com/${repo}/commit/${c.sha}`,
            date: ev.created_at,
          },
          `${repo}:commit:${sha}`
        );
      }
    } else if (ev.type === "IssuesEvent" && ev.payload && ev.payload.issue) {
      const issue = ev.payload.issue;
      pushUnique(
        {
          kind: "issue",
          status: ev.payload.action === "closed" ? "Closed" : "Issue",
          repo,
          title: issue.title,
          ref: `#${issue.number}`,
          url: issue.html_url,
          date: ev.created_at,
        },
        `${repo}:#${issue.number}`
      );
    } else if (
      ev.type === "IssueCommentEvent" &&
      ev.payload &&
      ev.payload.issue &&
      ev.payload.comment
    ) {
      const issue = ev.payload.issue;
      const isPr = Boolean(issue.pull_request);
      if (isPr) continue; // PRs are already covered cleanly via authored/reviewed search
      pushUnique(
        {
          kind: "issue",
          status: "Commented",
          repo,
          title: issue.title,
          ref: `#${issue.number}`,
          url: ev.payload.comment.html_url || issue.html_url,
          date: ev.created_at,
        },
        `${repo}:#${issue.number}`
      );
    }
  }

  activity.sort((a, b) => new Date(b.date) - new Date(a.date));

  const payload = {
    username: USERNAME,
    profileUrl: `https://github.com/${USERNAME}`,
    generatedAt: new Date().toISOString(),
    stats: {
      totalPrs: authoredPrs.total_count ?? 0,
      llvmPrs: llvmPrs.total_count ?? 0,
      reviewedPrs: reviewedPrs.total_count ?? 0,
      llvmReviews: llvmReviews.total_count ?? 0,
      publicRepos: user.public_repos ?? 0,
      contributionsLastYear: calendar ? calendar.totalContributions : null,
    },
    calendar: calendar ? calendar.weeks : null,
    activity: activity.slice(0, 24),
  };

  const outPaths = [
    upath.resolve(__dirname, "../src/assets/data/github.json"),
    upath.resolve(__dirname, "../assets/data/github.json"),
  ];

  for (const outPath of outPaths) {
    fs.mkdirSync(upath.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, JSON.stringify(payload, null, 2) + "\n");
    console.log(`Wrote ${outPath} (${payload.activity.length} items)`);
  }
}

main().catch((err) => {
  console.error("Failed to fetch GitHub activity:", err);
  process.exit(1);
});
