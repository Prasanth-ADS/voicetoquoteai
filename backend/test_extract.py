import urllib.request
import json
import os

url = "http://127.0.0.1:8000/extract-details"
transcript = "I am looking for a website design for my coffee shop, Brew & Byte. We need a landing page, a menu page, and a contact form. The budget is around $2000 USD. We can pay 50% upfront. Ideally delivered in 2 weeks."

data = json.dumps({"transcript": transcript}).encode('utf-8')
req = urllib.request.Request(url, data=data, headers={'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0'})

print(f"Testing {url} with transcript: {transcript[:50]}...")

try:
    with urllib.request.urlopen(req) as response:
        print(f"Status Code: {response.status}")
        print("Response JSON:")
        print(json.dumps(json.loads(response.read().decode()), indent=2))
except urllib.error.HTTPError as e:
    print(f"HTTP Error: {e.code}")
    print(e.read().decode())
except Exception as e:
    print(f"Error: {e}")
