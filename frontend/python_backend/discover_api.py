#!/usr/bin/env python3
"""
Test script to discover mAIstro Service API endpoints
"""
import requests
import json
import time

print("=" * 80)
print("Testing mAIstro Service API at http://localhost:5000")
print("=" * 80)

# Test 1: Check if service is alive
print("\n1. Testing service health...")
try:
    response = requests.get("http://localhost:5000", timeout=5)
    print(f"   Status: {response.status_code}")
    print(f"   Response: {response.text[:300]}")
except Exception as e:
    print(f"   Error: {e}")

# Test 2: Check /docs endpoint
print("\n2. Testing /docs endpoint...")
try:
    response = requests.get("http://localhost:5000/docs", timeout=5)
    print(f"   Status: {response.status_code}")
    if response.status_code == 200:
        print("   ✓ API documentation available at http://localhost:5000/docs")
except Exception as e:
    print(f"   Error: {e}")

# Test 3: Try common API endpoints
print("\n3. Testing common API endpoints...")
endpoints = [
    "/api/execute",
    "/api/analyze",
    "/execute",
    "/analyze",
    "/api/submit",
    "/submit",
    "/process",
]

for endpoint in endpoints:
    try:
        response = requests.get(f"http://localhost:5000{endpoint}", timeout=2)
        print(f"   GET {endpoint}: {response.status_code}")
    except:
        pass

# Test 4: Try POST with a test prompt
print("\n4. Testing POST endpoints with sample prompt...")
test_prompt = "Extract radiomics features"

post_endpoints = [
    "/api/execute",
    "/api/analyze",
    "/execute",
    "/analyze",
    "/process",
]

for endpoint in post_endpoints:
    try:
        payload = {"prompt": test_prompt}
        response = requests.post(
            f"http://localhost:5000{endpoint}",
            json=payload,
            timeout=3
        )
        print(f"   POST {endpoint}: {response.status_code}")
        if response.status_code in [200, 202, 201]:
            print(f"      Response: {response.text[:150]}")
            break
    except Exception as e:
        pass

print("\n" + "=" * 80)
print("Discovery complete!")
print("=" * 80)
