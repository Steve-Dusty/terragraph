import requests

BASE_URL = "http://localhost:3000"
TIMEOUT = 30

def test_post_api_tts_with_empty_text():
    tts_url = f"{BASE_URL}/api/tts"
    ai_url = f"{BASE_URL}/api/ai"

    empty_text_payload = {"text": ""}
    try:
        # POST /api/tts with empty text
        tts_response = requests.post(tts_url, json=empty_text_payload, timeout=TIMEOUT)
        assert tts_response.status_code == 400, f"Expected status 400, got {tts_response.status_code}"
        error_json = tts_response.json()
        assert "error" in error_json and isinstance(error_json["error"], str) and error_json["error"], "Expected error message in 400 response"

        # POST /api/ai fallback after TTS failure
        ai_payload = {
            "systemPrompt": "fallback",
            "userMessage": "TTS failed due to empty text",
            "maxTokens": 50,
            "temperature": 0.5,
            "tools": [],
            "action": "analyze"
        }
        ai_response = requests.post(ai_url, json=ai_payload, timeout=TIMEOUT)
        assert ai_response.status_code == 200, f"Expected status 200 for fallback AI response, got {ai_response.status_code}"
        ai_json = ai_response.json()
        assert isinstance(ai_json, dict), "Expected AI response JSON object"
        assert "content" in ai_json and isinstance(ai_json["content"], str) and ai_json["content"].strip(), "Expected non-empty content string in fallback AI response"
    except requests.RequestException as e:
        assert False, f"Request failed: {e}"

test_post_api_tts_with_empty_text()
