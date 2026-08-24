"""
Fix broken/small product images.
Re-download from Bing Image Search for products with missing or tiny images.
"""
import json
import os
import time
import re
import cloudscraper
from bs4 import BeautifulSoup
from urllib.parse import quote

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMAGES_DIR = os.path.join(BASE_DIR, "images", "products")
DATA_DIR = os.path.join(BASE_DIR, "data")

scraper = cloudscraper.create_scraper(
    browser={'browser': 'chrome', 'platform': 'windows', 'mobile': False},
    delay=3
)

SEARCH_TERMS = {
    "camera-bag-insert": ["camera bag insert dividers", "padded camera bag insert", "camera backpack insert", "camera cube organizer"],
    "memory-card-holder": ["SD card holder case", "memory card storage case", "aluminum SD card holder", "memory card wallet"],
    "battery-organizer": ["camera battery storage case", "battery organizer pouch", "camera battery holder", "battery pack organizer"],
    "background-tools": ["photo backdrop stand kit", "muslin backdrop photography", "studio background system", "collapsible reflector disc"],
    "display-accessories": ["acrylic photo frame display", "photo easel wood stand", "gallery wall frame set", "floating shelf photo display"],
    "camera-strap": ["leather camera strap", "camera neck strap padded", "camera wrist strap paracord", "camera sling strap crossbody"],
    "lens-pouch": ["camera lens pouch neoprene", "padded lens case", "telephoto lens pouch", "lens wrap protective"],
}

def scrape_bing_images(query, max_images=15):
    url = "https://www.bing.com/images/search?q=" + quote(query) + "&form=HDRSC2&first=1"
    image_urls = []
    try:
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9",
        }
        resp = scraper.get(url, headers=headers, timeout=15)
        if resp.status_code != 200:
            return []
        soup = BeautifulSoup(resp.text, "html.parser")
        for a_tag in soup.find_all("a", class_="iusc"):
            m_attr = a_tag.get("m", "")
            if m_attr:
                try:
                    m_data = json.loads(m_attr)
                    murl = m_data.get("murl", "")
                    if murl and murl not in image_urls:
                        image_urls.append(murl)
                except:
                    pass
            if len(image_urls) >= max_images:
                break
        if len(image_urls) < max_images:
            murl_matches = re.findall(r'"murl"\s*:\s*"(https?://[^"]+)"', resp.text)
            for m in murl_matches:
                if m not in image_urls:
                    image_urls.append(m)
                if len(image_urls) >= max_images:
                    break
    except Exception as e:
        print("  Bing error: " + str(e))
    return image_urls[:max_images]

def download_image(url, save_path):
    try:
        headers = {"User-Agent": "Mozilla/5.0", "Referer": "https://www.bing.com/"}
        resp = scraper.get(url, headers=headers, timeout=15, stream=True)
        if resp.status_code == 200:
            ct = resp.headers.get("content-type", "")
            if "image" in ct or len(resp.content) > 5000:
                with open(save_path, "wb") as f:
                    f.write(resp.content)
                return True
    except:
        pass
    return False

def main():
    print("=" * 60)
    print("Fix Broken/Small Product Images")
    print("=" * 60)
    
    with open(os.path.join(DATA_DIR, "products.json"), "r", encoding="utf-8") as f:
        products = json.load(f)
    
    # Find products with bad images
    bad_products = []
    for p in products:
        for img_idx, img_path in enumerate(p["images"]):
            if not img_path:
                bad_products.append((p, img_idx, "empty path"))
                continue
            full_path = os.path.join(BASE_DIR, img_path.replace("/", os.sep))
            if not os.path.exists(full_path):
                bad_products.append((p, img_idx, "file missing"))
            elif os.path.getsize(full_path) < 10000:
                bad_products.append((p, img_idx, "too small: " + str(os.path.getsize(full_path)) + "b"))
    
    print("Found " + str(len(bad_products)) + " bad images out of " + str(sum(len(p["images"]) for p in products)) + " total")
    for p, idx, reason in bad_products:
        print("  " + p["id"] + " img" + str(idx) + " - " + reason + " - " + p["name"][:40])
    
    if not bad_products:
        print("All images look good!")
        return
    
    # Collect fresh URLs per subcategory
    subcats_to_fix = set()
    for p, idx, reason in bad_products:
        subcats_to_fix.add(p["subcategory"])
    
    subcat_urls = {}
    for subcat in subcats_to_fix:
        keywords = SEARCH_TERMS.get(subcat, ["photography accessory"])
        all_urls = []
        for kw in keywords:
            print("\nSearching Bing: " + kw)
            urls = scrape_bing_images(kw, 15)
            print("  Got " + str(len(urls)) + " URLs")
            all_urls.extend(urls)
            time.sleep(0.5)
            if len(all_urls) >= 30:
                break
        subcat_urls[subcat] = list(dict.fromkeys(all_urls))
        print("Total for " + subcat + ": " + str(len(subcat_urls[subcat])))
    
    # Track which URLs we've used per subcategory
    subcat_url_idx = {k: 0 for k in subcat_urls.keys()}
    
    # Re-download bad images
    print("\n" + "=" * 60)
    print("Re-downloading bad images...")
    print("=" * 60)
    
    fixed = 0
    for p, img_idx, reason in bad_products:
        subcat = p["subcategory"]
        available = subcat_urls.get(subcat, [])
        url_counter = subcat_url_idx.get(subcat, 0)
        
        img_name = p["id"] + "_" + str(img_idx) + ".jpg"
        img_full_path = os.path.join(IMAGES_DIR, subcat, img_name)
        os.makedirs(os.path.dirname(img_full_path), exist_ok=True)
        
        # Try multiple URLs until one works
        success = False
        for attempt in range(5):
            if url_counter + attempt < len(available):
                url = available[url_counter + attempt]
                if download_image(url, img_full_path):
                    sz = os.path.getsize(img_full_path)
                    if sz > 10000:
                        print("  FIXED " + p["id"] + " img" + str(img_idx) + " (" + str(sz) + "b)")
                        fixed += 1
                        subcat_url_idx[subcat] = url_counter + attempt + 1
                        success = True
                        break
            time.sleep(0.2)
        
        if not success:
            print("  STILL BROKEN " + p["id"] + " img" + str(img_idx) + " - no working URL found")
        
        time.sleep(0.3)
    
    print("\n" + "=" * 60)
    print("Fixed " + str(fixed) + " out of " + str(len(bad_products)) + " bad images")
    print("=" * 60)
    
    # Verify
    still_bad = 0
    for p in products:
        for img_path in p["images"]:
            if not img_path:
                still_bad += 1
                continue
            full_path = os.path.join(BASE_DIR, img_path.replace("/", os.sep))
            if not os.path.exists(full_path) or os.path.getsize(full_path) < 10000:
                still_bad += 1
    print("Remaining bad images: " + str(still_bad))

if __name__ == "__main__":
    main()
