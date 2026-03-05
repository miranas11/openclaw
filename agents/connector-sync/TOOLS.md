# TOOLS.md - Local Notes

Skills define _how_ tools work. This file is for _your_ specifics — the stuff that's unique to your setup.

## What Goes Here

Things like:

- Service URLs and ports
- API keys and credentials location
- Default timeout values
- Preferred polling intervals
- Environment-specific configuration

## Examples

```markdown
### Service URLs

- Context-Service: http://localhost:6100
- Data-Service: http://localhost:4000

### Default Values

- Polling interval: 5 seconds
- Max wait time: 300 seconds (5 minutes)
- Request timeout: 120 seconds

### Server Key

Located in environment variable: CONTEXT_SERVICE_SERVER_KEY
```

## Why Separate?

Skills are shared. Your setup is yours. Keeping them apart means you can update skills without losing your notes, and share skills without leaking your infrastructure.

---

Add whatever helps you do your job. This is your cheat sheet.
