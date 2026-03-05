# Synthetic Data Generator - Documentation Index

**Last Updated:** 2026-03-05 16:30 GMT+5:30

---

## Quick Navigation

### 📘 Main Agent Documentation

- **AGENTS.md** - Primary specification (37 KB)
  - Full workflow, patterns, guidelines
  - **Note:** Needs integration of updates below

### 📝 New Documentation (Critical)

#### AGENTS_UPDATES.md (11 KB)

**Purpose:** Integration guide for real API response verification

**Read if you need:**

- Methodology for discovering actual API structures
- How to verify schemas against real responses
- Step-by-step process (6A-6F) for structure validation
- Updated synthetic data generation rules
- Validation checklist before deployment
- Before/after examples of correct generation

**Key Section:** "⚠️ CRITICAL: Real API Responses May Differ from Schema"

---

#### WHATSAPP_REAL_API_MAPPING.md (11 KB)

**Purpose:** Complete WhatsApp connector analysis & reference

**Read if you need:**

- WhatsApp connector specifics
- Real API response structures for each action
- Schema vs Reality comparison
- Complete ID format catalog with examples
- HTTP method requirements
- Corrected generation recommendations

**Contains:**

- 4 working endpoints (list_all_chats, retrieve_chat, list_all_messages, list_attendees)
- 1 untested endpoint (retrieve_message)
- 1 unimplemented endpoint (retrieve_attendee - 404 error)

---

### 📊 Generation & Testing

#### WHATSAPP_DATA_SUMMARY.md (9 KB)

**Purpose:** Summary of generated synthetic data

**Contains:**

- Dataset overview (203 records across 6 JSONL files)
- 60 unique chats, 100 messages, 40 contacts
- Real-life pattern validation
- Sample records showing variety
- Data quality metrics

**Note:** This data uses synthetic ID format (wa*family_0000*\*) and will need
regeneration using real ID formats documented in WHATSAPP_REAL_API_MAPPING.md

---

### 📁 Generated Files

**Location:** /Users/wexaai/wexa/context-service/synthetic_data/whatsapp/

```
list_all_chats.jsonl        60 records - Chat list (needs format update)
list_all_messages.jsonl     100 records - Messages (needs format update)
list_attendees.jsonl        10 records - Attendees (needs format update)
retrieve_chat.jsonl         10 records - Chat details (needs format update)
retrieve_message.jsonl      15 records - Message details (needs format update)
retrieve_attendee.jsonl     8 records - Attendee details (needs format update)
GENERATION_SUMMARY.md       - Detailed generation report
```

**Status:** ⚠️ Uses incorrect format - needs regeneration with real structures

---

## Critical Findings Summary

### Schema Errors Discovered

| Issue                             | Schema                | Reality                             | Status        |
| --------------------------------- | --------------------- | ----------------------------------- | ------------- |
| **Response Key (list_all_chats)** | `output.accounts[]`   | `output.listed_chats[]`             | ❌ Wrong      |
| **Response Key (list_attendees)** | `output.attendees[]`  | `output.listed_attendees[]`         | ❌ Wrong      |
| **Chat Content Field**            | String `chat_content` | Full chat object with `lastMessage` | ❌ Very wrong |
| **Nested Objects**                | Not documented        | `lastMessage`, `specifics` present  | ❌ Missing    |
| **Attendee Specifics**            | Not mentioned         | Object with provider details        | ❌ Missing    |

---

## Real ID Formats Discovered

### WhatsApp Chat IDs

- **Format:** 22-character base64 string
- **Example:** `bSgeaFd2WL-EfclaKI2g7A`
- **NOT:** `wa_family_0000_766335` (synthetic format)

### WhatsApp Provider IDs

- **Individual:** `917993243657@s.whatsapp.net` (phone-based)
- **Group:** `120363295100166106@g.us` (group ID)
- **LID:** `180032211267753@lid` (numeric)

### WhatsApp Attendee IDs

- **Format:** 22-character base64 string (like chat ID)
- **Example:** `RZ8BSZT7Rye_k46OKelLlg`
- **Alternate:** `Us_XiinWSDeGYDUBJamBOQ` (sender attendee ID)
- **NOT:** `att_0019_650166` (synthetic format)

---

## How to Use This Documentation

### For Understanding the Problem

1. Start with **WHATSAPP_REAL_API_MAPPING.md** (Schema vs Reality section)
2. Read the action-by-action breakdown
3. Compare "Schema says" vs "Real API returns"

### For Fixing the Generation Process

1. Read **AGENTS_UPDATES.md** (Critical section)
2. Study Step 6 (Execute Real API Calls)
3. Use the validation checklist before writing files

### For Correcting Existing Data

1. Reference **WHATSAPP_REAL_API_MAPPING.md** (ID Format Catalog section)
2. Update all synthetic IDs to match real format
3. Update response keys (listed_chats, listed_attendees)
4. Add nested structures (lastMessage, specifics)
5. Use checklist from AGENTS_UPDATES.md to validate

### For Future Connectors

1. Apply methodology from **AGENTS_UPDATES.md** Step 6
2. Execute real API calls for each action
3. Document findings in new connector mapping doc
4. Generate synthetic data based on real structures

---

## Integration Roadmap

### Phase 1: Documentation ✅ COMPLETE

- [x] Created AGENTS_UPDATES.md with methodology
- [x] Created WHATSAPP_REAL_API_MAPPING.md with real data
- [x] Documented all schema errors
- [x] Created validation checklist

### Phase 2: AGENTS.md Integration (TODO)

- [ ] Merge AGENTS_UPDATES.md Step 6 into main AGENTS.md
- [ ] Update "ID Format Guidelines" section with real formats
- [ ] Add "Schema Verification" warning to Important Guidelines
- [ ] Create reference section for connector-specific mappings
- [ ] Link to WHATSAPP_REAL_API_MAPPING.md from main doc

### Phase 3: Data Regeneration (TODO)

- [ ] Use corrected structures from WHATSAPP_REAL_API_MAPPING.md
- [ ] Apply real ID formats (base64, provider IDs)
- [ ] Update response keys (listed_chats, listed_attendees)
- [ ] Include nested objects (lastMessage, specifics)
- [ ] Validate using checklist from AGENTS_UPDATES.md
- [ ] Write corrected JSONL files

### Phase 4: Other Connectors (TODO)

- [ ] Create mapping docs for Slack
- [ ] Create mapping docs for HubSpot
- [ ] Create mapping docs for other connectors
- [ ] Apply same verification methodology

---

## Quick Reference: What Changed

### Documentation Coverage

- **Before:** 1 document (AGENTS.md) with schema-based guidance
- **After:** 3 documents with real API findings, methodology, and complete mapping

### Real API Discoveries

- **Before:** Assumed schema was accurate
- **After:** Verified 4 endpoints, found schema errors, documented real structures

### ID Format Knowledge

- **Before:** Used synthetic format `wa_family_0000_*`
- **After:** Catalog of real formats (base64, provider IDs, LID format)

### Generation Methodology

- **Before:** Generate from schema only
- **After:** Execute real API calls FIRST, then generate from actual structure

---

## Files at a Glance

| File                         | Size  | Purpose             | Status                |
| ---------------------------- | ----- | ------------------- | --------------------- |
| AGENTS.md                    | 37 KB | Main specification  | Needs integration     |
| AGENTS_UPDATES.md            | 11 KB | Updated methodology | ✅ Ready              |
| WHATSAPP_REAL_API_MAPPING.md | 11 KB | WhatsApp reference  | ✅ Ready              |
| WHATSAPP_DATA_SUMMARY.md     | 9 KB  | Generation report   | ⚠️ Outdated format    |
| Synthetic data files         | 83 KB | Generated JSONL     | ⚠️ Needs regeneration |

---

## Key Takeaways

> **Most Important:** Never trust the schema alone. Always verify API responses are what the schema claims before generating synthetic data.

**Verification Process:**

1. Execute real API calls for each action
2. Compare actual response to schema
3. Document any discrepancies
4. Update generation logic based on reality
5. Generate synthetic data matching real structure

**For WhatsApp Specifically:**

- Use base64 chat IDs (not synthetic format)
- Use correct response keys (listed_chats, not accounts)
- Include nested lastMessage object in retrieve_chat
- Include specifics object in list_attendees
- Use realistic NULL distributions

---

## Questions & Answers

**Q: Why is the synthetic data wrong?**
A: The schema documented different output structure than what the API actually returns. The data was generated based on schema, which was incorrect.

**Q: What should I do with existing data?**
A: It can be used for development/testing of the data pipeline itself, but should be regenerated using real structures before using for actual connector testing.

**Q: How do I regenerate correctly?**
A: Follow Step 6 from AGENTS_UPDATES.md to discover real structures, then use WHATSAPP_REAL_API_MAPPING.md as reference for correct format.

**Q: What about other connectors?**
A: Apply the same methodology (Step 6 process) to each connector and create a mapping document like WHATSAPP_REAL_API_MAPPING.md.

**Q: When should AGENTS.md be updated?**
A: After verifying the approach works with regenerated WhatsApp data, merge the updates into main AGENTS.md.

---

## Support

For questions about:

- **Schema verification methodology:** See AGENTS_UPDATES.md Step 6A-6F
- **WhatsApp specifics:** See WHATSAPP_REAL_API_MAPPING.md
- **Generation rules:** See AGENTS_UPDATES.md or main AGENTS.md
- **Validation:** See checklist in AGENTS_UPDATES.md

---

_Documentation created: 2026-03-05 16:10-16:30 GMT+5:30_
_Last updated: 2026-03-05 16:30 GMT+5:30_
