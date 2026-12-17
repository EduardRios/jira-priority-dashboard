# Jira Priority Dashboard

A Chrome extension that puts your open Jira tickets in one short list, ordered by what needs attention first.

![The extension listing sample tickets by priority, and filtering them by status](docs/popup.png)

## Why I built it

I built this for my team at work, to make it easier to organize the tickets assigned to each of us. It answers "what should I work on next?" in one click, without opening a board.

## What it does

- Lists the open tickets assigned to you
- Sorts them by priority, due date or newest
- Filters by status
- Lets you mark tickets as seen
- Shows your saved tickets right away, then updates them from Jira

## Install

1. Download or clone this repository.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose this folder.
4. Open the extension, click **Settings**, and enter your Jira address, email and an [API token](https://id.atlassian.com/manage-profile/security/api-tokens).

It works with Jira Cloud (`your-team.atlassian.net`).

## Privacy

- The extension asks for access to your Jira site only, and only when you save your settings.
- Your token is stored in this browser and sent only to your Jira site. Chrome does not encrypt it, so use this on a computer you trust.

## How it's built

Plain JavaScript, HTML and CSS on Chrome's Manifest V3, with the Jira Cloud REST API. There are no dependencies and no build step.
