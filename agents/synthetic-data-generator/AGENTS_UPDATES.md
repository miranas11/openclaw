# UPDATES TO AGENTS.MD - Real API Response Verification

This document contains critical additions to AGENTS.md based on findings from testing the WhatsApp connector.

---

## ⚠️ CRITICAL: Real API Responses May Differ from Schema

**IMPORTANT DISCOVERY:** The actual API responses may significantly differ from the documented schemas. The schema shows `output.fields` as one thing, but the real API returns completely different response structures.

### Example: WhatsApp retrieve_chat

**Schema says:**

```json
{
  "output": {
    "fields": [
      { "field_id": "chat_id", "type": "string" },
      {
        "field_id": "chat_content",
        "type": "string",
        "description": "Content of the retrieved chat"
      }
    ]
  }
}
```

**Real API returns:**

```json
{
  "object": "Chat",
  "id": "7wPVdE3oXwSuYbASBJwUdA",
  "name": "Tech Bharat 2",
  "type": 1,
  "provider_id": "120363295100166106@g.us",
  "account_id": "L9n0t7kGSWu208Y_zl_jUQ",
  "timestamp": "2026-03-05T06:23:45.000Z",
  "lastMessage": {
    "id": "vNnl-HkFVIu5uDQdYxXP0A",
    "text": "Bro u gone down to get food or ordering later",
    "timestamp": "2026-03-05T07:28:36.000Z",
    "sender_id": "96555176616050@lid",
    "attachments": [...],
    ...nested message object...
  }
}
```

---

## Step 6 REVISED: Execute Real API Calls & Verify Response Structure

**This step is CRITICAL and MUST be done before generating synthetic data.**

### 6A. Retrieve Real Sample Data (For Structure Template)

For each PULL action, execute it with real data (if available) to capture the actual response structure:

**Execution method:** GET request with JSON body (unconventional but required)

```bash
# Get IDs from Level 1 actions first
CHAT_ID=$(curl -s -X GET "{BASE_URL}/actions/whatsapp/list_all_chats/{connector_id}" \
  -H "Content-Type: application/json" \
  -d '{"is_unread":"false","account_type":"WHATSAPP"}' | \
  jq -r '.listed_chats[0].id')

# Then use those IDs for Level 2 actions
curl -s -X GET "{BASE_URL}/actions/whatsapp/retrieve_chat/{connector_id}" \
  -H "Content-Type: application/json" \
  -d "{\"chat_id\": \"$CHAT_ID\"}"
```

### 6B. Response Structure Mapping (Critical!)

**After receiving the real response, map the actual structure:**

```
Real Response Structure for retrieve_chat:
├── object: "Chat"
├── id: "base64_encoded_id"
├── name: nullable string
├── type: number (0=individual, 1=group)
├── provider_id: platform-specific ID
├── account_id: account reference
├── folder: array of strings
├── timestamp: ISO 8601
├── muted_until: number or null
├── lastMessage: object
│   ├── id: message ID
│   ├── text: message content
│   ├── timestamp: ISO 8601
│   ├── sender_id: platform ID
│   ├── sender_attendee_id: alternative ID
│   ├── attachments: array
│   ├── reactions: array
│   └── ... more fields
└── ... other fields
```

### 6C. Update Generation Logic Based on Real Structure

**DO NOT use schema output field names - use the real response field names:**

| Schema Says           | Real API Returns                           |
| --------------------- | ------------------------------------------ |
| `output.accounts[]`   | `listed_chats[]`                           |
| `output.chat_content` | Full chat object with `lastMessage` nested |
| `output.attendees[]`  | `listed_attendees[]`                       |
| `output.messages[]`   | `messages[]` ✓ (this one matches)          |

### 6D. ID Format Discovery

**Extract real ID formats from actual responses:**

| Connector           | Real ID Format                | Notes                            |
| ------------------- | ----------------------------- | -------------------------------- |
| WhatsApp            | `7wPVdE3oXwSuYbASBJwUdA`      | Base64-encoded, ~22 chars        |
| WhatsApp (group)    | `120363295100166106@g.us`     | Provider format, ends with @g.us |
| WhatsApp (contact)  | `917993243657@s.whatsapp.net` | Provider format                  |
| WhatsApp (attendee) | `RZ8BSZT7Rye_k46OKelLlg`      | Base64-encoded, ~22 chars        |

**Generate synthetic IDs matching the real format, NOT schema-suggested IDs:**

- ✅ Good: `7wPVdE3oXwSuYbASBJwUdA` (real format)
- ❌ Bad: `wa_family_0000_766335` (schema format doesn't match reality)

### 6E. Handling Missing Response IDs

If a parent action returns empty/null IDs:

```
Level 1 action (list_all_chats) returns: []  # Empty
  ↓
Level 2 actions (list_all_messages) depend on chat_id
  ↓
Cannot execute real API call
  ↓
Fall back to generating based on schema ONLY
  ↓
Create synthetic IDs matching real format from other chats
```

### 6F. Response Key Mapping

Update output JSONL to use real response keys, not schema field names:

```json
// Schema suggests this structure:
{"output": {"accounts": [...]}}

// Real API returns this:
{"output": {"listed_chats": [...]}}

// Generate synthetic data with REAL keys:
{"input": {...}, "output": {"listed_chats": [...]}}
```

---

## WhatsApp Real API Response Examples

### list_all_chats Response (Real Structure)

```json
{
  "listed_chats": [
    {
      "object": "Chat",
      "id": "bSgeaFd2WL-EfclaKI2g7A",
      "name": null,
      "type": 0,
      "folder": ["INBOX"],
      "pinned": 0,
      "archived": 0,
      "read_only": 0,
      "timestamp": "2026-03-05T07:28:36.000Z",
      "account_id": "L9n0t7kGSWu208Y_zl_jUQ",
      "muted_until": null,
      "provider_id": "917993243657@s.whatsapp.net",
      "account_type": "WHATSAPP",
      "unread_count": 0,
      "attendee_provider_id": "180032211267753@lid",
      "attendee_public_identifier": "917993243657@s.whatsapp.net"
    }
  ]
}
```

### retrieve_chat Response (Real Structure with Nested LastMessage)

```json
{
  "object": "Chat",
  "id": "7wPVdE3oXwSuYbASBJwUdA",
  "name": "Tech Bharat 2",
  "type": 1,
  "folder": ["INBOX"],
  "pinned": 0,
  "archived": 0,
  "read_only": 2,
  "timestamp": "2026-03-05T06:23:45.000Z",
  "account_id": "L9n0t7kGSWu208Y_zl_jUQ",
  "muted_until": -1,
  "provider_id": "120363295100166106@g.us",
  "account_type": "WHATSAPP",
  "unread_count": 0,
  "lastMessage": {
    "id": "vNnl-HkFVIu5uDQdYxXP0A",
    "text": "Playwright Automation Batch – Real Automation Started 🚀\n\nIn the current batch we have already covered:\n\n✔ JavaScript Foundations",
    "timestamp": "2026-03-05T06:23:45.000Z",
    "sender_id": "96555176616050@lid",
    "sender_attendee_id": "Us_XiinWSDeGYDUBJamBOQ",
    "seen": 1,
    "edited": 0,
    "deleted": 0,
    "attachments": [
      {
        "id": "AC944493326E92A2AC8955A19125B051",
        "type": "img",
        "mimetype": "image/jpeg",
        "size": { "width": 1024, "height": 1536 }
      }
    ],
    "reactions": []
  }
}
```

**Key Finding:** The `chat_content` field in schema doesn't exist - it's the entire object with nested `lastMessage`!

### list_attendees Response (Real Structure)

```json
{
  "listed_attendees": [
    {
      "object": "ChatAttendee",
      "id": "RZ8BSZT7Rye_k46OKelLlg",
      "account_id": "L9n0t7kGSWu208Y_zl_jUQ",
      "provider_id": "180032211267753@lid",
      "name": "Nani Durga",
      "is_self": 0,
      "public_identifier": "917993243657@s.whatsapp.net",
      "specifics": {
        "provider": "WHATSAPP",
        "phone_number": "+917993243657",
        "lid": "180032211267753@lid"
      }
    }
  ]
}
```

---

## API Error Handling During Structure Discovery

### Common Errors When Discovering Structure

| Error                                     | Cause                        | Solution                        |
| ----------------------------------------- | ---------------------------- | ------------------------------- |
| HTTP 405 (Method Not Allowed)             | Used POST instead of GET     | Use GET with JSON body          |
| HTTP 422 (Unprocessable Entity)           | Query params instead of body | Use JSON body, not query params |
| HTTP 400 (Bad Request) + 404 from backend | Chat ID doesn't exist        | Use real IDs from list action   |
| HTTP 200 but empty response               | Action needs parameters      | Check required fields in schema |

### Retry Strategy for Structure Discovery

```
Attempt 1: GET with JSON body
  ↓ Success? → Use as template
  ↓ Fail → Attempt 2

Attempt 2: POST with JSON body
  ↓ Success? → Use as template
  ↓ Fail → Attempt 3

Attempt 3: Try with different IDs (from actual data)
  ↓ Success? → Use as template
  ↓ Fail → Fall back to schema

Fall back: Use schema output fields (may not be accurate)
```

---

## Synthetic Data Generation Rules UPDATED

### Key Changes After Real API Testing

1. **Use Real Response Keys, Not Schema Keys**
   - Generate `{"listed_chats": [...]}` not `{"accounts": [...]}`
   - Generate `{"listed_attendees": [...]}` not `{"attendees": [...]}`

2. **Match Real ID Formats**
   - Whatsapp IDs: 22-char base64 strings (not `wa_family_0000_xxx`)
   - Provider IDs: Phone-based (`+917993243657@s.whatsapp.net`) or group-based (`120363295100166106@g.us`)
   - Match the actual format from real responses

3. **Include Nested Structures**
   - `retrieve_chat` includes full `lastMessage` object (not just a string)
   - `list_attendees` includes `specifics` object with provider details
   - Generate all nested fields from real response template

4. **Handle NULL Values Realistically**
   - Many WhatsApp chats have `name: null` (direct messages with phone-only IDs)
   - Many contacts have `phone: null` (incomplete data)
   - Don't populate all fields - use real distribution

5. **Respect Response Depth**
   - `retrieve_*` actions return more detailed objects than `list_*` actions
   - Don't flatten nested structures
   - Maintain object hierarchy from real API

---

## Checklist for Generating Accurate Synthetic Data

Before writing the JSONL files, verify:

- [ ] Executed real API calls for each action
- [ ] Captured actual response structure (keys, nesting, types)
- [ ] Extracted real ID formats from responses
- [ ] Identified correct response wrapper keys
- [ ] Mapped schema fields to real response fields
- [ ] Note any discrepancies (schema ≠ reality)
- [ ] Generated synthetic data using REAL structure, not schema
- [ ] Used real ID formats in all records
- [ ] Included nested objects (lastMessage, specifics, etc.)
- [ ] Matched NULL value distribution from real responses
- [ ] Verified JSONL format (valid JSON, one per line)
- [ ] Created metadata file documenting structure source

---

## Example: Corrected WhatsApp Generation

### BEFORE (Using Schema - WRONG)

```json
{
  "input": { "is_unread": "false", "account_type": "WHATSAPP" },
  "output": { "accounts": [{ "id": "wa_family_0000_766335", "name": "Family Time" }] }
}
```

### AFTER (Using Real API Structure - CORRECT)

```json
{
  "input": { "is_unread": "false", "account_type": "WHATSAPP" },
  "output": {
    "listed_chats": [
      {
        "object": "Chat",
        "id": "bSgeaFd2WL-EfclaKI2g7A",
        "name": null,
        "type": 0,
        "provider_id": "917993243657@s.whatsapp.net",
        "account_id": "L9n0t7kGSWu208Y_zl_jUQ",
        "folder": ["INBOX"],
        "timestamp": "2026-03-05T07:28:36.000Z",
        "unread_count": 0
      }
    ]
  }
}
```

**Key Differences:**

- ✅ Response key: `listed_chats` (not `accounts`)
- ✅ ID format: `bSgeaFd2WL-EfclaKI2g7A` (real base64)
- ✅ Name: `null` (realistic distribution)
- ✅ Fields: `provider_id`, `account_id`, `folder` (real fields)
- ✅ Object: `"Chat"` (platform type indicator)

---

## Summary

**The most critical lesson:** Do not trust the schema! Always verify the actual API response structure before generating synthetic data. The schema may be outdated, incomplete, or incorrect. Real API responses have:

1. Different response wrapper keys
2. More/fewer fields than schema documents
3. Different field types or formats
4. Nested structures not shown in schema
5. Real ID formats that don't match schema examples

**Always:**

- Execute real API calls to get actual structure
- Map schema fields to real response fields
- Use real ID formats
- Generate data based on ACTUAL response, not schema
- Document any discrepancies in metadata
