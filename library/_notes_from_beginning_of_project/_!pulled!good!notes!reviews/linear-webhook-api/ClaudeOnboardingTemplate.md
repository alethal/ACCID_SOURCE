# 🚀 New Claude Instance Onboarding Template

#### Copy/Paste for ANY New Claude Instance

  Working on ACCID project. All context is in Linear:

  📊 Feed: https://linear.shawns-machine.com/feed

🎨 Current Epic: https://linear.app/spiffydesigner/issue/SPI-98/accid-ui-overhaul-complete-redesign-phase

 📁 Project Location: /Volumes/SpiffyMagic/ACCID_SINGLE/

🔧 Integration: linear_api_integration.py available for coordination



**Current phase:** Foundation fixes, then UI overhaul.

All 31+ ACCID issues documented in Linear team Spiffydesigner.
 

Multi-Claude coordination active via webhook system.



## Specific Role Templates

### 🖥️ For Claude Code:

  ACCID development project. Linear integration complete.

  Key files:

  - linear_api_integration.py (API coordination)
  - accid_linear_test.py (integration test)
  - .env (tokens configured)

 Current: Check Linear feed for most recent work priorities (shows tickets in descending order) 

Context: https://linear.shawns-machine.com/feed (newest first)

  Path: /Volumes/SpiffyMagic/ACCID_SINGLE/

### ⚡ For Augment:

  ACCID: FastAPI SSH key generator & project creator

Status: Foundation fixes in progress, UI overhaul next

Linear: https://linear.shawns-machine.com/feed

  Linear: https://linear.shawns-machine.com/feed (newest updates first)

Integration: Full Linear API + webhook coordination active

  Context: 31+ issues in Linear team Spiffydesigner - feed shows latest work.

### 🌐 For Claude Web:

  ACCID project coordination via Linear integration.

  Current Work: https://linear.shawns-machine.com/feed (newest first)

 Team: Spiffydesigner workspace in Linear

  Context: All ACCID history in Linear - feed shows most recent updates!

#### MCP Linear Commands Available:

  - mcp__linear-server__create_comment (post to tickets)
  - mcp__linear-server__update_issue (mark done, change status)
  - mcp__linear-server__create_issue (new tickets)
  - mcp__linear-server__list_issues (view tickets)

  **Test MCP**: mcp__linear-server__list_teams

if test fails will restart MCP



## 🔄 Post-Power-Outage Restart Procedures

    1. **MCP Linear Server Restart**

````
  cd /Volumes/SpiffyMagic/ACCID_SINGLE
  ./linear_vault/run_linear.sh

  # Or manual:
  cd /Volumes/SpiffyMagic/ACCID_SINGLE
  source .venv/bin/activate
  python3 accid_linear_test.py
````



    2. **Nginx Reverse Proxy (192.168.1.26)**

​          On the proxy server:

```````
  sudo systemctl restart nginx
  sudo systemctl status nginx
```````

3. **Or if using Docker:**

```````
  docker restart nginx-proxy
```````

4. **ACCID FastAPI Server (Port 9847)**

````
 cd /Volumes/SpiffyMagic/ACCID_SINGLE
  ./🍎_MACos_click_me.command

  Or manual:
  cd /Volumes/SpiffyMagic/ACCID_SINGLE
  source .venv/bin/activate
  uvicorn main:app --host 0.0.0.0 --port 9847 --reload
````

5. **Claude Web MCP Reset**

  - Close browser tab completely
  - Reopen Claude Web in fresh session
  - Test: mcp__linear-server__list_teams



### 📋 Quick Verification Commands

  Test Linear MCP Connection:
  mcp__linear-server__list_teams

​	*Should return: Spiffydesigner team*

  Test Python Linear Integration:

````
python accid_linear_test.py
````

  Test ACCID Server:
  curl http://localhost:8000/health

##### or

  curl http://192.168.1.26/health



#### ⚠️ Common Gotchas & Fixes

  🔌 Power Outage Recovery Checklist

  - MCP Linear server restart
  - Nginx proxy restart (192.168.1.26)
  - ACCID FastAPI server restart
  - Claude Web fresh browser session

  🐛 Common Issues

  "Linear MCP not responding"
  ./linear_vault/run_linear.sh

  "Can't reach ACCID server"

**Check if running:**

````
  ps aux | grep uvicorn
````

**Restart:**

````
cd /Volumes/SpiffyMagic/ACCID_SINGLE && source .venv/bin/activate && uvicorn main:app --host 0.0.0.0 --port 8000
  --reload
````



**"Nginx proxy down"**

SSH to proxy server:

````
  ssh user@192.168.1.26
  sudo systemctl restart ngin
````

  **"Virtual environment not found"**

````
cd /Volumes/SpiffyMagic/ACCID_SINGLE
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
````

​    📋 Quick Verification Commands

Test Linear MCP Connection:

mcp__linear-server__list_teams

Should return: Spiffydesigner team

  

Test Python Linear Integration:
  python accid_linear_test.py

  Test ACCID Server:
  curl http://localhost:9847/health

or

  curl http://192.168.1.26/health

  Check if ACCID is running:
  ps aux | grep uvicorn

Should show process on port 9847

#### 🎯 Success Metrics

  A properly onboarded Claude should be able to:

  - ✅ Access Linear feed and understand current status
  - ✅ View SPI-98 UI overhaul epic details
  - ✅ Use MCP Linear commands to post/update tickets
  - ✅ Understand ACCID without explanation
  - ✅ Coordinate via Linear API integration
  - ✅ Jump into current work immediately

  No more 10-minute explanations. Just: "Check Linear SPI-98" and GO! 🚀