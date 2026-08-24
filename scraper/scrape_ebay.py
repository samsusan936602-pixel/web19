"""
LensVault Scraper v7 - eBay Product Image Scraper
eBay has less aggressive anti-bot protection than Amazon.
Scrapes real product photos from eBay search results.
"""

import json
import os
import time
import random
import re
import cloudscraper
from bs4 import BeautifulSoup

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMAGES_DIR = os.path.join(BASE_DIR, "images", "products")
DATA_DIR = os.path.join(BASE_DIR, "data")

scraper = cloudscraper.create_scraper(
    browser={'browser': 'chrome', 'platform': 'windows', 'mobile': False},
    delay=5
)

SEARCH_TERMS = {
    "camera-bag-insert": ["camera bag insert", "camera bag dividers", "camera backpack insert", "padded camera insert"],
    "memory-card-holder": ["SD card holder case", "memory card case", "SD card storage", "memory card organizer"],
    "battery-organizer": ["camera battery case", "battery organizer", "battery storage case", "camera battery holder"],
    "background-tools": ["photography backdrop stand", "photo studio background", "muslin backdrop", "photo background system"],
    "display-accessories": ["photo frame stand", "picture display easel", "acrylic photo block", "gallery photo frame"],
    "camera-strap": ["camera strap leather", "camera neck strap", "camera wrist strap", "camera sling strap"],
    "lens-pouch": ["camera lens pouch", "lens case padded", "lens bag camera", "telephoto lens case"],
}

def scrape_ebay_search(query, max_images=20):
    """Scrape eBay search results for product image URLs."""
    url = "https://www.ebay.com/sch/i.html?_nkw=" + query.replace(" ", "+") + "&_sop=15"
    image_urls = []
    
    try:
        resp = scraper.get(url, timeout=20)
        if resp.status_code != 200:
            print("    eBay returned status " + str(resp.status_code))
            return []
        
        soup = BeautifulSoup(resp.text, "html.parser")
        
        # eBay stores image URLs in img tags within li.s-item
        items = soup.find_all("li", class_="s-item")
        for item in items:
            img = item.find("img")
            if img:
                src = img.get("src") or img.get("data-src") or ""
                # eBay uses i.ebayimg.com CDN
                if "ebayimg.com" in src and src not in image_urls:
                    # Upgrade to larger image
                    hi = re.sub(r'/s-l\d+\.', '/s-l1000.', src)
                    image_urls.append(hi)
            
            if len(image_urls) >= max_images:
                break
        
        # Method 2: Search in page source for eBay image URLs
        if len(image_urls) < max_images:
            matches = re.findall(r'https://i\.ebayimg\.com/[^"\'\\]+\.(?:jpg|jpeg|png)', resp.text)
            for m in matches:
                hi = re.sub(r'/s-l\d+\.', '/s-l1000.', m)
                if hi not in image_urls:
                    image_urls.append(hi)
                if len(image_urls) >= max_images:
                    break
                    
    except Exception as e:
        print("    eBay scrape error: " + str(e))
    
    return image_urls[:max_images]

def scrape_bh_search(query, max_images=20):
    """Scrape B&H Photo search results."""
    url = "https://www.bhphotovideo.com/c/search?Ntt=" + query.replace(" ", "+") + "&N=0"
    image_urls = []
    
    try:
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        }
        resp = scraper.get(url, headers=headers, timeout=20)
        if resp.status_code == 200:
            soup = BeautifulSoup(resp.text, "html.parser")
            # B&H product images
            for img in soup.find_all("img"):
                src = img.get("src") or img.get("data-src") or ""
                if "bhphoto.com" in src and "product" in src.lower():
                    # Get full size
                    hi = re.sub(r'_\d+x\d+', '_1000x1000', src)
                    if hi not in image_urls:
                        image_urls.append(hi)
                if len(image_urls) >= max_images:
                    break
    except Exception as e:
        print("    B&H error: " + str(e))
    
    return image_urls[:max_images]

def download_image(url, save_path):
    """Download image from URL."""
    try:
        resp = scraper.get(url, timeout=15)
        if resp.status_code == 200 and len(resp.content) > 3000:
            with open(save_path, "wb") as f:
                f.write(resp.content)
            return True
    except:
        pass
    return False

PRODUCTS_DEF = [
    {"name": "Adjustable Camera Bag Insert Dividers", "category": "camera-organization", "subcategory": "camera-bag-insert", "price": 29.99, "compareAt": 39.99, "variants": [{"name": "Color", "options": ["Black", "Gray", "Navy"]}, {"name": "Size", "options": ["Small", "Medium", "Large"]}], "specs": [{"label": "Material", "value": "Nylon"}, {"label": "Weight", "value": "180g"}, {"label": "Dimensions", "value": "28x20x14cm"}]},
    {"name": "Padded Camera Insert for Backpacks", "category": "camera-organization", "subcategory": "camera-bag-insert", "price": 34.99, "compareAt": 49.99, "variants": [{"name": "Color", "options": ["Black", "Olive"]}], "specs": [{"label": "Material", "value": "Ripstop Nylon"}, {"label": "Weight", "value": "220g"}]},
    {"name": "Modular Camera Cube Organizer", "category": "camera-organization", "subcategory": "camera-bag-insert", "price": 44.99, "variants": [{"name": "Size", "options": ["Mini", "Pro", "Max"]}], "specs": [{"label": "Material", "value": "Canvas"}, {"label": "Weight", "value": "250g"}]},
    {"name": "Folding Camera Bag Divider Set", "category": "camera-organization", "subcategory": "camera-bag-insert", "price": 19.99, "compareAt": 27.99, "specs": [{"label": "Material", "value": "EVA Foam"}]},
    {"name": "Velcro Camera Insert Partitions", "category": "camera-organization", "subcategory": "camera-bag-insert", "price": 24.99, "variants": [{"name": "Color", "options": ["Black", "Blue"]}], "specs": [{"label": "Material", "value": "Nylon + Velcro"}]},
    {"name": "Soft Padded Lens Compartment Insert", "category": "camera-organization", "subcategory": "camera-bag-insert", "price": 32.99, "compareAt": 42.99, "specs": [{"label": "Material", "value": "Neoprene"}]},
    {"name": "Universal Camera Bag Insert Module", "category": "camera-organization", "subcategory": "camera-bag-insert", "price": 39.99, "variants": [{"name": "Color", "options": ["Black", "Carbon"]}], "specs": [{"label": "Material", "value": "Polyester"}]},
    {"name": "DIY Camera Bag Foam Divider Kit", "category": "camera-organization", "subcategory": "camera-bag-insert", "price": 22.99, "compareAt": 31.99, "specs": [{"label": "Material", "value": "High-Density Foam"}]},
    {"name": "Tactical Camera Insert for Messenger Bags", "category": "camera-organization", "subcategory": "camera-bag-insert", "price": 46.99, "variants": [{"name": "Color", "options": ["Black", "Olive Drab"]}], "specs": [{"label": "Material", "value": "Cordura"}]},
    {"name": "Convertible Camera Insert Tote", "category": "camera-organization", "subcategory": "camera-bag-insert", "price": 52.99, "compareAt": 69.99, "variants": [{"name": "Color", "options": ["Black", "Navy", "Burgundy"]}], "specs": [{"label": "Material", "value": "Canvas + Leather"}]},
    {"name": "Aluminum Memory Card Holder 12-Slot", "category": "camera-organization", "subcategory": "memory-card-holder", "price": 18.99, "compareAt": 24.99, "variants": [{"name": "Color", "options": ["Silver", "Black", "Gold"]}], "specs": [{"label": "Capacity", "value": "12 SD cards"}, {"label": "Material", "value": "Aluminum"}]},
    {"name": "Waterproof SD Card Case 6-Slot", "category": "camera-organization", "subcategory": "memory-card-holder", "price": 12.99, "specs": [{"label": "Capacity", "value": "6 SD + 6 MicroSD"}]},
    {"name": "CFexpress Card Holder Type-B", "category": "camera-organization", "subcategory": "memory-card-holder", "price": 22.99, "compareAt": 29.99, "specs": [{"label": "Capacity", "value": "4 CFexpress"}]},
    {"name": "Leather Memory Card Wallet", "category": "camera-organization", "subcategory": "memory-card-holder", "price": 34.99, "variants": [{"name": "Color", "options": ["Brown", "Black", "Tan"]}], "specs": [{"label": "Material", "value": "Genuine Leather"}]},
    {"name": "Dual SD Card Holder Keychain", "category": "camera-organization", "subcategory": "memory-card-holder", "price": 9.99, "specs": [{"label": "Material", "value": "Silicone"}]},
    {"name": "Stackable Memory Card Organizer Box", "category": "camera-organization", "subcategory": "memory-card-holder", "price": 15.99, "compareAt": 21.99, "specs": [{"label": "Capacity", "value": "8 SD cards"}]},
    {"name": "RFID-Blocking Memory Card Case", "category": "camera-organization", "subcategory": "memory-card-holder", "price": 27.99, "specs": [{"label": "Material", "value": "Aluminum + RFID"}]},
    {"name": "Wooden Memory Card Display Box", "category": "camera-organization", "subcategory": "memory-card-holder", "price": 39.99, "compareAt": 49.99, "variants": [{"name": "Wood", "options": ["Walnut", "Maple", "Cherry"]}], "specs": [{"label": "Capacity", "value": "16 SD cards"}]},
    {"name": "Titanium Memory Card Case 4-Slot", "category": "camera-organization", "subcategory": "memory-card-holder", "price": 31.99, "compareAt": 41.99, "variants": [{"name": "Finish", "options": ["Brushed", "Polished"]}], "specs": [{"label": "Material", "value": "Titanium"}]},
    {"name": "Camera Battery Storage Case NP-FW50", "category": "camera-organization", "subcategory": "battery-organizer", "price": 14.99, "specs": [{"label": "Capacity", "value": "2 batteries"}]},
    {"name": "Multi-Battery Organizer Roll Pouch", "category": "camera-organization", "subcategory": "battery-organizer", "price": 19.99, "compareAt": 26.99, "variants": [{"name": "Color", "options": ["Black", "Green"]}], "specs": [{"label": "Capacity", "value": "6 batteries"}]},
    {"name": "Silicone Battery Sleeve Protector", "category": "camera-organization", "subcategory": "battery-organizer", "price": 8.99, "specs": [{"label": "Material", "value": "Silicone"}]},
    {"name": "Battery + SD Card Combo Organizer", "category": "camera-organization", "subcategory": "battery-organizer", "price": 21.99, "specs": [{"label": "Capacity", "value": "4 batteries + 8 SD"}]},
    {"name": "LP-E6 Battery Holder Duo Pack", "category": "camera-organization", "subcategory": "battery-organizer", "price": 11.99, "specs": [{"label": "Capacity", "value": "2 LP-E6"}]},
    {"name": "Magnetic Battery Strip for Bags", "category": "camera-organization", "subcategory": "battery-organizer", "price": 16.99, "compareAt": 22.99, "specs": [{"label": "Capacity", "value": "5 batteries"}]},
    {"name": "Hard Shell Battery Case Waterproof", "category": "camera-organization", "subcategory": "battery-organizer", "price": 25.99, "compareAt": 33.99, "specs": [{"label": "Rating", "value": "IP67"}]},
    {"name": "USB-C Battery Charging Dock Organizer", "category": "camera-organization", "subcategory": "battery-organizer", "price": 44.99, "compareAt": 59.99, "specs": [{"label": "Charging", "value": "USB-C PD"}]},
    {"name": "Collapsible Background Support System", "category": "photo-studio", "subcategory": "background-tools", "price": 89.99, "compareAt": 129.99, "variants": [{"name": "Size", "options": ["6ft", "8ft", "10ft"]}], "specs": [{"label": "Material", "value": "Aluminum"}]},
    {"name": "Seamless Paper Background Roll 107in", "category": "photo-studio", "subcategory": "background-tools", "price": 34.99, "variants": [{"name": "Color", "options": ["White", "Gray", "Black"]}], "specs": [{"label": "Width", "value": "107 inches"}]},
    {"name": "Muslin Backdrop 10x20ft Cotton", "category": "photo-studio", "subcategory": "background-tools", "price": 59.99, "compareAt": 79.99, "variants": [{"name": "Color", "options": ["Black", "White", "Gray"]}], "specs": [{"label": "Material", "value": "100% Cotton"}]},
    {"name": "Background Clamp Spring Clips 4-Pack", "category": "photo-studio", "subcategory": "background-tools", "price": 12.99, "specs": [{"label": "Material", "value": "Metal + Rubber"}]},
    {"name": "Portable Background Stand Kit", "category": "photo-studio", "subcategory": "background-tools", "price": 69.99, "specs": [{"label": "Max Width", "value": "10ft"}]},
    {"name": "Vinyl Photography Backdrop Marble", "category": "photo-studio", "subcategory": "background-tools", "price": 44.99, "compareAt": 59.99, "variants": [{"name": "Pattern", "options": ["Marble", "Wood", "Concrete"]}], "specs": [{"label": "Material", "value": "Vinyl"}]},
    {"name": "Backdrop Weight Bag Sandbags 2-Pack", "category": "photo-studio", "subcategory": "background-tools", "price": 17.99, "specs": [{"label": "Capacity", "value": "15kg each"}]},
    {"name": "Fabric Backdrop Wrinkle-Free 5x7ft", "category": "photo-studio", "subcategory": "background-tools", "price": 29.99, "variants": [{"name": "Color", "options": ["Cream", "Sage", "Charcoal"]}], "specs": [{"label": "Material", "value": "Polyester"}]},
    {"name": "Crossbar Background Holder 3-Section", "category": "photo-studio", "subcategory": "background-tools", "price": 26.99, "specs": [{"label": "Max Width", "value": "9ft"}]},
    {"name": "Green Screen Chroma Key Kit", "category": "photo-studio", "subcategory": "background-tools", "price": 79.99, "compareAt": 99.99, "specs": [{"label": "Size", "value": "10x12ft"}]},
    {"name": "Retractable Background Roll Up System", "category": "photo-studio", "subcategory": "background-tools", "price": 94.99, "variants": [{"name": "Width", "options": ["8ft", "10ft"]}], "specs": [{"label": "Material", "value": "Aluminum + Fabric"}]},
    {"name": "Seamless Paper Roll Storage Rack", "category": "photo-studio", "subcategory": "background-tools", "price": 109.99, "variants": [{"name": "Capacity", "options": ["4-Roll", "8-Roll"]}], "specs": [{"label": "Material", "value": "Steel"}]},
    {"name": "Collapsible Reflector Disc 5-in-1", "category": "photo-studio", "subcategory": "background-tools", "price": 22.99, "compareAt": 29.99, "variants": [{"name": "Size", "options": ["22in", "32in", "43in"]}], "specs": [{"label": "Material", "value": "Translucent + Reflector"}]},
    {"name": "Acrylic Photo Display Block 5x7", "category": "photo-studio", "subcategory": "display-accessories", "price": 19.99, "specs": [{"label": "Material", "value": "Clear Acrylic"}]},
    {"name": "Magnetic Photo Display Frame A4", "category": "photo-studio", "subcategory": "display-accessories", "price": 24.99, "compareAt": 32.99, "variants": [{"name": "Size", "options": ["A4", "A3", "Letter"]}], "specs": [{"label": "Material", "value": "Acrylic + Magnet"}]},
    {"name": "Floating Wall Shelf for Prints", "category": "photo-studio", "subcategory": "display-accessories", "price": 34.99, "variants": [{"name": "Finish", "options": ["Oak", "Walnut", "Black"]}], "specs": [{"label": "Material", "value": "Wood"}]},
    {"name": "Print Drying Rack 20-Sheet", "category": "photo-studio", "subcategory": "display-accessories", "price": 89.99, "specs": [{"label": "Capacity", "value": "20 sheets"}]},
    {"name": "Photo Easel Stand Wood 8-inch", "category": "photo-studio", "subcategory": "display-accessories", "price": 14.99, "variants": [{"name": "Finish", "options": ["Natural", "Dark", "White"]}], "specs": [{"label": "Material", "value": "Beech Wood"}]},
    {"name": "Gallery Wall Frame Set 5-Piece", "category": "photo-studio", "subcategory": "display-accessories", "price": 54.99, "compareAt": 74.99, "specs": [{"label": "Material", "value": "MDF + Glass"}]},
    {"name": "LED Light Box Photo Display", "category": "photo-studio", "subcategory": "display-accessories", "price": 39.99, "specs": [{"label": "Material", "value": "Acrylic + LED"}]},
    {"name": "Wire Photo Display String Lights", "category": "photo-studio", "subcategory": "display-accessories", "price": 16.99, "specs": [{"label": "Length", "value": "3 meters"}]},
    {"name": "Rotating Photo Display Stand Motorized", "category": "photo-studio", "subcategory": "display-accessories", "price": 49.99, "compareAt": 64.99, "specs": [{"label": "Speed", "value": "Adjustable"}]},
    {"name": "Clip Photo Display Hanging Kit", "category": "photo-studio", "subcategory": "display-accessories", "price": 12.99, "specs": [{"label": "Clips", "value": "30 pieces"}]},
    {"name": "Acrylic Print Block Freestanding 8x10", "category": "photo-studio", "subcategory": "display-accessories", "price": 29.99, "variants": [{"name": "Size", "options": ["5x7", "8x10", "11x14"]}], "specs": [{"label": "Material", "value": "Crystal Acrylic"}]},
    {"name": "Floating Acrylic Frame Magnetic 8x10", "category": "photo-studio", "subcategory": "display-accessories", "price": 27.99, "compareAt": 35.99, "variants": [{"name": "Size", "options": ["5x7", "8x10", "11x14"]}], "specs": [{"label": "Material", "value": "Acrylic + Magnet"}]},
    {"name": "Leather Camera Strap Hand-Stitched", "category": "travel-photography", "subcategory": "camera-strap", "price": 49.99, "compareAt": 69.99, "variants": [{"name": "Color", "options": ["Brown", "Black", "Tan"]}], "specs": [{"label": "Material", "value": "Full-Grain Leather"}, {"label": "Length", "value": "120cm"}]},
    {"name": "Quick Release Camera Strap", "category": "travel-photography", "subcategory": "camera-strap", "price": 29.99, "variants": [{"name": "Color", "options": ["Black", "Olive", "Navy"]}], "specs": [{"label": "Material", "value": "Nylon"}]},
    {"name": "Peak Style Camera Strap Adjustable", "category": "travel-photography", "subcategory": "camera-strap", "price": 34.99, "compareAt": 44.99, "specs": [{"label": "Material", "value": "Seatbelt Webbing"}]},
    {"name": "Wrist Camera Strap Paracord", "category": "travel-photography", "subcategory": "camera-strap", "price": 14.99, "variants": [{"name": "Color", "options": ["Black", "Red", "Blue", "Green"]}], "specs": [{"label": "Material", "value": "Paracord"}]},
    {"name": "Double Camera Harness Strap", "category": "travel-photography", "subcategory": "camera-strap", "price": 59.99, "compareAt": 79.99, "specs": [{"label": "Capacity", "value": "2 cameras"}]},
    {"name": "Vegan Leather Camera Strap Slim", "category": "travel-photography", "subcategory": "camera-strap", "price": 39.99, "variants": [{"name": "Color", "options": ["Cognac", "Black"]}], "specs": [{"label": "Material", "value": "Vegan Leather"}]},
    {"name": "Camera Neck Strap Padded Comfort", "category": "travel-photography", "subcategory": "camera-strap", "price": 24.99, "specs": [{"label": "Material", "value": "Neoprene"}]},
    {"name": "Sling Camera Strap Cross-Body", "category": "travel-photography", "subcategory": "camera-strap", "price": 44.99, "compareAt": 54.99, "specs": [{"label": "Material", "value": "Nylon + Leather"}]},
    {"name": "Camera Strap Quick-Connect Buckle", "category": "travel-photography", "subcategory": "camera-strap", "price": 19.99, "specs": [{"label": "Material", "value": "Aluminum"}]},
    {"name": "Vintage Canvas Camera Strap", "category": "travel-photography", "subcategory": "camera-strap", "price": 27.99, "variants": [{"name": "Color", "options": ["Khaki", "Black", "Brown"]}], "specs": [{"label": "Material", "value": "Canvas"}]},
    {"name": "Hand Strap Grip Security Belt", "category": "travel-photography", "subcategory": "camera-strap", "price": 21.99, "compareAt": 28.99, "variants": [{"name": "Color", "options": ["Black", "Brown"]}], "specs": [{"label": "Material", "value": "Leather + Metal"}]},
    {"name": "Photographer Strap with Phone Pocket", "category": "travel-photography", "subcategory": "camera-strap", "price": 36.99, "specs": [{"label": "Material", "value": "Neoprene + Mesh"}]},
    {"name": "Repurposed Seatbelt Camera Strap Pro", "category": "travel-photography", "subcategory": "camera-strap", "price": 32.99, "compareAt": 42.99, "variants": [{"name": "Color", "options": ["Red", "Blue", "Green", "Black"]}], "specs": [{"label": "Material", "value": "Seatbelt Webbing"}]},
    {"name": "Neoprene Lens Pouch Small 50mm", "category": "travel-photography", "subcategory": "lens-pouch", "price": 12.99, "specs": [{"label": "Fits", "value": "Up to 50mm f/1.8"}]},
    {"name": "Padded Lens Case Medium 70-200mm", "category": "travel-photography", "subcategory": "lens-pouch", "price": 24.99, "compareAt": 32.99, "specs": [{"label": "Fits", "value": "70-200mm f/2.8"}]},
    {"name": "Leather Lens Pouch Drawstring", "category": "travel-photography", "subcategory": "lens-pouch", "price": 34.99, "variants": [{"name": "Color", "options": ["Brown", "Black"]}], "specs": [{"label": "Material", "value": "Leather"}]},
    {"name": "Lens Pouch Belt Loop Clip-On", "category": "travel-photography", "subcategory": "lens-pouch", "price": 18.99, "specs": [{"label": "Material", "value": "Canvas"}]},
    {"name": "Dual Lens Pouch Holster System", "category": "travel-photography", "subcategory": "lens-pouch", "price": 39.99, "compareAt": 49.99, "specs": [{"label": "Capacity", "value": "2 lenses"}]},
    {"name": "Weatherproof Lens Pouch Large", "category": "travel-photography", "subcategory": "lens-pouch", "price": 27.99, "specs": [{"label": "Material", "value": "Ripstop Nylon + TPU"}]},
    {"name": "Folding Lens Pouch Compact", "category": "travel-photography", "subcategory": "lens-pouch", "price": 15.99, "specs": [{"label": "Material", "value": "EVA"}]},
    {"name": "Telephoto Lens Pouch Extra Large", "category": "travel-photography", "subcategory": "lens-pouch", "price": 32.99, "compareAt": 42.99, "specs": [{"label": "Fits", "value": "150-600mm"}]},
    {"name": "Lens Pouch Set 3-Piece Bundle", "category": "travel-photography", "subcategory": "lens-pouch", "price": 42.99, "specs": [{"label": "Sizes", "value": "S/M/L"}]},
    {"name": "Premium Lens Wrap Protective", "category": "travel-photography", "subcategory": "lens-pouch", "price": 16.99, "variants": [{"name": "Size", "options": ["S", "M", "L", "XL"]}], "specs": [{"label": "Material", "value": "Microfiber + Foam"}]},
    {"name": "Hard Shell Lens Case Waterproof", "category": "travel-photography", "subcategory": "lens-pouch", "price": 38.99, "compareAt": 49.99, "variants": [{"name": "Size", "options": ["Medium", "Large"]}], "specs": [{"label": "Rating", "value": "IP67"}]},
    {"name": "Canvas Lens Pouch with Shoulder Strap", "category": "travel-photography", "subcategory": "lens-pouch", "price": 28.99, "variants": [{"name": "Color", "options": ["Khaki", "Olive", "Black"]}], "specs": [{"label": "Material", "value": "Waxed Canvas"}]},
    {"name": "Insulated Lens Pouch Temperature Control", "category": "travel-photography", "subcategory": "lens-pouch", "price": 35.99, "compareAt": 45.99, "variants": [{"name": "Size", "options": ["Medium", "Large"]}], "specs": [{"label": "Feature", "value": "Temperature Regulating"}]},
    {"name": "Lens Pouch Carabiner Clip Travel", "category": "travel-photography", "subcategory": "lens-pouch", "price": 19.99, "variants": [{"name": "Color", "options": ["Black", "Orange", "Gray"]}], "specs": [{"label": "Material", "value": "Ripstop Nylon + Aluminum"}]},
]

DESCRIPTIONS = {
    "camera-bag-insert": "Keep your camera gear organized and protected with this versatile bag insert. Designed to fit seamlessly into your favorite backpack or bag, providing custom compartments for your camera body, lenses, and accessories. Shock-absorbing padding ensures your equipment stays safe on the go.",
    "memory-card-holder": "Never lose track of your memory cards again. This durable holder keeps your SD, CFexpress, and microSD cards secure and organized. Compact enough to fit in any pocket, yet tough enough to protect your valuable data from impact, moisture, and static.",
    "battery-organizer": "Stay powered up on every shoot. This battery organizer keeps your spare batteries neatly stored, protected from shorts, and easy to identify. Perfect for long photography sessions where running out of power is not an option.",
    "background-tools": "Transform any space into a professional studio. This background tool provides the foundation for clean, professional-looking shots. Built to last with premium materials that withstand the demands of frequent studio use.",
    "display-accessories": "Showcase your photography in style. This display accessory combines elegant design with practical functionality, making it perfect for galleries, studios, or home display. Present your work the way it deserves to be seen.",
    "camera-strap": "Carry your camera in comfort and style. This strap combines premium materials with ergonomic design, distributing weight evenly across your neck or shoulder. Built for photographers who shoot all day, every day.",
    "lens-pouch": "Protect your valuable lenses wherever your photography takes you. This lens pouch features shock-absorbing padding and weather-resistant materials. Compact, lightweight, and built to last through years of adventures.",
}

def main():
    print("=" * 60)
    print("LensVault Scraper v7 - eBay + B&H Product Images")
    print("=" * 60)
    print("Total products: " + str(len(PRODUCTS_DEF)))
    
    subcat_urls = {}
    for subcat, keywords in SEARCH_TERMS.items():
        all_urls = []
        for kw in keywords:
            print("\nScraping eBay: " + kw)
            urls = scrape_ebay_search(kw, 20)
            print("  Got " + str(len(urls)) + " image URLs from eBay")
            all_urls.extend(urls)
            time.sleep(1.5)
            if len(all_urls) < 15:
                print("  Trying B&H: " + kw)
                urls2 = scrape_bh_search(kw, 15)
                print("  Got " + str(len(urls2)) + " from B&H")
                all_urls.extend(urls2)
                time.sleep(1)
        subcat_urls[subcat] = list(dict.fromkeys(all_urls))
        print("Total unique URLs for " + subcat + ": " + str(len(subcat_urls[subcat])))
    
    print("\n" + "=" * 60)
    print("Downloading product images...")
    print("=" * 60)
    
    products = []
    subcat_idx = {k: 0 for k in SEARCH_TERMS.keys()}
    
    for idx, pdef in enumerate(PRODUCTS_DEF):
        product_id = "LV-" + str(idx + 1).zfill(3)
        subcat = pdef["subcategory"]
        subcat_dir = os.path.join(IMAGES_DIR, subcat)
        os.makedirs(subcat_dir, exist_ok=True)
        available = subcat_urls.get(subcat, [])
        counter = subcat_idx.get(subcat, 0)
        images = []
        
        for img_idx in range(2):
            img_name = product_id + "_" + str(img_idx) + ".jpg"
            img_path = os.path.join(subcat_dir, img_name)
            rel_path = "images/products/" + subcat + "/" + img_name
            url_idx = counter * 2 + img_idx
            if url_idx < len(available):
                url = available[url_idx]
                if download_image(url, img_path):
                    sz = os.path.getsize(img_path)
                    images.append(rel_path)
                    print("  [" + str(idx+1) + "/" + str(len(PRODUCTS_DEF)) + "] " + pdef["name"][:35] + " OK (" + str(sz) + "b)")
                else:
                    print("  [" + str(idx+1) + "/" + str(len(PRODUCTS_DEF)) + "] " + pdef["name"][:35] + " FAIL")
            time.sleep(0.3)
        
        subcat_idx[subcat] = counter + 1
        
        if len(images) == 0:
            for fi in range(2):
                check = os.path.join(subcat_dir, product_id + "_" + str(fi) + ".jpg")
                if os.path.exists(check) and os.path.getsize(check) > 3000:
                    images.append("images/products/" + subcat + "/" + product_id + "_" + str(fi) + ".jpg")
            if not images:
                images.append("")
        
        is_new = idx % 7 == 0
        is_best_seller = idx % 5 == 0 and not is_new
        random.seed(idx)
        rating = round(random.uniform(4.2, 4.9), 1)
        review_count = random.randint(23, 487)
        product = {
            "id": product_id, "sku": product_id, "name": pdef["name"],
            "category": pdef["category"], "subcategory": subcat,
            "price": pdef["price"], "compareAtPrice": pdef.get("compareAtPrice", None),
            "images": images, "description": DESCRIPTIONS.get(subcat, "Premium photography accessory from LensVault."),
            "variants": pdef.get("variants", []), "specs": pdef.get("specs", []),
            "rating": rating, "reviewCount": review_count, "isNew": is_new, "isBestSeller": is_best_seller,
        }
        products.append(product)
    
    output_path = os.path.join(DATA_DIR, "products.json")
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(products, f, indent=2, ensure_ascii=False)
    print("\n" + "=" * 60)
    print("DONE! " + str(len(products)) + " products saved")
    print("=" * 60)
    for cat in ["camera-organization", "photo-studio", "travel-photography"]:
        count = len([p for p in products if p["category"] == cat])
        print("  " + cat + ": " + str(count))
    total_imgs = sum(1 for p in products for img in p["images"] if img)
    print("  Total images: " + str(total_imgs))

if __name__ == "__main__":
    main()
