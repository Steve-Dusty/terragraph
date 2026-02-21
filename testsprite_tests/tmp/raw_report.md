
# TestSprite AI Testing Report(MCP)

---

## 1️⃣ Document Metadata
- **Project Name:** deep-environment
- **Date:** 2026-02-20
- **Prepared by:** TestSprite AI Team

---

## 2️⃣ Requirement Validation Summary

#### Test TC001 post api ai with valid request
- **Test Code:** [TC001_post_api_ai_with_valid_request.py](./TC001_post_api_ai_with_valid_request.py)
- **Test Error:** Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 36, in <module>
  File "<string>", line 31, in test_post_api_ai_with_valid_request
AssertionError: Missing or invalid 'toolCalls'

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/ddad509e-4956-42a5-9c44-d6936bc70d0a/c80c4c9f-29cf-407c-90b5-7a0379cefdea
- **Status:** ❌ Failed
- **Analysis / Findings:** {{TODO:AI_ANALYSIS}}.
---

#### Test TC002 post api ai with malformed request
- **Test Code:** [TC002_post_api_ai_with_malformed_request.py](./TC002_post_api_ai_with_malformed_request.py)
- **Test Error:** Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 63, in <module>
  File "<string>", line 61, in test_post_api_ai_with_malformed_request
AssertionError: Failed /api/ai call with status 500 not found in observability recentCalls

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/ddad509e-4956-42a5-9c44-d6936bc70d0a/3145b735-ed2e-4ff8-832a-b29afa822124
- **Status:** ❌ Failed
- **Analysis / Findings:** {{TODO:AI_ANALYSIS}}.
---

#### Test TC003 post api tts with valid text
- **Test Code:** [TC003_post_api_tts_with_valid_text.py](./TC003_post_api_tts_with_valid_text.py)
- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/ddad509e-4956-42a5-9c44-d6936bc70d0a/520aed52-a4d3-40c6-94ba-0496b7373587
- **Status:** ✅ Passed
- **Analysis / Findings:** {{TODO:AI_ANALYSIS}}.
---

#### Test TC004 post api tts with empty text
- **Test Code:** [TC004_post_api_tts_with_empty_text.py](./TC004_post_api_tts_with_empty_text.py)
- **Test Error:** Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 35, in <module>
  File "<string>", line 31, in test_post_api_tts_with_empty_text
AssertionError: Expected non-empty content string in fallback AI response

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/ddad509e-4956-42a5-9c44-d6936bc70d0a/a17609e6-461e-41e8-81ba-59f748f9b4ab
- **Status:** ❌ Failed
- **Analysis / Findings:** {{TODO:AI_ANALYSIS}}.
---

#### Test TC005 post api narrate with valid type and pin
- **Test Code:** [TC005_post_api_narrate_with_valid_type_and_pin.py](./TC005_post_api_narrate_with_valid_type_and_pin.py)
- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/ddad509e-4956-42a5-9c44-d6936bc70d0a/db1a80cc-ee70-4427-a6dd-1f7c48645521
- **Status:** ✅ Passed
- **Analysis / Findings:** {{TODO:AI_ANALYSIS}}.
---

#### Test TC006 post api narrate with invalid type
- **Test Code:** [TC006_post_api_narrate_with_invalid_type.py](./TC006_post_api_narrate_with_invalid_type.py)
- **Test Error:** Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 53, in <module>
  File "<string>", line 47, in test_post_api_narrate_with_invalid_type
AssertionError: No observability recentCalls entry found for /api/narrate with 400 error

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/ddad509e-4956-42a5-9c44-d6936bc70d0a/4835c66b-8fa2-40ff-ae93-6929e07b86ad
- **Status:** ❌ Failed
- **Analysis / Findings:** {{TODO:AI_ANALYSIS}}.
---

#### Test TC007 post api generate posters with valid topic
- **Test Code:** [TC007_post_api_generate_posters_with_valid_topic.py](./TC007_post_api_generate_posters_with_valid_topic.py)
- **Test Error:** Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 30, in <module>
  File "<string>", line 24, in test_post_api_generate_posters_with_valid_topic
AssertionError: Poster dictionary missing 'url' key

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/ddad509e-4956-42a5-9c44-d6936bc70d0a/c66a6173-c8af-4cb1-8210-6756048d72b0
- **Status:** ❌ Failed
- **Analysis / Findings:** {{TODO:AI_ANALYSIS}}.
---

#### Test TC008 post api generate posters with empty body
- **Test Code:** [TC008_post_api_generate_posters_with_empty_body.py](./TC008_post_api_generate_posters_with_empty_body.py)
- **Test Error:** Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 48, in <module>
  File "<string>", line 43, in test_post_api_generate_posters_empty_body
AssertionError: Failed /api/generate-posters call not found in observability recentCalls

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/ddad509e-4956-42a5-9c44-d6936bc70d0a/9ad2775a-58c4-4e1c-863c-c3a91d52f619
- **Status:** ❌ Failed
- **Analysis / Findings:** {{TODO:AI_ANALYSIS}}.
---

#### Test TC009 post api generate pdf with valid location report
- **Test Code:** [TC009_post_api_generate_pdf_with_valid_location_report.py](./TC009_post_api_generate_pdf_with_valid_location_report.py)
- **Test Error:** Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 25, in <module>
  File "<string>", line 16, in test_post_api_generate_pdf_with_valid_location_report
AssertionError: Expected status code 200 but got 404

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/ddad509e-4956-42a5-9c44-d6936bc70d0a/4fbaf1cd-4033-426d-b403-95077027b8a8
- **Status:** ❌ Failed
- **Analysis / Findings:** {{TODO:AI_ANALYSIS}}.
---

#### Test TC010 post api generate pdf with unknown location
- **Test Code:** [TC010_post_api_generate_pdf_with_unknown_location.py](./TC010_post_api_generate_pdf_with_unknown_location.py)
- **Test Error:** Traceback (most recent call last):
  File "/var/task/handler.py", line 258, in run_with_retry
    exec(code, exec_env)
  File "<string>", line 60, in <module>
  File "<string>", line 31, in test_post_api_generate_pdf_with_unknown_location
AssertionError: Error message should mention missing locationGraphs data

- **Test Visualization and Result:** https://www.testsprite.com/dashboard/mcp/tests/ddad509e-4956-42a5-9c44-d6936bc70d0a/81e87c17-28d5-4dab-a24b-88bc76c413f6
- **Status:** ❌ Failed
- **Analysis / Findings:** {{TODO:AI_ANALYSIS}}.
---


## 3️⃣ Coverage & Matching Metrics

- **20.00** of tests passed

| Requirement        | Total Tests | ✅ Passed | ❌ Failed  |
|--------------------|-------------|-----------|------------|
| ...                | ...         | ...       | ...        |
---


## 4️⃣ Key Gaps / Risks
{AI_GNERATED_KET_GAPS_AND_RISKS}
---