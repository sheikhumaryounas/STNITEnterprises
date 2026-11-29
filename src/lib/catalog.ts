/**
 * PRODUCT CATALOGUE.
 *
 * Category and brand structure follows the client's site specification (STNIT_content.pdf).
 * Every product is real client stock: the items from Products_List.xlsx (prices from that
 * sheet, specifications checked against manufacturer and reseller listings) plus the Dell
 * 74H08 system board and MV799 cable. Photos live in /public/images/products, named by part
 * number. A category with no products should be removed rather than left empty.
 */

export type ProductImage = { src: string };

// ---------------------------------------------------------------------------
// Categories (from the client spec) with child categories
// ---------------------------------------------------------------------------

export type ChildCategory = { slug: string; name: string };

export type Category = {
  slug: string;
  name: string;
  short: string;
  description: string;
  image: ProductImage;
  children: ChildCategory[];
};

export const categories: Category[] = [
  {
    slug: "hard-drives",
    name: "Hard Drives (HDD, SSD)",
    short: "Hard Drives",
    description: "Enterprise SAS hard drives and NVMe solid-state drives for servers and storage.",
    image: { src: "/images/products/400-avhg.jpg" },
    children: [
      { slug: "hdd", name: "Hard Disk Drives (HDD)" },
      { slug: "ssd", name: "Solid State Drives (SSD)" },
    ],
  },
  {
    slug: "memory",
    name: "Memory (RAM)",
    short: "Memory",
    description: "ECC registered and load-reduced DDR4 server memory, from 16GB to 128GB.",
    image: { src: "/images/products/m393a8g40ab2-cwe.jpg" },
    children: [{ slug: "server-memory", name: "Server Memory" }],
  },
  {
    slug: "processors",
    name: "CPUs / Processors",
    short: "Processors",
    description: "Intel Xeon server processors for upgrades, spares and new builds.",
    image: { src: "/images/products/srf9p.jpg" },
    children: [{ slug: "server-processors", name: "Server Processors" }],
  },
  {
    slug: "motherboards",
    name: "Motherboards",
    short: "Motherboards",
    description: "Server system boards, tested before dispatch.",
    image: { src: "/images/products/r4cnn.jpg" },
    children: [{ slug: "server-motherboards", name: "Server Motherboards" }],
  },
  {
    slug: "networking",
    name: "Networking Equipment",
    short: "Networking",
    description: "Data center and Fibre Channel switches, optical transport and cellular radio units.",
    image: { src: "/images/products/qfx5200-32c-afi.jpg" },
    children: [
      { slug: "switches", name: "Switches" },
      { slug: "optical-transport", name: "Optical Transport" },
      { slug: "radio-units", name: "Cellular Radio Units" },
    ],
  },
  {
    slug: "accessories",
    name: "Accessories",
    short: "Accessories",
    description: "Direct attach cables for servers, switches and storage.",
    image: { src: "/images/products/mv799.jpg" },
    // Slug kept as "cables-converters": it is part of the product URLs in this sub-category.
    children: [{ slug: "cables-converters", name: "Cables" }],
  },
];

// ---------------------------------------------------------------------------
// Brands
// ---------------------------------------------------------------------------

/**
 * `logo`: SVG in /public/brands, used as a mask (only its shape matters), viewBox cropped to the
 * mark; the trademarks belong to their owners. Sources: Simple Icons for most; TRENDnet and Micron
 * from their own websites; Arista and SK hynix from Worldvectorlogo; Infinera traced from its
 * official 300dpi logo. `wordmark`: the logo spells the name, so it is shown on its own;
 * symbol-only logos are shown with the name beside them. `color`: the brand's logo colour (Simple
 * Icons brand hex where available; Synology uses its dark wordmark colour instead of the light grey).
 */
export type Brand = { slug: string; name: string; featured?: boolean; logo?: string; wordmark?: boolean; color?: string };

export const brands: Brand[] = [
  { slug: "dell", name: "Dell", featured: true, logo: "/brands/dell.svg", wordmark: true, color: "#007DB8" },
  { slug: "hp", name: "HP", featured: true, logo: "/brands/hp.svg", wordmark: true, color: "#0096D6" },
  { slug: "ibm", name: "IBM", featured: true, logo: "/brands/ibm.svg", wordmark: true, color: "#052FAD" },
  { slug: "cisco", name: "Cisco", featured: true, logo: "/brands/cisco.svg", wordmark: true, color: "#1BA0D7" },
  { slug: "seagate", name: "Seagate", featured: true, logo: "/brands/seagate.svg", color: "#6EBE49" },
  { slug: "western-digital", name: "Western Digital", featured: true, logo: "/brands/western-digital.svg", color: "#995DFF" },
  { slug: "intel", name: "Intel", logo: "/brands/intel.svg", wordmark: true, color: "#0071C5" },
  { slug: "samsung", name: "Samsung", logo: "/brands/samsung.svg", wordmark: true, color: "#1428A0" },
  { slug: "supermicro", name: "Supermicro", logo: "/brands/supermicro.svg", wordmark: true, color: "#151F6D" },
  { slug: "synology", name: "Synology", logo: "/brands/synology.svg", wordmark: true, color: "#232323" },
  { slug: "aruba", name: "Aruba", color: "#FF8300" },
  { slug: "logitech", name: "Logitech", logo: "/brands/logitech.svg", color: "#00B8FC" },
  { slug: "trendnet", name: "TRENDnet", logo: "/brands/trendnet.svg", wordmark: true, color: "#0067B1" },
  { slug: "juniper", name: "Juniper Networks", logo: "/brands/juniper.svg", wordmark: true, color: "#84B135" },
  { slug: "arista", name: "Arista", logo: "/brands/arista.svg", wordmark: true, color: "#003468" },
  { slug: "ericsson", name: "Ericsson", logo: "/brands/ericsson.svg", color: "#0082F0" },
  { slug: "infinera", name: "Infinera", logo: "/brands/infinera.svg", wordmark: true, color: "#FE6903" },
  { slug: "sk-hynix", name: "SK hynix", logo: "/brands/sk-hynix.svg", wordmark: true, color: "#E31837" },
  { slug: "micron", name: "Micron", logo: "/brands/micron.svg", wordmark: true, color: "#0A0A0A" },
  { slug: "generic", name: "Generic" },
];

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------

export type Stock = "in" | "low" | "out";

export type Product = {
  /** SEO-friendly URL slug: brand-partnumber-childcategory. */
  slug: string;
  name: string;
  brand: string; // brand slug
  mpn: string; // manufacturer part number
  sku: string; // store SKU
  category: string;
  child: string;
  image: ProductImage;
  price: number;
  compareAt?: number;
  condition: "New" | "Refurbished";
  stock: Stock;
  summary: string;
  specs: [string, string][];
  /** Dummy merchandising data. Replace with real figures. Ratings come from real reviews (src/server/reviews.ts). */
  sold: number;
  added: string; // ISO date, for "Newest"
  featured?: boolean;
  /** Listed first in its category and sub-category (default "Featured" sort). */
  pinned?: boolean;
  /**
   * Manual display position (1 = first). Positioned products lead every listing's default sort,
   * in this order, ahead of pinned and featured products.
   */
  position?: number;
};

type Seed = {
  name: string;
  brand: string;
  mpn: string;
  child: string;
  image: ProductImage;
  price: number;
  compareAt?: number;
  condition: "New" | "Refurbished";
  stock?: Stock;
  summary: string;
  specs: [string, string][];
  featured?: boolean;
  pinned?: boolean;
  position?: number;
  /** ISO date the product was listed; defaults to a stable dummy date. */
  added?: string;
};

/** Listing date of the real stock added from Products_List.xlsx. */
const STOCK_ADDED = "2026-11-29";

function slugify(text: string) {
  return text.toLowerCase().replace(/\+/g, "-plus").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/** Stable pseudo-random number from a string, so dummy figures don't change between builds. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function inCategory(category: string, prefix: string, seeds: Seed[]): Product[] {
  return seeds.map((seed, index) => {
    const h = hash(seed.mpn);
    const added = new Date(Date.UTC(2026, 10, 10) - (h % 220) * 86400000).toISOString().slice(0, 10);
    return {
      ...seed,
      category,
      stock: seed.stock ?? "in",
      slug: `${seed.brand}-${slugify(seed.mpn)}-${seed.child}`,
      sku: `STN-${prefix}-${String(index + 1).padStart(3, "0")}`,
      sold: 10 + (h % 900),
      added: seed.added ?? added,
    };
  });
}

export const products: Product[] = [
  ...inCategory("hard-drives", "HDD", [
    { name: "Dell 2.4TB 10K RPM SAS 12Gb/s 512e 2.5\" Self-Encrypting Hot-Plug Hard Drive", brand: "dell", mpn: "400-AVHG", child: "hdd", image: { src: "/images/products/400-avhg.jpg" }, price: 1711.8, condition: "Refurbished", position: 9, added: STOCK_ADDED, summary: "FIPS 140-2 self-encrypting 2.4TB SAS drive for Dell PowerEdge 14th to 16th generation servers, supplied with hot-plug tray.",
      specs: [["Capacity", "2.4TB"], ["Interface", "SAS 12Gb/s"], ["Spindle speed", "10,000 RPM"], ["Form factor", "2.5-inch"], ["Sector format", "512e"], ["Cache", "256MB"], ["Encryption", "Self-encrypting drive (SED), FIPS 140-2"], ["Tray", "Included, for PowerEdge 14G to 16G"]] },
    { name: "Dell 3.2TB NVMe PCIe 3.1 x4 U.2 2.5\" Mixed-Use SSD", brand: "dell", mpn: "2CN1T", child: "ssd", image: { src: "/images/products/2cn1t.jpg" }, price: 1782, condition: "Refurbished", position: 12, added: STOCK_ADDED, summary: "Intel DC P4610-based mixed-use NVMe SSD for Dell PowerEdge servers, with power-loss protection and hot-plug carrier.",
      specs: [["Capacity", "3.2TB"], ["Interface", "NVMe, PCIe 3.1 x4"], ["Form factor", "2.5-inch U.2, 15mm"], ["NAND", "Intel 3D TLC"], ["Sequential read / write", "Up to 3,200 / 3,200 MB/s"], ["Endurance", "Mixed use, 3 DWPD"], ["Based on", "Intel DC P4610 (SSDPE2KE032T8T)"], ["Tray", "Included"]] },
  ]),
  ...inCategory("memory", "MEM", [
    { name: "Samsung 16GB DDR4-2133 ECC Registered RDIMM", brand: "samsung", mpn: "M393A2G40DB0-CPB", child: "server-memory", image: { src: "/images/products/m393a2g40db0-cpb.jpg" }, price: 69, condition: "Refurbished", position: 15, added: STOCK_ADDED, summary: "16GB dual-rank registered DDR4-2133 memory for servers and workstations.",
      specs: [["Capacity", "16GB"], ["Type", "DDR4 RDIMM"], ["Speed", "2133 MT/s (PC4-17000)"], ["ECC", "Yes, registered"], ["Rank", "2Rx4"], ["CAS latency", "CL15"], ["Voltage", "1.2V"]] },
    { name: "SK hynix 16GB DDR4-2400 ECC Registered RDIMM", brand: "sk-hynix", mpn: "HMA82GR7AFR8N-UH", child: "server-memory", image: { src: "/images/products/hma82gr7afr8n-uh.jpg" }, price: 72, condition: "Refurbished", position: 16, added: STOCK_ADDED, summary: "16GB dual-rank registered DDR4-2400 memory for servers and workstations.",
      specs: [["Capacity", "16GB"], ["Type", "DDR4 RDIMM"], ["Speed", "2400 MT/s (PC4-19200)"], ["ECC", "Yes, registered"], ["Rank", "2Rx8"], ["CAS latency", "CL17"], ["Voltage", "1.2V"]] },
    { name: "SK hynix 32GB DDR4-2933 ECC Registered RDIMM", brand: "sk-hynix", mpn: "HMA84GR7CJR4N-WM", child: "server-memory", image: { src: "/images/products/hma84gr7cjr4n-wm.jpg" }, price: 339, condition: "Refurbished", position: 17, added: STOCK_ADDED, summary: "32GB dual-rank registered DDR4-2933 memory for current Intel Xeon Scalable and AMD EPYC servers.",
      specs: [["Capacity", "32GB"], ["Type", "DDR4 RDIMM"], ["Speed", "2933 MT/s (PC4-23400)"], ["ECC", "Yes, registered"], ["Rank", "2Rx4"], ["CAS latency", "CL21"], ["Voltage", "1.2V"]] },
    { name: "Samsung 64GB DDR4-3200 ECC Registered RDIMM", brand: "samsung", mpn: "M393A8G40AB2-CWE", child: "server-memory", image: { src: "/images/products/m393a8g40ab2-cwe.jpg" }, price: 524, condition: "Refurbished", position: 18, added: STOCK_ADDED, summary: "64GB dual-rank registered DDR4-3200 memory for high-capacity server builds.",
      specs: [["Capacity", "64GB"], ["Type", "DDR4 RDIMM"], ["Speed", "3200 MT/s (PC4-25600)"], ["ECC", "Yes, registered"], ["Rank", "2Rx4"], ["CAS latency", "CL22"], ["Voltage", "1.2V"]] },
    { name: "Micron 64GB DDR4-2400 ECC Load-Reduced LRDIMM", brand: "micron", mpn: "MTA72ASS8G72LZ-2G3B2PG", child: "server-memory", image: { src: "/images/products/mta72ass8g72lz-2g3b2pg.jpg" }, price: 287, condition: "Refurbished", position: 19, added: STOCK_ADDED, summary: "64GB quad-rank load-reduced DDR4-2400 memory for dense, high-capacity server configurations.",
      specs: [["Capacity", "64GB"], ["Type", "DDR4 LRDIMM"], ["Speed", "2400 MT/s (PC4-19200)"], ["ECC", "Yes, load-reduced"], ["Rank", "4DRx4 (quad rank)"], ["CAS latency", "CL17"], ["Voltage", "1.2V"]] },
    { name: "SK hynix 128GB DDR4-3200 ECC Registered 3DS RDIMM", brand: "sk-hynix", mpn: "HMABAGR7A2R4N-XS", child: "server-memory", image: { src: "/images/products/hmabagr7a2r4n-xs.jpg" }, price: 1230, condition: "Refurbished", position: 20, added: STOCK_ADDED, summary: "128GB 3DS registered DDR4-3200 memory for maximum-capacity server builds.",
      specs: [["Capacity", "128GB"], ["Type", "DDR4 RDIMM, 3DS"], ["Speed", "3200 MT/s (PC4-25600)"], ["ECC", "Yes, registered"], ["Rank", "2S2Rx4"], ["CAS latency", "CL22"], ["Voltage", "1.2V"]] },
    { name: "Samsung 128GB DDR4-2933 ECC Registered 3DS RDIMM", brand: "samsung", mpn: "M393AAG40M3B-CYF", child: "server-memory", image: { src: "/images/products/m393aag40m3b-cyf.jpg" }, price: 923, condition: "Refurbished", position: 21, added: STOCK_ADDED, summary: "128GB 3DS registered DDR4-2933 memory for maximum-capacity server builds.",
      specs: [["Capacity", "128GB"], ["Type", "DDR4 RDIMM, 3DS"], ["Speed", "2933 MT/s (PC4-23400)"], ["ECC", "Yes, registered"], ["Rank", "2S2Rx4"], ["CAS latency", "CL21"], ["Voltage", "1.2V"]] },
  ]),
  ...inCategory("processors", "CPU", [
    { name: "Intel Xeon Platinum 8280 28-Core 2.7GHz Server Processor", brand: "intel", mpn: "SRF9P", child: "server-processors", image: { src: "/images/products/srf9p.jpg" }, price: 654.75, condition: "Refurbished", position: 8, added: STOCK_ADDED, summary: "28-core 2nd Gen Xeon Scalable processor for dense virtualisation, databases and multi-socket servers.",
      specs: [["Cores / threads", "28 / 56"], ["Base clock", "2.7GHz"], ["Max turbo", "4.0GHz"], ["Cache", "38.5MB"], ["Socket", "LGA3647"], ["TDP", "205W"], ["Memory", "6-channel DDR4-2933, up to 1TB"], ["Scalability", "Up to 8 sockets, 3 × UPI"], ["Generation", "2nd Gen Xeon Scalable (Cascade Lake)"], ["sSpec", "SRF9P"]] },
    { name: "Intel Xeon Gold 6346 16-Core 3.1GHz Server Processor", brand: "intel", mpn: "SRKHN", child: "server-processors", image: { src: "/images/products/srkhn.jpg" }, price: 3240, condition: "Refurbished", position: 10, added: STOCK_ADDED, summary: "High-frequency 16-core 3rd Gen Xeon Scalable processor with PCIe 4.0 and eight memory channels.",
      specs: [["Cores / threads", "16 / 32"], ["Base clock", "3.1GHz"], ["Max turbo", "3.6GHz"], ["Cache", "36MB"], ["Socket", "LGA4189"], ["TDP", "205W"], ["Memory", "8-channel DDR4-3200, up to 6TB"], ["PCIe", "64 lanes, PCIe 4.0"], ["Generation", "3rd Gen Xeon Scalable (Ice Lake)"], ["sSpec", "SRKHN"]] },
    { name: "Intel Xeon Gold 6240R 24-Core 2.4GHz Server Processor", brand: "intel", mpn: "SRGZ8", child: "server-processors", image: { src: "/images/products/srgz8.jpg" }, price: 284.03, condition: "Refurbished", position: 11, added: STOCK_ADDED, summary: "24-core 2nd Gen Xeon Scalable processor for two-socket servers, with turbo up to 4.0GHz.",
      specs: [["Cores / threads", "24 / 48"], ["Base clock", "2.4GHz"], ["Max turbo", "4.0GHz"], ["Cache", "35.75MB"], ["Socket", "LGA3647"], ["TDP", "165W"], ["Memory", "6-channel DDR4-2933, up to 1TB"], ["Generation", "2nd Gen Xeon Scalable (Cascade Lake Refresh)"], ["sSpec", "SRGZ8"]] },
  ]),
  ...inCategory("motherboards", "MBD", [
    { name: "Dell PowerEdge R7525 Dual-Socket AMD EPYC System Board", brand: "dell", mpn: "74H08", child: "server-motherboards", image: { src: "/images/products/74h08.jpg" }, price: 7020, condition: "Refurbished", pinned: true, summary: "Replacement system board for PowerEdge R7525 servers, with two SP3 sockets for AMD EPYC 7002 and 7003 processors.",
      specs: [["Compatible with", "PowerEdge R7525"], ["Sockets", "2 × SP3"], ["Processors", "AMD EPYC 7002 / 7003, up to 64 cores each"], ["Memory slots", "32 × DDR4, up to 3200 MT/s"], ["Onboard network", "2 × 1GbE"], ["Alternate part number", "074H08"]] },
    { name: "Dell PowerEdge R6515 / R7515 Single-Socket AMD EPYC System Board", brand: "dell", mpn: "R4CNN", child: "server-motherboards", image: { src: "/images/products/r4cnn.jpg" }, price: 3645, condition: "Refurbished", position: 2, added: STOCK_ADDED, summary: "Replacement system board for PowerEdge R6515 and R7515 servers, with one SP3 socket for AMD EPYC 7002 and 7003 processors.",
      specs: [["Compatible with", "PowerEdge R6515, R7515"], ["Socket", "1 × SP3"], ["Processors", "AMD EPYC 7002 / 7003"], ["Memory slots", "16 × DDR4, up to 3200 MT/s"], ["Onboard network", "2 × 1GbE"], ["Alternate part number", "0R4CNN"]] },
  ]),
  ...inCategory("networking", "NET", [
    { name: "Ericsson Radio 4449 B71+B85A Dual-Band Remote Radio Unit", brand: "ericsson", mpn: "KRC161756/1", child: "radio-units", image: { src: "/images/products/krc161756-1.jpg" }, price: 1485, condition: "Refurbished", position: 1, added: STOCK_ADDED, summary: "Dual-band 4T4R macro radio for 600 MHz (Band 71) and 700 MHz (Band 85A) networks, with four antenna ports shared by both bands.",
      specs: [["Model", "Radio 4449 B71 B85A"], ["Frequency bands", "Band 71 (600 MHz) + Band 85A (700 MHz lower A block)"], ["Transmit / receive", "4T4R per band"], ["Antenna ports", "4, shared by both bands"], ["Radio standards", "Multi-standard (LTE / NR)"], ["Power supply", "-48V DC"], ["Enclosure", "Outdoor, IP65 / Type 3"], ["Alternate part number", "KRC 161 756/1"]] },
    { name: "Infinera AOLX2-500 500G OCG-Tunable OTN Switching Line Module", brand: "infinera", mpn: "AOLX2-500-T4-1-C8", child: "optical-transport", image: { src: "/images/products/aolx2-500-t4-1-c8.jpg" }, price: 8100, condition: "Refurbished", position: 3, added: STOCK_ADDED, summary: "500Gb/s C-band super-channel line module for the Infinera DTN-X platform, with OTN switching and a tunable optical carrier group (OCG).",
      specs: [["Platform", "Infinera DTN-X"], ["Line capacity", "500Gb/s"], ["Function", "OTN switching line module"], ["Optical band", "C-band"], ["Tuning", "OCG tunable"], ["Alternate part numbers", "800-0666-001, CLEI WOTRC7MLAB"]] },
    { name: "IBM SAN64B-6 64-Port 32Gb Fibre Channel Switch", brand: "ibm", mpn: "8960-F64", child: "switches", image: { src: "/images/products/8960-f64.jpg" }, price: 9315, condition: "Refurbished", position: 4, added: STOCK_ADDED, summary: "1U Gen 6 Fibre Channel switch that scales from 24 to 64 ports at up to 32Gb/s, for high-performance SAN fabrics.",
      specs: [["Ports", "48 × 32Gb SFP+ + 4 × 128Gb QSFP (4 × 32Gb), up to 64"], ["Port speeds", "4, 8, 16 and 32Gb/s auto-sensing"], ["Protocol", "Gen 6 Fibre Channel"], ["Licensing", "Ports on Demand, 24-port base to 64 ports"], ["Form factor", "1U rack"], ["Model", "IBM Storage Networking SAN64B-6"]] },
    { name: "IBM SAN24B-6 24-Port 32Gb Fibre Channel Switch", brand: "ibm", mpn: "8960-F24", child: "switches", image: { src: "/images/products/8960-f24.jpg" }, price: 4995, condition: "Refurbished", position: 5, added: STOCK_ADDED, summary: "Entry-level 1U Gen 6 Fibre Channel switch with 8 to 24 ports at up to 32Gb/s, for small and mid-size SANs.",
      specs: [["Ports", "24 × 32Gb SFP+"], ["Port speeds", "4, 8, 16 and 32Gb/s (transceiver dependent)"], ["Protocol", "Gen 6 Fibre Channel"], ["Licensing", "Ports on Demand: 8, 16 or 24 ports"], ["Form factor", "1U rack"], ["Model", "IBM Storage Networking SAN24B-6"]] },
    { name: "Ericsson Radio 2217 B7 2600 MHz Remote Radio Unit", brand: "ericsson", mpn: "KRC161428/1", child: "radio-units", image: { src: "/images/products/krc161428-1.jpg" }, price: 1208.25, condition: "Refurbished", position: 6, added: STOCK_ADDED, summary: "Compact 2T2R macro radio for Band 7 (2600 MHz) LTE, with up to 2 × 40 W output.",
      specs: [["Model", "Radio 2217 B7"], ["Frequency band", "Band 7 (2600 MHz FDD)"], ["Transmit / receive", "2T2R"], ["Output power", "Up to 2 × 40 W"], ["LTE bandwidth", "Up to 40 MHz IBW"], ["Power supply", "-48V DC"], ["Enclosure", "Outdoor, IP65, -40 °C to +55 °C"], ["Alternate part number", "KRC 161 428/1"]] },
    { name: "Juniper QFX5200-32C 32-Port 100GbE QSFP28 Switch, Back-to-Front Airflow", brand: "juniper", mpn: "QFX5200-32C-AFI", child: "switches", image: { src: "/images/products/qfx5200-32c-afi.jpg" }, price: 3915, condition: "Refurbished", position: 7, added: STOCK_ADDED, summary: "1U data center spine and leaf switch with 32 × 100GbE QSFP28 ports and 6.4 Tbps of throughput.",
      specs: [["Ports", "32 × 100GbE QSFP28 (40/25/10GbE capable)"], ["Throughput", "3.2 Tbps (6.4 Tbps bidirectional)"], ["Forwarding rate", "3.2 Bpps"], ["Airflow", "Back-to-front (AFI)"], ["Power supplies", "850W AC, hot-swappable"], ["Operating system", "Junos OS"], ["Form factor", "1U rack"]] },
    { name: "Arista 7050CX3-32S 32-Port 100GbE QSFP Switch, Front-to-Rear Airflow", brand: "arista", mpn: "DCS-7050CX3-32S-F", child: "switches", image: { src: "/images/products/dcs-7050cx3-32s-f.jpg" }, price: 6743.25, condition: "Refurbished", position: 13, added: STOCK_ADDED, summary: "1U low-latency data center switch with 32 × 100GbE QSFP ports, 2 × 10GbE SFP+ and 6.4 Tbps of throughput.",
      specs: [["Ports", "32 × 100GbE QSFP100 + 2 × 10GbE SFP+"], ["Throughput", "6.4 Tbps"], ["Packet buffer", "32MB"], ["Latency", "From 800 ns"], ["Airflow", "Front-to-rear"], ["Operating system", "Arista EOS"], ["Form factor", "1U rack"]] },
    { name: "Dell EMC PowerSwitch S5248F-ON 48-Port 25GbE Switch with OS10 Perpetual Licence", brand: "dell", mpn: "S5248F-ON", child: "switches", image: { src: "/images/products/s5248f-on.jpg" }, price: 6750, condition: "Refurbished", position: 14, added: STOCK_ADDED, summary: "1U data center leaf switch with 48 × 25GbE, 4 × 100GbE and 2 × 200GbE ports, supplied with an OS10 perpetual licence.",
      specs: [["Ports", "48 × 25GbE SFP28 + 4 × 100GbE QSFP28 + 2 × 200GbE QSFP28-DD"], ["Switching capacity", "2.0 Tbps (4.0 Tbps full duplex)"], ["Forwarding rate", "1.9 Bpps"], ["Operating system", "Dell SmartFabric OS10, perpetual licence"], ["Form factor", "1U rack"]] },
  ]),
  ...inCategory("accessories", "ACC", [
    { name: "Dell 10GbE SFP+ to SFP+ Passive Copper Twinax Direct Attach Cable, 7m", brand: "dell", mpn: "MV799", child: "cables-converters", image: { src: "/images/products/mv799.jpg" }, price: 108, condition: "New", pinned: true, summary: "7-meter passive copper DAC for 10GbE links between switches, servers and storage: a low-power alternative to optical transceivers.",
      specs: [["Connectors", "SFP+ to SFP+"], ["Speed", "10GbE"], ["Cable type", "Passive copper twinax (DAC)"], ["Length", "7 m (23 ft)"], ["Alternate part numbers", "0MV799, Dell kit 470-AAVI"]] },
  ]),
].sort((a, b) => byPosition(a, b) || Number(Boolean(b.pinned)) - Number(Boolean(a.pinned))); // positioned, then pinned, first; SKUs are already assigned

/** Sort helper: products with a `position` first, in that order; the rest keep their order. */
export function byPosition(a: Product, b: Product) {
  return (a.position ?? Number.MAX_SAFE_INTEGER) - (b.position ?? Number.MAX_SAFE_INTEGER);
}

// ---------------------------------------------------------------------------
// Lookups
// ---------------------------------------------------------------------------

const productBySlug = new Map(products.map((product) => [product.slug, product]));
const categoryBySlug = new Map(categories.map((category) => [category.slug, category]));
const brandBySlug = new Map(brands.map((brand) => [brand.slug, brand]));

export function getProduct(slug: string) {
  return productBySlug.get(slug);
}
export function getCategory(slug: string) {
  return categoryBySlug.get(slug);
}
export function getChild(categorySlug: string, childSlug: string) {
  return getCategory(categorySlug)?.children.find((child) => child.slug === childSlug);
}
export function getBrand(slug: string) {
  return brandBySlug.get(slug);
}
export function brandName(slug: string) {
  return getBrand(slug)?.name ?? slug;
}
export function productsInCategory(slug: string) {
  return products.filter((product) => product.category === slug);
}
export function productsInChild(categorySlug: string, childSlug: string) {
  return products.filter((product) => product.category === categorySlug && product.child === childSlug);
}
export function productsByBrand(slug: string) {
  return products.filter((product) => product.brand === slug);
}
export function childName(product: Product) {
  return getChild(product.category, product.child)?.name ?? "";
}

export function discountPercent(product: Product): number | null {
  if (!product.compareAt || product.compareAt <= product.price) return null;
  return Math.round(((product.compareAt - product.price) / product.compareAt) * 100);
}

export function lowestPrice(list: Product[]) {
  return Math.min(...list.map((product) => product.price));
}

/** Shown as cart suggestions: featured products, or the positioned real stock. */
export const featuredProducts = products.filter((product) => product.featured || product.position !== undefined);
export const dealProducts = products
  .filter((product) => discountPercent(product) !== null && product.stock !== "out")
  .sort((a, b) => (discountPercent(b) ?? 0) - (discountPercent(a) ?? 0));
/** 0 when nothing is discounted (no product has a `compareAt` price above its price). */
export const maxDiscount = dealProducts.length ? Math.max(...dealProducts.map((product) => discountPercent(product) ?? 0)) : 0;
export const bestSellers = [...products].filter((p) => p.stock !== "out").sort((a, b) => b.sold - a.sold);
export const newArrivals = [...products].filter((p) => p.stock !== "out").sort((a, b) => b.added.localeCompare(a.added));

// ---------------------------------------------------------------------------
// Search (name, brand, part number, SKU, category)
// ---------------------------------------------------------------------------

function normalise(text: string) {
  return text.toLowerCase().replace(/[\s\-_/.]+/g, "");
}

const haystacks = new Map(
  products.map((product) => {
    const category = getCategory(product.category);
    const specValues = product.specs.map(([, value]) => value).join(" ");
    const text = `${product.name} ${brandName(product.brand)} ${product.mpn} ${product.sku} ${category?.name ?? ""} ${childName(product)} ${product.summary} ${specValues}`.toLowerCase();
    return [product.slug, { text, compact: normalise(`${product.mpn} ${product.sku}`) }];
  }),
);

/**
 * Every word must appear in the product's text. Part numbers also match with dashes and
 * spaces ignored, so "qfx5200" and "QFX 5200-32C" both find QFX5200-32C-AFI.
 */
export function searchProducts(query: string, categorySlug?: string): Product[] {
  const q = query.toLowerCase().trim();
  const pool = categorySlug ? productsInCategory(categorySlug) : products;
  if (!q) return pool;
  const terms = q.split(/\s+/).filter(Boolean);
  const compactQuery = normalise(q);
  return pool.filter((product) => {
    const entry = haystacks.get(product.slug);
    if (!entry) return false;
    if (compactQuery.length >= 4 && entry.compact.includes(compactQuery)) return true;
    return terms.every((term) => entry.text.includes(term));
  });
}

/** True when the query looks like a part number rather than words. */
export function looksLikePartNumber(query: string) {
  const q = query.trim();
  return q.length >= 4 && /\d/.test(q) && !/\s/.test(q);
}

export function searchCategories(query: string) {
  const q = query.toLowerCase().trim();
  if (!q) return [];
  return categories.filter(
    (category) => category.name.toLowerCase().includes(q) || category.children.some((child) => child.name.toLowerCase().includes(q)),
  );
}

export function searchBrands(query: string) {
  const q = query.toLowerCase().trim();
  if (!q) return [];
  return brands.filter((brand) => brand.name.toLowerCase().startsWith(q));
}
