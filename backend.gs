/* 
  RFE STORE BACKEND - FOAM EQUIPMENT & SERVICE
  
  FEATURES:
  - Serves images via direct Google Drive links.
  - Multi-layer caching (Memory -> Cache -> Properties) for instant responses.
  - Handles E-commerce Orders and Leads.
  - CMS for Blog Posts.
  
  INSTRUCTIONS:
  1. Run 'setup()' once to create folders/sheets.
  2. If you add new images and they don't load, run 'fixPermissions()'.
  3. Deploy as Web App (New Version).
*/

// --- CONFIGURATION ---
var SPREADSHEET_ID = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');

const ROOT_FOLDER_NAME = "RFE Store Assets";
const SHEET_NAME = "RFE Store Data";
const CACHE_KEY = "site_assets_v8"; // Increment to invalidate old caches
const PROP_KEY = "site_assets_snapshot"; // Persistent storage key

// MAPPING: Frontend Key -> Folder Name in Drive
const SITE_ASSETS_MAP = {
  'hero_bg':       '01 - Home Hero Image',
  'catalog_hero':  '02 - Catalog Hero Image',
  'blog_hero':     '03 - Blog Hero Image',
  'contact_bg':    '04 - Contact Section Background',
  'about_hero':    '05 - About Us Hero Image'
};

const PRODUCTS = [
  "Pro-Force Air Purge Gun",
  "R-10 Air Proportioner", 
  "Heated Hose Assembly (50ft)",
  "Turn-Key Mobile Spray Rig",
  "R2 Transfer Pump",
  "Gun Service Kit (O-Rings)"
];

// --- API HANDLERS ---

function doGet(e) {
  // 1. Try CacheService (Fastest, ~50ms)
  const cache = CacheService.getScriptCache();
  const cachedResult = cache.get(CACHE_KEY);
  
  if (cachedResult) {
    return handleCORS(JSON.parse(cachedResult));
  }

  // 2. Try PropertiesService (Persistent, ~200ms)
  // This prevents recalculating folders if CacheService evicted the key
  const propResult = PropertiesService.getScriptProperties().getProperty(PROP_KEY);
  if (propResult) {
    // Repopulate CacheService for next time
    cache.put(CACHE_KEY, propResult, 21600); // 6 hours
    return handleCORS(JSON.parse(propResult));
  }

  // 3. Cold Start (Slow, ~2-5s)
  // Only runs if both Cache and Properties are empty (e.g. first run or manual reset)
  const assets = getAllAssets();
  const response = {
    status: 'success',
    assets: assets,
    timestamp: new Date().toISOString()
  };
  
  const payload = JSON.stringify(response);
  
  // Save to both caches
  try {
    cache.put(CACHE_KEY, payload, 21600);
    PropertiesService.getScriptProperties().setProperty(PROP_KEY, payload);
  } catch (e) {
    console.error("Payload too large for cache/properties", e);
  }

  return handleCORS(response);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.tryLock(10000);

  try {
    const data = JSON.parse(e.postData.contents);
    const action = data.action || data.type;

    if (action === 'order') {
      return handleOrder(data);
    } else if (action === 'lead') {
      return handleLead(data);
    } else {
      return handleCORS({ status: 'error', message: 'Unknown action' });
    }
  } catch (error) {
    return handleCORS({ status: 'error', message: error.toString() });
  } finally {
    lock.releaseLock();
  }
}

function doOptions(e) {
  return handleCORS({}); 
}

// --- SETUP & MAINTENANCE ---

function setup() {
  const drive = DriveApp;
  
  // 1. Root Folder
  const rootIter = drive.getFoldersByName(ROOT_FOLDER_NAME);
  let rootFolder;
  if (rootIter.hasNext()) {
    rootFolder = rootIter.next();
  } else {
    rootFolder = drive.createFolder(ROOT_FOLDER_NAME);
  }
  PropertiesService.getScriptProperties().setProperty('ROOT_FOLDER_ID', rootFolder.getId());
  
  // 2. Subfolders
  const assetsFolder = getOrCreateSubFolder(rootFolder, "Site Assets");
  for (let key in SITE_ASSETS_MAP) {
    getOrCreateSubFolder(assetsFolder, SITE_ASSETS_MAP[key]);
  }

  const productsFolder = getOrCreateSubFolder(rootFolder, "Product Images");
  PRODUCTS.forEach(productName => {
    const safeName = productName.replace(/[^a-zA-Z0-9 ]/g, "");
    getOrCreateSubFolder(productsFolder, safeName);
  });

  getOrCreateSubFolder(rootFolder, "Blog Images");

  // 3. Sheets
  let ss;
  const files = rootFolder.getFilesByName(SHEET_NAME);
  if (files.hasNext()) {
    ss = SpreadsheetApp.open(files.next());
  } else {
    ss = SpreadsheetApp.create(SHEET_NAME);
    const file = DriveApp.getFileById(ss.getId());
    file.moveTo(rootFolder);
  }
  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', ss.getId());

  setupOrdersSheet(ss);
  setupLeadsSheet(ss);
  setupBlogPostsSheet(ss); 
  
  // 4. Initial Permissions Fix & Cache Build
  fixPermissions(); // Sets everything to public once
  refreshCache();   // Builds the cache immediately

  return "Setup Complete. Folders created, permissions set, cache built.";
}

// Run this manually if you add new images and they aren't loading!
function fixPermissions() {
  const rootId = PropertiesService.getScriptProperties().getProperty('ROOT_FOLDER_ID');
  if (!rootId) return "No Root ID";
  const root = DriveApp.getFolderById(rootId);
  
  // Recursive permission setting is slow, so we just do it for key folders known to host images
  // Root
  root.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  
  const folders = root.getFolders();
  while (folders.hasNext()) {
    const f = folders.next();
    f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    // Deep dive for product images
    if (f.getName() === "Product Images" || f.getName() === "Site Assets") {
      const subs = f.getFolders();
      while (subs.hasNext()) {
        const sub = subs.next();
        sub.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        const files = sub.getFiles();
        while (files.hasNext()) {
          files.next().setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        }
      }
    } else {
      // Blog Images directly in folder
      const files = f.getFiles();
      while (files.hasNext()) {
        files.next().setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      }
    }
  }
  return "Permissions Fixed.";
}

// Run this manually to force an update of the website data
function refreshCache() {
  const assets = getAllAssets();
  const response = {
    status: 'success',
    assets: assets,
    timestamp: new Date().toISOString()
  };
  const payload = JSON.stringify(response);
  CacheService.getScriptCache().put(CACHE_KEY, payload, 21600);
  PropertiesService.getScriptProperties().setProperty(PROP_KEY, payload);
  return "Cache Refreshed.";
}

// --- DATA FETCHING (READ ONLY - NO WRITES) ---

function getAllAssets() {
  const rootId = PropertiesService.getScriptProperties().getProperty('ROOT_FOLDER_ID');
  if (!rootId) return { error: "Setup not run" };
  
  const rootFolder = DriveApp.getFolderById(rootId);
  const assets = {
    site: {},
    products: {},
    blogPosts: []
  };

  // 1. Site Assets
  const assetsFolderIter = rootFolder.getFoldersByName("Site Assets");
  if (assetsFolderIter.hasNext()) {
    const assetsFolder = assetsFolderIter.next();
    for (let key in SITE_ASSETS_MAP) {
      const folderName = SITE_ASSETS_MAP[key];
      const folders = assetsFolder.getFoldersByName(folderName);
      if (folders.hasNext()) {
        const folder = folders.next();
        const files = folder.getFiles();
        if (files.hasNext()) {
           const file = files.next();
           // REMOVED: file.setSharing(...) - drastically improves speed
           assets.site[key] = `https://drive.google.com/thumbnail?sz=w1920&id=${file.getId()}`;
        }
      }
    }
  }

  // 2. Product Assets
  const productsFolderIter = rootFolder.getFoldersByName("Product Images");
  if (productsFolderIter.hasNext()) {
    const mainProdFolder = productsFolderIter.next();
    const subFolders = mainProdFolder.getFolders();
    while (subFolders.hasNext()) {
      const folder = subFolders.next();
      const files = folder.getFiles();
      if (files.hasNext()) {
        const rawName = folder.getName();
        const safeName = rawName.replace(/[^a-zA-Z0-9 ]/g, "");
        const file = files.next();
        assets.products[safeName] = `https://drive.google.com/thumbnail?sz=w1000&id=${file.getId()}`;
      }
    }
  }

  // 3. Blog Posts
  assets.blogPosts = getBlogPostsData(rootFolder);

  return assets;
}

function getBlogPostsData(rootFolder) {
  const ssId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  const ss = SpreadsheetApp.openById(ssId);
  const sheet = ss.getSheetByName("Blog Posts");
  if (!sheet) return [];

  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return []; 
  
  const data = sheet.getRange(2, 1, lastRow - 1, 7).getValues();
  
  // Pre-fetch blog images map
  const blogImages = {};
  const blogImgFolders = rootFolder.getFoldersByName("Blog Images");
  if (blogImgFolders.hasNext()) {
    const folder = blogImgFolders.next();
    const files = folder.getFiles();
    while (files.hasNext()) {
      const file = files.next();
      // REMOVED: file.setSharing(...)
      blogImages[file.getName()] = `https://drive.google.com/thumbnail?sz=w800&id=${file.getId()}`;
    }
  }

  return data.map(row => {
    const [id, title, date, author, excerpt, imageName, tags] = row;
    
    let imageUrl = "";
    if (imageName && blogImages[imageName]) {
      imageUrl = blogImages[imageName];
    } else if (imageName && imageName.trim() !== "") {
       const foundKey = Object.keys(blogImages).find(k => k.indexOf(imageName) > -1);
       if (foundKey) imageUrl = blogImages[foundKey];
    }

    let dateStr = date;
    if (Object.prototype.toString.call(date) === '[object Date]') {
       dateStr = Utilities.formatDate(date, Session.getScriptTimeZone(), "MMMMM d, yyyy");
    }

    return {
      id: id,
      title: title,
      date: dateStr,
      author: author,
      excerpt: excerpt,
      image: imageUrl,
      tags: tags ? tags.split(",").map(t => t.trim()) : []
    };
  });
}

// --- HELPERS ---

function handleOrder(data) {
  const ssId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  const ss = SpreadsheetApp.openById(ssId);
  const sheet = ss.getSheetByName("Orders");
  
  const orderId = 'ORD-' + Math.floor(Math.random() * 1000000);
  
  let addressStr = "";
  if (typeof data.shippingAddress === 'object') {
     addressStr = `${data.shippingAddress.address1}, ${data.shippingAddress.address2 || ''}, ${data.shippingAddress.city}, ${data.shippingAddress.state} ${data.shippingAddress.zip}, ${data.shippingAddress.country}`;
  } else {
     addressStr = data.shippingAddress || "N/A";
  }

  sheet.appendRow([
    new Date(),
    orderId,
    data.customerName || "Guest",
    data.email,
    data.phone || "",
    addressStr,
    data.total,
    JSON.stringify(data.items),
    "New"
  ]);

  return handleCORS({ 
    status: 'success', 
    message: 'Order Placed',
    orderId: orderId 
  });
}

function handleLead(data) {
  const ssId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  const ss = SpreadsheetApp.openById(ssId);
  const sheet = ss.getSheetByName("Leads");
  
  sheet.appendRow([
    "New",
    new Date(),
    data.name,
    data.email,
    data.phone || "",
    data.company || "",
    data.message,
    data.type || "Inquiry"
  ]);
  
  return handleCORS({ status: 'success', message: 'Lead Captured' });
}

function getOrCreateSubFolder(parent, name) {
  const folders = parent.getFoldersByName(name);
  if (folders.hasNext()) {
    return folders.next();
  } else {
    return parent.createFolder(name);
  }
}

function setupOrdersSheet(ss) {
  let sheet = ss.getSheetByName("Orders");
  if (!sheet) {
    sheet = ss.insertSheet("Orders");
    sheet.appendRow(["Timestamp", "Order ID", "Customer Name", "Email", "Phone", "Shipping Address", "Total Amount", "Items JSON", "Status"]);
    sheet.setFrozenRows(1);
    sheet.getRange("A1:I1").setFontWeight("bold").setBackground("#E60012").setFontColor("#FFFFFF");
  }
}

function setupLeadsSheet(ss) {
  let sheet = ss.getSheetByName("Leads");
  if (!sheet) {
    sheet = ss.insertSheet("Leads");
    sheet.appendRow(["Status", "Date", "Name", "Email", "Phone", "Company", "Message", "Type"]);
    sheet.setFrozenRows(1);
    sheet.getRange("A1:H1").setFontWeight("bold").setBackground("#FFED00").setFontColor("#000000");
    var rule = SpreadsheetApp.newDataValidation().requireValueInList(['New', 'Contacted', 'Closed'], true).build();
    sheet.getRange("A2:A1000").setDataValidation(rule);
  }
}

function setupBlogPostsSheet(ss) {
  let sheet = ss.getSheetByName("Blog Posts");
  if (!sheet) {
    sheet = ss.insertSheet("Blog Posts");
    sheet.appendRow(["ID", "Title", "Date", "Author", "Excerpt", "Image Filename (Drive)", "Tags (comma separated)"]);
    sheet.setFrozenRows(1);
    sheet.getRange("A1:G1").setFontWeight("bold").setBackground("#111827").setFontColor("#FFFFFF");
    sheet.appendRow([
      1, 
      "Welcome to the RFE Blog", 
      new Date(), 
      "RFE Team", 
      "We are excited to launch our new online resource center. Check back here for maintenance tips, software updates, and industry news.", 
      "", 
      "Announcement"
    ]);
  }
}

function handleCORS(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}