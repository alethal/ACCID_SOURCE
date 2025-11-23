



## Goal
Enable GitLab Pages on your self‑managed GitLab so any project (Gallery, HTML, React) can publish a static site. Then we’ll point your gallery templates at Dropbox-backed image URLs and publish the static HTML via Pages.

## High‑level picture
- GitLab serves app UI at, e.g., https://gitlab.spiffydesign.com
- GitLab Pages serves static sites at, e.g., https://pages.spiffydesign.com
- Each project gets a URL like:
  - https://<namespace>-<project>.pages.spiffydesign.com/
- Projects publish by producing a public/ folder in CI

## Prereqs checklist
- You control a domain (e.g., spiffydesign.com)
- Your GitLab is Omnibus/self‑managed, recent version
- You can edit /etc/gitlab/gitlab.rb and DNS
- Ports 80/443 reachable to your GitLab server (or your reverse proxy)

## Step 1 — Decide your Pages base domain
Pick one:
- pages.spiffydesign.com (recommended)
- Or a subdomain like sites.spiffydesign.com

We’ll use pages.spiffydesign.com below.

## Step 2 — DNS
Create:
- A/AAAA for pages.spiffydesign.com → public IP of your GitLab server (or LB/proxy)
- Wildcard CNAME for project subdomains:
  - Host: *.pages.spiffydesign.com
  - Value: pages.spiffydesign.com
  Open firewall 80/443 to that IP.

Note: If GitLab is behind a reverse proxy, ensure the proxy routes requests for *.pages.spiffydesign.com to the Pages service (see Step 4).

## Step 3 — GitLab config (gitlab.rb)
On the GitLab server, edit /etc/gitlab/gitlab.rb:

- Set your main instance URL (already set, example):
  - external_url "https://gitlab.spiffydesign.com"

- Enable Pages and set base URL:
  - pages_external_url "https://pages.spiffydesign.com"

- Optional: explicitly enable the built‑in Pages daemon and its NGINX (Omnibus manages this automatically when pages_external_url is set, but these are commonly used toggles):
  - gitlab_pages['enable'] = true
  - pages_nginx['enable'] = true
  - pages_nginx['redirect_http_to_https'] = true

TLS options (pick one)
- Let’s Encrypt via GitLab (simple, but wildcard LE may require DNS challenge):
  - letsencrypt['enable'] = true
  - letsencrypt['contact_emails'] = ['you@spiffydesign.com']
  - Add pages domain to letsencrypt['auto_renew_domains'] if needed
- OR upload your own certs (wildcard *.pages.spiffydesign.com):
  - pages_nginx['ssl_certificate'] = "/etc/gitlab/ssl/pages.crt"
  - pages_nginx['ssl_certificate_key'] = "/etc/gitlab/ssl/pages.key"

Apply config:
- sudo gitlab-ctl reconfigure
- sudo gitlab-ctl status | grep -E "pages|nginx"
- Check logs if needed:
  - /var/log/gitlab/gitlab-pages/current
  - /var/log/gitlab/nginx/pages_error.log

## Step 4 — Reverse proxy (only if you front GitLab)
If you run a fronting proxy/LB (nginx/HAProxy/Traefik), route:
- Host: pages.spiffydesign.com and *.pages.spiffydesign.com → GitLab Pages service (Omnibus usually binds on localhost:8090 or via pages_nginx)
Easiest: let Omnibus handle pages_nginx and terminate TLS there; the proxy just forwards 80/443 for those hosts to the GitLab server.

## Step 5 — Admin UI sanity check
- Admin Area → Settings → Pages
  - Pages status: Enabled
  - Domain: shows https://pages.spiffydesign.com
  - Access control: disable if you want public by default (enable later if you want private Pages)
- Optional: upload a wildcard cert here if you didn’t do it in gitlab.rb

## Step 6 — Project CI setup (what each project needs)
Rule: Pages publishes whatever is in public/ as an artifact from a job named pages.

A) Plain HTML (no build)
- Put your static files in the repo (e.g., site/). CI just copies to public.

Example .gitlab-ci.yml:
- stages: [deploy]
- pages:
    stage: deploy
    script:
      - mkdir -p public
      - cp -r site/* public/
    artifacts:
        paths: [public]
    only: [main]

B) React app
- Build, then move build/ to public/.

Example:
- image: node:20
- stages: [build, deploy]
- build:
    stage: build
    script:
      - npm ci
      - npm run build
      artifacts:
        paths: [build]
- pages:
    stage: deploy
    script:
      - mv build public
    artifacts:
        paths: [public]
    needs: ["build"]
    only: [main]

C) ACCID gallery
- Commit/export your gallery’s dist or trip folder into the repo (or script ACCID to push it).
- CI copies that folder to public/.

Example (gallery dist in gallery/dist):
- stages: [deploy]
- pages:
    stage: deploy
    script:
      - mkdir -p public
      - cp -r gallery/dist/* public/
    artifacts:
        paths: [public]
    only: [main]

Tip: If your gallery “trip” folder is what you want live, copy that instead.

## Step 7 — Test with a sample project
- Create a new test repo with a single index.html
- Add the minimal .gitlab-ci.yml (HTML example)
- Push to main
- Go to Project → Deploy → Pages → you should see a URL like:
  - https://<namespace>-<project>.pages.spiffydesign.com/

## Step 8 — Make it friendly for users
- Template a .gitlab-ci.yml for:
  - HTML projects
  - React projects
  - Gallery projects (copy dist/trip to public)
- ACCID can scaffold the repo with the correct CI file based on project type.
- Optionally add a one‑click “Publish to Pages” button that commits the export into the repo and triggers the pipeline.

## Step 9 — Dropbox images strategy
- Keep photos in Dropbox; generate permanent per‑file links (the reliable sharing/get_shared_link_metadata path with dl=1).
- Your static site on Pages references these cloudUrl values; no backend needed.

## Step 10 — Optional advanced
- Custom per‑project domains: Project → Settings → Pages → New domain; set DNS and TLS per domain
- Access control: enable if you want private galleries
- Caching: leave to GitLab/Pages defaults; you can add Cache-Control headers via a simple _headers file if needed

## Common pitfalls
- DNS wildcard missing for *.pages.domain → 404/host not found
- TLS: using non‑wildcard cert while expecting subdomains to work
- CI job not named pages or not producing public/ → nothing gets published
- Reverse proxy not forwarding Pages hosts to the Pages service

## Next steps
- Tell me your chosen Pages base domain (e.g., pages.spiffydesign.com) and whether you want Let’s Encrypt or a custom wildcard cert.
- I’ll draft the exact gitlab.rb block for your environment and provide the three .gitlab-ci.yml templates (HTML, React, Gallery) tailored to your naming.



# What we can Leverage

I’m going to look up where the GitLab integration and “backup via API” are implemented in the codebase so I can assess how easily Pages can be added to your current keyless flow.

## Summary
Yes — your current “keyless GitLab backup via API” foundation is exactly what we need to add GitLab Pages with minimal change. You’ve already done the hard part: a service-level token and a forced namespace that lets ACCID create and manage repos without giving users SSH keys. To publish Pages, we just add one CI file and commit the built site via the same service token.

Below is a concrete plan showing how to leverage what you have, what’s still required on the GitLab side, and two optional tweaks if you want an even smoother user→Pages flow.

## What you already have (good for Pages)
- Global service config loader and “KeylessGitLabIntegration”
  - Reads .accid/security/gitlab_service.json for host, namespace, token
  - Endpoint /api/project/{pid}/backup-via-api creates a repo (with README) in that namespace
- Progressive “no keys for 90% of users” approach
  - Perfect fit: Pages publishing can be done entirely by the service account via API

This means:
- We can create or update a project repo
- We can add/commit files to it using only the service token
- We can trigger a Pages build with a .gitlab-ci.yml commit — no user SSH keys needed

## What you need to add on the GitLab server (one-time admin)
- Enable GitLab Pages (and DNS) as outlined earlier:
  - pages_external_url set (e.g., https://pages.spiffydesign.com)
  - DNS: pages.spiffydesign.com + wildcard CNAME for *.pages.spiffydesign.com
  - TLS via Let’s Encrypt or your wildcard cert
- Ensure at least one GitLab Runner is available for your namespace
  - Shared runner or a group runner is fine
  - Docker executor with image: node:20 covers React builds
- Optional: Admin → Settings → Pages → Access control
  - Set public if you want public galleries by default

Once those are in place, every commit with a pages job will publish a site.

## Minimal flow changes in ACCID (no keys, stays API-only)
Keep the keyless model and extend it just a bit:

1) Ensure repo exists
- Reuse /api/project/{pid}/backup-via-api to create the repo.

2) Add a Pages CI file (once per repo)
- Commit a .gitlab-ci.yml appropriate to the project type:
  - HTML/Gallery (using external Dropbox image URLs)
    - pages:
      - script: copy exports to public/
      - artifacts: [public]
  - React
    - build with node:20 → npm ci; npm run build
    - pages job moves build/ → public/

3) Commit the site content
- Gallery: commit the static HTML/JS/CSS plus gallery-data.json (images remain on Dropbox via permanent per-file links)
- HTML: commit the site folder
- React: either commit the source (CI builds) or commit build/ and use a trivial pages job

4) Let the commit trigger CI
- No extra API call needed; a commit to default branch runs the pipeline and publishes Pages
- ACCID records the Pages URL and shows it in the dashboard

Everything above can be done via GitLab’s Repository Files API with the service token — still zero SSH keys.

## Are users already “partially there”?
- Yes. You already centralize to a single namespace using a service token and can create repos on demand.
- To “connect users to Pages,” you don’t need to change the account model:
  - Option A (recommended): Keep your service-owned projects. Add the end-user as Reporter/Developer to their project if they need visibility. ACCID continues to publish via service token.
  - Option B: If you want stricter separation, create a dedicated “accid-pages” group for all published sites (still owned by the service account). Users don’t need keys; they just get the Pages URL.

## Implementation notes for ACCID (small, focused)
- Add helper methods to KeylessGitLabIntegration:
  - upsert_file(project_id, path, content, commit_message)
  - optional: ensure_branch(project_id, branch='main')
- For each project type, have a small, static .gitlab-ci.yml template:
  - HTML/Gallery: copy files to public and artifact them
  - React: use node:20 build stage then pages stage
- For Gallery, keep images on Dropbox; only commit HTML/CSS/JS and the JSON
  - This keeps repos small and fast; CI is very quick

## Optional improvements
- Pre-bake a template repo with a Pages-ready CI file per project type and create projects “from template” via API.
- Add a one-click “Publish to Pages” button in the ACCID UI that:
  - Ensures repo
  - Commits .gitlab-ci.yml if missing
  - Commits the current dist/trip
  - Shows Pages URL when pipeline finishes

## Pitfalls to avoid
- No runner: pipelines stay pending → no Pages
- Wrong DNS or TLS for Pages base domain
- CI job not named pages or not producing public/ artifact
- Accidentally committing large binaries; keep images on Dropbox to avoid bloated repos

## Recommendation
- Keep your current keyless approach and namespace. It’s ideal for Pages.
- Enable Pages + Runner once.
- Have ACCID commit a minimal .gitlab-ci.yml + site export via the service token.
- Users don’t need keys; you can optionally add them as project members for visibility.

If you want, I can draft the three .gitlab-ci.yml templates tailored to your environment (HTML, React, Gallery with Dropbox links) and outline the exact Repository Files API calls we’d add — keeping changes minimal and aligned with your “no keys for 90%” workflow.