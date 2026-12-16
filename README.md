# Who Fell Off? 🔌

### A Home Assistant card that tells you when a device drops off your network, before you find out the hard way.

<p align="center">
  <img src="images/card-down.png" width="420" alt="Who Fell Off card showing three devices offline, grouped by room, with a flakiest-devices leaderboard">
  &nbsp;&nbsp;
  <img src="images/card-ok.png" width="420" alt="Who Fell Off card showing all devices online">
</p>

---

## Table of contents

1. [Why this exists](#why-this-exists)
2. [What it does](#what-it-does)
3. [How it works](#how-it-works)
4. [Requirements](#requirements)
5. [Step 1: Install the card](#step-1-install-the-card)
6. [Step 2: Add the card to a dashboard](#step-2-add-the-card-to-a-dashboard)
7. [Step 3 (recommended): Ignore devices that are *supposed* to go offline](#step-3-recommended-ignore-devices-that-are-supposed-to-go-offline)
8. [Step 4 (optional): Get alerts on your phone and speaker](#step-4-optional-get-alerts-on-your-phone-and-speaker)
9. [Card options](#card-options)
10. [Troubleshooting](#troubleshooting)
11. [FAQ](#faq)
12. [Uninstall](#uninstall)

---

## Why this exists

Every Home Assistant setup has a few devices that quietly drop off the network: a Zigbee plug that loses its route, a Wi-Fi sensor with a weak signal, a battery device that died. Home Assistant marks them `unavailable`... and then **nothing tells you.**

You find out when something *doesn't happen*:

- the grow light never came on
- the porch light stayed dark
- the motion sensor stopped turning on the hallway lights

**Who Fell Off?** watches *every device* in your Home Assistant and puts the dropouts right in front of you, and, if you want, **announces them** the moment they happen.

---

## What it does

| | Feature | What you see |
|---|---|---|
| 🔴 | **Who's offline right now** | Every device that has dropped off, **grouped by room**, with a pulsing red dot and **how long it's been down** ("down 14 min", "down 2 days") |
| ✅ | **All clear** | "Everybody's here. All 94 devices online" when nothing is down |
| 🏆 | **Flakiest devices leaderboard** | The devices that dropped off **the most times in the last 7 days**, so you know what to move closer, re-pair, or replace |
| 👆 | **Tap to fix** | Tap any device on the card to jump straight to its device page in Home Assistant |
| 🙈 | **Ignore list** | Put a label on devices that are *supposed* to go offline (your PC, a 3D printer, a TV) and they're skipped |
| 📣 | **Optional alerts** | A ready-made sensor and automation that send a phone notification and/or speak it out loud: *"Heads up. The Counter Lights Plug in the Kitchen dropped off the network about ten minutes ago."* |

✔ No integration to install
✔ No extra entities needed for the card itself
✔ Works with **any** integration: Zigbee (ZHA / Zigbee2MQTT), Z-Wave, Wi-Fi, ESPHome, Matter, Tasmota, cloud devices, everything
✔ Uses your theme's colors, so it looks right in light and dark mode

---

## How it works

You don't need to understand this to use it, but here's what's going on under the hood:

1. **The card looks at every device** in Home Assistant and all the entities that belong to it.
2. **A device counts as "down"** when **75% or more** of its entities are `unavailable`.
   *Why not 100%?* Many devices have one entity (like a firmware-update or "last seen" entity) that stays available even when the device itself is gone. 75% catches those devices without false alarms. You can change this with the `threshold` option.
3. **"How long it's been down"** is worked out from when its entities went unavailable.
4. **The leaderboard** reads your Home Assistant history (the Recorder) for the last 7 days and counts how many times each device went unavailable.
   Dropouts **shorter than 2 minutes are ignored**, so a Home Assistant restart (when everything is briefly unavailable) doesn't count against every device.
5. The card **updates live**: the moment a device comes back, it disappears from the list.

---

## Requirements

- **Home Assistant 2024.8 or newer** (it uses labels)
- **Recorder** turned on (it is by default) for the leaderboard
- **Home Assistant 2026.11+** for the one-click Marketplace install (older versions: HACS or manual install)

---

## Step 1: Install the card

Pick **one** of these two ways.

### Option A: Marketplace (easiest)

Since Home Assistant 2026.11, HACS is built into Home Assistant as the **Marketplace** (Settings → Marketplace). There is nothing extra to install.

1. Go to **Settings → Marketplace**.
2. Open **Custom repositories** (or click **Add from link**).
3. Paste this repository address:
   ```
   https://github.com/cowboysdude/who-fell-off-card
   ```
4. Choose type **Dashboard** (card), then **Add**.
5. Find **Who Fell Off?** in the Marketplace, open it, and click **Download** / **Install**.
6. **Refresh your browser** with **Ctrl+Shift+R** (Mac: **Cmd+Shift+R**).
   On the Home Assistant phone app: **Settings → Companion app → Debugging → Reset frontend cache**.

The Marketplace adds the dashboard resource for you.

> Still on a Home Assistant version older than 2026.11? Use HACS the same way: HACS → ⋮ → **Custom repositories** → paste the address above → type **Dashboard**.

### Option B: Manual install

1. Download **[`who-fell-off-card.js`](who-fell-off-card.js)** from this repository (click the file, then the download button).
2. Copy it into your Home Assistant **`config/www/`** folder.
   - No `www` folder? Create it, then **restart Home Assistant once** so it starts serving that folder.
   - Easy ways to get the file there: the **File editor** or **Studio Code Server** app, or the **Samba share** app.
3. Tell Home Assistant to load it:
   - **If you manage dashboards in the UI (most people):**
     **Settings → Dashboards → ⋮ (top right) → Resources → + Add resource**
     - URL: `/local/who-fell-off-card.js`
     - Resource type: **JavaScript module**

     *(Don't see "Resources"? Turn on **Advanced mode** in your user profile.)*
   - **If your resources are in `configuration.yaml`:** add this under `lovelace:` → `resources:`, then restart or run the `lovelace.reload_resources` action:
     ```yaml
     lovelace:
       resources:
         - url: /local/who-fell-off-card.js
           type: module
     ```
4. **Refresh your browser** with **Ctrl+Shift+R**.

---

## Step 2: Add the card to a dashboard

1. Open the dashboard you want it on → **✏️ Edit** (top right).
2. Click **+ Add card**, search for **Who Fell Off?** and pick it.
   *(Or choose **Manual** and paste the YAML below.)*
3. Click **Save**.

```yaml
type: custom:who-fell-off-card
```

That's all you need. Everything else is optional, see [Card options](#card-options).

---

## Step 3 (recommended): Ignore devices that are *supposed* to go offline

Some devices are off a lot on purpose: your computer, a 3D printer, a TV, a phone charger plug. Without this step they'll show up as "down" every time they're switched off.

### Create the label (one time)

1. **Settings → Areas, labels & zones → Labels** tab
2. **+ Create label**
3. Name it exactly **`Watchdog Ignore`** and click **Create**.
   Home Assistant gives it the ID **`watchdog_ignore`**, which is what the card looks for.

### Put the label on a device

1. **Settings → Devices & services → Devices** → open the device
2. Click **✏️** (top right) → **Labels** → choose **Watchdog Ignore** → **Update**

The card, the alert sensor and the alert automation all skip it from then on.

> 💡 You can also put the label on a **single entity** instead of a whole device, if just one of a device's entities is always unavailable and you want the card to ignore it.

> 💡 Want a different label name? Make any label you like and set `ignore_label:` to its ID in the card options. (If you use the alerts, change `watchdog_ignore` in the two example files too.)

---

## Step 4 (optional): Get alerts on your phone and speaker

The card shows you what's down when you **look at it**. If you want to be **told**, set up these two pieces.

### 4a. The "Who Fell Off" sensor

This sensor counts how many devices have been offline for **10 minutes or more**. (The 10-minute wait stops quick blips from bothering you.)

1. **Settings → Devices & services → Helpers** tab → **+ Create helper**
2. Choose **Template** → **Template a sensor**
3. Fill it in:
   - **Name:** `Who Fell Off`
   - **State template:** copy *everything* from **[`examples/who-fell-off-sensor.jinja`](examples/who-fell-off-sensor.jinja)** and paste it in
   - **Unit of measurement:** `devices`
   - **State class:** `Measurement`
4. The preview at the bottom should show a number (usually `0`). Click **Submit**.

You now have **`sensor.who_fell_off`**.

> Want alerts sooner or later? In the template, change `600` (seconds = 10 minutes) to whatever you like.

### 4b. The alert automation

1. **Settings → Automations & scenes → + Create automation → Create new automation**
2. Click **⋮** (top right) → **Edit in YAML**
3. Delete what's there and paste *everything* from **[`examples/who-fell-off-automation.yaml`](examples/who-fell-off-automation.yaml)**
4. **Change these three lines** to match your system:

   | Find this | Change it to | Where to find yours |
   |---|---|---|
   | `notify.mobile_app_YOUR_PHONE` | your phone's notify action, e.g. `notify.mobile_app_pixel_8` | **Developer tools / Tools → Actions**, type `notify.mobile_app` |
   | `tts.YOUR_TTS` | your text-to-speech entity, e.g. `tts.piper` or `tts.google_translate_en_com` | **Settings → Devices & services → Entities**, search `tts.` |
   | `media_player.YOUR_SPEAKER` | the speaker that should talk, e.g. `media_player.kitchen_speaker` | **Settings → Devices & services → Entities**, search `media_player.` |

5. **Save**.

**What it does:**

- 📱 Your **phone gets every alert**, day or night.
- 🔊 The **speaker announces it only between 8am and 10pm**. Change the times in the `condition: time` part.
- Don't want the speaker at all? Delete everything from `- if:` to the end.
- Don't want the phone? Delete the `- action: notify...` block (3 lines plus its `data:`).

Example announcement:

> *"Heads up. The Counter Lights Plug in the Kitchen dropped off the network about ten minutes ago."*

If several drop at once:

> *"Heads up. Counter Lights Plug in the Kitchen and Grow Light Plug in the Living Room dropped off the network."*

---

## Card options

All options are optional. Put them under the card's `type:` line.

| Option | Default | What it does |
|---|---|---|
| `title` | `Who Fell Off?` | The title at the top of the card |
| `ignore_label` | `watchdog_ignore` | Devices or entities with this label ID are skipped |
| `history_days` | `7` | How many days back the leaderboard looks |
| `min_minutes` | `2` | Dropouts shorter than this many minutes aren't counted on the leaderboard (keeps restarts out) |
| `top` | `5` | How many devices the leaderboard shows |
| `threshold` | `0.75` | How much of a device has to be unavailable to count as down. `1` = every entity, `0.5` = half |

**Example with options:**

```yaml
type: custom:who-fell-off-card
title: Network Watch
history_days: 14
top: 10
threshold: 0.9
```

---

## Troubleshooting

<details>
<summary><b>The card says "Configuration error" or "Custom element doesn't exist: who-fell-off-card"</b></summary>

The browser hasn't loaded the card file yet.

1. Press **Ctrl+Shift+R** (Mac: **Cmd+Shift+R**) on the dashboard page.
2. Phone app: **Settings → Companion app → Debugging → Reset frontend cache**, then reopen the app.
3. Still there? Check the resource (Step 1) is added and the URL is exactly `/local/who-fell-off-card.js`.
4. Open `http://YOUR-HA-ADDRESS:8123/local/who-fell-off-card.js` in your browser. You should see the code. If you get "404: Not Found", the file isn't in `config/www/`, or the `www` folder was created after Home Assistant started (restart Home Assistant once).
</details>

<details>
<summary><b>The leaderboard says "Checking the last 7 days…" forever</b></summary>

The card couldn't read history. Make sure the **Recorder** integration is running (it's on by default), and check **Settings → System → Logs** for recorder errors. With a lot of devices and a slow system, the first load can take a few seconds.
</details>

<details>
<summary><b>A device is clearly offline but doesn't show up</b></summary>

- Some of its entities may still report a value, so it doesn't reach the 75% `threshold`. Try `threshold: 0.5`.
- It might have the **Watchdog Ignore** label.
- Hidden entities and disabled devices are skipped on purpose.
- Some integrations keep showing the *last known value* instead of `unavailable` when a device disappears. Nothing can detect those from Home Assistant's side.
</details>

<details>
<summary><b>My PC / printer / TV keeps showing as down</b></summary>

That's expected, since they really are offline when they're off. Give them the **Watchdog Ignore** label ([Step 3](#step-3-recommended-ignore-devices-that-are-supposed-to-go-offline)).
</details>

<details>
<summary><b>The sensor shows a number but I didn't get an alert</b></summary>

- The automation fires when the number **goes up**, so it won't re-announce devices that were already down.
- Check the automation's **Traces** (open the automation → ⋮ → **Traces**) to see what happened.
- Make sure you changed all three `YOUR_...` placeholders.
- The speaker only talks 8am–10pm by default.
</details>

<details>
<summary><b>Everything showed as down after I restarted Home Assistant</b></summary>

While Home Assistant is starting, integrations load one at a time and devices are briefly `unavailable`. The card catches up within a minute or two, the leaderboard ignores dropouts under 2 minutes, and the alert sensor waits 10 minutes, so restarts don't trigger alerts.
</details>

---

## FAQ

**Does it slow down Home Assistant?**
No. The card runs in your browser. The leaderboard asks for history once when the dashboard opens and then every 10 minutes. The optional sensor is a single template that Home Assistant updates at most once a minute.

**Does it work with Zigbee2MQTT / Z-Wave JS / ESPHome / Matter / Wi-Fi devices?**
Yes. It doesn't care what kind of device it is, only whether Home Assistant can reach it.

**Does it show entities that have no device?**
No. It works per **device** (that's what "fell off the network"). Standalone entities like template sensors or helpers aren't devices, so they're not shown.

**Can I put it on more than one dashboard?**
Yes, add the card wherever you like, as many times as you like.

**Does it work on a wall tablet / phone?**
Yes. It fits any column width and follows your theme.

---

## Uninstall

1. Remove the card from your dashboards.
2. **Marketplace:** Settings → Marketplace → **Installed** → Who Fell Off? → **Remove**.
   **Manual:** delete the resource (Settings → Dashboards → ⋮ → Resources) and delete `config/www/who-fell-off-card.js`.
3. If you set up alerts: delete the **Who Fell Off** helper and the automation.
4. Optional: delete the **Watchdog Ignore** label.

---

## Files in this repository

| File | What it is |
|---|---|
| `who-fell-off-card.js` | The card |
| `examples/who-fell-off-sensor.jinja` | Template for the optional alert sensor (Step 4a) |
| `examples/who-fell-off-automation.yaml` | The optional alert automation (Step 4b) |
| `images/` | Screenshots for this page |
| `hacs.json` | Lets the Marketplace (formerly HACS) install it |

---

## Credits & license

Made by **[cowboysdude](https://github.com/cowboysdude)**, also the author of MagicMirror modules like MMM-NOAAV4.

Found a bug or have an idea? [Open an issue](https://github.com/cowboysdude/who-fell-off-card/issues).

MIT License, free to use, change and share.
