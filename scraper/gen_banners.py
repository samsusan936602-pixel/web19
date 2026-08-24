import os

banners_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "images", "banners")
os.makedirs(banners_dir, exist_ok=True)

banners = {
    "hero": ("#0A0A0B", "#D4A574", "PHOTOGRAPHY ACCESSORIES"),
    "cat-organization": ("#1E1E24", "#D4A574", "CAMERA ORGANIZATION"),
    "cat-studio": ("#1E2C2A", "#81B29A", "PHOTO STUDIO"),
    "cat-travel": ("#1A2A3A", "#5B9BD5", "TRAVEL PHOTOGRAPHY"),
    "story": ("#2A1A0A", "#D4A574", "OUR STORY"),
}

for name, (bg, accent, label) in banners.items():
    svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">'
    svg += '<defs>'
    svg += '<radialGradient id="bg" cx="50%" cy="40%" r="80%">'
    svg += '<stop offset="0%" stop-color="' + bg + '"/>'
    svg += '<stop offset="100%" stop-color="#0A0A0B"/>'
    svg += '</radialGradient>'
    svg += '<linearGradient id="acc" x1="0%" y1="0%" x2="100%" y2="100%">'
    svg += '<stop offset="0%" stop-color="' + accent + '" stop-opacity="0.3"/>'
    svg += '<stop offset="100%" stop-color="' + accent + '" stop-opacity="0.05"/>'
    svg += '</linearGradient>'
    svg += '</defs>'
    svg += '<rect width="1920" height="1080" fill="url(#bg)"/>'
    svg += '<circle cx="960" cy="400" r="300" fill="none" stroke="' + accent + '" stroke-width="2" opacity="0.15"/>'
    svg += '<circle cx="960" cy="400" r="200" fill="none" stroke="' + accent + '" stroke-width="1.5" opacity="0.1"/>'
    svg += '<circle cx="960" cy="400" r="100" fill="url(#acc)" opacity="0.08"/>'
    svg += '<text x="960" y="600" text-anchor="middle" fill="' + accent + '" font-family="Georgia, serif" font-size="48" font-weight="600" letter-spacing="8" opacity="0.6">' + label + '</text>'
    svg += '<text x="960" y="650" text-anchor="middle" fill="' + accent + '" font-family="sans-serif" font-size="14" opacity="0.3" letter-spacing="6">LENSVAULT</text>'
    svg += '</svg>'
    path = os.path.join(banners_dir, name + ".svg")
    with open(path, "w", encoding="utf-8") as f:
        f.write(svg)
    print("Created " + name + ".svg")

print("All banners created.")
