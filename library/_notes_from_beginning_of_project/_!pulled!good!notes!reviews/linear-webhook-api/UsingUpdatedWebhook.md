

***#*** **📘 Linear Feed Service — Final Ops Guide (2025-09-07)**

```
 curl -s https://linear.shawns-machine.com/health
 curl -s 'https://linear.shawns-machine.com/feed?since=2025-09-07T00:00:00Z&limit=200' | jq '.count'
 curl -s 'https://linear.shawns-machine.com/by-id?ids=SPI-47,SPI-105' | jq
 curl -s  https://linear.shawns-machine.com/issue/SPI-105 | jq
```



# **🗺 Topology (final)**

- **Backend app**: **.44** → spiffy-ubu (Ubuntu), path ~/linear-webhook, **port 9002**
- **Reverse proxy**: **.26** → proxy.spiffydesign.lan (NGINX), proxies to **192.168.1.44:9002**
- **Retired**: **.24** (Alma) — no feed service running anymore
- **Separate**: **.41** (Mac + PHP) — unrelated to the feed

## **🔑 External URLs (via proxy)**

- Health: https://linear.shawns-machine.com/health

- Webhook (Linear → us, **POST**):

  https://linear.shawns-machine.com/linear-webhook?token=YOUR_TOKEN

- Feed (AI/humans, **GET**):

  - Full window (≤ FEED_LIMIT): https://linear.shawns-machine.com/feed
  - Incremental: https://linear.shawns-machine.com/feed?since=2025-09-07T00:00:00Z&limit=200

- Ticket lookup:

  - Latest single: https://linear.shawns-machine.com/issue/SPI-47

  - Batch: https://linear.shawns-machine.com/by-id?ids=SPI-47,SPI-105

    (options: latest=false&limit=50)

  

## **🌐 Architecture**

- **Linear** → POSTs events → https://linear.shawns-machine.com/linear-webhook?token=YOUR_TOKEN
- **Feed service** (Flask/Gunicorn on .24) → writes to feed.json
- **Clients / AIs** → GET events via /feed, /issue/<id>, /by-id

## **⚙️ App config & code (on**.44**)**

**Folder:** /home/spiffy/linear-webhook

**Main file:** app.py (includes /feed?since, /issue/<ID>, /by-id)

**Data file:** feed.json (rolling window)

**Venv:** /home/spiffy/linear-webhook/.venv

**Key env vars (with defaults):** In /home/spiffy-root/linear-feed/app.py:

```
 WEBHOOK_TOKEN     # must match the token in your Linear webhook URL
 FEED_PATH=feed.json
 FEED_LIMIT=500            # keep last N events
 ALLOW_FULL_FEED=true      # allow /feed without ?since=
 PORT=9002                 # served by the dev server (via systemd)
```

**main** binds: 0.0.0.0:${PORT:-9002}

## **🧰 Systemd service (on**.44**)**

```
 [Unit]
 Description=Linear Webhook Service
 After=network.target
 
 [Service]
 Type=simple
 User=spiffy
 WorkingDirectory=/home/spiffy/linear-webhook
 Environment=PATH=/home/spiffy/linear-webhook/.venv/bin
 Environment=WEBHOOK_TOKEN=lin_wh_oG2CkqrFAtAXzo9kAK2XanlN2L4Tq1bzCWXtCmBKg76H
 Environment=PORT=9002
 # Optional tuning:
 # Environment=FEED_LIMIT=500
 # Environment=ALLOW_FULL_FEED=true
 # Environment=FEED_PATH=/home/spiffy/linear-webhook/feed.json
 ExecStart=/home/spiffy/linear-webhook/.venv/bin/python app.py
 Restart=always
 RestartSec=3
 
 [Install]
 WantedBy=multi-user.target
```



#### Manage it (on .44)

```
 sudo systemctl status linear-webhook --no-pager
 sudo systemctl restart linear-webhook
 sudo systemctl enable linear-webhook
 journalctl -u linear-webhook -e --no-pager
```



### Direct health (bypass proxy):

```
 curl -s http://192.168.1.44:9002/health
```



## **🌐 NGINX (on**.26**, proxies to** .44:9002**)**

Within the server { ... } for linear.shawns-machine.com:

```
 upstream linear_feed { server 192.168.1.44:9002; }
 
 # Feed (GET only)
 location = /feed {
   limit_except GET { deny all; }
   proxy_pass http://linear_feed;
   proxy_set_header Host $host;
   proxy_set_header X-Real-IP $remote_addr;
   proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
   proxy_set_header X-Forwarded-Proto $scheme;
 }
 
 # Webhook (POST only)
 location = /linear-webhook {
   limit_except POST { deny all; }
   client_max_body_size 1m;
   proxy_pass http://linear_feed;
   proxy_set_header Host $host;
   proxy_set_header X-Real-IP $remote_addr;
   proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
   proxy_set_header X-Forwarded-Proto $scheme;
 }
 
 # Everything else → app (/issue, /by-id, /health, etc.)
 location / {
   proxy_pass http://linear_feed;
   proxy_set_header Host $host;
   proxy_set_header X-Real-IP $remote_addr;
   proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
   proxy_set_header X-Forwarded-Proto $scheme;
   add_header X-Upstream $upstream_addr always;  # trace upstream in responses
 }
```



#### Reload and prove upstream:

```
 sudo nginx -t && sudo systemctl reload nginx
 curl -I https://linear.shawns-machine.com/health | grep -i x-upstream
 # Expect: X-Upstream: 192.168.1.44:9002
```

## **✅ Sanity curls (from anywhere)**

```
 # health
 curl -s https://linear.shawns-machine.com/health
 
 # webhook simulation (should append an event)
 curl -s -X POST 'https://linear.shawns-machine.com/linear-webhook?token=YOUR_TOKEN' \
   -H 'Content-Type: application/json' \
   -d '{"type":"test","data":{"identifier":"SPI-105","title":"ping from curl"}}'
 
 # feed (full window ≤ FEED_LIMIT)
 curl -s https://linear.shawns-machine.com/feed | jq '.count'
 
 # incremental window
 curl -s 'https://linear.shawns-machine.com/feed?since=2025-09-07T00:00:00Z&limit=200' | jq '.count'
 
 # id lookups
 curl -s 'https://linear.shawns-machine.com/issue/SPI-105' | jq
 curl -s 'https://linear.shawns-machine.com/by-id?ids=SPI-47,SPI-105' | jq
```

/etc/systemd/system/linear-webhook.service



## **🧪 What “found:false” means on**/issue**

It searches **what’s currently in feed.json** (rolling last FEED_LIMIT, default 500).

If a ticket hasn’t produced a recent webhook event (or its events rolled off), you’ll get:

```
 { "identifier": "SPI-105", "found": false, "events": [] }
```

Trigger a real change on the ticket or replay from Linear’s webhook delivery log to populate.

## **🧹 Troubleshooting quickies**

- **HTML 404 from proxy** → NGINX didn’t route to app. Check proxy_pass & reload; confirm with X-Upstream header.

- **401 on webhook** → token mismatch. Compare URL token vs WEBHOOK_TOKEN.

- **No new events** → check service logs & file perms:

  journalctl -u linear-webhook -e, ls -l ~/linear-webhook/feed.json

- **Port confusion** → verify listeners:

  ss -ltnp | grep ':9002' on .44; curl -I + X-Upstream on .26.

- **Size control** → use limit= on /feed; bump FEED_LIMIT in systemd env if you want a longer window.

- **AI mode only** → set ALLOW_FULL_FEED=false in the service env so /feed requires ?since=.

## **🗄 Backup / “what to save”**

- **.44**: /home/spiffy/linear-webhook/ (app.py, feed.json, venv)
- **.44**: /etc/systemd/system/linear-webhook.service
- **.26**: your NGINX vhost for linear.shawns-machine.com

## **🧭 Quick “who’s answering?” check**

```
 curl -I https://linear.shawns-machine.com/health | grep -i x-upstream
 # should always report: 192.168.1.44:9002
```

You’re set. If you later want to harden to gunicorn behind systemd (instead of python app.py), that’s a one-line ExecStart swap, but you don’t *need* it now since everything’s green.

### **Webhook (Linear → you)**

- POST /linear-webhook?token=YOUR_TOKEN
- Must use correct token.
- Example test:

```
 curl -i -X POST 'https://linear.shawns-machine.com/linear-webhook?token=YOUR_TOKEN' \
   -H 'Content-Type: application/json' \
   -d '{"type":"test","data":{"title":"ping from curl"}}'
```

### **Feed (main event list)**

- Full feed (≤ FEED_LIMIT, default 500 events):

  GET /feed

- Incremental:

  GET /feed?since=2025-09-07T00:00:00Z&limit=200

### **New: Issue Lookup by Identifier**

- **Latest single ticket:**

  GET /issue/SPI-47

- **Batch lookup:**

  GET /by-id?ids=SPI-47,SPI-99,SPI-105

- **Options:**

  - latest=true|false (default true)
  - limit=NN (when latest=false, cap events per ID

Examples:

```
 # latest event for SPI-47
 curl -s https://linear.shawns-machine.com/issue/SPI-47 | jq
 
 # latest for multiple
 curl -s 'https://linear.shawns-machine.com/by-id?ids=SPI-47,SPI-99,SPI-105' | jq
 
 # full history for tickets
 curl -s 'https://linear.shawns-machine.com/by-id?ids=SPI-47,SPI-99&latest=false&limit=50' | jq
```

# Architecture (what talks to what)**

- **Linear** → POSTs events to **webhook inbox**

  https://linear.shawns-machine.com/linear-webhook?token=YOUR_TOKEN

- **Your feed service** (Flask/Gunicorn on .44) writes to feed.json

- **Your AIs** → GET from **read endpoint**

  https://linear.shawns-machine.com/feed (or with ?since=)

**Key URLs (external)**

- **Health:** https://linear.shawns-machine.com/health
- **Webhook (Linear only, POST):** https://linear.shawns-machine.com/linear-webhook?token=YOUR_TOKEN
- **Feed (AI/humans, GET):**
  - full window: https://linear.shawns-machine.com/feed
  - incremental: https://linear.shawns-machine.com/feed?since=2025-09-07T00:00:00Z&limit=200

# **Service management (on .44)**

```
 # status / start / stop / restart
 sudo systemctl status linear-feed --no-pager
 sudo systemctl start  linear-feed
 sudo systemctl stop   linear-feed
 sudo systemctl restart linear-feed
 
 # enable at boot
 sudo systemctl enable linear-feed
 systemctl is-enabled linear-feed
 
 # logs (live errors, requests, prints)
 journalctl -u linear-feed -e --no-pager
```

# **Health & diagnostics**

```
 # app listening locally?
 curl -s http://127.0.0.1:9000/health
 
 # proxy path (external)
 curl -s https://linear.shawns-machine.com/health
 
 # is something bound to port 9000?
 sudo lsof -iTCP:9000 -sTCP:LISTEN -nP
 sudo ss -ltnp | grep ':9000'
 
 # firewall (open if you call 9000 directly from LAN)
 sudo firewall-cmd --add-port=9000/tcp --permanent
 sudo firewall-cmd --reload
 
 # NGINX logs
 sudo tail -n 50 /var/log/nginx/access.log
 sudo tail -n 50 /var/log/nginx/error.log
 
 
```

# **NGINX quick checks (on .26)**

```
 # test config & reload
 sudo nginx -t && sudo systemctl reload nginx
 
 # see requests/errors when a call fails
 sudo tail -n 50 /var/log/nginx/access.log
 sudo tail -n 50 /var/log/nginx/error.log
```

If/when you want to tweak without editing code, add lines to the unit and restart:

```
 # in /etc/systemd/system/linear-feed.service under [Service]
 Environment=WEBHOOK_TOKEN=your-super-long-token
 Environment=FEED_LIMIT=1000
 Environment=ALLOW_FULL_FEED=false
 Environment=FEED_PATH=/home/spiffy-root/linear-feed/feed.json
```

Then:

```
 sudo systemctl daemon-reload
 sudo systemctl restart linear-feed
```

That’s everything you need to keep this reliable and predictable. If you want, I can also generate a tiny **bash script** that runs all the health checks and prints green/red results in one go.

## **How Claude should poll (simple & robust)**

Have Claude (or your polling script) keep a single variable, last_seen_receivedAt.

1. First call:

```
 GET /feed?limit=200
```

- Process the events in order.
- Set last_seen_receivedAt = events[-1].receivedAt (if any).

1. Subsequent calls every N seconds:

```
 GET /feed?since=<last_seen_receivedAt>&limit=200
```

- Append/process anything returned.
- Update last_seen_receivedAt to the newest receivedAt you processed.

**Why this fixes your Aug 22 “ran out of space” issue:**

Claude no longer starts from the beginning each time—it only asks for *new* events, so payloads stay tiny and it won’t hit its context/window limits.

## **Optional niceties (add later if you like)**

- **?since_id=** cursor: return items with an event sequence number > id (requires storing an seq integer as you append).
- **ETag/If-Modified-Since**: return 304 Not Modified when nothing changed.
- **Pruning**: keep FEED_LIMIT at 500–1000; older events fall off automatically.

If you want, I can add a tiny **seq cursor** as well, which some agents find even easier than timestamp parsing.