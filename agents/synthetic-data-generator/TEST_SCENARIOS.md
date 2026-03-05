# WhatsApp Synthetic Data - Test Scenarios

This document outlines specific test scenarios that can be validated using the generated synthetic data.

---

## Test Scenario 1: Text Message Retrieval

**Objective:** Validate basic text message fetching and parsing

**Test Data Messages:**

- `msg_1a2b3c4d`: Simple greeting with emoji
- `msg_2b3c4d5e`: Project update
- `msg_19s0t1u2v`: Meeting rescheduling

**Expected Validations:**

```
✓ Message ID matches format msg_XXXXXXXX
✓ Chat ID consistency
✓ Sender information populated
✓ Timestamp in ISO 8601 format
✓ Read/delivered status set correctly
✓ Text content non-empty and realistic
```

---

## Test Scenario 2: Media Message Handling

**Objective:** Verify media attachment parsing and metadata

**Test Data Messages:**

- `msg_4d5e6f7g`: Image (2MB, JPEG)
- `msg_5e6f7g8h`: Video (15MB, MP4, 3min duration)
- `msg_6f7g8h9i`: Audio (1MB, AAC, 45sec)
- `msg_7g8h9i0j`: Document (5MB, PDF)

**Expected Validations:**

```
✓ Media URL accessible format
✓ File size realistic (2MB-15MB)
✓ MIME types correct (image/jpeg, video/mp4, etc)
✓ Duration present for audio/video
✓ Caption/filename populated
✓ Media metadata doesn't block retrieval
```

---

## Test Scenario 3: Location Sharing

**Objective:** Validate geolocation data parsing

**Test Data Messages:**

- `msg_8h9i0j1k`: Times Square, New York (40.7128, -74.0060)
- `msg_28b9c0d1e`: Santa Monica Beach (34.0522, -118.2437)

**Expected Validations:**

```
✓ Latitude/longitude in valid range
✓ Geolocation name populated
✓ Address string included
✓ Coordinates convert to valid map URL
✓ Location type correctly identified
✓ No missing geolocation fields
```

---

## Test Scenario 4: Contact Sharing

**Objective:** Verify contact card parsing (vCard-like)

**Test Data Message:**

- `msg_9i0j1k2l`: Michael Johnson contact

**Expected Validations:**

```
✓ Contact name present
✓ Phone number in valid format
✓ Email address valid format
✓ Contact type correctly identified
✓ Can be imported as vCard
✓ No missing required fields
```

---

## Test Scenario 5: Multilingual Support

**Objective:** Ensure Unicode handling across multiple languages

**Test Data Messages:**

- `msg_10j1k2l3m`: Spanish "¿Cómo estás?"
- `msg_11k2l3m4n`: Chinese "你好！最近怎么样？"
- `msg_12l3m4n5o`: French "Bonjour!"
- `msg_47u8v9w0x`: Bengali "আপনি কীভাবে আছেন?"
- `msg_48v9w0x1y`: Tamil "எல்லாம் நன்றாக இருக்கிறது!"

**Expected Validations:**

```
✓ Text renders without encoding errors
✓ Character sets correctly interpreted
✓ RTL languages (if present) handled
✓ Accented characters preserved
✓ Length calculation correct
✓ Search/indexing includes full text
```

---

## Test Scenario 6: Emoji Rendering

**Objective:** Validate emoji support and display

**Test Data Messages:**

- `msg_1a2b3c4d`: Simple emoji "😊"
- `msg_13m4n5o6p`: Emoji sequences "😂😂😂 🤣😆 💯"
- `msg_14n5o6p7q`: Multi-emoji "🚀 🎯 💪 🔥✨ 💜"
- `msg_50x1y2z3a`: Emoji-heavy "😍🌹 🌅✨"

**Expected Validations:**

```
✓ Emoji renders correctly in UI
✓ Skin tone modifiers (if used) preserved
✓ Emoji sequences display properly
✓ No corrupted character displays
✓ Emoji count doesn't overflow
✓ Zero-width joiners handled
```

---

## Test Scenario 7: Reply/Quote Messages

**Objective:** Verify message threading and reply context

**Test Data Messages:**

- `msg_3c4d5e6f`: Reply to msg_2b3c4d5e with context
- `msg_17q8r9s0t`: Reply to msg_16p7q8r9s with @mention

**Expected Validations:**

```
✓ reply_to structure populated
✓ Referenced message ID exists
✓ Quote text matches original
✓ Sender of quoted message identified
✓ Threading chain reconstructable
✓ No circular reply references
```

---

## Test Scenario 8: Group Messages & Mentions

**Objective:** Validate group chat structures and @mentions

**Test Data Messages:**

- `msg_16p7q8r9s`: Group mention "@John Smith"
- `msg_17q8r9s0t`: Multiple @mentions
- `msg_44r5s6t7u`: Bulk mention "@all"

**Expected Validations:**

```
✓ Mentions array populated correctly
✓ User IDs resolve to display names
✓ @mention format preserved
✓ Bulk mentions (e.g., @all) handled
✓ Mentioned users notified
✓ No duplicate mentions
```

---

## Test Scenario 9: Forwarded Messages

**Objective:** Verify forwarded message metadata

**Test Data Messages:**

- `msg_15o6p7q8r`: Forwarded from Michael Chen
- `msg_36j7k8l9m`: Forwarded from Management

**Expected Validations:**

```
✓ forwarded flag set to true
✓ forward_from.sender_name populated
✓ forward_from.timestamp included
✓ Original message context preserved
✓ Forward chain traceable
✓ No recursive forwarding issues
```

---

## Test Scenario 10: Message Status Lifecycle

**Objective:** Verify message state transitions

**Test Data States:**

- **Read:** `status: "read"`, `read: true`, `delivered: true`
- **Pending:** `status: "pending"`, `read: false`, `delivered: true`
- **Sent:** `status: "sent"`, `read: false`, `delivered: true`

**Expected Validations:**

```
✓ Status values valid (read, pending, sent)
✓ Read/delivered flags logically consistent
✓ Old messages have read: true
✓ New messages have read: false or pending
✓ State transitions respected
✓ Timestamp correlates with status
```

---

## Test Scenario 11: Chat Isolation

**Objective:** Ensure messages stay within their chats

**Test Data Chats:**

- `wa_chat_8f7a2b3c4d5e`: 20+ messages
- `wa_chat_9g0h1i2j3k4l`: 5+ messages
- `wa_chat_group_1a2b3c`: 8+ messages
- 5 more unique chat IDs

**Expected Validations:**

```
✓ Each message's chat_id matches chat query
✓ No message leakage between chats
✓ Chat count matches distinct chat_ids
✓ User can't see messages from other chats
✓ Pagination respects chat boundaries
```

---

## Test Scenario 12: Timestamp Patterns

**Objective:** Validate timestamp consistency and format

**Test Data Range:**

- Earliest: March 4, 2026 (17:30 UTC)
- Latest: March 5, 2026 (18:45 UTC)
- Format: ISO 8601 with milliseconds

**Expected Validations:**

```
✓ All timestamps ISO 8601 format
✓ All include milliseconds (.000Z)
✓ All include timezone (Z for UTC)
✓ Timestamps logically ordered within chat
✓ No future timestamps
✓ No timestamps in distant past
✓ Conversion to local time works
```

---

## Test Scenario 13: Large Dataset Pagination

**Objective:** Verify pagination works with 50 records

**Test Setup:**

- Query `limit: "50"`
- Retrieve first batch
- Verify all 50 returned

**Expected Validations:**

```
✓ All 50 messages returned
✓ Messages ordered by timestamp
✓ No duplicates in result
✓ Total count accurate
✓ Offset/limit parameters work
✓ No messages missed or repeated
```

---

## Test Scenario 14: Realistic Content Patterns

**Objective:** Validate content matches real-world usage

**Test Categories:**

**Professional (10+ messages):**

```
✓ Code review references
✓ Deployment notifications
✓ Meeting schedules
✓ Business metrics
```

**Casual (8+ messages):**

```
✓ Greeting patterns
✓ Rescheduling requests
✓ Apologies and responses
✓ Birthday wishes
```

**Transactional (5+ messages):**

```
✓ Invoice numbers
✓ Appointment times
✓ Payment confirmations
✓ Status updates
```

---

## Test Scenario 15: Data Completeness

**Objective:** Ensure all required fields present

**Required Fields Per Message Type:**

**All Messages:**

- ✓ id, chat_id, sender_id, sender_name
- ✓ timestamp, type, read, delivered, status

**Media Messages (image, video, audio, document):**

- ✓ media.url, media.mimetype
- ✓ media.size (if provided)
- ✓ media.duration (for audio/video)

**Location Messages:**

- ✓ location.latitude, location.longitude
- ✓ location.name, location.address

**Contact Messages:**

- ✓ contact.name, contact.phone_number

**Group Messages:**

- ✓ mentions[] array populated

**Expected Validations:**

```
✓ No null/undefined required fields
✓ All expected fields present
✓ No extra invalid fields
✓ Data types match spec (string, bool, int)
```

---

## Performance Test Scenarios

### Scenario A: Parsing Performance

```
Task: Parse all 50 messages
Target: < 100ms
Measure: JSON parse time
```

### Scenario B: Unicode Processing

```
Task: Index multilingual content
Target: < 50ms
Measure: Full-text search on all text
```

### Scenario C: Media Metadata

```
Task: Extract all media URLs
Target: < 20ms
Measure: Filter and collect media
```

---

## Automated Test Template

```python
def test_whatsapp_synthetic_data():
    data = load_jsonl('whatsapp_synthetic_data.jsonl')

    # Test 1: Valid JSON
    assert isinstance(data, dict)
    assert 'input' in data
    assert 'output' in data

    # Test 2: Message count
    messages = data['output']['messages']
    assert len(messages) == 50

    # Test 3: Required fields
    for msg in messages:
        required = ['id', 'chat_id', 'sender_id', 'sender_name',
                   'timestamp', 'type', 'read', 'delivered', 'status']
        for field in required:
            assert field in msg, f"Missing {field}"

    # Test 4: Timestamp format
    for msg in messages:
        assert msg['timestamp'].endswith('Z')
        assert 'T' in msg['timestamp']

    # Test 5: Message type validation
    valid_types = {'text', 'image', 'video', 'audio',
                   'document', 'location', 'contact'}
    for msg in messages:
        assert msg['type'] in valid_types

    # Test 6: Media validation
    for msg in messages:
        if msg['type'] in ['image', 'video', 'audio', 'document']:
            assert 'media' in msg
            assert 'url' in msg['media']
            assert 'mimetype' in msg['media']

    print("✅ All tests passed!")
```

---

## Deployment Checklist

- [ ] JSON structure validates
- [ ] All 50 messages parse correctly
- [ ] Emoji renders without corruption
- [ ] Multilingual text searchable
- [ ] Media URLs properly formatted
- [ ] Timestamp conversions work
- [ ] Reply chains reconstruct
- [ ] Group mentions parse
- [ ] Forwarded messages identified
- [ ] Chat isolation maintained
- [ ] Performance meets targets
- [ ] Ready for QA testing
