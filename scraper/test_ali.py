import cloudscraper, re, json

s = cloudscraper.create_scraper()
r = s.get("https://www.aliexpress.com/wholesale?SearchText=camera+bag+insert", timeout=15)
print("Status:", r.status_code)
print("Length:", len(r.text))

# Find alicdn images
m1 = re.findall(r'https://[a-z0-9]+\.alicdn\.com/[^"\']+\.jpg', r.text)
print("alicdn images:", len(m1))

# Find ae-pic images
m2 = re.findall(r'https://ae-pic[^"\']+\.jpg', r.text)
print("ae-pic images:", len(m2))

# Find any image URLs
m3 = re.findall(r'https://[^"\']+\.(?:jpg|jpeg|png)', r.text)
print("All image URLs:", len(m3))

all_urls = list(dict.fromkeys(m1 + m2 + m3))
print("Total unique:", len(all_urls))
for u in all_urls[:10]:
    print("  ", u[:120])

# Also check if there's JSON data
json_matches = re.findall(r'"img"\s*:\s*"(https://[^"]+)"', r.text)
print("JSON img fields:", len(json_matches))
for u in json_matches[:5]:
    print("  ", u[:120])
