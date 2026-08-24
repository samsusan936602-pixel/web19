"""Re-download small/broken product images from Bing Image Search."""
import json, os, time, re, cloudscraper
from bs4 import BeautifulSoup
from urllib.parse import quote

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMAGES_DIR = os.path.join(BASE_DIR, "images", "products")
DATA_DIR = os.path.join(BASE_DIR, "data")

scr = cloudscraper.create_scraper(browser={'browser': 'chrome', 'platform': 'windows', 'mobile': False}, delay=3)

SEARCH_TERMS = {
    "camera-bag-insert": ["camera bag insert", "padded camera insert", "camera cube organizer", "camera bag dividers"],
    "memory-card-holder": ["SD card holder", "memory card case", "aluminum card holder", "memory card wallet"],
    "battery-organizer": ["camera battery case", "battery organizer", "battery holder", "battery storage"],
    "background-tools": ["photo backdrop stand", "muslin backdrop", "studio background", "reflector disc"],
    "display-accessories": ["acrylic photo frame", "photo easel stand", "gallery frame set", "floating shelf"],
    "camera-strap": ["leather camera strap", "camera neck strap", "camera wrist strap", "camera sling strap"],
    "lens-pouch": ["camera lens pouch", "padded lens case", "telephoto lens pouch", "lens wrap"],
}

def bing_images(query, max_imgs=15):
    url = "https://www.bing.com/images/search?q=" + quote(query) + "&form=HDRSC2&first=1"
    urls = []
    try:
        r = scr.get(url, headers={"User-Agent": "Mozilla/5.0", "Accept-Language": "en-US,en;q=0.9"}, timeout=15)
        if r.status_code != 200:
            return []
        soup = BeautifulSoup(r.text, "html.parser")
        for a in soup.find_all("a", class_="iusc"):
            m = a.get("m", "")
            if m:
                try:
                    d = json.loads(m)
                    u = d.get("murl", "")
                    if u and u not in urls:
                        urls.append(u)
                except:
                    pass
            if len(urls) >= max_imgs:
                break
        if len(urls) < max_imgs:
            for mm in re.findall(r'"murl"\s*:\s*"(https?://[^"]+)"', r.text):
                if mm not in urls:
                    urls.append(mm)
                if len(urls) >= max_imgs:
                    break
    except Exception as e:
        print("  Bing error:", e)
    return urls[:max_imgs]

def dl(url, path):
    try:
        r = scr.get(url, headers={"User-Agent": "Mozilla/5.0", "Referer": "https://www.bing.com/"}, timeout=15, stream=True)
        if r.status_code == 200 and (len(r.content) > 8000):
            with open(path, "wb") as f:
                f.write(r.content)
            return True
    except:
        pass
    return False

def main():
    print("=" * 60)
    print("Fix Small/Broken Images (<50KB)")
    print("=" * 60)
    with open(os.path.join(DATA_DIR, "products.json"), "r", encoding="utf-8") as f:
        products = json.load(f)
    bad = []
    for p in products:
        for i, img in enumerate(p["images"]):
            if not img:
                bad.append((p, i))
                continue
            fp = os.path.join(BASE_DIR, img.replace("/", os.sep))
            if not os.path.exists(fp) or os.path.getsize(fp) < 50000:
                bad.append((p, i))
    print("Found " + str(len(bad)) + " bad images to fix")
    subcats_needed = set(p["subcategory"] for p, _ in bad)
    subcat_urls = {}
    for sc in subcats_needed:
        kws = SEARCH_TERMS.get(sc, ["photography accessory"])
        all_u = []
        for kw in kws:
            print("\nBing: " + kw)
            u = bing_images(kw, 15)
            print("  Got " + str(len(u)))
            all_u.extend(u)
            time.sleep(0.5)
            if len(all_u) >= 30:
                break
        subcat_urls[sc] = list(dict.fromkeys(all_u))
        print("Total for " + sc + ": " + str(len(subcat_urls[sc])))
    print("\n" + "=" * 60)
    print("Re-downloading...")
    sc_idx = {k: 0 for k in subcat_urls}
    fixed = 0
    for p, i in bad:
        sc = p["subcategory"]
        avail = subcat_urls.get(sc, [])
        ci = sc_idx.get(sc, 0)
        fp = os.path.join(IMAGES_DIR, sc, p["id"] + "_" + str(i) + ".jpg")
        os.makedirs(os.path.dirname(fp), exist_ok=True)
        ok = False
        for att in range(8):
            if ci + att < len(avail):
                if dl(avail[ci + att], fp):
                    sz = os.path.getsize(fp)
                    if sz >= 50000:
                        print("  FIXED " + p["id"] + " img" + str(i) + " (" + str(sz) + "b)")
                        fixed += 1
                        sc_idx[sc] = ci + att + 1
                        ok = True
                        break
            time.sleep(0.2)
        if not ok:
            print("  FAILED " + p["id"] + " img" + str(i))
        time.sleep(0.3)
    print("\n" + "=" * 60)
    print("Fixed: " + str(fixed) + "/" + str(len(bad)))
    still = 0
    for p in products:
        for img in p["images"]:
            if not img:
                still += 1
                continue
            fp = os.path.join(BASE_DIR, img.replace("/", os.sep))
            if not os.path.exists(fp) or os.path.getsize(fp) < 50000:
                still += 1
    print("Remaining bad: " + str(still))

if __name__ == "__main__":
    main()
