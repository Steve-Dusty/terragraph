import requests

def test_post_api_generate_posters_with_valid_topic():
    base_url = "http://localhost:3000"
    endpoint = "/api/generate-posters"
    url = base_url + endpoint
    headers = {
        "Content-Type": "application/json"
    }
    payload = {
        "topic": "ocean plastic"
    }

    try:
        response = requests.post(url, json=payload, headers=headers, timeout=30)
        assert response.status_code == 200, f"Expected status 200 but got {response.status_code}"
        data = response.json()
        assert "posters" in data, "Response JSON does not contain 'posters'"
        posters = data["posters"]
        assert isinstance(posters, list), "'posters' is not a list"
        assert len(posters) > 0, "'posters' list is empty"
        for poster in posters:
            assert isinstance(poster, dict), "Each poster entry should be a dictionary"
            assert "url" in poster, "Poster dictionary missing 'url' key"
            assert isinstance(poster["url"], str), "'url' in poster should be a string"
            assert poster["url"], "'url' in poster should not be empty"
    except requests.RequestException as e:
        assert False, f"Request to {url} failed: {e}"

test_post_api_generate_posters_with_valid_topic()
