import { createClient } from "@supabase/supabase-js";

const defaultSupabaseUrl = "https://mqsujxzsjqktljuluchi.supabase.co";
const defaultSupabaseAnonKey =
  "sb_publishable_gSvnKf2qCMZhPeKKVa42GA_SJu5qX3o";

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");
const refundWebhookUrl = (import.meta.env.VITE_REFUND_WEBHOOK_URL ?? "").trim();
const loginPath = import.meta.env.VITE_LOGIN_PATH ?? "/api/login";
const menuItemsPath = import.meta.env.VITE_MENU_ITEMS_PATH ?? "/api/menu-items";
const menuCategoriesPath = import.meta.env.VITE_MENU_CATEGORIES_PATH ?? "/api/menu-categories";
const notificationEmailPath = import.meta.env.VITE_NOTIFICATION_EMAIL_PATH ?? "/api/notifications/email";
const notificationSmsPath = import.meta.env.VITE_NOTIFICATION_SMS_PATH ?? "/api/notifications/sms";
const paymongoPaymentIntentPath = import.meta.env.VITE_PAYMONGO_PAYMENT_INTENT_PATH ?? "/api/paymongo/payment-intents";
const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? defaultSupabaseUrl).trim();
const supabaseKey = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ??
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
  defaultSupabaseAnonKey
).trim();
const menuTableCandidates = (import.meta.env.VITE_MENU_TABLE_CANDIDATES ?? "menu")
  .split(",")
  .map((tableName) => tableName.trim())
  .filter(Boolean);
const menuIdColumnCandidates = (import.meta.env.VITE_MENU_ID_COLUMN_CANDIDATES ?? "menu_id,id,menuId")
  .split(",")
  .map((columnName) => columnName.trim())
  .filter(Boolean);
const categoryTableCandidates = (import.meta.env.VITE_CATEGORY_TABLE_CANDIDATES ?? "categories,category,Categories")
  .split(",")
  .map((tableName) => tableName.trim())
  .filter(Boolean);
const itemCategoryTableCandidates = (
  import.meta.env.VITE_ITEM_CATEGORY_TABLE_CANDIDATES ?? "item_categories,item_category,Item_Categories,itemCategories"
)
  .split(",")
  .map((tableName) => tableName.trim())
  .filter(Boolean);
const inventoryTableCandidates = (
  import.meta.env.VITE_INVENTORY_TABLE_CANDIDATES ?? "inventory,Inventory,inventories,inventory_items,inventory_item,stock,stocks"
)
  .split(",")
  .map((tableName) => tableName.trim())
  .filter(Boolean);
const primaryInventoryTableName = (import.meta.env.VITE_INVENTORY_PRIMARY_TABLE ?? "inventory").trim() || "inventory";
const itemTableCandidates = (
  import.meta.env.VITE_ITEM_TABLE_CANDIDATES ?? "item,items,Item,Items,menu,Menu"
)
  .split(",")
  .map((tableName) => tableName.trim())
  .filter(Boolean);
const supplierTableCandidates = (
  import.meta.env.VITE_SUPPLIER_TABLE_CANDIDATES ?? "suppliers,Suppliers,supplier,vendors,vendor"
)
  .split(",")
  .map((tableName) => tableName.trim())
  .filter(Boolean);
const orderTableCandidates = (import.meta.env.VITE_ORDER_TABLE_CANDIDATES ?? "orders")
  .split(",")
  .map((tableName) => tableName.trim())
  .filter(Boolean);
const orderDateColumnCandidates = (
  import.meta.env.VITE_ORDER_DATE_COLUMN_CANDIDATES ?? "created_at,createdAt,order_date,ordered_at,date_created"
)
  .split(",")
  .map((columnName) => columnName.trim())
  .filter(Boolean);
const orderTotalAmountColumnCandidates = (
  import.meta.env.VITE_ORDER_TOTAL_COLUMN_CANDIDATES ??
  "total_amount,grand_total,total,subtotal_amount,subtotal,amount,paid_amount,delivered_total_amount"
)
  .split(",")
  .map((columnName) => columnName.trim())
  .filter(Boolean);
const orderCashierNameColumnCandidates = (
  import.meta.env.VITE_ORDER_CASHIER_NAME_COLUMNS ?? "cashier_name,cashierName,cashier,processed_by,handled_by"
)
  .split(",")
  .map((columnName) => columnName.trim())
  .filter(Boolean);
const orderCashierIdColumnCandidates = (
  import.meta.env.VITE_ORDER_CASHIER_ID_COLUMNS ?? "cashier_id,cashierId,user_id,users_id,id_user"
)
  .split(",")
  .map((columnName) => columnName.trim())
  .filter(Boolean);
const orderServiceTypeColumnCandidates = (
  import.meta.env.VITE_ORDER_SERVICE_TYPE_COLUMNS ?? "service_type,order_type,fulfillment_type"
)
  .split(",")
  .map((columnName) => columnName.trim())
  .filter(Boolean);
const orderStatusColumnCandidates = (
  import.meta.env.VITE_ORDER_STATUS_COLUMNS ?? "order_status,status,payment_status"
)
  .split(",")
  .map((columnName) => columnName.trim())
  .filter(Boolean);
const orderSourceColumnCandidates = (
  import.meta.env.VITE_ORDER_SOURCE_COLUMNS ?? "source,channel,origin"
)
  .split(",")
  .map((columnName) => columnName.trim())
  .filter(Boolean);
const orderIdColumnCandidates = (
  import.meta.env.VITE_ORDER_ID_COLUMNS ?? "id,order_id,orders_id,id_order,orderId,reference,order_reference"
)
  .split(",")
  .map((columnName) => columnName.trim())
  .filter(Boolean);
const orderItemTableCandidates = (
  import.meta.env.VITE_ORDER_ITEM_TABLE_CANDIDATES ?? "order_item,order-item,order_items,order-items,Order_Item,OrderItems"
)
  .split(",")
  .map((tableName) => tableName.trim())
  .filter(Boolean);
const orderItemDateColumnCandidates = (
  import.meta.env.VITE_ORDER_ITEM_DATE_COLUMN_CANDIDATES ?? "created_at,createdAt,order_date,ordered_at,date_created"
)
  .split(",")
  .map((columnName) => columnName.trim())
  .filter(Boolean);
const orderItemTotalAmountColumnCandidates = (
  import.meta.env.VITE_ORDER_ITEM_TOTAL_COLUMN_CANDIDATES ??
  "line_total,total_amount,subtotal,sumbtotal,sub_total,subTotal,total,amount,item_total,extended_price,grand_total"
)
  .split(",")
  .map((columnName) => columnName.trim())
  .filter(Boolean);
const orderItemUnitPriceColumnCandidates = (
  import.meta.env.VITE_ORDER_ITEM_UNIT_PRICE_COLUMN_CANDIDATES ?? "unit_price,price,item_price,selling_price"
)
  .split(",")
  .map((columnName) => columnName.trim())
  .filter(Boolean);
const orderItemQuantityColumnCandidates = (
  import.meta.env.VITE_ORDER_ITEM_QUANTITY_COLUMN_CANDIDATES ?? "quantity,qty,item_qty"
)
  .split(",")
  .map((columnName) => columnName.trim())
  .filter(Boolean);
const orderItemOrderIdColumnCandidates = (
  import.meta.env.VITE_ORDER_ITEM_ORDER_ID_COLUMNS ?? "order_id,orders_id,id_order,orderId,order"
)
  .split(",")
  .map((columnName) => columnName.trim())
  .filter(Boolean);
const orderItemNameColumnCandidates = (
  import.meta.env.VITE_ORDER_ITEM_NAME_COLUMN_CANDIDATES ?? "item_name,menu_name,product_name,name,title,item"
)
  .split(",")
  .map((columnName) => columnName.trim())
  .filter(Boolean);
const orderItemItemIdColumnCandidates = (
  import.meta.env.VITE_ORDER_ITEM_ITEM_ID_COLUMNS ?? "menu_id,menuId,item_id,product_id"
)
  .split(",")
  .map((columnName) => columnName.trim())
  .filter(Boolean);
const orderItemJsonItemsColumnCandidates = (
  import.meta.env.VITE_ORDER_ITEM_JSON_ITEMS_COLUMNS ?? "order_items_json,items_json,line_items_json,menu_items_json"
)
  .split(",")
  .map((columnName) => columnName.trim())
  .filter(Boolean);
const orderItemSummaryItemsColumnCandidates = (
  import.meta.env.VITE_ORDER_ITEM_SUMMARY_ITEMS_COLUMNS ??
  "order_items,items,item_names,menu_names,order_notes,notes,customer_notes"
)
  .split(",")
  .map((columnName) => columnName.trim())
  .filter(Boolean);
const orderItemCashierNameColumnCandidates = (
  import.meta.env.VITE_ORDER_ITEM_CASHIER_NAME_COLUMNS ?? "cashier_name,cashierName,cashier,processed_by,handled_by"
)
  .split(",")
  .map((columnName) => columnName.trim())
  .filter(Boolean);
const orderItemCashierIdColumnCandidates = (
  import.meta.env.VITE_ORDER_ITEM_CASHIER_ID_COLUMNS ?? "cashier_id,cashierId,user_id,users_id,id_user"
)
  .split(",")
  .map((columnName) => columnName.trim())
  .filter(Boolean);
const orderItemStatusColumnCandidates = (
  import.meta.env.VITE_ORDER_ITEM_STATUS_COLUMNS ?? "order_status,status,payment_status"
)
  .split(",")
  .map((columnName) => columnName.trim())
  .filter(Boolean);
const orderItemSourceColumnCandidates = (
  import.meta.env.VITE_ORDER_ITEM_SOURCE_COLUMNS ?? "source,channel,origin,service_type,order_type"
)
  .split(",")
  .map((columnName) => columnName.trim())
  .filter(Boolean);
const configuredCustomerRoleIds = Array.from(
  new Set(
    String(import.meta.env.VITE_CUSTOMER_ROLE_IDS ?? import.meta.env.VITE_CUSTOMER_ROLE_ID ?? "2,4")
      .split(",")
      .map((value) => Number(value.trim()))
      .filter((value) => Number.isFinite(value) && value > 0),
  ),
);
const configuredRiderRoleIds = Array.from(
  new Set(
    String(import.meta.env.VITE_RIDER_ROLE_IDS ?? import.meta.env.VITE_RIDER_ROLE_ID ?? "3")
      .split(",")
      .map((value) => Number(value.trim()))
      .filter((value) => Number.isFinite(value) && value > 0),
  ),
);
const configuredCashierRoleIds = Array.from(
  new Set(
    String(import.meta.env.VITE_CASHIER_ROLE_IDS ?? import.meta.env.VITE_CASHIER_ROLE_ID ?? "5")
      .split(",")
      .map((value) => Number(value.trim()))
      .filter((value) => Number.isFinite(value) && value > 0),
  ),
);
const cashierTableCandidates = (import.meta.env.VITE_CASHIER_TABLE_CANDIDATES ?? "cashier,cashiers,Cashier,Cashiers")
  .split(",")
  .map((tableName) => tableName.trim())
  .filter(Boolean);
const cashierEmployeeCodeColumnCandidates = (
  import.meta.env.VITE_CASHIER_EMPLOYEE_CODE_COLUMNS ?? "employee_code,employeeCode,cashier_code,code"
)
  .split(",")
  .map((columnName) => columnName.trim())
  .filter(Boolean);
const userEmployeeCodeColumnCandidates = (
  import.meta.env.VITE_USER_EMPLOYEE_CODE_COLUMNS ?? "employee_code,employeeCode,cashier_code,code"
)
  .split(",")
  .map((columnName) => columnName.trim())
  .filter(Boolean);
const cashierEmailColumnCandidates = (
  import.meta.env.VITE_CASHIER_EMAIL_COLUMNS ?? "email,user_email,cashier_email,emailAddress,email_address"
)
  .split(",")
  .map((columnName) => columnName.trim())
  .filter(Boolean);
const cashierUserIdColumnCandidates = (
  import.meta.env.VITE_CASHIER_USER_ID_COLUMNS ?? "user_id,users_id,id_user,userId,id"
)
  .split(",")
  .map((columnName) => columnName.trim())
  .filter(Boolean);
const profileImageBucketCandidates = (
  import.meta.env.VITE_PROFILE_IMAGE_BUCKET_CANDIDATES ??
  import.meta.env.VITE_PROFILE_IMAGE_BUCKET ??
  "profile-image,profile-images,profiles,avatars"
)
  .split(",")
  .map((bucketName) => bucketName.trim())
  .filter(Boolean);
let cachedResolvedCustomerRoleId = null;
let cachedResolvedRiderRoleId = null;
let cachedResolvedCashierRoleId = null;
const queryResultCache = new Map();
const inflightQueryRequests = new Map();
const menuQueryCacheTtlMs = Math.max(1000, Number(import.meta.env.VITE_MENU_QUERY_CACHE_TTL_MS ?? 20000) || 20000);
const categoryQueryCacheTtlMs = Math.max(
  1000,
  Number(import.meta.env.VITE_CATEGORY_QUERY_CACHE_TTL_MS ?? 20000) || 20000,
);
const inventoryQueryCacheTtlMs = Math.max(
  1000,
  Number(import.meta.env.VITE_INVENTORY_QUERY_CACHE_TTL_MS ?? 12000) || 12000,
);

function readCachedQueryValue(cacheKey, ttlMs) {
  const cacheEntry = queryResultCache.get(cacheKey);
  if (!cacheEntry) {
    return null;
  }

  if (Date.now() - cacheEntry.cachedAt > ttlMs) {
    return null;
  }

  return cacheEntry.value;
}

function writeCachedQueryValue(cacheKey, value) {
  queryResultCache.set(cacheKey, {
    value,
    cachedAt: Date.now(),
  });
}

async function runCachedQuery(cacheKey, runQuery, { ttlMs = 5000, shouldCache = () => true } = {}) {
  const freshValue = readCachedQueryValue(cacheKey, ttlMs);
  if (freshValue !== null) {
    return freshValue;
  }

  const inflightRequest = inflightQueryRequests.get(cacheKey);
  if (inflightRequest) {
    return inflightRequest;
  }

  const pendingRequest = (async () => {
    const response = await runQuery();
    if (shouldCache(response)) {
      writeCachedQueryValue(cacheKey, response);
    }
    return response;
  })();

  inflightQueryRequests.set(cacheKey, pendingRequest);

  try {
    return await pendingRequest;
  } finally {
    inflightQueryRequests.delete(cacheKey);
  }
}

const supabase =
  supabaseUrl && supabaseKey
    ? createClient(supabaseUrl, supabaseKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      })
    : null;

// Diagnostic function to test Supabase connectivity
export async function testSupabaseConnection() {
  console.log("🧪 Testing Supabase Connection...");
  console.log("URL:", supabaseUrl);
  console.log("Key present:", !!supabaseKey);
  
  if (!supabase) {
    console.error("❌ Supabase client not initialized");
    return { connected: false, error: "Supabase client not initialized" };
  }

  try {
    // Try a simple query on each candidate table
    for (const tableName of inventoryTableCandidates) {
      console.log(`Testing table: ${tableName}...`);
      const { data, error, status } = await supabase
        .from(tableName)
        .select("*")
        .limit(1);
      
      console.log(`  Status: ${status}, Error: ${error?.message || "none"}, Data: ${data ? data.length : 0} rows`);
      
      if (!error && data) {
        return { connected: true, error: null, workingTable: tableName };
      }
    }
    
    return { connected: false, error: "No tables accessible" };
  } catch (err) {
    console.error("❌ Connection test failed:", err);
    return { connected: false, error: err?.message };
  }
}

async function selectMenuItemsFromTable(tableName) {
  const orderCandidates = ["menu_id", "id", "created_at"];
  let lastMissingColumnError = null;

  for (const orderColumn of orderCandidates) {
    // Try with full relationships: Product + Category
    let result = await supabase
      .from(tableName)
      .select("*, Product(*), product(*), products(*), Products(*), item(*), Item(*), menu(*), Menu(*), categories(*), category(*), Category(*), product_category(*)")
      .order(orderColumn, { ascending: true });

    // If relationship fails, try with just categories
    if (result.error) {
      result = await supabase
        .from(tableName)
        .select("*, categories(*), category(*), Category(*), product_category(*)")
        .order(orderColumn, { ascending: true });
    }

    // If still fails, try basic select
    if (result.error) {
      result = await supabase
        .from(tableName)
        .select("*")
        .order(orderColumn, { ascending: true });
    }

    const { data, error } = result;

    if (!error) {
      return {
        data,
        error: null,
      };
    }

    if (isSupabaseMissingColumnError(error, orderColumn)) {
      lastMissingColumnError = error;
      continue;
    }

    return {
      data: [],
      error,
    };
  }

  if (lastMissingColumnError) {
    // Try with category relationship
    let result = await supabase
      .from(tableName)
      .select("*, categories(*), category(*), Category(*), product_category(*)");

    // If relationship fails, try without it
    if (result.error) {
      result = await supabase.from(tableName).select("*");
    }

    const { data, error } = result;

    return {
      data: Array.isArray(data) ? data : [],
      error: error ?? null,
    };
  }

  return {
    data: [],
    error: null,
  };
}

async function insertMenuItemIntoTable(tableName, payload) {
  return supabase.from(tableName).insert(payload).select("*").single();
}

async function updateMenuItemInTableByColumn(tableName, columnName, menuId, payload) {
  return supabase.from(tableName).update(payload).eq(columnName, menuId).select("*");
}

async function selectMenuItemFromTableByColumn(tableName, columnName, menuId) {
  return supabase.from(tableName).select(columnName).eq(columnName, menuId).limit(1);
}

async function deleteMenuItemFromTableByColumn(tableName, columnName, menuId) {
  return supabase.from(tableName).delete().eq(columnName, menuId).select("*");
}

async function deleteMenuItemsByCategoryFromTable(tableName, categoryId) {
  return supabase.from(tableName).delete().eq("category_id", categoryId);
}

async function clearInventoryMenuReferencesByColumn(tableName, columnName, referenceValue) {
  let updatePayload = {
    [columnName]: null,
    updated_at: new Date().toISOString(),
  };

  for (let retry = 0; retry < 12; retry += 1) {
    const { data, error } = await supabase
      .from(tableName)
      .update(updatePayload)
      .eq(columnName, referenceValue)
      .select();

    if (!error) {
      return {
        clearedCount: Array.isArray(data) ? data.length : 0,
        error: null,
      };
    }

    if (isSupabaseMissingTableError(error, tableName) || isSupabaseMissingColumnError(error, columnName)) {
      return {
        clearedCount: 0,
        error,
      };
    }

    const loweredMessage = String(error?.message ?? "").toLowerCase();

    if (loweredMessage.includes("null value in column")) {
      const deleteResult = await supabase
        .from(tableName)
        .delete()
        .eq(columnName, referenceValue)
        .select();

      if (!deleteResult.error) {
        return {
          clearedCount: Array.isArray(deleteResult.data) ? deleteResult.data.length : 0,
          error: null,
        };
      }

      return {
        clearedCount: 0,
        error: deleteResult.error,
      };
    }

    const nextPayload = stripUnknownColumnFromPayload(updatePayload, error);
    if (nextPayload) {
      updatePayload = nextPayload;
      continue;
    }

    return {
      clearedCount: 0,
      error,
    };
  }

  return {
    clearedCount: 0,
    error: {
      message: `Unable to clear references in ${tableName}.${columnName}.`,
    },
  };
}

async function clearInventoryReferencesForMenuDelete(referenceValue) {
  const normalizedReferenceValue = String(referenceValue ?? "").trim();

  if (!normalizedReferenceValue) {
    return {
      success: false,
      clearedCount: 0,
      message: "No reference value provided.",
    };
  }

  const inventoryReferenceColumns = [
    "menu_id",
    "menuId",
    "item_id",
    "itemId",
    "product_id",
    "productId",
    "id_menu",
    "menu",
    "categories_id",
    "categoriesId",
    "menu_category_id",
    "menuCategoryId",
  ];

  const tableCandidates = inventoryTableCandidates.includes("inventory_items")
    ? ["inventory_items", ...inventoryTableCandidates.filter((tableName) => tableName !== "inventory_items")]
    : inventoryTableCandidates;

  const attempts = [];
  let clearedCount = 0;
  let matchedStructure = false;

  for (const tableName of tableCandidates) {
    for (const columnName of inventoryReferenceColumns) {
      const { clearedCount: columnClearedCount, error } = await clearInventoryMenuReferencesByColumn(
        tableName,
        columnName,
        referenceValue,
      );

      if (!error) {
        matchedStructure = true;
        clearedCount += columnClearedCount;
        continue;
      }

      if (isSupabaseMissingTableError(error, tableName) || isSupabaseMissingColumnError(error, columnName)) {
        continue;
      }

      attempts.push({
        tableName,
        message: `${columnName}: ${error?.message ?? "Unknown error"}`,
      });
    }
  }

  if (attempts.length > 0) {
    return {
      success: false,
      clearedCount,
      message: attempts.map((attempt) => `${attempt.tableName}: ${attempt.message}`).join(" | "),
    };
  }

  return {
    success: matchedStructure || clearedCount > 0,
    clearedCount,
    message: "",
  };
}

async function selectCategoriesFromTable(tableName) {
  return supabase.from(tableName).select("*");
}

async function insertCategoryIntoTable(tableName, payload) {
  return supabase.from(tableName).insert(payload).select("category_id, name").single();
}

async function updateCategoryInTable(tableName, categoryId, payload) {
  return supabase.from(tableName).update(payload).eq("category_id", categoryId).select("category_id, name").single();
}

async function deleteCategoryFromTable(tableName, categoryId) {
  return supabase.from(tableName).delete().eq("category_id", categoryId);
}

async function selectMenuItemsWithFallback() {
  const attempts = [];
  const successfulEmptyTables = [];

  for (const tableName of menuTableCandidates) {
    const { data, error } = await selectMenuItemsFromTable(tableName);

    if (!error) {
      const rows = Array.isArray(data) ? data : [];

      if (rows.length === 0) {
        successfulEmptyTables.push(tableName);
        continue;
      }

      return {
        data: rows,
        error: null,
      };
    }

    attempts.push({
      tableName,
      message: error?.message ?? "Unknown error",
    });
  }

  if (successfulEmptyTables.length > 0 && attempts.length === 0) {
    return {
      data: [],
      error: null,
    };
  }

  const attemptSummary = attempts
    .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
    .join(" | ");

  return {
    data: [],
    error: {
      message:
        `Unable to load menu items. Tried table names ${menuTableCandidates.join(", ")}.` +
        (successfulEmptyTables.length > 0
          ? ` Empty tables: ${successfulEmptyTables.join(", ")}.`
          : "") +
        (attemptSummary ? ` ${attemptSummary}` : ""),
    },
  };
}

function isAdminUser(user) {
  if (!user) return false;
  const roleId = Number(user.role_id);
  const roleName = String(user.role_name || user.role || "").toLowerCase();
  return roleId === 1 || roleName === "admin";
}

function _isCustomerUser(user) {
  if (!user) return false;
  const roleId = Number(user.role_id);
  const roleName = String(user.role_name || user.role || "").toLowerCase();
  return roleId === 4 || roleName === "customer";
}

function _isRiderUser(user) {
  if (!user) return false;
  const roleId = Number(user.role_id);
  const roleName = String(user.role_name || user.role || "").toLowerCase();
  return roleId === 3 || roleName === "rider";
}

function isCashierUser(user) {
  if (!user) return false;
  const roleId = Number(user.role_id);
  const roleName = String(user.role_name || user.role || "").toLowerCase();
  return roleId === 2 || roleName === "cashier";
}

function parseBooleanLike(value) {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "number") {
    if (value === 1) {
      return true;
    }

    if (value === 0) {
      return false;
    }
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();

    if (["true", "1", "yes", "active", "enabled", "approved"].includes(normalized)) {
      return true;
    }

    if (["false", "0", "no", "inactive", "disabled", "pending", "review", "under review", "rejected"].includes(normalized)) {
      return false;
    }
  }

  return null;
}

function isRiderAccountUnderReview(userRow) {
  if (!_isRiderUser(userRow)) {
    return false;
  }

  const normalizedStatus = String(
    userRow?.status ??
      userRow?.account_status ??
      userRow?.activity_status ??
      userRow?.availability_status ??
      "",
  )
    .trim()
    .toLowerCase();
  const activeFlag = parseBooleanLike(userRow?.is_active ?? userRow?.active ?? userRow?.enabled);

  if (
    normalizedStatus.includes("pending") ||
    normalizedStatus.includes("review") ||
    normalizedStatus.includes("under")
  ) {
    return true;
  }

  if (
    normalizedStatus.includes("inactive") ||
    normalizedStatus.includes("disabled") ||
    normalizedStatus.includes("rejected")
  ) {
    return true;
  }

  if (activeFlag === false) {
    return true;
  }

  return false;
}

async function resolveCustomerRoleIdFromRolesTable() {
  if (!supabase) {
    return null;
  }

  if (cachedResolvedCustomerRoleId !== null) {
    return cachedResolvedCustomerRoleId;
  }

  const { data } = await supabase
    .from("roles")
    .select("role_id")
    .ilike("role_name", "customer")
    .limit(1);

  const resolvedRoleId = Number(data?.[0]?.role_id);

  if (Number.isFinite(resolvedRoleId) && resolvedRoleId > 0) {
    cachedResolvedCustomerRoleId = resolvedRoleId;
    return resolvedRoleId;
  }

  return null;
}

async function resolveRiderRoleIdFromRolesTable() {
  if (!supabase) {
    return null;
  }

  if (cachedResolvedRiderRoleId !== null) {
    return cachedResolvedRiderRoleId;
  }

  const { data } = await supabase
    .from("roles")
    .select("role_id")
    .ilike("role_name", "rider")
    .limit(1);

  const resolvedRoleId = Number(data?.[0]?.role_id);

  if (Number.isFinite(resolvedRoleId) && resolvedRoleId > 0) {
    cachedResolvedRiderRoleId = resolvedRoleId;
    return resolvedRoleId;
  }

  return null;
}

async function resolveCashierRoleIdFromRolesTable() {
  if (!supabase) {
    return null;
  }

  if (cachedResolvedCashierRoleId !== null) {
    return cachedResolvedCashierRoleId;
  }

  const { data } = await supabase
    .from("roles")
    .select("role_id")
    .ilike("role_name", "cashier")
    .limit(1);

  const resolvedRoleId = Number(data?.[0]?.role_id);

  if (Number.isFinite(resolvedRoleId) && resolvedRoleId > 0) {
    cachedResolvedCashierRoleId = resolvedRoleId;
    return resolvedRoleId;
  }

  return null;
}

function buildApiUrl(path) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${apiBaseUrl}${normalizedPath}`;
}

function buildApiUrlCandidates(path) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const candidates = [];

  if (apiBaseUrl) {
    candidates.push(`${apiBaseUrl}${normalizedPath}`);
  }

  // Relative URL works with Vite dev proxy and same-origin deployments.
  candidates.push(normalizedPath);

  return Array.from(new Set(candidates));
}

function buildLoginUrl() {
  return buildApiUrl(loginPath);
}

function buildMenuItemsUrl() {
  return buildApiUrl(menuItemsPath);
}

function buildMenuItemUpdateUrl(menuId) {
  return `${buildMenuItemsUrl()}/${encodeURIComponent(menuId)}`;
}

function buildMenuItemUpdateUrlCandidates(menuId) {
  return buildApiUrlCandidates(`${menuItemsPath}/${encodeURIComponent(menuId)}`);
}

function buildMenuCategoriesUrl() {
  return buildApiUrl(menuCategoriesPath);
}

function buildNotificationEmailUrlCandidates() {
  return buildApiUrlCandidates(notificationEmailPath);
}

function buildNotificationSmsUrlCandidates() {
  return buildApiUrlCandidates(notificationSmsPath);
}

function buildPaymongoPaymentIntentUrlCandidates() {
  return buildApiUrlCandidates(paymongoPaymentIntentPath);
}

export async function sendNotificationEmail({ to = [], subject = "", message = "", html = "" } = {}) {
  const recipients = Array.isArray(to) ? to : [to];
  const normalizedRecipients = recipients
    .map((value) => String(value ?? "").trim().toLowerCase())
    .filter(Boolean);

  if (normalizedRecipients.length === 0) {
    return {
      success: false,
      error: {
        message: "No recipient email was provided.",
      },
    };
  }

  const payload = {
    to: Array.from(new Set(normalizedRecipients)),
    subject: String(subject ?? "").trim(),
    message: String(message ?? "").trim(),
    html: String(html ?? "").trim(),
  };

  const endpointCandidates = buildNotificationEmailUrlCandidates();
  let lastErrorMessage = "Notification email request failed.";

  for (const endpointUrl of endpointCandidates) {
    try {
      const response = await fetch(endpointUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const responseBody = await response.json().catch(() => ({}));

      if (!response.ok) {
        lastErrorMessage =
          responseBody?.error ??
          `Notification email request failed (${response.status}${response.statusText ? ` ${response.statusText}` : ""}).`;
        continue;
      }

      return {
        success: true,
        error: null,
      };
    } catch (error) {
      lastErrorMessage = error?.message ?? "Notification email request failed.";
    }
  }

  return {
    success: false,
    error: {
      message: lastErrorMessage,
    },
  };
}

export async function sendNotificationSms({ to = "", message = "" } = {}) {
  const normalizedRecipient = String(to ?? "").trim();
  const normalizedMessage = String(message ?? "").trim();

  if (!normalizedRecipient) {
    return {
      success: false,
      error: {
        message: "No recipient mobile number was provided.",
      },
    };
  }

  if (!normalizedMessage) {
    return {
      success: false,
      error: {
        message: "SMS message cannot be empty.",
      },
    };
  }

  const payload = {
    to: normalizedRecipient,
    message: normalizedMessage,
  };

  const endpointCandidates = buildNotificationSmsUrlCandidates();
  let lastErrorMessage = "Notification SMS request failed.";

  for (const endpointUrl of endpointCandidates) {
    try {
      const response = await fetch(endpointUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const responseBody = await response.json().catch(() => ({}));

      if (!response.ok) {
        lastErrorMessage =
          responseBody?.error ??
          `Notification SMS request failed (${response.status}${response.statusText ? ` ${response.statusText}` : ""}).`;
        continue;
      }

      return {
        success: true,
        error: null,
      };
    } catch (error) {
      lastErrorMessage = error?.message ?? "Notification SMS request failed.";
    }
  }

  return {
    success: false,
    error: {
      message: lastErrorMessage,
    },
  };
}

export async function createPaymongoPaymentIntent({ amount = 0, reference = "", description = "" } = {}) {
  const normalizedAmount = Number(amount);

  if (!Number.isFinite(normalizedAmount) || normalizedAmount <= 0) {
    return {
      intent: null,
      error: {
        message: "A valid payment amount is required for PayMongo.",
      },
    };
  }

  const endpointCandidates = buildPaymongoPaymentIntentUrlCandidates();
  let lastError = null;

  for (const endpointUrl of endpointCandidates) {
    try {
      const response = await fetch(endpointUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: normalizedAmount,
          reference,
          description,
        }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok || payload?.success === false) {
        lastError = {
          message:
            payload?.error ||
            payload?.message ||
            `Unable to create PayMongo payment intent (${response.status}).`,
        };
        continue;
      }

      return {
        intent: payload?.intent ?? null,
        error: null,
      };
    } catch (error) {
      lastError = {
        message: error?.message || "Network error while creating PayMongo payment intent.",
      };
    }
  }

  return {
    intent: null,
    error: lastError || {
      message: "Unable to create PayMongo payment intent.",
    },
  };
}

function normalizeCategoryName(name) {
  return typeof name === "string" ? name.trim() : "";
}

function normalizeMenuId(menuId) {
  const numericValue = Number(menuId);

  if (Number.isFinite(numericValue) && numericValue > 0) {
    return numericValue;
  }

  const stringValue = typeof menuId === "string" ? menuId.trim() : "";
  return stringValue || null;
}

function buildMenuIdValueCandidates(rawMenuId, normalizedMenuId) {
  const candidates = [];
  const seen = new Set();

  const addCandidate = (value) => {
    if (value === null || value === undefined) {
      return;
    }

    const textValue = String(value).trim();

    if (!textValue || seen.has(textValue)) {
      return;
    }

    seen.add(textValue);

    const numericValue = Number(textValue);

    if (Number.isFinite(numericValue) && numericValue > 0 && String(numericValue) === textValue) {
      candidates.push(numericValue);
      return;
    }

    candidates.push(textValue);
  };

  addCandidate(normalizedMenuId);
  addCandidate(rawMenuId);

  return candidates;
}

function normalizeCategoryRow(row) {
  const idValue = Number(row?.category_id ?? row?.id);
  const labelValue =
    typeof row?.name === "string"
      ? row.name.trim()
      : typeof row?.label === "string"
        ? row.label.trim()
        : typeof row?.category_name === "string"
          ? row.category_name.trim()
          : "";

  return {
    id: idValue,
    label: labelValue,
  };
}

function normalizeMenuInsertPayload(payload) {
  const itemName = typeof payload?.item_name === "string" ? payload.item_name.trim() : "";
  const itemDescription = typeof payload?.description === "string" ? payload.description.trim() : "";
  const imageUrl = typeof payload?.image_url === "string" ? payload.image_url.trim() : "";
  const priceValue = Number(payload?.price);
  const categoryIdValue = Number(payload?.category_id ?? payload?.category);

  if (!itemName) {
    return {
      data: null,
      error: {
        message: "Item name is required.",
      },
    };
  }

  if (!Number.isFinite(priceValue) || priceValue < 0) {
    return {
      data: null,
      error: {
        message: "Price must be a valid number.",
      },
    };
  }

  if (!Number.isFinite(categoryIdValue) || categoryIdValue <= 0) {
    return {
      data: null,
      error: {
        message: "Category is required.",
      },
    };
  }

  return {
    data: {
      itemName,
      description: itemDescription,
      price: priceValue,
      category_id: categoryIdValue,
      image_url: imageUrl || null,
      available: true,
    },
    error: null,
  };
}

function buildMenuInsertPayloadCandidates(normalizedData) {
  const { itemName, description, price, category_id, image_url, available } = normalizedData;

  const baseCandidates = [
    {
      product_name: itemName,
      description,
      price,
      category_id,
      image_url,
    },
    {
      title: itemName,
      description,
      price,
      category_id,
      image_url,
    },
    {
      menu_name: itemName,
      description,
      price,
      category_id,
      image_url,
    },
    {
      item_name: itemName,
      description,
      price,
      category_id,
      image_url,
    },
    {
      name: itemName,
      description,
      price,
      category_id,
      image_url,
    },
    {
      productName: itemName,
      description,
      price,
      category_id,
      image_url,
    },
  ];

  return Array.from(
    new Map(
      baseCandidates
        .flatMap((candidate) => [
          candidate,
          {
            ...candidate,
            available,
          },
        ])
        .map((candidate) => [JSON.stringify(candidate), candidate]),
    ).values(),
  );
}

function isSupabaseMissingColumnError(error, columnName) {
  const message = String(error?.message ?? "").toLowerCase();
  const normalizedColumnName = String(columnName ?? "").toLowerCase();

  if (!normalizedColumnName) {
    return false;
  }

  return (
    message.includes(`column`) &&
    message.includes(normalizedColumnName) &&
    message.includes("does not exist")
  ) || message.includes(`could not find the '${normalizedColumnName}' column`);
}

function isSupabaseMissingTableError(error, tableName) {
  const message = String(error?.message ?? "").toLowerCase();
  const normalizedTableName = String(tableName ?? "").toLowerCase();

  if (!normalizedTableName) {
    return false;
  }

  return (
    (message.includes("relation") &&
      message.includes(normalizedTableName) &&
      message.includes("does not exist")) ||
    (message.includes("could not find the table") &&
      message.includes(normalizedTableName) &&
      message.includes("schema cache")) ||
    (message.includes(`public.${normalizedTableName}`) && message.includes("schema cache"))
  );
}

function isSupabaseInvalidInputSyntaxError(error) {
  const message = String(error?.message ?? "").toLowerCase();
  const errorCode = String(error?.code ?? "").trim();
  return (
    errorCode === "22P02" ||
    (message.includes("invalid input syntax") &&
      (message.includes("bigint") || message.includes("integer") || message.includes("uuid")))
  );
}

function isRowLevelSecurityError(error) {
  const message = String(error?.message ?? "").toLowerCase();
  return message.includes("row-level security");
}

function isSupabaseDuplicateKeyError(error) {
  const message = String(error?.message ?? "").toLowerCase();
  const errorCode = String(error?.code ?? "").trim();
  return (
    errorCode === "23505" ||
    message.includes("duplicate key value") ||
    (message.includes("unique") && message.includes("constraint"))
  );
}

function isSupabaseTriggerMissingNewFieldError(error, fieldName) {
  const normalizedFieldName = String(fieldName ?? "").trim().toLowerCase();
  if (!normalizedFieldName) {
    return false;
  }

  const message = String(error?.message ?? "").toLowerCase();
  return (
    message.includes('record "new" has no field') &&
    message.includes(`"${normalizedFieldName}"`)
  );
}

function getUtcBoundsForLocalDay(dayOffset = 0) {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset, 0, 0, 0, 0);
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset + 1, 0, 0, 0, 0);

  return {
    startIso: start.toISOString(),
    endIso: end.toISOString(),
  };
}

function getUtcBoundsForRecentLocalDays(daysCount = 9) {
  const normalizedDaysCount = Number.isFinite(daysCount) ? Math.max(1, Math.floor(daysCount)) : 1;
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (normalizedDaysCount - 1), 0, 0, 0, 0);
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);

  return {
    startIso: start.toISOString(),
    endIso: end.toISOString(),
  };
}

function parseLocalDateInputValue(value) {
  const trimmed = String(value ?? "").trim();
  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return null;
  }

  const parsedDate = new Date(year, month - 1, day, 0, 0, 0, 0);

  if (
    parsedDate.getFullYear() !== year ||
    parsedDate.getMonth() !== month - 1 ||
    parsedDate.getDate() !== day
  ) {
    return null;
  }

  return parsedDate;
}

function getUtcBoundsForLocalDateRange(startDateValue, endDateValue) {
  const parsedStartDate = parseLocalDateInputValue(startDateValue);
  const parsedEndDate = parseLocalDateInputValue(endDateValue ?? startDateValue);

  if (!parsedStartDate || !parsedEndDate) {
    return null;
  }

  const isAscending = parsedStartDate.getTime() <= parsedEndDate.getTime();
  const rangeStart = isAscending ? parsedStartDate : parsedEndDate;
  const rangeEnd = isAscending ? parsedEndDate : parsedStartDate;
  const nextDayAfterEnd = new Date(
    rangeEnd.getFullYear(),
    rangeEnd.getMonth(),
    rangeEnd.getDate() + 1,
    0,
    0,
    0,
    0,
  );

  return {
    startIso: rangeStart.toISOString(),
    endIso: nextDayAfterEnd.toISOString(),
    startDateKey: formatLocalDateKey(rangeStart),
    endDateKey: formatLocalDateKey(rangeEnd),
  };
}

function formatLocalDateKey(dateValue) {
  const year = String(dateValue.getFullYear());
  const month = String(dateValue.getMonth() + 1).padStart(2, "0");
  const day = String(dateValue.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function buildRecentLocalDateKeys(daysCount = 9) {
  const normalizedDaysCount = Number.isFinite(daysCount) ? Math.max(1, Math.floor(daysCount)) : 1;
  const now = new Date();
  const dateKeys = [];

  for (let index = normalizedDaysCount - 1; index >= 0; index -= 1) {
    const dateValue = new Date(now.getFullYear(), now.getMonth(), now.getDate() - index, 0, 0, 0, 0);
    dateKeys.push(formatLocalDateKey(dateValue));
  }

  return dateKeys;
}

function buildLocalDateKeysFromRange(startDateValue, endDateValue) {
  const rangeBounds = getUtcBoundsForLocalDateRange(startDateValue, endDateValue);

  if (!rangeBounds) {
    return [];
  }

  const rangeStart = parseLocalDateInputValue(rangeBounds.startDateKey);
  const rangeEnd = parseLocalDateInputValue(rangeBounds.endDateKey);

  if (!rangeStart || !rangeEnd) {
    return [];
  }

  const dateKeys = [];
  let cursorDate = new Date(rangeStart.getFullYear(), rangeStart.getMonth(), rangeStart.getDate(), 0, 0, 0, 0);

  while (cursorDate.getTime() <= rangeEnd.getTime()) {
    dateKeys.push(formatLocalDateKey(cursorDate));
    cursorDate = new Date(cursorDate.getFullYear(), cursorDate.getMonth(), cursorDate.getDate() + 1, 0, 0, 0, 0);
  }

  return dateKeys;
}

function parseNumericValue(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

  if (typeof value === "string") {
    const normalized = value.replace(/,/g, "").replace(/[^\d.-]/g, "");
    if (!normalized) {
      return null;
    }

    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function getRecordFieldValue(record, columnName) {
  if (!record || typeof record !== "object" || !columnName) {
    return undefined;
  }

  if (Object.prototype.hasOwnProperty.call(record, columnName)) {
    return record[columnName];
  }

  const target = columnName.toLowerCase();

  for (const key of Object.keys(record)) {
    if (key.toLowerCase() === target) {
      return record[key];
    }
  }

  return undefined;
}

function getNumericFieldValue(record, columnCandidates) {
  for (const columnName of columnCandidates) {
    const rawValue = getRecordFieldValue(record, columnName);
    const value = parseNumericValue(rawValue);

    if (value !== null) {
      return value;
    }
  }

  return null;
}

function resolveOrderItemRowAmount(record) {
  const directAmount = getNumericFieldValue(record, orderItemTotalAmountColumnCandidates);

  if (Number.isFinite(directAmount)) {
    return directAmount;
  }

  const unitPrice = getNumericFieldValue(record, orderItemUnitPriceColumnCandidates);

  if (!Number.isFinite(unitPrice)) {
    return 0;
  }

  const quantityValue = getNumericFieldValue(record, orderItemQuantityColumnCandidates);
  const quantity = Number.isFinite(quantityValue) && quantityValue > 0 ? quantityValue : 1;
  return unitPrice * quantity;
}

function resolveOrderItemRowQuantity(record) {
  const quantityValue = getNumericFieldValue(record, orderItemQuantityColumnCandidates);
  return Number.isFinite(quantityValue) && quantityValue > 0 ? quantityValue : 1;
}

function resolveOrderItemDisplayName(record) {
  for (const columnName of orderItemNameColumnCandidates) {
    const rawValue = getRecordFieldValue(record, columnName);
    const value = String(rawValue ?? "").trim();

    if (value) {
      return value;
    }
  }

  return "";
}

function resolveOrderItemIdentifier(record) {
  for (const columnName of orderItemItemIdColumnCandidates) {
    const rawValue = getRecordFieldValue(record, columnName);
    const value = String(rawValue ?? "").trim();

    if (value) {
      return value;
    }
  }

  return "";
}

function resolveOrderItemOrderIdentifier(record) {
  for (const columnName of orderItemOrderIdColumnCandidates) {
    const rawValue = getRecordFieldValue(record, columnName);
    const value = String(rawValue ?? "").trim();

    if (value) {
      return value;
    }
  }

  return "";
}

function resolveOrderItemCashierName(record) {
  for (const columnName of orderItemCashierNameColumnCandidates) {
    const rawValue = getRecordFieldValue(record, columnName);
    const value = String(rawValue ?? "").trim();

    if (value) {
      return value;
    }
  }

  return "";
}

function resolveOrderItemCashierIdentifier(record) {
  for (const columnName of orderItemCashierIdColumnCandidates) {
    const rawValue = getRecordFieldValue(record, columnName);
    const value = String(rawValue ?? "").trim();

    if (value) {
      return value;
    }
  }

  return "";
}

function resolveOrderItemStatusText(record) {
  for (const columnName of orderItemStatusColumnCandidates) {
    const rawValue = getRecordFieldValue(record, columnName);
    const value = String(rawValue ?? "").trim();

    if (value) {
      return value;
    }
  }

  return "";
}

function resolveOrderItemSourceText(record) {
  for (const columnName of orderItemSourceColumnCandidates) {
    const rawValue = getRecordFieldValue(record, columnName);
    const value = String(rawValue ?? "").trim();

    if (value) {
      return value;
    }
  }

  return "";
}

function isTerminalAuditVoidStatus(statusText) {
  const normalized = String(statusText ?? "").trim().toLowerCase();
  if (!normalized) {
    return false;
  }

  return (
    normalized.includes("void") ||
    normalized.includes("cancel") ||
    normalized.includes("refund") ||
    normalized.includes("returned")
  );
}

function isCashierOrderItemRecord(record) {
  const cashierName = resolveOrderItemCashierName(record);
  const cashierId = resolveOrderItemCashierIdentifier(record);

  if (cashierName || cashierId) {
    return true;
  }

  const sourceText = resolveOrderItemSourceText(record).toLowerCase();
  return sourceText.includes("cashier") || sourceText.includes("pos");
}

function resolveOrderCashierName(record) {
  for (const columnName of orderCashierNameColumnCandidates) {
    const rawValue = getRecordFieldValue(record, columnName);
    const value = String(rawValue ?? "").trim();

    if (value) {
      return value;
    }
  }

  return "";
}

function resolveOrderCashierIdentifier(record) {
  for (const columnName of orderCashierIdColumnCandidates) {
    const rawValue = getRecordFieldValue(record, columnName);
    const value = String(rawValue ?? "").trim();

    if (value) {
      return value;
    }
  }

  return "";
}

function resolveOrderServiceTypeText(record) {
  for (const columnName of orderServiceTypeColumnCandidates) {
    const rawValue = getRecordFieldValue(record, columnName);
    const value = String(rawValue ?? "").trim();

    if (value) {
      return value;
    }
  }

  return "";
}

function resolveOrderStatusText(record) {
  for (const columnName of orderStatusColumnCandidates) {
    const rawValue = getRecordFieldValue(record, columnName);
    const value = String(rawValue ?? "").trim();

    if (value) {
      return value;
    }
  }

  return "";
}

function resolveOrderSourceText(record) {
  for (const columnName of orderSourceColumnCandidates) {
    const rawValue = getRecordFieldValue(record, columnName);
    const value = String(rawValue ?? "").trim();

    if (value) {
      return value;
    }
  }

  return "";
}

function resolveOrderIdentifier(record) {
  for (const columnName of orderIdColumnCandidates) {
    const rawValue = getRecordFieldValue(record, columnName);
    const value = String(rawValue ?? "").trim();

    if (value) {
      return value;
    }
  }

  return "";
}

function resolveOrderRowAmount(record) {
  const directAmount = getNumericFieldValue(record, orderTotalAmountColumnCandidates);

  if (Number.isFinite(directAmount)) {
    return directAmount;
  }

  return 0;
}

function isPosCashierOrderRecord(record) {
  const sourceText = resolveOrderSourceText(record).toLowerCase();
  const cashierName = resolveOrderCashierName(record);
  const cashierId = resolveOrderCashierIdentifier(record);

  if (sourceText.includes("cashier") || sourceText.includes("pos")) {
    return true;
  }

  return Boolean(cashierName || cashierId);
}

function isLikelyInStoreTerminalOrderRecord(record) {
  const sourceText = resolveOrderSourceText(record).toLowerCase();
  const serviceBucket = normalizeOrderServiceBucket(resolveOrderServiceTypeText(record));

  if (
    sourceText.includes("walk") ||
    sourceText.includes("counter") ||
    sourceText.includes("kiosk") ||
    sourceText.includes("in_store") ||
    sourceText.includes("instore")
  ) {
    return true;
  }

  return serviceBucket === "dine_in" || serviceBucket === "takeout";
}

function normalizeOrderServiceBucket(serviceType) {
  const normalized = String(serviceType ?? "").trim().toLowerCase().replace(/[\s-]+/g, "_");

  if (!normalized) {
    return "";
  }

  if (normalized.includes("dine") || normalized === "in_store" || normalized === "onsite") {
    return "dine_in";
  }

  if (
    normalized.includes("takeaway") ||
    normalized.includes("take_away") ||
    normalized.includes("takeout") ||
    normalized.includes("pickup") ||
    normalized.includes("carryout")
  ) {
    return "takeout";
  }

  return "";
}

function parseOrderItemJsonEntries(rawValue) {
  if (Array.isArray(rawValue)) {
    return rawValue;
  }

  if (rawValue && typeof rawValue === "object") {
    return [rawValue];
  }

  if (typeof rawValue !== "string") {
    return [];
  }

  const trimmed = rawValue.trim();

  if (!trimmed || (!trimmed.startsWith("[") && !trimmed.startsWith("{"))) {
    return [];
  }

  try {
    const parsed = JSON.parse(trimmed);

    if (Array.isArray(parsed)) {
      return parsed;
    }

    if (parsed && typeof parsed === "object") {
      return [parsed];
    }
  } catch {
    return [];
  }

  return [];
}

function parseOrderItemSummaryEntries(rawValue) {
  if (typeof rawValue !== "string") {
    return [];
  }

  const entries = rawValue
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);

  return entries
    .map((entry) => {
      const quantityMatch = entry.match(/\bx\s*(\d+(?:\.\d+)?)\s*$/i);
      const quantity = quantityMatch ? parseNumericValue(quantityMatch[1]) : null;
      const name = quantityMatch ? entry.replace(/\bx\s*(\d+(?:\.\d+)?)\s*$/i, "").trim() : entry;

      if (!name) {
        return null;
      }

      return {
        itemKey: name.toLowerCase(),
        itemName: name,
        quantity: Number.isFinite(quantity) && quantity > 0 ? quantity : 1,
        revenue: 0,
      };
    })
    .filter(Boolean);
}

function extractTopSellingLineItemsFromOrderItemRecord(record) {
  const orderId = resolveOrderItemOrderIdentifier(record);
  const recordAmount = resolveOrderItemRowAmount(record);

  for (const columnName of orderItemJsonItemsColumnCandidates) {
    const rawValue = getRecordFieldValue(record, columnName);
    const entries = parseOrderItemJsonEntries(rawValue);

    if (entries.length === 0) {
      continue;
    }

    const normalizedEntries = entries
      .map((entry) => {
        if (!entry || typeof entry !== "object") {
          return null;
        }

        const itemName = resolveOrderItemDisplayName(entry);

        if (!itemName) {
          return null;
        }

        const quantity = resolveOrderItemRowQuantity(entry);
        let revenue = resolveOrderItemRowAmount(entry);

        if (!(Number.isFinite(revenue) && revenue > 0) && entries.length === 1 && Number.isFinite(recordAmount) && recordAmount > 0) {
          revenue = recordAmount;
        }

        return {
          itemKey: resolveOrderItemIdentifier(entry) || itemName.toLowerCase(),
          itemName,
          quantity,
          revenue: Number.isFinite(revenue) ? revenue : 0,
          orderId,
        };
      })
      .filter(Boolean);

    if (normalizedEntries.length > 0) {
      return normalizedEntries;
    }
  }

  for (const columnName of orderItemSummaryItemsColumnCandidates) {
    const summaryEntries = parseOrderItemSummaryEntries(getRecordFieldValue(record, columnName));

    if (summaryEntries.length > 0) {
      return summaryEntries.map((entry) => ({
        ...entry,
        orderId,
      }));
    }
  }

  const directName = resolveOrderItemDisplayName(record);

  if (!directName) {
    return [];
  }

  return [
    {
      itemKey: resolveOrderItemIdentifier(record) || directName.toLowerCase(),
      itemName: directName,
      quantity: resolveOrderItemRowQuantity(record),
      revenue: Number.isFinite(recordAmount) ? recordAmount : 0,
      orderId,
    },
  ];
}

function roundCurrency(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

async function updateMenuItemThroughApi(menuId, payload) {
  const endpointCandidates = buildMenuItemUpdateUrlCandidates(menuId);
  const networkFailures = [];
  let lastHttpErrorMessage = "";

  for (const endpointUrl of endpointCandidates) {
    try {
      const response = await fetch(endpointUrl, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const responseText = await response.text();
      const responsePayload = responseText
        ? (() => {
            try {
              return JSON.parse(responseText);
            } catch {
              return null;
            }
          })()
        : null;

      if (response.ok) {
        return {
          item: responsePayload?.item ?? null,
          error: null,
        };
      }

      const message =
        responsePayload?.error ??
        `Menu API update request failed (${response.status}${response.statusText ? ` ${response.statusText}` : ""}) at ${endpointUrl}.`;
      lastHttpErrorMessage = message;

      // If backend is reachable and returned a concrete app error, surface it immediately.
      if (response.status === 400 || response.status === 401 || response.status === 403 || response.status === 409) {
        return {
          item: null,
          error: {
            message,
          },
        };
      }
    } catch (error) {
      const reason = error?.message ? String(error.message) : "network error";
      networkFailures.push(`${endpointUrl} (${reason})`);
    }
  }

  if (lastHttpErrorMessage) {
    return {
      item: null,
      error: {
        message: lastHttpErrorMessage,
      },
    };
  }

  return {
    item: null,
    error: {
      message:
        `Menu API fallback is unavailable. ` +
        `If you're running locally, start the backend with "npm run server". ` +
        `Tried endpoints: ${networkFailures.join(" | ") || buildMenuItemUpdateUrl(menuId)}`,
    },
  };
}

function isDuplicateCategoryConstraint(error) {
  const message = String(error?.message ?? "").toLowerCase();
  return message.includes("menu_category_id_key") || message.includes("duplicate key value");
}

function isForeignKeyCategoryError(error) {
  const message = String(error?.message ?? "").toLowerCase();
  return message.includes("menu_category_id_fkey") || message.includes("violates foreign key constraint");
}

function isForeignKeyDeleteMenuError(error) {
  const message = String(error?.message ?? "").toLowerCase();
  return (
    message.includes("violates foreign key constraint") &&
    (message.includes("inventory_items") || message.includes("menu"))
  );
}

function isCategoryNotNullError(error) {
  const message = String(error?.message ?? "").toLowerCase();
  return message.includes("category_id") && message.includes("null value");
}

async function loginAnyRoleWithSupabase(email, password) {
  if (!supabase) {
    return {
      user: null,
      error: {
        message: "Supabase fallback is unavailable.",
      },
    };
  }

  const normalizedEmail = String(email ?? "").trim().toLowerCase();
  const normalizedPassword = String(password ?? "").trim();

  if (!normalizedEmail || !normalizedPassword) {
    return {
      user: null,
      error: {
        message: "Email and password are required.",
      },
    };
  }

  const { data, error } = await supabase
    .from("users")
    .select("*")
    .ilike("email", normalizedEmail)
    .eq("password", normalizedPassword)
    .limit(1);

  if (error) {
    return {
      user: null,
      error: {
        message: error.message || "Supabase login failed.",
      },
    };
  }

  if (!data || data.length === 0) {
    return {
      user: null,
      error: null,
    };
  }

  const user = { ...data[0] };
  delete user.password;

  if (user.role_id !== null && user.role_id !== undefined) {
    const { data: roles } = await supabase
      .from("roles")
      .select("role_id, role_name")
      .eq("role_id", user.role_id)
      .limit(1);

    user.role_name = roles?.[0]?.role_name ?? null;
  } else {
    user.role_name = null;
  }

  if (isRiderAccountUnderReview(user)) {
    return {
      user: null,
      error: {
        message: "Your account is under review by the admin.",
      },
    };
  }

  return {
    user,
    error: null,
  };
}

export async function loginAnyRoleFromUsersTable(email, password) {
  const normalizedEmail = String(email ?? "").trim().toLowerCase();
  const normalizedPassword = String(password ?? "").trim();

  if (!normalizedEmail || !normalizedPassword) {
    return {
      user: null,
      error: {
        message: "Email and password are required.",
      },
    };
  }

  const attempts = [
    () => loginFromUsersTable(normalizedEmail, normalizedPassword),
    () => loginCashierFromUsersTable(normalizedEmail, normalizedPassword),
    () => loginCustomerFromUsersTable(normalizedEmail, normalizedPassword),
    () => loginRiderFromUsersTable(normalizedEmail, normalizedPassword),
    () => loginAnyRoleWithSupabase(normalizedEmail, normalizedPassword),
  ];

  const collectedErrors = [];

  for (const runAttempt of attempts) {
    const result = await runAttempt();

    if (result?.user) {
      return {
        user: result.user,
        error: null,
      };
    }

    const message = String(result?.error?.message ?? "").trim();
    if (message) {
      collectedErrors.push(message);
    }
  }

  if (collectedErrors.length === 0) {
    return {
      user: null,
      error: null,
    };
  }

  const roleMismatchError = (message) => {
    const normalizedMessage = String(message ?? "").toLowerCase();
    return normalizedMessage.includes("access denied") && normalizedMessage.includes("only");
  };

  const hardErrorMessage = collectedErrors.find((message) => !roleMismatchError(message));

  if (hardErrorMessage) {
    return {
      user: null,
      error: {
        message: hardErrorMessage,
      },
    };
  }

  return {
    user: null,
    error: null,
  };
}

const passwordRecoveryOtpStoragePrefix = "abc_password_recovery_otp_";
const passwordRecoveryOtpTtlMs = 5 * 60 * 1000;
const passwordRecoveryOtpMaxAttempts = 5;

function normalizePhoneForOtp(rawPhone = "") {
  const digits = String(rawPhone ?? "").replace(/\D/g, "");
  if (!digits) {
    return "";
  }

  if (digits.startsWith("63")) {
    return digits;
  }

  if (digits.length === 10 && digits.startsWith("9")) {
    return `63${digits}`;
  }

  if (digits.startsWith("0") && digits.length >= 11) {
    return `63${digits.slice(1)}`;
  }

  return digits;
}

function maskPhoneForOtp(rawPhone = "") {
  const normalized = normalizePhoneForOtp(rawPhone);
  if (!normalized) {
    return "";
  }
  if (normalized.length <= 4) {
    return normalized;
  }
  const visibleTail = normalized.slice(-4);
  return `${"*".repeat(Math.max(0, normalized.length - 4))}${visibleTail}`;
}

function resolveRecoveryPhoneFromUser(userRow = {}) {
  const phoneCandidates = [
    userRow?.phone,
    userRow?.phone_number,
    userRow?.mobile,
    userRow?.contact_number,
    userRow?.telephone,
    userRow?.tel,
  ];

  for (const candidate of phoneCandidates) {
    const normalized = normalizePhoneForOtp(candidate);
    if (normalized) {
      return normalized;
    }
  }

  return "";
}

function buildPasswordRecoveryOtpStorageKey(email = "") {
  const normalizedEmail = String(email ?? "").trim().toLowerCase();
  const safeToken = normalizedEmail.replace(/[^a-z0-9]/gi, "_");
  return `${passwordRecoveryOtpStoragePrefix}${safeToken}`;
}

function readPasswordRecoveryOtpSession(email = "") {
  if (typeof window === "undefined") {
    return null;
  }

  const storageKey = buildPasswordRecoveryOtpStorageKey(email);
  const rawValue = window.sessionStorage.getItem(storageKey);
  if (!rawValue) {
    return null;
  }

  try {
    const parsed = JSON.parse(rawValue);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function writePasswordRecoveryOtpSession(email = "", payload = null) {
  if (typeof window === "undefined") {
    return;
  }

  const storageKey = buildPasswordRecoveryOtpStorageKey(email);
  if (!payload) {
    window.sessionStorage.removeItem(storageKey);
    return;
  }

  window.sessionStorage.setItem(storageKey, JSON.stringify(payload));
}

export async function requestPasswordRecoveryOtpByMobile(email = "", mobileNumber = "") {
  if (!supabase) {
    return {
      success: false,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  if (typeof window === "undefined") {
    return {
      success: false,
      error: {
        message: "OTP verification is only available in browser sessions.",
      },
    };
  }

  const normalizedEmail = String(email ?? "").trim().toLowerCase();
  const normalizedMobile = normalizePhoneForOtp(mobileNumber);

  if (!normalizedEmail || !normalizedMobile) {
    return {
      success: false,
      error: {
        message: "Registered email and mobile number are required.",
      },
    };
  }

  const { data: matchedUsers, error: lookupError } = await supabase
    .from("users")
    .select("*")
    .ilike("email", normalizedEmail)
    .limit(1);

  if (lookupError) {
    if (isRowLevelSecurityError(lookupError)) {
      return {
        success: false,
        error: {
          message:
            'Unable to send OTP because Supabase RLS is blocking SELECT on "users". ' +
            "Please add a SELECT policy for this flow.",
        },
      };
    }

    return {
      success: false,
      error: {
        message: lookupError?.message ?? "Unable to verify this account.",
      },
    };
  }

  const targetUser = Array.isArray(matchedUsers) && matchedUsers.length > 0 ? matchedUsers[0] : null;
  if (!targetUser) {
    return {
      success: false,
      error: {
        message: "No registered account found for this email.",
      },
    };
  }

  const accountMobile = resolveRecoveryPhoneFromUser(targetUser);
  if (!accountMobile || accountMobile !== normalizedMobile) {
    return {
      success: false,
      error: {
        message: "The mobile number does not match the registered account.",
      },
    };
  }

  const otpCode = String(Math.floor(100000 + Math.random() * 900000));
  const expiresAt = Date.now() + passwordRecoveryOtpTtlMs;
  const smsMessage = `Your Andrei Bites OTP is ${otpCode}. It expires in 5 minutes.`;
  const smsResult = await sendNotificationSms({
    to: normalizedMobile,
    message: smsMessage,
  });
  const wasSmsDelivered = Boolean(smsResult?.success);

  writePasswordRecoveryOtpSession(normalizedEmail, {
    email: normalizedEmail,
    mobileNumber: normalizedMobile,
    otpCode,
    expiresAt,
    attemptsLeft: passwordRecoveryOtpMaxAttempts,
  });

  return {
    success: true,
    error: null,
    maskedMobile: maskPhoneForOtp(normalizedMobile),
    expiresAt,
    otpCode,
    deliveryMode: wasSmsDelivered ? "sms" : "generated_local",
    deliveryWarning: wasSmsDelivered
      ? ""
      : String(
          smsResult?.error?.message ??
            "SMS endpoint is unavailable. OTP was generated locally for this recovery session.",
        ).trim(),
  };
}

function verifyPasswordRecoveryOtpSession({
  email = "",
  mobileNumber = "",
  otpCode = "",
} = {}) {
  if (typeof window === "undefined") {
    return {
      success: false,
      error: {
        message: "OTP verification is only available in browser sessions.",
      },
    };
  }

  const normalizedEmail = String(email ?? "").trim().toLowerCase();
  const normalizedMobile = normalizePhoneForOtp(mobileNumber);
  const normalizedOtpCode = String(otpCode ?? "").trim();

  const otpSession = readPasswordRecoveryOtpSession(normalizedEmail);
  if (!otpSession) {
    return {
      success: false,
      error: {
        message: "OTP was not requested yet. Please send OTP first.",
      },
    };
  }

  if (Date.now() > Number(otpSession?.expiresAt ?? 0)) {
    writePasswordRecoveryOtpSession(normalizedEmail, null);
    return {
      success: false,
      error: {
        message: "OTP has expired. Please request a new OTP.",
      },
    };
  }

  if (String(otpSession?.mobileNumber ?? "") !== normalizedMobile) {
    return {
      success: false,
      error: {
        message: "The mobile number does not match the OTP request.",
      },
    };
  }

  if (String(otpSession?.otpCode ?? "") !== normalizedOtpCode) {
    const nextAttempts = Math.max(0, Number(otpSession?.attemptsLeft ?? passwordRecoveryOtpMaxAttempts) - 1);
    if (nextAttempts <= 0) {
      writePasswordRecoveryOtpSession(normalizedEmail, null);
      return {
        success: false,
        error: {
          message: "OTP verification failed too many times. Please request a new OTP.",
        },
      };
    }

    writePasswordRecoveryOtpSession(normalizedEmail, {
      ...otpSession,
      attemptsLeft: nextAttempts,
    });

    return {
      success: false,
      error: {
        message: `Invalid OTP code. ${nextAttempts} attempt(s) remaining.`,
      },
    };
  }

  return {
    success: true,
    error: null,
  };
}

export async function recoverUserPasswordWithMobileOtp({
  email = "",
  mobileNumber = "",
  otpCode = "",
  newPassword = "",
} = {}) {
  const otpVerification = verifyPasswordRecoveryOtpSession({
    email,
    mobileNumber,
    otpCode,
  });

  if (!otpVerification.success) {
    return {
      success: false,
      error: otpVerification.error,
    };
  }

  const recoveryResult = await recoverUserPasswordByEmail(email, newPassword);

  if (!recoveryResult.success) {
    return recoveryResult;
  }

  const normalizedEmail = String(email ?? "").trim().toLowerCase();
  writePasswordRecoveryOtpSession(normalizedEmail, null);

  return recoveryResult;
}

export async function recoverUserPasswordByEmail(email = "", newPassword = "") {
  if (!supabase) {
    return {
      success: false,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedEmail = String(email ?? "").trim().toLowerCase();
  const normalizedPassword = String(newPassword ?? "").trim();

  if (!normalizedEmail || !normalizedPassword) {
    return {
      success: false,
      error: {
        message: "Email and new password are required.",
      },
    };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return {
      success: false,
      error: {
        message: "Please provide a valid email address.",
      },
    };
  }

  if (normalizedPassword.length < 6) {
    return {
      success: false,
      error: {
        message: "New password must be at least 6 characters.",
      },
    };
  }

  const { data: matchedUsers, error: lookupError } = await supabase
    .from("users")
    .select("*")
    .ilike("email", normalizedEmail)
    .limit(1);

  if (lookupError) {
    if (isRowLevelSecurityError(lookupError)) {
      return {
        success: false,
        error: {
          message:
            'Unable to recover password because Supabase RLS is blocking SELECT on "users". ' +
            "Please add a SELECT policy for this flow.",
        },
      };
    }

    return {
      success: false,
      error: {
        message: lookupError?.message ?? "Unable to verify this email account.",
      },
    };
  }

  const targetUser = Array.isArray(matchedUsers) && matchedUsers.length > 0 ? matchedUsers[0] : null;
  if (!targetUser) {
    return {
      success: false,
      error: {
        message: "No registered account found for this email.",
      },
    };
  }

  const nowIso = new Date().toISOString();
  const idColumnCandidates = ["user_id", "id", "employee_code", "employeeCode", "email"];
  const idValueCandidates = Array.from(
    new Set(
      [
        targetUser?.user_id,
        targetUser?.id,
        targetUser?.employee_code,
        targetUser?.employeeCode,
        targetUser?.email,
        normalizedEmail,
      ]
        .map((value) => String(value ?? "").trim())
        .filter(Boolean),
    ),
  );
  const payloadCandidates = [
    {
      password: normalizedPassword,
      user_password: normalizedPassword,
      passcode: normalizedPassword,
      pwd: normalizedPassword,
      updated_at: nowIso,
    },
    {
      password: normalizedPassword,
      updated_at: nowIso,
    },
    {
      user_password: normalizedPassword,
      updated_at: nowIso,
    },
    {
      passcode: normalizedPassword,
      updated_at: nowIso,
    },
    {
      pwd: normalizedPassword,
      updated_at: nowIso,
    },
  ];

  const attempts = [];

  for (const idColumnName of idColumnCandidates) {
    for (const idValue of idValueCandidates) {
      for (const payloadCandidate of payloadCandidates) {
        let payload = sanitizeInsertPayload(payloadCandidate);
        const maxRetries = Math.max(10, Object.keys(payload).length + 4);

        for (let retry = 0; retry < maxRetries; retry += 1) {
          const { data: updatedRows, error: updateError } = await supabase
            .from("users")
            .update(payload)
            .eq(idColumnName, idValue)
            .select("*");

          if (!updateError) {
            if (Array.isArray(updatedRows) && updatedRows.length > 0) {
              const updatedUser = { ...updatedRows[0] };
              delete updatedUser.password;
              delete updatedUser.user_password;
              delete updatedUser.passcode;
              delete updatedUser.pwd;

              return {
                success: true,
                user: updatedUser,
                error: null,
              };
            }
            break;
          }

          if (isRowLevelSecurityError(updateError)) {
            return {
              success: false,
              error: {
                message:
                  'Unable to recover password because Supabase RLS is blocking UPDATE on "users". ' +
                  "Please add an UPDATE policy for this flow.",
              },
            };
          }

          if (isSupabaseMissingColumnError(updateError, idColumnName)) {
            break;
          }

          const nextPayload =
            stripUnknownColumnFromPayload(payload, updateError) ??
            stripNullNotAllowedColumnFromPayload(payload, updateError);

          if (nextPayload) {
            payload = sanitizeInsertPayload(nextPayload);
            continue;
          }

          attempts.push(`${idColumnName}: ${updateError?.message ?? "Unknown update error"}`);
          break;
        }
      }
    }
  }

  return {
    success: false,
    error: {
      message:
        "Unable to recover password for this account." +
        (attempts.length > 0 ? ` ${attempts.join(" | ")}` : ""),
    },
  };
}

export async function uploadCustomerProfileImage({
  userId = null,
  roleId = null,
  file = null,
} = {}) {
  return uploadRoleProfileImage({
    userId,
    roleId,
    file,
    allowedRoleId: 4,
    roleLabel: "customer",
  });
}

export async function uploadRiderProfileImage({
  userId = null,
  roleId = null,
  file = null,
} = {}) {
  return uploadRoleProfileImage({
    userId,
    roleId,
    file,
    allowedRoleId: 3,
    roleLabel: "rider",
  });
}

async function uploadRoleProfileImage({
  userId = null,
  roleId = null,
  file = null,
  allowedRoleId = 0,
  roleLabel = "user",
} = {}) {
  if (!supabase) {
    return {
      user: null,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedRoleId = Number(roleId);
  const normalizedUserId = String(userId ?? "").trim();

  if (normalizedRoleId !== allowedRoleId || !normalizedUserId) {
    return {
      user: null,
      error: {
        message: `Only ${roleLabel} accounts with role_id ${allowedRoleId} can update profile photos.`,
      },
    };
  }

  if (!(file instanceof File)) {
    return {
      user: null,
      error: {
        message: "Please choose an image file first.",
      },
    };
  }

  const normalizedMimeType = String(file.type ?? "").trim().toLowerCase();
  if (!normalizedMimeType.startsWith("image/")) {
    return {
      user: null,
      error: {
        message: "Only image files are allowed for profile photos.",
      },
    };
  }

  const maxFileSizeBytes = 5 * 1024 * 1024;
  if (file.size > maxFileSizeBytes) {
    return {
      user: null,
      error: {
        message: "Profile photo must be 5 MB or smaller.",
      },
    };
  }

  const storagePath = buildProfileImageStoragePath(normalizedUserId, file);
  let lastUploadError = null;

  for (const bucketName of profileImageBucketCandidates) {
    const { error: uploadError } = await supabase
      .storage
      .from(bucketName)
      .upload(storagePath, file, {
        cacheControl: "3600",
        upsert: true,
        contentType: normalizedMimeType || undefined,
      });

    if (uploadError) {
      lastUploadError = uploadError;

      if (isStorageBucketMissingError(uploadError)) {
        continue;
      }

      if (isRowLevelSecurityError(uploadError)) {
        continue;
      }

      return {
        user: null,
        error: {
          message: uploadError.message || "Unable to upload profile photo.",
        },
      };
    }

    const { data: publicUrlData } = supabase.storage.from(bucketName).getPublicUrl(storagePath);
    const profileImageUrl = String(publicUrlData?.publicUrl ?? "").trim();

    if (!profileImageUrl) {
      return {
        user: null,
        error: {
          message: "Profile photo uploaded, but public URL could not be created.",
        },
      };
    }

    const updateResult = await updateUserProfileImageUrlWithFallback(normalizedUserId, profileImageUrl);

    if (updateResult.error) {
      if (isRowLevelSecurityError(updateResult.error)) {
        return {
          user: null,
          error: {
            message: 'Profile photo uploaded, but Supabase RLS blocked updating "users.profile_image_url".',
          },
        };
      }

      return {
        user: null,
        error: {
          message: updateResult.error.message || "Unable to save profile photo URL to users table.",
        },
      };
    }

    return {
      user: updateResult.user,
      error: null,
    };
  }

  if (lastUploadError && isRowLevelSecurityError(lastUploadError)) {
    const fallbackResult = await updateProfileImageUrlFromDataUrl(normalizedUserId, file);
    if (fallbackResult.error) {
      return {
        user: null,
        error: {
          message: fallbackResult.error.message,
        },
      };
    }

    return {
      user: fallbackResult.user,
      error: null,
    };
  }

  return {
    user: null,
    error: {
      message:
        lastUploadError?.message ||
        `Unable to upload profile photo. Configure one of these storage buckets: ${profileImageBucketCandidates.join(", ")}.`,
    },
  };
}

async function loginWithSupabaseFallback(email, password) {
  if (!supabase) {
    return {
      user: null,
      error: {
        message: "Login API is offline and Supabase fallback is unavailable.",
      },
    };
  }

  const normalizedEmail = email.trim().toLowerCase();
  const normalizedPassword = password.trim();

  const { data, error } = await supabase
    .from("users")
    .select("*")
    .ilike("email", normalizedEmail)
    .eq("password", normalizedPassword)
    .limit(1);

  if (error) {
    return {
      user: null,
      error: {
        message: error.message || "Supabase fallback login failed.",
      },
    };
  }

  if (!data || data.length === 0) {
    return {
      user: null,
      error: null,
    };
  }

  const user = { ...data[0] };
  delete user.password;

  if (user.role_id !== null && user.role_id !== undefined) {
    const { data: roles } = await supabase
      .from("roles")
      .select("role_id, role_name")
      .eq("role_id", user.role_id)
      .limit(1);

    user.role_name = roles?.[0]?.role_name ?? null;
  } else {
    user.role_name = null;
  }

  if (!isAdminUser(user)) {
    return {
      user: null,
      error: {
        message: "Access denied. Admin accounts only.",
      },
    };
  }

  return {
    user,
    error: null,
  };
}

async function loginCustomerWithSupabase(email, password) {
  if (!supabase) {
    return {
      user: null,
      error: {
        message: "Supabase fallback is unavailable.",
      },
    };
  }

  const normalizedEmail = email.trim().toLowerCase();
  const normalizedPassword = password.trim();
  const roleIdFromRolesTable = await resolveCustomerRoleIdFromRolesTable();

  const { data, error } = await supabase
    .from("users")
    .select("*")
    .ilike("email", normalizedEmail)
    .eq("password", normalizedPassword)
    .limit(1);

  if (error) {
    return {
      user: null,
      error: {
        message: error.message || "Supabase customer login failed.",
      },
    };
  }

  if (!data || data.length === 0) {
    return {
      user: null,
      error: null,
    };
  }

  const user = { ...data[0] };
  delete user.password;

  if (user.role_id !== null && user.role_id !== undefined) {
    const { data: roles } = await supabase
      .from("roles")
      .select("role_id, role_name")
      .eq("role_id", user.role_id)
      .limit(1);

    user.role_name = roles?.[0]?.role_name ?? null;
  } else {
    user.role_name = null;
  }

  const normalizedUserRoleId = Number(user.role_id);
  const matchesConfiguredRoleId =
    Number.isFinite(normalizedUserRoleId) && configuredCustomerRoleIds.includes(normalizedUserRoleId);
  const matchesResolvedRoleId =
    roleIdFromRolesTable !== null && Number.isFinite(normalizedUserRoleId) && normalizedUserRoleId === roleIdFromRolesTable;
  const matchesRoleName = typeof user.role_name === "string" && user.role_name.toLowerCase() === "customer";

  if (!(matchesConfiguredRoleId || matchesResolvedRoleId || matchesRoleName)) {
    const roleLabel = user.role_name || user.role_id || "unknown";
    return {
      user: null,
      error: {
        message:
          `Access denied. Customer accounts only. Current role: ${roleLabel}. ` +
          `(Expected customer role_id: ${configuredCustomerRoleIds.join(", ")}${roleIdFromRolesTable ? ` or ${roleIdFromRolesTable}` : ""})`,
      },
    };
  }

  return {
    user,
    error: null,
  };
}

async function loginRiderWithSupabase(email, password) {
  if (!supabase) {
    return {
      user: null,
      error: {
        message: "Supabase fallback is unavailable.",
      },
    };
  }

  const normalizedEmail = email.trim().toLowerCase();
  const normalizedPassword = password.trim();
  const roleIdFromRolesTable = await resolveRiderRoleIdFromRolesTable();

  const { data, error } = await supabase
    .from("users")
    .select("*")
    .ilike("email", normalizedEmail)
    .eq("password", normalizedPassword)
    .limit(1);

  if (error) {
    return {
      user: null,
      error: {
        message: error.message || "Supabase rider login failed.",
      },
    };
  }

  if (!data || data.length === 0) {
    return {
      user: null,
      error: null,
    };
  }

  const user = { ...data[0] };
  delete user.password;

  if (user.role_id !== null && user.role_id !== undefined) {
    const { data: roles } = await supabase
      .from("roles")
      .select("role_id, role_name")
      .eq("role_id", user.role_id)
      .limit(1);

    user.role_name = roles?.[0]?.role_name ?? null;
  } else {
    user.role_name = null;
  }

  const normalizedUserRoleId = Number(user.role_id);
  const matchesConfiguredRoleId =
    Number.isFinite(normalizedUserRoleId) && configuredRiderRoleIds.includes(normalizedUserRoleId);
  const matchesResolvedRoleId =
    roleIdFromRolesTable !== null && Number.isFinite(normalizedUserRoleId) && normalizedUserRoleId === roleIdFromRolesTable;
  const matchesRoleName = typeof user.role_name === "string" && user.role_name.toLowerCase() === "rider";

  if (!(matchesConfiguredRoleId || matchesResolvedRoleId || matchesRoleName)) {
    const roleLabel = user.role_name || user.role_id || "unknown";
    return {
      user: null,
      error: {
        message:
          `Access denied. Rider accounts only. Current role: ${roleLabel}. ` +
          `(Expected rider role_id: ${configuredRiderRoleIds.join(", ")}${roleIdFromRolesTable ? ` or ${roleIdFromRolesTable}` : ""})`,
      },
    };
  }

  if (isRiderAccountUnderReview(user)) {
    return {
      user: null,
      error: {
        message: "Your account is under review by the admin.",
      },
    };
  }

  return {
    user,
    error: null,
  };
}

async function findCashierRecordByEmployeeCode(employeeCode) {
  const normalizedEmployeeCode = String(employeeCode ?? "").trim();
  const lookupValues = Array.from(
    new Set(
      [normalizedEmployeeCode, normalizedEmployeeCode.toLowerCase(), normalizedEmployeeCode.toUpperCase()]
        .map((value) => value.trim())
        .filter(Boolean),
    ),
  );
  const attempts = [];
  let foundQueryableCashierTable = false;

  for (const tableName of cashierTableCandidates) {
    for (const columnName of cashierEmployeeCodeColumnCandidates) {
      let missingSchema = false;

      for (const lookupValue of lookupValues) {
        const { data, error } = await supabase
          .from(tableName)
          .select("*")
          .eq(columnName, lookupValue)
          .limit(1);

        if (!error) {
          foundQueryableCashierTable = true;
          const row = Array.isArray(data) && data.length > 0 ? data[0] : null;

          if (row) {
            return {
              row,
              error: null,
            };
          }

          continue;
        }

        if (
          isSupabaseMissingColumnError(error, columnName) ||
          isSupabaseMissingTableError(error, tableName)
        ) {
          missingSchema = true;
          attempts.push({
            tableName,
            message: `${columnName}: ${error?.message ?? "missing column/table"}`,
          });
          break;
        }

        if (isRowLevelSecurityError(error)) {
          return {
            row: null,
            error: {
              message:
                `Cashier table access is blocked by RLS policy on "${tableName}". ` +
                `Allow SELECT/FOR ALL for employee_code login checks.`,
            },
          };
        }

        return {
          row: null,
          error: {
            message: error?.message ?? "Unable to query cashier records.",
          },
        };
      }

      if (!missingSchema) {
        attempts.push({
          tableName,
          message: `${columnName}: no matching employee code`,
        });
      }
    }
  }

  if (foundQueryableCashierTable) {
    return {
      row: null,
      error: {
        message: "Employee code not found in cashier table.",
      },
    };
  }

  return {
    row: null,
    error: {
      message:
        `Employee code was not found in cashier records. Tried ${cashierTableCandidates.join(", ")}. ` +
        attempts.map((attempt) => `${attempt.tableName}: ${attempt.message}`).join(" | "),
    },
  };
}

function resolveCashierEmployeeCode(cashierRow, fallbackEmployeeCode) {
  const candidates = [
    cashierRow?.employee_code,
    cashierRow?.employeeCode,
    cashierRow?.cashier_code,
    cashierRow?.code,
    fallbackEmployeeCode,
  ];

  for (const value of candidates) {
    if (value === null || value === undefined) {
      continue;
    }

    const normalizedValue = String(value).trim();

    if (normalizedValue) {
      return normalizedValue;
    }
  }

  return "";
}

async function findCashierRecordByFlexibleLookup(columnCandidates, values, operator = "eq") {
  const normalizedValues = Array.from(
    new Set(
      (values ?? [])
        .map((value) => (value === null || value === undefined ? "" : String(value).trim()))
        .filter(Boolean),
    ),
  );

  if (normalizedValues.length === 0 || !Array.isArray(columnCandidates) || columnCandidates.length === 0) {
    return {
      row: null,
      error: null,
    };
  }

  for (const tableName of cashierTableCandidates) {
    for (const columnName of columnCandidates) {
      let missingSchema = false;

      for (const lookupValue of normalizedValues) {
        let query = supabase.from(tableName).select("*").limit(1);
        query =
          operator === "ilike"
            ? query.ilike(columnName, lookupValue)
            : query.eq(columnName, lookupValue);

        const { data, error } = await query;

        if (!error) {
          const row = Array.isArray(data) && data.length > 0 ? data[0] : null;
          if (row) {
            return {
              row,
              error: null,
            };
          }

          continue;
        }

        if (
          isSupabaseMissingColumnError(error, columnName) ||
          isSupabaseMissingTableError(error, tableName)
        ) {
          missingSchema = true;
          break;
        }

        if (isRowLevelSecurityError(error)) {
          return {
            row: null,
            error: {
              message:
                `Cashier table access is blocked by RLS policy on "${tableName}". ` +
                `Allow SELECT/FOR ALL for cashier login checks.`,
            },
          };
        }

        return {
          row: null,
          error: {
            message: error?.message ?? "Unable to query cashier records.",
          },
        };
      }

      if (missingSchema) {
        continue;
      }
    }
  }

  return {
    row: null,
    error: null,
  };
}

async function findCashierRecordByEmail(email) {
  return findCashierRecordByFlexibleLookup(cashierEmailColumnCandidates, [email], "ilike");
}

async function findCashierRecordByUserId(userId) {
  return findCashierRecordByFlexibleLookup(cashierUserIdColumnCandidates, [userId], "eq");
}

async function loginCashierWithSupabase(employeeCodeOrEmail, password) {
  if (!supabase) {
    return {
      user: null,
      error: {
        message: "Supabase fallback is unavailable.",
      },
    };
  }

  const normalizedIdentifier = String(employeeCodeOrEmail ?? "").trim();
  const normalizedPassword = String(password ?? "").trim();

  if (!normalizedIdentifier || !normalizedPassword) {
    return {
      user: null,
      error: {
        message: "Email/employee code and password are required.",
      },
    };
  }

  const isEmailCredential = normalizedIdentifier.includes("@");
  const roleIdFromRolesTable = await resolveCashierRoleIdFromRolesTable();

  const userLookupErrors = [];
  let cashierRow = null;
  let user = null;

  if (isEmailCredential) {
    const normalizedEmail = normalizedIdentifier.toLowerCase();
    const { data, error } = await supabase
      .from("users")
      .select("*")
      .ilike("email", normalizedEmail)
      .eq("password", normalizedPassword)
      .limit(1);

    if (error) {
      return {
        user: null,
        error: {
          message: error?.message ?? "Unable to verify user credentials.",
        },
      };
    }

    if (Array.isArray(data) && data.length > 0) {
      user = { ...data[0] };
      const employeeCodeFromUser = String(
        user?.employee_code ??
          user?.employeeCode ??
          user?.cashier_code ??
          user?.code ??
          "",
      ).trim();

      if (employeeCodeFromUser) {
        const { row, error: cashierLookupError } = await findCashierRecordByEmployeeCode(employeeCodeFromUser);
        if (cashierLookupError) {
          return {
            user: null,
            error: cashierLookupError,
          };
        }

        if (row) {
          cashierRow = row;
        }
      }

      if (!cashierRow) {
        const { row, error: cashierEmailLookupError } = await findCashierRecordByEmail(normalizedEmail);
        if (cashierEmailLookupError) {
          return {
            user: null,
            error: cashierEmailLookupError,
          };
        }

        if (row) {
          cashierRow = row;
        }
      }

      if (!cashierRow) {
        const linkedUserId = user?.user_id ?? user?.id;
        const { row, error: cashierUserIdLookupError } = await findCashierRecordByUserId(linkedUserId);

        if (cashierUserIdLookupError) {
          return {
            user: null,
            error: cashierUserIdLookupError,
          };
        }

        if (row) {
          cashierRow = row;
        }
      }
    }
  } else {
    const { row, error: cashierError } = await findCashierRecordByEmployeeCode(normalizedIdentifier);
    if (cashierError) {
      return {
        user: null,
        error: cashierError,
      };
    }
    cashierRow = row;

    if (!cashierRow) {
      return {
        user: null,
        error: {
          message: "Employee code not found in cashier table.",
        },
      };
    }

    const linkedEmployeeCode = resolveCashierEmployeeCode(cashierRow, normalizedIdentifier);
    if (!linkedEmployeeCode) {
      return {
        user: null,
        error: {
          message: "Cashier record is missing employee_code. Please check cashier table data.",
        },
      };
    }

    for (const columnName of userEmployeeCodeColumnCandidates) {
      const query = supabase
        .from("users")
        .select("*")
        .eq(columnName, linkedEmployeeCode)
        .eq("password", normalizedPassword)
        .limit(1);

      const { data, error } = await query;

      if (!error) {
        if (Array.isArray(data) && data.length > 0) {
          user = { ...data[0] };
          break;
        }
        continue;
      }

      if (isSupabaseMissingColumnError(error, columnName)) {
        userLookupErrors.push(`${columnName}: ${error.message}`);
        continue;
      }

      return {
        user: null,
        error: {
          message: error?.message ?? "Unable to verify user credentials.",
        },
      };
    }
  }

  if (!user) {
    if (userLookupErrors.length > 0) {
      return {
        user: null,
        error: {
          message: `Unable to verify cashier credentials. ${userLookupErrors.join(" | ")}`,
        },
      };
    }
    return {
      user: null,
      error: null,
    };
  }

  delete user.password;

  if (user.role_id !== null && user.role_id !== undefined) {
    const { data: roles } = await supabase
      .from("roles")
      .select("role_id, role_name")
      .eq("role_id", user.role_id)
      .limit(1);

    user.role_name = roles?.[0]?.role_name ?? null;
  } else {
    user.role_name = null;
  }

  const normalizedUserRoleId = Number(user.role_id);
  const matchesConfiguredRoleId =
    Number.isFinite(normalizedUserRoleId) && configuredCashierRoleIds.includes(normalizedUserRoleId);
  const matchesResolvedRoleId =
    roleIdFromRolesTable !== null && Number.isFinite(normalizedUserRoleId) && normalizedUserRoleId === roleIdFromRolesTable;
  const matchesRoleName = typeof user.role_name === "string" && user.role_name.toLowerCase() === "cashier";
  const hasCashierDirectoryAccess = Boolean(cashierRow);

  if (
    !(
      matchesConfiguredRoleId ||
      matchesResolvedRoleId ||
      matchesRoleName ||
      isCashierUser(user) ||
      hasCashierDirectoryAccess
    )
  ) {
    const roleLabel = user.role_name || user.role_id || "unknown";
    return {
      user: null,
      error: {
        message:
          `Access denied. Cashier accounts only. Current role: ${roleLabel}. ` +
          `(Expected cashier role_id: ${configuredCashierRoleIds.join(", ")}${roleIdFromRolesTable ? ` or ${roleIdFromRolesTable}` : ""})`,
      },
    };
  }

  user.cashier_access = hasCashierDirectoryAccess;
  user.employee_code =
    cashierRow?.employee_code ??
    cashierRow?.employeeCode ??
    cashierRow?.cashier_code ??
    user?.employee_code ??
    user?.employeeCode ??
    user?.cashier_code ??
    user?.code ??
    (isEmailCredential ? null : normalizedIdentifier);

  return {
    user,
    error: null,
  };
}

async function fetchMenuItemsFromSupabaseFallback() {
  if (!supabase) {
    return {
      items: [],
      error: {
        message: "Menu API is offline and Supabase fallback is unavailable.",
      },
    };
  }

  const { data, error } = await selectMenuItemsWithFallback();

  if (error) {
    return {
      items: [],
      error: {
        message: error.message || "Supabase fallback menu query failed.",
      },
    };
  }

  return {
    items: Array.isArray(data) ? data : [],
    error: null,
  };
}

export async function fetchMenuItemsFromSpecificSupabaseTable(tableName) {
  if (!supabase) {
    return {
      items: [],
      error: {
        message: "Menu API is offline and Supabase fallback is unavailable.",
      },
    };
  }

  const normalizedTableName = typeof tableName === "string" ? tableName.trim() : "";

  if (!normalizedTableName) {
    return {
      items: [],
      error: {
        message: "A Supabase table name is required.",
      },
    };
  }

  const { data, error } = await selectMenuItemsFromTable(normalizedTableName);

  if (error) {
    return {
      items: [],
      error: {
        message: error.message || `Unable to load menu items from table "${normalizedTableName}".`,
      },
    };
  }

  return {
    items: Array.isArray(data) ? data : [],
    error: null,
  };
}

export async function fetchMenuItemsFromSupabaseTable() {
  return fetchMenuItemsFromSupabaseFallback();
}

async function fetchMenuCategoriesFromSupabaseFallback() {
  if (!supabase) {
    return {
      categories: [],
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const attempts = [];
  const successfulEmptyTables = [];

  for (const tableName of categoryTableCandidates) {
    const { data, error } = await selectCategoriesFromTable(tableName);

    if (!error) {
      const normalizedCategories = Array.isArray(data)
        ? data.map(normalizeCategoryRow).filter((row) => Number.isFinite(row.id) && row.id > 0 && row.label)
        : [];

      if (normalizedCategories.length === 0) {
        successfulEmptyTables.push(tableName);
        continue;
      }

      return {
        categories: normalizedCategories,
        error: null,
      };
    }

    attempts.push({
      tableName,
      message: error?.message ?? "Unknown error",
    });
  }

  if (successfulEmptyTables.length > 0 && attempts.length === 0) {
    return {
      categories: [],
      error: null,
    };
  }

  const attemptSummary = attempts
    .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
    .join(" | ");

  return {
    categories: [],
    error: {
      message:
        `Unable to load categories. Tried table names ${categoryTableCandidates.join(", ")}.` +
        (successfulEmptyTables.length > 0
          ? ` Empty tables: ${successfulEmptyTables.join(", ")}.`
          : "") +
        (attemptSummary ? ` ${attemptSummary}` : ""),
    },
  };
}

export async function fetchMenuCategoriesFromSupabaseTable() {
  return fetchMenuCategoriesFromSupabaseFallback();
}

export async function fetchOrdersSummary() {
  if (!supabase) {
    return {
      summary: null,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const attempts = [];
  const todayBounds = getUtcBoundsForLocalDay(0);
  const yesterdayBounds = getUtcBoundsForLocalDay(-1);

  for (const tableName of orderTableCandidates) {
    const { count: totalCount, error: totalError } = await supabase
      .from(tableName)
      .select("*", { count: "exact", head: true });

    if (totalError) {
      attempts.push({
        tableName,
        message: totalError?.message ?? "Unknown error",
      });
      continue;
    }

    const normalizedTotalCount = Number.isFinite(totalCount) ? totalCount : 0;

    for (const columnName of orderDateColumnCandidates) {
      const [todayResult, yesterdayResult] = await Promise.all([
        supabase
          .from(tableName)
          .select("*", { count: "exact", head: true })
          .gte(columnName, todayBounds.startIso)
          .lt(columnName, todayBounds.endIso),
        supabase
          .from(tableName)
          .select("*", { count: "exact", head: true })
          .gte(columnName, yesterdayBounds.startIso)
          .lt(columnName, yesterdayBounds.endIso),
      ]);

      const hasDateQueryErrors = Boolean(todayResult.error || yesterdayResult.error);

      if (!hasDateQueryErrors) {
        const todayCount = Number.isFinite(todayResult.count) ? todayResult.count : 0;
        const yesterdayCount = Number.isFinite(yesterdayResult.count) ? yesterdayResult.count : 0;
        const trendPercent =
          yesterdayCount === 0
            ? todayCount > 0
              ? 100
              : 0
            : ((todayCount - yesterdayCount) / yesterdayCount) * 100;

        return {
          summary: {
            totalOrders: normalizedTotalCount,
            todayOrders: todayCount,
            yesterdayOrders: yesterdayCount,
            trendPercent,
          },
          error: null,
        };
      }

      if (todayResult.error && !isSupabaseMissingColumnError(todayResult.error, columnName)) {
        attempts.push({
          tableName,
          message: `${columnName}: ${todayResult.error?.message ?? "Unknown error"}`,
        });
      }

      if (yesterdayResult.error && !isSupabaseMissingColumnError(yesterdayResult.error, columnName)) {
        attempts.push({
          tableName,
          message: `${columnName}: ${yesterdayResult.error?.message ?? "Unknown error"}`,
        });
      }
    }

    return {
      summary: {
        totalOrders: normalizedTotalCount,
        todayOrders: null,
        yesterdayOrders: null,
        trendPercent: null,
      },
      error: null,
    };
  }

  const attemptSummary = attempts
    .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
    .join(" | ");

  return {
    summary: null,
    error: {
      message:
        `Unable to load order summary. Tried table names ${orderTableCandidates.join(", ")}.` +
        (attemptSummary ? ` ${attemptSummary}` : ""),
    },
  };
}

export async function fetchActiveRidersCount() {
  if (!supabase) {
    return {
      count: null,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const attempts = [];
  const roleIdFromRolesTable = await resolveRiderRoleIdFromRolesTable();
  const roleIdCandidates = Array.from(
    new Set(
      [...configuredRiderRoleIds, roleIdFromRolesTable]
        .map((value) => Number(value))
        .filter((value) => Number.isFinite(value) && value > 0),
    ),
  );

  if (roleIdCandidates.length > 0) {
    const { count, error } = await supabase
      .from("users")
      .select("*", { count: "exact", head: true })
      .in("role_id", roleIdCandidates);

    if (!error) {
      return {
        count: Number.isFinite(count) ? count : 0,
        error: null,
      };
    }

    if (isRowLevelSecurityError(error)) {
      return {
        count: null,
        error: {
          message: `Unable to load riders because Supabase RLS is blocking SELECT on "users".`,
        },
      };
    }

    if (!isSupabaseMissingColumnError(error, "role_id") && !isSupabaseMissingTableError(error, "users")) {
      attempts.push({
        tableName: "users",
        message: `role_id: ${error?.message ?? "Unknown error"}`,
      });
    }
  }

  const { count: roleNameCount, error: roleNameError } = await supabase
    .from("users")
    .select("*", { count: "exact", head: true })
    .ilike("role_name", "rider");

  if (!roleNameError) {
    return {
      count: Number.isFinite(roleNameCount) ? roleNameCount : 0,
      error: null,
    };
  }

  if (isRowLevelSecurityError(roleNameError)) {
    return {
      count: null,
      error: {
        message: `Unable to load riders because Supabase RLS is blocking SELECT on "users".`,
      },
    };
  }

  if (!isSupabaseMissingColumnError(roleNameError, "role_name") && !isSupabaseMissingTableError(roleNameError, "users")) {
    attempts.push({
      tableName: "users",
      message: `role_name: ${roleNameError?.message ?? "Unknown error"}`,
    });
  }

  const attemptSummary = attempts
    .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
    .join(" | ");

  return {
    count: null,
    error: {
      message: `Unable to load active riders from users table.${attemptSummary ? ` ${attemptSummary}` : ""}`,
    },
  };
}

export async function fetchDailySalesReport(daysCount = 9, options = {}) {
  if (!supabase) {
    return {
      report: null,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedDaysCount = Number.isFinite(daysCount) ? Math.max(1, Math.floor(daysCount)) : 1;
  const preferredTableName = String(options?.tableName ?? "").trim();
  const normalizedTableCandidates = Array.from(
    new Set(
      [preferredTableName || "order_items", ...orderItemTableCandidates]
        .map((tableName) => String(tableName ?? "").trim())
        .filter(Boolean),
    ),
  );
  const attempts = [];
  const dayKeys = buildRecentLocalDateKeys(normalizedDaysCount);
  const { startIso, endIso } = getUtcBoundsForRecentLocalDays(normalizedDaysCount);

  for (const tableName of normalizedTableCandidates) {
    for (const dateColumnName of orderItemDateColumnCandidates) {
      const { data, error } = await supabase
        .from(tableName)
        .select("*")
        .gte(dateColumnName, startIso)
        .lt(dateColumnName, endIso);

      if (error) {
        if (!isSupabaseMissingColumnError(error, dateColumnName) && !isSupabaseMissingTableError(error, tableName)) {
          attempts.push({
            tableName,
            message: `${dateColumnName}: ${error?.message ?? "Unknown error"}`,
          });
        }
        continue;
      }

      const totalsByDay = Object.fromEntries(dayKeys.map((dayKey) => [dayKey, 0]));
      const records = Array.isArray(data) ? data : [];

      for (const record of records) {
        const rawDateValue = record?.[dateColumnName];
        const parsedDate = rawDateValue ? new Date(rawDateValue) : null;

        if (!parsedDate || Number.isNaN(parsedDate.getTime())) {
          continue;
        }

        const dayKey = formatLocalDateKey(parsedDate);

        if (!(dayKey in totalsByDay)) {
          continue;
        }

        totalsByDay[dayKey] += resolveOrderItemRowAmount(record);
      }

      // Deduct approved/refunded requests so dashboard sales reflect net sales.
      const refundDeductionsByDay = Object.fromEntries(dayKeys.map((dayKey) => [dayKey, 0]));
      const isDeductibleRefundStatus = (rawStatus) => {
        const statusText = String(rawStatus ?? "").trim().toLowerCase();
        return statusText === "approved" || statusText === "refunded" || statusText === "closed";
      };
      const applyRefundRowsToDailyDeductions = (rows = [], timestampField = "updated_at") => {
        for (const row of rows) {
          if (!isDeductibleRefundStatus(row?.status)) {
            continue;
          }

          const amount = toCurrencyNumber(row?.amount);
          if (!Number.isFinite(amount) || amount <= 0) {
            continue;
          }

          const parsedDate = new Date(row?.[timestampField] ?? row?.updated_at ?? row?.created_at ?? "");
          if (Number.isNaN(parsedDate.getTime())) {
            continue;
          }

          const dayKey = formatLocalDateKey(parsedDate);
          if (!(dayKey in refundDeductionsByDay)) {
            continue;
          }

          refundDeductionsByDay[dayKey] += amount;
        }
      };

      const { data: refundRowsByUpdatedAt, error: refundUpdatedAtError } = await supabase
        .from("refund_requests")
        .select("amount,status,updated_at,created_at")
        .gte("updated_at", startIso)
        .lt("updated_at", endIso);

      if (!refundUpdatedAtError) {
        applyRefundRowsToDailyDeductions(Array.isArray(refundRowsByUpdatedAt) ? refundRowsByUpdatedAt : [], "updated_at");
      } else if (isSupabaseMissingColumnError(refundUpdatedAtError, "updated_at")) {
        const { data: refundRowsByCreatedAt } = await supabase
          .from("refund_requests")
          .select("amount,status,created_at")
          .gte("created_at", startIso)
          .lt("created_at", endIso);
        applyRefundRowsToDailyDeductions(Array.isArray(refundRowsByCreatedAt) ? refundRowsByCreatedAt : [], "created_at");
      }

      for (const dayKey of dayKeys) {
        totalsByDay[dayKey] = Math.max(0, totalsByDay[dayKey] - (refundDeductionsByDay[dayKey] || 0));
      }

      const dailyTotals = dayKeys.map((dayKey) => roundCurrency(totalsByDay[dayKey]));
      const todaySales = dailyTotals[dailyTotals.length - 1] ?? 0;

      return {
        report: {
          todaySales,
          dailyTotals,
          dayKeys,
        },
        error: null,
      };
    }
  }

  const attemptSummary = attempts
    .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
    .join(" | ");

  return {
    report: null,
    error: {
      message:
        `Unable to load daily sales report. Tried table names ${normalizedTableCandidates.join(", ")}.` +
        (attemptSummary ? ` ${attemptSummary}` : ""),
    },
  };
}

export async function fetchDailySalesAuditRows(daysCount = 7, options = {}) {
  if (!supabase) {
    return {
      rows: [],
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedDaysCount = Number.isFinite(daysCount) ? Math.max(1, Math.floor(daysCount)) : 1;
  const preferredTableName = String(options?.tableName ?? "").trim();
  const normalizedTableCandidates = Array.from(
    new Set(
      [preferredTableName || "order_items", ...orderItemTableCandidates]
        .map((tableName) => String(tableName ?? "").trim())
        .filter(Boolean),
    ),
  );
  const attempts = [];
  const explicitDateRange = getUtcBoundsForLocalDateRange(options?.startDate, options?.endDate);
  const customDayKeys = explicitDateRange
    ? buildLocalDateKeysFromRange(explicitDateRange.startDateKey, explicitDateRange.endDateKey)
    : [];
  const dayKeys = customDayKeys.length > 0 ? customDayKeys : buildRecentLocalDateKeys(normalizedDaysCount);
  const { startIso, endIso } = explicitDateRange ?? getUtcBoundsForRecentLocalDays(normalizedDaysCount);

  for (const tableName of normalizedTableCandidates) {
    for (const dateColumnName of orderItemDateColumnCandidates) {
      const { data, error } = await supabase
        .from(tableName)
        .select("*")
        .gte(dateColumnName, startIso)
        .lt(dateColumnName, endIso);

      if (error) {
        if (!isSupabaseMissingColumnError(error, dateColumnName) && !isSupabaseMissingTableError(error, tableName)) {
          attempts.push({
            tableName,
            message: `${dateColumnName}: ${error?.message ?? "Unknown error"}`,
          });
        }
        continue;
      }

      const bucketsByDay = Object.fromEntries(
        dayKeys.map((dayKey) => [
          dayKey,
          {
            revenue: 0,
            lineItems: 0,
            orderIds: new Set(),
          },
        ]),
      );
      const records = Array.isArray(data) ? data : [];

      for (const record of records) {
        const rawDateValue = record?.[dateColumnName];
        const parsedDate = rawDateValue ? new Date(rawDateValue) : null;

        if (!parsedDate || Number.isNaN(parsedDate.getTime())) {
          continue;
        }

        const dayKey = formatLocalDateKey(parsedDate);
        const bucket = bucketsByDay[dayKey];

        if (!bucket) {
          continue;
        }

        bucket.revenue += resolveOrderItemRowAmount(record);
        bucket.lineItems += 1;

        for (const orderIdColumnName of orderItemOrderIdColumnCandidates) {
          const rawOrderId = getRecordFieldValue(record, orderIdColumnName);
          const normalizedOrderId = String(rawOrderId ?? "").trim();

          if (normalizedOrderId) {
            bucket.orderIds.add(normalizedOrderId);
            break;
          }
        }
      }

      const rows = dayKeys.map((dayKey) => {
        const bucket = bucketsByDay[dayKey];
        const orders = bucket.orderIds.size > 0 ? bucket.orderIds.size : bucket.lineItems;
        const revenue = roundCurrency(bucket.revenue);
        const avgValue = orders > 0 ? roundCurrency(revenue / orders) : 0;

        return {
          dayKey,
          orders,
          avgValue,
          revenue,
        };
      });

      return {
        rows,
        error: null,
      };
    }
  }

  const attemptSummary = attempts
    .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
    .join(" | ");

  return {
    rows: [],
    error: {
      message:
        `Unable to load daily sales audit rows. Tried table names ${normalizedTableCandidates.join(", ")}.` +
        (attemptSummary ? ` ${attemptSummary}` : ""),
    },
  };
}

export async function fetchTopSellingOrderItems(daysCount = 7, limitCount = 3, options = {}) {
  if (!supabase) {
    return {
      items: [],
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedDaysCount = Number.isFinite(daysCount) ? Math.max(1, Math.floor(daysCount)) : 1;
  const normalizedLimitCount = Number.isFinite(limitCount) ? Math.max(1, Math.floor(limitCount)) : 3;
  const preferredTableName = String(options?.tableName ?? "").trim();
  const normalizedTableCandidates = Array.from(
    new Set(
      [preferredTableName || "order_items", ...orderItemTableCandidates]
        .map((tableName) => String(tableName ?? "").trim())
        .filter(Boolean),
    ),
  );
  const attempts = [];
  const { startIso, endIso } = getUtcBoundsForRecentLocalDays(normalizedDaysCount);

  for (const tableName of normalizedTableCandidates) {
    for (const dateColumnName of orderItemDateColumnCandidates) {
      const { data, error } = await supabase
        .from(tableName)
        .select("*")
        .gte(dateColumnName, startIso)
        .lt(dateColumnName, endIso);

      if (error) {
        if (!isSupabaseMissingColumnError(error, dateColumnName) && !isSupabaseMissingTableError(error, tableName)) {
          attempts.push({
            tableName,
            message: `${dateColumnName}: ${error?.message ?? "Unknown error"}`,
          });
        }
        continue;
      }

      const aggregate = new Map();
      const records = Array.isArray(data) ? data : [];

      for (const record of records) {
        const lineItems = extractTopSellingLineItemsFromOrderItemRecord(record);

        for (const lineItem of lineItems) {
          const itemName = String(lineItem?.itemName ?? "").trim();

          if (!itemName) {
            continue;
          }

          const itemKey = String(lineItem?.itemKey ?? itemName.toLowerCase()).trim() || itemName.toLowerCase();
          const quantity = Number(lineItem?.quantity);
          const normalizedQuantity = Number.isFinite(quantity) && quantity > 0 ? quantity : 1;
          const revenue = Number(lineItem?.revenue);
          const normalizedRevenue = Number.isFinite(revenue) ? revenue : 0;
          const orderId = String(lineItem?.orderId ?? "").trim();

          if (!aggregate.has(itemKey)) {
            aggregate.set(itemKey, {
              itemKey,
              itemName,
              unitsSold: 0,
              revenue: 0,
              lineHits: 0,
              orderIds: new Set(),
            });
          }

          const bucket = aggregate.get(itemKey);
          bucket.unitsSold += normalizedQuantity;
          bucket.revenue += normalizedRevenue;
          bucket.lineHits += 1;

          if (orderId) {
            bucket.orderIds.add(orderId);
          }
        }
      }

      const totalUnits = Array.from(aggregate.values()).reduce((sum, bucket) => sum + bucket.unitsSold, 0);
      const topItems = Array.from(aggregate.values())
        .map((bucket) => {
          const orders = bucket.orderIds.size > 0 ? bucket.orderIds.size : bucket.lineHits;
          const sharePercent = totalUnits > 0 ? (bucket.unitsSold / totalUnits) * 100 : 0;

          return {
            itemKey: bucket.itemKey,
            itemName: bucket.itemName,
            unitsSold: Math.max(0, Math.round(bucket.unitsSold)),
            orders,
            revenue: roundCurrency(bucket.revenue),
            sharePercent: Math.round((sharePercent + Number.EPSILON) * 10) / 10,
          };
        })
        .sort((first, second) => {
          if (second.orders !== first.orders) {
            return second.orders - first.orders;
          }

          if (second.unitsSold !== first.unitsSold) {
            return second.unitsSold - first.unitsSold;
          }

          if (second.revenue !== first.revenue) {
            return second.revenue - first.revenue;
          }

          return first.itemName.localeCompare(second.itemName);
        })
        .slice(0, normalizedLimitCount);

      return {
        items: topItems,
        error: null,
      };
    }
  }

  const attemptSummary = attempts
    .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
    .join(" | ");

  return {
    items: [],
    error: {
      message:
        `Unable to load top-selling order items. Tried table names ${normalizedTableCandidates.join(", ")}.` +
        (attemptSummary ? ` ${attemptSummary}` : ""),
    },
  };
}

export async function fetchTerminalAuditRows(daysCount = 7, limitCount = 10, options = {}) {
  if (!supabase) {
    return {
      rows: [],
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedDaysCount = Number.isFinite(daysCount) ? Math.max(1, Math.floor(daysCount)) : 1;
  const normalizedLimitCount = Number.isFinite(limitCount) ? Math.max(1, Math.floor(limitCount)) : 10;
  const preferredTableName = String(options?.tableName ?? "").trim();
  const normalizedTableCandidates = Array.from(
    new Set(
      [preferredTableName || "orders", ...orderTableCandidates]
        .map((tableName) => String(tableName ?? "").trim())
        .filter(Boolean),
    ),
  );
  const attempts = [];
  const explicitDateRange = getUtcBoundsForLocalDateRange(options?.startDate, options?.endDate);
  const { startIso, endIso } = explicitDateRange ?? getUtcBoundsForRecentLocalDays(normalizedDaysCount);

  for (const tableName of normalizedTableCandidates) {
    for (const dateColumnName of orderDateColumnCandidates) {
      const { data, error } = await supabase
        .from(tableName)
        .select("*")
        .gte(dateColumnName, startIso)
        .lt(dateColumnName, endIso);

      if (error) {
        if (!isSupabaseMissingColumnError(error, dateColumnName) && !isSupabaseMissingTableError(error, tableName)) {
          attempts.push({
            tableName,
            message: `${dateColumnName}: ${error?.message ?? "Unknown error"}`,
          });
        }
        continue;
      }

      const aggregate = new Map();
      const records = Array.isArray(data) ? data : [];

      for (const record of records) {
        if (!isPosCashierOrderRecord(record) && !isLikelyInStoreTerminalOrderRecord(record)) {
          continue;
        }

        const cashierName = resolveOrderCashierName(record);
        const cashierId = resolveOrderCashierIdentifier(record);
        const normalizedCashierName =
          cashierName || (cashierId ? `Cashier ${cashierId}` : "POS Terminal");

        if (!normalizedCashierName && !cashierId) {
          continue;
        }

        const bucketKey = cashierId ? `id:${cashierId}` : `name:${normalizedCashierName.toLowerCase()}`;

        if (!aggregate.has(bucketKey)) {
          aggregate.set(bucketKey, {
            cashierKey: bucketKey,
            cashierName: normalizedCashierName || "Cashier",
            cashierId: cashierId || null,
            orderIds: new Set(),
            voidOrderIds: new Set(),
            fallbackTransactions: 0,
            fallbackVoidTransactions: 0,
            totalSales: 0,
            dineInSales: 0,
            takeoutSales: 0,
          });
        }

        const bucket = aggregate.get(bucketKey);
        const orderId = resolveOrderIdentifier(record);
        const statusText = resolveOrderStatusText(record);
        const isVoid = isTerminalAuditVoidStatus(statusText);
        const amount = resolveOrderRowAmount(record);
        const serviceBucket = normalizeOrderServiceBucket(resolveOrderServiceTypeText(record));

        if (Number.isFinite(amount) && !isVoid) {
          bucket.totalSales += amount;

          if (serviceBucket === "dine_in") {
            bucket.dineInSales += amount;
          } else if (serviceBucket === "takeout") {
            bucket.takeoutSales += amount;
          }
        }

        if (orderId) {
          bucket.orderIds.add(orderId);
          if (isVoid) {
            bucket.voidOrderIds.add(orderId);
          }
          continue;
        }

        bucket.fallbackTransactions += 1;
        if (isVoid) {
          bucket.fallbackVoidTransactions += 1;
        }
      }

      const rows = Array.from(aggregate.values())
        .map((bucket) => {
          const transactions = bucket.orderIds.size > 0 ? bucket.orderIds.size : bucket.fallbackTransactions;
          const voidTransactions = bucket.orderIds.size > 0 ? bucket.voidOrderIds.size : bucket.fallbackVoidTransactions;
          const voidRate = transactions > 0 ? (voidTransactions / transactions) * 100 : 0;

          return {
            cashierKey: bucket.cashierKey,
            cashierName: bucket.cashierName,
            cashierId: bucket.cashierId,
            transactions,
            voidTransactions,
            voidRate: Math.round((voidRate + Number.EPSILON) * 10) / 10,
            dineInSales: roundCurrency(bucket.dineInSales),
            takeoutSales: roundCurrency(bucket.takeoutSales),
            totalSales: roundCurrency(bucket.totalSales),
          };
        })
        .filter((row) => row.transactions > 0)
        .sort((first, second) => {
          if (second.transactions !== first.transactions) {
            return second.transactions - first.transactions;
          }

          if (second.totalSales !== first.totalSales) {
            return second.totalSales - first.totalSales;
          }

          if (first.voidRate !== second.voidRate) {
            return first.voidRate - second.voidRate;
          }

          return first.cashierName.localeCompare(second.cashierName);
        })
        .slice(0, normalizedLimitCount);

      return {
        rows,
        error: null,
      };
    }
  }

  const attemptSummary = attempts
    .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
    .join(" | ");

  return {
    rows: [],
    error: {
      message:
        `Unable to load terminal audit rows from orders table. Tried table names ${normalizedTableCandidates.join(", ")}.` +
        (attemptSummary ? ` ${attemptSummary}` : ""),
    },
  };
}

function isCompletedDeliveryOrderStatus(statusText) {
  const normalized = String(statusText ?? "").trim().toLowerCase();

  if (!normalized) {
    return false;
  }

  return normalized.includes("complete_delivery") || normalized.includes("completed_delivery");
}

function isSuccessfulDeliveryOrderForCommission(orderRow) {
  const normalizedStatus = [
    resolveOrderStatusText(orderRow),
    orderRow?.status,
    orderRow?.order_status,
    orderRow?.rider_status,
  ]
    .map((value) => String(value ?? "").trim().toLowerCase())
    .filter(Boolean)
    .join(" ");

  if (!normalizedStatus) {
    return false;
  }

  if (/(cancel|declin|reject|fail|void|refund)/.test(normalizedStatus)) {
    return false;
  }

  if (isCompletedDeliveryOrderStatus(normalizedStatus)) {
    return true;
  }

  return (
    normalizedStatus.includes("delivery_completed") ||
    normalizedStatus.includes("completed") ||
    normalizedStatus.includes("delivered")
  );
}

function resolveRiderCommissionAmount(orderRow, fallbackCommissionPerDelivery) {
  const commissionFieldCandidates = [
    "rider_commission",
    "rider_earnings",
    "rider_earning",
    "delivery_commission",
    "commission",
    "comission",
    "payout_amount",
    "earning_amount",
    "earned_amount",
  ];

  for (const fieldName of commissionFieldCandidates) {
    const rawValue = orderRow?.[fieldName];
    const amount = toCurrencyNumber(rawValue);

    if (Number.isFinite(amount) && amount > 0) {
      return roundCurrency(amount);
    }
  }

  const fallbackAmount = toCurrencyNumber(fallbackCommissionPerDelivery);

  if (Number.isFinite(fallbackAmount) && fallbackAmount > 0) {
    return roundCurrency(fallbackAmount);
  }

  return 0;
}

function resolveOrderCompletedTimestamp(orderRow) {
  const timestampCandidates = [
    orderRow?.delivered_at,
    orderRow?.completed_at,
    orderRow?.updated_at,
    orderRow?.order_date,
    orderRow?.created_at,
  ];

  for (const rawValue of timestampCandidates) {
    const parsed = new Date(rawValue ?? "");
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }

  return new Date().toISOString();
}

function buildLocalDateKey(rawDate) {
  const date = rawDate instanceof Date ? rawDate : new Date(rawDate);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export async function fetchRiderLogisticsRows(daysCount = 7, limitCount = 10, options = {}) {
  if (!supabase) {
    return {
      rows: [],
      commissionPerDelivery: 0,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedDaysCount = Number.isFinite(daysCount) ? Math.max(1, Math.floor(daysCount)) : 1;
  const normalizedLimitCount = Number.isFinite(limitCount) ? Math.max(1, Math.floor(limitCount)) : 10;
  const normalizedCommissionPerDelivery = Number.isFinite(Number(options?.commissionPerDelivery))
    ? Math.max(0, Number(options.commissionPerDelivery))
    : Math.max(0, toCurrencyNumber(import.meta.env.VITE_RIDER_COMMISSION_PER_DELIVERY ?? 30));
  const preferredTableName = String(options?.tableName ?? "").trim();
  const normalizedTableCandidates = Array.from(
    new Set(
      [preferredTableName || "orders", ...orderTableCandidates]
        .map((tableName) => String(tableName ?? "").trim())
        .filter(Boolean),
    ),
  );
  const attempts = [];
  const explicitDateRange = getUtcBoundsForLocalDateRange(options?.startDate, options?.endDate);
  const { startIso, endIso } = explicitDateRange ?? getUtcBoundsForRecentLocalDays(normalizedDaysCount);

  for (const tableName of normalizedTableCandidates) {
    for (const dateColumnName of orderDateColumnCandidates) {
      const { data, error } = await supabase
        .from(tableName)
        .select("*")
        .gte(dateColumnName, startIso)
        .lt(dateColumnName, endIso);

      if (error) {
        if (!isSupabaseMissingColumnError(error, dateColumnName) && !isSupabaseMissingTableError(error, tableName)) {
          attempts.push({
            tableName,
            message: `${dateColumnName}: ${error?.message ?? "Unknown error"}`,
          });
        }
        continue;
      }

      const records = await attachAssignedRiderContactsToOrders(Array.isArray(data) ? data : []);
      const aggregate = new Map();

      for (const record of records) {
        const assignedRiderId = resolveOrderAssignedRiderId(record);
        const riderName = pickFirstNonEmptyText([
          record?.rider_name,
          record?.assigned_rider_name,
          record?.assigned_rider?.name,
          record?.rider?.name,
        ]);

        if (assignedRiderId === null && !riderName) {
          continue;
        }

        const riderKey = assignedRiderId !== null ? `id:${assignedRiderId}` : `name:${riderName.toLowerCase()}`;

        if (!aggregate.has(riderKey)) {
          aggregate.set(riderKey, {
            riderKey,
            riderId: assignedRiderId,
            riderName: riderName || (assignedRiderId !== null ? `Rider ${assignedRiderId}` : "Assigned Rider"),
            assignedOrders: 0,
            completedDeliveries: 0,
          });
        }

        const bucket = aggregate.get(riderKey);
        const statusText = resolveOrderStatusText(record);
        bucket.assignedOrders += 1;

        if (isCompletedDeliveryOrderStatus(statusText)) {
          bucket.completedDeliveries += 1;
        }
      }

      const rows = Array.from(aggregate.values())
        .map((bucket) => {
          const completionRate = bucket.assignedOrders > 0 ? (bucket.completedDeliveries / bucket.assignedOrders) * 100 : 0;
          const commission = roundCurrency(bucket.completedDeliveries * normalizedCommissionPerDelivery);

          return {
            riderKey: bucket.riderKey,
            riderId: bucket.riderId,
            riderName: bucket.riderName,
            assignedOrders: bucket.assignedOrders,
            deliveries: bucket.completedDeliveries,
            completionRate: Math.round((completionRate + Number.EPSILON) * 10) / 10,
            commission,
          };
        })
        .filter((row) => row.assignedOrders > 0)
        .sort((first, second) => {
          if (second.deliveries !== first.deliveries) {
            return second.deliveries - first.deliveries;
          }

          if (second.commission !== first.commission) {
            return second.commission - first.commission;
          }

          if (second.assignedOrders !== first.assignedOrders) {
            return second.assignedOrders - first.assignedOrders;
          }

          return first.riderName.localeCompare(second.riderName);
        })
        .slice(0, normalizedLimitCount);

      return {
        rows,
        commissionPerDelivery: normalizedCommissionPerDelivery,
        error: null,
      };
    }
  }

  const attemptSummary = attempts
    .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
    .join(" | ");

  return {
    rows: [],
    commissionPerDelivery: normalizedCommissionPerDelivery,
    error: {
      message:
        `Unable to load rider logistics rows from orders table. Tried table names ${normalizedTableCandidates.join(", ")}.` +
        (attemptSummary ? ` ${attemptSummary}` : ""),
    },
  };
}

export async function fetchRiderCommissionEarnings(riderUserId, options = {}) {
  if (!supabase) {
    return {
      earnings: null,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedRiderUserId = normalizeOrderIdentifier(riderUserId);
  if (normalizedRiderUserId === null) {
    return {
      earnings: null,
      error: {
        message: "Invalid rider user ID.",
      },
    };
  }

  const normalizedLimit = Math.max(1, Math.floor(toCurrencyNumber(options?.limit)) || 500);
  const normalizedCommissionPerDelivery = Number.isFinite(Number(options?.commissionPerDelivery))
    ? Math.max(0, Number(options.commissionPerDelivery))
    : Math.max(0, toCurrencyNumber(import.meta.env.VITE_RIDER_COMMISSION_PER_DELIVERY ?? 30));

  const riderTableCandidates = ["riders", "rider"];
  const riderIdentityColumnCandidates = ["user_id", "rider_id", "id", "userId", "users_id", "id_user"];
  let resolvedRiderRow = null;

  for (const tableName of riderTableCandidates) {
    for (const columnName of riderIdentityColumnCandidates) {
      const { data, error } = await supabase
        .from(tableName)
        .select("*")
        .eq(columnName, normalizedRiderUserId)
        .limit(1);

      if (!error) {
        const rows = Array.isArray(data) ? data : [];
        if (rows.length > 0) {
          resolvedRiderRow = rows[0];
          break;
        }
        continue;
      }

      if (isSupabaseMissingTableError(error, tableName) || isSupabaseMissingColumnError(error, columnName)) {
        continue;
      }

      if (isRowLevelSecurityError(error)) {
        return {
          earnings: null,
          error: {
            message:
              `Unable to load rider profile because Supabase RLS is blocking SELECT on "${tableName}". ` +
              "Please add a SELECT policy for the current role.",
          },
        };
      }
    }

    if (resolvedRiderRow) {
      break;
    }
  }

  const riderIdCandidates = new Set([String(normalizedRiderUserId)]);
  const pushRiderIdCandidate = (rawValue) => {
    const normalizedValue = normalizeOrderIdentifier(rawValue);
    if (normalizedValue !== null) {
      riderIdCandidates.add(String(normalizedValue));
    }
  };

  pushRiderIdCandidate(resolvedRiderRow?.rider_id);
  pushRiderIdCandidate(resolvedRiderRow?.id);
  pushRiderIdCandidate(resolvedRiderRow?.user_id);
  pushRiderIdCandidate(resolvedRiderRow?.users_id);
  pushRiderIdCandidate(resolvedRiderRow?.id_user);
  pushRiderIdCandidate(resolvedRiderRow?.userId);

  const orderSelectCandidates = [
    "*, customer(*), customers(*), user(*), users(*), profile(*), profiles(*)",
    "*",
  ];
  const orderSortColumns = ["order_date", "updated_at", "created_at", "id"];
  let fetchedOrders = null;
  let ordersError = null;

  for (const selectColumns of orderSelectCandidates) {
    for (const sortColumn of orderSortColumns) {
      const result = await supabase
        .from("orders")
        .select(selectColumns)
        .order(sortColumn, { ascending: false })
        .limit(normalizedLimit);

      if (!result.error) {
        fetchedOrders = Array.isArray(result.data) ? result.data : [];
        ordersError = null;
        break;
      }

      ordersError = result.error;

      if (isSupabaseMissingColumnError(result.error, sortColumn)) {
        continue;
      }

      break;
    }

    if (fetchedOrders !== null) {
      break;
    }
  }

  if (fetchedOrders === null) {
    const fallbackResult = await supabase
      .from("orders")
      .select("*")
      .limit(normalizedLimit);

    if (!fallbackResult.error) {
      fetchedOrders = Array.isArray(fallbackResult.data) ? fallbackResult.data : [];
      ordersError = null;
    } else {
      ordersError = fallbackResult.error;
    }
  }

  if (ordersError) {
    if (isRowLevelSecurityError(ordersError)) {
      return {
        earnings: null,
        error: {
          message:
            'Unable to load earnings because Supabase RLS is blocking SELECT on "orders". ' +
            "Please add a SELECT policy for the current role.",
        },
      };
    }

    return {
      earnings: null,
      error: {
        message: ordersError?.message ?? "Unable to load rider earnings.",
      },
    };
  }

  const completedRows = [];
  const seenOrderIds = new Set();

  for (const orderRow of fetchedOrders ?? []) {
    if (!isOnlineDeliveryOrderForRider(orderRow)) {
      continue;
    }

    const assignedRiderId = resolveOrderAssignedRiderId(orderRow);
    if (assignedRiderId === null || !riderIdCandidates.has(String(assignedRiderId))) {
      continue;
    }

    if (!isSuccessfulDeliveryOrderForCommission(orderRow)) {
      continue;
    }

    const orderIdentifier =
      resolveOrderIdentifier(orderRow) ||
      String(orderRow?.order_id ?? orderRow?.id ?? "").trim();
    if (!orderIdentifier) {
      continue;
    }

    if (seenOrderIds.has(orderIdentifier)) {
      continue;
    }
    seenOrderIds.add(orderIdentifier);

    const completedAt = resolveOrderCompletedTimestamp(orderRow);
    completedRows.push({
      orderId: orderIdentifier,
      completedAt,
      completedTimestamp: new Date(completedAt).getTime(),
      commission: resolveRiderCommissionAmount(orderRow, normalizedCommissionPerDelivery),
    });
  }

  const sortedCompletedRows = completedRows.sort(
    (first, second) => (second.completedTimestamp || 0) - (first.completedTimestamp || 0),
  );

  const totalCommission = roundCurrency(
    sortedCompletedRows.reduce((sum, row) => sum + toCurrencyNumber(row.commission), 0),
  );

  const todayDate = new Date();
  todayDate.setHours(0, 0, 0, 0);
  const todayDateKey = buildLocalDateKey(todayDate);
  const weeklyBuckets = [];
  const bucketByDateKey = new Map();

  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date(todayDate);
    date.setDate(todayDate.getDate() - offset);
    const dateKey = buildLocalDateKey(date);
    const bucket = {
      dateKey,
      day: date.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase(),
      amount: 0,
      deliveries: 0,
    };

    weeklyBuckets.push(bucket);
    bucketByDateKey.set(dateKey, bucket);
  }

  const activeHourKeys = new Set();
  let thisWeekDeliveries = 0;
  let todayCommission = 0;

  for (const row of sortedCompletedRows) {
    const completedDate = new Date(row.completedAt);
    if (Number.isNaN(completedDate.getTime())) {
      continue;
    }

    const dateKey = buildLocalDateKey(completedDate);
    const bucket = bucketByDateKey.get(dateKey);

    if (bucket) {
      bucket.amount = roundCurrency(bucket.amount + toCurrencyNumber(row.commission));
      bucket.deliveries += 1;
      thisWeekDeliveries += 1;
      activeHourKeys.add(`${dateKey}-${completedDate.getHours()}`);
    }

    if (dateKey === todayDateKey) {
      todayCommission = roundCurrency(todayCommission + toCurrencyNumber(row.commission));
    }
  }

  const maxWeeklyAmount = weeklyBuckets.reduce((max, bucket) => Math.max(max, bucket.amount), 0);
  const weeklyBars = weeklyBuckets.map((bucket) => ({
    day: bucket.day,
    amount: bucket.amount,
    deliveries: bucket.deliveries,
    heightPercent: maxWeeklyAmount > 0
      ? Math.max(8, Math.round((bucket.amount / maxWeeklyAmount) * 100))
      : 8,
    highlighted: maxWeeklyAmount > 0 && bucket.amount === maxWeeklyAmount,
  }));

  return {
    earnings: {
      totalCommission,
      todayCommission,
      completedDeliveries: sortedCompletedRows.length,
      thisWeekDeliveries,
      activeHoursEstimate: activeHourKeys.size,
      commissionPerDelivery: normalizedCommissionPerDelivery,
      weeklyBars,
      recentCommissions: sortedCompletedRows.slice(0, normalizedLimit).map((row) => ({
        ...row,
        transactionId: `ORD-${row.orderId}`,
      })),
      syncedAt: new Date().toISOString(),
    },
    error: null,
  };
}

function resolveOrderCustomerNameForHistory(orderRow) {
  const relationshipRecords = ORDER_CUSTOMER_RELATIONSHIP_CANDIDATES.flatMap((fieldName) =>
    normalizeRecordList(orderRow?.[fieldName]),
  );
  const relationshipNames = relationshipRecords.map((record) =>
    pickFirstNonEmptyText([
      record?.customer_name,
      record?.name,
      record?.full_name,
      `${String(record?.first_name ?? "").trim()} ${String(record?.last_name ?? "").trim()}`.trim(),
      resolveUserName(record),
    ]),
  );

  return (
    pickFirstNonEmptyText([
      orderRow?.customer_name,
      orderRow?.customerName,
      orderRow?.recipient_name,
      orderRow?.customer_full_name,
      ...relationshipNames,
    ]) || "Customer"
  );
}

function resolveOrderDeliveryAddressForHistory(orderRow) {
  const relationshipRecords = ORDER_CUSTOMER_RELATIONSHIP_CANDIDATES.flatMap((fieldName) =>
    normalizeRecordList(orderRow?.[fieldName]),
  );
  const addressCandidates = [
    orderRow?.delivery_address,
    orderRow?.order_address,
    orderRow?.customer_address,
    orderRow?.destination_address,
    orderRow?.shipping_address,
    orderRow?.dropoff_address,
    orderRow?.full_address,
    orderRow?.address,
    ...relationshipRecords.flatMap((record) => [
      record?.delivery_address,
      record?.order_address,
      record?.customer_address,
      record?.destination_address,
      record?.shipping_address,
      record?.dropoff_address,
      record?.full_address,
      record?.address,
    ]),
  ];

  return (
    addressCandidates
      .map((value) => normalizeDeliveryAddressText(value))
      .find(Boolean) || "Address not specified"
  );
}

function resolveOrderDeliveryStatusForHistory(orderRow) {
  const statusCandidates = [
    resolveOrderStatusText(orderRow),
    orderRow?.status,
    orderRow?.order_status,
    orderRow?.rider_status,
  ];
  const normalizedStatus = statusCandidates
    .map((value) => String(value ?? "").trim().toLowerCase())
    .find(Boolean);

  if (!normalizedStatus) {
    return "Delivered";
  }

  if (/(completed|delivered|complete_delivery|completed_delivery|delivery_completed)/.test(normalizedStatus)) {
    return "Delivered";
  }

  return toTitleCaseLabel(normalizedStatus.replace(/_/g, " ")) || "Delivered";
}

export async function fetchRiderCompletedDeliveries(riderUserId, options = {}) {
  if (!supabase) {
    return {
      deliveries: [],
      summary: {
        totalDeliveries: 0,
        totalPayout: 0,
        todayDeliveries: 0,
        thisMonthDeliveries: 0,
        lastDeliveredAt: "",
        syncedAt: "",
      },
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedRiderUserId = normalizeOrderIdentifier(riderUserId);
  if (normalizedRiderUserId === null) {
    return {
      deliveries: [],
      summary: {
        totalDeliveries: 0,
        totalPayout: 0,
        todayDeliveries: 0,
        thisMonthDeliveries: 0,
        lastDeliveredAt: "",
        syncedAt: "",
      },
      error: {
        message: "Invalid rider user ID.",
      },
    };
  }

  const normalizedLimit = Math.max(1, Math.floor(toCurrencyNumber(options?.limit)) || 120);
  const normalizedCommissionPerDelivery = Number.isFinite(Number(options?.commissionPerDelivery))
    ? Math.max(0, Number(options.commissionPerDelivery))
    : Math.max(0, toCurrencyNumber(import.meta.env.VITE_RIDER_COMMISSION_PER_DELIVERY ?? 30));

  const riderTableCandidates = ["riders", "rider"];
  const riderIdentityColumnCandidates = ["user_id", "rider_id", "id", "userId", "users_id", "id_user"];
  let resolvedRiderRow = null;

  for (const tableName of riderTableCandidates) {
    for (const columnName of riderIdentityColumnCandidates) {
      const { data, error } = await supabase
        .from(tableName)
        .select("*")
        .eq(columnName, normalizedRiderUserId)
        .limit(1);

      if (!error) {
        const rows = Array.isArray(data) ? data : [];
        if (rows.length > 0) {
          resolvedRiderRow = rows[0];
          break;
        }
        continue;
      }

      if (isSupabaseMissingTableError(error, tableName) || isSupabaseMissingColumnError(error, columnName)) {
        continue;
      }

      if (isRowLevelSecurityError(error)) {
        return {
          deliveries: [],
          summary: {
            totalDeliveries: 0,
            totalPayout: 0,
            todayDeliveries: 0,
            thisMonthDeliveries: 0,
            lastDeliveredAt: "",
            syncedAt: "",
          },
          error: {
            message:
              `Unable to load rider profile because Supabase RLS is blocking SELECT on "${tableName}". ` +
              "Please add a SELECT policy for the current role.",
          },
        };
      }
    }

    if (resolvedRiderRow) {
      break;
    }
  }

  const riderIdCandidates = new Set([String(normalizedRiderUserId)]);
  const pushRiderIdCandidate = (rawValue) => {
    const normalizedValue = normalizeOrderIdentifier(rawValue);
    if (normalizedValue !== null) {
      riderIdCandidates.add(String(normalizedValue));
    }
  };

  pushRiderIdCandidate(resolvedRiderRow?.rider_id);
  pushRiderIdCandidate(resolvedRiderRow?.id);
  pushRiderIdCandidate(resolvedRiderRow?.user_id);
  pushRiderIdCandidate(resolvedRiderRow?.users_id);
  pushRiderIdCandidate(resolvedRiderRow?.id_user);
  pushRiderIdCandidate(resolvedRiderRow?.userId);

  const orderSelectCandidates = [
    "*, customer(*), customers(*), user(*), users(*), profile(*), profiles(*)",
    "*",
  ];
  const orderSortColumns = ["delivered_at", "completed_at", "updated_at", "order_date", "created_at", "id"];
  const queryLimit = Math.max(normalizedLimit * 5, 500);
  let fetchedOrders = null;
  let ordersError = null;

  for (const selectColumns of orderSelectCandidates) {
    for (const sortColumn of orderSortColumns) {
      const result = await supabase
        .from("orders")
        .select(selectColumns)
        .order(sortColumn, { ascending: false })
        .limit(queryLimit);

      if (!result.error) {
        fetchedOrders = Array.isArray(result.data) ? result.data : [];
        ordersError = null;
        break;
      }

      ordersError = result.error;

      if (isSupabaseMissingColumnError(result.error, sortColumn)) {
        continue;
      }

      break;
    }

    if (fetchedOrders !== null) {
      break;
    }
  }

  if (fetchedOrders === null) {
    const fallbackResult = await supabase
      .from("orders")
      .select("*")
      .limit(queryLimit);

    if (!fallbackResult.error) {
      fetchedOrders = Array.isArray(fallbackResult.data) ? fallbackResult.data : [];
      ordersError = null;
    } else {
      ordersError = fallbackResult.error;
    }
  }

  if (ordersError) {
    if (isRowLevelSecurityError(ordersError)) {
      return {
        deliveries: [],
        summary: {
          totalDeliveries: 0,
          totalPayout: 0,
          todayDeliveries: 0,
          thisMonthDeliveries: 0,
          lastDeliveredAt: "",
          syncedAt: "",
        },
        error: {
          message:
            'Unable to load rider delivery history because Supabase RLS is blocking SELECT on "orders". ' +
            "Please add a SELECT policy for the current role.",
        },
      };
    }

    return {
      deliveries: [],
      summary: {
        totalDeliveries: 0,
        totalPayout: 0,
        todayDeliveries: 0,
        thisMonthDeliveries: 0,
        lastDeliveredAt: "",
        syncedAt: "",
      },
      error: {
        message: ordersError?.message ?? "Unable to load rider delivery history.",
      },
    };
  }

  const completedRows = [];
  const seenOrderIds = new Set();

  for (const orderRow of fetchedOrders ?? []) {
    if (!isOnlineDeliveryOrderForRider(orderRow)) {
      continue;
    }

    const assignedRiderId = resolveOrderAssignedRiderId(orderRow);
    if (assignedRiderId === null || !riderIdCandidates.has(String(assignedRiderId))) {
      continue;
    }

    if (!isSuccessfulDeliveryOrderForCommission(orderRow)) {
      continue;
    }

    const orderIdentifier =
      resolveOrderIdentifier(orderRow) ||
      String(orderRow?.order_id ?? orderRow?.id ?? "").trim();
    if (!orderIdentifier) {
      continue;
    }

    if (seenOrderIds.has(orderIdentifier)) {
      continue;
    }
    seenOrderIds.add(orderIdentifier);

    const completedAt = resolveOrderCompletedTimestamp(orderRow);
    const payoutAmount = resolveRiderCommissionAmount(orderRow, normalizedCommissionPerDelivery);

    completedRows.push({
      orderId: orderIdentifier,
      transactionId: `ORD-${orderIdentifier}`,
      customerName: resolveOrderCustomerNameForHistory(orderRow),
      deliveryAddress: resolveOrderDeliveryAddressForHistory(orderRow),
      status: resolveOrderDeliveryStatusForHistory(orderRow),
      completedAt,
      completedTimestamp: new Date(completedAt).getTime(),
      payoutAmount: roundCurrency(payoutAmount),
    });
  }

  const deliveries = completedRows
    .sort((first, second) => (second.completedTimestamp || 0) - (first.completedTimestamp || 0))
    .slice(0, normalizedLimit);
  const totalPayout = roundCurrency(
    deliveries.reduce((sum, row) => sum + toCurrencyNumber(row.payoutAmount), 0),
  );
  const now = new Date();
  const todayKey = buildLocalDateKey(now);
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  let todayDeliveries = 0;
  let thisMonthDeliveries = 0;

  for (const row of deliveries) {
    const completedDate = new Date(row.completedAt);
    if (Number.isNaN(completedDate.getTime())) {
      continue;
    }

    if (buildLocalDateKey(completedDate) === todayKey) {
      todayDeliveries += 1;
    }

    if (completedDate.getFullYear() === currentYear && completedDate.getMonth() === currentMonth) {
      thisMonthDeliveries += 1;
    }
  }

  return {
    deliveries,
    summary: {
      totalDeliveries: deliveries.length,
      totalPayout,
      todayDeliveries,
      thisMonthDeliveries,
      lastDeliveredAt: deliveries[0]?.completedAt ?? "",
      syncedAt: new Date().toISOString(),
    },
    error: null,
  };
}

export async function fetchRiderPayoutRequestedTotal(riderUserId, options = {}) {
  if (!supabase) {
    return {
      totalRequested: 0,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedRiderUserId = normalizeOrderIdentifier(riderUserId);
  if (normalizedRiderUserId === null) {
    return {
      totalRequested: 0,
      error: {
        message: "Invalid rider user ID.",
      },
    };
  }

  const normalizedLimit = Math.max(1, Math.floor(toCurrencyNumber(options?.limit)) || 800);
  const normalizedDeductionMode = String(options?.deductionMode ?? "confirmed_only").trim().toLowerCase();
  const payoutTableCandidates = ["rider_payouts", "rider_payout"];
  const riderIdColumnCandidates = ["rider_user_id", "user_id", "rider_id", "users_id", "id_user", "userId"];
  const riderEmailColumnCandidates = ["rider_email", "email", "user_email"];
  const statusColumnCandidates = ["payout_status", "status", "request_status", "state"];
  const amountColumnCandidates = [
    "total_amount",
    "total_cash_out_amount",
    "total_cashout_amount",
    "cashout_amount",
    "payout_amount",
    "amount",
    "requested_amount",
  ];
  const attempts = [];
  const riderIdentityMatches = new Set();
  const riderEmailMatches = new Set();

  const addRiderIdentityCandidate = (value) => {
    if (value === null || value === undefined) {
      return;
    }

    const textValue = String(value).trim();
    if (textValue) {
      riderIdentityMatches.add(textValue);
    }

    const normalizedValue = normalizeOrderIdentifier(value);
    if (normalizedValue !== null) {
      riderIdentityMatches.add(String(normalizedValue));
    }
  };

  const addRiderEmailCandidate = (value) => {
    const textValue = String(value ?? "").trim().toLowerCase();
    if (textValue) {
      riderEmailMatches.add(textValue);
    }
  };

  addRiderIdentityCandidate(riderUserId);
  addRiderIdentityCandidate(normalizedRiderUserId);
  addRiderIdentityCandidate(options?.riderId);
  addRiderEmailCandidate(options?.riderEmail);
  addRiderEmailCandidate(options?.riderUserRow?.email);

  const { rider: resolvedRiderRow } = await fetchRiderDetailsForUser({
    userRow: options?.riderUserRow ?? null,
    userId: riderUserId,
    email: options?.riderEmail ?? options?.riderUserRow?.email ?? "",
  });

  if (resolvedRiderRow && typeof resolvedRiderRow === "object") {
    addRiderIdentityCandidate(resolvedRiderRow?.rider_id);
    addRiderIdentityCandidate(resolvedRiderRow?.id);
    addRiderIdentityCandidate(resolvedRiderRow?.user_id);
    addRiderIdentityCandidate(resolvedRiderRow?.users_id);
    addRiderIdentityCandidate(resolvedRiderRow?.id_user);
    addRiderIdentityCandidate(resolvedRiderRow?.userId);
    addRiderEmailCandidate(resolvedRiderRow?.email);
    addRiderEmailCandidate(resolvedRiderRow?.rider_email);
    addRiderEmailCandidate(resolvedRiderRow?.user_email);
  }

  for (const tableName of payoutTableCandidates) {
    let result = await supabase
      .from(tableName)
      .select("*")
      .order("created_at", { ascending: false })
      .limit(normalizedLimit);

    if (result.error && isSupabaseMissingColumnError(result.error, "created_at")) {
      result = await supabase
        .from(tableName)
        .select("*")
        .limit(normalizedLimit);
    }

    if (result.error) {
      if (isSupabaseMissingTableError(result.error, tableName)) {
        continue;
      }

      if (isRowLevelSecurityError(result.error)) {
        return {
          totalRequested: 0,
          error: {
            message:
              `Unable to load payout requests because Supabase RLS is blocking SELECT on "${tableName}". ` +
              "Please add a SELECT policy for the current role.",
          },
        };
      }

      attempts.push({
        tableName,
        message: result.error?.message ?? "Unknown error",
      });
      continue;
    }

    const rows = Array.isArray(result.data) ? result.data : [];
    let totalRequested = 0;

    for (const row of rows) {
      const belongsToRiderById = riderIdColumnCandidates.some((columnName) => {
        const rowValue = row?.[columnName];
        const normalizedRowId = normalizeOrderIdentifier(rowValue);
        const textRowId = String(rowValue ?? "").trim();

        return (
          (normalizedRowId !== null && riderIdentityMatches.has(String(normalizedRowId))) ||
          (textRowId && riderIdentityMatches.has(textRowId))
        );
      });
      const belongsToRiderByEmail = riderEmailColumnCandidates.some((columnName) => {
        const rowEmail = String(row?.[columnName] ?? "").trim().toLowerCase();
        return rowEmail && riderEmailMatches.has(rowEmail);
      });
      const belongsToRider = belongsToRiderById || belongsToRiderByEmail;

      if (!belongsToRider) {
        continue;
      }

      const statusValues = statusColumnCandidates
        .map((columnName) => String(row?.[columnName] ?? "").trim().toLowerCase())
        .filter(Boolean);

      const isFailedStatus = statusValues.some((statusText) =>
        /(reject|cancel|fail|declin|void|refund|revers)/.test(statusText),
      );
      const isConfirmedStatus = statusValues.some((statusText) =>
        /(confirm|completed|paid|success|sent|done|transferred)/.test(statusText),
      );

      if (normalizedDeductionMode === "confirmed_only") {
        if (!isConfirmedStatus) {
          continue;
        }
      } else if (normalizedDeductionMode === "non_failed") {
        if (isFailedStatus) {
          continue;
        }
      } else if (isFailedStatus) {
        continue;
      }

      const rowAmount = amountColumnCandidates.reduce((resolvedAmount, columnName) => {
        if (resolvedAmount > 0) {
          return resolvedAmount;
        }

        const parsed = toCurrencyNumber(row?.[columnName]);
        return Number.isFinite(parsed) && parsed > 0 ? parsed : resolvedAmount;
      }, 0);

      totalRequested += rowAmount;
    }

    return {
      totalRequested: roundCurrency(totalRequested),
      error: null,
    };
  }

  if (attempts.length > 0) {
    const attemptSummary = attempts
      .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
      .join(" | ");

    return {
      totalRequested: 0,
      error: {
        message:
          `Unable to load rider payout requests. Tried table names ${payoutTableCandidates.join(", ")}.` +
          (attemptSummary ? ` ${attemptSummary}` : ""),
      },
    };
  }

  return {
    totalRequested: 0,
    error: null,
  };
}

function resolveRiderPayoutColumnValue(row, columnCandidates = []) {
  if (!row || typeof row !== "object") {
    return null;
  }

  const keys = Object.keys(row);

  for (const candidate of columnCandidates) {
    if (Object.prototype.hasOwnProperty.call(row, candidate)) {
      return row[candidate];
    }

    const match = keys.find((key) => key.toLowerCase() === String(candidate).toLowerCase());
    if (match) {
      return row[match];
    }
  }

  return null;
}

function normalizeRiderPayoutQueryValue(value) {
  const normalizedIdentifier = normalizeOrderIdentifier(value);
  if (normalizedIdentifier !== null) {
    return normalizedIdentifier;
  }

  const normalizedText = String(value ?? "").trim();
  return normalizedText ? normalizedText : null;
}

function resolveRiderPayoutTimestamp(value) {
  const parsedDate = new Date(value ?? "").getTime();
  if (Number.isFinite(parsedDate) && parsedDate > 0) {
    return parsedDate;
  }

  const numericValue = Number(value);
  if (Number.isFinite(numericValue) && numericValue > 0) {
    return numericValue > 1e12 ? Math.floor(numericValue) : Math.floor(numericValue * 1000);
  }

  return 0;
}

export async function fetchRiderPayoutRows({
  riderUserId = null,
  limit = 800,
  riderUserRow = null,
  riderEmail = "",
} = {}) {
  if (!supabase) {
    return {
      payouts: [],
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedRiderUserId = normalizeOrderIdentifier(riderUserId);

  const normalizedLimit = Math.max(1, Math.floor(toCurrencyNumber(limit)) || 800);
  const payoutTableCandidates = ["rider_payouts", "rider_payout"];
  const riderIdColumnCandidates = ["rider_user_id", "user_id", "rider_id", "users_id", "id_user", "userId"];
  const riderRecordIdColumnCandidates = ["rider_id", "riderId", "id_rider", "riderID"];
  const amountColumnCandidates = [
    "total_amount",
    "total_cash_out_amount",
    "total_cashout_amount",
    "cashout_amount",
    "payout_amount",
    "amount",
    "requested_amount",
  ];
  const statusColumnCandidates = ["payout_status", "status", "request_status", "state"];
  const idColumnCandidates = ["id", "payout_id", "rider_payout_id", "request_id", "transaction_id"];
  const referenceColumnCandidates = ["reference_no", "reference", "transaction_id"];
  const requestedAtColumnCandidates = ["requested_at", "created_at", "updated_at", "request_date", "date"];
  const bankNameColumnCandidates = [
    "ownbank_name",
    "bank_name",
    "bankname",
    "ownbankname",
    "bank",
    "bank_registered_name",
  ];
  const bankAccountColumnCandidates = [
    "ownbank_no",
    "bank_account_no",
    "bank_no",
    "own_bank_no",
    "own_bank_number",
    "bank_account_number",
    "bank_number",
    "account_no",
    "account_number",
  ];
  const riderEmailColumnCandidates = ["rider_email", "email", "user_email"];
  const riderIdentityMatches = new Set();
  const riderEmailMatches = new Set();
  const attempts = [];

  const addRiderIdentityCandidate = (value) => {
    if (value === null || value === undefined) {
      return;
    }
    const textValue = String(value).trim();
    if (textValue) {
      riderIdentityMatches.add(textValue);
    }
    const normalizedValue = normalizeOrderIdentifier(value);
    if (normalizedValue !== null) {
      riderIdentityMatches.add(String(normalizedValue));
    }
  };

  const addRiderEmailCandidate = (value) => {
    const textValue = String(value ?? "").trim().toLowerCase();
    if (textValue) {
      riderEmailMatches.add(textValue);
    }
  };

  addRiderIdentityCandidate(riderUserId);
  addRiderIdentityCandidate(normalizedRiderUserId);
  addRiderEmailCandidate(riderEmail);
  addRiderEmailCandidate(riderUserRow?.email);

  const { rider: resolvedRiderRow } = await fetchRiderDetailsForUser({
    userRow: riderUserRow,
    userId: riderUserId,
    email: riderEmail || riderUserRow?.email || "",
  });

  if (resolvedRiderRow && typeof resolvedRiderRow === "object") {
    addRiderIdentityCandidate(resolvedRiderRow?.rider_id);
    addRiderIdentityCandidate(resolvedRiderRow?.id);
    addRiderIdentityCandidate(resolvedRiderRow?.user_id);
    addRiderIdentityCandidate(resolvedRiderRow?.users_id);
    addRiderIdentityCandidate(resolvedRiderRow?.id_user);
    addRiderIdentityCandidate(resolvedRiderRow?.userId);
    addRiderEmailCandidate(resolvedRiderRow?.email);
    addRiderEmailCandidate(resolvedRiderRow?.rider_email);
    addRiderEmailCandidate(resolvedRiderRow?.user_email);
  }

  const shouldFilterByRider = riderIdentityMatches.size > 0 || riderEmailMatches.size > 0;

  for (const tableName of payoutTableCandidates) {
    let result = await supabase
      .from(tableName)
      .select("*")
      .order("created_at", { ascending: false })
      .limit(normalizedLimit);

    if (result.error && isSupabaseMissingColumnError(result.error, "created_at")) {
      result = await supabase
        .from(tableName)
        .select("*")
        .limit(normalizedLimit);
    }

    if (result.error) {
      if (isSupabaseMissingTableError(result.error, tableName)) {
        continue;
      }

      if (isRowLevelSecurityError(result.error)) {
        return {
          payouts: [],
          error: {
            message:
              `Unable to load rider payouts because Supabase RLS is blocking SELECT on "${tableName}". ` +
              "Please add a SELECT policy for the current role.",
          },
        };
      }

      attempts.push({
        tableName,
        message: result.error?.message ?? "Unknown error",
      });
      continue;
    }

    const rows = Array.isArray(result.data) ? result.data : [];

    const payoutRows = rows
      .filter((row) => {
        if (!shouldFilterByRider) {
          return true;
        }

        const belongsToRiderById = riderIdColumnCandidates.some((columnName) => {
          const rowRiderId = normalizeOrderIdentifier(resolveRiderPayoutColumnValue(row, [columnName]));
          const textRowId = String(resolveRiderPayoutColumnValue(row, [columnName]) ?? "").trim();
          return (
            (rowRiderId !== null && riderIdentityMatches.has(String(rowRiderId))) ||
            (textRowId && riderIdentityMatches.has(textRowId))
          );
        });
        const belongsToRiderByEmail = riderEmailColumnCandidates.some((columnName) => {
          const rowEmail = String(resolveRiderPayoutColumnValue(row, [columnName]) ?? "").trim().toLowerCase();
          return rowEmail && riderEmailMatches.has(rowEmail);
        });

        return belongsToRiderById || belongsToRiderByEmail;
      })
      .map((row, index) => {
        const totalAmountValue = toCurrencyNumber(resolveRiderPayoutColumnValue(row, ["total_amount"]));
        const rowAmount = amountColumnCandidates.reduce((resolvedAmount, columnName) => {
          if (resolvedAmount > 0) {
            return resolvedAmount;
          }

          const parsedAmount = toCurrencyNumber(resolveRiderPayoutColumnValue(row, [columnName]));
          return Number.isFinite(parsedAmount) ? parsedAmount : resolvedAmount;
        }, 0);
        const resolvedTotalAmount = Number.isFinite(totalAmountValue) && totalAmountValue > 0
          ? roundCurrency(totalAmountValue)
          : roundCurrency(rowAmount);
        const payoutStatusValue = String(resolveRiderPayoutColumnValue(row, ["payout_status"]) ?? "").trim().toLowerCase();
        const statusLabel =
          String(payoutStatusValue || resolveRiderPayoutColumnValue(row, statusColumnCandidates) || "pending")
            .trim()
            .toLowerCase() || "pending";
        const requestedAtValue = resolveRiderPayoutColumnValue(row, requestedAtColumnCandidates);
        const requestedAtTimestamp = resolveRiderPayoutTimestamp(requestedAtValue);
        const resolvedId =
          resolveRiderPayoutColumnValue(row, idColumnCandidates) ??
          resolveRiderPayoutColumnValue(row, referenceColumnCandidates) ??
          `${tableName}-${index}-${requestedAtTimestamp || Date.now()}`;
        const resolvedRiderRecordIdValue =
          resolveRiderPayoutColumnValue(row, ["rider_id"]) ??
          resolveRiderPayoutColumnValue(row, riderRecordIdColumnCandidates);
        const resolvedRiderRecordId = String(resolvedRiderRecordIdValue ?? "").trim();

        return {
          id: String(resolvedId),
          riderId: resolvedRiderRecordId,
          requestedAt:
            requestedAtTimestamp > 0
              ? new Date(requestedAtTimestamp).toISOString()
              : String(requestedAtValue ?? ""),
          requestedAtTimestamp,
          totalAmount: resolvedTotalAmount,
          amount: resolvedTotalAmount,
          payoutStatus: statusLabel,
          status: statusLabel,
          referenceNo: String(resolveRiderPayoutColumnValue(row, referenceColumnCandidates) ?? "").trim(),
          bankName: String(resolveRiderPayoutColumnValue(row, bankNameColumnCandidates) ?? "").trim(),
          bankAccountNo: String(resolveRiderPayoutColumnValue(row, bankAccountColumnCandidates) ?? "").trim(),
          riderEmail: String(resolveRiderPayoutColumnValue(row, riderEmailColumnCandidates) ?? "").trim(),
          isTransferConfirmed: /(confirm|completed|paid|success|sent|done|transferred)/.test(statusLabel),
          tableName,
          raw: row,
        };
      })
      .sort((first, second) => {
        const firstTime = Number(first.requestedAtTimestamp ?? 0);
        const secondTime = Number(second.requestedAtTimestamp ?? 0);
        return secondTime - firstTime;
      });

    return {
      payouts: payoutRows,
      error: null,
    };
  }

  if (attempts.length > 0) {
    const attemptsSummary = attempts
      .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
      .join(" | ");

    return {
      payouts: [],
      error: {
        message:
          `Unable to load rider payouts. Tried table names ${payoutTableCandidates.join(", ")}.` +
          (attemptsSummary ? ` ${attemptsSummary}` : ""),
      },
    };
  }

  return {
    payouts: [],
    error: null,
  };
}

export async function updateRiderPayoutRowStatus({
  payoutRow = null,
  nextStatus = "pending",
  referenceNo = "",
} = {}) {
  if (!supabase) {
    return {
      payout: null,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  if (!payoutRow || typeof payoutRow !== "object") {
    return {
      payout: null,
      error: {
        message: "Invalid payout row payload.",
      },
    };
  }

  const normalizedStatus = String(nextStatus ?? "").trim().toLowerCase() || "pending";
  const normalizedReferenceNo = String(referenceNo ?? "").trim();
  const sourceRow = payoutRow.raw && typeof payoutRow.raw === "object" ? payoutRow.raw : payoutRow;
  const nowIso = new Date().toISOString();

  const tableNameCandidates = Array.from(
    new Set(
      [payoutRow.tableName, sourceRow.tableName, sourceRow._tableName, "rider_payouts", "rider_payout"]
        .map((value) => String(value ?? "").trim())
        .filter(Boolean),
    ),
  );
  const idColumnCandidates = ["id", "payout_id", "rider_payout_id", "request_id", "transaction_id"];
  const referenceColumnCandidates = ["reference_no", "reference", "transaction_id"];
  const rowIdValues = Array.from(
    new Set(
      idColumnCandidates
        .map((columnName) => normalizeRiderPayoutQueryValue(resolveRiderPayoutColumnValue(sourceRow, [columnName])))
        .filter((value) => value !== null),
    ),
  );
  const referenceValues = Array.from(
    new Set(
      [
        normalizedReferenceNo,
        ...referenceColumnCandidates.map((columnName) =>
          normalizeRiderPayoutQueryValue(resolveRiderPayoutColumnValue(sourceRow, [columnName])),
        ),
      ]
        .map((value) => String(value ?? "").trim())
        .filter(Boolean),
    ),
  );

  const payloadCandidates = [
    {
      status: normalizedStatus,
      updated_at: nowIso,
    },
    {
      payout_status: normalizedStatus,
      updated_at: nowIso,
    },
    {
      status: normalizedStatus,
    },
    {
      payout_status: normalizedStatus,
    },
  ];
  const attempts = [];
  const previousStatus = String(
    resolveRiderPayoutColumnValue(sourceRow, ["payout_status", "status", "request_status", "state"]) ??
      payoutRow?.status ??
      "",
  )
    .trim()
    .toLowerCase() || "unknown";
  const statusUpdateAction = /(confirm|completed|paid|success|sent|done|transferred)/.test(normalizedStatus)
    ? "RIDER_PAYOUT_CONFIRMED"
    : /(fail|reject|cancel|void|declin)/.test(normalizedStatus)
      ? "RIDER_PAYOUT_FAILED"
      : "RIDER_PAYOUT_STATUS_UPDATED";
  const logPayoutStatusUpdate = async (updatedRow = null) => {
    const resolvedRow = updatedRow && typeof updatedRow === "object" ? updatedRow : sourceRow;
    const resolvedReference = String(
      resolveRiderPayoutColumnValue(resolvedRow, ["reference_no", "reference", "transaction_id"]) ??
        normalizedReferenceNo ??
        "",
    ).trim();
    const resolvedPayoutId = String(
      resolveRiderPayoutColumnValue(resolvedRow, ["id", "payout_id", "rider_payout_id", "request_id", "transaction_id"]) ??
        "",
    ).trim();
    const resolvedRiderId = String(
      resolveRiderPayoutColumnValue(resolvedRow, ["rider_id", "rider_user_id", "user_id", "users_id", "id_user"]) ??
        "",
    ).trim();
    const resolvedAmount = Number(
      resolveRiderPayoutColumnValue(resolvedRow, [
        "amount",
        "payout_amount",
        "cashout_amount",
        "total_cashout_amount",
        "total_amount",
      ]) ?? 0,
    );
    const details = [
      `Payout status updated from "${previousStatus}" to "${normalizedStatus}".`,
      `Reference: ${resolvedReference || "N/A"}.`,
      `Payout ID: ${resolvedPayoutId || "N/A"}.`,
      `Rider ID: ${resolvedRiderId || "N/A"}.`,
      `Amount: PHP ${Number.isFinite(resolvedAmount) ? resolvedAmount.toFixed(2) : "0.00"}.`,
    ].join(" ");
    const { error: logError } = await logUserActivity(statusUpdateAction, "Rider Cashout", details);
    if (logError) {
      console.warn("Failed to log rider payout status update:", logError?.message ?? logError);
    }
  };

  for (const tableName of tableNameCandidates) {
    for (const payloadCandidate of payloadCandidates) {
      const payload = Object.fromEntries(
        Object.entries(payloadCandidate).filter(([, value]) => value !== undefined),
      );

      for (const idColumnName of idColumnCandidates) {
        for (const rowId of rowIdValues) {
          const { data, error } = await supabase
            .from(tableName)
            .update(payload)
            .eq(idColumnName, rowId)
            .select("*")
            .limit(1);

          if (error) {
            if (isSupabaseMissingTableError(error, tableName) || isSupabaseMissingColumnError(error, idColumnName)) {
              continue;
            }

            if (isRowLevelSecurityError(error)) {
              return {
                payout: null,
                error: {
                  message:
                    `Unable to update payout status because Supabase RLS is blocking UPDATE on "${tableName}". ` +
                    "Please add an UPDATE policy for the current role.",
                },
              };
            }

            attempts.push({
              tableName,
              message: error?.message ?? "Unknown error",
            });
            continue;
          }

          if (Array.isArray(data) && data.length > 0) {
            await logPayoutStatusUpdate(data[0]);
            return {
              payout: data[0],
              error: null,
            };
          }
        }
      }

      for (const referenceColumnName of referenceColumnCandidates) {
        for (const referenceValue of referenceValues) {
          const { data, error } = await supabase
            .from(tableName)
            .update(payload)
            .eq(referenceColumnName, referenceValue)
            .select("*")
            .limit(1);

          if (error) {
            if (isSupabaseMissingTableError(error, tableName) || isSupabaseMissingColumnError(error, referenceColumnName)) {
              continue;
            }

            if (isRowLevelSecurityError(error)) {
              return {
                payout: null,
                error: {
                  message:
                    `Unable to update payout status because Supabase RLS is blocking UPDATE on "${tableName}". ` +
                    "Please add an UPDATE policy for the current role.",
                },
              };
            }

            attempts.push({
              tableName,
              message: error?.message ?? "Unknown error",
            });
            continue;
          }

          if (Array.isArray(data) && data.length > 0) {
            await logPayoutStatusUpdate(data[0]);
            return {
              payout: data[0],
              error: null,
            };
          }
        }
      }
    }
  }

  const attemptsSummary = attempts
    .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
    .join(" | ");

  return {
    payout: null,
    error: {
      message:
        "Unable to update rider payout status. Could not match a payout row to update." +
        (attemptsSummary ? ` ${attemptsSummary}` : ""),
    },
  };
}

export async function insertRiderPayout({
  riderUserId = null,
  riderId = null,
  riderName = "",
  riderEmail = "",
  bankName = "",
  bankAccountNo = "",
  amount = 0,
  status = "pending",
  referenceNo = "",
  source = "rider_cashout_modal",
} = {}) {
  if (!supabase) {
    return {
      payout: null,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedRiderUserId = normalizeOrderIdentifier(riderUserId);
  const normalizedRiderId = normalizeOrderIdentifier(riderId ?? riderUserId);
  const normalizedRiderName = String(riderName ?? "").trim();
  const normalizedRiderEmail = String(riderEmail ?? "").trim().toLowerCase();
  const normalizedBankName = String(bankName ?? "").trim();
  const normalizedBankAccountNo = String(bankAccountNo ?? "").trim();
  const normalizedStatus = String(status ?? "").trim().toLowerCase() || "pending";
  const normalizedReferenceNo = String(referenceNo ?? "").trim();
  const normalizedSource = String(source ?? "").trim() || "rider_cashout_modal";
  const normalizedAmount = toCurrencyNumber(amount);
  const normalizedAmountRounded = Number(normalizedAmount.toFixed(2));

  if (normalizedRiderUserId === null) {
    return {
      payout: null,
      error: {
        message: "Invalid rider user ID for payout.",
      },
    };
  }

  if (!normalizedBankName || !normalizedBankAccountNo) {
    return {
      payout: null,
      error: {
        message: "Bank name and bank account number are required.",
      },
    };
  }

  if (!Number.isFinite(normalizedAmount) || normalizedAmount <= 0) {
    return {
      payout: null,
      error: {
        message: "Cash out amount must be greater than zero.",
      },
    };
  }

  const nowIso = new Date().toISOString();
  const payoutTableCandidates = ["rider_payouts", "rider_payout"];
  const payloadCandidates = [
    {
      rider_user_id: normalizedRiderUserId,
      user_id: normalizedRiderUserId,
      rider_id: normalizedRiderId,
      users_id: normalizedRiderUserId,
      id_user: normalizedRiderUserId,
      rider_name: normalizedRiderName || null,
      name: normalizedRiderName || null,
      rider_email: normalizedRiderEmail || null,
      email: normalizedRiderEmail || null,
      ownbankname: normalizedBankName,
      ownbank_name: normalizedBankName,
      bank_name: normalizedBankName,
      bank: normalizedBankName,
      bank_registered_name: normalizedBankName,
      ownbank_no: normalizedBankAccountNo,
      own_bank_no: normalizedBankAccountNo,
      bank_account_no: normalizedBankAccountNo,
      bank_account_number: normalizedBankAccountNo,
      account_number: normalizedBankAccountNo,
      total_amount: normalizedAmountRounded,
      total_cash_out_amount: normalizedAmountRounded,
      total_cashout_amount: normalizedAmountRounded,
      cashout_amount: normalizedAmountRounded,
      payout_amount: normalizedAmountRounded,
      amount: normalizedAmountRounded,
      requested_amount: normalizedAmountRounded,
      status: normalizedStatus,
      payout_status: normalizedStatus,
      reference_no: normalizedReferenceNo || null,
      reference: normalizedReferenceNo || null,
      transaction_id: normalizedReferenceNo || null,
      requested_at: nowIso,
      created_at: nowIso,
      updated_at: nowIso,
      source: normalizedSource,
    },
    {
      user_id: normalizedRiderUserId,
      rider_id: normalizedRiderId,
      ownbankname: normalizedBankName,
      ownbank_name: normalizedBankName,
      bank_name: normalizedBankName,
      ownbank_no: normalizedBankAccountNo,
      own_bank_no: normalizedBankAccountNo,
      bank_account_no: normalizedBankAccountNo,
      total_amount: normalizedAmountRounded,
      amount: normalizedAmountRounded,
      status: normalizedStatus,
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];
  const attempts = [];

  for (const tableName of payoutTableCandidates) {
    for (const payloadCandidate of payloadCandidates) {
      const { data, error } = await insertOrderItemWithSchemaFallback(tableName, payloadCandidate);

      if (!error) {
        const insertedRow = Array.isArray(data) && data.length > 0 ? data[0] : payloadCandidate;
        const insertedReferenceNo = String(
          resolveRiderPayoutColumnValue(insertedRow, ["reference_no", "reference", "transaction_id"]) ??
            normalizedReferenceNo ??
            "",
        ).trim();
        const insertedPayoutId = String(
          resolveRiderPayoutColumnValue(insertedRow, ["id", "payout_id", "rider_payout_id", "request_id", "transaction_id"]) ??
            "",
        ).trim();
        const logDetails = [
          `Rider submitted a payout request.`,
          `Payout ID: ${insertedPayoutId || "N/A"}.`,
          `Reference: ${insertedReferenceNo || "N/A"}.`,
          `Rider ID: ${String(normalizedRiderId ?? "").trim() || "N/A"}.`,
          `Amount: PHP ${normalizedAmountRounded.toFixed(2)}.`,
          `Status: ${normalizedStatus}.`,
        ].join(" ");
        const { error: logError } = await logUserActivity("RIDER_PAYOUT_REQUESTED", "Rider Cashout", logDetails);
        if (logError) {
          console.warn("Failed to log rider payout request:", logError?.message ?? logError);
        }

        return {
          payout: insertedRow,
          error: null,
        };
      }

      if (isRowLevelSecurityError(error)) {
        return {
          payout: null,
          error: {
            message:
              `Unable to create payout because Supabase RLS is blocking INSERT on "${tableName}". ` +
              "Please add an INSERT policy for the current role.",
          },
        };
      }

      if (!isSupabaseMissingTableError(error, tableName)) {
        attempts.push({
          tableName,
          message: error?.message ?? "Unknown error",
        });
      }
    }
  }

  const attemptSummary = attempts
    .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
    .join(" | ");

  return {
    payout: null,
    error: {
      message:
        `Unable to create payout record. Tried table names ${payoutTableCandidates.join(", ")}.` +
        (attemptSummary ? ` ${attemptSummary}` : ""),
    },
  };
}

export async function loginFromUsersTable(email, password) {
  try {
    const response = await fetch(buildLoginUrl(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        password,
      }),
    });

    const payload = await response.json().catch(() => null);

    if (!response.ok) {
      return {
        user: null,
        error: {
          message: payload?.error ?? "Login request failed.",
        },
      };
    }

    if (!isAdminUser(payload?.user ?? null)) {
      return {
        user: null,
        error: {
          message: "Access denied. Admin accounts only.",
        },
      };
    }

    return {
      user: payload?.user ?? null,
      error: null,
    };
  } catch {
    return loginWithSupabaseFallback(email, password);
  }
}

export async function loginCustomerFromUsersTable(email, password) {
  return loginCustomerWithSupabase(email, password);
}

export async function loginRiderFromUsersTable(email, password) {
  return loginRiderWithSupabase(email, password);
}

export async function loginCashierFromUsersTable(employeeCode, password) {
  return loginCashierWithSupabase(employeeCode, password);
}

async function fetchMenuItemsFromApiFallback() {
  try {
    const response = await fetch(buildMenuItemsUrl(), {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    const payload = await response.json().catch(() => null);

    if (!response.ok) {
      return {
        items: [],
        error: {
          message: payload?.error ?? "Menu request failed.",
        },
      };
    }

    return {
      items: Array.isArray(payload?.items) ? payload.items : [],
      error: null,
    };
  } catch {
    return {
      items: [],
      error: {
        message: "Menu API request failed.",
      },
    };
  }
}

function hasRows(values) {
  return Array.isArray(values) && values.length > 0;
}

export async function fetchMenuItems() {
  return runCachedQuery(
    "fetchMenuItems",
    async () => {
      const supabaseResult = await fetchMenuItemsFromSupabaseFallback();
      if (hasRows(supabaseResult.items)) {
        return supabaseResult;
      }

      const apiResult = await fetchMenuItemsFromApiFallback();
      if (hasRows(apiResult.items)) {
        return apiResult;
      }

      if (!supabaseResult.error && Array.isArray(supabaseResult.items)) {
        return supabaseResult;
      }

      if (!apiResult.error && Array.isArray(apiResult.items)) {
        return apiResult;
      }

      return {
        items: [],
        error: {
          message: apiResult.error?.message ?? supabaseResult.error?.message ?? "Menu request failed.",
        },
      };
    },
    {
      ttlMs: menuQueryCacheTtlMs,
      shouldCache: (response) => Array.isArray(response?.items) && !response?.error,
    },
  );
}

async function fetchMenuCategoriesFromApiFallback() {
  try {
    const response = await fetch(buildMenuCategoriesUrl(), {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    const payload = await response.json().catch(() => null);

    if (!response.ok) {
      return {
        categories: [],
        error: {
          message: payload?.error ?? "Category request failed.",
        },
      };
    }

    const categories = Array.isArray(payload?.categories)
      ? payload.categories
          .map((row) => ({
            id: Number(row?.id ?? row?.category_id),
            label: typeof row?.label === "string" ? row.label.trim() : typeof row?.name === "string" ? row.name.trim() : "",
          }))
          .filter((row) => Number.isFinite(row.id) && row.id > 0 && row.label)
      : [];

    return {
      categories,
      error: null,
    };
  } catch {
    return {
      categories: [],
      error: {
        message: "Category API request failed.",
      },
    };
  }
}

export async function fetchMenuCategories() {
  return runCachedQuery(
    "fetchMenuCategories",
    async () => {
      const supabaseResult = await fetchMenuCategoriesFromSupabaseFallback();
      if (hasRows(supabaseResult.categories)) {
        return supabaseResult;
      }

      const apiResult = await fetchMenuCategoriesFromApiFallback();
      if (hasRows(apiResult.categories)) {
        return apiResult;
      }

      if (!supabaseResult.error && Array.isArray(supabaseResult.categories)) {
        return supabaseResult;
      }

      if (!apiResult.error && Array.isArray(apiResult.categories)) {
        return apiResult;
      }

      return {
        categories: [],
        error: {
          message: apiResult.error?.message ?? supabaseResult.error?.message ?? "Category request failed.",
        },
      };
    },
    {
      ttlMs: categoryQueryCacheTtlMs,
      shouldCache: (response) => Array.isArray(response?.categories) && !response?.error,
    },
  );
}

export async function insertCategory(name) {
  if (!supabase) {
    return {
      category: null,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedName = normalizeCategoryName(name);

  if (!normalizedName) {
    return {
      category: null,
      error: {
        message: "Category name is required.",
      },
    };
  }

  const attempts = [];

  for (const tableName of categoryTableCandidates) {
    const { data, error } = await insertCategoryIntoTable(tableName, { name: normalizedName });

    if (!error) {
      await logUserActivity("CREATE_CATEGORY", "Menu", `Added category: ${normalizedName}`);
      return {
        category: normalizeCategoryRow(data),
        error: null,
      };
    }

    attempts.push({
      tableName,
      message: error?.message ?? "Unknown error",
    });
  }

  const attemptSummary = attempts.map((attempt) => `${attempt.tableName}: ${attempt.message}`).join(" | ");

  return {
    category: null,
    error: {
      message: `Unable to add category. Tried table names ${categoryTableCandidates.join(", ")}. ${attemptSummary}`,
    },
  };
}

export async function updateCategory(categoryId, name) {
  if (!supabase) {
    return {
      category: null,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedCategoryId = Number(categoryId);
  const normalizedName = normalizeCategoryName(name);

  if (!Number.isFinite(normalizedCategoryId) || normalizedCategoryId <= 0) {
    return {
      category: null,
      error: {
        message: "Invalid category ID.",
      },
    };
  }

  if (!normalizedName) {
    return {
      category: null,
      error: {
        message: "Category name is required.",
      },
    };
  }

  const attempts = [];

  for (const tableName of categoryTableCandidates) {
    const { data, error } = await updateCategoryInTable(tableName, normalizedCategoryId, { name: normalizedName });

    if (!error) {
      await logUserActivity("UPDATE_CATEGORY", "Menu", `Updated category ID ${normalizedCategoryId} to: ${normalizedName}`);
      return {
        category: normalizeCategoryRow(data),
        error: null,
      };
    }

    attempts.push({
      tableName,
      message: error?.message ?? "Unknown error",
    });
  }

  const attemptSummary = attempts.map((attempt) => `${attempt.tableName}: ${attempt.message}`).join(" | ");

  return {
    category: null,
    error: {
      message: `Unable to update category. Tried table names ${categoryTableCandidates.join(", ")}. ${attemptSummary}`,
    },
  };
}

export async function deleteCategory(categoryId) {
  if (!supabase) {
    return {
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedCategoryId = Number(categoryId);

  if (!Number.isFinite(normalizedCategoryId) || normalizedCategoryId <= 0) {
    return {
      error: {
        message: "Invalid category ID.",
      },
    };
  }

  const attempts = [];

  for (const tableName of categoryTableCandidates) {
    let { error } = await deleteCategoryFromTable(tableName, normalizedCategoryId);

    if (!error) {
      await logUserActivity("DELETE_CATEGORY", "Menu", `Deleted category ID: ${normalizedCategoryId}`);
      return {
        error: null,
      };
    }

    if (isForeignKeyCategoryError(error)) {
      const menuDeleteAttempts = [];
      let deletedLinkedMenuItems = false;

      for (const menuTableName of menuTableCandidates) {
        const { error: menuDeleteError } = await deleteMenuItemsByCategoryFromTable(menuTableName, normalizedCategoryId);

        if (!menuDeleteError) {
          deletedLinkedMenuItems = true;
          break;
        }

        menuDeleteAttempts.push({
          tableName: menuTableName,
          message: menuDeleteError?.message ?? "Unknown error",
        });
      }

      if (!deletedLinkedMenuItems) {
        const menuAttemptSummary = menuDeleteAttempts.map((attempt) => `${attempt.tableName}: ${attempt.message}`).join(" | ");

        return {
          error: {
            message: `Unable to delete category because linked menu items could not be removed. Tried menu table names ${menuTableCandidates.join(", ")}. ${menuAttemptSummary}`,
          },
        };
      }

      const retryDeleteResult = await deleteCategoryFromTable(tableName, normalizedCategoryId);

      if (!retryDeleteResult.error) {
        await logUserActivity("DELETE_CATEGORY", "Menu", `Deleted category ID: ${normalizedCategoryId}`);
        return {
          error: null,
        };
      }

      error = retryDeleteResult.error;
    }

    attempts.push({
      tableName,
      message: error?.message ?? "Unknown error",
    });
  }

  const attemptSummary = attempts.map((attempt) => `${attempt.tableName}: ${attempt.message}`).join(" | ");

  return {
    error: {
      message: `Unable to delete category. Tried table names ${categoryTableCandidates.join(", ")}. ${attemptSummary}`,
    },
  };
}

function isGeneratedItemCategoryId(value) {
  const normalizedValue = String(value ?? "").trim().toLowerCase();
  return /^item-category-\d+$/.test(normalizedValue);
}

function buildItemCategoryRowIdCandidates(row) {
  if (!row || typeof row !== "object") {
    return [];
  }

  const directCandidates = [
    row?.item_category_id,
    row?.category_id,
    row?.id,
    row?.itemCategoryId,
    row?.categoryId,
  ];

  const dynamicCandidates = [];
  const rowKeys = Object.keys(row);

  for (const rowKey of rowKeys) {
    const normalizedKey = String(rowKey ?? "").trim().toLowerCase();

    if (!normalizedKey) {
      continue;
    }

    const looksLikeIdKey =
      normalizedKey === "id" ||
      normalizedKey.endsWith("_id") ||
      normalizedKey.endsWith("id");
    const looksLikeCategoryId = normalizedKey.includes("category") && normalizedKey.includes("id");
    const likelyLabelKey =
      normalizedKey.includes("name") ||
      normalizedKey.includes("label") ||
      normalizedKey.includes("title");

    if ((looksLikeCategoryId || looksLikeIdKey) && !likelyLabelKey) {
      dynamicCandidates.push(row[rowKey]);
    }
  }

  const uniqueCandidates = new Map();

  [...directCandidates, ...dynamicCandidates].forEach((candidateValue) => {
    const normalizedValue = normalizeOrderIdentifier(candidateValue);

    if (normalizedValue === null || normalizedValue === undefined) {
      return;
    }

    const textKey = String(normalizedValue).trim();

    if (!textKey || uniqueCandidates.has(textKey)) {
      return;
    }

    uniqueCandidates.set(textKey, normalizedValue);
  });

  return Array.from(uniqueCandidates.values());
}

function buildExistingItemCategoryIdColumns(row) {
  if (!row || typeof row !== "object") {
    return [];
  }

  const knownCandidates = ["item_category_id", "category_id", "id", "itemCategoryId", "categoryId"];
  const dynamicCandidates = Object.keys(row).filter((rowKey) => {
    const normalizedKey = String(rowKey ?? "").trim().toLowerCase();

    if (!normalizedKey) {
      return false;
    }

    const looksLikeIdKey =
      normalizedKey === "id" ||
      normalizedKey.endsWith("_id") ||
      normalizedKey.endsWith("id");
    const likelyLabelKey =
      normalizedKey.includes("name") ||
      normalizedKey.includes("label") ||
      normalizedKey.includes("title");

    return looksLikeIdKey && !likelyLabelKey;
  });

  return Array.from(new Set([...knownCandidates, ...dynamicCandidates])).filter((columnName) =>
    Object.prototype.hasOwnProperty.call(row, columnName),
  );
}

function buildExistingItemCategoryLabelColumns(row) {
  if (!row || typeof row !== "object") {
    return [];
  }

  const knownCandidates = ["item_category", "category_name", "name", "label", "itemCategoryName", "title"];

  return knownCandidates.filter((columnName) => Object.prototype.hasOwnProperty.call(row, columnName));
}

function buildItemCategoryUpdatePayloadCandidates(name, rawRow = null) {
  const normalizedName = normalizeCategoryName(name);
  const nowIso = new Date().toISOString();
  const labelColumns = buildExistingItemCategoryLabelColumns(rawRow);
  const payloads = [];

  if (labelColumns.length > 0) {
    labelColumns.forEach((labelColumn) => {
      const payload = { [labelColumn]: normalizedName };

      if (rawRow && Object.prototype.hasOwnProperty.call(rawRow, "updated_at")) {
        payload.updated_at = nowIso;
      }

      payloads.push(payload);
    });
  }

  payloads.push({ item_category: normalizedName, updated_at: nowIso });
  payloads.push({ category_name: normalizedName, updated_at: nowIso });
  payloads.push({ name: normalizedName, updated_at: nowIso });
  payloads.push({ label: normalizedName, updated_at: nowIso });

  return Array.from(
    new Map(payloads.map((payload) => [JSON.stringify(payload), sanitizeInsertPayload(payload)])).values(),
  );
}

function normalizeItemCategoryRow(row, index = 0, tableName = "") {
  const idCandidates = buildItemCategoryRowIdCandidates(row);
  const labelCandidates = [
    row?.name,
    row?.category_name,
    row?.label,
    row?.item_category,
    row?.itemCategoryName,
    row?.title,
  ];

  const normalizedId =
    idCandidates
      .find((value) => value !== null && value !== undefined && String(value).trim() !== "") ??
    `item-category-${index + 1}`;

  const normalizedLabel =
    labelCandidates
      .map((value) => String(value ?? "").trim())
      .find((value) => Boolean(value)) || `Category ${index + 1}`;

  return {
    id: normalizedId,
    label: normalizedLabel,
    hasPersistentId: !isGeneratedItemCategoryId(normalizedId),
    tableName: String(tableName ?? "").trim(),
    raw: row,
  };
}

async function selectItemCategoriesFromTable(tableName) {
  const { data, error } = await supabase
    .from(tableName)
    .select("*")
    .limit(10000);

  if (error) {
    return {
      categories: [],
      error,
    };
  }

  const normalizedRows = (Array.isArray(data) ? data : [])
    .map((row, index) => normalizeItemCategoryRow(row, index, tableName))
    .filter((row) => row.label);

  const dedupedRows = Array.from(
    new Map(normalizedRows.map((row) => [`${String(row.id)}|${row.label.toLowerCase()}`, row])).values(),
  ).sort((a, b) => a.label.localeCompare(b.label));

  return {
    categories: dedupedRows,
    error: null,
  };
}

export async function fetchItemCategories() {
  if (!supabase) {
    return {
      categories: [],
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const attempts = [];

  for (const tableName of itemCategoryTableCandidates) {
    const { categories, error } = await selectItemCategoriesFromTable(tableName);

    if (!error) {
      return {
        categories,
        error: null,
      };
    }

    if (!isSupabaseMissingTableError(error, tableName)) {
      attempts.push({
        tableName,
        message: error?.message ?? "Unknown error",
      });
    }
  }

  const attemptSummary = attempts
    .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
    .join(" | ");

  return {
    categories: [],
    error: {
      message:
        `Unable to load item categories. Tried table names ${itemCategoryTableCandidates.join(", ")}.` +
        (attemptSummary ? ` ${attemptSummary}` : ""),
    },
  };
}

export async function insertItemCategory(name) {
  if (!supabase) {
    return {
      category: null,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedName = normalizeCategoryName(name);

  if (!normalizedName) {
    return {
      category: null,
      error: {
        message: "Category name is required.",
      },
    };
  }

  const nowIso = new Date().toISOString();
  const payloadCandidates = [
    {
      name: normalizedName,
      category_name: normalizedName,
      label: normalizedName,
      item_category: normalizedName,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      category_name: normalizedName,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      name: normalizedName,
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];
  const attempts = [];

  for (const tableName of itemCategoryTableCandidates) {
    for (const payloadCandidate of payloadCandidates) {
      const { data, error } = await insertOrderItemWithSchemaFallback(tableName, payloadCandidate);

      if (!error) {
        const insertedRow = Array.isArray(data) && data.length > 0 ? data[0] : { name: normalizedName };
        await logUserActivity("CREATE_CATEGORY", "Inventory", `Added category: ${normalizedName}`);

        return {
          category: normalizeItemCategoryRow(insertedRow),
          error: null,
        };
      }

      if (isRowLevelSecurityError(error)) {
        return {
          category: null,
          error: {
            message:
              `Unable to add item category because Row Level Security is blocking INSERT on "${tableName}". ` +
              "Please add an INSERT policy for the current role.",
          },
        };
      }

      if (!isSupabaseMissingTableError(error, tableName)) {
        attempts.push({
          tableName,
          message: error?.message ?? "Unknown error",
        });
      }
    }
  }

  const attemptSummary = attempts
    .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
    .join(" | ");

  return {
    category: null,
    error: {
      message:
        `Unable to add item category. Tried table names ${itemCategoryTableCandidates.join(", ")}.` +
        (attemptSummary ? ` ${attemptSummary}` : ""),
    },
  };
}

export async function updateItemCategory(categoryId, name, options = {}) {
  if (!supabase) {
    return {
      category: null,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedName = normalizeCategoryName(name);
  const normalizedCategoryId = normalizeOrderIdentifier(categoryId);
  const normalizedCurrentName = normalizeCategoryName(
    options?.currentName ??
      options?.rawCategory?.name ??
      options?.rawCategory?.category_name ??
      options?.rawCategory?.label ??
      options?.rawCategory?.item_category ??
      options?.rawCategory?.itemCategoryName ??
      options?.rawCategory?.title,
  );
  const hasGeneratedCategoryId = isGeneratedItemCategoryId(categoryId) || isGeneratedItemCategoryId(normalizedCategoryId);

  if (!normalizedCategoryId && !normalizedCurrentName) {
    return {
      category: null,
      error: {
        message: "Invalid category reference.",
      },
    };
  }

  if (!normalizedName) {
    return {
      category: null,
      error: {
        message: "Category name is required.",
      },
    };
  }

  const nowIso = new Date().toISOString();
  const idColumnCandidates = Array.from(
    new Set([
      ...buildExistingItemCategoryIdColumns(options?.rawCategory),
      "item_category_id",
      "category_id",
      "id",
      "itemCategoryId",
      "categoryId",
    ]),
  );
  const idValueCandidatesMap = new Map();
  buildItemIdValueCandidates(categoryId).forEach((value) => {
    const key = String(value).trim();
    if (key) {
      idValueCandidatesMap.set(key, value);
    }
  });
  buildItemCategoryRowIdCandidates(options?.rawCategory).forEach((value) => {
    const key = String(value).trim();
    if (key) {
      idValueCandidatesMap.set(key, value);
    }
  });
  const idValueCandidates = Array.from(idValueCandidatesMap.values());
  const tableCandidates = Array.from(
    new Set([String(options?.tableName ?? "").trim(), ...itemCategoryTableCandidates].filter(Boolean)),
  );
  const nameColumnCandidates = Array.from(
    new Set([
      ...buildExistingItemCategoryLabelColumns(options?.rawCategory),
      "name",
      "category_name",
      "label",
      "item_category",
      "itemCategoryName",
      "title",
    ]),
  );
  const payloadCandidates = buildItemCategoryUpdatePayloadCandidates(normalizedName, options?.rawCategory);
  const attempts = [];
  const shouldTryIdMatching = !hasGeneratedCategoryId && idValueCandidates.length > 0;

  if (shouldTryIdMatching) {
    for (const tableName of tableCandidates) {
      for (const idColumnName of idColumnCandidates) {
        for (const idValue of idValueCandidates) {
          let noRowMatched = false;

          for (const payloadCandidate of payloadCandidates) {
            const { data, error } = await supabase
              .from(tableName)
              .update(sanitizeInsertPayload(payloadCandidate))
              .eq(idColumnName, idValue)
              .select("*");

            if (!error) {
              const updatedRows = Array.isArray(data) ? data : [];

              if (updatedRows.length > 0) {
            await logUserActivity("UPDATE_CATEGORY", "Inventory", `Updated category ID ${idValue} to: ${normalizedName}`);
                return {
                  category: normalizeItemCategoryRow(updatedRows[0], 0, tableName),
                  error: null,
                };
              }

              noRowMatched = true;
              break;
            }

            if (isRowLevelSecurityError(error)) {
              return {
                category: null,
                error: {
                  message:
                    `Unable to update item category because Row Level Security is blocking UPDATE on "${tableName}". ` +
                    "Please add an UPDATE policy for the current role.",
                },
              };
            }

            if (
              !isSupabaseMissingTableError(error, tableName) &&
              !isSupabaseMissingColumnError(error, idColumnName)
            ) {
              attempts.push({
                tableName,
                message: `${idColumnName}: ${error?.message ?? "Unknown error"}`,
              });
            }
          }

          if (noRowMatched) {
            attempts.push({
              tableName,
              message: `${idColumnName}: No matching row found for value "${idValue}".`,
            });
          }
        }
      }
    }
  }

  if (normalizedCurrentName) {
    for (const tableName of tableCandidates) {
      for (const nameColumnName of nameColumnCandidates) {
        let noRowMatched = false;

        for (const payloadCandidate of payloadCandidates) {
          const { data, error } = await supabase
            .from(tableName)
            .update(sanitizeInsertPayload(payloadCandidate))
            .eq(nameColumnName, normalizedCurrentName)
            .select("*");

          if (!error) {
            const updatedRows = Array.isArray(data) ? data : [];

            if (updatedRows.length > 0) {
            await logUserActivity("UPDATE_CATEGORY", "Inventory", `Updated category "${nameValue}" to: ${normalizedName}`);
              return {
                category: normalizeItemCategoryRow(updatedRows[0], 0, tableName),
                error: null,
              };
            }

            noRowMatched = true;
            break;
          }

          if (isRowLevelSecurityError(error)) {
            return {
              category: null,
              error: {
                message:
                  `Unable to update item category because Row Level Security is blocking UPDATE on "${tableName}". ` +
                  "Please add an UPDATE policy for the current role.",
              },
            };
          }

          if (
            !isSupabaseMissingTableError(error, tableName) &&
            !isSupabaseMissingColumnError(error, nameColumnName)
          ) {
            attempts.push({
              tableName,
              message: `${nameColumnName}: ${error?.message ?? "Unknown error"}`,
            });
          }
        }

        if (noRowMatched) {
          attempts.push({
            tableName,
            message: `${nameColumnName}: No matching row found for value "${normalizedCurrentName}".`,
          });
        }
      }
    }
  }

  const attemptSummary = attempts
    .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
    .join(" | ");

  return {
    category: null,
    error: {
      message:
        `Unable to update item category. Tried table names ${itemCategoryTableCandidates.join(", ")}.` +
        (attemptSummary ? ` ${attemptSummary}` : ""),
    },
  };
}

export async function deleteItemCategory(categoryId, options = {}) {
  if (!supabase) {
    return {
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedCategoryId = normalizeOrderIdentifier(categoryId);
  const normalizedCurrentName = normalizeCategoryName(
    options?.currentName ??
      options?.rawCategory?.name ??
      options?.rawCategory?.category_name ??
      options?.rawCategory?.label ??
      options?.rawCategory?.item_category ??
      options?.rawCategory?.itemCategoryName ??
      options?.rawCategory?.title,
  );
  const hasGeneratedCategoryId = isGeneratedItemCategoryId(categoryId) || isGeneratedItemCategoryId(normalizedCategoryId);

  if (!normalizedCategoryId && !normalizedCurrentName) {
    return {
      error: {
        message: "Invalid category reference.",
      },
    };
  }

  const attempts = [];
  const idColumnCandidates = Array.from(
    new Set([
      ...buildExistingItemCategoryIdColumns(options?.rawCategory),
      "item_category_id",
      "category_id",
      "id",
      "itemCategoryId",
      "categoryId",
    ]),
  );
  const idValueCandidatesMap = new Map();
  buildItemIdValueCandidates(categoryId).forEach((value) => {
    const key = String(value).trim();
    if (key) {
      idValueCandidatesMap.set(key, value);
    }
  });
  buildItemCategoryRowIdCandidates(options?.rawCategory).forEach((value) => {
    const key = String(value).trim();
    if (key) {
      idValueCandidatesMap.set(key, value);
    }
  });
  const idValueCandidates = Array.from(idValueCandidatesMap.values());
  const tableCandidates = Array.from(
    new Set([String(options?.tableName ?? "").trim(), ...itemCategoryTableCandidates].filter(Boolean)),
  );
  const nameColumnCandidates = Array.from(
    new Set([
      ...buildExistingItemCategoryLabelColumns(options?.rawCategory),
      "name",
      "category_name",
      "label",
      "item_category",
      "itemCategoryName",
      "title",
    ]),
  );
  const shouldTryIdMatching = !hasGeneratedCategoryId && idValueCandidates.length > 0;

  if (shouldTryIdMatching) {
    for (const tableName of tableCandidates) {
      for (const idColumnName of idColumnCandidates) {
        for (const idValue of idValueCandidates) {
          const { data, error } = await supabase
            .from(tableName)
            .delete()
            .eq(idColumnName, idValue)
            .select("*");

          if (error) {
            if (isRowLevelSecurityError(error)) {
              return {
                error: {
                  message:
                    `Unable to delete item category because Row Level Security is blocking DELETE on "${tableName}". ` +
                    "Please add a DELETE policy for the current role.",
                },
              };
            }

            if (
              !isSupabaseMissingTableError(error, tableName) &&
              !isSupabaseMissingColumnError(error, idColumnName)
            ) {
              attempts.push({
                tableName,
                message: `${idColumnName}: ${error?.message ?? "Unknown error"}`,
              });
            }
            continue;
          }

          const deletedRows = Array.isArray(data) ? data : [];
          if (deletedRows.length > 0) {
        await logUserActivity("DELETE_USER", "Users", `Deleted user ID: ${idValue}`);
            return {
              error: null,
            };
          }

          attempts.push({
            tableName,
            message: `${idColumnName}: No matching row found for value "${idValue}".`,
          });
        }
      }
    }
  }

  if (normalizedCurrentName) {
    for (const tableName of tableCandidates) {
      for (const nameColumnName of nameColumnCandidates) {
        const { data, error } = await supabase
          .from(tableName)
          .delete()
          .eq(nameColumnName, normalizedCurrentName)
          .select("*");

        if (error) {
          if (isRowLevelSecurityError(error)) {
            return {
              error: {
                message:
                  `Unable to delete item category because Row Level Security is blocking DELETE on "${tableName}". ` +
                  "Please add a DELETE policy for the current role.",
              },
            };
          }

          if (
            !isSupabaseMissingTableError(error, tableName) &&
            !isSupabaseMissingColumnError(error, nameColumnName)
          ) {
            attempts.push({
              tableName,
              message: `${nameColumnName}: ${error?.message ?? "Unknown error"}`,
            });
          }
          continue;
        }

        const deletedRows = Array.isArray(data) ? data : [];
        if (deletedRows.length > 0) {
          return {
            error: null,
          };
        }

        attempts.push({
          tableName,
          message: `${nameColumnName}: No matching row found for value "${normalizedCurrentName}".`,
        });
      }
    }
  }

  const attemptSummary = attempts
    .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
    .join(" | ");

  return {
    error: {
      message:
        `Unable to delete item category. Tried table names ${itemCategoryTableCandidates.join(", ")}.` +
        (attemptSummary ? ` ${attemptSummary}` : ""),
    },
  };
}

export async function insertMenuItem(payload) {
  if (!supabase) {
    return {
      item: null,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedPayload = normalizeMenuInsertPayload(payload);

  if (normalizedPayload.error) {
    return {
      item: null,
      error: normalizedPayload.error,
    };
  }

  const attempts = [];
  const payloadCandidates = buildMenuInsertPayloadCandidates(normalizedPayload.data);

  for (const tableName of menuTableCandidates) {
    for (const candidate of payloadCandidates) {
      const { data, error } = await insertMenuItemIntoTable(tableName, candidate);

      if (!error) {
        await logUserActivity("CREATE_PRODUCT", "Menu", `Added menu item: ${normalizedPayload.data?.itemName || "Unknown"}`);
        return {
          item: data ?? null,
          error: null,
        };
      }

      if (isDuplicateCategoryConstraint(error)) {
        return {
          item: null,
          error: {
            message:
              "Database constraint Menu_category_id_key allows only one menu item per category. Remove that unique constraint to allow unlimited items per category.",
          },
        };
      }

      if (isForeignKeyCategoryError(error)) {
        return {
          item: null,
          error: {
            message: "Selected category is invalid for the Menu table. Please choose a valid category.",
          },
        };
      }

      if (isCategoryNotNullError(error)) {
        return {
          item: null,
          error: {
            message: "Category is required.",
          },
        };
      }

      attempts.push({
        tableName,
        message: error?.message ?? "Unknown error",
      });
    }
  }

  const attemptSummary = attempts
    .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
    .join(" | ");

  return {
    item: null,
    error: {
      message: `Unable to add menu item. Tried table names ${menuTableCandidates.join(", ")}. ${attemptSummary}`,
    },
  };
}

export async function updateMenuItem(menuId, payload) {
  if (!supabase) {
    return {
      item: null,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedMenuId = normalizeMenuId(menuId);

  if (normalizedMenuId === null) {
    return {
      item: null,
      error: {
        message: "Invalid menu item ID.",
      },
    };
  }

  const normalizedPayload = normalizeMenuInsertPayload(payload);

  if (normalizedPayload.error) {
    return {
      item: null,
      error: normalizedPayload.error,
    };
  }

  const attempts = [];
  const noMatchAttempts = [];
  const payloadCandidates = buildMenuInsertPayloadCandidates(normalizedPayload.data);
  const menuIdValueCandidates = buildMenuIdValueCandidates(menuId, normalizedMenuId);

  for (const tableName of menuTableCandidates) {
    for (const columnName of menuIdColumnCandidates) {
      for (const valueCandidate of menuIdValueCandidates) {
        let noRowMatchedForThisValue = false;

        for (const candidate of payloadCandidates) {
          const { data, error } = await updateMenuItemInTableByColumn(tableName, columnName, valueCandidate, candidate);

          if (!error) {
            const updatedRows = Array.isArray(data) ? data : [];

            if (updatedRows.length > 1) {
              return {
                item: null,
                error: {
                  message: `Update matched multiple rows in ${tableName}.${columnName}. Please ensure menu IDs are unique.`,
                },
              };
            }

            if (updatedRows.length === 1) {
              await logUserActivity("UPDATE_PRODUCT", "Menu", `Updated menu item ID: ${valueCandidate}`);
              return {
                item: updatedRows[0],
                error: null,
              };
            }

            // No row matched this ID value; try the next ID candidate/column.
            noRowMatchedForThisValue = true;
            break;
          }

          if (isDuplicateCategoryConstraint(error)) {
            return {
              item: null,
              error: {
                message:
                  "Database constraint Menu_category_id_key allows only one menu item per category. Remove that unique constraint to allow unlimited items per category.",
              },
            };
          }

          if (isForeignKeyCategoryError(error)) {
            return {
              item: null,
              error: {
                message: "Selected category is invalid for the Menu table. Please choose a valid category.",
              },
            };
          }

          if (isCategoryNotNullError(error)) {
            return {
              item: null,
              error: {
                message: "Category is required.",
              },
            };
          }

          attempts.push({
            tableName,
            message: `${columnName}: ${error?.message ?? "Unknown error"}`,
          });
        }

        if (noRowMatchedForThisValue) {
          noMatchAttempts.push({
            tableName,
            columnName,
            valueCandidate,
          });
          attempts.push({
            tableName,
            message: `${columnName}: No matching row found for value "${valueCandidate}".`,
          });
        }
      }
    }
  }

  for (const noMatchAttempt of noMatchAttempts) {
    const { tableName, columnName, valueCandidate } = noMatchAttempt;
    const { data, error } = await selectMenuItemFromTableByColumn(tableName, columnName, valueCandidate);

    if (error) {
      if (!isSupabaseMissingColumnError(error, columnName)) {
        attempts.push({
          tableName,
          message: `${columnName}: ${error?.message ?? "Unknown error"}`,
        });
      }
      continue;
    }

    const matchingRows = Array.isArray(data) ? data.length : 0;

    if (matchingRows > 0) {
      const apiResult = await updateMenuItemThroughApi(normalizedMenuId, payload);

      if (!apiResult.error) {
        return apiResult;
      }

      return {
        item: null,
        error: {
          message:
            `Unable to update menu item because Supabase Row Level Security is blocking UPDATE for menu_id "${valueCandidate}". ` +
            `Add an UPDATE policy on table "${tableName}" for your active role, or set SUPABASE_SERVICE_ROLE_KEY in .env.server. ` +
            `API fallback result: ${apiResult.error.message}`,
        },
      };
    }
  }

  const rlsAttempt = attempts.find((attempt) => isRowLevelSecurityError({ message: attempt.message }));

  if (rlsAttempt) {
    return {
      item: null,
      error: {
        message:
          `Unable to update menu item because Supabase Row Level Security is blocking UPDATE. ` +
          `Set an UPDATE policy for table "${rlsAttempt.tableName}" or configure SUPABASE_SERVICE_ROLE_KEY in .env.server.`,
      },
    };
  }

  const attemptSummary = attempts.map((attempt) => `${attempt.tableName}: ${attempt.message}`).join(" | ");

  return {
    item: null,
    error: {
      message: `Unable to update menu item. Tried table names ${menuTableCandidates.join(", ")}. ${attemptSummary}`,
    },
  };
}

export async function deleteMenuItem(menuId) {
  if (!supabase) {
    return {
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedMenuId = normalizeMenuId(menuId);

  if (normalizedMenuId === null) {
    return {
      error: {
        message: "Invalid menu item ID.",
      },
    };
  }

  const attempts = [];
  const menuIdValueCandidates = buildMenuIdValueCandidates(menuId, normalizedMenuId);
  const fkCleanupAttemptedValueSet = new Set();

  for (const tableName of menuTableCandidates) {
    for (const columnName of menuIdColumnCandidates) {
      for (const valueCandidate of menuIdValueCandidates) {
        let { data, error } = await deleteMenuItemFromTableByColumn(tableName, columnName, valueCandidate);

        if (error && isForeignKeyDeleteMenuError(error)) {
          const cleanupKey = `${tableName}:${String(valueCandidate)}`;

          if (!fkCleanupAttemptedValueSet.has(cleanupKey)) {
            fkCleanupAttemptedValueSet.add(cleanupKey);

            const cleanupResult = await clearInventoryReferencesForMenuDelete(valueCandidate);
            if (!cleanupResult.success) {
              attempts.push({
                tableName,
                message:
                  `${columnName}: ${error?.message ?? "Foreign key error"}. ` +
                  `Inventory cleanup failed: ${cleanupResult.message || "No compatible inventory reference columns found."}`,
              });
              continue;
            }
          }

          const retryResult = await deleteMenuItemFromTableByColumn(tableName, columnName, valueCandidate);
          data = retryResult.data;
          error = retryResult.error;
        }

        if (error) {
          attempts.push({
            tableName,
            message: `${columnName}: ${error?.message ?? "Unknown error"}`,
          });
          continue;
        }

        const deletedCount = Array.isArray(data) ? data.length : 0;

        if (deletedCount > 0) {
          await logUserActivity("DELETE_PRODUCT", "Menu", `Deleted menu item ID: ${valueCandidate}`);
          return {
            error: null,
          };
        }

        attempts.push({
          tableName,
          message: `${columnName}: No matching row found for value "${valueCandidate}".`,
        });
      }
    }
  }

  const attemptSummary = attempts.map((attempt) => `${attempt.tableName}: ${attempt.message}`).join(" | ");

  return {
    error: {
      message: `Unable to delete menu item. Tried table names ${menuTableCandidates.join(", ")}. ${attemptSummary}`,
    },
  };
}

export async function fetchAvailableRiders(limit = 20) {
  if (!supabase) {
    return {
      riders: [],
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  console.log("🔄 Fetching users with rider role and joining riders table...");
  
  try {
    // Fetch users with their associated riders data (without filtering by role)
    const { data, error } = await supabase
      .from("users")
      .select("*, riders(*)")
      .limit(limit);

    if (error) {
      console.error("❌ Error fetching riders:", error.message);
      return {
        riders: [],
        error: {
          message: `Failed to load riders: ${error.message}`,
        },
      };
    }

    if (Array.isArray(data) && data.length > 0) {
      // Filter to only users who have riders data (rider role)
      const ridersData = data.filter(user => Array.isArray(user.riders) && user.riders.length > 0);
      
      if (ridersData.length > 0) {
        console.log(`✅ Successfully loaded ${ridersData.length} riders from users table with riders data`);
        return {
          riders: ridersData,
          error: null,
        };
      } else {
        console.log("⚠️ No users found with riders data");
        return {
          riders: [],
          error: {
            message: "No users found with riders data",
          },
        };
      }
    } else {
      console.log("⚠️ No users found");
      return {
        riders: [],
        error: {
          message: "No users found in the table",
        },
      };
    }
  } catch (err) {
    console.error("❌ Exception fetching riders:", err?.message);
    return {
      riders: [],
      error: {
        message: `Exception: ${err?.message ?? "Unknown error"}`,
      },
    };
  }
}

function toTitleCaseLabel(rawValue) {
  const normalized = String(rawValue ?? "").trim().replace(/[_-]+/g, " ");
  if (!normalized) {
    return "";
  }

  return normalized
    .split(/\s+/)
    .map((part) => (part ? `${part[0].toUpperCase()}${part.slice(1).toLowerCase()}` : ""))
    .join(" ")
    .trim();
}

function formatRelativeLastPulse(rawTimestamp) {
  const parsedDate = new Date(rawTimestamp ?? "");
  const timestamp = parsedDate.getTime();

  if (!Number.isFinite(timestamp) || timestamp <= 0) {
    return "No recent activity";
  }

  const diffMs = Date.now() - timestamp;
  const diffMinutes = Math.floor(diffMs / 60000);

  if (diffMinutes <= 0) {
    return "Just now";
  }

  if (diffMinutes < 60) {
    return `${diffMinutes} min${diffMinutes === 1 ? "" : "s"} ago`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours} hr${diffHours === 1 ? "" : "s"} ago`;
  }

  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} day${diffDays === 1 ? "" : "s"} ago`;
}

function buildUserInitials(name, email, fallbackId) {
  const nameParts = String(name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (nameParts.length >= 2) {
    return `${nameParts[0][0]}${nameParts[1][0]}`.toUpperCase();
  }

  if (nameParts.length === 1 && nameParts[0].length >= 2) {
    return nameParts[0].slice(0, 2).toUpperCase();
  }

  const emailPrefix = String(email ?? "").split("@")[0].trim();
  if (emailPrefix.length >= 2) {
    return emailPrefix.slice(0, 2).toUpperCase();
  }

  const fallback = String(fallbackId ?? "").replace(/[^a-zA-Z0-9]/g, "");
  if (fallback.length >= 2) {
    return fallback.slice(0, 2).toUpperCase();
  }

  return "NA";
}

function resolveUserStatusLabel(userRow) {
  const rawIsActive = userRow?.is_active ?? userRow?.active;

  if (typeof rawIsActive === "boolean") {
    return rawIsActive ? "Active" : "Inactive";
  }

  if (typeof rawIsActive === "number") {
    return rawIsActive === 1 ? "Active" : "Inactive";
  }

  if (typeof rawIsActive === "string") {
    const normalizedIsActive = rawIsActive.trim().toLowerCase();

    if (["true", "1", "yes", "active"].includes(normalizedIsActive)) {
      return "Active";
    }

    if (["false", "0", "no", "inactive"].includes(normalizedIsActive)) {
      return "Inactive";
    }
  }

  const explicitStatus = toTitleCaseLabel(
    userRow?.status ?? userRow?.activity_status ?? userRow?.availability_status ?? "",
  );

  if (explicitStatus) {
    return explicitStatus;
  }

  if (userRow?.is_online === true || userRow?.online === true) {
    return "Online";
  }

  if (userRow?.is_active === true || userRow?.active === true) {
    return "Active";
  }

  return "Inactive";
}

function resolveUserName(userRow) {
  const directName = String(
    userRow?.full_name ??
      userRow?.name ??
      userRow?.username ??
      userRow?.display_name ??
      userRow?.fullname ??
      "",
  ).trim();

  if (directName) {
    return directName;
  }

  const firstName = String(userRow?.first_name ?? "").trim();
  const lastName = String(userRow?.last_name ?? "").trim();
  const joinedName = `${firstName} ${lastName}`.trim();
  if (joinedName) {
    return joinedName;
  }

  const emailValue = String(userRow?.email ?? "").trim();
  if (emailValue) {
    return emailValue.split("@")[0];
  }

  return "Unnamed User";
}

function resolveKnownRoleLabelByRoleId(roleId) {
  const normalizedRoleId = Number(roleId);
  if (!Number.isFinite(normalizedRoleId) || normalizedRoleId <= 0) {
    return "";
  }

  if (normalizedRoleId === 1) {
    return "Admin";
  }

  if (configuredRiderRoleIds.includes(normalizedRoleId)) {
    return "Rider";
  }

  if (normalizedRoleId === 5) {
    return "Staff";
  }

  if (configuredCashierRoleIds.includes(normalizedRoleId)) {
    return "Cashier";
  }

  if (configuredCustomerRoleIds.includes(normalizedRoleId)) {
    return "Customer";
  }

  return "";
}

function normalizeSupabaseRoleLabel(roleLabel, roleId = null) {
  const normalizedRoleText = String(roleLabel ?? "").trim().toLowerCase();

  if (normalizedRoleText.includes("admin")) {
    return "Admin";
  }

  if (normalizedRoleText.includes("cashier")) {
    return "Cashier";
  }

  if (normalizedRoleText.includes("customer")) {
    return "Customer";
  }

  if (normalizedRoleText.includes("rider")) {
    return "Rider";
  }

  if (normalizedRoleText.includes("staff")) {
    return "Staff";
  }

  return resolveKnownRoleLabelByRoleId(roleId);
}

function extractRoleIdFromRolesRow(roleRow) {
  const roleIdCandidates = [roleRow?.role_id, roleRow?.id, roleRow?.roleId, roleRow?.roleID];

  for (const candidate of roleIdCandidates) {
    const parsedRoleId = Number(candidate);
    if (Number.isFinite(parsedRoleId) && parsedRoleId > 0) {
      return parsedRoleId;
    }
  }

  return null;
}

function extractRoleLabelFromRolesRow(roleRow) {
  return String(
    roleRow?.role_name ??
      roleRow?.name ??
      roleRow?.role ??
      roleRow?.label ??
      roleRow?.roleLabel ??
      "",
  ).trim();
}

function resolveRoleIdFromRolesRows(rows, targetRoleKeyword) {
  const normalizedTarget = String(targetRoleKeyword ?? "").trim().toLowerCase();
  const normalizedRows = Array.isArray(rows) ? rows : [];

  if (!normalizedTarget || normalizedRows.length === 0) {
    return null;
  }

  const exactMatch = normalizedRows.find(
    (roleRow) => extractRoleLabelFromRolesRow(roleRow).toLowerCase() === normalizedTarget,
  );
  const partialMatch = normalizedRows.find(
    (roleRow) => extractRoleLabelFromRolesRow(roleRow).toLowerCase().includes(normalizedTarget),
  );
  const fallbackMatch = normalizedRows[0] ?? null;
  const matchedRow = exactMatch ?? partialMatch ?? fallbackMatch;

  if (!matchedRow) {
    return null;
  }

  return extractRoleIdFromRolesRow(matchedRow);
}

async function resolveRoleIdForUserCreation(roleLabel) {
  const normalizedRoleLabel = String(roleLabel ?? "").trim();
  if (!normalizedRoleLabel) {
    return null;
  }

  // Explicit mapping: Admin=1, Cashier=2, Rider=3, Customer=4, Staff=5
  const lowerLabel = normalizedRoleLabel.toLowerCase();
  if (lowerLabel === "1" || lowerLabel.includes("admin")) return 1;
  if (lowerLabel === "2" || lowerLabel.includes("cashier")) return 2;
  if (lowerLabel === "3" || lowerLabel.includes("rider")) return 3;
  if (lowerLabel === "4" || lowerLabel.includes("customer")) return 4;
  if (lowerLabel === "5" || lowerLabel.includes("staff")) return 5;

  const numericRoleId = Number(normalizedRoleLabel);
  if (Number.isFinite(numericRoleId) && numericRoleId > 0) {
    return numericRoleId;
  }

  if (supabase) {
    const roleNameColumnCandidates = ["role_name", "name", "role", "label"];
    const loweredRoleLabel = normalizedRoleLabel.toLowerCase();

    for (const roleNameColumn of roleNameColumnCandidates) {
      const exactLookup = await supabase
        .from("roles")
        .select("*")
        .ilike(roleNameColumn, normalizedRoleLabel)
        .limit(20);

      if (!exactLookup.error) {
        const resolvedRoleId = resolveRoleIdFromRolesRows(exactLookup.data, loweredRoleLabel);
        if (Number.isFinite(resolvedRoleId) && resolvedRoleId > 0) {
          return resolvedRoleId;
        }
      } else if (!isSupabaseMissingColumnError(exactLookup.error, roleNameColumn)) {
        // Non-column errors (for example RLS) should not block fallback heuristics.
      }

      const partialLookup = await supabase
        .from("roles")
        .select("*")
        .ilike(roleNameColumn, `%${normalizedRoleLabel}%`)
        .limit(50);

      if (!partialLookup.error) {
        const resolvedRoleId = resolveRoleIdFromRolesRows(partialLookup.data, loweredRoleLabel);
        if (Number.isFinite(resolvedRoleId) && resolvedRoleId > 0) {
          return resolvedRoleId;
        }
      } else if (!isSupabaseMissingColumnError(partialLookup.error, roleNameColumn)) {
        // Ignore and continue with next fallback strategy.
      }
    }

    const genericLookup = await supabase.from("roles").select("*").limit(200);
    if (!genericLookup.error) {
      const resolvedRoleId = resolveRoleIdFromRolesRows(genericLookup.data, normalizedRoleLabel.toLowerCase());
      if (Number.isFinite(resolvedRoleId) && resolvedRoleId > 0) {
        return resolvedRoleId;
      }
    }
  }

  const loweredRole = normalizedRoleLabel.toLowerCase();
  if (loweredRole.includes("admin")) {
    return 1;
  }

  if (loweredRole.includes("cashier")) {
    return configuredCashierRoleIds[0] ?? null;
  }

  if (loweredRole.includes("rider")) {
    return configuredRiderRoleIds[0] ?? null;
  }

  if (loweredRole.includes("customer")) {
    return configuredCustomerRoleIds[0] ?? null;
  }

  return null;
}

function generateRoleBasedUserId(roleId) {
  const prefixMap = {
    1: "ADM",
    2: "CSH",
    3: "RDR",
    4: "CST",
  };
  const prefix = prefixMap[roleId] || "USR";
  const randomNum = Math.floor(100000 + Math.random() * 900000); // 6 digit random for better uniqueness
  return `${prefix}-${randomNum}`;
}

export async function fetchAdminUsers(limit = 100) {
  if (!supabase) {
    return {
      users: [],
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedLimit = Number.isFinite(Number(limit))
    ? Math.max(1, Math.min(500, Math.floor(Number(limit))))
    : 100;

  const orderColumnCandidates = ["created_at", "updated_at", "id", "user_id"];
  let fetchedRows = [];
  let fetchedError = null;

  for (const orderColumn of orderColumnCandidates) {
    const { data, error } = await supabase
      .from("users")
      .select("*")
      .limit(normalizedLimit)
      .order(orderColumn, { ascending: false });

    if (!error) {
      fetchedRows = Array.isArray(data) ? data : [];
      fetchedError = null;
      break;
    }

    if (isSupabaseMissingColumnError(error, orderColumn)) {
      continue;
    }

    fetchedError = error;
    break;
  }

  if (fetchedRows.length === 0 && !fetchedError) {
    const { data, error } = await supabase.from("users").select("*").limit(normalizedLimit);

    if (error) {
      fetchedError = error;
    } else {
      fetchedRows = Array.isArray(data) ? data : [];
    }
  }

  if (fetchedError) {
    if (isRowLevelSecurityError(fetchedError)) {
      return {
        users: [],
        error: {
          message: 'Unable to load users because Supabase RLS is blocking SELECT on "users".',
        },
      };
    }

    return {
      users: [],
      error: {
        message: fetchedError?.message ?? "Unable to load users.",
      },
    };
  }

  const roleIdCandidates = Array.from(
    new Set(
      fetchedRows
        .map((row) => Number(row?.role_id))
        .filter((value) => Number.isFinite(value) && value > 0),
    ),
  );

  const roleById = new Map();
  if (roleIdCandidates.length > 0) {
    const { data: rolesData, error: rolesError } = await supabase
      .from("roles")
      .select("role_id, role_name")
      .in("role_id", roleIdCandidates);

    if (!rolesError && Array.isArray(rolesData)) {
      for (const roleRow of rolesData) {
        const roleId = Number(roleRow?.role_id);
        const roleName = toTitleCaseLabel(roleRow?.role_name);
        if (Number.isFinite(roleId) && roleName) {
          roleById.set(roleId, roleName);
        }
      }
    }
  }

  const normalizedUsers = fetchedRows.map((userRow, index) => {
    const rawIdValue =
      userRow?.user_id ??
      userRow?.id ??
      userRow?.employee_code ??
      userRow?.employeeCode ??
      `user-${index + 1}`;
    const normalizedId = String(rawIdValue).trim() || `user-${index + 1}`;
    const displayId = normalizedId.toUpperCase().startsWith("USR-")
      ? normalizedId
      : `USR-${normalizedId}`;

    const resolvedName = resolveUserName(userRow);
    const resolvedEmail = String(userRow?.email ?? "").trim() || "No email";
    const normalizedRoleId = Number(userRow?.role_id);
    const roleFromUserRow = normalizeSupabaseRoleLabel(
      userRow?.role_name ?? userRow?.role ?? userRow?.user_role ?? userRow?.user_type,
      normalizedRoleId,
    );
    const roleFromRoleTable = normalizeSupabaseRoleLabel(roleById.get(normalizedRoleId), normalizedRoleId);
    const roleFromKnownIds = normalizeSupabaseRoleLabel("", normalizedRoleId);
    const resolvedRole = roleFromUserRow || roleFromRoleTable || roleFromKnownIds || "User";
    const resolvedStatus = resolveUserStatusLabel(userRow);
    const lastPulseSource =
      userRow?.last_login_at ?? userRow?.last_active_at ?? userRow?.updated_at ?? userRow?.created_at;

    return {
      id: displayId,
      name: resolvedName,
      email: resolvedEmail,
      role: resolvedRole,
      status: resolvedStatus,
      lastPulse: formatRelativeLastPulse(lastPulseSource),
      initials: buildUserInitials(resolvedName, resolvedEmail, normalizedId),
      raw: userRow,
    };
  });

  return {
    users: normalizedUsers,
    error: null,
  };
}

export async function fetchCustomerSupportContact() {
  const fallbackContact = {
    fullName: "Admin Support",
    mobileNumber: "",
    email: "",
  };

  const { users, error } = await fetchAdminUsers(200);
  const normalizedUsers = Array.isArray(users) ? users : [];

  if (error) {
    return {
      contact: fallbackContact,
      error,
    };
  }

  if (normalizedUsers.length === 0) {
    return {
      contact: fallbackContact,
      error: null,
    };
  }

  const adminCandidate =
    normalizedUsers.find((userRow) => String(userRow?.role ?? "").toLowerCase().includes("admin")) ??
    normalizedUsers[0] ??
    null;

  if (!adminCandidate) {
    return {
      contact: fallbackContact,
      error: null,
    };
  }

  const rawUser = adminCandidate?.raw && typeof adminCandidate.raw === "object" ? adminCandidate.raw : {};
  const fullName =
    String(adminCandidate?.name ?? "").trim() ||
    String(resolveUserName(rawUser) ?? "").trim() ||
    fallbackContact.fullName;
  const mobileNumber = String(
    rawUser?.phone ??
      rawUser?.phone_number ??
      rawUser?.mobile ??
      rawUser?.contact_number ??
      rawUser?.contact_no ??
      rawUser?.contact ??
      "",
  ).trim();
  const email =
    String(rawUser?.email ?? "").trim() ||
    String(adminCandidate?.email ?? "").trim() ||
    "";

  return {
    contact: {
      fullName,
      mobileNumber,
      email,
    },
    error: null,
  };
}

export async function fetchRiderDetailsForUser({
  userRow = null,
  userId = null,
  email = "",
} = {}) {
  if (!supabase) {
    return {
      rider: null,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const rawUserRow = userRow && typeof userRow === "object" ? userRow : {};
  const riderTableCandidates = ["riders", "rider"];
  const riderIdColumnCandidates = [
    "user_id",
    "users_id",
    "id_user",
    "userId",
    "rider_id",
    "id",
  ];
  const riderEmailColumnCandidates = ["email", "rider_email", "user_email"];
  const rawIdCandidates = [
    rawUserRow?.user_id,
    rawUserRow?.id,
    rawUserRow?.users_id,
    rawUserRow?.id_user,
    rawUserRow?.userId,
    rawUserRow?.rider_id,
    userId,
  ];
  const normalizedEmail = String(email ?? rawUserRow?.email ?? "").trim().toLowerCase();
  const idValueCandidates = [];
  const seenIdCandidates = new Set();
  const attempts = [];
  let hasAccessibleRiderTable = false;

  const pushIdCandidate = (value) => {
    if (value === null || value === undefined) {
      return;
    }

    const rawText = String(value).trim();
    if (rawText) {
      const key = `${typeof value}:${rawText}`;
      if (!seenIdCandidates.has(key)) {
        seenIdCandidates.add(key);
        idValueCandidates.push(value);
      }
    }

    const normalizedNumeric = normalizeOrderIdentifier(value);
    if (normalizedNumeric !== null) {
      const numericKey = `number:${String(normalizedNumeric)}`;
      if (!seenIdCandidates.has(numericKey)) {
        seenIdCandidates.add(numericKey);
        idValueCandidates.push(normalizedNumeric);
      }
    }
  };

  rawIdCandidates.forEach(pushIdCandidate);

  for (const tableName of riderTableCandidates) {
    for (const idColumnName of riderIdColumnCandidates) {
      for (const idValue of idValueCandidates) {
        const { data, error } = await supabase
          .from(tableName)
          .select("*")
          .eq(idColumnName, idValue)
          .limit(1);

        if (!error) {
          hasAccessibleRiderTable = true;
          const matchedRiders = Array.isArray(data) ? data : [];
          if (matchedRiders.length > 0) {
            return {
              rider: matchedRiders[0],
              error: null,
            };
          }

          continue;
        }

        if (isSupabaseMissingTableError(error, tableName)) {
          continue;
        }

        if (isSupabaseMissingColumnError(error, idColumnName)) {
          hasAccessibleRiderTable = true;
          continue;
        }

        if (isRowLevelSecurityError(error)) {
          return {
            rider: null,
            error: {
              message:
                `Unable to load rider details because Supabase RLS is blocking SELECT on "${tableName}". ` +
                "Please add a SELECT policy for the current role.",
            },
          };
        }

        hasAccessibleRiderTable = true;
        attempts.push(`${tableName}.${idColumnName}: ${error?.message ?? "Unknown error"}`);
      }
    }
  }

  if (normalizedEmail) {
    for (const tableName of riderTableCandidates) {
      for (const emailColumnName of riderEmailColumnCandidates) {
        const { data, error } = await supabase
          .from(tableName)
          .select("*")
          .eq(emailColumnName, normalizedEmail)
          .limit(1);

        if (!error) {
          hasAccessibleRiderTable = true;
          const matchedRiders = Array.isArray(data) ? data : [];
          if (matchedRiders.length > 0) {
            return {
              rider: matchedRiders[0],
              error: null,
            };
          }

          continue;
        }

        if (isSupabaseMissingTableError(error, tableName)) {
          continue;
        }

        if (isSupabaseMissingColumnError(error, emailColumnName)) {
          hasAccessibleRiderTable = true;
          continue;
        }

        if (isRowLevelSecurityError(error)) {
          return {
            rider: null,
            error: {
              message:
                `Unable to load rider details because Supabase RLS is blocking SELECT on "${tableName}". ` +
                "Please add a SELECT policy for the current role.",
            },
          };
        }

        hasAccessibleRiderTable = true;
        attempts.push(`${tableName}.${emailColumnName}: ${error?.message ?? "Unknown error"}`);
      }
    }
  }

  if (!hasAccessibleRiderTable) {
    return {
      rider: null,
      error: {
        message: "Unable to load rider details because no rider table could be found in Supabase.",
      },
    };
  }

  if (attempts.length > 0) {
    return {
      rider: null,
      error: {
        message: `Unable to load rider details. ${attempts.join(" | ")}`,
      },
    };
  }

  return {
    rider: null,
    error: null,
  };
}

export async function upsertRiderMotorcycleInfo({
  userRow = null,
  riderRow = null,
  email = "",
  licenseNumber = "",
  vehicleType = "",
  vehicleColor = "",
  plateNumber = "",
} = {}) {
  if (!supabase) {
    return {
      rider: null,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedLicenseNumber = String(licenseNumber ?? "").trim();
  const normalizedVehicleType = String(vehicleType ?? "").trim();
  const normalizedVehicleColor = String(vehicleColor ?? "").trim();
  const normalizedPlateNumber = String(plateNumber ?? "").trim();

  if (
    !normalizedLicenseNumber ||
    !normalizedVehicleType ||
    !normalizedVehicleColor ||
    !normalizedPlateNumber
  ) {
    return {
      rider: null,
      error: {
        message: "Please provide license number, vehicle type, vehicle color, and plate number.",
      },
    };
  }

  const rawUserRow = userRow && typeof userRow === "object" ? userRow : {};
  const rawRiderRow = riderRow && typeof riderRow === "object" ? riderRow : {};
  const normalizedEmail = String(email ?? rawRiderRow?.email ?? rawUserRow?.email ?? "").trim().toLowerCase();
  const riderTableCandidates = ["riders", "rider"];
  const idColumnCandidates = ["rider_id", "id", "user_id", "users_id", "id_user", "userId", "email", "rider_email", "user_email"];
  const rawIdCandidates = [
    rawRiderRow?.rider_id,
    rawRiderRow?.id,
    rawRiderRow?.user_id,
    rawRiderRow?.users_id,
    rawRiderRow?.id_user,
    rawRiderRow?.userId,
    rawRiderRow?.email,
    rawRiderRow?.rider_email,
    rawRiderRow?.user_email,
    rawUserRow?.user_id,
    rawUserRow?.id,
    rawUserRow?.users_id,
    rawUserRow?.id_user,
    rawUserRow?.userId,
    rawUserRow?.email,
    normalizedEmail,
  ];
  const idValueCandidates = Array.from(
    new Map(
      rawIdCandidates
        .flatMap((value) => {
          const rawText = String(value ?? "").trim();
          const rows = [];

          if (rawText) {
            rows.push([`${typeof value}:${rawText}`, value]);
          }

          const normalizedNumeric = normalizeOrderIdentifier(value);
          if (normalizedNumeric !== null) {
            rows.push([`number:${String(normalizedNumeric)}`, normalizedNumeric]);
          }

          return rows;
        }),
    ).values(),
  );
  const nowIso = new Date().toISOString();
  const userIdValue =
    rawRiderRow?.user_id ??
    rawRiderRow?.users_id ??
    rawRiderRow?.id_user ??
    rawRiderRow?.userId ??
    rawUserRow?.user_id ??
    rawUserRow?.id ??
    rawUserRow?.users_id ??
    rawUserRow?.id_user ??
    rawUserRow?.userId ??
    null;
  const normalizedUserId = normalizeOrderIdentifier(userIdValue);
  const payloadCandidates = [
    {
      user_id: normalizedUserId ?? userIdValue ?? null,
      users_id: normalizedUserId ?? userIdValue ?? null,
      id_user: normalizedUserId ?? userIdValue ?? null,
      userId: normalizedUserId ?? userIdValue ?? null,
      email: normalizedEmail || null,
      rider_email: normalizedEmail || null,
      user_email: normalizedEmail || null,
      vehicle_type: normalizedVehicleType,
      vehicle: normalizedVehicleType,
      vehicle_name: normalizedVehicleType,
      vehicle_model: normalizedVehicleType,
      vehicle_color: normalizedVehicleColor,
      color: normalizedVehicleColor,
      plate_number: normalizedPlateNumber,
      plate_no: normalizedPlateNumber,
      license_plate: normalizedPlateNumber,
      plate: normalizedPlateNumber,
      license_number: normalizedLicenseNumber,
      license_no: normalizedLicenseNumber,
      driver_license_number: normalizedLicenseNumber,
      driver_license: normalizedLicenseNumber,
      license: normalizedLicenseNumber,
      updated_at: nowIso,
      created_at: nowIso,
    },
    {
      vehicle_type: normalizedVehicleType,
      vehicle_color: normalizedVehicleColor,
      plate_number: normalizedPlateNumber,
      license_number: normalizedLicenseNumber,
      updated_at: nowIso,
    },
  ];
  const attempts = [];

  for (const tableName of riderTableCandidates) {
    for (const idColumnName of idColumnCandidates) {
      for (const idValue of idValueCandidates) {
        for (const payloadCandidate of payloadCandidates) {
          const { data, error } = await updateInventoryItemWithSchemaFallback(
            tableName,
            idColumnName,
            idValue,
            payloadCandidate,
          );

          if (!error) {
            const updatedRows = Array.isArray(data) ? data : [];
            if (updatedRows.length > 0) {
              await logUserActivity(
                "UPDATE_RIDER_VEHICLE",
                "Riders",
                `Updated motorcycle information for rider ${normalizedEmail || String(idValue)}`,
              );
              return {
                rider: updatedRows[0],
                error: null,
              };
            }
          } else if (isRowLevelSecurityError(error)) {
            return {
              rider: null,
              error: {
                message:
                  `Unable to update rider motorcycle information because Supabase RLS is blocking UPDATE on "${tableName}". ` +
                  "Please add an UPDATE policy for the current role.",
              },
            };
          } else if (
            !isSupabaseMissingTableError(error, tableName) &&
            !isSupabaseMissingColumnError(error, idColumnName)
          ) {
            attempts.push(`${tableName}.${idColumnName}: ${error?.message ?? "Unknown error"}`);
          }
        }
      }
    }
  }

  for (const tableName of riderTableCandidates) {
    for (const payloadCandidate of payloadCandidates) {
      const { data, error } = await insertOrderItemWithSchemaFallback(tableName, payloadCandidate);

      if (!error) {
        const insertedRows = Array.isArray(data) ? data : [];
        await logUserActivity(
          "CREATE_RIDER_VEHICLE",
          "Riders",
          `Saved motorcycle information for rider ${normalizedEmail || "unknown rider"}`,
        );
        return {
          rider: insertedRows[0] ?? payloadCandidate,
          error: null,
        };
      }

      if (isRowLevelSecurityError(error)) {
        return {
          rider: null,
          error: {
            message:
              `Unable to save rider motorcycle information because Supabase RLS is blocking INSERT on "${tableName}". ` +
              "Please add an INSERT policy for the current role.",
          },
        };
      }

      if (!isSupabaseMissingTableError(error, tableName)) {
        attempts.push(`${tableName}: ${error?.message ?? "Unknown error"}`);
      }
    }
  }

  return {
    rider: null,
    error: {
      message:
        `Unable to save rider motorcycle information.${attempts.length > 0 ? ` ${attempts.join(" | ")}` : ""}`,
    },
  };
}

export async function insertAdminUser({
  firstName = "",
  lastName = "",
  email = "",
  password = "",
  phoneNumber = "",
  role = "",
  birthDate = "",
  gender = "",
  address = "",
  status = "",
  isActive = null,
} = {}) {
  if (!supabase) {
    return {
      user: null,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedFirstName = String(firstName ?? "").trim();
  const normalizedLastName = String(lastName ?? "").trim();
  const normalizedEmail = String(email ?? "").trim().toLowerCase();
  const normalizedPassword = String(password ?? "").trim();
  const normalizedPhoneNumber = String(phoneNumber ?? "").trim();
  const normalizedRole = toTitleCaseLabel(role) || "";
  const normalizedBirthDate = String(birthDate ?? "").trim();
  const normalizedGender = toTitleCaseLabel(gender) || "";
  const normalizedAddress = String(address ?? "").trim();
  const normalizedStatus = String(status ?? "").trim().toLowerCase();
  const normalizedIsActive = parseBooleanLike(isActive);
  const hasExplicitIsActive = normalizedIsActive !== null;
  const resolvedIsActive = hasExplicitIsActive ? normalizedIsActive : true;
  const resolvedStatus = normalizedStatus || (resolvedIsActive ? "active" : "pending");
  const fullName = `${normalizedFirstName} ${normalizedLastName}`.trim();

  if (
    !normalizedFirstName ||
    !normalizedLastName ||
    !normalizedEmail ||
    !normalizedPassword ||
    !normalizedPhoneNumber ||
    !normalizedRole ||
    !normalizedBirthDate ||
    !normalizedGender ||
    !normalizedAddress
  ) {
    return {
      user: null,
      error: {
        message:
          "Please provide first name, last name, email, password, phone number, role, birth date, gender, and address.",
      },
    };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return {
      user: null,
      error: {
        message: "Please provide a valid email address.",
      },
    };
  }

  if (normalizedPassword.length < 6) {
    return {
      user: null,
      error: {
        message: "Password must be at least 6 characters.",
      },
    };
  }

  const roleId = await resolveRoleIdForUserCreation(normalizedRole);
  const roleNameMap = { 1: "Admin", 2: "Cashier", 3: "Rider", 4: "Customer", 5: "Staff" };
  const roleName = roleNameMap[roleId] || normalizedRole;
  const nowIso = new Date().toISOString();
  const generatedUserId = generateRoleBasedUserId(roleId);

  const buildPayloads = (roleValue) => [
    {
      user_id: generatedUserId,
      employee_code: generatedUserId,
      first_name: normalizedFirstName,
      last_name: normalizedLastName,
      full_name: fullName,
      name: fullName,
      display_name: fullName,
      email: normalizedEmail,
      password: normalizedPassword,
      user_password: normalizedPassword,
      passcode: normalizedPassword,
      pwd: normalizedPassword,
      phone: normalizedPhoneNumber,
      phone_number: normalizedPhoneNumber,
      mobile: normalizedPhoneNumber,
      contact_number: normalizedPhoneNumber,
      telephone: normalizedPhoneNumber,
      role_id: roleId,
      role_name: roleValue,
      role: roleValue,
      user_role: roleValue,
      user_type: roleValue,
      birth_date: normalizedBirthDate,
      date_of_birth: normalizedBirthDate,
      dob: normalizedBirthDate,
      gender: normalizedGender,
      sex: normalizedGender,
      address: normalizedAddress,
      full_address: normalizedAddress,
      home_address: normalizedAddress,
      residential_address: normalizedAddress,
      status: resolvedStatus,
      active: resolvedIsActive,
      is_active: resolvedIsActive,
      enabled: resolvedIsActive,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      first_name: normalizedFirstName,
      last_name: normalizedLastName,
      email: normalizedEmail,
      password: normalizedPassword,
      user_password: normalizedPassword,
      passcode: normalizedPassword,
      pwd: normalizedPassword,
      phone: normalizedPhoneNumber,
      role_id: roleId,
      role_name: roleValue,
      role: roleValue,
      user_role: roleValue,
      user_type: roleValue,
      birth_date: normalizedBirthDate,
      gender: normalizedGender,
      address: normalizedAddress,
      status: resolvedStatus,
      active: resolvedIsActive,
      is_active: resolvedIsActive,
      enabled: resolvedIsActive,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      name: fullName,
      email: normalizedEmail,
      password: normalizedPassword,
      user_password: normalizedPassword,
      passcode: normalizedPassword,
      pwd: normalizedPassword,
      phone: normalizedPhoneNumber,
      role: roleValue,
      role_name: roleValue,
      user_role: roleValue,
      user_type: roleValue,
      birth_date: normalizedBirthDate,
      gender: normalizedGender,
      address: normalizedAddress,
      status: resolvedStatus,
      active: resolvedIsActive,
      is_active: resolvedIsActive,
      enabled: resolvedIsActive,
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const payloadCandidates = [
    ...buildPayloads(roleName),
    ...buildPayloads(roleName.toLowerCase()),
  ];

  const attempts = [];

  for (const payloadCandidate of payloadCandidates) {
    const { data, error } = await insertOrderItemWithSchemaFallback("users", payloadCandidate);

    if (!error) {
      const insertedRow = Array.isArray(data) && data.length > 0 ? data[0] : payloadCandidate;
      await logUserActivity("CREATE_USER", "Users", `Created user: ${normalizedEmail} (${normalizedRole})`);
      return {
        user: insertedRow,
        error: null,
      };
    }

    if (isRowLevelSecurityError(error)) {
      return {
        user: null,
        error: {
          message:
            'Unable to create user because Supabase RLS is blocking INSERT on "users". ' +
            "Please add an INSERT policy for the current role.",
        },
      };
    }

    const normalizedError = String(error?.message ?? "").toLowerCase();
    if (normalizedError.includes("duplicate key") || normalizedError.includes("already exists")) {
      return {
        user: null,
        error: {
          message: "A user with this email already exists.",
        },
      };
    }

    attempts.push(error?.message ?? "Unknown error");
  }

  return {
    user: null,
    error: {
      message: `Unable to create user in users table. ${attempts.join(" | ")}`,
    },
  };
}

async function updateAdminUserWithSchemaFallback(idColumnName, idValue, basePayload) {
  let payload = sanitizeInsertPayload(basePayload);
  const maxRetries = Math.max(20, Object.keys(payload).length + 10);
  let lastError = null;

  for (let retry = 0; retry < maxRetries; retry += 1) {
    const { data, error } = await supabase
      .from("users")
      .update(payload)
      .eq(idColumnName, idValue)
      .select("*");

    if (!error) {
      return {
        data: Array.isArray(data) ? data : [],
        error: null,
      };
    }

    lastError = error;

    if (isSupabaseMissingColumnError(error, idColumnName)) {
      return {
        data: [],
        error,
      };
    }

    const nextPayload =
      stripUnknownColumnFromPayload(payload, error) ??
      stripNullNotAllowedColumnFromPayload(payload, error);

    if (nextPayload) {
      payload = sanitizeInsertPayload(nextPayload);
      continue;
    }

    return {
      data: [],
      error,
    };
  }

  return {
    data: [],
    error: {
      message:
        `Failed to update user in "users" after schema fallbacks.` +
        (lastError?.message ? ` Last error: ${lastError.message}` : ""),
    },
  };
}

export async function updateAdminUser({
  userRow = null,
  firstName = "",
  lastName = "",
  email = "",
  password = "",
  phoneNumber = "",
  role = "",
  birthDate = "",
  gender = "",
  address = "",
} = {}) {
  if (!supabase) {
    return {
      user: null,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedFirstName = String(firstName ?? "").trim();
  const normalizedLastName = String(lastName ?? "").trim();
  const normalizedEmail = String(email ?? "").trim().toLowerCase();
  const normalizedPassword = String(password ?? "").trim();
  const normalizedPhoneNumber = String(phoneNumber ?? "").trim();
  const normalizedRole = toTitleCaseLabel(role) || "";
  const normalizedBirthDate = String(birthDate ?? "").trim();
  const normalizedGender = toTitleCaseLabel(gender) || "";
  const normalizedAddress = String(address ?? "").trim();
  const fullName = `${normalizedFirstName} ${normalizedLastName}`.trim();

  if (
    !normalizedFirstName ||
    !normalizedLastName ||
    !normalizedEmail ||
    !normalizedPhoneNumber ||
    !normalizedRole ||
    !normalizedBirthDate ||
    !normalizedGender ||
    !normalizedAddress
  ) {
    return {
      user: null,
      error: {
        message:
          "Please provide first name, last name, email, phone number, role, birth date, gender, and address.",
      },
    };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return {
      user: null,
      error: {
        message: "Please provide a valid email address.",
      },
    };
  }

  if (normalizedPassword && normalizedPassword.length < 6) {
    return {
      user: null,
      error: {
        message: "Password must be at least 6 characters.",
      },
    };
  }

  const roleId = await resolveRoleIdForUserCreation(normalizedRole);
  const roleNameMap = { 1: "Admin", 2: "Cashier", 3: "Rider", 4: "Customer", 5: "Staff" };
  const roleName = roleNameMap[roleId] || normalizedRole;
  const nowIso = new Date().toISOString();

  const rawUserRow = userRow && typeof userRow === "object" ? userRow : {};
  const currentUserId = String(rawUserRow?.user_id || rawUserRow?.id || "").trim();
  const prefixMap = { 1: "ADM", 2: "CSH", 3: "RDR", 4: "CST", 5: "STF" };
  const expectedPrefix = prefixMap[roleId];
  const needsIdUpdate = expectedPrefix && !currentUserId.startsWith(expectedPrefix);
  const newGeneratedId = needsIdUpdate ? generateRoleBasedUserId(roleId) : null;

  const passwordFields = normalizedPassword
    ? {
        password: normalizedPassword,
        user_password: normalizedPassword,
        passcode: normalizedPassword,
        pwd: normalizedPassword,
      }
    : {};

  const buildPayloads = (roleValue) => [
    {
      ...(newGeneratedId ? { user_id: newGeneratedId, employee_code: newGeneratedId } : {}),
      first_name: normalizedFirstName,
      last_name: normalizedLastName,
      full_name: fullName,
      name: fullName,
      display_name: fullName,
      email: normalizedEmail,
      ...passwordFields,
      phone: normalizedPhoneNumber,
      phone_number: normalizedPhoneNumber,
      mobile: normalizedPhoneNumber,
      contact_number: normalizedPhoneNumber,
      telephone: normalizedPhoneNumber,
      role_id: roleId,
      role_name: roleValue,
      role: roleValue,
      user_role: roleValue,
      user_type: roleValue,
      birth_date: normalizedBirthDate,
      date_of_birth: normalizedBirthDate,
      dob: normalizedBirthDate,
      gender: normalizedGender,
      sex: normalizedGender,
      address: normalizedAddress,
      full_address: normalizedAddress,
      home_address: normalizedAddress,
      residential_address: normalizedAddress,
      updated_at: nowIso,
    },
    {
      first_name: normalizedFirstName,
      last_name: normalizedLastName,
      email: normalizedEmail,
      ...passwordFields,
      phone: normalizedPhoneNumber,
      role_id: roleId,
      role_name: roleValue,
      role: roleValue,
      user_role: roleValue,
      user_type: roleValue,
      birth_date: normalizedBirthDate,
      gender: normalizedGender,
      address: normalizedAddress,
      updated_at: nowIso,
    },
    {
      name: fullName,
      email: normalizedEmail,
      ...passwordFields,
      phone: normalizedPhoneNumber,
      role: roleValue,
      role_name: roleValue,
      user_role: roleValue,
      user_type: roleValue,
      birth_date: normalizedBirthDate,
      gender: normalizedGender,
      address: normalizedAddress,
      updated_at: nowIso,
    },
  ];

  const payloadCandidates = [
    ...buildPayloads(roleName),
    ...buildPayloads(roleName.toLowerCase()),
  ];

  const rawIdCandidates = [
    rawUserRow?.user_id,
    rawUserRow?.id,
    rawUserRow?.employee_code,
    rawUserRow?.employeeCode,
    rawUserRow?.email,
    normalizedEmail,
  ];
  const idValueCandidates = Array.from(
    new Map(
      rawIdCandidates
        .map((value) => {
          const normalizedValue = String(value ?? "").trim();
          return normalizedValue ? [`${typeof value}:${normalizedValue}`, value] : null;
        })
        .filter(Boolean),
    ).values(),
  );

  if (idValueCandidates.length === 0) {
    return {
      user: null,
      error: {
        message: "Unable to resolve user identity for update.",
      },
    };
  }

  const idColumnCandidates = ["user_id", "id", "employee_code", "employeeCode", "email"];
  const attempts = [];

  for (const idColumnName of idColumnCandidates) {
    for (const idValue of idValueCandidates) {
      for (const payloadCandidate of payloadCandidates) {
        const { data, error } = await updateAdminUserWithSchemaFallback(idColumnName, idValue, payloadCandidate);

        if (!error) {
          const updatedRows = Array.isArray(data) ? data : [];

          if (updatedRows.length > 0) {
            await logUserActivity("UPDATE_USER", "Users", `Updated user ID: ${idValue}`);
            return {
              user: updatedRows[0],
              error: null,
            };
          }

          continue;
        }

        if (isRowLevelSecurityError(error)) {
          return {
            user: null,
            error: {
              message:
                'Unable to update user because Supabase RLS is blocking UPDATE on "users". ' +
                "Please add an UPDATE policy for the current role.",
            },
          };
        }

        if (!isSupabaseMissingColumnError(error, idColumnName) && !isSupabaseMissingTableError(error, "users")) {
          attempts.push(`${idColumnName}: ${error?.message ?? "Unknown error"}`);
        }
      }
    }
  }

  return {
    user: null,
    error: {
      message: `Unable to update user in users table.${attempts.length > 0 ? ` ${attempts.join(" | ")}` : ""}`,
    },
  };
}

export async function updateCustomerUserProfile({
  userRow = null,
  firstName = "",
  lastName = "",
  email = "",
  phoneNumber = "",
  city = "",
  address = "",
} = {}) {
  if (!supabase) {
    return {
      user: null,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedFirstName = String(firstName ?? "").trim();
  const normalizedLastName = String(lastName ?? "").trim();
  const normalizedEmail = String(email ?? "").trim().toLowerCase();
  const normalizedPhoneNumber = String(phoneNumber ?? "").trim();
  const normalizedCity = String(city ?? "").trim();
  const normalizedAddress = String(address ?? "").trim();
  const fullName = `${normalizedFirstName} ${normalizedLastName}`.trim();

  if (
    !normalizedFirstName ||
    !normalizedLastName ||
    !normalizedEmail ||
    !normalizedPhoneNumber ||
    !normalizedCity ||
    !normalizedAddress
  ) {
    return {
      user: null,
      error: {
        message: "Please provide first name, last name, email, phone number, city, and address.",
      },
    };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return {
      user: null,
      error: {
        message: "Please provide a valid email address.",
      },
    };
  }

  const rawUserRow = userRow && typeof userRow === "object" ? userRow : {};
  const nowIso = new Date().toISOString();
  const payloadCandidates = [
    {
      first_name: normalizedFirstName,
      last_name: normalizedLastName,
      full_name: fullName,
      name: fullName,
      display_name: fullName,
      email: normalizedEmail,
      phone: normalizedPhoneNumber,
      phone_number: normalizedPhoneNumber,
      mobile: normalizedPhoneNumber,
      contact_number: normalizedPhoneNumber,
      city: normalizedCity,
      municipality: normalizedCity,
      province: normalizedCity,
      address: normalizedAddress,
      full_address: normalizedAddress,
      home_address: normalizedAddress,
      residential_address: normalizedAddress,
      updated_at: nowIso,
    },
    {
      name: fullName,
      email: normalizedEmail,
      phone: normalizedPhoneNumber,
      city: normalizedCity,
      address: normalizedAddress,
      updated_at: nowIso,
    },
  ];
  const idColumnCandidates = ["user_id", "id", "email", "employee_code", "user_email"];
  const rawIdCandidates = [
    rawUserRow?.user_id,
    rawUserRow?.id,
    rawUserRow?.employee_code,
    rawUserRow?.employeeCode,
    rawUserRow?.email,
    normalizedEmail,
  ];
  const idValueCandidates = Array.from(
    new Map(
      rawIdCandidates
        .map((value) => {
          const textValue = String(value ?? "").trim();
          return textValue ? [`${typeof value}:${textValue}`, value] : null;
        })
        .filter(Boolean),
    ).values(),
  );
  const attempts = [];

  for (const idColumnName of idColumnCandidates) {
    for (const idValue of idValueCandidates) {
      for (const payloadCandidate of payloadCandidates) {
        const { data, error } = await updateInventoryItemWithSchemaFallback(
          "users",
          idColumnName,
          idValue,
          payloadCandidate,
        );

        if (!error) {
          const updatedRows = Array.isArray(data) ? data : [];
          if (updatedRows.length > 0) {
            const updatedUser = { ...updatedRows[0] };
            delete updatedUser.password;
            return {
              user: updatedUser,
              error: null,
            };
          }
          continue;
        }

        if (isRowLevelSecurityError(error)) {
          return {
            user: null,
            error: {
              message:
                'Unable to update customer profile because Supabase RLS is blocking UPDATE on "users". Please add an UPDATE policy.',
            },
          };
        }

        if (
          isSupabaseMissingColumnError(error, idColumnName) ||
          isSupabaseInvalidInputSyntaxError(error)
        ) {
          continue;
        }

        attempts.push(`${idColumnName}: ${error?.message ?? "Unknown error"}`);
      }
    }
  }

  return {
    user: null,
    error: {
      message:
        `Unable to update customer profile.${attempts.length > 0 ? ` ${attempts.join(" | ")}` : ""}`,
    },
  };
}

export async function updateUserApprovalStatus({
  userRow = null,
  status = "pending",
  isActive = false,
} = {}) {
  if (!supabase) {
    return {
      user: null,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const rawUserRow = userRow && typeof userRow === "object" ? userRow : {};
  const normalizedStatus = String(status ?? "").trim().toLowerCase() || "pending";
  const normalizedIsActive = parseBooleanLike(isActive);
  const resolvedIsActive = normalizedIsActive === null ? false : normalizedIsActive;
  const nowIso = new Date().toISOString();
  const payloadCandidates = [
    {
      status: normalizedStatus,
      account_status: normalizedStatus,
      activity_status: normalizedStatus,
      availability_status: normalizedStatus,
      active: resolvedIsActive,
      is_active: resolvedIsActive,
      enabled: resolvedIsActive,
      updated_at: nowIso,
    },
    {
      status: normalizedStatus,
      active: resolvedIsActive,
      is_active: resolvedIsActive,
      updated_at: nowIso,
    },
    {
      status: normalizedStatus,
      is_active: resolvedIsActive,
      updated_at: nowIso,
    },
  ];

  const rawIdCandidates = [
    rawUserRow?.user_id,
    rawUserRow?.id,
    rawUserRow?.employee_code,
    rawUserRow?.employeeCode,
    rawUserRow?.email,
  ];
  const idValueCandidates = Array.from(
    new Map(
      rawIdCandidates
        .map((value) => {
          const normalizedValue = String(value ?? "").trim();
          return normalizedValue ? [`${typeof value}:${normalizedValue}`, value] : null;
        })
        .filter(Boolean),
    ).values(),
  );

  if (idValueCandidates.length === 0) {
    return {
      user: null,
      error: {
        message: "Unable to resolve rider identity for approval update.",
      },
    };
  }

  const idColumnCandidates = ["user_id", "id", "employee_code", "employeeCode", "email"];
  const attempts = [];

  for (const idColumnName of idColumnCandidates) {
    for (const idValue of idValueCandidates) {
      for (const payloadCandidate of payloadCandidates) {
        const { data, error } = await updateAdminUserWithSchemaFallback(idColumnName, idValue, payloadCandidate);

        if (!error) {
          const updatedRows = Array.isArray(data) ? data : [];

          if (updatedRows.length > 0) {
            await logUserActivity("UPDATE_USER", "Users", `Updated user ID: ${idValue}`);
            return {
              user: updatedRows[0],
              error: null,
            };
          }

          continue;
        }

        if (isRowLevelSecurityError(error)) {
          return {
            user: null,
            error: {
              message:
                'Unable to update rider approval because Supabase RLS is blocking UPDATE on "users". ' +
                "Please add an UPDATE policy for the current role.",
            },
          };
        }

        if (!isSupabaseMissingColumnError(error, idColumnName) && !isSupabaseMissingTableError(error, "users")) {
          attempts.push(`${idColumnName}: ${error?.message ?? "Unknown error"}`);
        }
      }
    }
  }

  return {
    user: null,
    error: {
      message:
        `Unable to update rider approval status in users table.` +
        (attempts.length > 0 ? ` ${attempts.join(" | ")}` : ""),
    },
  };
}

export async function deleteAdminUser({
  userRow = null,
  userId = null,
  email = "",
} = {}) {
  if (!supabase) {
    return {
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const rawUserRow = userRow && typeof userRow === "object" ? userRow : {};
  const normalizedEmail = String(email ?? rawUserRow?.email ?? "").trim();
  const rawIdCandidates = [
    rawUserRow?.user_id,
    rawUserRow?.id,
    rawUserRow?.employee_code,
    rawUserRow?.employeeCode,
    userId,
    normalizedEmail,
  ];
  const idValueCandidates = Array.from(
    new Map(
      rawIdCandidates
        .map((value) => {
          const normalizedValue = String(value ?? "").trim();
          return normalizedValue ? [`${typeof value}:${normalizedValue}`, value] : null;
        })
        .filter(Boolean),
    ).values(),
  );

  if (idValueCandidates.length === 0) {
    return {
      error: {
        message: "Unable to resolve user identity for deletion.",
      },
    };
  }

  const idColumnCandidates = ["user_id", "id", "employee_code", "employeeCode", "email"];
  const attempts = [];

  for (const idColumnName of idColumnCandidates) {
    for (const idValue of idValueCandidates) {
      // Step 1: resolve the actual user id to nullify related orders
      let resolvedUserId = null;
      if (idColumnName === "id" || idColumnName === "user_id") {
        resolvedUserId = idValue;
      } else {
        const { data: foundRows } = await supabase
          .from("users")
          .select("id")
          .eq(idColumnName, idValue)
          .limit(1);
        resolvedUserId = Array.isArray(foundRows) && foundRows.length > 0 ? foundRows[0]?.id : null;
      }

      // Step 2: remove FK references so deletion doesn't fail
      if (resolvedUserId) {
        await supabase
          .from("orders")
          .update({ customer_id: null })
          .eq("customer_id", resolvedUserId);
      }

      // Step 3: delete the user
      const { data, error } = await supabase
        .from("users")
        .delete()
        .eq(idColumnName, idValue)
        .select("*");

      if (error) {
        if (isRowLevelSecurityError(error)) {
          return {
            error: {
              message:
                'Unable to delete user because Supabase RLS is blocking DELETE on "users". ' +
                "Please add a DELETE policy for the current role.",
            },
          };
        }

        if (!isSupabaseMissingColumnError(error, idColumnName) && !isSupabaseMissingTableError(error, "users")) {
          attempts.push(`${idColumnName}: ${error?.message ?? "Unknown error"}`);
        }
        continue;
      }

      const deletedRows = Array.isArray(data) ? data : [];
      if (deletedRows.length > 0) {
        await logUserActivity("DELETE_CATEGORY", "Inventory", `Deleted category ID: ${idValue}`);
        return {
          error: null,
        };
      }
    }
  }

  return {
    error: {
      message:
        `Unable to delete user from users table.` +
        (attempts.length > 0 ? ` ${attempts.join(" | ")}` : ""),
    },
  };
}

function normalizeOrderIdentifier(orderId) {
  const numericOrderId = Number(orderId);

  if (Number.isFinite(numericOrderId) && numericOrderId > 0) {
    return numericOrderId;
  }

  const textOrderId = String(orderId ?? "").trim();
  return textOrderId || null;
}

function extractMissingColumnName(error) {
  const message = String(error?.message ?? "");
  const quotedColumnMatch = message.match(/could not find the ['"`]([^'"`]+)['"`] column/i);

  if (quotedColumnMatch?.[1]) {
    return quotedColumnMatch[1].trim();
  }

  const relationColumnMatch = message.match(/column\s+["']?([a-zA-Z0-9_]+)["']?\s+of relation/i);
  if (relationColumnMatch?.[1]) {
    return relationColumnMatch[1].trim();
  }

  const genericColumnMatch = message.match(/column\s+["']?([a-zA-Z0-9_]+)["']?\s+does not exist/i);
  if (genericColumnMatch?.[1]) {
    return genericColumnMatch[1].trim();
  }

  return null;
}

function stripUnknownColumnFromPayload(payload, error) {
  const missingColumnName = extractMissingColumnName(error);

  if (!missingColumnName || !(missingColumnName in payload)) {
    return null;
  }

  const nextPayload = { ...payload };
  delete nextPayload[missingColumnName];
  return nextPayload;
}

function extractNotNullViolationColumnName(error) {
  const message = String(error?.message ?? "");
  const notNullMatch = message.match(/null value in column\s+["']?([a-zA-Z0-9_]+)["']?\s+of relation/i);
  return notNullMatch?.[1]?.trim() || null;
}

function stripNullNotAllowedColumnFromPayload(payload, error) {
  const columnName = extractNotNullViolationColumnName(error);

  if (!columnName || !(columnName in payload)) {
    return null;
  }

  const currentValue = payload[columnName];

  if (currentValue !== null && currentValue !== undefined) {
    return null;
  }

  const nextPayload = { ...payload };
  delete nextPayload[columnName];
  return nextPayload;
}

function sanitizeInsertPayload(payload) {
  return Object.fromEntries(
    Object.entries(payload ?? {}).filter(([, value]) => value !== null && value !== undefined),
  );
}

function isStorageBucketMissingError(error) {
  const message = String(error?.message ?? "").toLowerCase();
  return (
    message.includes("bucket not found") ||
    (message.includes("not found") && message.includes("bucket")) ||
    (message.includes("does not exist") && message.includes("bucket"))
  );
}

function fileToDataUrl(file) {
  if (typeof FileReader === "undefined") {
    return Promise.resolve("");
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      resolve(typeof reader.result === "string" ? reader.result : "");
    };

    reader.onerror = () => {
      reject(new Error("Unable to read the selected image file."));
    };

    reader.readAsDataURL(file);
  });
}

async function updateProfileImageUrlFromDataUrl(userIdValue, file) {
  let profileImageUrl = "";

  try {
    profileImageUrl = String(await fileToDataUrl(file)).trim();
  } catch (error) {
    return {
      user: null,
      error: {
        message: error?.message || "Unable to process the selected profile image.",
      },
    };
  }

  if (!profileImageUrl) {
    return {
      user: null,
      error: {
        message: "Unable to process the selected profile image.",
      },
    };
  }

  const updateResult = await updateUserProfileImageUrlWithFallback(userIdValue, profileImageUrl);
  if (updateResult.error) {
    if (isRowLevelSecurityError(updateResult.error)) {
      return {
        user: null,
        error: {
          message:
            'Supabase RLS blocked both storage upload and updating "users.profile_image_url". Update your policies for "storage.objects" and "users".',
        },
      };
    }

    return {
      user: null,
      error: {
        message: updateResult.error.message || "Unable to save profile photo URL to users table.",
      },
    };
  }

  return {
    user: updateResult.user,
    error: null,
  };
}

function normalizeFileExtension(fileName = "", mimeType = "") {
  const directExtension = String(fileName ?? "").trim().match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase();
  if (directExtension) {
    return directExtension;
  }

  const mimeToExtensionMap = {
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
    "image/svg+xml": "svg",
    "image/heic": "heic",
    "image/heif": "heif",
  };

  return mimeToExtensionMap[String(mimeType ?? "").trim().toLowerCase()] || "jpg";
}

function buildProfileImageStoragePath(userIdValue, file) {
  const sanitizedUserId = String(userIdValue ?? "").trim().replace(/[^a-zA-Z0-9_-]/g, "");
  const extension = normalizeFileExtension(file?.name, file?.type);
  return `customer-profiles/${sanitizedUserId}/${Date.now()}.${extension}`;
}

async function updateUserProfileImageUrlWithFallback(userIdValue, profileImageUrl) {
  const idColumnCandidates = ["user_id", "id"];
  const basePayload = {
    profile_image_url: profileImageUrl,
    updated_at: new Date().toISOString(),
  };
  let lastError = null;

  for (const idColumnName of idColumnCandidates) {
    let payload = sanitizeInsertPayload(basePayload);
    const maxRetries = Math.max(8, Object.keys(payload).length + 4);

    for (let retry = 0; retry < maxRetries; retry += 1) {
      const { data, error } = await supabase
        .from("users")
        .update(payload)
        .eq(idColumnName, userIdValue)
        .select("*");

      if (!error) {
        const updatedUser = Array.isArray(data) ? data[0] ?? null : null;
        if (updatedUser) {
          delete updatedUser.password;
          return {
            user: updatedUser,
            error: null,
          };
        }
        break;
      }

      lastError = error;

      if (isSupabaseMissingColumnError(error, idColumnName)) {
        break;
      }

      const nextPayload =
        stripUnknownColumnFromPayload(payload, error) ??
        stripNullNotAllowedColumnFromPayload(payload, error);

      if (nextPayload) {
        payload = sanitizeInsertPayload(nextPayload);
        continue;
      }

      return {
        user: null,
        error,
      };
    }
  }

  return {
    user: null,
    error:
      lastError ??
      {
        message: 'Unable to update "users.profile_image_url" for this account.',
      },
  };
}

function toCurrencyNumber(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  if (typeof value === "string") {
    const parsed = Number(value.replace(/[^\d.-]/g, ""));
    return Number.isFinite(parsed) ? parsed : 0;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatOrderItemsSummary(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return "No items specified";
  }

  return items
    .map((item) => {
      const title = String(item?.title ?? item?.name ?? "Item").trim() || "Item";
      const quantity = Math.max(1, Math.floor(toCurrencyNumber(item?.quantity)));
      return `${title} x${quantity}`;
    })
    .join(", ");
}

const INVALID_DESTINATION_TEXT_PATTERN = /^(?:undefined|null|nan|n\/a|na)(?:\s*,\s*(?:undefined|null|nan|n\/a|na))?$/i;

function normalizeDeliveryAddressText(value) {
  const text = String(value ?? "").trim();
  if (!text) {
    return "";
  }

  if (INVALID_DESTINATION_TEXT_PATTERN.test(text)) {
    return "";
  }

  return text;
}

function parseGeoCoordinate(value, min, max) {
  const parsed = Number(value);

  if (!Number.isFinite(parsed)) {
    return null;
  }

  if (parsed < min || parsed > max) {
    return null;
  }

  return parsed;
}

async function insertOrderWithSchemaFallback(tableName, basePayload) {
  let payload = sanitizeInsertPayload(basePayload);
  const maxRetries = Math.max(20, Object.keys(payload).length + 10);
  let lastError = null;

  for (let retry = 0; retry < maxRetries; retry += 1) {
    const { data, error } = await supabase.from(tableName).insert(payload).select();

    if (!error) {
      return {
        data: Array.isArray(data) && data.length > 0 ? data[0] : null,
        error: null,
      };
    }
    lastError = error;

    const nextPayload =
      stripUnknownColumnFromPayload(payload, error) ??
      stripNullNotAllowedColumnFromPayload(payload, error);

    if (nextPayload) {
      payload = sanitizeInsertPayload(nextPayload);
      continue;
    }

    return {
      data: null,
      error,
    };
  }

  return {
    data: null,
    error: {
      message:
        `Failed to insert order into "${tableName}" after schema fallbacks.` +
        (lastError?.message ? ` Last error: ${lastError.message}` : ""),
    },
  };
}

async function insertOrderItemWithSchemaFallback(tableName, basePayload) {
  let payload = sanitizeInsertPayload(basePayload);
  const maxRetries = Math.max(20, Object.keys(payload).length + 10);
  let lastError = null;

  for (let retry = 0; retry < maxRetries; retry += 1) {
    const { data, error } = await supabase.from(tableName).insert(payload).select();

    if (!error) {
      return {
        data: Array.isArray(data) && data.length > 0 ? data : [],
        error: null,
      };
    }
    lastError = error;

    const nextPayload =
      stripUnknownColumnFromPayload(payload, error) ??
      stripNullNotAllowedColumnFromPayload(payload, error);

    if (nextPayload) {
      payload = sanitizeInsertPayload(nextPayload);
      continue;
    }

    return {
      data: [],
      error,
    };
  }

  return {
    data: [],
    error: {
      message:
        `Failed to insert order item into "${tableName}" after schema fallbacks.` +
        (lastError?.message ? ` Last error: ${lastError.message}` : ""),
    },
  };
}

async function updateOrderWithSchemaFallback(orderId, payload, tableName = "orders") {
  const normalizedOrderId = normalizeOrderIdentifier(orderId);

  if (!normalizedOrderId) {
    return {
      success: false,
      error: {
        message: "Invalid order ID.",
      },
      data: null,
    };
  }

  const orderIdColumns = ["order_id", "id"];
  let lastError = null;

  for (const idColumn of orderIdColumns) {
    let payloadToUse = { ...payload };

    for (let retry = 0; retry < 20; retry += 1) {
      const { data, error } = await supabase
        .from(tableName)
        .update(payloadToUse)
        .eq(idColumn, normalizedOrderId)
        .select();

      if (!error) {
        if (Array.isArray(data) && data.length > 0) {
          return {
            success: true,
            error: null,
            data: data[0],
          };
        }

        break;
      }

      if (isSupabaseMissingColumnError(error, idColumn)) {
        break;
      }
      if (isSupabaseInvalidInputSyntaxError(error)) {
        break;
      }

      const strippedPayload = stripUnknownColumnFromPayload(payloadToUse, error);

      if (strippedPayload) {
        payloadToUse = strippedPayload;
        continue;
      }

      lastError = error;
      break;
    }
  }

  return {
    success: false,
    error: {
      message: lastError?.message ?? "Unable to update order.",
    },
    data: null,
  };
}

const INVENTORY_STOCK_STATUS_LOW_STOCK_LIMIT = 20;
const CATEGORY_ALIAS_IGNORED_WORDS = new Set([
  "production",
  "ingredient",
  "ingredients",
  "inventory",
  "stock",
  "stocks",
  "item",
  "items",
  "product",
  "products",
  "raw",
  "material",
  "materials",
  "unit",
  "units",
  "supply",
  "supplies",
]);
const PRODUCTION_CATEGORY_OVERRIDES = [
  {
    menuToken: "burger",
    productionCategoryAliases: ["burger", "burgers", "burger production", "burgers production"],
  },
  {
    menuToken: "pizza",
    productionCategoryAliases: ["pizza", "pezza", "pizza production", "pezza production"],
  },
  {
    menuToken: "pezza",
    productionCategoryAliases: ["pizza", "pezza", "pizza production", "pezza production"],
  },
  {
    menuToken: "tempura",
    productionCategoryAliases: [
      "street foods",
      "street food",
      "street foods production",
      "street food production",
      "streetfoods",
    ],
  },
  {
    menuToken: "fries",
    productionCategoryAliases: ["fries", "french fries", "fries production", "french fries production"],
  },
  {
    menuToken: "street food",
    productionCategoryAliases: [
      "street foods",
      "street food",
      "street foods production",
      "street food production",
      "streetfoods",
    ],
  },
  {
    menuToken: "street foods",
    productionCategoryAliases: [
      "street foods",
      "street food",
      "street foods production",
      "street food production",
      "streetfoods",
    ],
  },
  {
    menuToken: "drink",
    productionCategoryAliases: [
      "drink",
      "drinks",
      "beverage",
      "beverages",
      "drinks production",
      "beverages production",
      "drinks station",
    ],
  },
  {
    menuToken: "drinks",
    productionCategoryAliases: [
      "drink",
      "drinks",
      "beverage",
      "beverages",
      "drinks production",
      "beverages production",
      "drinks station",
    ],
  },
  {
    menuToken: "beverage",
    productionCategoryAliases: [
      "drink",
      "drinks",
      "beverage",
      "beverages",
      "drinks production",
      "beverages production",
      "drinks station",
    ],
  },
  {
    menuToken: "beverages",
    productionCategoryAliases: [
      "drink",
      "drinks",
      "beverage",
      "beverages",
      "drinks production",
      "beverages production",
      "drinks station",
    ],
  },
];

function readFirstNonEmptyText(...values) {
  return values.find((value) => typeof value === "string" && value.trim().length > 0)?.trim() || "";
}

function normalizeInventoryIdentifierValue(value) {
  const textCandidate = String(value ?? "").trim();
  return textCandidate || null;
}

function normalizeCategoryAliasLabel(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function normalizeCategoryAliasToken(token) {
  const normalizedToken = String(token ?? "").trim().toLowerCase();

  if (normalizedToken.length > 3 && normalizedToken.endsWith("s")) {
    return normalizedToken.slice(0, -1);
  }

  return normalizedToken;
}

function normalizeNameForCategoryMatch(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function buildCategoryAliasSet(value) {
  const normalizedLabel = normalizeCategoryAliasLabel(value);
  if (!normalizedLabel) {
    return new Set();
  }

  const rawTokens = normalizedLabel.split(" ").filter(Boolean);
  const singularTokens = rawTokens.map((token) => normalizeCategoryAliasToken(token)).filter(Boolean);
  const meaningfulTokens = singularTokens.filter((token) => !CATEGORY_ALIAS_IGNORED_WORDS.has(token));
  const aliasSet = new Set([normalizedLabel]);

  if (singularTokens.length > 0) {
    aliasSet.add(singularTokens.join(" "));
  }

  if (meaningfulTokens.length > 0) {
    aliasSet.add(meaningfulTokens.join(" "));
    if (meaningfulTokens.length === 1) {
      aliasSet.add(meaningfulTokens[0]);
    }
  }

  return aliasSet;
}

function resolveOrderItemProductionAliasSet(categoryLabel, orderItemTitle) {
  const aliasSet = buildCategoryAliasSet(categoryLabel);
  const normalizedTitle = normalizeNameForCategoryMatch(orderItemTitle);

  PRODUCTION_CATEGORY_OVERRIDES.forEach((overrideEntry) => {
    const normalizedMenuToken = normalizeNameForCategoryMatch(overrideEntry?.menuToken);
    if (!normalizedTitle || !normalizedMenuToken || !normalizedTitle.includes(normalizedMenuToken)) {
      return;
    }

    (Array.isArray(overrideEntry?.productionCategoryAliases) ? overrideEntry.productionCategoryAliases : []).forEach(
      (categoryAlias) => {
        buildCategoryAliasSet(categoryAlias).forEach((alias) => aliasSet.add(alias));
      },
    );
  });

  return aliasSet;
}

function resolveMenuRowIdentifier(row) {
  const candidates = [row?.menu_id, row?.id, row?.menuId, row?.item_id, row?.product_id];
  for (const candidate of candidates) {
    const normalized = normalizeInventoryIdentifierValue(candidate);
    if (normalized) {
      return normalized;
    }
  }
  return null;
}

function resolveMenuRowCategoryId(row) {
  const candidates = [
    row?.category_id,
    row?.categoryId,
    row?.categories_id,
    row?.Category?.category_id,
    row?.Category?.id,
    row?.category?.category_id,
    row?.category?.id,
    row?.categories?.category_id,
    row?.categories?.id,
    row?.product_category?.category_id,
    row?.product_category?.id,
  ];
  for (const candidate of candidates) {
    const numericValue = Number(candidate);
    if (Number.isFinite(numericValue) && numericValue > 0) {
      return Math.floor(numericValue);
    }
  }
  return null;
}

function resolveMenuRowCategoryLabel(row, categoryLabelById = new Map()) {
  const resolvedCategoryId = resolveMenuRowCategoryId(row);
  const categoryLabelFromId =
    resolvedCategoryId !== null && categoryLabelById.has(resolvedCategoryId)
      ? String(categoryLabelById.get(resolvedCategoryId))
      : "";

  return (
    readFirstNonEmptyText(
      row?.category_name,
      row?.category,
      row?.category?.name,
      row?.categories?.name,
      row?.Category?.category_name,
      row?.category?.category_name,
      row?.categories?.category_name,
      row?.product_category?.name,
      categoryLabelFromId,
    ) || ""
  );
}

function resolveInventoryRowStockValue(row) {
  const stockCandidates = [
    row?.current_stock_production,
    row?.current_stock,
    row?.stock,
    row?.quantity,
    row?.stock_in,
    row?.available_stock,
    row?.stocks,
  ]
    .map((value) => Number(value))
    .filter((value) => Number.isFinite(value))
    .map((value) => Math.max(0, Math.floor(value)));

  if (stockCandidates.length === 0) {
    return 0;
  }

  return Math.max(...stockCandidates);
}

function resolveInventoryRowCategoryLabel(row) {
  return (
    readFirstNonEmptyText(
      row?.item_category,
      row?.product_category,
      row?.category_name,
      row?.category,
      row?.Category?.name,
      row?.category?.name,
      row?.categories?.name,
      row?.Category?.category_name,
      row?.category?.category_name,
      row?.categories?.category_name,
    ) || ""
  );
}

function resolveInventoryRowName(row) {
  return (
    readFirstNonEmptyText(
      row?.item_name,
      row?.name,
      row?.product_name,
      row?.menu_name,
      row?.title,
      row?.label,
    ) || ""
  );
}

function buildInventoryRowIdentifierEntries(row) {
  const identifierColumns = ["id", "inventory_id", "inventoryId", "item_id", "product_id", "menu_id", "sku", "code"];
  const entries = [];

  for (const columnName of identifierColumns) {
    if (!Object.prototype.hasOwnProperty.call(row ?? {}, columnName)) {
      continue;
    }
    const rawValue = row?.[columnName];
    if (rawValue === null || rawValue === undefined) {
      continue;
    }
    const textValue = String(rawValue).trim();
    if (!textValue) {
      continue;
    }
    entries.push({
      columnName,
      value: rawValue,
      normalizedValue: textValue.toLowerCase(),
    });
  }

  return entries;
}

function deriveInventoryStockStatus(stockValue) {
  const safeStock = Math.max(0, Math.floor(Number(stockValue) || 0));
  if (safeStock <= 0) {
    return "Out of Stock";
  }
  if (safeStock <= INVENTORY_STOCK_STATUS_LOW_STOCK_LIMIT) {
    return "Low Stock";
  }
  return "In Stock";
}

async function updateInventoryStockAcrossTables(row, nextStock, operationLabel = "adjust") {
  const statusValue = deriveInventoryStockStatus(nextStock);
  const nowIso = new Date().toISOString();
  const normalizedOperationLabel = String(operationLabel ?? "adjust").trim() || "adjust";
  const payloadCandidates = [
    {
      current_stock: nextStock,
      current_stock_production: nextStock,
      stock: nextStock,
      quantity: nextStock,
      available_stock: nextStock,
      status: statusValue,
      updated_at: nowIso,
    },
    {
      current_stock: nextStock,
      status: statusValue,
      updated_at: nowIso,
    },
    {
      quantity: nextStock,
      status: statusValue,
      updated_at: nowIso,
    },
    {
      stock: nextStock,
      status: statusValue,
      updated_at: nowIso,
    },
  ];
  const tableCandidates = Array.from(
    new Set(["inventory_items", ...inventoryTableCandidates].filter(Boolean)),
  );
  const identifierEntries = buildInventoryRowIdentifierEntries(row);
  const attempts = [];

  for (const tableName of tableCandidates) {
    for (const identifierEntry of identifierEntries) {
      for (const payloadCandidate of payloadCandidates) {
        const { data, error } = await updateInventoryItemWithSchemaFallback(
          tableName,
          identifierEntry.columnName,
          identifierEntry.value,
          payloadCandidate,
        );

        if (!error) {
          const updatedRows = Array.isArray(data) ? data : [];
          if (updatedRows.length > 0) {
            return {
              success: true,
              stockEntry: updatedRows[0],
              error: null,
            };
          }
          continue;
        }

        if (isRowLevelSecurityError(error)) {
          return {
            success: false,
            stockEntry: null,
            error: {
              message:
                `Unable to auto-${normalizedOperationLabel} inventory because Row Level Security is blocking UPDATE on "${tableName}". ` +
                "Please add an UPDATE policy for the current role.",
            },
          };
        }

        if (
          !isSupabaseMissingTableError(error, tableName) &&
          !isSupabaseMissingColumnError(error, identifierEntry.columnName)
        ) {
          attempts.push(`${tableName}.${identifierEntry.columnName}: ${error?.message ?? "Unknown error"}`);
        }
      }
    }
  }

  return {
    success: false,
    stockEntry: null,
    error: {
      message:
        `Unable to auto-${normalizedOperationLabel} inventory stock for one or more ordered items.` +
        (attempts.length > 0 ? ` ${attempts.join(" | ")}` : ""),
    },
  };
}

function normalizeInventoryAdjustmentOrderItems(rawItems = []) {
  if (!Array.isArray(rawItems)) {
    return [];
  }

  return rawItems
    .map((item) => ({
      menuId: normalizeOrderIdentifier(
        item?.menuId ?? item?.menu_id ?? item?.id ?? item?.item_id ?? item?.product_id,
      ),
      title: String(
        item?.title ?? item?.name ?? item?.item_name ?? item?.menu_name ?? item?.product_name ?? "",
      ).trim(),
      quantity: Math.max(1, Math.floor(toCurrencyNumber(item?.quantity ?? item?.qty ?? item?.count ?? 1))),
    }))
    .filter((item) => item.title);
}

function parseInventoryAdjustmentItemsFromSummary(rawSummaryValue) {
  const normalizedSummary = String(rawSummaryValue ?? "").trim();
  if (!normalizedSummary) {
    return [];
  }

  return normalizedSummary
    .split(",")
    .map((segment) => segment.trim())
    .filter(Boolean)
    .map((segment) => {
      const quantityMatch = segment.match(/^(.*)\sx(\d+)$/i);
      if (quantityMatch) {
        return {
          menuId: null,
          title: String(quantityMatch[1] ?? "").trim(),
          quantity: Math.max(1, Math.floor(toCurrencyNumber(quantityMatch[2]))),
        };
      }
      return {
        menuId: null,
        title: segment,
        quantity: 1,
      };
    })
    .filter((item) => item.title);
}

function extractOrderItemsForInventoryAdjustment(orderRow) {
  if (!orderRow || typeof orderRow !== "object") {
    return [];
  }

  const parsedJsonItems = [];
  const jsonFieldCandidates = [
    orderRow?.order_items_json,
    orderRow?.items_json,
    orderRow?.line_items_json,
    orderRow?.menu_items_json,
  ];

  jsonFieldCandidates.forEach((candidate) => {
    if (Array.isArray(candidate)) {
      parsedJsonItems.push(...candidate);
      return;
    }
    if (typeof candidate !== "string") {
      return;
    }
    const normalizedCandidate = candidate.trim();
    if (!normalizedCandidate) {
      return;
    }
    try {
      const parsedValue = JSON.parse(normalizedCandidate);
      if (Array.isArray(parsedValue)) {
        parsedJsonItems.push(...parsedValue);
      }
    } catch {
      // Ignore invalid JSON and keep trying remaining candidates.
    }
  });

  const normalizedJsonItems = normalizeInventoryAdjustmentOrderItems(parsedJsonItems);
  if (normalizedJsonItems.length > 0) {
    return normalizedJsonItems;
  }

  const summaryFieldCandidates = [orderRow?.order_items, orderRow?.items, orderRow?.menu_names];
  for (const summaryFieldValue of summaryFieldCandidates) {
    const parsedSummaryItems = parseInventoryAdjustmentItemsFromSummary(summaryFieldValue);
    if (parsedSummaryItems.length > 0) {
      return parsedSummaryItems;
    }
  }

  return [];
}

async function autoAdjustInventoryForCustomerOrder(orderItems = [], options = {}) {
  if (!Array.isArray(orderItems) || orderItems.length === 0) {
    return {
      success: true,
      warnings: [],
      error: null,
    };
  }
  const normalizedMode = String(options?.mode ?? "deduct").trim().toLowerCase();
  const shouldRestock = normalizedMode === "restock";
  const operationLabel = shouldRestock ? "restock" : "deduct";

  const [menuResult, categoriesResult, inventoryResult] = await Promise.all([
    fetchMenuItemsFromSupabaseFallback(),
    fetchMenuCategoriesFromSupabaseFallback(),
    fetchInventoryItems({ preferredTableName: "inventory_items", fallbackToMenu: false }),
  ]);

  const menuRows = Array.isArray(menuResult?.items) ? menuResult.items : [];
  const categoryRows = Array.isArray(categoriesResult?.categories) ? categoriesResult.categories : [];
  const inventoryRows = Array.isArray(inventoryResult?.items) ? inventoryResult.items : [];

  if (inventoryRows.length === 0) {
    return {
      success: true,
      warnings: [`No inventory rows found in inventory_items; skipping auto-${operationLabel}.`],
      error: null,
    };
  }

  const categoryLabelById = new Map();
  categoryRows.forEach((categoryRow) => {
    const idValue = Number(categoryRow?.id ?? categoryRow?.category_id);
    const labelValue = readFirstNonEmptyText(
      categoryRow?.label,
      categoryRow?.name,
      categoryRow?.category_name,
    );
    if (Number.isFinite(idValue) && idValue > 0 && labelValue) {
      categoryLabelById.set(Math.floor(idValue), labelValue);
    }
  });

  const menuRowsById = new Map();
  menuRows.forEach((menuRow) => {
    const normalizedMenuId = resolveMenuRowIdentifier(menuRow);
    if (!normalizedMenuId) {
      return;
    }
    menuRowsById.set(normalizedMenuId, menuRow);
  });

  const inventoryEntries = inventoryRows.map((inventoryRow) => {
    const categoryAliases = buildCategoryAliasSet(resolveInventoryRowCategoryLabel(inventoryRow));
    return {
      row: inventoryRow,
      stock: resolveInventoryRowStockValue(inventoryRow),
      normalizedName: resolveInventoryRowName(inventoryRow).toLowerCase(),
      identifierEntries: buildInventoryRowIdentifierEntries(inventoryRow),
      categoryAliases,
    };
  });

  const warnings = [];

  for (const orderItem of orderItems) {
    const normalizedTitle = String(orderItem?.title ?? "").trim();
    const normalizedTitleLower = normalizedTitle.toLowerCase();
    const normalizedMenuId = normalizeInventoryIdentifierValue(orderItem?.menuId);
    const quantity = Math.max(1, Math.floor(toCurrencyNumber(orderItem?.quantity)));

    const menuRow = normalizedMenuId ? menuRowsById.get(normalizedMenuId) : null;
    const resolvedCategoryLabel = menuRow
      ? resolveMenuRowCategoryLabel(menuRow, categoryLabelById)
      : "";
    const orderItemAliases = resolveOrderItemProductionAliasSet(resolvedCategoryLabel, normalizedTitle);
    const exactMenuMatches = inventoryEntries.filter((entry) => {
      if (!normalizedMenuId) {
        return false;
      }
      return entry.identifierEntries.some((identifierEntry) => identifierEntry.normalizedValue === normalizedMenuId.toLowerCase());
    });
    const exactNameMatches = inventoryEntries.filter(
      (entry) => normalizedTitleLower && entry.normalizedName && entry.normalizedName === normalizedTitleLower,
    );
    const categoryMatches = inventoryEntries.filter((entry) => {
      if (orderItemAliases.size === 0 || entry.categoryAliases.size === 0) {
        return false;
      }
      return Array.from(orderItemAliases).some((alias) => entry.categoryAliases.has(alias));
    });

    const matchPool =
      exactMenuMatches.length > 0
        ? exactMenuMatches
        : exactNameMatches.length > 0
          ? exactNameMatches
          : categoryMatches;

    if (matchPool.length === 0) {
      warnings.push(`No inventory match found for "${normalizedTitle}".`);
      continue;
    }

    const selectedEntry = [...matchPool].sort((a, b) => b.stock - a.stock)[0];
    const nextStock = shouldRestock
      ? Math.max(0, selectedEntry.stock + quantity)
      : Math.max(0, selectedEntry.stock - quantity);
    const updateResult = await updateInventoryStockAcrossTables(selectedEntry.row, nextStock, operationLabel);

    if (!updateResult.success) {
      warnings.push(
        updateResult.error?.message || `Unable to auto-${operationLabel} inventory for "${normalizedTitle}".`,
      );
      continue;
    }

    // Keep in-memory stock synchronized so multiple order lines mapped to the same
    // inventory row deduct cumulatively within this single order placement.
    selectedEntry.stock = nextStock;
  }

  return {
    success: true,
    warnings,
    error: null,
  };
}

async function autoDeductInventoryForCustomerOrder(orderItems = []) {
  return autoAdjustInventoryForCustomerOrder(orderItems, { mode: "deduct" });
}

async function autoRestockInventoryForCustomerOrder(orderItems = []) {
  return autoAdjustInventoryForCustomerOrder(orderItems, { mode: "restock" });
}

export async function placeCustomerOrder({
  customerUserId,
  customerName,
  customerEmail,
  deliveryAddress,
  liveLocation = null,
  paymentMethod = "cash_on_delivery",
  items = [],
  orderNotes = "",
  subtotal = 0,
  deliveryFee = 20,
  serviceFee = 0,
  totalAmount = 0,
} = {}) {
  if (!supabase) {
    return {
      order: null,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedItems = Array.isArray(items)
    ? items
        .map((item) => ({
          menuId: (() => {
            const rawValue = item?.menuId ?? item?.menu_id ?? item?.product_id ?? item?.item_id;
            const numericValue = Number(rawValue);
            return Number.isFinite(numericValue) && numericValue > 0 ? numericValue : null;
          })(),
          title: String(item?.title ?? item?.name ?? "").trim(),
          quantity: Math.max(1, Math.floor(toCurrencyNumber(item?.quantity))),
          price: toCurrencyNumber(item?.price),
          notes: String(item?.notes ?? "").trim(),
        }))
        .filter((item) => item.title)
    : [];

  if (normalizedItems.length === 0) {
    return {
      order: null,
      error: {
        message: "Your cart is empty. Add at least one item before placing the order.",
      },
    };
  }

  const liveLatitude = parseGeoCoordinate(liveLocation?.latitude, -90, 90);
  const liveLongitude = parseGeoCoordinate(liveLocation?.longitude, -180, 180);
  const hasLiveCoordinates = liveLatitude !== null && liveLongitude !== null;
  const liveLocationText = hasLiveCoordinates
    ? `${liveLatitude.toFixed(6)},${liveLongitude.toFixed(6)}`
    : null;
  const normalizedDeliveryAddress = normalizeDeliveryAddressText(deliveryAddress);
  if (!normalizedDeliveryAddress) {
    return {
      order: null,
      error: {
        message: "Delivery address is required.",
      },
    };
  }
  if (!hasLiveCoordinates) {
    return {
      order: null,
      error: {
        message: "Live location is required. Please share your live location before placing the order.",
      },
    };
  }
  const normalizedPaymentMethodKey = String(paymentMethod ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  const paymentMethodLookup = {
    cash_on_delivery: "cash_on_delivery",
    cod: "cash_on_delivery",
    cash: "cash_on_delivery",
    apple_pay: "apple_pay",
    applepay: "apple_pay",
    card: "card",
    credit_card: "card",
  };
  const normalizedPaymentMethod = paymentMethodLookup[normalizedPaymentMethodKey] ?? "cash_on_delivery";

  const computedSubtotal = toCurrencyNumber(subtotal);
  const computedDeliveryFee = toCurrencyNumber(deliveryFee);
  const computedServiceFee = toCurrencyNumber(serviceFee);
  const computedTotal =
    toCurrencyNumber(totalAmount) || computedSubtotal + computedDeliveryFee + computedServiceFee;
  const nowIso = new Date().toISOString();
  const itemsSummary = formatOrderItemsSummary(normalizedItems);
  const itemsJson = JSON.stringify(normalizedItems);
  const menuIds = normalizedItems
    .map((item) => item?.menuId)
    .filter((value) => Number.isFinite(value) && value > 0);
  const menuNames = normalizedItems
    .map((item) => String(item?.title ?? item?.name ?? "").trim())
    .filter(Boolean);
  const menuNamesWithQuantity = normalizedItems
    .map((item) => {
      const quantity = Math.max(1, Math.floor(toCurrencyNumber(item?.quantity)));
      return `${item.title} x${quantity}`;
    })
    .filter(Boolean);
  const totalItemsCount = normalizedItems.reduce(
    (sum, item) => sum + Math.max(1, Math.floor(toCurrencyNumber(item?.quantity))),
    0,
  );
  const firstMenuId = menuIds.length > 0 ? menuIds[0] : null;
  const menuIdsCsv = menuIds.map((value) => String(value)).join(",");
  const firstMenuName = menuNames.length > 0 ? menuNames[0] : null;
  const menuNamesCsv = menuNamesWithQuantity.join(", ") || menuNames.join(", ");
  const normalizedMenuNameValue = menuNamesCsv || firstMenuName;
  const normalizedOrderNotes =
    String(orderNotes ?? "").trim() ||
    menuNamesCsv ||
    itemsSummary ||
    null;
  const localAreaTokens = buildLocalAreaTokens(normalizedDeliveryAddress);
  const localAreaKey = localAreaTokens.slice(0, 5).join("_") || null;
  const localAreaText = localAreaTokens.join(" ") || normalizeDeliveryAddressText(normalizedDeliveryAddress) || null;
  const normalizedCustomerName = String(customerName ?? "").trim() || "Customer";
  const normalizedCustomerEmail = String(customerEmail ?? "").trim() || null;
  const normalizedCustomerId = normalizeOrderIdentifier(customerUserId);
  const normalizedOrderType = "Delivery";
  const orderReference = `ABC-${Date.now().toString().slice(-6)}`;
  const liveAccuracy = Number(liveLocation?.accuracy);
  const normalizedLiveAccuracy =
    Number.isFinite(liveAccuracy) && liveAccuracy > 0 ? Number(liveAccuracy.toFixed(1)) : null;
  const liveCapturedAtTimestamp = new Date(liveLocation?.capturedAt ?? "").getTime();
  const normalizedLiveCapturedAt = hasLiveCoordinates
    ? Number.isFinite(liveCapturedAtTimestamp)
      ? new Date(liveCapturedAtTimestamp).toISOString()
      : nowIso
    : null;
  const liveLocationPayload = {
    live_pin: liveLocationText,
    address: normalizedDeliveryAddress,
    customer_address: normalizedDeliveryAddress,
    destination_address: normalizedDeliveryAddress,
    full_address: normalizedDeliveryAddress,
    shipping_address: normalizedDeliveryAddress,
    dropoff_address: normalizedDeliveryAddress,
    location: normalizedDeliveryAddress,
    current_location: liveLocationText,
    delivery_lat: liveLatitude,
    delivery_lng: liveLongitude,
    delivery_latitude: liveLatitude,
    delivery_longitude: liveLongitude,
    customer_lat: liveLatitude,
    customer_lng: liveLongitude,
    customer_latitude: liveLatitude,
    customer_longitude: liveLongitude,
    dropoff_lat: liveLatitude,
    dropoff_lng: liveLongitude,
    dropoff_latitude: liveLatitude,
    dropoff_longitude: liveLongitude,
    lat: liveLatitude,
    lng: liveLongitude,
    latitude: liveLatitude,
    longitude: liveLongitude,
    location_accuracy_meters: normalizedLiveAccuracy,
    customer_location_accuracy: normalizedLiveAccuracy,
    location_captured_at: normalizedLiveCapturedAt,
    delivery_location_captured_at: normalizedLiveCapturedAt,
    customer_location_shared: hasLiveCoordinates,
    is_live_location_shared: hasLiveCoordinates,
  };
  const payloadCandidates = [
    {
      customer_id: normalizedCustomerId,
      user_id: normalizedCustomerId,
      customer_name: normalizedCustomerName,
      customer_email: normalizedCustomerEmail,
      delivery_address: normalizedDeliveryAddress,
      order_address: normalizedDeliveryAddress,
      local_area: localAreaText,
      delivery_area: localAreaText,
      area_key: localAreaKey,
      local_area_key: localAreaKey,
      delivery_area_key: localAreaKey,
      ...liveLocationPayload,
      items: itemsSummary,
      order_items: itemsSummary,
      items_json: itemsJson,
      order_items_json: itemsJson,
      line_items_json: itemsJson,
      menu_items_json: itemsJson,
      menu_id: firstMenuId,
      menu_ids: menuIdsCsv || null,
      menu_name: normalizedMenuNameValue,
      menu_names: menuNamesCsv || null,
      order_notes: normalizedOrderNotes,
      notes: normalizedOrderNotes,
      customer_notes: normalizedOrderNotes,
      item_id: firstMenuId,
      item_ids: menuIdsCsv || null,
      item_name: normalizedMenuNameValue,
      item_names: menuNamesCsv || null,
      item_count: totalItemsCount,
      items_count: totalItemsCount,
      total_items: totalItemsCount,
      total_quantity: totalItemsCount,
      subtotal_amount: Number(computedSubtotal.toFixed(2)),
      delivery_fee: Number(computedDeliveryFee.toFixed(2)),
      shipping_fee: Number(computedDeliveryFee.toFixed(2)),
      service_fee: Number(computedServiceFee.toFixed(2)),
      total_amount: Number(computedTotal.toFixed(2)),
      amount: Number(computedTotal.toFixed(2)),
      payment_status: "pending",
      payment_method: normalizedPaymentMethod,
      status: "pending",
      order_status: "pending",
      rider_status: "waiting_assignment",
      order_type: normalizedOrderType,
      service_type: normalizedOrderType,
      fulfillment_type: normalizedOrderType,
      channel: "Online Delivery",
      source: "customer_app",
      priority: "Standard Delivery",
      order_id_custom: orderReference,
      order_date: nowIso,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      user_id: normalizedCustomerId,
      customer_name: normalizedCustomerName,
      delivery_address: normalizedDeliveryAddress,
      order_address: normalizedDeliveryAddress,
      local_area: localAreaText,
      delivery_area: localAreaText,
      area_key: localAreaKey,
      local_area_key: localAreaKey,
      delivery_area_key: localAreaKey,
      ...liveLocationPayload,
      order_items: itemsSummary,
      order_items_json: itemsJson,
      menu_id: firstMenuId,
      menu_ids: menuIdsCsv || null,
      menu_name: normalizedMenuNameValue,
      menu_names: menuNamesCsv || null,
      order_notes: normalizedOrderNotes,
      notes: normalizedOrderNotes,
      customer_notes: normalizedOrderNotes,
      item_id: firstMenuId,
      item_ids: menuIdsCsv || null,
      item_name: normalizedMenuNameValue,
      item_names: menuNamesCsv || null,
      item_count: totalItemsCount,
      items_count: totalItemsCount,
      total_items: totalItemsCount,
      total_quantity: totalItemsCount,
      subtotal_amount: Number(computedSubtotal.toFixed(2)),
      delivery_fee: Number(computedDeliveryFee.toFixed(2)),
      shipping_fee: Number(computedDeliveryFee.toFixed(2)),
      service_fee: Number(computedServiceFee.toFixed(2)),
      payment_method: normalizedPaymentMethod,
      payment_status: "pending",
      total_amount: Number(computedTotal.toFixed(2)),
      amount: Number(computedTotal.toFixed(2)),
      status: "pending",
      order_status: "pending",
      rider_status: "waiting_assignment",
      order_type: normalizedOrderType,
      service_type: normalizedOrderType,
      fulfillment_type: normalizedOrderType,
      channel: "Online Delivery",
      source: "customer_app",
      order_date: nowIso,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      delivery_address: normalizedDeliveryAddress,
      order_address: normalizedDeliveryAddress,
      local_area: localAreaText,
      delivery_area: localAreaText,
      area_key: localAreaKey,
      local_area_key: localAreaKey,
      delivery_area_key: localAreaKey,
      ...liveLocationPayload,
      items: itemsSummary,
      order_items: itemsSummary,
      items_json: itemsJson,
      order_items_json: itemsJson,
      menu_id: firstMenuId,
      menu_ids: menuIdsCsv || null,
      menu_name: normalizedMenuNameValue,
      menu_names: menuNamesCsv || null,
      order_notes: normalizedOrderNotes,
      notes: normalizedOrderNotes,
      customer_notes: normalizedOrderNotes,
      item_id: firstMenuId,
      item_ids: menuIdsCsv || null,
      item_name: normalizedMenuNameValue,
      item_names: menuNamesCsv || null,
      item_count: totalItemsCount,
      items_count: totalItemsCount,
      total_items: totalItemsCount,
      total_quantity: totalItemsCount,
      subtotal_amount: Number(computedSubtotal.toFixed(2)),
      delivery_fee: Number(computedDeliveryFee.toFixed(2)),
      shipping_fee: Number(computedDeliveryFee.toFixed(2)),
      service_fee: Number(computedServiceFee.toFixed(2)),
      payment_method: normalizedPaymentMethod,
      payment_status: "pending",
      total_amount: Number(computedTotal.toFixed(2)),
      amount: Number(computedTotal.toFixed(2)),
      status: "pending",
      order_status: "pending",
      rider_status: "waiting_assignment",
      order_type: normalizedOrderType,
      service_type: normalizedOrderType,
      fulfillment_type: normalizedOrderType,
      channel: "Online Delivery",
      source: "customer_app",
      order_date: nowIso,
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const writeOrderTableCandidates = orderTableCandidates.includes("orders") ? ["orders"] : orderTableCandidates;
  const attempts = [];

  for (const tableName of writeOrderTableCandidates) {
    for (const payload of payloadCandidates) {
      const { data, error } = await insertOrderWithSchemaFallback(tableName, payload);

      if (!error && data) {
        const deductionResult = await autoDeductInventoryForCustomerOrder(normalizedItems);
        const warningMessage =
          Array.isArray(deductionResult?.warnings) && deductionResult.warnings.length > 0
            ? deductionResult.warnings.join(" ")
            : null;

        return {
          order: data,
          error: null,
          warning: warningMessage,
        };
      }

      if (error) {
        if (isRowLevelSecurityError(error)) {
          return {
            order: null,
            error: {
              message:
                `Unable to place order because Row Level Security is blocking INSERT on "${tableName}". ` +
                "Please add an INSERT policy for the current role.",
            },
          };
        }

        attempts.push({
          tableName,
          message: error?.message ?? "Unknown error",
        });
      }
    }
  }

  const attemptSummary = attempts
    .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
    .join(" | ");

  return {
    order: null,
    error: {
      message:
        `Unable to place order. Tried table names ${writeOrderTableCandidates.join(", ")}.` +
        (attemptSummary ? ` ${attemptSummary}` : ""),
    },
  };
}

function getOrderIdentifierCandidates(orderRow) {
  const rawCandidates = [
    orderRow?.order_id,
    orderRow?.id,
    orderRow?.orderId,
    orderRow?.orders_id,
    orderRow?.id_order,
  ];
  const deduped = new Map();

  for (const value of rawCandidates) {
    const normalized = normalizeOrderIdentifier(value);
    if (normalized === null || normalized === undefined || String(normalized).trim() === "") {
      continue;
    }

    const key = String(normalized);
    if (!deduped.has(key)) {
      deduped.set(key, normalized);
    }
  }

  return Array.from(deduped.values());
}

function buildPosOrderItemPayloadCandidates({
  orderId,
  orderReference,
  menuId,
  itemName,
  quantity,
  unitPrice,
  lineTotal,
  cashierId,
  cashierName,
  serviceType,
  paymentMethod,
  paymentStatus,
  orderStatus,
  nowIso,
}) {
  const fullPayload = {
    order_id: orderId,
    orders_id: orderId,
    id_order: orderId,
    orderId: orderId,
    order: orderId,
    order_id_custom: orderReference,
    order_reference: orderReference,
    reference: orderReference,
    customer_name: "Walk-in Customer",
    cashier_id: cashierId,
    user_id: cashierId,
    cashier_name: cashierName,
    channel: "POS",
    source: "cashier_pos",
    menu_id: menuId,
    item_id: menuId,
    product_id: menuId,
    menu_name: itemName,
    item_name: itemName,
    product_name: itemName,
    name: itemName,
    quantity,
    qty: quantity,
    item_qty: quantity,
    count: quantity,
    unit_price: unitPrice,
    price: unitPrice,
    item_price: unitPrice,
    selling_price: unitPrice,
    line_total: lineTotal,
    total_amount: lineTotal,
    subtotal_amount: lineTotal,
    subtotal: lineTotal,
    amount: lineTotal,
    total: lineTotal,
    item_total: lineTotal,
    extended_price: lineTotal,
    payment_method: paymentMethod,
    payment_status: paymentStatus,
    order_type: serviceType,
    service_type: serviceType,
    fulfillment_type: serviceType,
    status: orderStatus,
    order_status: orderStatus,
    order_date: nowIso,
    created_at: nowIso,
    updated_at: nowIso,
  };

  return [
    fullPayload,
    {
      order_id: orderId,
      menu_id: menuId,
      item_name: itemName,
      quantity,
      unit_price: unitPrice,
      line_total: lineTotal,
      payment_method: paymentMethod,
      created_at: nowIso,
    },
    {
      orders_id: orderId,
      menu_id: menuId,
      item_name: itemName,
      qty: quantity,
      price: unitPrice,
      total_amount: lineTotal,
      payment_method: paymentMethod,
      created_at: nowIso,
    },
    {
      id_order: orderId,
      item_id: menuId,
      item_name: itemName,
      item_qty: quantity,
      item_price: unitPrice,
      subtotal: lineTotal,
      payment_method: paymentMethod,
      created_at: nowIso,
    },
  ];
}

async function insertCashierPosOrderItems({
  orderRow,
  orderReference,
  items,
  cashierId,
  cashierName,
  serviceType,
  paymentMethod,
  paymentStatus,
  orderStatus,
  nowIso,
} = {}) {
  const normalizedItems = Array.isArray(items) ? items : [];

  if (normalizedItems.length === 0) {
    return {
      success: true,
      error: null,
      rowsInserted: 0,
    };
  }

  const orderIdentifierCandidates = getOrderIdentifierCandidates(orderRow);

  if (orderIdentifierCandidates.length === 0) {
    return {
      success: false,
      error: {
        message: "POS order was saved, but no order ID was returned to link order_item rows.",
      },
      rowsInserted: 0,
    };
  }

  const primaryOrderId = orderIdentifierCandidates[0];
  const normalizedOrderReference =
    String(
      orderRow?.order_id_custom ??
        orderRow?.order_reference ??
        orderRow?.order_number ??
        orderRow?.order_no ??
        orderRow?.reference ??
        orderReference ??
        "",
    ).trim() || null;

  const attempts = [];

  for (const tableName of orderItemTableCandidates) {
    let rowsInserted = 0;
    let tableFailed = false;

    for (const item of normalizedItems) {
      const normalizedQuantity = Math.max(1, Math.floor(toCurrencyNumber(item?.quantity)));
      const normalizedUnitPrice = Number(toCurrencyNumber(item?.price).toFixed(2));
      const normalizedLineTotal = Number((normalizedUnitPrice * normalizedQuantity).toFixed(2));
      const normalizedMenuId = normalizeOrderIdentifier(item?.menuId ?? item?.menu_id ?? item?.id);
      const normalizedItemName = String(item?.title ?? item?.name ?? "Item").trim() || "Item";

      const payloadCandidates = buildPosOrderItemPayloadCandidates({
        orderId: primaryOrderId,
        orderReference: normalizedOrderReference,
        menuId: normalizedMenuId,
        itemName: normalizedItemName,
        quantity: normalizedQuantity,
        unitPrice: normalizedUnitPrice,
        lineTotal: normalizedLineTotal,
        cashierId,
        cashierName,
        serviceType,
        paymentMethod,
        paymentStatus,
        orderStatus,
        nowIso,
      });

      let itemInserted = false;

      for (const payloadCandidate of payloadCandidates) {
        const { data, error } = await insertOrderItemWithSchemaFallback(tableName, payloadCandidate);

        if (!error) {
          rowsInserted += Array.isArray(data) ? data.length : 0;
          itemInserted = true;
          break;
        }

        if (isRowLevelSecurityError(error)) {
          return {
            success: false,
            error: {
              message:
                `POS order was saved, but Row Level Security is blocking INSERT on "${tableName}". ` +
                "Please add an INSERT policy for the current role.",
            },
            rowsInserted,
          };
        }

        if (!isSupabaseMissingTableError(error, tableName)) {
          attempts.push({
            tableName,
            message: error?.message ?? "Unknown error",
          });
        }
      }

      if (!itemInserted) {
        tableFailed = true;
        break;
      }
    }

    if (!tableFailed) {
      return {
        success: true,
        error: null,
        rowsInserted,
      };
    }
  }

  const attemptSummary = attempts
    .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
    .join(" | ");

  return {
    success: false,
    error: {
      message:
        `POS order was saved, but unable to insert rows into order_item. Tried table names ${orderItemTableCandidates.join(", ")}.` +
        (attemptSummary ? ` ${attemptSummary}` : ""),
    },
    rowsInserted: 0,
  };
}

export async function placeCashierPosOrder({
  cashierUserId,
  cashierName,
  serviceType = "dine_in",
  paymentMethod = "cash",
  items = [],
  subtotal = 0,
  taxAmount = 0,
  totalAmount = 0,
  notes = "",
} = {}) {
  if (!supabase) {
    return {
      order: null,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedItems = Array.isArray(items)
    ? items
        .map((item) => ({
          menuId: normalizeOrderIdentifier(item?.menuId ?? item?.menu_id ?? item?.id),
          title: String(item?.title ?? item?.name ?? "").trim(),
          quantity: Math.max(1, Math.floor(toCurrencyNumber(item?.quantity))),
          price: toCurrencyNumber(item?.price),
        }))
        .filter((item) => item.title)
    : [];

  if (normalizedItems.length === 0) {
    return {
      order: null,
      error: {
        message: "Active basket is empty. Add at least one item before processing payment.",
      },
    };
  }

  const normalizedServiceTypeKey = String(serviceType ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  const serviceTypeLookup = {
    dine_in: "Dine In",
    dinein: "Dine In",
    take_away: "Takeaway",
    takeaway: "Takeaway",
    pickup: "Takeaway",
  };
  const normalizedServiceType = serviceTypeLookup[normalizedServiceTypeKey] ?? "Dine In";

  const normalizedPaymentMethodKey = String(paymentMethod ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  const paymentMethodLookup = {
    cash: "cash",
    cash_payment: "cash",
    paymongo: "paymongo",
    card: "card",
    credit_card: "card",
    debit_card: "card",
    digital: "digital",
    digital_wallet: "digital",
    e_wallet: "digital",
    qr: "digital",
    qr_code: "digital",
    gcash: "digital",
  };
  const normalizedPaymentMethod = paymentMethodLookup[normalizedPaymentMethodKey] ?? "cash";
  const isInstantlyPaidMethod =
    normalizedPaymentMethod === "cash" || normalizedPaymentMethod === "paymongo";

  const computedSubtotal =
    toCurrencyNumber(subtotal) ||
    normalizedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const computedTaxAmount = toCurrencyNumber(taxAmount);
  const computedTotal =
    toCurrencyNumber(totalAmount) || computedSubtotal + computedTaxAmount;
  const paymentStatus = isInstantlyPaidMethod ? "paid" : "pending";
  const orderStatus = isInstantlyPaidMethod ? "preparing" : "pending";

  const nowIso = new Date().toISOString();
  const itemsSummary = formatOrderItemsSummary(normalizedItems);
  const itemsJson = JSON.stringify(normalizedItems);
  const menuIds = normalizedItems
    .map((item) => normalizeOrderIdentifier(item?.menuId))
    .filter((value) => value !== null && value !== undefined && String(value).trim() !== "");
  const menuNames = normalizedItems
    .map((item) => String(item?.title ?? "").trim())
    .filter(Boolean);
  const menuNamesWithQuantity = normalizedItems
    .map((item) => {
      const quantity = Math.max(1, Math.floor(toCurrencyNumber(item?.quantity)));
      return `${item.title} x${quantity}`;
    })
    .filter(Boolean);
  const totalItemsCount = normalizedItems.reduce(
    (sum, item) => sum + Math.max(1, Math.floor(toCurrencyNumber(item?.quantity))),
    0,
  );
  const firstMenuId = menuIds.length > 0 ? menuIds[0] : null;
  const firstMenuName = menuNames.length > 0 ? menuNames[0] : null;
  const menuIdsCsv = menuIds.map((value) => String(value)).join(",");
  const menuNamesCsv = menuNamesWithQuantity.join(", ") || menuNames.join(", ");
  const normalizedMenuNameValue = menuNamesCsv || firstMenuName;
  const normalizedCashierId = normalizeOrderIdentifier(cashierUserId);
  const normalizedCashierName = String(cashierName ?? "").trim() || "Cashier";
  const normalizedNotes = String(notes ?? "").trim();
  const normalizedOrderNotes = normalizedNotes || menuNamesCsv || itemsSummary || null;
  const orderReference = `POS-${Date.now().toString().slice(-6)}`;

  const payloadCandidates = [
    {
      customer_name: "Walk-in Customer",
      cashier_id: normalizedCashierId,
      user_id: normalizedCashierId,
      cashier_name: normalizedCashierName,
      channel: "POS",
      source: "cashier_pos",
      items: itemsSummary,
      order_items: itemsSummary,
      items_json: itemsJson,
      order_items_json: itemsJson,
      line_items_json: itemsJson,
      menu_items_json: itemsJson,
      menu_id: firstMenuId,
      menu_name: normalizedMenuNameValue,
      menu_ids: menuIdsCsv || null,
      menu_names: menuNamesCsv || null,
      item_id: firstMenuId,
      item_name: normalizedMenuNameValue,
      item_ids: menuIdsCsv || null,
      item_names: menuNamesCsv || null,
      item_count: totalItemsCount,
      items_count: totalItemsCount,
      total_items: totalItemsCount,
      total_quantity: totalItemsCount,
      subtotal_amount: Number(computedSubtotal.toFixed(2)),
      tax_amount: Number(computedTaxAmount.toFixed(2)),
      tax: Number(computedTaxAmount.toFixed(2)),
      vat_amount: Number(computedTaxAmount.toFixed(2)),
      total_amount: Number(computedTotal.toFixed(2)),
      amount: Number(computedTotal.toFixed(2)),
      payment_method: normalizedPaymentMethod,
      payment_status: paymentStatus,
      order_type: normalizedServiceType,
      service_type: normalizedServiceType,
      fulfillment_type: normalizedServiceType,
      status: orderStatus,
      order_status: orderStatus,
      kitchen_status: orderStatus,
      processing_status: orderStatus,
      notes: normalizedNotes || null,
      order_note: normalizedNotes || null,
      order_notes: normalizedOrderNotes,
      customer_notes: normalizedOrderNotes,
      order_id_custom: orderReference,
      order_date: nowIso,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      user_id: normalizedCashierId,
      cashier_name: normalizedCashierName,
      customer_name: "Walk-in Customer",
      order_items: itemsSummary,
      order_items_json: itemsJson,
      menu_id: firstMenuId,
      menu_name: normalizedMenuNameValue,
      menu_ids: menuIdsCsv || null,
      menu_names: menuNamesCsv || null,
      item_id: firstMenuId,
      item_name: normalizedMenuNameValue,
      item_count: totalItemsCount,
      items_count: totalItemsCount,
      total_items: totalItemsCount,
      total_quantity: totalItemsCount,
      order_type: normalizedServiceType,
      payment_method: normalizedPaymentMethod,
      payment_status: paymentStatus,
      kitchen_status: orderStatus,
      processing_status: orderStatus,
      order_notes: normalizedOrderNotes,
      notes: normalizedOrderNotes,
      customer_notes: normalizedOrderNotes,
      total_amount: Number(computedTotal.toFixed(2)),
      amount: Number(computedTotal.toFixed(2)),
      status: orderStatus,
      order_date: nowIso,
      created_at: nowIso,
    },
    {
      items: itemsSummary,
      order_items: itemsSummary,
      items_json: itemsJson,
      order_items_json: itemsJson,
      menu_id: firstMenuId,
      menu_name: normalizedMenuNameValue,
      menu_names: menuNamesCsv || null,
      item_count: totalItemsCount,
      items_count: totalItemsCount,
      total_items: totalItemsCount,
      total_quantity: totalItemsCount,
      order_notes: normalizedOrderNotes,
      notes: normalizedOrderNotes,
      customer_notes: normalizedOrderNotes,
      total_amount: Number(computedTotal.toFixed(2)),
      amount: Number(computedTotal.toFixed(2)),
      payment_method: normalizedPaymentMethod,
      created_at: nowIso,
    },
  ];

  const writeOrderTableCandidates = orderTableCandidates.includes("orders") ? ["orders"] : orderTableCandidates;
  const attempts = [];

  for (const tableName of writeOrderTableCandidates) {
    for (const payload of payloadCandidates) {
      const { data, error } = await insertOrderWithSchemaFallback(tableName, payload);

      if (!error && data) {
        const orderItemsResult = await insertCashierPosOrderItems({
          orderRow: data,
          orderReference,
          items: normalizedItems,
          cashierId: normalizedCashierId,
          cashierName: normalizedCashierName,
          serviceType: normalizedServiceType,
          paymentMethod: normalizedPaymentMethod,
          paymentStatus,
          orderStatus,
          nowIso,
        });
        const warningMessages = [];

        if (!orderItemsResult.success && orderItemsResult.error?.message) {
          warningMessages.push(orderItemsResult.error.message);
        }

        const orderIdForSubtotal = getOrderIdentifierCandidates(data)[0] ?? null;

        if (orderIdForSubtotal !== null && orderIdForSubtotal !== undefined) {
          const subtotalSaveResult = await saveDeliverySubtotalToOrderItems(orderIdForSubtotal, computedSubtotal);

          if (!subtotalSaveResult.success && subtotalSaveResult.error?.message) {
            warningMessages.push(subtotalSaveResult.error.message);
          }
        } else {
          warningMessages.push("POS order was saved, but no order ID was returned to save subtotal to order_items.");
        }

        return {
          order: data,
          error: null,
          warning: warningMessages.length > 0 ? warningMessages.join(" ") : null,
        };
      }

      if (error) {
        if (isRowLevelSecurityError(error)) {
          return {
            order: null,
            error: {
              message:
                `Unable to save POS order because Row Level Security is blocking INSERT on "${tableName}". ` +
                "Please add an INSERT policy for the current role.",
            },
          };
        }

        attempts.push({
          tableName,
          message: error?.message ?? "Unknown error",
        });
      }
    }
  }

  const attemptSummary = attempts
    .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
    .join(" | ");

  return {
    order: null,
    error: {
      message:
        `Unable to save POS order. Tried table names ${writeOrderTableCandidates.join(", ")}.` +
        (attemptSummary ? ` ${attemptSummary}` : ""),
    },
  };
}

function orderBelongsToCustomer(orderRow, normalizedCustomerId, normalizedCustomerEmail) {
  const customerIdCandidates = [
    orderRow?.customer_id,
    orderRow?.user_id,
    orderRow?.customer_user_id,
    orderRow?.customerId,
    orderRow?.userId,
    orderRow?.id_user,
  ];
  const emailCandidates = [
    orderRow?.customer_email,
    orderRow?.email,
    orderRow?.user_email,
  ];

  const hasMatchingId =
    normalizedCustomerId !== null &&
    customerIdCandidates.some((candidate) => normalizeOrderIdentifier(candidate) === normalizedCustomerId);
  const hasMatchingEmail =
    Boolean(normalizedCustomerEmail) &&
    emailCandidates.some((candidate) => String(candidate ?? "").trim().toLowerCase() === normalizedCustomerEmail);

  return hasMatchingId || hasMatchingEmail;
}

function resolveOrderTimestamp(orderRow) {
  const timestampCandidates = [
    orderRow?.created_at,
    orderRow?.order_date,
    orderRow?.updated_at,
  ];

  for (const value of timestampCandidates) {
    const parsed = new Date(value ?? "");
    const timestamp = parsed.getTime();
    if (Number.isFinite(timestamp) && timestamp > 0) {
      return timestamp;
    }
  }

  return 0;
}

const ORDER_RIDER_ID_FIELD_CANDIDATES = [
  "rider_id",
  "assigned_rider_id",
  "riderId",
];

const RIDER_ID_FIELD_CANDIDATES = [
  "rider_id",
  "id",
];

const RIDER_USER_ID_FIELD_CANDIDATES = [
  "user_id",
  "users_id",
  "id_user",
  "userId",
  "id",
];

const RIDER_NAME_FIELD_CANDIDATES = [
  "rider_name",
  "assigned_rider_name",
  "name",
  "full_name",
  "display_name",
];

const RIDER_PHONE_FIELD_CANDIDATES = [
  "rider_phone",
  "phone",
  "phone_number",
  "mobile",
  "mobile_number",
  "contact_number",
  "contact_no",
  "telephone",
  "tel",
];

const ORDER_RIDER_RELATIONSHIP_CANDIDATES = [
  "assigned_rider",
  "assignedRider",
  "rider",
  "riders",
];

const ORDER_CUSTOMER_RELATIONSHIP_CANDIDATES = [
  "customer",
  "customers",
  "user",
  "users",
  "profile",
  "profiles",
];

const RIDER_LOCAL_AREA_FIELD_CANDIDATES = [
  "city",
  "municipality",
  "barangay",
  "district",
  "area",
  "zone",
  "local_area",
  "address",
  "current_location",
  "live_pin",
  "rider_live_pin",
  "rider_current_location",
  "rider_live_location",
];

const ORDER_LOCAL_AREA_FIELD_CANDIDATES = [
  "delivery_address",
  "order_address",
  "customer_address",
  "destination_address",
  "shipping_address",
  "dropoff_address",
  "full_address",
  "address",
  "city",
  "municipality",
  "barangay",
  "district",
  "area",
  "local_area",
  "local_area_key",
  "delivery_area",
];

const LOCAL_AREA_STOP_WORDS = new Set([
  "street",
  "st",
  "road",
  "rd",
  "avenue",
  "ave",
  "drive",
  "dr",
  "lane",
  "ln",
  "phase",
  "block",
  "lot",
  "unit",
  "house",
  "brgy",
  "barangay",
  "purok",
  "zone",
  "district",
  "city",
  "municipality",
  "province",
  "region",
  "philippines",
]);

function buildLocalAreaTokens(value) {
  const normalizedText = normalizeDeliveryAddressText(value)
    .toLowerCase()
    .replace(/[^a-z0-9,\s/-]/g, " ")
    .replace(/[\s,/-]+/g, " ")
    .trim();

  if (!normalizedText) {
    return [];
  }

  const rawTokens = normalizedText.split(" ").filter(Boolean);
  const cleanedTokens = rawTokens.filter((token) => {
    if (token.length < 3) {
      return false;
    }

    if (/^\d+$/.test(token)) {
      return false;
    }

    return !LOCAL_AREA_STOP_WORDS.has(token);
  });

  return Array.from(new Set(cleanedTokens));
}

function collectLocalAreaTokensFromRecord(record, fieldCandidates = []) {
  const tokenSet = new Set();

  if (!record || typeof record !== "object") {
    return tokenSet;
  }

  for (const fieldName of fieldCandidates) {
    const rawValue = record?.[fieldName];
    if (rawValue === null || rawValue === undefined) {
      continue;
    }

    const values = Array.isArray(rawValue) ? rawValue : [rawValue];
    for (const value of values) {
      if (value && typeof value === "object") {
        continue;
      }

      const tokens = buildLocalAreaTokens(value);
      for (const token of tokens) {
        tokenSet.add(token);
      }
    }
  }

  return tokenSet;
}

function collectOrderLocalAreaTokens(orderRow) {
  const tokenSet = collectLocalAreaTokensFromRecord(orderRow, ORDER_LOCAL_AREA_FIELD_CANDIDATES);
  const relationshipRecords = ORDER_CUSTOMER_RELATIONSHIP_CANDIDATES.flatMap((fieldName) =>
    normalizeRecordList(orderRow?.[fieldName]),
  );

  for (const record of relationshipRecords) {
    const relatedTokens = collectLocalAreaTokensFromRecord(record, ORDER_LOCAL_AREA_FIELD_CANDIDATES);
    for (const token of relatedTokens) {
      tokenSet.add(token);
    }
  }

  return tokenSet;
}

function hasLocalAreaOverlap(firstTokens, secondTokens) {
  if (!(firstTokens instanceof Set) || !(secondTokens instanceof Set)) {
    return false;
  }

  if (firstTokens.size === 0 || secondTokens.size === 0) {
    return false;
  }

  for (const token of firstTokens) {
    if (secondTokens.has(token)) {
      return true;
    }
  }

  return false;
}

function normalizeStatusValue(value) {
  return String(value ?? "").trim().toLowerCase();
}

function isRiderAvailableForDispatch(riderRow) {
  if (!riderRow || typeof riderRow !== "object") {
    return false;
  }

  const statusCandidates = [
    riderRow?.status,
    riderRow?.rider_status,
    riderRow?.availability,
    riderRow?.availability_status,
    riderRow?.dispatch_status,
  ];
  const normalizedStatus = statusCandidates
    .map((value) => normalizeStatusValue(value))
    .find(Boolean);

  if (normalizedStatus) {
    if (/(inactive|offline|suspended|blocked|disabled|rejected|pending|under[_\s-]?review)/.test(normalizedStatus)) {
      return false;
    }

    if (/(active|online|available|approved|ready)/.test(normalizedStatus)) {
      return true;
    }
  }

  const booleanCandidates = [
    riderRow?.is_active,
    riderRow?.active,
    riderRow?.available,
    riderRow?.is_available,
    riderRow?.is_online,
    riderRow?.online,
    riderRow?.approved,
    riderRow?.is_approved,
  ];

  const hasPositiveFlag = booleanCandidates.some((value) => {
    if (typeof value === "boolean") {
      return value;
    }
    if (typeof value === "number") {
      return value === 1;
    }
    if (typeof value === "string") {
      const normalized = value.trim().toLowerCase();
      return normalized === "true" || normalized === "1" || normalized === "yes";
    }
    return false;
  });

  if (hasPositiveFlag) {
    return true;
  }

  const hasNegativeFlag = booleanCandidates.some((value) => {
    if (typeof value === "boolean") {
      return value === false;
    }
    if (typeof value === "number") {
      return value === 0;
    }
    if (typeof value === "string") {
      const normalized = value.trim().toLowerCase();
      return normalized === "false" || normalized === "0" || normalized === "no";
    }
    return false;
  });

  if (hasNegativeFlag) {
    return false;
  }

  // Unknown rider availability schema: keep rider discoverable by default.
  return true;
}

function isTerminalOrderForRider(orderRow) {
  const statusCandidates = [
    orderRow?.status,
    orderRow?.order_status,
    orderRow?.rider_status,
    orderRow?.payment_status,
  ];

  return statusCandidates.some((value) =>
    /(completed|delivered|cancelled|canceled|declined|rejected|closed|failed|void|refunded)/.test(
      normalizeStatusValue(value),
    ),
  );
}

function isOnlineDeliveryOrderForRider(orderRow) {
  if (!orderRow || typeof orderRow !== "object") {
    return false;
  }

  const sourceText = normalizeStatusValue(orderRow?.source);
  const channelText = normalizeStatusValue(orderRow?.channel);
  const orderTypeText = normalizeStatusValue(orderRow?.order_type ?? orderRow?.orderType);
  const serviceTypeText = normalizeStatusValue(orderRow?.service_type ?? orderRow?.serviceType);
  const fulfillmentTypeText = normalizeStatusValue(
    orderRow?.fulfillment_type ?? orderRow?.fulfillmentType,
  );
  const customerNameText = normalizeStatusValue(orderRow?.customer_name);

  const combinedSource = `${sourceText} ${channelText}`.trim();
  const combinedType = `${orderTypeText} ${serviceTypeText} ${fulfillmentTypeText}`.trim();

  const isCashierOrPosOrder =
    /(cashier|(^|[\s_-])pos($|[\s_-])|point[\s_-]?of[\s_-]?sale)/.test(combinedSource) ||
    /walk[\s_-]?in/.test(customerNameText) ||
    /walk[\s_-]?in/.test(combinedSource);
  if (isCashierOrPosOrder) {
    return false;
  }

  const isNotDeliveryType = /(dine[\s_-]?in|take[\s_-]?out|pick[\s_-]?up|pickup|counter|in[\s_-]?store)/.test(
    combinedType,
  );
  if (isNotDeliveryType) {
    return false;
  }

  const hasOnlineSignal = /(customer_app|online|mobile|web|app)/.test(combinedSource);
  if (hasOnlineSignal) {
    return true;
  }

  const hasDeliveryTypeSignal = /\bdelivery\b/.test(combinedType);
  if (hasDeliveryTypeSignal) {
    return true;
  }

  const hasDeliveryAddressSignal = Boolean(
    normalizeDeliveryAddressText(
      orderRow?.delivery_address ??
        orderRow?.order_address ??
        orderRow?.customer_address ??
        orderRow?.destination_address ??
        orderRow?.shipping_address ??
        orderRow?.dropoff_address ??
        orderRow?.address,
    ),
  );
  const hasLivePinSignal = Boolean(
    normalizeDeliveryAddressText(orderRow?.live_pin ?? orderRow?.current_location),
  );

  return hasDeliveryAddressSignal || hasLivePinSignal;
}

function normalizeTextCandidate(value) {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed || trimmed === "[object Object]") {
      return "";
    }
    return trimmed;
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }

  return "";
}

function pickFirstNonEmptyText(candidates = []) {
  for (const candidate of candidates) {
    const normalized = normalizeTextCandidate(candidate);
    if (normalized) {
      return normalized;
    }
  }
  return "";
}

function normalizeIdentifierList(values = []) {
  const deduped = new Map();

  for (const value of values) {
    const normalized = normalizeOrderIdentifier(value);
    if (normalized === null) {
      continue;
    }

    const dedupeKey = String(normalized);
    if (!deduped.has(dedupeKey)) {
      deduped.set(dedupeKey, normalized);
    }
  }

  return Array.from(deduped.values());
}

function normalizeRecordList(value) {
  if (Array.isArray(value)) {
    return value.filter((item) => item && typeof item === "object");
  }

  if (value && typeof value === "object") {
    return [value];
  }

  return [];
}

function collectOrderRiderRelationshipRecords(orderRow) {
  return ORDER_RIDER_RELATIONSHIP_CANDIDATES.flatMap((fieldName) => normalizeRecordList(orderRow?.[fieldName]));
}

function resolveOrderAssignedRiderId(orderRow) {
  const relationshipRecords = collectOrderRiderRelationshipRecords(orderRow);
  const candidates = [
    ...ORDER_RIDER_ID_FIELD_CANDIDATES.map((fieldName) => orderRow?.[fieldName]),
    ...relationshipRecords.flatMap((record) => ORDER_RIDER_ID_FIELD_CANDIDATES.map((fieldName) => record?.[fieldName])),
  ];

  for (const candidate of candidates) {
    const normalized = normalizeOrderIdentifier(candidate);
    if (normalized !== null) {
      return normalized;
    }
  }

  return null;
}

function resolveRiderUserIdFromRecord(riderRow) {
  if (!riderRow || typeof riderRow !== "object") {
    return null;
  }

  for (const fieldName of RIDER_USER_ID_FIELD_CANDIDATES) {
    const normalized = normalizeOrderIdentifier(riderRow?.[fieldName]);
    if (normalized !== null) {
      return normalized;
    }
  }

  return null;
}

function buildRecordLookupById(rows, fieldCandidates = []) {
  const lookup = new Map();
  const normalizedRows = Array.isArray(rows) ? rows : [];

  for (const row of normalizedRows) {
    for (const fieldName of fieldCandidates) {
      const normalizedId = normalizeOrderIdentifier(row?.[fieldName]);
      if (normalizedId === null) {
        continue;
      }

      lookup.set(String(normalizedId), row);
    }
  }

  return lookup;
}

async function fetchRowsWithColumnFallback(tableName, idColumnCandidates, idValues) {
  if (!supabase) {
    return {
      rows: [],
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedIds = normalizeIdentifierList(idValues);
  if (normalizedIds.length === 0) {
    return {
      rows: [],
      error: null,
    };
  }

  let fetchedError = null;

  for (const columnName of idColumnCandidates) {
    const { data, error } = await supabase
      .from(tableName)
      .select("*")
      .in(columnName, normalizedIds)
      .limit(Math.max(25, normalizedIds.length * 4));

    if (!error) {
      return {
        rows: Array.isArray(data) ? data : [],
        error: null,
      };
    }

    if (isSupabaseMissingColumnError(error, columnName)) {
      fetchedError = error;
      continue;
    }

    fetchedError = error;
    break;
  }

  return {
    rows: [],
    error: fetchedError,
  };
}

function resolveRiderNameFromSources(orderRow, riderRow, riderUserRow) {
  const relationshipRecords = collectOrderRiderRelationshipRecords(orderRow);

  const orderName = pickFirstNonEmptyText([
    orderRow?.rider_name,
    orderRow?.assigned_rider_name,
    orderRow?.riderName,
    orderRow?.assignedRiderName,
  ]);
  if (orderName) {
    return orderName;
  }

  const relationshipName = pickFirstNonEmptyText(
    relationshipRecords.flatMap((record) => RIDER_NAME_FIELD_CANDIDATES.map((fieldName) => record?.[fieldName])),
  );
  if (relationshipName) {
    return relationshipName;
  }

  const riderTableName = pickFirstNonEmptyText(
    RIDER_NAME_FIELD_CANDIDATES.map((fieldName) => riderRow?.[fieldName]),
  );
  if (riderTableName) {
    return riderTableName;
  }

  return pickFirstNonEmptyText([
    resolveUserName(riderUserRow),
    riderUserRow?.username,
    riderUserRow?.email,
  ]);
}

function resolveRiderPhoneFromSources(orderRow, riderRow, riderUserRow) {
  const relationshipRecords = collectOrderRiderRelationshipRecords(orderRow);

  const directOrderPhone = pickFirstNonEmptyText([
    orderRow?.rider_phone,
    orderRow?.assigned_rider_phone,
    orderRow?.rider_contact,
    orderRow?.assigned_rider_contact,
  ]);
  if (directOrderPhone) {
    return directOrderPhone;
  }

  const relationshipPhone = pickFirstNonEmptyText(
    relationshipRecords.flatMap((record) => RIDER_PHONE_FIELD_CANDIDATES.map((fieldName) => record?.[fieldName])),
  );
  if (relationshipPhone) {
    return relationshipPhone;
  }

  const riderPhone = pickFirstNonEmptyText(
    RIDER_PHONE_FIELD_CANDIDATES.map((fieldName) => riderRow?.[fieldName]),
  );
  if (riderPhone) {
    return riderPhone;
  }

  return pickFirstNonEmptyText(
    RIDER_PHONE_FIELD_CANDIDATES.map((fieldName) => riderUserRow?.[fieldName]),
  );
}

async function attachAssignedRiderContactsToOrders(orderRows = []) {
  const normalizedOrders = Array.isArray(orderRows) ? orderRows : [];

  if (!supabase || normalizedOrders.length === 0) {
    return normalizedOrders;
  }

  try {
    const assignedRiderIds = normalizeIdentifierList(normalizedOrders.map((orderRow) => resolveOrderAssignedRiderId(orderRow)));
    if (assignedRiderIds.length === 0) {
      return normalizedOrders;
    }

    const { rows: riderRows } = await fetchRowsWithColumnFallback("riders", RIDER_ID_FIELD_CANDIDATES, assignedRiderIds);
    const ridersById = buildRecordLookupById(riderRows, RIDER_ID_FIELD_CANDIDATES);
    if (ridersById.size === 0) {
      return normalizedOrders;
    }

    const riderUserIds = normalizeIdentifierList((Array.isArray(riderRows) ? riderRows : []).map((riderRow) => resolveRiderUserIdFromRecord(riderRow)));
    let riderUsersById = new Map();

    if (riderUserIds.length > 0) {
      const { rows: riderUserRows } = await fetchRowsWithColumnFallback("users", ["user_id", "id"], riderUserIds);
      riderUsersById = buildRecordLookupById(riderUserRows, ["user_id", "id"]);
    }

    return normalizedOrders.map((orderRow) => {
      const assignedRiderId = resolveOrderAssignedRiderId(orderRow);
      if (assignedRiderId === null) {
        return orderRow;
      }

      const riderRow = ridersById.get(String(assignedRiderId)) ?? null;
      const riderUserId = resolveRiderUserIdFromRecord(riderRow);
      const riderUserRow =
        riderUserId !== null ? riderUsersById.get(String(riderUserId)) ?? null : null;

      const resolvedRiderName = resolveRiderNameFromSources(orderRow, riderRow, riderUserRow);
      const resolvedRiderPhone = resolveRiderPhoneFromSources(orderRow, riderRow, riderUserRow);

      const nextOrder = {
        ...orderRow,
      };

      if (resolvedRiderName) {
        if (!normalizeTextCandidate(nextOrder?.rider_name)) {
          nextOrder.rider_name = resolvedRiderName;
        }
        if (!normalizeTextCandidate(nextOrder?.assigned_rider_name)) {
          nextOrder.assigned_rider_name = resolvedRiderName;
        }
      }

      if (resolvedRiderPhone) {
        nextOrder.rider_phone = resolvedRiderPhone;
      }

      if (riderUserId !== null && nextOrder?.rider_user_id == null) {
        nextOrder.rider_user_id = riderUserId;
      }

      if (riderRow && !nextOrder?.assigned_rider) {
        nextOrder.assigned_rider = riderRow;
      }

      if (riderUserRow && !nextOrder?.assigned_rider_user) {
        nextOrder.assigned_rider_user = riderUserRow;
      }

      return nextOrder;
    });
  } catch {
    return normalizedOrders;
  }
}

export async function fetchCustomerOrders({
  customerUserId,
  customerEmail,
  limit = 20,
} = {}) {
  if (!supabase) {
    return {
      orders: [],
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedCustomerId = normalizeOrderIdentifier(customerUserId);
  const normalizedCustomerEmail = String(customerEmail ?? "").trim().toLowerCase();

  if (!normalizedCustomerId && !normalizedCustomerEmail) {
    return {
      orders: [],
      error: {
        message: "Customer identity is required to fetch orders.",
      },
    };
  }

  const normalizedLimit = Math.max(1, Math.floor(toCurrencyNumber(limit)) || 20);
  const queryLimit = Math.max(20, normalizedLimit * 4);
  const allMatchedOrders = [];
  const attempts = [];
  const orderColumns = ["created_at", "order_date", "order_id", "id"];

  for (const tableName of orderTableCandidates) {
    let fetchedRows = null;
    let fetchedError = null;

    for (const orderColumn of orderColumns) {
      const { data, error } = await supabase
        .from(tableName)
        .select("*")
        .order(orderColumn, { ascending: false })
        .limit(queryLimit);

      if (!error) {
        fetchedRows = Array.isArray(data) ? data : [];
        fetchedError = null;
        break;
      }

      if (isSupabaseMissingColumnError(error, orderColumn)) {
        fetchedError = error;
        continue;
      }

      fetchedError = error;
      break;
    }

    if (fetchedError) {
      attempts.push({
        tableName,
        message: fetchedError?.message ?? "Unknown error",
      });
      continue;
    }

    const tableMatches = (Array.isArray(fetchedRows) ? fetchedRows : [])
      .filter((row) => orderBelongsToCustomer(row, normalizedCustomerId, normalizedCustomerEmail))
      .map((row) => ({
        ...row,
        __source_table: tableName,
      }));

    allMatchedOrders.push(...tableMatches);
  }

  if (allMatchedOrders.length > 0) {
    const dedupedById = new Map();

    for (const order of allMatchedOrders) {
      const dedupeKey =
        String(
          order?.order_id ??
            order?.id ??
            order?.order_id_custom ??
            `${order?.__source_table ?? "orders"}-${resolveOrderTimestamp(order)}`,
        ) || `${order?.__source_table ?? "orders"}-${Math.random()}`;
      if (!dedupedById.has(dedupeKey)) {
        dedupedById.set(dedupeKey, order);
      }
    }

    const sortedOrders = Array.from(dedupedById.values())
      .sort((a, b) => resolveOrderTimestamp(b) - resolveOrderTimestamp(a))
      .slice(0, normalizedLimit);
    const enrichedOrders = await attachAssignedRiderContactsToOrders(sortedOrders);

    return {
      orders: enrichedOrders,
      error: null,
    };
  }

  if (attempts.length > 0) {
    const attemptSummary = attempts
      .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
      .join(" | ");

    return {
      orders: [],
      error: {
        message:
          `Unable to load customer orders. Tried table names ${orderTableCandidates.join(", ")}.` +
          (attemptSummary ? ` ${attemptSummary}` : ""),
      },
    };
  }

  return {
    orders: [],
    error: null,
  };
}

export async function sendCustomerMessageToRider(orderId, messageText, customerName = "") {
  if (!supabase) {
    return {
      success: false,
      error: {
        message: "Supabase is not configured.",
      },
      data: null,
    };
  }

  const normalizedOrderId = normalizeOrderIdentifier(orderId);
  const normalizedMessage = String(messageText ?? "").trim();
  const normalizedCustomerName = String(customerName ?? "").trim();

  if (!normalizedOrderId) {
    return {
      success: false,
      error: {
        message: "Invalid order ID.",
      },
      data: null,
    };
  }

  if (!normalizedMessage) {
    return {
      success: false,
      error: {
        message: "Message cannot be empty.",
      },
      data: null,
    };
  }

  const riderReadableMessage = normalizedCustomerName
    ? `Customer ${normalizedCustomerName}: ${normalizedMessage}`
    : `Customer: ${normalizedMessage}`;

  return updateOrderWithSchemaFallback(normalizedOrderId, {
    customer_message: normalizedMessage,
    customer_note: normalizedMessage,
    message_to_rider: normalizedMessage,
    rider_message: riderReadableMessage,
    admin_note: riderReadableMessage,
    updated_at: new Date().toISOString(),
  });
}

export async function markCashierOrderPreparing(orderId, cashierName = "") {
  if (!supabase) {
    return {
      success: false,
      error: {
        message: "Supabase is not configured.",
      },
      data: null,
    };
  }

  const normalizedOrderId = normalizeOrderIdentifier(orderId);

  if (!normalizedOrderId) {
    return {
      success: false,
      error: {
        message: "Invalid order ID.",
      },
      data: null,
    };
  }

  const nowIso = new Date().toISOString();
  const normalizedCashierName = String(cashierName ?? "").trim();
  const payload = {
    status: "preparing",
    order_status: "preparing",
    kitchen_status: "preparing",
    processing_status: "preparing",
    accepted_at: nowIso,
    started_preparing_at: nowIso,
    updated_at: nowIso,
  };

  if (normalizedCashierName) {
    payload.cashier_name = normalizedCashierName;
    payload.processed_by = normalizedCashierName;
  }

  return updateOrderWithSchemaFallback(normalizedOrderId, payload);
}

export async function markOrderForReorder(orderId, options = {}) {
  if (!supabase) {
    return {
      success: false,
      error: {
        message: "Supabase is not configured.",
      },
      data: null,
    };
  }

  const normalizedOrderId = String(orderId ?? "").trim();

  if (!normalizedOrderId) {
    return {
      success: false,
      error: {
        message: "Invalid order ID.",
      },
      data: null,
    };
  }

  const { order: orderSnapshot, error: orderLookupError } = await fetchOrderSnapshotForRefund(normalizedOrderId);
  if (orderLookupError) {
    return {
      success: false,
      error: orderLookupError,
      data: null,
    };
  }

  if (!orderSnapshot) {
    return {
      success: false,
      error: {
        message: `Order ${normalizedOrderId} was not found.`,
      },
      data: null,
    };
  }

  const targetOrderId =
    normalizeOrderIdentifier(orderSnapshot?.order_id) ??
    normalizeOrderIdentifier(orderSnapshot?.id) ??
    normalizedOrderId;
  const nowIso = new Date().toISOString();
  const normalizedAdminNote = String(options?.adminNote ?? "").trim();

  const payload = {
    status: "re-order",
    order_status: "re-order",
    kitchen_status: "pending",
    processing_status: "pending",
    rider_status: "waiting_assignment",
    rider_id: null,
    rider_name: null,
    assigned_rider_name: null,
    accepted_at: null,
    started_preparing_at: null,
    finished_preparing_at: null,
    kitchen_completed_at: null,
    completed_at: null,
    reordered_at: nowIso,
    reorder_source: "refund_request",
    updated_at: nowIso,
  };

  if (normalizedAdminNote) {
    payload.admin_note = normalizedAdminNote;
  }

  const updateResult = await updateOrderWithSchemaFallback(targetOrderId, payload);

  if (updateResult.error) {
    return updateResult;
  }

  await logUserActivity(
    "MARK_ORDER_REORDER",
    "Orders",
    `Marked order ${normalizedOrderId} as re-order${normalizedAdminNote ? ` (${normalizedAdminNote})` : ""}`,
  );

  return updateResult;
}

export async function markCashierKitchenOrderCompleted(orderId, cashierNameOrOptions = "", options = {}) {
  if (!supabase) {
    return {
      success: false,
      error: {
        message: "Supabase is not configured.",
      },
      data: null,
    };
  }

  const normalizedOrderId = normalizeOrderIdentifier(orderId);

  if (!normalizedOrderId) {
    return {
      success: false,
      error: {
        message: "Invalid order ID.",
      },
      data: null,
    };
  }

  const nowIso = new Date().toISOString();
  const hasInlineOptions =
    cashierNameOrOptions &&
    typeof cashierNameOrOptions === "object" &&
    !Array.isArray(cashierNameOrOptions);
  const normalizedCashierName = hasInlineOptions
    ? String(cashierNameOrOptions?.cashierName ?? "").trim()
    : String(cashierNameOrOptions ?? "").trim();
  const mergedOptions = hasInlineOptions ? cashierNameOrOptions : options;
  const shouldUpdateOrderStatus = mergedOptions?.updateOrderStatus !== false;
  const normalizedNextOrderStatus = String(mergedOptions?.nextOrderStatus ?? "")
    .trim()
    .toLowerCase();
  const payload = {
    kitchen_status: "completed",
    processing_status: "completed",
    finished_preparing_at: nowIso,
    kitchen_completed_at: nowIso,
    updated_at: nowIso,
  };

  if (normalizedNextOrderStatus) {
    payload.status = normalizedNextOrderStatus;
    payload.order_status = normalizedNextOrderStatus;

    if (/(completed|done|delivered|closed|fulfilled)/.test(normalizedNextOrderStatus)) {
      payload.completed_at = nowIso;
    }
  } else if (shouldUpdateOrderStatus) {
    payload.status = "completed";
    payload.order_status = "completed";
    payload.completed_at = nowIso;
  }

  if (normalizedCashierName) {
    payload.kitchen_completed_by = normalizedCashierName;
  }

  return updateOrderWithSchemaFallback(normalizedOrderId, payload);
}

// Save rider assignment to the orders table
export async function saveRiderAssignment(orderId, riderId, riderName) {
  if (!supabase) {
    return {
      success: false,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const nowIso = new Date().toISOString();
  return updateOrderWithSchemaFallback(orderId, {
    rider_id: riderId,
    rider_name: riderName,
    assigned_rider_name: riderName,
    rider_status: "notified",
    status: "assigned",
    order_status: "assigned",
    updated_at: nowIso,
  });
}

const DECLINED_RIDER_IDS_MARKER_REGEX = /\[\[declined_rider_ids:([^\]]*)\]\]/i;

function normalizeDeclinedRiderIdList(values = []) {
  const normalizedIds = [];
  const seen = new Set();

  for (const value of values) {
    const normalizedId = normalizeOrderIdentifier(value);
    if (normalizedId === null) {
      continue;
    }

    const key = String(normalizedId);
    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    normalizedIds.push(normalizedId);
  }

  return normalizedIds;
}

function parseDeclinedRiderIdsFromText(rawText) {
  const text = String(rawText ?? "").trim();
  if (!text) {
    return [];
  }

  const match = text.match(DECLINED_RIDER_IDS_MARKER_REGEX);
  if (!match) {
    return [];
  }

  const rawList = String(match[1] ?? "");
  const candidates = rawList
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);

  return normalizeDeclinedRiderIdList(candidates);
}

function stripDeclinedRiderIdsMarker(rawText) {
  const text = String(rawText ?? "");
  return text.replace(DECLINED_RIDER_IDS_MARKER_REGEX, "").trim();
}

function buildAdminNoteWithDeclinedRiderIds(baseNote, declinedRiderIds = []) {
  const cleanedBaseNote = stripDeclinedRiderIdsMarker(baseNote);
  const normalizedDeclinedRiderIds = normalizeDeclinedRiderIdList(declinedRiderIds);

  if (normalizedDeclinedRiderIds.length === 0) {
    return cleanedBaseNote;
  }

  const marker = `[[declined_rider_ids:${normalizedDeclinedRiderIds.join(",")}]]`;
  return cleanedBaseNote ? `${cleanedBaseNote}\n${marker}` : marker;
}

function parseDeclinedRiderIdsFromRawValue(rawValue) {
  if (Array.isArray(rawValue)) {
    return normalizeDeclinedRiderIdList(rawValue);
  }

  if (typeof rawValue === "number") {
    return normalizeDeclinedRiderIdList([rawValue]);
  }

  const text = String(rawValue ?? "").trim();
  if (!text) {
    return [];
  }

  if (text.startsWith("[")) {
    try {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) {
        return normalizeDeclinedRiderIdList(parsed);
      }
    } catch {
      // Ignore JSON parsing failure and continue with comma-delimited parsing.
    }
  }

  return normalizeDeclinedRiderIdList(
    text
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean),
  );
}

function extractDeclinedRiderIdsFromOrder(orderRow) {
  if (!orderRow || typeof orderRow !== "object") {
    return [];
  }

  const columnCandidates = [
    orderRow?.declined_rider_ids,
    orderRow?.declined_riders,
    orderRow?.decline_rider_ids,
    orderRow?.declined_by_rider_ids,
  ];
  const idsFromColumns = normalizeDeclinedRiderIdList(
    columnCandidates.flatMap((value) => parseDeclinedRiderIdsFromRawValue(value)),
  );
  const idsFromAdminNote = parseDeclinedRiderIdsFromText(orderRow?.admin_note);

  return normalizeDeclinedRiderIdList([...idsFromColumns, ...idsFromAdminNote]);
}

async function fetchOrderForRiderDecision(orderId) {
  const normalizedOrderId = normalizeOrderIdentifier(orderId);
  if (!normalizedOrderId) {
    return {
      order: null,
      error: {
        message: "Invalid order ID.",
      },
    };
  }

  const idColumnCandidates = ["order_id", "id"];
  let lastError = null;

  for (const idColumnName of idColumnCandidates) {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .eq(idColumnName, normalizedOrderId)
      .limit(1);

    if (!error) {
      const orderRow = Array.isArray(data) ? data[0] ?? null : null;
      return {
        order: orderRow,
        error: null,
      };
    }

    if (isSupabaseMissingColumnError(error, idColumnName)) {
      lastError = error;
      continue;
    }

    if (isRowLevelSecurityError(error)) {
      return {
        order: null,
        error: {
          message:
            'Unable to update this delivery because Supabase RLS blocked SELECT on "orders".',
        },
      };
    }

    lastError = error;
    break;
  }

  return {
    order: null,
    error:
      lastError ??
      {
        message: "Unable to load the order before updating rider assignment.",
      },
  };
}

async function resolveRiderRecordIdForAssignment(riderIdentityValue) {
  const normalizedIdentity = normalizeOrderIdentifier(riderIdentityValue);
  if (normalizedIdentity === null) {
    return {
      riderId: null,
      error: {
        message: "Unable to verify rider identity for this acceptance.",
      },
    };
  }

  const { rider, error } = await fetchRiderDetailsForUser({
    userId: normalizedIdentity,
  });

  if (error) {
    return {
      riderId: null,
      error: {
        message:
          error?.message ??
          "Unable to verify rider profile in Supabase before accepting this order.",
      },
    };
  }

  const resolvedRiderId = normalizeOrderIdentifier(rider?.rider_id ?? rider?.id);
  if (resolvedRiderId === null) {
    return {
      riderId: null,
      error: {
        message:
          "Your rider profile is missing in the Supabase riders table. Please ask admin to complete rider setup.",
      },
    };
  }

  return {
    riderId: resolvedRiderId,
    error: null,
  };
}

export async function markRiderOrderReadyForPickup(orderId, noteText = "", riderName = "", riderId = null) {
  if (!supabase) {
    return {
      success: false,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedNote = String(noteText ?? "").trim();
  const normalizedRiderName = String(riderName ?? "").trim();
  const riderResolution = await resolveRiderRecordIdForAssignment(riderId);
  if (riderResolution.error) {
    return {
      success: false,
      error: {
        message: riderResolution.error.message,
      },
      data: null,
    };
  }
  const normalizedRiderId = riderResolution.riderId;
  const adminReadableNote = normalizedNote
    ? normalizedRiderName
      ? `${normalizedRiderName}: ${normalizedNote}`
      : normalizedNote
    : "";
  const orderSnapshotResult = await fetchOrderForRiderDecision(orderId);
  if (orderSnapshotResult.error) {
    return {
      success: false,
      error: {
        message: orderSnapshotResult.error.message,
      },
    };
  }

  const existingOrderRow = orderSnapshotResult.order;
  const assignedRiderId = resolveOrderAssignedRiderId(existingOrderRow);

  if (
    assignedRiderId !== null &&
    normalizedRiderId !== null &&
    String(assignedRiderId) !== String(normalizedRiderId)
  ) {
    return {
      success: false,
      error: {
        message: "This order was already accepted by another rider.",
      },
    };
  }

  const payload = {
    rider_status: "accepted_ready_pickup",
    status: "assigned",
    order_status: "assigned",
    updated_at: new Date().toISOString(),
    declined_rider_ids: null,
    rider_id: normalizedRiderId,
    assigned_rider_id: normalizedRiderId,
  };

  if (normalizedRiderName) {
    payload.rider_name = normalizedRiderName;
    payload.assigned_rider_name = normalizedRiderName;
  }

  if (normalizedNote) {
    payload.rider_note = normalizedNote;
    payload.logistics_note = normalizedNote;
    payload.admin_note = adminReadableNote;
  } else {
    payload.admin_note = stripDeclinedRiderIdsMarker(existingOrderRow?.admin_note);
  }

  return updateOrderWithSchemaFallback(orderId, payload);
}

export async function markRiderOrderDeclined(orderId, riderName = "", riderId = null) {
  if (!supabase) {
    return {
      success: false,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedRiderName = String(riderName ?? "").trim();
  const normalizedRiderId = normalizeOrderIdentifier(riderId);
  const orderSnapshotResult = await fetchOrderForRiderDecision(orderId);
  if (orderSnapshotResult.error) {
    return {
      success: false,
      error: {
        message: orderSnapshotResult.error.message,
      },
    };
  }

  const existingOrderRow = orderSnapshotResult.order;
  const assignedRiderId = resolveOrderAssignedRiderId(existingOrderRow);
  if (
    assignedRiderId !== null &&
    normalizedRiderId !== null &&
    String(assignedRiderId) !== String(normalizedRiderId)
  ) {
    return {
      success: false,
      error: {
        message: "You can no longer decline this order because it is already assigned to another rider.",
      },
    };
  }

  const nowIso = new Date().toISOString();
  const payload = {
    rider_id: null,
    assigned_rider_id: null,
    rider_name: null,
    assigned_rider_name: null,
    rider_status: "waiting_assignment",
    status: "pending",
    order_status: "pending",
    updated_at: nowIso,
    declined_rider_ids: null,
  };

  const declineNote = normalizedRiderName
    ? `Rider ${normalizedRiderName} declined this assignment.`
    : existingOrderRow?.admin_note;
  payload.admin_note = stripDeclinedRiderIdsMarker(declineNote);

  return updateOrderWithSchemaFallback(orderId, payload);
}

export async function cancelCustomerPendingOrder(orderId, options = {}) {
  if (!supabase) {
    return {
      success: false,
      error: {
        message: "Supabase is not configured.",
      },
      data: null,
    };
  }

  const normalizedOrderId = normalizeOrderIdentifier(orderId);
  if (!normalizedOrderId) {
    return {
      success: false,
      error: {
        message: "Invalid order ID.",
      },
      data: null,
    };
  }

  const normalizedReason = String(options?.reason ?? "Cancelled by customer").trim();
  const nowIso = new Date().toISOString();
  const logAction = "CANCEL_ORDER";
  const logTarget = "Orders";
  const baseLogDetails = `Customer cancelled order ${normalizedOrderId}. Reason: ${normalizedReason}.`;
  const { order: orderSnapshot, error: orderLookupError } = await fetchOrderSnapshotForRefund(normalizedOrderId);

  if (orderLookupError) {
    return {
      success: false,
      error: {
        message: orderLookupError?.message ?? "Unable to load order before cancellation.",
      },
      data: null,
    };
  }

  const currentStatusText = String(orderSnapshot?.order_status ?? orderSnapshot?.status ?? "").trim().toLowerCase();
  if (/(cancel|void|reject|fail|refund)/.test(currentStatusText)) {
    return {
      success: false,
      error: {
        message: "This order is already cancelled or closed.",
      },
      data: orderSnapshot ?? null,
    };
  }
  if (/(complete|deliver|closed)/.test(currentStatusText)) {
    return {
      success: false,
      error: {
        message: "Completed orders cannot be cancelled.",
      },
      data: orderSnapshot ?? null,
    };
  }

  const payload = {
    status: "cancelled",
    order_status: "cancelled",
    rider_status: "cancelled_by_customer",
    processing_status: "cancelled",
    kitchen_status: "cancelled",
    cancellation_reason: normalizedReason,
    cancelled_by: "customer",
    cancelled_at: nowIso,
    updated_at: nowIso,
  };

  const updateResult = await updateOrderWithSchemaFallback(normalizedOrderId, payload);
  if (!updateResult?.success || updateResult?.error) {
    return updateResult;
  }

  if (options?.restockInventory === false) {
    await logUserActivity(logAction, logTarget, `${baseLogDetails} Inventory restock: skipped.`);
    return updateResult;
  }

  const itemsForRestock = extractOrderItemsForInventoryAdjustment(orderSnapshot ?? updateResult?.data ?? null);
  if (itemsForRestock.length === 0) {
    await logUserActivity(
      logAction,
      logTarget,
      `${baseLogDetails} Inventory restock: no order items found to restock.`,
    );
    return {
      ...updateResult,
      warning: "Order cancelled, but no order items were found to restock in inventory_items.",
    };
  }

  const restockResult = await autoRestockInventoryForCustomerOrder(itemsForRestock);
  const warningMessages = Array.isArray(restockResult?.warnings)
    ? restockResult.warnings.map((message) => String(message ?? "").trim()).filter(Boolean)
    : [];

  if (warningMessages.length > 0) {
    await logUserActivity(
      logAction,
      logTarget,
      `${baseLogDetails} Inventory restock completed with warnings: ${warningMessages.join(" ")}`,
    );
    return {
      ...updateResult,
      warning: warningMessages.join(" "),
    };
  }

  await logUserActivity(logAction, logTarget, `${baseLogDetails} Inventory restock: completed.`);
  return updateResult;
}

export async function markRiderNavigationStarted(orderId) {
  if (!supabase) {
    return {
      success: false,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  return updateOrderWithSchemaFallback(orderId, {
    rider_status: "navigation_started",
    status: "in_transit",
    order_status: "in_transit",
    updated_at: new Date().toISOString(),
  });
}

export async function updateRiderLiveLocation(
  orderId,
  { latitude, longitude, accuracy = null, capturedAt = null, riderName = "" } = {},
) {
  if (!supabase) {
    return {
      success: false,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedOrderId = normalizeOrderIdentifier(orderId);
  if (!normalizedOrderId) {
    return {
      success: false,
      error: {
        message: "Invalid order ID.",
      },
      data: null,
    };
  }

  const riderLatitude = parseGeoCoordinate(latitude, -90, 90);
  const riderLongitude = parseGeoCoordinate(longitude, -180, 180);

  if (riderLatitude === null || riderLongitude === null) {
    return {
      success: false,
      error: {
        message: "Invalid rider GPS coordinates.",
      },
      data: null,
    };
  }

  const accuracyValue = Number(accuracy);
  const normalizedAccuracy =
    Number.isFinite(accuracyValue) && accuracyValue > 0 ? Number(accuracyValue.toFixed(1)) : null;
  const capturedTimestamp = new Date(capturedAt ?? "").getTime();
  const capturedIso = Number.isFinite(capturedTimestamp)
    ? new Date(capturedTimestamp).toISOString()
    : new Date().toISOString();
  const livePinText = `${riderLatitude.toFixed(6)},${riderLongitude.toFixed(6)}`;
  const normalizedRiderName = String(riderName ?? "").trim();

  const payload = {
    rider_live_pin: livePinText,
    rider_current_location: livePinText,
    rider_live_location: livePinText,
    rider_pin_location: livePinText,
    rider_lat: riderLatitude,
    rider_lng: riderLongitude,
    rider_latitude: riderLatitude,
    rider_longitude: riderLongitude,
    rider_live_latitude: riderLatitude,
    rider_live_longitude: riderLongitude,
    rider_location_accuracy_meters: normalizedAccuracy,
    rider_location_captured_at: capturedIso,
    rider_location_shared: true,
    rider_tracking_enabled: true,
    // Fallback generic location column for schemas without rider-specific columns.
    current_location: livePinText,
    updated_at: new Date().toISOString(),
  };

  if (normalizedRiderName) {
    payload.rider_name = normalizedRiderName;
    payload.assigned_rider_name = normalizedRiderName;
  }

  return updateOrderWithSchemaFallback(normalizedOrderId, payload);
}

export async function markRiderDeliveryCompleted(orderId) {
  if (!supabase) {
    return {
      success: false,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const nowIso = new Date().toISOString();
  return updateOrderWithSchemaFallback(orderId, {
    rider_status: "delivery_completed",
    status: "completed_delivery",
    order_status: "completed_delivery",
    payment_status: "paid",
    paymentStatus: "paid",
    is_paid: true,
    paid_at: nowIso,
    delivered_at: nowIso,
    completed_at: nowIso,
    updated_at: nowIso,
  });
}

export async function saveDeliverySubtotalToOrder(orderId, subtotalAmount) {
  if (!supabase) {
    return {
      success: false,
      error: {
        message: "Supabase is not configured.",
      },
      data: null,
    };
  }

  const normalizedSubtotalAmount = toCurrencyNumber(subtotalAmount);
  if (normalizedSubtotalAmount <= 0) {
    return {
      success: false,
      error: {
        message: "Subtotal amount must be greater than zero.",
      },
      data: null,
    };
  }

  const roundedSubtotal = Number(normalizedSubtotalAmount.toFixed(2));
  const nowIso = new Date().toISOString();
  return updateOrderWithSchemaFallback(orderId, {
    subtotal: roundedSubtotal,
    subtotal_amount: roundedSubtotal,
    delivered_total_amount: roundedSubtotal,
    updated_at: nowIso,
  });
}

export async function saveDeliveryProofToOrder(orderId, proofImageBase64) {
  if (!supabase) {
    return {
      success: false,
      error: {
        message: "Supabase is not configured.",
      },
      data: null,
    };
  }

  const normalizedProof = String(proofImageBase64 ?? "").trim();
  if (!normalizedProof) {
    return {
      success: false,
      error: {
        message: "Delivery proof image is required.",
      },
      data: null,
    };
  }

  const nowIso = new Date().toISOString();
  return updateOrderWithSchemaFallback(orderId, {
    proof_of_delivery: normalizedProof,
    proof_delivery: normalizedProof,
    prof_delivery: normalizedProof,
    delivered_proof_captured_at: nowIso,
    updated_at: nowIso,
  });
}

export async function saveDeliverySubtotalToOrderItems(orderId, subtotalAmount) {
  if (!supabase) {
    return {
      success: false,
      error: {
        message: "Supabase is not configured.",
      },
      rowsAffected: 0,
    };
  }

  const normalizedOrderId = normalizeOrderIdentifier(orderId);
  const normalizedSubtotalAmount = toCurrencyNumber(subtotalAmount);

  if (!normalizedOrderId) {
    return {
      success: false,
      error: {
        message: "Invalid order ID.",
      },
      rowsAffected: 0,
    };
  }

  if (normalizedSubtotalAmount <= 0) {
    return {
      success: false,
      error: {
        message: "Subtotal amount must be greater than zero.",
      },
      rowsAffected: 0,
    };
  }

  const nowIso = new Date().toISOString();
  const attempts = [];

  for (const tableName of orderItemTableCandidates) {
    for (const orderIdColumnName of orderItemOrderIdColumnCandidates) {
      let payload = {
        subtotal: Number(normalizedSubtotalAmount.toFixed(2)),
        subtotal_amount: Number(normalizedSubtotalAmount.toFixed(2)),
        sub_total: Number(normalizedSubtotalAmount.toFixed(2)),
        subTotal: Number(normalizedSubtotalAmount.toFixed(2)),
        updated_at: nowIso,
      };

      for (let retry = 0; retry < 20; retry += 1) {
        const { data, error } = await supabase
          .from(tableName)
          .update(payload)
          .eq(orderIdColumnName, normalizedOrderId)
          .select();

        if (!error) {
          const rowsAffected = Array.isArray(data) ? data.length : 0;
          if (rowsAffected > 0) {
            return {
              success: true,
              error: null,
              rowsAffected,
            };
          }
          break;
        }

        if (isSupabaseMissingColumnError(error, orderIdColumnName)) {
          break;
        }

        const strippedPayload = stripUnknownColumnFromPayload(payload, error);
        if (strippedPayload) {
          payload = strippedPayload;
          continue;
        }

        if (!isSupabaseMissingTableError(error, tableName)) {
          attempts.push({
            tableName,
            message: `${orderIdColumnName}: ${error?.message ?? "Unknown error"}`,
          });
        }
        break;
      }
    }

    const insertPayloadCandidates = [
      {
        order_id: normalizedOrderId,
        subtotal: Number(normalizedSubtotalAmount.toFixed(2)),
        subtotal_amount: Number(normalizedSubtotalAmount.toFixed(2)),
        created_at: nowIso,
        updated_at: nowIso,
      },
      {
        orders_id: normalizedOrderId,
        subtotal: Number(normalizedSubtotalAmount.toFixed(2)),
        subtotal_amount: Number(normalizedSubtotalAmount.toFixed(2)),
        created_at: nowIso,
        updated_at: nowIso,
      },
      {
        id_order: normalizedOrderId,
        subtotal: Number(normalizedSubtotalAmount.toFixed(2)),
        subtotal_amount: Number(normalizedSubtotalAmount.toFixed(2)),
        created_at: nowIso,
        updated_at: nowIso,
      },
    ];

    for (const payloadCandidate of insertPayloadCandidates) {
      const { data, error } = await insertOrderItemWithSchemaFallback(tableName, payloadCandidate);

      if (!error) {
        return {
          success: true,
          error: null,
          rowsAffected: Array.isArray(data) ? data.length : 0,
        };
      }

      if (error && !isSupabaseMissingTableError(error, tableName)) {
        attempts.push({
          tableName,
          message: error?.message ?? "Unknown error",
        });
      }
    }
  }

  const attemptSummary = attempts
    .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
    .join(" | ");

  return {
    success: false,
    error: {
      message:
        `Unable to save subtotal to order_items.subtotal. Tried table names ${orderItemTableCandidates.join(", ")}.` +
        (attemptSummary ? ` ${attemptSummary}` : ""),
    },
    rowsAffected: 0,
  };
}

export async function saveDeliveryProofToOrderItems(
  orderId,
  proofImageBase64,
  deliveredTotalAmount = 0,
  deliveredProductName = "",
) {
  if (!supabase) {
    return {
      success: false,
      error: {
        message: "Supabase is not configured.",
      },
      rowsAffected: 0,
    };
  }

  const normalizedOrderId = normalizeOrderIdentifier(orderId);
  const normalizedProof = String(proofImageBase64 ?? "").trim();
  const normalizedDeliveredTotalAmount = toCurrencyNumber(deliveredTotalAmount);
  const normalizedDeliveredProductName = String(deliveredProductName ?? "").trim();

  if (!normalizedOrderId) {
    return {
      success: false,
      error: {
        message: "Invalid order ID.",
      },
      rowsAffected: 0,
    };
  }

  if (!normalizedProof) {
    return {
      success: false,
      error: {
        message: "Delivery proof image is required.",
      },
      rowsAffected: 0,
    };
  }

  const nowIso = new Date().toISOString();
  const attempts = [];

  for (const tableName of orderItemTableCandidates) {
    for (const orderIdColumnName of orderItemOrderIdColumnCandidates) {
      let payload = {
        proof_of_delivery: normalizedProof,
        proof_delivery: normalizedProof,
        prof_delivery: normalizedProof,
        prof_deliver: normalizedProof,
        delivered_proof_captured_at: nowIso,
        proof_captured_at: nowIso,
        proof_uploaded_at: nowIso,
        delivery_proof_status: "captured",
        product_name: normalizedDeliveredProductName,
        product_names: normalizedDeliveredProductName,
        item_name: normalizedDeliveredProductName,
        item_names: normalizedDeliveredProductName,
        menu_name: normalizedDeliveredProductName,
        menu_names: normalizedDeliveredProductName,
        product: normalizedDeliveredProductName,
        products: normalizedDeliveredProductName,
        subtotal_amount: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        subtotal: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        sub_total: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        subTotal: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        total_amount: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        amount: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        item_total: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        line_total: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        delivered_total_amount: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        total_delivery_amount: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        rider_total_amount: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        updated_at: nowIso,
      };

      for (let retry = 0; retry < 20; retry += 1) {
        const { data, error } = await supabase
          .from(tableName)
          .update(payload)
          .eq(orderIdColumnName, normalizedOrderId)
          .select();

        if (!error) {
          const rowsAffected = Array.isArray(data) ? data.length : 0;

          if (rowsAffected > 0) {
            return {
              success: true,
              error: null,
              rowsAffected,
            };
          }

          break;
        }

        if (isSupabaseMissingColumnError(error, orderIdColumnName)) {
          break;
        }

        const strippedPayload = stripUnknownColumnFromPayload(payload, error);
        if (strippedPayload) {
          payload = strippedPayload;
          continue;
        }

        if (!isSupabaseMissingTableError(error, tableName)) {
          attempts.push({
            tableName,
            message: `${orderIdColumnName}: ${error?.message ?? "Unknown error"}`,
          });
        }
        break;
      }
    }

    const insertPayloadCandidates = [
      {
        order_id: normalizedOrderId,
        proof_of_delivery: normalizedProof,
        proof_delivery: normalizedProof,
        prof_delivery: normalizedProof,
        prof_deliver: normalizedProof,
        delivered_proof_captured_at: nowIso,
        proof_captured_at: nowIso,
        proof_uploaded_at: nowIso,
        delivery_proof_status: "captured",
        product_name: normalizedDeliveredProductName,
        product_names: normalizedDeliveredProductName,
        item_name: normalizedDeliveredProductName,
        item_names: normalizedDeliveredProductName,
        menu_name: normalizedDeliveredProductName,
        menu_names: normalizedDeliveredProductName,
        product: normalizedDeliveredProductName,
        products: normalizedDeliveredProductName,
        subtotal_amount: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        subtotal: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        sub_total: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        subTotal: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        total_amount: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        amount: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        item_total: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        line_total: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        delivered_total_amount: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        total_delivery_amount: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        rider_total_amount: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        created_at: nowIso,
        updated_at: nowIso,
      },
      {
        orders_id: normalizedOrderId,
        proof_of_delivery: normalizedProof,
        proof_delivery: normalizedProof,
        prof_delivery: normalizedProof,
        prof_deliver: normalizedProof,
        delivered_proof_captured_at: nowIso,
        proof_captured_at: nowIso,
        proof_uploaded_at: nowIso,
        delivery_proof_status: "captured",
        product_name: normalizedDeliveredProductName,
        product_names: normalizedDeliveredProductName,
        item_name: normalizedDeliveredProductName,
        item_names: normalizedDeliveredProductName,
        menu_name: normalizedDeliveredProductName,
        menu_names: normalizedDeliveredProductName,
        product: normalizedDeliveredProductName,
        products: normalizedDeliveredProductName,
        subtotal_amount: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        subtotal: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        sub_total: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        subTotal: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        total_amount: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        amount: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        item_total: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        line_total: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        delivered_total_amount: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        total_delivery_amount: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        rider_total_amount: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        created_at: nowIso,
        updated_at: nowIso,
      },
      {
        id_order: normalizedOrderId,
        proof_of_delivery: normalizedProof,
        proof_delivery: normalizedProof,
        prof_delivery: normalizedProof,
        prof_deliver: normalizedProof,
        delivered_proof_captured_at: nowIso,
        proof_captured_at: nowIso,
        proof_uploaded_at: nowIso,
        delivery_proof_status: "captured",
        product_name: normalizedDeliveredProductName,
        product_names: normalizedDeliveredProductName,
        item_name: normalizedDeliveredProductName,
        item_names: normalizedDeliveredProductName,
        menu_name: normalizedDeliveredProductName,
        menu_names: normalizedDeliveredProductName,
        product: normalizedDeliveredProductName,
        products: normalizedDeliveredProductName,
        subtotal_amount: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        subtotal: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        sub_total: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        subTotal: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        total_amount: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        amount: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        item_total: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        line_total: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        delivered_total_amount: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        total_delivery_amount: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        rider_total_amount: Number(normalizedDeliveredTotalAmount.toFixed(2)),
        created_at: nowIso,
        updated_at: nowIso,
      },
    ];

    for (const payloadCandidate of insertPayloadCandidates) {
      const { data, error } = await insertOrderItemWithSchemaFallback(tableName, payloadCandidate);

      if (!error) {
        return {
          success: true,
          error: null,
          rowsAffected: Array.isArray(data) ? data.length : 0,
        };
      }

      if (error && !isSupabaseMissingTableError(error, tableName)) {
        attempts.push({
          tableName,
          message: error?.message ?? "Unknown error",
        });
      }
    }
  }

  const attemptSummary = attempts
    .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
    .join(" | ");

  return {
    success: false,
    error: {
      message:
        `Unable to save delivery proof to order_items. Tried table names ${orderItemTableCandidates.join(", ")}.` +
        (attemptSummary ? ` ${attemptSummary}` : ""),
    },
    rowsAffected: 0,
  };
}

export async function submitRiderDelayNote(orderId, noteText, riderName = "") {
  if (!supabase) {
    return {
      success: false,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedNote = String(noteText ?? "").trim();

  if (!normalizedNote) {
    return {
      success: false,
      error: {
        message: "Delay note cannot be empty.",
      },
    };
  }

  const riderPrefix = String(riderName ?? "").trim();
  const adminReadableNote = riderPrefix ? `${riderPrefix}: ${normalizedNote}` : normalizedNote;

  return updateOrderWithSchemaFallback(orderId, {
    rider_status: "pickup_delay_reported",
    admin_note: adminReadableNote,
    rider_note: normalizedNote,
    logistics_note: normalizedNote,
    delay_reason: normalizedNote,
    updated_at: new Date().toISOString(),
  });
}

export async function fetchRecentOrders(limit = 10, offset = 0) {
  if (!supabase) {
    return {
      orders: [],
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const attempts = [];
  const selectQuery = "*, customer(*), customers(*), user(*), users(*), profile(*), profiles(*), client(*), clients(*), account(*), accounts(*)";
  const normalizeIdentifier = (value) => {
    if (typeof value === "number" && Number.isFinite(value)) {
      return String(value);
    }

    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }

    return "";
  };

  const toRelationRows = (value) => {
    if (Array.isArray(value)) {
      return value.filter((entry) => entry && typeof entry === "object");
    }

    if (value && typeof value === "object") {
      return [value];
    }

    return [];
  };

  const resolveLinkedUserId = (row) => {
    const directCandidates = [
      row?.user_id,
      row?.users_id,
      row?.id_user,
      row?.userId,
      row?.customer_user_id,
      row?.customerUserId,
      row?.account_user_id,
      row?.accountUserId,
      row?.customer_id,
      row?.customers_id,
      row?.account_id,
    ];

    for (const candidate of directCandidates) {
      const normalized = normalizeIdentifier(candidate);
      if (normalized) {
        return normalized;
      }
    }

    const relationCandidates = [
      row?.users,
      row?.user,
      row?.customer,
      row?.customers,
      row?.account,
      row?.accounts,
      row?.profile,
      row?.profiles,
    ];

    for (const relationValue of relationCandidates) {
      const rows = toRelationRows(relationValue);
      for (const relationRow of rows) {
        const relationId = normalizeIdentifier(
          relationRow?.id ??
            relationRow?.user_id ??
            relationRow?.users_id ??
            relationRow?.id_user ??
            relationRow?.customer_id,
        );
        if (relationId) {
          return relationId;
        }
      }
    }

    return "";
  };

  const enrichOrdersWithUsersPhone = async (rows) => {
    const sourceRows = Array.isArray(rows) ? rows : [];
    if (sourceRows.length === 0) {
      return sourceRows;
    }

    const linkedUserIds = Array.from(
      new Set(
        sourceRows
          .map((row) => resolveLinkedUserId(row))
          .filter(Boolean),
      ),
    );

    if (linkedUserIds.length === 0) {
      return sourceRows;
    }

    const usersById = new Map();
    const userIdColumns = ["id", "user_id"];

    for (const userIdColumn of userIdColumns) {
      const { data: usersData, error: usersError } = await supabase
        .from("users")
        .select("id, user_id, phone, mobile_number, phone_number, contact_number")
        .in(userIdColumn, linkedUserIds);

      if (usersError || !Array.isArray(usersData)) {
        continue;
      }

      for (const userRow of usersData) {
        const keyCandidates = [userRow?.id, userRow?.user_id];
        for (const keyCandidate of keyCandidates) {
          const normalizedKey = normalizeIdentifier(keyCandidate);
          if (normalizedKey && !usersById.has(normalizedKey)) {
            usersById.set(normalizedKey, userRow);
          }
        }
      }
    }

    if (usersById.size === 0) {
      return sourceRows;
    }

    return sourceRows.map((row) => {
      const linkedUserId = resolveLinkedUserId(row);
      const matchedUser = linkedUserId ? usersById.get(normalizeIdentifier(linkedUserId)) : null;
      if (!matchedUser) {
        return row;
      }

      const existingUsers = row?.users;
      const mergedUsers =
        existingUsers && typeof existingUsers === "object" && !Array.isArray(existingUsers)
          ? { ...existingUsers, ...matchedUser }
          : matchedUser;

      return {
        ...row,
        users: mergedUsers,
        users_phone: matchedUser?.phone ?? matchedUser?.phone_number ?? matchedUser?.mobile_number ?? null,
      };
    });
  };

  for (const tableName of orderTableCandidates) {
    for (const dateColumn of orderDateColumnCandidates) {
      try {
        // Try with relationship joins first
        let result = await supabase
          .from(tableName)
          .select(selectQuery)
          .order(dateColumn, { ascending: false })
          .range(offset, offset + limit - 1);

        // If relationship select fails, try basic select
        if (result.error && result.error.message?.includes("relationship")) {
          result = await supabase
            .from(tableName)
            .select("*")
            .order(dateColumn, { ascending: false })
            .range(offset, offset + limit - 1);
        }

        const { data, error } = result;

        if (error) {
          if (error.message?.includes("column") || error.message?.includes("does not exist")) {
            continue;
          }
          attempts.push({ tableName, message: error.message, column: dateColumn });
          continue;
        }

        if (Array.isArray(data)) {
          console.log(`✅ Successfully loaded ${data.length} orders from "${tableName}" using column "${dateColumn}"`);
          return {
            orders: await enrichOrdersWithUsersPhone(data),
            error: null,
          };
        }
      } catch (err) {
        attempts.push({ tableName, message: err.message, column: dateColumn });
      }
    }
  }

  const attemptSummary = attempts
    .map((a) => `${a.tableName}.${a.column}: ${a.message}`)
    .slice(0, 3)
    .join(" | ");

  return {
    orders: [],
    error: {
      message: `Unable to load recent orders. Tried table names ${orderTableCandidates.join(", ")}. ${attemptSummary}`,
    },
  };
}

export async function fetchRiderAdminMessages(limit = 20) {
  if (!supabase) {
    return {
      messages: [],
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedLimit = Math.max(1, Math.floor(toCurrencyNumber(limit)) || 20);
  const queryLimit = Math.max(50, normalizedLimit * 5);
  const attempts = [];
  const allMessages = [];
  const orderColumns = ["updated_at", "created_at", "order_date", "order_id", "id"];

  for (const tableName of orderTableCandidates) {
    let fetchedRows = null;
    let fetchedError = null;

    for (const orderColumn of orderColumns) {
      const { data, error } = await supabase
        .from(tableName)
        .select("*")
        .order(orderColumn, { ascending: false })
        .limit(queryLimit);

      if (!error) {
        fetchedRows = Array.isArray(data) ? data : [];
        fetchedError = null;
        break;
      }

      if (isSupabaseMissingColumnError(error, orderColumn)) {
        fetchedError = error;
        continue;
      }

      fetchedError = error;
      break;
    }

    if (fetchedError) {
      if (!isSupabaseMissingTableError(fetchedError, tableName)) {
        attempts.push({
          tableName,
          message: fetchedError?.message ?? "Unknown error",
        });
      }
      continue;
    }

    const rows = Array.isArray(fetchedRows) ? fetchedRows : [];

    for (const row of rows) {
      const typedRiderMessage =
        [row?.rider_note, row?.logistics_note, row?.delay_reason, row?.note]
          .find((candidate) => typeof candidate === "string" && candidate.trim().length > 0)
          ?.trim() || "";

      if (!typedRiderMessage) {
        continue;
      }

      const updatedTimestamp = new Date(row?.updated_at ?? row?.created_at ?? row?.order_date ?? 0).getTime();

      allMessages.push({
        id: String(row?.order_id ?? row?.id ?? row?.order_id_custom ?? `${tableName}-${Math.random()}`),
        orderId:
          String(row?.order_id_custom ?? "").trim() ||
          (row?.order_id || row?.id ? `#${row.order_id ?? row.id}` : "Unknown Order"),
        riderName: String(row?.rider_name ?? row?.assigned_rider_name ?? row?.rider ?? "Rider").trim() || "Rider",
        riderStatus: String(row?.rider_status ?? row?.status ?? row?.order_status ?? "update").trim() || "update",
        message: typedRiderMessage,
        updatedTimestamp: Number.isFinite(updatedTimestamp) ? updatedTimestamp : 0,
      });
    }
  }

  if (allMessages.length > 0) {
    const deduped = [];
    const seenSignatures = new Set();

    for (const messageRow of allMessages.sort((a, b) => b.updatedTimestamp - a.updatedTimestamp)) {
      const signature = `${messageRow.orderId}-${messageRow.riderName}-${messageRow.message}`;
      if (seenSignatures.has(signature)) {
        continue;
      }

      seenSignatures.add(signature);
      deduped.push(messageRow);
    }

    return {
      messages: deduped.slice(0, normalizedLimit),
      error: null,
    };
  }

  if (attempts.length > 0) {
    const attemptSummary = attempts
      .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
      .join(" | ");

    return {
      messages: [],
      error: {
        message:
          `Unable to load rider messages. Tried table names ${orderTableCandidates.join(", ")}.` +
          (attemptSummary ? ` ${attemptSummary}` : ""),
      },
    };
  }

  return {
    messages: [],
    error: null,
  };
}

export async function fetchOrdersByFilter(filterType = "all") {
  const normalizedFilterType = String(filterType ?? "").trim().toLowerCase();
  const canonicalFilterType =
    normalizedFilterType === "all activity" || normalizedFilterType === "all_activity"
      ? "all"
      : normalizedFilterType === "complete"
        ? "completed"
        : normalizedFilterType;

  const { orders, error } = await fetchRecentOrders(500, 0);
  if (error) {
    return {
      orders: [],
      error,
    };
  }

  const sourceRows = Array.isArray(orders) ? orders : [];

  if (canonicalFilterType === "all") {
    return {
      orders: sourceRows,
      error: null,
    };
  }

  const isSameLocalDay = (dateValue, referenceDate) => {
    if (!(dateValue instanceof Date) || Number.isNaN(dateValue.getTime())) {
      return false;
    }

    return (
      dateValue.getFullYear() === referenceDate.getFullYear() &&
      dateValue.getMonth() === referenceDate.getMonth() &&
      dateValue.getDate() === referenceDate.getDate()
    );
  };

  const now = new Date();
  const includesAnyKeyword = (haystack, keywords = []) => {
    const normalizedHaystack = String(haystack ?? "").toLowerCase();
    return keywords.some((keyword) => normalizedHaystack.includes(String(keyword ?? "").toLowerCase()));
  };

  const resolveOrderTimestamp = (orderRow) => {
    const dateCandidates = [...orderDateColumnCandidates, "updated_at", "created_at", "order_date"];
    for (const columnName of dateCandidates) {
      const rawValue = getRecordFieldValue(orderRow, columnName);
      if (!rawValue) {
        continue;
      }

      const parsedDate = new Date(rawValue);
      if (!Number.isNaN(parsedDate.getTime())) {
        return parsedDate;
      }
    }

    return null;
  };

  const filteredRows = sourceRows.filter((orderRow) => {
    const statusText = [
      getRecordFieldValue(orderRow, "status"),
      getRecordFieldValue(orderRow, "order_status"),
      getRecordFieldValue(orderRow, "payment_status"),
      getRecordFieldValue(orderRow, "rider_status"),
    ]
      .map((value) => String(value ?? "").trim().toLowerCase())
      .filter(Boolean)
      .join(" ");

    if (canonicalFilterType === "today") {
      const resolvedDate = resolveOrderTimestamp(orderRow);
      return isSameLocalDay(resolvedDate, now);
    }

    if (canonicalFilterType === "pending") {
      return includesAnyKeyword(statusText, [
        "pending",
        "preparing",
        "processing",
        "queued",
        "waiting_assignment",
      ]);
    }

    if (canonicalFilterType === "transit") {
      return includesAnyKeyword(statusText, [
        "transit",
        "in_transit",
        "delivering",
        "out_for_delivery",
        "dispatch",
      ]);
    }

    if (canonicalFilterType === "completed") {
      return includesAnyKeyword(statusText, [
        "completed",
        "delivered",
        "complete_delivery",
        "completed_delivery",
        "delivery_completed",
        "fulfilled",
        "closed",
      ]);
    }

    if (canonicalFilterType === "refunded") {
      return includesAnyKeyword(statusText, [
        "refund",
        "refunded",
        "refund_requested",
        "disputed",
      ]);
    }

    return true;
  });

  const sortedRows = filteredRows.sort((first, second) => {
    const firstDate = resolveOrderTimestamp(first);
    const secondDate = resolveOrderTimestamp(second);
    const firstTime = firstDate?.getTime?.() ?? 0;
    const secondTime = secondDate?.getTime?.() ?? 0;
    return secondTime - firstTime;
  });

  return {
    orders: sortedRows.slice(0, 200),
    error: null,
  };
}

// Fetch orders assigned to a specific rider
export async function fetchRiderAssignedOrders(riderUserId) {
  if (!supabase) {
    return {
      orders: [],
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedRiderUserId = normalizeOrderIdentifier(riderUserId);
  if (normalizedRiderUserId === null) {
    return {
      orders: [],
      error: {
        message: "Invalid rider user ID.",
      },
    };
  }

  console.log(`🔄 Fetching rider deliveries for rider user_id: ${normalizedRiderUserId}`);

  try {
    let riderLookupResult = await supabase
      .from("riders")
      .select("*")
      .eq("user_id", normalizedRiderUserId)
      .limit(1);

    if (riderLookupResult.error && isSupabaseMissingColumnError(riderLookupResult.error, "user_id")) {
      riderLookupResult = await supabase
        .from("riders")
        .select("*")
        .eq("rider_id", normalizedRiderUserId)
        .limit(1);
    }

    if (!riderLookupResult.error && (!Array.isArray(riderLookupResult.data) || riderLookupResult.data.length === 0)) {
      const fallbackByRiderId = await supabase
        .from("riders")
        .select("*")
        .eq("rider_id", normalizedRiderUserId)
        .limit(1);

      if (!fallbackByRiderId.error && Array.isArray(fallbackByRiderId.data) && fallbackByRiderId.data.length > 0) {
        riderLookupResult = fallbackByRiderId;
      }
    }

    const riderData = Array.isArray(riderLookupResult.data) ? riderLookupResult.data : [];
    const riderError = riderLookupResult.error;
    const riderRow = riderData[0] ?? null;

    if (riderError) {
      console.warn(
        "Rider profile lookup failed; continuing with rider user ID fallback:",
        riderError?.message ?? riderError,
      );
    } else if (riderData.length === 0) {
      console.log("No rider row found; continuing with rider user ID fallback:", riderUserId);
    }
    const actualRiderId = normalizeOrderIdentifier(
      riderRow?.rider_id ?? riderRow?.id ?? normalizedRiderUserId,
    );
    console.log(`📍 Dispatch rider_id resolved to: ${actualRiderId}`);

    // Broadcast open customer delivery orders to all riders.

    const orderSelectCandidates = [
      "*, customer(*), customers(*), user(*), users(*), profile(*), profiles(*)",
      "*",
    ];
    const orderSortColumns = ["order_date", "created_at", "updated_at", "id"];
    let fetchedOrders = null;
    let ordersError = null;

    for (const selectColumns of orderSelectCandidates) {
      for (const sortColumn of orderSortColumns) {
        const result = await supabase
          .from("orders")
          .select(selectColumns)
          .order(sortColumn, { ascending: false })
          .limit(400);

        if (!result.error) {
          fetchedOrders = Array.isArray(result.data) ? result.data : [];
          ordersError = null;
          break;
        }

        ordersError = result.error;

        if (isSupabaseMissingColumnError(result.error, sortColumn)) {
          continue;
        }

        break;
      }

      if (fetchedOrders !== null) {
        break;
      }
    }

    if (fetchedOrders === null) {
      const fallbackResult = await supabase
        .from("orders")
        .select("*")
        .limit(400);

      if (!fallbackResult.error) {
        fetchedOrders = Array.isArray(fallbackResult.data) ? fallbackResult.data : [];
        ordersError = null;
      } else {
        ordersError = fallbackResult.error;
      }
    }

    if (ordersError) {
      console.error("❌ Error fetching rider orders:", ordersError);
      return {
        orders: [],
        error: { message: ordersError.message },
      };
    }

    const visibleOrders = [];
    const seenOrderIds = new Set();
    const normalizedActualRiderId = normalizeOrderIdentifier(actualRiderId);

    for (const orderRow of fetchedOrders ?? []) {
      const normalizedOrderId = normalizeOrderIdentifier(orderRow?.order_id ?? orderRow?.id);
      if (normalizedOrderId === null) {
        continue;
      }

      const orderDedupeKey = String(normalizedOrderId);
      if (seenOrderIds.has(orderDedupeKey)) {
        continue;
      }

      if (isTerminalOrderForRider(orderRow)) {
        continue;
      }

      if (!isOnlineDeliveryOrderForRider(orderRow)) {
        continue;
      }

      const assignedRiderId = resolveOrderAssignedRiderId(orderRow);
      const isAssignedToCurrentRider =
        assignedRiderId !== null &&
        normalizedActualRiderId !== null &&
        String(assignedRiderId) === String(normalizedActualRiderId);
      const isAssignedToOtherRider =
        assignedRiderId !== null && !isAssignedToCurrentRider;
      if (isAssignedToOtherRider) {
        continue;
      }

      if (isAssignedToCurrentRider) {
        seenOrderIds.add(orderDedupeKey);
        visibleOrders.push({
          ...orderRow,
          _viewer_rider_id: normalizedActualRiderId,
          _dispatch_scope: "assigned",
        });
        continue;
      }

      const riderStatus = normalizeStatusValue(orderRow?.rider_status);
      const orderStatus = normalizeStatusValue(orderRow?.status ?? orderRow?.order_status);
      const isWaitingAssignment = riderStatus.includes("waiting_assignment");
      const looksOpenForDispatch =
        !riderStatus ||
        riderStatus.includes("pending") ||
        riderStatus.includes("waiting") ||
        orderStatus.includes("pending") ||
        orderStatus.includes("assigned") ||
        orderStatus.includes("processing") ||
        orderStatus.includes("preparing");

      if (!isWaitingAssignment && !looksOpenForDispatch) {
        continue;
      }

      seenOrderIds.add(orderDedupeKey);
      visibleOrders.push({
        ...orderRow,
        _viewer_rider_id: normalizedActualRiderId,
        _dispatch_scope: "all_riders_open_dispatch",
      });
    }

    visibleOrders.sort(
      (firstOrder, secondOrder) =>
        resolveOrderTimestamp(secondOrder) - resolveOrderTimestamp(firstOrder),
    );

    console.log(`✅ Visible rider orders: ${visibleOrders.length}`);
    return {
      orders: visibleOrders,
      error: null,
    };
  } catch (err) {
    console.error("❌ Exception fetching rider orders:", err);
    return {
      orders: [],
      error: { message: err.message ?? "Failed to fetch assigned orders" },
    };
  }
}

export async function fetchInventoryItems({
  fallbackToMenu = true,
  preferredTableName = "",
  strictTable = false,
} = {}) {
  const normalizedPreferredTableName = String(preferredTableName ?? "").trim();
  const cacheKey = `fetchInventoryItems:${Number(fallbackToMenu)}:${normalizedPreferredTableName}:${Number(strictTable)}`;

  return runCachedQuery(
    cacheKey,
    async () => {
      if (!supabase) {
        return {
          items: [],
          error: {
            message: "Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file.",
          },
        };
      }

      const normalizedTableCandidates = strictTable && normalizedPreferredTableName
        ? [normalizedPreferredTableName]
        : Array.from(
          new Set([
            normalizedPreferredTableName,
            ...inventoryTableCandidates,
          ].filter(Boolean)),
        );

      const attempts = [];
      const successfulEmptyTables = [];
      const inventorySelectWithRelations =
        "*, Product(*), product(*), menu(*), Menu(*), item(*), Item(*), categories(*), category(*), Category(*), product_category(*)";

      for (const tableName of normalizedTableCandidates) {
        try {
          let result = await supabase
            .from(tableName)
            .select(inventorySelectWithRelations)
            .limit(10000);

          if (result.error) {
            result = await supabase
              .from(tableName)
              .select("*")
              .limit(10000);
          }

          const { data, error } = result;

          if (error) {
            attempts.push({
              tableName,
              message: error?.message ?? "Unknown error",
            });
            continue;
          }

          const rows = Array.isArray(data) ? data : [];

          if (rows.length === 0) {
            successfulEmptyTables.push(tableName);
            continue;
          }

          return {
            items: rows,
            error: null,
          };
        } catch (err) {
          attempts.push({
            tableName,
            message: err?.message ?? String(err),
          });
        }
      }

      if (fallbackToMenu) {
        // Fallback: use menu/product rows when inventory tables are empty or unavailable.
        const menuFallbackResult = await fetchMenuItemsFromSupabaseFallback();
        if (Array.isArray(menuFallbackResult.items) && menuFallbackResult.items.length > 0) {
          return {
            items: menuFallbackResult.items,
            error: null,
          };
        }
      }

      const attemptSummary = attempts
        .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
        .join(" | ");

      if (successfulEmptyTables.length > 0) {
        return {
          items: [],
          error: null,
        };
      }

      return {
        items: [],
        error: {
          message:
            `Unable to load inventory. Tried table names ${normalizedTableCandidates.join(", ")}.` +
            (attemptSummary ? ` ${attemptSummary}` : ""),
        },
      };
    },
    {
      ttlMs: inventoryQueryCacheTtlMs,
      shouldCache: (response) => Array.isArray(response?.items) && !response?.error,
    },
  );
}

export async function fetchInventoryProductItems() {
  if (!supabase) {
    return {
      items: [],
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const attempts = [];
  const itemSelectWithRelations =
    "*, supplier(*), suppliers(*), Supplier(*), vendor(*), vendors(*), Vendors(*)";

  for (const tableName of itemTableCandidates) {
    try {
      let result = await supabase
        .from(tableName)
        .select(itemSelectWithRelations)
        .limit(10000);

      if (result.error) {
        result = await supabase
          .from(tableName)
          .select("*")
          .limit(10000);
      }

      const { data, error } = result;

      if (error) {
        attempts.push({
          tableName,
          message: error?.message ?? "Unknown error",
        });
        continue;
      }

      return {
        items: Array.isArray(data) ? data : [],
        error: null,
      };
    } catch (err) {
      attempts.push({
        tableName,
        message: err?.message ?? String(err),
      });
    }
  }

  const menuFallbackResult = await fetchMenuItemsFromSupabaseFallback();
  if (Array.isArray(menuFallbackResult.items) && menuFallbackResult.items.length > 0) {
    return {
      items: menuFallbackResult.items,
      error: null,
    };
  }

  const attemptSummary = attempts
    .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
    .join(" | ");

  return {
    items: [],
    error: {
      message:
        `Unable to load product items. Tried table names ${itemTableCandidates.join(", ")}.` +
        (attemptSummary ? ` ${attemptSummary}` : ""),
    },
  };
}

function normalizeSupplierOption(row, index = 0) {
  const idCandidates = [
    row?.supplier_id,
    row?.suppliers_id,
    row?.id,
    row?.vendor_id,
    row?.vendors_id,
    row?.user_id,
    row?.users_id,
    row?.id_user,
  ];
  const nameCandidates = [
    row?.supplier_name,
    row?.suppliers_name,
    row?.name,
    row?.full_name,
    row?.company_name,
    row?.vendor_name,
    row?.business_name,
    row?.display_name,
  ];

  const normalizedId =
    idCandidates
      .map((value) => normalizeOrderIdentifier(value))
      .find((value) => value !== null && value !== undefined && String(value).trim() !== "") ??
    `supplier-${index + 1}`;

  const normalizedName =
    nameCandidates
      .map((value) => String(value ?? "").trim())
      .find((value) => Boolean(value)) || `Supplier ${index + 1}`;

  return {
    id: normalizedId,
    name: normalizedName,
    raw: row,
  };
}

export async function fetchSupplierOptions() {
  if (!supabase) {
    return {
      suppliers: [],
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const attempts = [];
  const successfulEmptyTables = [];

  for (const tableName of supplierTableCandidates) {
    try {
      const { data, error } = await supabase
        .from(tableName)
        .select("*")
        .limit(10000);

      if (error) {
        if (!isSupabaseMissingTableError(error, tableName)) {
          attempts.push({
            tableName,
            message: error?.message ?? "Unknown error",
          });
        }
        continue;
      }

      const supplierRows = (Array.isArray(data) ? data : []).map((row, index) => normalizeSupplierOption(row, index));
      if (supplierRows.length === 0) {
        successfulEmptyTables.push(tableName);
        continue;
      }

      const dedupedSuppliers = Array.from(
        new Map(supplierRows.map((row) => [`${String(row.id)}|${row.name.toLowerCase()}`, row])).values(),
      );

      return {
        suppliers: dedupedSuppliers,
        error: null,
      };
    } catch (error) {
      attempts.push({
        tableName,
        message: error?.message ?? String(error),
      });
    }
  }

  // Fallback to users table for projects where suppliers are stored as users with supplier role.
  try {
    const { data, error } = await supabase
      .from("users")
      .select("*")
      .ilike("role_name", "supplier")
      .limit(10000);

    if (!error) {
      const supplierRows = (Array.isArray(data) ? data : []).map((row, index) => normalizeSupplierOption(row, index));
      if (supplierRows.length === 0) {
        return {
          suppliers: [],
          error: null,
        };
      }

      const dedupedSuppliers = Array.from(
        new Map(supplierRows.map((row) => [`${String(row.id)}|${row.name.toLowerCase()}`, row])).values(),
      );

      return {
        suppliers: dedupedSuppliers,
        error: null,
      };
    }

    if (!isSupabaseMissingTableError(error, "users")) {
      attempts.push({
        tableName: "users",
        message: error?.message ?? "Unknown error",
      });
    }
  } catch (error) {
    attempts.push({
      tableName: "users",
      message: error?.message ?? String(error),
    });
  }

  const attemptSummary = attempts
    .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
    .join(" | ");

  if (successfulEmptyTables.length > 0) {
    return {
      suppliers: [],
      error: null,
    };
  }

  return {
    suppliers: [],
    error: {
      message:
        `Unable to load supplier options. Tried table names ${supplierTableCandidates.join(", ")}.` +
        (attemptSummary ? ` ${attemptSummary}` : ""),
    },
  };
}

export async function insertSupplier({
  entityName,
  category = "",
  liaisonName = "",
  status = "active",
  email = "",
  phone = "",
} = {}) {
  if (!supabase) {
    return {
      supplier: null,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedEntityName = String(entityName ?? "").trim();
  const normalizedCategory = String(category ?? "").trim();
  const normalizedLiaisonName = String(liaisonName ?? "").trim();
  const normalizedStatus = String(status ?? "").trim().toLowerCase() === "inactive" ? "inactive" : "active";
  const normalizedEmail = String(email ?? "").trim();
  const normalizedPhone = String(phone ?? "").trim();
  const isActive = normalizedStatus === "active";

  if (!normalizedEntityName) {
    return {
      supplier: null,
      error: {
        message: "Supplier entity name is required.",
      },
    };
  }

  if (!normalizedCategory) {
    return {
      supplier: null,
      error: {
        message: "Product category is required.",
      },
    };
  }

  if (normalizedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return {
      supplier: null,
      error: {
        message: "Please provide a valid email address.",
      },
    };
  }

  const nowIso = new Date().toISOString();
  const payloadCandidates = [
    {
      supplier_name: normalizedEntityName,
      suppliers_name: normalizedEntityName,
      name: normalizedEntityName,
      company_name: normalizedEntityName,
      business_name: normalizedEntityName,
      vendor_name: normalizedEntityName,
      liaison_name: normalizedLiaisonName || null,
      contact_person: normalizedLiaisonName || null,
      liaison: normalizedLiaisonName || null,
      full_name: normalizedLiaisonName || null,
      category: normalizedCategory,
      category_name: normalizedCategory,
      product_category: normalizedCategory,
      item_category: normalizedCategory,
      type: normalizedCategory,
      status: normalizedStatus,
      supplier_status: normalizedStatus,
      active: isActive,
      is_active: isActive,
      enabled: isActive,
      email: normalizedEmail || null,
      contact_email: normalizedEmail || null,
      supplier_email: normalizedEmail || null,
      phone: normalizedPhone || null,
      contact_number: normalizedPhone || null,
      contact_phone: normalizedPhone || null,
      supplier_phone: normalizedPhone || null,
      mobile: normalizedPhone || null,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      supplier_name: normalizedEntityName,
      category: normalizedCategory,
      liaison_name: normalizedLiaisonName || null,
      status: normalizedStatus,
      email: normalizedEmail || null,
      phone: normalizedPhone || null,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      name: normalizedEntityName,
      category: normalizedCategory,
      contact_person: normalizedLiaisonName || null,
      status: normalizedStatus,
      email: normalizedEmail || null,
      phone: normalizedPhone || null,
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const attempts = [];

  for (const tableName of supplierTableCandidates) {
    for (const payloadCandidate of payloadCandidates) {
      const { data, error } = await insertOrderItemWithSchemaFallback(tableName, payloadCandidate);

      if (!error) {
        const insertedRow = Array.isArray(data) && data.length > 0 ? data[0] : payloadCandidate;

        return {
          supplier: normalizeSupplierOption(insertedRow, 0),
          error: null,
        };
      }

      if (isRowLevelSecurityError(error)) {
        return {
          supplier: null,
          error: {
            message:
              `Unable to create supplier because Row Level Security is blocking INSERT on "${tableName}". ` +
              "Please add an INSERT policy for the current role.",
          },
        };
      }

      const normalizedErrorMessage = String(error?.message ?? "").toLowerCase();
      if (normalizedErrorMessage.includes("duplicate key")) {
        return {
          supplier: null,
          error: {
            message: "Supplier already exists. Please use a unique supplier record.",
          },
        };
      }

      if (!isSupabaseMissingTableError(error, tableName)) {
        attempts.push({
          tableName,
          message: error?.message ?? "Unknown error",
        });
      }
    }
  }

  const attemptSummary = attempts
    .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
    .join(" | ");

  return {
    supplier: null,
    error: {
      message:
        `Unable to save supplier. Tried table names ${supplierTableCandidates.join(", ")}.` +
        (attemptSummary ? ` ${attemptSummary}` : ""),
    },
  };
}

function buildSupplierIdValueCandidates(rawSupplierId) {
  const candidates = [];
  const seen = new Set();

  const addCandidate = (value) => {
    if (value === null || value === undefined) {
      return;
    }

    const textValue = String(value).trim();

    if (!textValue || seen.has(textValue)) {
      return;
    }

    seen.add(textValue);
    candidates.push(textValue);

    const numericValue = Number(textValue);
    if (Number.isFinite(numericValue) && numericValue > 0) {
      candidates.push(numericValue);
    }
  };

  addCandidate(rawSupplierId);
  addCandidate(normalizeOrderIdentifier(rawSupplierId));

  return candidates;
}

export async function updateSupplier({
  supplierId = null,
  currentEntityName = "",
  entityName,
  category = "",
  liaisonName = "",
  status = "active",
  email = "",
  phone = "",
} = {}) {
  if (!supabase) {
    return {
      supplier: null,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedSupplierId = normalizeOrderIdentifier(supplierId);
  const normalizedCurrentEntityName = String(currentEntityName ?? "").trim();
  const normalizedEntityName = String(entityName ?? "").trim();
  const normalizedCategory = String(category ?? "").trim();
  const normalizedLiaisonName = String(liaisonName ?? "").trim();
  const normalizedStatus = String(status ?? "").trim().toLowerCase() === "inactive" ? "inactive" : "active";
  const normalizedEmail = String(email ?? "").trim();
  const normalizedPhone = String(phone ?? "").trim();
  const isActive = normalizedStatus === "active";

  if (!normalizedEntityName) {
    return {
      supplier: null,
      error: {
        message: "Supplier entity name is required.",
      },
    };
  }

  if (!normalizedCategory) {
    return {
      supplier: null,
      error: {
        message: "Product category is required.",
      },
    };
  }

  if (!normalizedSupplierId && !normalizedCurrentEntityName) {
    return {
      supplier: null,
      error: {
        message: "Supplier identifier is required for update.",
      },
    };
  }

  if (normalizedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return {
      supplier: null,
      error: {
        message: "Please provide a valid email address.",
      },
    };
  }

  const nowIso = new Date().toISOString();
  const payloadCandidates = [
    {
      supplier_name: normalizedEntityName,
      suppliers_name: normalizedEntityName,
      name: normalizedEntityName,
      company_name: normalizedEntityName,
      business_name: normalizedEntityName,
      vendor_name: normalizedEntityName,
      liaison_name: normalizedLiaisonName || null,
      contact_person: normalizedLiaisonName || null,
      liaison: normalizedLiaisonName || null,
      full_name: normalizedLiaisonName || null,
      category: normalizedCategory,
      category_name: normalizedCategory,
      product_category: normalizedCategory,
      item_category: normalizedCategory,
      type: normalizedCategory,
      status: normalizedStatus,
      supplier_status: normalizedStatus,
      active: isActive,
      is_active: isActive,
      enabled: isActive,
      email: normalizedEmail || null,
      contact_email: normalizedEmail || null,
      supplier_email: normalizedEmail || null,
      phone: normalizedPhone || null,
      contact_number: normalizedPhone || null,
      contact_phone: normalizedPhone || null,
      supplier_phone: normalizedPhone || null,
      mobile: normalizedPhone || null,
      updated_at: nowIso,
    },
    {
      supplier_name: normalizedEntityName,
      category: normalizedCategory,
      liaison_name: normalizedLiaisonName || null,
      status: normalizedStatus,
      email: normalizedEmail || null,
      phone: normalizedPhone || null,
      updated_at: nowIso,
    },
    {
      name: normalizedEntityName,
      category: normalizedCategory,
      contact_person: normalizedLiaisonName || null,
      status: normalizedStatus,
      email: normalizedEmail || null,
      phone: normalizedPhone || null,
      updated_at: nowIso,
    },
  ];
  const idColumnCandidates = ["supplier_id", "suppliers_id", "id", "vendor_id", "vendors_id", "user_id", "users_id"];
  const nameColumnCandidates = ["supplier_name", "suppliers_name", "name", "company_name", "business_name", "vendor_name", "display_name"];
  const idValueCandidates = buildSupplierIdValueCandidates(normalizedSupplierId);
  const nameValueCandidates = Array.from(new Set([normalizedCurrentEntityName, normalizedEntityName].filter(Boolean)));
  const attempts = [];

  for (const tableName of supplierTableCandidates) {
    for (const idColumnName of idColumnCandidates) {
      for (const idValue of idValueCandidates) {
        let matchedAnyRow = false;

        for (const payloadCandidate of payloadCandidates) {
          const { data, error } = await updateInventoryItemWithSchemaFallback(
            tableName,
            idColumnName,
            idValue,
            payloadCandidate,
          );

          if (!error) {
            const updatedRows = Array.isArray(data) ? data : [];
            if (updatedRows.length > 0) {
              return {
                supplier: normalizeSupplierOption(updatedRows[0], 0),
                error: null,
              };
            }

            matchedAnyRow = true;
            break;
          }

          if (isRowLevelSecurityError(error)) {
            return {
              supplier: null,
              error: {
                message:
                  `Unable to update supplier because Row Level Security is blocking UPDATE on "${tableName}". ` +
                  "Please add an UPDATE policy for the current role.",
              },
            };
          }

          if (
            !isSupabaseMissingTableError(error, tableName) &&
            !isSupabaseMissingColumnError(error, idColumnName)
          ) {
            attempts.push({
              tableName,
              message: `${idColumnName}: ${error?.message ?? "Unknown error"}`,
            });
          }
        }

        if (matchedAnyRow) {
          attempts.push({
            tableName,
            message: `${idColumnName}: No matching row found for value "${idValue}".`,
          });
        }
      }
    }

    for (const nameColumnName of nameColumnCandidates) {
      for (const nameValue of nameValueCandidates) {
        let matchedAnyRow = false;

        for (const payloadCandidate of payloadCandidates) {
          const { data, error } = await updateInventoryItemWithSchemaFallback(
            tableName,
            nameColumnName,
            nameValue,
            payloadCandidate,
          );

          if (!error) {
            const updatedRows = Array.isArray(data) ? data : [];
            if (updatedRows.length > 0) {
              return {
                supplier: normalizeSupplierOption(updatedRows[0], 0),
                error: null,
              };
            }

            matchedAnyRow = true;
            break;
          }

          if (isRowLevelSecurityError(error)) {
            return {
              supplier: null,
              error: {
                message:
                  `Unable to update supplier because Row Level Security is blocking UPDATE on "${tableName}". ` +
                  "Please add an UPDATE policy for the current role.",
              },
            };
          }

          if (
            !isSupabaseMissingTableError(error, tableName) &&
            !isSupabaseMissingColumnError(error, nameColumnName)
          ) {
            attempts.push({
              tableName,
              message: `${nameColumnName}: ${error?.message ?? "Unknown error"}`,
            });
          }
        }

        if (matchedAnyRow) {
          attempts.push({
            tableName,
            message: `${nameColumnName}: No matching row found for value "${nameValue}".`,
          });
        }
      }
    }
  }

  const attemptSummary = attempts
    .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
    .join(" | ");

  return {
    supplier: null,
    error: {
      message:
        `Unable to update supplier. Tried table names ${supplierTableCandidates.join(", ")}.` +
        (attemptSummary ? ` ${attemptSummary}` : ""),
    },
  };
}

export async function deleteSupplier({ supplierId = null, supplierName = "" } = {}) {
  if (!supabase) {
    return {
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedSupplierId = normalizeOrderIdentifier(supplierId);
  const normalizedSupplierName = String(supplierName ?? "").trim();

  if (!normalizedSupplierId && !normalizedSupplierName) {
    return {
      error: {
        message: "Supplier identifier is required for deletion.",
      },
    };
  }

  const idColumnCandidates = ["supplier_id", "suppliers_id", "id", "vendor_id", "vendors_id", "user_id", "users_id"];
  const nameColumnCandidates = ["supplier_name", "suppliers_name", "name", "company_name", "business_name", "vendor_name", "display_name"];
  const idValueCandidates = buildSupplierIdValueCandidates(normalizedSupplierId);
  const attempts = [];

  for (const tableName of supplierTableCandidates) {
    for (const idColumnName of idColumnCandidates) {
      for (const idValue of idValueCandidates) {
        const { data, error } = await supabase
          .from(tableName)
          .delete()
          .eq(idColumnName, idValue)
          .select("*");

        if (error) {
          if (isRowLevelSecurityError(error)) {
            return {
              error: {
                message:
                  `Unable to delete supplier because Row Level Security is blocking DELETE on "${tableName}". ` +
                  "Please add a DELETE policy for the current role.",
              },
            };
          }

          if (
            !isSupabaseMissingTableError(error, tableName) &&
            !isSupabaseMissingColumnError(error, idColumnName)
          ) {
            attempts.push({
              tableName,
              message: `${idColumnName}: ${error?.message ?? "Unknown error"}`,
            });
          }
          continue;
        }

        const deletedRows = Array.isArray(data) ? data : [];
        if (deletedRows.length > 0) {
          return {
            error: null,
          };
        }

        attempts.push({
          tableName,
          message: `${idColumnName}: No matching row found for value "${idValue}".`,
        });
      }
    }

    if (normalizedSupplierName) {
      for (const nameColumnName of nameColumnCandidates) {
        const { data, error } = await supabase
          .from(tableName)
          .delete()
          .eq(nameColumnName, normalizedSupplierName)
          .select("*");

        if (error) {
          if (isRowLevelSecurityError(error)) {
            return {
              error: {
                message:
                  `Unable to delete supplier because Row Level Security is blocking DELETE on "${tableName}". ` +
                  "Please add a DELETE policy for the current role.",
              },
            };
          }

          if (
            !isSupabaseMissingTableError(error, tableName) &&
            !isSupabaseMissingColumnError(error, nameColumnName)
          ) {
            attempts.push({
              tableName,
              message: `${nameColumnName}: ${error?.message ?? "Unknown error"}`,
            });
          }
          continue;
        }

        const deletedRows = Array.isArray(data) ? data : [];
        if (deletedRows.length > 0) {
          return {
            error: null,
          };
        }

        attempts.push({
          tableName,
          message: `${nameColumnName}: No matching row found for value "${normalizedSupplierName}".`,
        });
      }
    }
  }

  const attemptSummary = attempts
    .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
    .join(" | ");

  return {
    error: {
      message:
        `Unable to delete supplier. Tried table names ${supplierTableCandidates.join(", ")}.` +
        (attemptSummary ? ` ${attemptSummary}` : ""),
    },
  };
}

export async function insertInventoryStockItem({
  itemId,
  itemName = "",
  quantity,
  stock = null,
  unit = "",
  categoryId = null,
  categoryName = "",
  arrivalDate = "",
  expirationDate = "",
  notes = "",
  targetTable = "",
} = {}) {
  if (!supabase) {
    return {
      stockEntry: null,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedItemId = normalizeOrderIdentifier(itemId);
  const normalizedItemName = String(itemName ?? "").trim();
  const normalizedUnit = String(unit ?? "").trim();
  const normalizedCategoryId = normalizeOrderIdentifier(categoryId);
  const normalizedCategoryName = String(categoryName ?? "").trim();
  const normalizedArrivalDate = String(arrivalDate ?? "").trim();
  const normalizedExpirationDate = String(expirationDate ?? "").trim();
  const normalizedNotes = String(notes ?? "").trim();
  const normalizedQuantity = toCurrencyNumber(stock ?? quantity);

  if (!normalizedItemId && !normalizedItemName) {
    return {
      stockEntry: null,
      error: {
        message: "Item is required.",
      },
    };
  }

  if (!Number.isFinite(normalizedQuantity) || normalizedQuantity <= 0) {
    return {
      stockEntry: null,
      error: {
        message: "Stock must be greater than zero.",
      },
    };
  }

  const nowIso = new Date().toISOString();
  const arrivalIso =
    normalizedArrivalDate && !Number.isNaN(new Date(`${normalizedArrivalDate}T00:00:00`).getTime())
      ? normalizedArrivalDate
      : null;
  const expirationIso =
    normalizedExpirationDate && !Number.isNaN(new Date(`${normalizedExpirationDate}T00:00:00`).getTime())
      ? normalizedExpirationDate
      : null;
  const quantityValue = Number(normalizedQuantity.toFixed(2));
  const itemIdValue = normalizedItemId ?? null;
  const normalizedTargetTable = String(targetTable ?? "").trim();
  const tableName = normalizedTargetTable || primaryInventoryTableName;
  const payloadCandidates = [
    {
      item_id: itemIdValue,
      product_id: itemIdValue,
      menu_id: itemIdValue,
      sku: itemIdValue ? String(itemIdValue) : null,
      item_name: normalizedItemName || null,
      name: normalizedItemName || null,
      product_name: normalizedItemName || null,
      quantity: quantityValue,
      stock_in: quantityValue,
      current_stock: quantityValue,
      stock: quantityValue,
      unit: normalizedUnit || null,
      category_id: normalizedCategoryId ?? null,
      category_name: normalizedCategoryName || null,
      arrival_date: arrivalIso,
      expiration_date: expirationIso,
      expiry_date: expirationIso,
      exp_date: expirationIso,
      notes: normalizedNotes || null,
      status: quantityValue > 0 ? "In Stock" : null,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      item_id: itemIdValue,
      item_name: normalizedItemName || null,
      stock_in: quantityValue,
      current_stock: quantityValue,
      category_id: normalizedCategoryId ?? null,
      category_name: normalizedCategoryName || null,
      expiration_date: expirationIso,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      item_name: normalizedItemName || null,
      stock_in: quantityValue,
      current_stock: quantityValue,
      category_name: normalizedCategoryName || null,
      expiration_date: expirationIso,
      created_at: nowIso,
    },
  ];
  const attempts = [];

  for (const payloadCandidate of payloadCandidates) {
    console.log("[insertInventoryStockItem] Trying payload:", JSON.stringify(payloadCandidate));
    const { data, error } = await insertOrderItemWithSchemaFallback(tableName, payloadCandidate);

    if (!error) {
      console.log("[insertInventoryStockItem] Success:", data);
      return {
        stockEntry: Array.isArray(data) && data.length > 0 ? data[0] : null,
        error: null,
      };
    }

    console.error("[insertInventoryStockItem] Error:", error?.message);

    if (isRowLevelSecurityError(error)) {
      return {
        stockEntry: null,
        error: {
          message:
            `Unable to add stock because Row Level Security is blocking INSERT on "${tableName}". ` +
            "Please add an INSERT policy for the current role.",
        },
      };
    }

    if (
      isSupabaseTriggerMissingNewFieldError(error, "current_stock") ||
      isSupabaseTriggerMissingNewFieldError(error, "stock_in")
    ) {
      return {
        stockEntry: null,
        error: {
          message:
            `Unable to insert into "${tableName}" because a database trigger references NEW.current_stock or NEW.stock_in, ` +
            "but the table does not expose that field. Run sql/fix-inventory-current-stock-trigger.sql in Supabase SQL Editor.",
        },
      };
    }

    if (isSupabaseDuplicateKeyError(error)) {
      return {
        stockEntry: null,
        error: {
          message:
            `Unable to insert into "${tableName}" due to duplicate key constraint. ` +
            "Please check your primary key/sequence or unique constraints in Supabase.",
        },
      };
    }

    if (!isSupabaseMissingTableError(error, tableName)) {
      attempts.push(error?.message ?? "Unknown error");
    }
  }

  return {
    stockEntry: null,
    error: {
      message:
        `Unable to insert inventory stock row into "${tableName}".` +
        (attempts.length > 0 ? ` ${attempts.join(" | ")}` : ""),
    },
  };
}

export async function updateInventoryStockItem(
  itemIdentifier,
  {
    rowId = null,
    itemName = "",
    quantity = null,
    stock = null,
    unit = "",
    categoryId = null,
    categoryName = "",
    status = "",
    expirationDate = "",
    targetTable = "inventory_items",
  } = {},
) {
  if (!supabase) {
    return {
      stockEntry: null,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedItemIdentifier = normalizeOrderIdentifier(itemIdentifier);
  const normalizedRowId = normalizeOrderIdentifier(rowId);
  const normalizedItemName = String(itemName ?? "").trim();
  const normalizedUnit = String(unit ?? "").trim();
  const normalizedCategoryId = normalizeOrderIdentifier(categoryId);
  const normalizedCategoryName = String(categoryName ?? "").trim();
  const normalizedExpirationDate = String(expirationDate ?? "").trim();
  const normalizedQuantity = toCurrencyNumber(stock ?? quantity);

  if (!normalizedRowId && !normalizedItemIdentifier) {
    return {
      stockEntry: null,
      error: {
        message: "Inventory item identifier is required.",
      },
    };
  }

  if (!Number.isFinite(normalizedQuantity) || normalizedQuantity < 0) {
    return {
      stockEntry: null,
      error: {
        message: "Current stock must be zero or greater.",
      },
    };
  }

  const expirationIso =
    normalizedExpirationDate && !Number.isNaN(new Date(`${normalizedExpirationDate}T00:00:00`).getTime())
      ? normalizedExpirationDate
      : null;
  const quantityValue = Number(normalizedQuantity.toFixed(2));
  const derivedStatus =
    String(status ?? "").trim() || (quantityValue <= 0 ? "Out of Stock" : quantityValue <= 20 ? "Low Stock" : "In Stock");
  const nowIso = new Date().toISOString();
  const normalizedTargetTable = String(targetTable ?? "").trim() || "inventory_items";
  const idColumnCandidates = ["id", "inventory_id", "inventoryId", "item_id", "product_id", "menu_id", "sku", "code"];

  const rawIdValueCandidates = [
    ...buildItemIdValueCandidates(normalizedRowId),
    ...buildItemIdValueCandidates(normalizedItemIdentifier),
  ];
  const idValueCandidates = Array.from(
    new Map(rawIdValueCandidates.map((value) => [`${typeof value}:${String(value)}`, value])).values(),
  );

  if (idValueCandidates.length === 0) {
    return {
      stockEntry: null,
      error: {
        message: "Unable to resolve a valid inventory item identifier.",
      },
    };
  }

  const payloadCandidates = [
    {
      item_name: normalizedItemName || null,
      name: normalizedItemName || null,
      product_name: normalizedItemName || null,
      quantity: quantityValue,
      current_stock: quantityValue,
      stock: quantityValue,
      stock_in: quantityValue,
      unit: normalizedUnit || null,
      unit_name: normalizedUnit || null,
      uom: normalizedUnit || null,
      measurement: normalizedUnit || null,
      measure_unit: normalizedUnit || null,
      category_id: normalizedCategoryId ?? null,
      category_name: normalizedCategoryName || null,
      category: normalizedCategoryName || null,
      item_category: normalizedCategoryName || null,
      status: derivedStatus || null,
      expiration_date: expirationIso,
      expiry_date: expirationIso,
      exp_date: expirationIso,
      updated_at: nowIso,
    },
    {
      current_stock: quantityValue,
      stock: quantityValue,
      quantity: quantityValue,
      unit: normalizedUnit || null,
      category_name: normalizedCategoryName || null,
      status: derivedStatus || null,
      expiration_date: expirationIso,
      updated_at: nowIso,
    },
  ];

  const attempts = [];

  for (const idColumnName of idColumnCandidates) {
    for (const idValue of idValueCandidates) {
      let matchedAnyRow = false;

      for (const payloadCandidate of payloadCandidates) {
        console.log("[updateInventoryStockItem] Trying payload:", JSON.stringify(payloadCandidate));
        const { data, error } = await updateInventoryItemWithSchemaFallback(
          normalizedTargetTable,
          idColumnName,
          idValue,
          payloadCandidate,
        );

        if (!error) {
          console.log("[updateInventoryStockItem] Success:", data);
          const updatedRows = Array.isArray(data) ? data : [];

          if (updatedRows.length > 0) {
            return {
              stockEntry: updatedRows[0],
              error: null,
            };
          }

          matchedAnyRow = true;
          break;
        }

        console.error("[updateInventoryStockItem] Error:", error?.message);

        if (isRowLevelSecurityError(error)) {
          return {
            stockEntry: null,
            error: {
              message:
                `Unable to update stock because Row Level Security is blocking UPDATE on "${normalizedTargetTable}". ` +
                "Please add an UPDATE policy for the current role.",
            },
          };
        }

        if (
          isSupabaseTriggerMissingNewFieldError(error, "current_stock") ||
          isSupabaseTriggerMissingNewFieldError(error, "stock_in")
        ) {
          return {
            stockEntry: null,
            error: {
              message:
                `Unable to update "${normalizedTargetTable}" because a database trigger references NEW.current_stock or NEW.stock_in, ` +
                "but the table does not expose that field. Run sql/fix-inventory-current-stock-trigger.sql in Supabase SQL Editor.",
            },
          };
        }

        if (
          !isSupabaseMissingTableError(error, normalizedTargetTable) &&
          !isSupabaseMissingColumnError(error, idColumnName)
        ) {
          attempts.push(`${idColumnName}: ${error?.message ?? "Unknown error"}`);
        }
      }

      if (matchedAnyRow) {
        attempts.push(`${idColumnName}: No matching row found for value "${idValue}".`);
      }
    }
  }

  return {
    stockEntry: null,
    error: {
      message:
        `Unable to update inventory stock row in "${normalizedTargetTable}".` +
        (attempts.length > 0 ? ` ${attempts.join(" | ")}` : ""),
    },
  };
}

export async function deleteInventoryStockItem(
  itemIdentifier,
  {
    rowId = null,
    targetTable = "inventory_items",
  } = {},
) {
  if (!supabase) {
    return {
      deletedEntry: null,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedItemIdentifier = normalizeOrderIdentifier(itemIdentifier);
  const normalizedRowId = normalizeOrderIdentifier(rowId);

  if (!normalizedRowId && !normalizedItemIdentifier) {
    return {
      deletedEntry: null,
      error: {
        message: "Inventory item identifier is required.",
      },
    };
  }

  const normalizedTargetTable = String(targetTable ?? "").trim() || "inventory_items";
  const idColumnCandidates = ["id", "inventory_id", "inventoryId", "item_id", "product_id", "menu_id", "sku", "code"];
  const rawIdValueCandidates = [
    ...buildItemIdValueCandidates(normalizedRowId),
    ...buildItemIdValueCandidates(normalizedItemIdentifier),
  ];
  const idValueCandidates = Array.from(
    new Map(rawIdValueCandidates.map((value) => [`${typeof value}:${String(value)}`, value])).values(),
  );

  if (idValueCandidates.length === 0) {
    return {
      deletedEntry: null,
      error: {
        message: "Unable to resolve a valid inventory item identifier.",
      },
    };
  }

  const attempts = [];

  for (const idColumnName of idColumnCandidates) {
    for (const idValue of idValueCandidates) {
      const { data, error } = await supabase
        .from(normalizedTargetTable)
        .delete()
        .eq(idColumnName, idValue)
        .select("*");

      if (error) {
        if (isRowLevelSecurityError(error)) {
          return {
            deletedEntry: null,
            error: {
              message:
                `Unable to delete stock because Row Level Security is blocking DELETE on "${normalizedTargetTable}". ` +
                "Please add a DELETE policy for the current role.",
            },
          };
        }

        if (
          !isSupabaseMissingTableError(error, normalizedTargetTable) &&
          !isSupabaseMissingColumnError(error, idColumnName)
        ) {
          attempts.push(`${idColumnName}: ${error?.message ?? "Unknown error"}`);
        }
        continue;
      }

      const deletedRows = Array.isArray(data) ? data : [];
      if (deletedRows.length > 0) {
        return {
          deletedEntry: deletedRows[0],
          error: null,
        };
      }

      attempts.push(`${idColumnName}: No matching row found for value "${idValue}".`);
    }
  }

  return {
    deletedEntry: null,
    error: {
      message:
        `Unable to delete inventory stock row from "${normalizedTargetTable}".` +
        (attempts.length > 0 ? ` ${attempts.join(" | ")}` : ""),
    },
  };
}

export async function insertInventoryProductItem({
  itemName,
  itemPrice,
  unit = "",
  supplierId = null,
  supplierName = "",
} = {}) {
  if (!supabase) {
    return {
      item: null,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedItemName = String(itemName ?? "").trim();
  const normalizedUnit = String(unit ?? "").trim().toUpperCase();
  const normalizedSupplierName = String(supplierName ?? "").trim();
  const normalizedSupplierId = normalizeOrderIdentifier(supplierId);
  const numericPrice = toCurrencyNumber(itemPrice);

  if (!normalizedItemName) {
    return {
      item: null,
      error: {
        message: "Item name is required.",
      },
    };
  }

  if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
    return {
      item: null,
      error: {
        message: "Item price must be greater than zero.",
      },
    };
  }

  if (!normalizedSupplierName && !normalizedSupplierId) {
    return {
      item: null,
      error: {
        message: "Supplier is required.",
      },
    };
  }

  const nowIso = new Date().toISOString();
  const payloadCandidates = [
    {
      item_name: normalizedItemName,
      name: normalizedItemName,
      product_name: normalizedItemName,
      item_price: Number(numericPrice.toFixed(2)),
      price: Number(numericPrice.toFixed(2)),
      unit_price: Number(numericPrice.toFixed(2)),
      selling_price: Number(numericPrice.toFixed(2)),
      unit: normalizedUnit || null,
      unit_name: normalizedUnit || null,
      uom: normalizedUnit || null,
      measure_unit: normalizedUnit || null,
      supplier_id: normalizedSupplierId,
      suppliers_id: normalizedSupplierId,
      vendor_id: normalizedSupplierId,
      supplier: normalizedSupplierName || null,
      suppliers: normalizedSupplierName || null,
      supplier_name: normalizedSupplierName || null,
      suppliers_name: normalizedSupplierName || null,
      vendor_name: normalizedSupplierName || null,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      item_name: normalizedItemName,
      item_price: Number(numericPrice.toFixed(2)),
      unit: normalizedUnit || null,
      unit_name: normalizedUnit || null,
      supplier_id: normalizedSupplierId,
      supplier: normalizedSupplierName || null,
      supplier_name: normalizedSupplierName || null,
      created_at: nowIso,
    },
    {
      name: normalizedItemName,
      price: Number(numericPrice.toFixed(2)),
      unit: normalizedUnit || null,
      supplier: normalizedSupplierName || null,
      supplier_name: normalizedSupplierName || null,
      created_at: nowIso,
    },
  ];

  const attempts = [];

  for (const tableName of itemTableCandidates) {
    for (const payloadCandidate of payloadCandidates) {
      const { data, error } = await insertOrderItemWithSchemaFallback(tableName, payloadCandidate);

      if (!error) {
        const insertedRow = Array.isArray(data) && data.length > 0 ? data[0] : null;
        return {
          item: insertedRow,
          error: null,
        };
      }

      if (isRowLevelSecurityError(error)) {
        return {
          item: null,
          error: {
            message:
              `Unable to add product because Row Level Security is blocking INSERT on "${tableName}". ` +
              "Please add an INSERT policy for the current role.",
          },
        };
      }

      if (!isSupabaseMissingTableError(error, tableName)) {
        attempts.push({
          tableName,
          message: error?.message ?? "Unknown error",
        });
      }
    }
  }

  const attemptSummary = attempts
    .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
    .join(" | ");

  return {
    item: null,
    error: {
      message:
        `Unable to add product item. Tried table names ${itemTableCandidates.join(", ")}.` +
        (attemptSummary ? ` ${attemptSummary}` : ""),
    },
  };
}

function buildItemIdValueCandidates(rawItemId) {
  const candidates = [];
  const seen = new Set();

  const addCandidate = (value) => {
    if (value === null || value === undefined) {
      return;
    }

    const textValue = String(value).trim();

    if (!textValue || seen.has(textValue)) {
      return;
    }

    seen.add(textValue);
    candidates.push(textValue);

    const numericValue = Number(textValue);
    if (Number.isFinite(numericValue) && numericValue > 0) {
      candidates.push(numericValue);
    }
  };

  addCandidate(rawItemId);
  addCandidate(normalizeOrderIdentifier(rawItemId));

  return candidates;
}

async function updateInventoryItemWithSchemaFallback(tableName, idColumnName, idValue, basePayload) {
  let payload = sanitizeInsertPayload(basePayload);
  const maxRetries = Math.max(20, Object.keys(payload).length + 10);
  let lastError = null;

  for (let retry = 0; retry < maxRetries; retry += 1) {
    const { data, error } = await supabase
      .from(tableName)
      .update(payload)
      .eq(idColumnName, idValue)
      .select("*");

    if (!error) {
      return {
        data: Array.isArray(data) ? data : [],
        error: null,
      };
    }

    lastError = error;

    if (isSupabaseMissingColumnError(error, idColumnName)) {
      return {
        data: [],
        error,
      };
    }

    const nextPayload =
      stripUnknownColumnFromPayload(payload, error) ??
      stripNullNotAllowedColumnFromPayload(payload, error);

    if (nextPayload) {
      payload = sanitizeInsertPayload(nextPayload);
      continue;
    }

    return {
      data: [],
      error,
    };
  }

  return {
    data: [],
    error: {
      message:
        `Failed to update item in "${tableName}" after schema fallbacks.` +
        (lastError?.message ? ` Last error: ${lastError.message}` : ""),
    },
  };
}

export async function updateInventoryProductItem(
  itemId,
  {
    itemName,
    itemPrice,
    unit = "",
    supplierId = null,
    supplierName = "",
    categoryName = "",
  } = {},
) {
  if (!supabase) {
    return {
      item: null,
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedItemId = normalizeOrderIdentifier(itemId);
  const normalizedItemName = String(itemName ?? "").trim();
  const normalizedUnit = String(unit ?? "").trim().toUpperCase();
  const normalizedSupplierName = String(supplierName ?? "").trim();
  const normalizedCategoryName = String(categoryName ?? "").trim();
  const normalizedSupplierId = normalizeOrderIdentifier(supplierId);
  const numericPrice = toCurrencyNumber(itemPrice);

  if (!normalizedItemId) {
    return {
      item: null,
      error: {
        message: "Invalid item ID.",
      },
    };
  }

  if (!normalizedItemName) {
    return {
      item: null,
      error: {
        message: "Item name is required.",
      },
    };
  }

  if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
    return {
      item: null,
      error: {
        message: "Item price must be greater than zero.",
      },
    };
  }

  if (!normalizedSupplierName && !normalizedSupplierId) {
    return {
      item: null,
      error: {
        message: "Supplier is required.",
      },
    };
  }

  const nowIso = new Date().toISOString();
  const itemIdColumnCandidates = ["item_id", "id", "product_id", "menu_id", "inventory_id", "sku"];
  const idValueCandidates = buildItemIdValueCandidates(itemId);
  const payloadCandidates = [
    {
      item_name: normalizedItemName,
      name: normalizedItemName,
      product_name: normalizedItemName,
      item_price: Number(numericPrice.toFixed(2)),
      price: Number(numericPrice.toFixed(2)),
      unit_price: Number(numericPrice.toFixed(2)),
      selling_price: Number(numericPrice.toFixed(2)),
      unit: normalizedUnit || null,
      unit_name: normalizedUnit || null,
      uom: normalizedUnit || null,
      measure_unit: normalizedUnit || null,
      category: normalizedCategoryName || null,
      category_name: normalizedCategoryName || null,
      item_category: normalizedCategoryName || null,
      group_name: normalizedCategoryName || null,
      type: normalizedCategoryName || null,
      supplier_id: normalizedSupplierId,
      suppliers_id: normalizedSupplierId,
      vendor_id: normalizedSupplierId,
      supplier: normalizedSupplierName || null,
      suppliers: normalizedSupplierName || null,
      supplier_name: normalizedSupplierName || null,
      suppliers_name: normalizedSupplierName || null,
      vendor_name: normalizedSupplierName || null,
      updated_at: nowIso,
    },
    {
      item_name: normalizedItemName,
      item_price: Number(numericPrice.toFixed(2)),
      unit: normalizedUnit || null,
      unit_name: normalizedUnit || null,
      category: normalizedCategoryName || null,
      category_name: normalizedCategoryName || null,
      item_category: normalizedCategoryName || null,
      supplier_id: normalizedSupplierId,
      supplier: normalizedSupplierName || null,
      supplier_name: normalizedSupplierName || null,
      updated_at: nowIso,
    },
    {
      name: normalizedItemName,
      price: Number(numericPrice.toFixed(2)),
      unit: normalizedUnit || null,
      category: normalizedCategoryName || null,
      category_name: normalizedCategoryName || null,
      supplier: normalizedSupplierName || null,
      supplier_name: normalizedSupplierName || null,
      updated_at: nowIso,
    },
  ];
  const attempts = [];

  for (const tableName of itemTableCandidates) {
    for (const idColumnName of itemIdColumnCandidates) {
      for (const idValue of idValueCandidates) {
        let matchedAnyRow = false;

        for (const payloadCandidate of payloadCandidates) {
          const { data, error } = await updateInventoryItemWithSchemaFallback(
            tableName,
            idColumnName,
            idValue,
            payloadCandidate,
          );

          if (!error) {
            const updatedRows = Array.isArray(data) ? data : [];

            if (updatedRows.length > 0) {
              return {
                item: updatedRows[0],
                error: null,
              };
            }

            matchedAnyRow = true;
            break;
          }

          if (isRowLevelSecurityError(error)) {
            return {
              item: null,
              error: {
                message:
                  `Unable to update product because Row Level Security is blocking UPDATE on "${tableName}". ` +
                  "Please add an UPDATE policy for the current role.",
              },
            };
          }

          if (
            !isSupabaseMissingTableError(error, tableName) &&
            !isSupabaseMissingColumnError(error, idColumnName)
          ) {
            attempts.push({
              tableName,
              message: `${idColumnName}: ${error?.message ?? "Unknown error"}`,
            });
          }
        }

        if (matchedAnyRow) {
          attempts.push({
            tableName,
            message: `${idColumnName}: No matching row found for value "${idValue}".`,
          });
        }
      }
    }
  }

  const attemptSummary = attempts
    .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
    .join(" | ");

  return {
    item: null,
    error: {
      message:
        `Unable to update product item. Tried table names ${itemTableCandidates.join(", ")}.` +
        (attemptSummary ? ` ${attemptSummary}` : ""),
    },
  };
}

export async function deleteInventoryProductItem(itemId) {
  if (!supabase) {
    return {
      error: {
        message: "Supabase is not configured.",
      },
    };
  }

  const normalizedItemId = normalizeOrderIdentifier(itemId);

  if (!normalizedItemId) {
    return {
      error: {
        message: "Invalid item ID.",
      },
    };
  }

  const attempts = [];
  const itemIdColumnCandidates = ["item_id", "id", "product_id", "menu_id", "inventory_id", "sku"];
  const idValueCandidates = buildItemIdValueCandidates(itemId);

  for (const tableName of itemTableCandidates) {
    for (const idColumnName of itemIdColumnCandidates) {
      for (const idValue of idValueCandidates) {
        const { data, error } = await supabase
          .from(tableName)
          .delete()
          .eq(idColumnName, idValue)
          .select("*");

        if (error) {
          if (isRowLevelSecurityError(error)) {
            return {
              error: {
                message:
                  `Unable to delete product because Row Level Security is blocking DELETE on "${tableName}". ` +
                  "Please add a DELETE policy for the current role.",
              },
            };
          }

          if (
            !isSupabaseMissingTableError(error, tableName) &&
            !isSupabaseMissingColumnError(error, idColumnName)
          ) {
            attempts.push({
              tableName,
              message: `${idColumnName}: ${error?.message ?? "Unknown error"}`,
            });
          }
          continue;
        }

        const deletedRows = Array.isArray(data) ? data : [];
        if (deletedRows.length > 0) {
          await logUserActivity("DELETE_CATEGORY", "Inventory", `Deleted category: ${normalizedCurrentName}`);
          return {
            error: null,
          };
        }

        attempts.push({
          tableName,
          message: `${idColumnName}: No matching row found for value "${idValue}".`,
        });
      }
    }
  }

  const attemptSummary = attempts
    .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
    .join(" | ");

  return {
    error: {
      message:
        `Unable to delete product item. Tried table names ${itemTableCandidates.join(", ")}.` +
        (attemptSummary ? ` ${attemptSummary}` : ""),
    },
  };
}

export async function fetchUserLogs(roleFilter = "All") {
  if (!supabase) {
    return { data: [], error: { message: 'Supabase client not initialized' } };
  }

  try {
    let query = supabase
      .from('user_logs')
      .select('*')
      .order('created_at', { ascending: false });

    if (roleFilter && roleFilter.toLowerCase() !== "all") {
      query = query.ilike('role', `%${roleFilter}%`);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching user logs:', error);
      return { data: [], error };
    }

    return { data: data || [], error: null };
  } catch (err) {
      console.error('Exception fetching user logs:', err);
      return { data: [], error: err };
  }
}

export async function insertUserLog({
  userId = null,
  userName = "Unknown",
  role = "Unknown",
  action = "UNKNOWN_ACTION",
  target = "System",
  details = "",
  ipAddress = "Client",
} = {}) {
  if (!supabase) {
    return { error: { message: "Supabase client not initialized" } };
  }

  try {
    const { error } = await supabase.from("user_logs").insert({
      user_id: userId ? String(userId) : null,
      user_name: userName,
      role,
      action,
      target,
      details,
      ip_address: ipAddress,
    });
    if (error) {
      console.error("❌ Failed to insert user log into Supabase:", error.message || error);
    }
    return { error };
  } catch (err) {
    console.error("Exception inserting user log:", err);
    return { error: err };
  }
}

export async function logUserActivity(action, target = "System", details = "", ipAddress = "Client") {
  if (!supabase) {
    return { error: { message: "Supabase client not initialized" } };
  }

  let activeUser = null;
  let role = "System";

  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const adminUser = localStorage.getItem("abc_admin_user");
      const cashierUser = localStorage.getItem("abc_cashier_user");
      const riderUser = localStorage.getItem("abc_rider_user");
      const customerUser = localStorage.getItem("abc_customer_user");
  
      if (adminUser) { activeUser = JSON.parse(adminUser); role = "Admin"; }
      else if (cashierUser) { activeUser = JSON.parse(cashierUser); role = "Cashier"; }
      else if (riderUser) { activeUser = JSON.parse(riderUser); role = "Rider"; }
      else if (customerUser) { activeUser = JSON.parse(customerUser); role = "Customer"; }
    }
  } catch (e) {
    console.warn("Failed to parse user from localStorage", e);
  }

  const userId = activeUser?.id || activeUser?.user_id || null;
  const userName = activeUser
    ? [activeUser.first_name, activeUser.last_name].filter(Boolean).join(" ").trim() || activeUser.name || activeUser.full_name || activeUser.email || "Unknown User"
    : "System";

  try {
    const { error } = await supabase.from("user_logs").insert({
      user_id: userId ? String(userId) : null,
      user_name: userName,
      role,
      action,
      target,
      details,
      ip_address: ipAddress,
    });
    if (error) {
      console.error("❌ Failed to log user activity:", error.message || error);
    }
    return { error };
  } catch (err) {
    console.error("Exception logging user activity:", err);
    return { error: err };
  }
}

export async function fetchReturnRequests() {
  if (!supabase) {
    return { requests: [], error: { message: "Supabase client not initialized" } };
  }

  try {
    const { data, error } = await supabase
      .from('refund_requests')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching return requests from Supabase:', error);
      return { requests: [], error };
    }

    return { requests: data || [], error: null };
  } catch (err) {
    console.error('Exception fetching return requests:', err);
    return { requests: [], error: err };
  }
}

export async function fetchCustomerRefundRequests({ customerEmail = "", limit = 20 } = {}) {
  if (!supabase) {
    return { requests: [], error: { message: "Supabase client not initialized" } };
  }

  const normalizedEmail = String(customerEmail ?? "").trim().toLowerCase();
  const normalizedLimit = Number.isFinite(Number(limit)) ? Math.max(1, Math.floor(Number(limit))) : 20;

  if (!normalizedEmail) {
    return { requests: [], error: null };
  }

  try {
    let usedFallbackEmailFilter = false;
    let result = await supabase
      .from("refund_requests")
      .select("*")
      .ilike("customer_email", normalizedEmail)
      .order("created_at", { ascending: false })
      .limit(normalizedLimit);

    if (result.error && isSupabaseMissingColumnError(result.error, "customer_email")) {
      usedFallbackEmailFilter = true;
      result = await supabase
        .from("refund_requests")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(normalizedLimit);
    }

    const { data, error } = result;

    if (error) {
      return { requests: [], error };
    }

    if (usedFallbackEmailFilter) {
      const filteredRows = (Array.isArray(data) ? data : []).filter(
        (row) => String(row?.customer_email ?? "").trim().toLowerCase() === normalizedEmail,
      );
      return { requests: filteredRows, error: null };
    }

    return { requests: Array.isArray(data) ? data : [], error: null };
  } catch (err) {
    return { requests: [], error: err };
  }
}

function getOrderStatusPayloadFromRefundStatus(refundStatus) {
  const normalizedStatus = String(refundStatus ?? "").trim().toLowerCase();
  const nowIso = new Date().toISOString();

  if (normalizedStatus === "approved") {
    return {
      status: "refunded",
      order_status: "refunded",
      updated_at: nowIso,
    };
  }

  if (normalizedStatus === "rejected" || normalizedStatus === "disputed") {
    return {
      status: "disputed",
      order_status: "disputed",
      updated_at: nowIso,
    };
  }

  return {
    status: "refund_requested",
    order_status: "refund_requested",
    updated_at: nowIso,
  };
}

function normalizeOrderLookupTokens(orderId) {
  const tokens = new Set();
  const rawText = String(orderId ?? "").trim();
  const normalizedId = normalizeOrderIdentifier(orderId);

  if (normalizedId !== null && normalizedId !== undefined) {
    tokens.add(normalizedId);
    tokens.add(String(normalizedId));
  }

  if (rawText) {
    tokens.add(rawText);
    if (rawText.startsWith("#")) {
      tokens.add(rawText.slice(1));
    } else {
      tokens.add(`#${rawText}`);
    }
  }

  return Array.from(tokens).filter((value) => String(value).trim().length > 0);
}

async function fetchOrderSnapshotForRefund(orderId) {
  if (!supabase) {
    return { order: null, error: { message: "Supabase client not initialized" } };
  }

  const idColumns = ["order_id", "id", "reference", "order_reference", "order_id_custom"];
  const lookupTokens = normalizeOrderLookupTokens(orderId);

  for (const tableName of orderTableCandidates) {
    for (const idColumnName of idColumns) {
      for (const token of lookupTokens) {
        const { data, error } = await supabase
          .from(tableName)
          .select("*")
          .eq(idColumnName, token)
          .limit(1);

        if (error) {
          if (
            isSupabaseMissingColumnError(error, idColumnName) ||
            isSupabaseMissingTableError(error, tableName) ||
            isSupabaseInvalidInputSyntaxError(error)
          ) {
            continue;
          }
          return { order: null, error };
        }

        const row = Array.isArray(data) && data.length > 0 ? data[0] : null;
        if (row) {
          return { order: row, error: null };
        }
      }
    }
  }

  return { order: null, error: null };
}

function resolveInventoryActionByReason(reasonValue, selectedAction = "auto") {
  const requestedAction = String(selectedAction ?? "").trim().toLowerCase();
  if (requestedAction && requestedAction !== "auto") {
    return requestedAction;
  }

  const reasonText = String(reasonValue ?? "").trim().toLowerCase();
  if (reasonText.includes("missing")) {
    return "restock";
  }
  if (reasonText.includes("damage") || reasonText.includes("incorrect")) {
    return "waste";
  }
  return "no_change";
}

async function updateRefundRequestWithSchemaFallback(requestId, basePayload) {
  let payload = sanitizeInsertPayload(basePayload);
  let lastError = null;

  for (let retry = 0; retry < 25; retry += 1) {
    const { data, error } = await supabase
      .from("refund_requests")
      .update(payload)
      .eq("id", requestId)
      .select("*")
      .single();

    if (!error) {
      return { request: data ?? null, error: null };
    }

    lastError = error;
    const nextPayload = stripUnknownColumnFromPayload(payload, error) ?? stripNullNotAllowedColumnFromPayload(payload, error);
    if (nextPayload) {
      payload = sanitizeInsertPayload(nextPayload);
      continue;
    }

    return { request: null, error };
  }

  return {
    request: null,
    error: {
      message: lastError?.message ?? "Unable to update refund request.",
    },
  };
}

async function triggerRefundPayout({ order, refundRequest }) {
  const paymentMethod = String(order?.payment_method ?? order?.payment_type ?? order?.channel ?? "").trim().toLowerCase();
  const amount = toCurrencyNumber(refundRequest?.amount);
  const orderId = refundRequest?.order_id ?? order?.order_id ?? order?.id;

  if (!Number.isFinite(amount) || amount <= 0) {
    return {
      payoutStatus: "review_required",
      paymentStatus: "refund_pending",
      message: "Refund amount is invalid and needs manual review.",
    };
  }

  if (!paymentMethod || paymentMethod.includes("cash_on_delivery") || paymentMethod === "cod" || paymentMethod === "cash") {
    return {
      payoutStatus: "manual_required",
      paymentStatus: "refunded",
      message: `COD refund approved for Order ${orderId}. Manual payout required.`,
    };
  }

  if (!refundWebhookUrl) {
    return {
      payoutStatus: "queued",
      paymentStatus: "refunded",
      message: `Refund approved for Order ${orderId}. Gateway webhook is not configured.`,
    };
  }

  try {
    const response = await fetch(refundWebhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        order_id: String(orderId ?? ""),
        amount: Number(amount.toFixed(2)),
        payment_method: paymentMethod,
        customer_email: refundRequest?.customer_email ?? order?.customer_email ?? null,
        reason: refundRequest?.reason ?? null,
      }),
    });

    if (!response.ok) {
      return {
        payoutStatus: "failed",
        paymentStatus: "refund_failed",
        message: `Refund gateway rejected request with status ${response.status}.`,
      };
    }

    return {
      payoutStatus: "sent",
      paymentStatus: "refunded",
      message: `Refund for Order ${orderId} was sent through payment gateway.`,
    };
  } catch (error) {
    return {
      payoutStatus: "failed",
      paymentStatus: "refund_failed",
      message: error?.message || "Refund gateway request failed.",
    };
  }
}

async function sendApprovedRefundCustomerNotification({ refundRequest, payoutMessage = "" }) {
  const orderId = refundRequest?.order_id ?? "Unknown";
  const amount = Number(toCurrencyNumber(refundRequest?.amount) || 0).toFixed(2);
  const customerEmail = String(refundRequest?.customer_email ?? "").trim();
  const notificationMessage = `Great news! Your refund for Order #${orderId} has been approved. The PHP ${amount} will be credited back to your account within 1-3 business days. ${payoutMessage}`.trim();
  let deliverySuffix = "";

  if (customerEmail) {
    const emailResult = await sendNotificationEmail({
      to: [customerEmail],
      subject: `Refund Approved - Order #${orderId}`,
      message: notificationMessage,
      html: `<p>${notificationMessage}</p>`,
    });

    if (emailResult.success) {
      deliverySuffix = " Email delivery: sent.";
    } else {
      deliverySuffix = ` Email delivery failed: ${emailResult?.error?.message || "Unknown error"}.`;
    }
  } else {
    deliverySuffix = " Email delivery skipped: customer email is missing.";
  }

  await logUserActivity(
    "SEND_REFUND_NOTIFICATION",
    "Refunds",
    `Notification prepared for order ${orderId}${customerEmail ? ` (${customerEmail})` : ""}: ${notificationMessage}${deliverySuffix}`,
  );

  return `${notificationMessage}${deliverySuffix}`.trim();
}

function buildOrderRefundSyncPayload({
  refundStatus,
  payoutResult,
  notificationMessage,
  adminNote,
  inventoryAction,
}) {
  const basePayload = getOrderStatusPayloadFromRefundStatus(refundStatus);
  const normalizedStatus = String(refundStatus ?? "").trim().toLowerCase();
  const nowIso = new Date().toISOString();

  if (normalizedStatus !== "approved") {
    return {
      ...basePayload,
      refund_state: normalizedStatus || "pending",
      refund_note: String(adminNote ?? "").trim() || null,
      inventory_action: String(inventoryAction ?? "").trim() || null,
      updated_at: nowIso,
    };
  }

  return {
    ...basePayload,
    payment_status: payoutResult?.paymentStatus ?? "refunded",
    refund_state: "closed",
    refund_payout_status: payoutResult?.payoutStatus ?? "queued",
    refund_payout_message: payoutResult?.message ?? null,
    refund_notification_message: notificationMessage || null,
    refund_notification_sent_at: nowIso,
    closed_at: nowIso,
    notes: String(adminNote ?? "").trim() || null,
    inventory_action: String(inventoryAction ?? "").trim() || null,
    updated_at: nowIso,
  };
}

async function syncOrderStatusFromRefundRequest(orderId, refundStatus, extraPayload = {}) {
  const normalizedOrderId = normalizeOrderIdentifier(orderId);
  if (!normalizedOrderId) {
    return {
      success: false,
      error: {
        message: "Refund request has no valid order ID.",
      },
    };
  }

  return updateOrderWithSchemaFallback(
    normalizedOrderId,
    {
      ...getOrderStatusPayloadFromRefundStatus(refundStatus),
      ...extraPayload,
    },
  );
}

export async function updateReturnRequestStatus(requestId, status, options = {}) {
  if (!supabase) {
    return { success: false, error: { message: "Supabase client not initialized" } };
  }

  try {
    const adminNote = String(options?.adminNote ?? "").trim();
    const normalizedStatus = String(status).trim().toLowerCase();
    const nowIso = new Date().toISOString();

    // Get existing request for reason/amount if not in patch payload
    const { data: currentRequest } = await supabase
      .from("refund_requests")
      .select("*")
      .eq("id", requestId)
      .limit(1)
      .maybeSingle();

    const inventoryAction = resolveInventoryActionByReason(
      currentRequest?.reason,
      options?.inventoryAction,
    );
    const requestPayload = {
      status,
      updated_at: nowIso,
      admin_note: adminNote || null,
      resolution_note: adminNote || null,
      inventory_action: inventoryAction,
      resolved_at: nowIso,
    };
    const { request: updatedRequest, error: requestError } = await updateRefundRequestWithSchemaFallback(requestId, requestPayload);

    if (requestError) {
      console.error('Error updating return request in Supabase:', requestError);
      return { success: false, error: requestError };
    }

    const { order: orderSnapshot } = await fetchOrderSnapshotForRefund(updatedRequest?.order_id);
    let payoutResult = null;
    let notificationMessage = "";

    if (normalizedStatus === "approved") {
      payoutResult = await triggerRefundPayout({ order: orderSnapshot, refundRequest: updatedRequest });
      notificationMessage = await sendApprovedRefundCustomerNotification({
        refundRequest: updatedRequest,
        payoutMessage: payoutResult?.message ?? "",
      });
    }

    const orderSyncPayload = buildOrderRefundSyncPayload({
      refundStatus: normalizedStatus,
      payoutResult,
      notificationMessage,
      adminNote,
      inventoryAction,
    });

    const { error: orderSyncError } = await syncOrderStatusFromRefundRequest(updatedRequest?.order_id, normalizedStatus, orderSyncPayload);

    if (orderSyncError) {
      console.warn("Refund status updated, but order status sync failed:", orderSyncError);
    }

    const actionByStatus = {
      approved: "APPROVE_REFUND",
      rejected: "REJECT_REFUND",
      confirmed: "CONFIRM_REORDER",
    };
    const auditAction = actionByStatus[normalizedStatus] || "UPDATE_REFUND_STATUS";
    await logUserActivity(
      auditAction,
      "Refunds",
      `Marked refund request ${requestId} as ${normalizedStatus}${adminNote ? ` (${adminNote})` : ""}`,
    );

    return {
      success: true,
      error: null,
      warning: orderSyncError ? orderSyncError?.message || "Order sync warning." : null,
    };
  } catch (err) {
    return { success: false, error: err };
  }
}

export async function submitReturnRequest(payload) {
  if (!supabase) {
    return { success: false, error: { message: "Supabase client not initialized" } };
  }

  try {
    const { data, error } = await supabase
      .from('refund_requests')
      .insert([payload])
      .select()
      .single();

    if (error) {
      console.error("Error submitting return request:", error);
      return { success: false, error };
    }

    const refundStatus = payload?.status ?? data?.status ?? "pending";
    const { error: orderSyncError } = await syncOrderStatusFromRefundRequest(payload?.order_id, refundStatus);

    if (orderSyncError) {
      console.warn("Refund created, but order status sync failed:", orderSyncError);
    }

    return {
      success: true,
      data,
      error: null,
      warning: orderSyncError ? orderSyncError.message : null,
    };
  } catch (err) {
    console.error("Exception submitting return request:", err);
    return { success: false, error: err };
  }
}
