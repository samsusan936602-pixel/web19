# LensVault — 交接文档

## 项目概述

| 项 | 说明 |
|---|---|
| 品牌名 | LensVault |
| 品类 | Photography Accessories（摄影配件） |
| 定位 | Accessories For Creators |
| 目标用户 | 摄影爱好者 |
| 公司管辖区 | 美国科罗拉多州（Denver, CO 80202） |
| 退换货政策 | 7天（非30天） |
| 技术形态 | 静态前端 + API接口预留（无后端） |
| 开发服务器 | `python -m http.server 8019 --bind 127.0.0.1` |

## 配色方案

方案A：Dark Studio 暖灰（已从纯黑提亮）

| 角色 | CSS变量 | 色值 | 用途 |
|---|---|---|---|
| Background | `--bg` | `#141417` | 主背景（暖灰黑） |
| Surface | `--surface` | `#1C1C22` | 卡片/面板 |
| Surface Elevated | `--surface-elevated` | `#26262F` | 弹窗/hover |
| Surface Hover | `--surface-hover` | `#30303A` | 交互高亮 |
| Primary Accent | `--accent` | `#D4A574` | 暖金CTA/价格 |
| Accent Hover | `--accent-hover` | `#E0B585` | 金色hover |
| Text Primary | `--text-primary` | `#F5F5F0` | 主文字 |
| Text Secondary | `--text-secondary` | `#A8A8B0` | 次文字 |
| Text Muted | `--text-muted` | `#75757F` | 暗文字 |
| Border | `--border` | `#2E2E38` | 分割线 |
| Success | `--success` | `#7FB069` | 成功/New标签 |
| Error | `--error` | `#E63946` | 错误/Sale标签 |

配色定义在 `css/variables.css`。

## 字体

| 用途 | 字体 |
|---|---|
| 标题/品牌名 | `Playfair Display`（衬线/优雅） |
| 正文/UI | `Inter`（无衬线/现代） |
| 数字/价格 | `JetBrains Mono`（等宽） |

Google Fonts CDN加载，定义在 `css/variables.css`。

## 文件结构

```
E:\web\web19\
├── index.html              # 首页
├── shop.html               # 商店页（筛选/排序/分页）
├── product.html            # 产品详情页
├── cart.html               # 购物车页
├── checkout.html           # 结账页
├── login.html              # 登录页
├── register.html           # 注册页
├── about.html              # 关于我们
├── contact.html            # 联系我们
├── returns.html            # 退换货政策（7天）
├── privacy.html            # 隐私政策（CPA+CCPA）
├── terms.html              # 服务条款（科州法律）
├── HANDOVER.md             # 本交接文档
├── css/
│   ├── variables.css       # 配色/字体/间距/阴影变量
│   ├── base.css            # Reset + 排版基础
│   ├── components.css      # 按钮/卡片/表单/导航/页脚等组件
│   ├── pages.css           # 各页面专属样式
│   └── animations.css      # 关键帧动画 + 过渡
├── js/
│   ├── api/
│   │   ├── client.js       # fetch封装（JWT自动注入）
│   │   ├── endpoints.js    # 12个API端点定义
│   │   └── mock.js         # Mock数据处理器（开发用）
│   ├── components/
│   │   ├── header.js       # 导航栏（粘性+搜索+购物车抽屉）
│   │   ├── footer.js       # 页脚（支付图标）
│   │   ├── product-card.js # 产品卡片组件
│   │   └── （cart-drawer/search-modal 已内联到 header.js）
│   ├── pages/
│   │   ├── home.js         # 首页逻辑
│   │   ├── shop.js         # 商店页逻辑
│   │   ├── product.js      # 产品详情逻辑
│   │   ├── cart.js         # 购物车逻辑
│   │   └── checkout.js     # 结账逻辑
│   ├── utils/
│   │   ├── storage.js      # localStorage（购物车/用户/wishlist）
│   │   ├── animation.js    # IntersectionObserver/磁性按钮/滚动进度
│   │   └── format.js       # 价格/日期/星级格式化
│   └── app.js              # 入口（Toast/页面转场/购物车badge）
├── data/
│   └── products.json       # 80个产品数据
├── images/
│   ├── banners/
│   │   ├── hero.jpg        # 首页Hero大图（摄影器材平铺）
│   │   ├── cat-organization.jpg  # 分类卡片-收纳
│   │   ├── cat-studio.jpg        # 分类卡片-摄影棚
│   │   ├── cat-travel.jpg        # 分类卡片-旅行
│   │   ├── story.jpg             # 品牌故事区
│   │   └── about-story.jpg       # About页品牌图
│   ├── products/
│   │   ├── camera-bag-insert/    # 10+产品 × 2图
│   │   ├── memory-card-holder/   # 9产品 × 2图
│   │   ├── battery-organizer/    # 8产品 × 2图
│   │   ├── background-tools/     # 13产品 × 2图
│   │   ├── display-accessories/  # 12产品 × 2图
│   │   ├── camera-strap/         # 13产品 × 2图
│   │   └── lens-pouch/           # 14产品 × 2图
│   └── icons/
│       └── payment/
│           ├── visa.svg          # 8个真实品牌SVG（simpleicons.org）
│           ├── mastercard.svg
│           ├── amex.svg
│           ├── discover.svg
│           ├── paypal.svg
│           ├── applepay.svg
│           ├── googlepay.svg
│           └── shoppay.svg
└── scraper/
    ├── scrape_bing.py       # Bing Image Search爬虫（主用）
    ├── scrape_products.py   # v3 loremflickr爬虫（备选）
    ├── fix_images.py        # 图片修复脚本
    ├── fix_small.py         # 小图片修复脚本
    ├── gen_banners.py       # Banner SVG生成器（已弃用）
    ├── scrape_amazon.py     # Amazon爬虫（503失败）
    ├── scrape_ebay.py       # eBay爬虫（403失败）
    ├── scrape_real.py       # Pexels/Unsplash爬虫（超时失败）
    ├── scrape_wikimedia.py  # Wikimedia爬虫（超时失败）
    └── test_ali.py          # AliExpress测试（JS渲染失败）
```

## 页面清单（12页）

| # | 页面 | 文件 | 核心功能 |
|---|---|---|---|
| 1 | 首页 | `index.html` | Hero大图 + 统计数字滚动 + 分类展示 + 精选商品 + 品牌故事 + Newsletter |
| 2 | 商店 | `shop.html` | 筛选/排序/分类切换/网格视图/分页 |
| 3 | 产品详情 | `product.html` | 图片画廊 + 变体选择 + 数量 + 加购 + 相关产品 |
| 4 | 购物车 | `cart.html` | 数量调整 + 优惠码VAULT10 + 小计/税/运费 |
| 5 | 结账 | `checkout.html` | 地址表单 + 8种支付方式(图标) + 订单摘要 |
| 6 | 登录 | `login.html` | 邮箱密码 + Google/Apple社交登录预留 |
| 7 | 注册 | `register.html` | 注册表单 + 条款勾选 |
| 8 | 关于我们 | `about.html` | 品牌故事 + 时间轴动画 + 价值观卡片 |
| 9 | 联系我们 | `contact.html` | 表单 + 联系信息卡片 |
| 10 | 退换货政策 | `returns.html` | **7天退换货**（科州合规） |
| 11 | 隐私政策 | `privacy.html` | Colorado Privacy Act + CCPA双合规 |
| 12 | 服务条款 | `terms.html` | 科州法律管辖 + 仲裁条款 |

## API接口预留（12个端点）

定义在 `js/api/endpoints.js`，前端通过 `js/api/client.js`（fetch封装）调用。

开发阶段使用 `js/api/mock.js` 返回模拟数据。接入后端时只需修改 `endpoints.js` 中的 `API_BASE_URL`。

| 接口 | Method | 路径 | 说明 |
|---|---|---|---|
| 产品列表 | GET | `/api/products` | 支持category/sort/page参数 |
| 产品详情 | GET | `/api/products/:id` | 返回完整SKU信息 |
| 用户注册 | POST | `/api/auth/register` | 邮箱+密码 |
| 用户登录 | POST | `/api/auth/login` | 返回JWT token |
| 获取购物车 | GET | `/api/cart` | 需Authorization |
| 加入购物车 | POST | `/api/cart/items` | productId+qty+variants |
| 更新购物车 | PUT | `/api/cart/items/:id` | 修改数量 |
| 删除购物车项 | DELETE | `/api/cart/items/:id` | — |
| 创建订单 | POST | `/api/orders` | 结账提交 |
| 订单详情 | GET | `/api/orders/:id` | 订单查询 |
| 优惠码验证 | POST | `/api/coupons/validate` | 优惠码VAULT10=10%off |
| Newsletter | POST | `/api/newsletter` | 邮箱订阅 |

## 产品数据

- **总数**：80个产品（data/products.json）
- **分类分布**：camera-organization 28个 / photo-studio 25个 / travel-photography 27个
- **图片**：每产品2张JPG，共~160张，来源Bing Image Search（按产品名称精确搜索）
- **数据结构**：

```json
{
  "id": "LV-001",
  "sku": "LV-001",
  "name": "Adjustable Camera Bag Insert Dividers",
  "category": "camera-organization",
  "subcategory": "camera-bag-insert",
  "price": 29.99,
  "compareAtPrice": 39.99,
  "images": ["images/products/camera-bag-insert/LV-001_0.jpg", "..."],
  "description": "...",
  "variants": [{"name": "Color", "options": ["Black", "Gray", "Navy"]}],
  "specs": [{"label": "Material", "value": "Nylon"}],
  "rating": 4.7,
  "reviewCount": 234,
  "isNew": true,
  "isBestSeller": false
}
```

## 动画效果（12项）

| # | 动画 | 位置 | 实现文件 |
|---|---|---|---|
| 1 | 滚动进度条 | 页面顶部 | animations.css + animation.js |
| 2 | Reveal淡入上滑 | 全站元素 | animation.js (IntersectionObserver) |
| 3 | Hero文字逐字动画 | 首页Hero | animation.js |
| 4 | 磁性按钮 | CTA按钮 | animation.js (mousemove) |
| 5 | 产品卡悬停缩放 | 产品卡片 | components.css |
| 6 | 购物车侧滑抽屉 | 加购后 | header.js + components.css |
| 7 | 页面转场淡入 | 全站 | app.js |
| 8 | 骨架屏shimmer | 加载状态 | animations.css |
| 9 | 数字滚动统计 | 首页统计 | animation.js |
| 10 | 导航栏滚动缩小 | 滚动时 | animation.js |
| 11 | 视差滚动 | 分类Banner | animation.js |
| 12 | 链接流光下划线 | 导航链接 | animations.css |

## 支付图标

8个真实品牌SVG矢量图标，来源 simpleicons.org：

Visa / Mastercard / American Express / Discover / PayPal / Apple Pay / Google Pay / Shop Pay

- Footer中通过 `<img>` 标签加载，高度24px
- Checkout页面通过 `<img>` 标签加载，高度28px，可选选中状态
- CSS定义在 `components.css` 的 `.payment-icons` 和 `.payment-method`

## 政策合规

### 退换货政策（returns.html）
- **7天退换货**窗口（非30天）
- 原包装 + 原支付方式退款
- 5-7工作日退款处理
- 损坏/缺陷品48小时内联系

### 隐私政策（privacy.html）
- Colorado Privacy Act (CPA) 合规
- CCPA 合规
- 消费者权利：访问/删除/更正/选择退出/数据可携带
- Cookie政策
- 数据安全措施

### 服务条款（terms.html）
- 科罗拉多州法律管辖
- Denver County法院管辖权
- 仲裁条款（AAA规则）
- 集体诉讼放弃

### 运输政策（包含在returns.html中）
- $75以上免运费
- 标准$6.99 / 快递$14.99 / 隔日$29.99
- 国际运费$19.99+

## 爬虫脚本说明

### 主用爬虫：`scraper/scrape_bing.py`
- 使用 cloudscraper 绕过Bing反爬
- 按子分类关键词搜索Bing Image Search
- 解析 `<a class="iusc">` 标签中的 `m` JSON属性获取 `murl`（原图URL）
- 下载到 `images/products/{subcategory}/LV-XXX_0.jpg`
- 生成 `data/products.json`

### 图片修复：`scraper/fix_images.py` / `scraper/fix_small.py`
- 找出 <50KB 的图片
- 重新从Bing搜索下载
- picsum.photos 作为最终fallback

### Banner图下载
- 首页Hero/分类卡片/品牌故事 共5张
- Bing Image Search 按关键词搜索
- 保存为 `.jpg` 格式到 `images/banners/`

### 已尝试但失败的爬虫（保留供参考）
- `scrape_amazon.py` — Amazon 503 Service Unavailable
- `scrape_ebay.py` — eBay 403 Forbidden
- `scrape_real.py` — Pexels/Unsplash 页面解析0结果
- `scrape_wikimedia.py` — Openverse/Wikimedia API超时
- `test_ali.py` — AliExpress JS渲染页面仅4KB

## 已知问题 & 后续待办

### 图片相关
1. 3张图片仍在37-47KB范围（LV-078_1, LV-080_0, LV-080_1）— 可用但分辨率偏低
2. 部分Bing图片可能不完美匹配产品 — 可手动替换
3. 如果需要更高品质白底产品图，建议使用Amazon产品页URL逐个抓取

### 功能相关
4. 搜索功能仅搜索已加载的产品数据（前端过滤），接入后端后应改为API搜索
5. 用户登录/注册使用Mock数据，接入后端后需对接真实JWT
6. 优惠码仅 `VAULT10`（10% off）在前端硬编码
7. 购物车数据存储在 localStorage，登录用户应同步到后端

### 设计相关
8. 移动端菜单已实现但样式可进一步优化
9. 产品详情页评论区预留但未实现
10. About页时间轴动画可在移动端优化

### 合规相关
11. 需要添加 Cookie 同意横幅（GDPR/CPA要求）
12. 需要添加 "Do Not Sell My Personal Information" 链接（CCPA要求）
13. 退款政策中可添加具体退款时间线

## 快速启动

```bash
# 启动开发服务器
cd E:\web\web19
python -m http.server 8019 --bind 127.0.0.1

# 浏览器访问
http://127.0.0.1:8019

# 重新抓取产品图片
python scraper/scrape_bing.py

# 修复小图片
python scraper/fix_images.py
```

## 技术栈

- 前端：HTML5 + CSS3 + 原生JavaScript（无框架）
- 字体：Google Fonts (Playfair Display + Inter + JetBrains Mono)
- 图片：Bing Image Search真实产品照片
- 支付图标：simpleicons.org 真实品牌SVG
- 数据：JSON文件（开发用），API端点已预留
- 存储：localStorage（购物车/用户/wishlist）
- 爬虫：Python + cloudscraper + BeautifulSoup4

## 联系信息（政策页面使用）

- 公司：LensVault LLC
- 地址：1425 Larimer St, Suite 200, Denver, CO 80202
- 邮箱：support@lensvault.com
- 电话：+1 (720) 555-0142
- 营业时间：Mon-Fri 9AM-6PM MT
