import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";

dotenv.config({ path: ".env.server" });
dotenv.config();

const app = express();
const port = Number(process.env.PORT || 4000);
const resendApiKey = String(process.env.RESEND_API_KEY ?? "").trim();
const paymongoSecretKey = String(process.env.PAYMONGO_SECRET_KEY ?? "").trim();
const emailFromAddress = String(process.env.EMAIL_FROM_ADDRESS ?? "Andrei Bites Corner <no-reply@andreibites.com>").trim();
const notificationSmsWebhookUrl = String(
  process.env.NOTIFICATION_SMS_WEBHOOK_URL ?? process.env.SMS_WEBHOOK_URL ?? "",
).trim();
const notificationSmsWebhookToken = String(
  process.env.NOTIFICATION_SMS_WEBHOOK_TOKEN ?? process.env.SMS_WEBHOOK_TOKEN ?? "",
).trim();

const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    "Missing SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY (or fallback keys). Set them in .env.server or .env.",
  );
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});
const menuTableCandidates = (process.env.MENU_TABLE_CANDIDATES ?? "menu,Menu")
  .split(",")
  .map((tableName) => tableName.trim())
  .filter(Boolean);

async function selectMenuItems(tableName) {
  return supabase.from(tableName).select("*").order("menu_id", { ascending: true });
}

async function selectMenuItemsWithFallback() {
  const attempts = [];

  for (const tableName of menuTableCandidates) {
    const { data, error } = await selectMenuItems(tableName);

    if (!error) {
      return {
        data,
        error: null,
      };
    }

    attempts.push({
      tableName,
      message: error?.message ?? "Unknown error",
    });
  }

  const attemptSummary = attempts
    .map((attempt) => `${attempt.tableName}: ${attempt.message}`)
    .join(" | ");

  return {
    data: [],
    error: {
      message: `Unable to load menu items. Tried table names ${menuTableCandidates.join(", ")}. ${attemptSummary}`,
    },
  };
}

function normalizeMenuId(menuId) {
  const numericMenuId = Number(menuId);

  if (Number.isFinite(numericMenuId) && numericMenuId > 0) {
    return numericMenuId;
  }

  return null;
}

function normalizeMenuPayload(payload) {
  const itemName = typeof payload?.item_name === "string" ? payload.item_name.trim() : "";
  const description = typeof payload?.description === "string" ? payload.description.trim() : "";
  const imageUrl = typeof payload?.image_url === "string" ? payload.image_url.trim() : "";
  const price = Number(payload?.price);
  const categoryId = Number(payload?.category_id ?? payload?.category);

  if (!itemName) {
    return {
      data: null,
      error: "Item name is required.",
    };
  }

  if (!Number.isFinite(price) || price < 0) {
    return {
      data: null,
      error: "Price must be a valid number.",
    };
  }

  if (!Number.isFinite(categoryId) || categoryId <= 0) {
    return {
      data: null,
      error: "Category is required.",
    };
  }

  return {
    data: {
      itemName,
      description,
      image_url: imageUrl || null,
      price,
      category_id: categoryId,
      available: true,
    },
    error: null,
  };
}

function buildMenuUpdatePayloadCandidates(normalizedPayload) {
  return [
    {
      productName: normalizedPayload.itemName,
      description: normalizedPayload.description,
      image_url: normalizedPayload.image_url,
      price: normalizedPayload.price,
      category_id: normalizedPayload.category_id,
      available: normalizedPayload.available,
    },
    {
      name: normalizedPayload.itemName,
      description: normalizedPayload.description,
      image_url: normalizedPayload.image_url,
      price: normalizedPayload.price,
      category_id: normalizedPayload.category_id,
      available: normalizedPayload.available,
    },
    {
      item_name: normalizedPayload.itemName,
      description: normalizedPayload.description,
      image_url: normalizedPayload.image_url,
      price: normalizedPayload.price,
      category_id: normalizedPayload.category_id,
      available: normalizedPayload.available,
    },
  ];
}

async function updateMenuItemByMenuId(tableName, menuId, payload) {
  return supabase.from(tableName).update(payload).eq("menu_id", menuId).select("*");
}

async function selectMenuItemByMenuId(tableName, menuId) {
  return supabase.from(tableName).select("menu_id").eq("menu_id", menuId).limit(1);
}

function isRowLevelSecurityError(error) {
  const message = String(error?.message ?? "").toLowerCase();
  return message.includes("row-level security");
}

function normalizeEmailList(inputValue) {
  const values = Array.isArray(inputValue) ? inputValue : [inputValue];
  const normalized = values
    .map((value) => String(value ?? "").trim().toLowerCase())
    .filter(Boolean);

  return Array.from(new Set(normalized));
}

function toCentavos(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return 0;
  }
  return Math.max(1, Math.round(numeric * 100));
}

function isValidEmail(emailValue) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(emailValue ?? "").trim());
}

function normalizePhoneNumber(phoneValue) {
  return String(phoneValue ?? "").replace(/\D/g, "").trim();
}

async function sendEmailWithResend({ recipients = [], subject = "", text = "", html = "" } = {}) {
  if (!resendApiKey) {
    return {
      success: false,
      error: "RESEND_API_KEY is not configured on server.",
    };
  }

  const filteredRecipients = normalizeEmailList(recipients).filter((email) => isValidEmail(email));

  if (filteredRecipients.length === 0) {
    return {
      success: false,
      error: "No valid recipients were provided.",
    };
  }

  const normalizedSubject = String(subject ?? "").trim();
  const normalizedText = String(text ?? "").trim();
  const normalizedHtml = String(html ?? "").trim();

  if (!normalizedSubject) {
    return {
      success: false,
      error: "Email subject is required.",
    };
  }

  if (!normalizedText && !normalizedHtml) {
    return {
      success: false,
      error: "Email content is required.",
    };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: emailFromAddress,
        to: filteredRecipients,
        subject: normalizedSubject,
        text: normalizedText || undefined,
        html: normalizedHtml || undefined,
      }),
    });

    const payload = await response.json().catch(() => null);

    if (!response.ok) {
      return {
        success: false,
        error: payload?.message || payload?.error || `Resend request failed (${response.status}).`,
      };
    }

    return {
      success: true,
      data: payload,
      recipients: filteredRecipients,
    };
  } catch (error) {
    return {
      success: false,
      error: error?.message || "Email provider request failed.",
    };
  }
}

async function sendSmsNotification({ to = "", message = "" } = {}) {
  const normalizedTo = normalizePhoneNumber(to);
  const normalizedMessage = String(message ?? "").trim();

  if (!normalizedTo) {
    return {
      success: false,
      error: "A valid mobile number is required.",
    };
  }

  if (!normalizedMessage) {
    return {
      success: false,
      error: "SMS message is required.",
    };
  }

  if (!notificationSmsWebhookUrl) {
    console.warn(`[SMS SIMULATED] To: ${normalizedTo} | Message: ${normalizedMessage}`);
    return {
      success: true,
      provider: "simulated",
    };
  }

  try {
    const response = await fetch(notificationSmsWebhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(notificationSmsWebhookToken ? { Authorization: `Bearer ${notificationSmsWebhookToken}` } : {}),
      },
      body: JSON.stringify({
        to: normalizedTo,
        message: normalizedMessage,
      }),
    });

    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      return {
        success: false,
        error: payload?.message || payload?.error || `SMS provider request failed (${response.status}).`,
      };
    }

    return {
      success: true,
      provider: payload?.provider || "webhook",
    };
  } catch (error) {
    return {
      success: false,
      error: error?.message || "SMS notification request failed.",
    };
  }
}

app.use(cors());
app.use(express.json());

app.get("/api/health", (_, response) => {
  response.status(200).json({ ok: true });
});

app.get("/api/menu-items", async (_, response) => {
  try {
    const { data, error } = await selectMenuItemsWithFallback();

    if (error) {
      response.status(500).json({
        error:
          error.message ||
          "Supabase query failed while loading menu items. Check RLS policy or use SUPABASE_SERVICE_ROLE_KEY on the server.",
      });
      return;
    }

    response.status(200).json({
      items: Array.isArray(data) ? data : [],
    });
  } catch (error) {
    response.status(500).json({
      error: error.message || "Server error while fetching menu items.",
    });
  }
});

app.put("/api/menu-items/:menuId", async (request, response) => {
  const normalizedMenuId = normalizeMenuId(request.params?.menuId);

  if (normalizedMenuId === null) {
    response.status(400).json({ error: "Invalid menu item ID." });
    return;
  }

  const normalizedPayload = normalizeMenuPayload(request.body ?? {});

  if (normalizedPayload.error) {
    response.status(400).json({ error: normalizedPayload.error });
    return;
  }

  const attempts = [];
  const noMatchTables = [];
  const payloadCandidates = buildMenuUpdatePayloadCandidates(normalizedPayload.data);

  try {
    for (const tableName of menuTableCandidates) {
      for (const payloadCandidate of payloadCandidates) {
        const { data, error } = await updateMenuItemByMenuId(tableName, normalizedMenuId, payloadCandidate);

        if (!error) {
          const updatedRows = Array.isArray(data) ? data : [];

          if (updatedRows.length > 1) {
            response.status(409).json({
              error: `Update matched multiple rows in ${tableName}.menu_id. Please ensure menu IDs are unique.`,
            });
            return;
          }

          if (updatedRows.length === 1) {
            response.status(200).json({
              item: updatedRows[0],
            });
            return;
          }

          noMatchTables.push(tableName);
          break;
        }

        attempts.push({
          tableName,
          message: error?.message ?? "Unknown error",
        });
      }
    }

    for (const tableName of noMatchTables) {
      const { data, error } = await selectMenuItemByMenuId(tableName, normalizedMenuId);

      if (error) {
        attempts.push({
          tableName,
          message: error?.message ?? "Unknown error",
        });
        continue;
      }

      if (Array.isArray(data) && data.length > 0) {
        response.status(403).json({
          error:
            `Supabase Row Level Security is blocking UPDATE on table "${tableName}". ` +
            "Add an UPDATE policy for anon/authenticated, or set SUPABASE_SERVICE_ROLE_KEY in .env.server.",
        });
        return;
      }
    }

    const rlsAttempt = attempts.find((attempt) => isRowLevelSecurityError({ message: attempt.message }));

    if (rlsAttempt) {
      response.status(403).json({
        error:
          `Supabase Row Level Security is blocking UPDATE on table "${rlsAttempt.tableName}". ` +
          "Add an UPDATE policy for anon/authenticated, or set SUPABASE_SERVICE_ROLE_KEY in .env.server.",
      });
      return;
    }

    if (noMatchTables.length > 0) {
      response.status(404).json({
        error: `No matching menu row found for menu_id "${normalizedMenuId}".`,
      });
      return;
    }

    const attemptSummary = attempts.map((attempt) => `${attempt.tableName}: ${attempt.message}`).join(" | ");

    response.status(500).json({
      error:
        attemptSummary ||
        "Unable to update menu item. Check RLS policy or use SUPABASE_SERVICE_ROLE_KEY on the server.",
    });
  } catch (error) {
    response.status(500).json({
      error: error.message || "Server error while updating menu item.",
    });
  }
});

app.post("/api/login", async (request, response) => {
  const { email, password } = request.body ?? {};

  if (!email || !password || typeof email !== "string" || typeof password !== "string") {
    response.status(400).json({ error: "Email and password are required." });
    return;
  }

  try {
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPassword = password.trim();

    const { data, error } = await supabase
      .from("users")
      .select("*")
      .ilike("email", normalizedEmail)
      .eq("password", normalizedPassword)
      .limit(1);

    if (error) {
      response.status(500).json({
        error:
          error.message ||
          "Supabase query failed. Check RLS policy or use SUPABASE_SERVICE_ROLE_KEY on the server.",
      });
      return;
    }

    if (!data || data.length === 0) {
      response.status(401).json({ error: "Invalid email or password." });
      return;
    }

    const user = data[0];
    const { password: _ignoredPassword, ...safeUser } = user;
    safeUser.role_name = null;

    if (user.role_id !== null && user.role_id !== undefined) {
      const { data: roles, error: roleError } = await supabase
        .from("roles")
        .select("role_id, role_name")
        .eq("role_id", user.role_id)
        .limit(1);

      if (roleError) {
        console.error("Role lookup failed:", roleError.message);
      } else if (roles && roles.length > 0) {
        safeUser.role_name = roles[0].role_name;
      }
    }

    const isAdmin =
      safeUser.role_id === 1 ||
      safeUser.role_id === "1" ||
      (typeof safeUser.role_name === "string" && safeUser.role_name.toLowerCase() === "admin");

    if (!isAdmin) {
      response.status(403).json({ error: "Access denied. Admin accounts only." });
      return;
    }

    response.status(200).json({ user: safeUser });
  } catch (error) {
    response.status(500).json({
      error: error.message || "Server error while validating login.",
    });
  }
});

app.post("/api/notifications/email", async (request, response) => {
  const { to, subject, message, html } = request.body ?? {};
  const recipients = normalizeEmailList(to);

  const result = await sendEmailWithResend({
    recipients,
    subject,
    text: message,
    html,
  });

  if (!result.success) {
    response.status(400).json({
      success: false,
      error: result.error,
    });
    return;
  }

  response.status(200).json({
    success: true,
    recipients: result.recipients ?? recipients,
    provider: "resend",
  });
});

app.post("/api/notifications/sms", async (request, response) => {
  const { to, message } = request.body ?? {};
  const result = await sendSmsNotification({
    to,
    message,
  });

  if (!result.success) {
    response.status(400).json({
      success: false,
      error: result.error,
    });
    return;
  }

  response.status(200).json({
    success: true,
    provider: result.provider ?? "webhook",
  });
});

app.post("/api/notifications/email/broadcast", async (request, response) => {
  const { subject, message, html, roleId = null } = request.body ?? {};
  const attempts = [];

  try {
    let query = supabase.from("users").select("email");
    const normalizedRoleId = Number(roleId);

    if (Number.isFinite(normalizedRoleId) && normalizedRoleId > 0) {
      query = query.eq("role_id", normalizedRoleId);
    }

    const { data, error } = await query;

    if (error) {
      response.status(500).json({
        success: false,
        error: error?.message || "Unable to load recipients.",
      });
      return;
    }

    const recipients = (Array.isArray(data) ? data : [])
      .map((row) => String(row?.email ?? "").trim().toLowerCase())
      .filter((email) => isValidEmail(email));

    if (recipients.length === 0) {
      response.status(404).json({
        success: false,
        error: "No valid recipient emails found.",
      });
      return;
    }

    const batchSize = 50;
    for (let index = 0; index < recipients.length; index += batchSize) {
      const batch = recipients.slice(index, index + batchSize);
      const batchResult = await sendEmailWithResend({
        recipients: batch,
        subject,
        text: message,
        html,
      });

      attempts.push({
        batchIndex: Math.floor(index / batchSize) + 1,
        size: batch.length,
        success: batchResult.success,
        error: batchResult.error ?? null,
      });

      if (!batchResult.success) {
        response.status(500).json({
          success: false,
          error: batchResult.error || "Broadcast failed.",
          attempts,
        });
        return;
      }
    }

    response.status(200).json({
      success: true,
      sentTo: recipients.length,
      attempts,
      provider: "resend",
    });
  } catch (error) {
    response.status(500).json({
      success: false,
      error: error?.message || "Broadcast email failed.",
      attempts,
    });
  }
});

app.post("/api/paymongo/payment-intents", async (request, response) => {
  if (!paymongoSecretKey) {
    response.status(500).json({
      success: false,
      error: "PAYMONGO_SECRET_KEY is not configured on server.",
    });
    return;
  }

  const amountInPesos = Number(request.body?.amount ?? 0);
  const amountInCentavos = toCentavos(amountInPesos);
  const description = String(request.body?.description ?? "Andrei Bites Corner POS payment").trim();
  const receiptReference = String(request.body?.reference ?? "").trim();

  if (!Number.isFinite(amountInPesos) || amountInPesos <= 0 || amountInCentavos <= 0) {
    response.status(400).json({
      success: false,
      error: "A valid payment amount is required.",
    });
    return;
  }

  try {
    const credentials = Buffer.from(`${paymongoSecretKey}:`).toString("base64");
    const paymongoResponse = await fetch("https://api.paymongo.com/v1/payment_intents", {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        data: {
          attributes: {
            amount: amountInCentavos,
            currency: "PHP",
            payment_method_allowed: ["card", "gcash", "paymaya"],
            payment_method_options: {
              card: { request_three_d_secure: "automatic" },
            },
            capture_type: "automatic",
            description,
            statement_descriptor: "Andrei Bites",
            metadata: {
              reference: receiptReference || undefined,
            },
          },
        },
      }),
    });

    const payload = await paymongoResponse.json().catch(() => null);
    if (!paymongoResponse.ok) {
      const errorMessage =
        payload?.errors?.[0]?.detail ||
        payload?.error ||
        payload?.message ||
        `PayMongo request failed (${paymongoResponse.status}).`;
      response.status(400).json({
        success: false,
        error: errorMessage,
      });
      return;
    }

    response.status(200).json({
      success: true,
      intent: payload?.data ?? null,
    });
  } catch (error) {
    response.status(500).json({
      success: false,
      error: error?.message || "Unable to create PayMongo payment intent.",
    });
  }
});

app.listen(port, () => {
  console.log(`API server running on http://localhost:${port}`);
});
