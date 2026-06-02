export interface IntegrationEntity {
  id: string;
  displayName: string;
  authType: "OAuth" | "API_Key" | "Basic" | "Bearer" | "None";
  triggers: string[];
  actions: string[];
}

export interface WorkflowStub {
  name: string;
  trigger: string;
  integration: string;
  action: string;
  payload: any;
}

export const INTEGRATION_REGISTRY: IntegrationEntity[] = [
  // Fully Support
  {
    id: "Slack",
    displayName: "Slack Notification Hub",
    authType: "OAuth",
    triggers: [
      "on_channel_join",
      "on_keyword_mention",
      "on_slash_command",
      "on_direct_message"
    ],
    actions: [
      "send_channel_message",
      "send_direct_message",
      "create_slack_channel",
      "archive_channel"
    ]
  },
  {
    id: "Stripe",
    displayName: "Stripe Billing & Payments",
    authType: "API_Key",
    triggers: [
      "charge_succeeded",
      "charge_failed",
      "customer_subscription_created",
      "customer_subscription_deleted",
      "invoice_paid"
    ],
    actions: [
      "create_payment_intent",
      "create_customer",
      "refund_charge",
      "cancel_subscription"
    ]
  },
  {
    id: "WhatsApp via Twilio",
    displayName: "WhatsApp Twilio Messaging",
    authType: "API_Key",
    triggers: [
      "incoming_whatsapp_message",
      "whatsapp_message_delivered",
      "whatsapp_message_read"
    ],
    actions: [
      "send_whatsapp_template",
      "send_whatsapp_media",
      "send_whatsapp_text"
    ]
  },
  {
    id: "Gmail",
    displayName: "Google Gmail Engine",
    authType: "OAuth",
    triggers: [
      "incoming_email_received",
      "on_label_added",
      "on_draft_created"
    ],
    actions: [
      "send_email_message",
      "create_email_draft",
      "apply_label_to_email",
      "trash_email_message"
    ]
  },
  {
    id: "Jira",
    displayName: "Atlassian Jira Tracker",
    authType: "Basic",
    triggers: [
      "issue_created",
      "issue_updated",
      "issue_resolved",
      "project_created"
    ],
    actions: [
      "create_jira_issue",
      "update_jira_issue_status",
      "add_issue_comment",
      "assign_jira_issue"
    ]
  },
  // Stubs
  {
    id: "Salesforce",
    displayName: "Salesforce CRM Stub",
    authType: "OAuth",
    triggers: ["contact_created_stub", "opportunity_won_stub"],
    actions: ["create_lead_stub"]
  },
  {
    id: "HubSpot",
    displayName: "HubSpot Marketing Stub",
    authType: "API_Key",
    triggers: ["deal_stage_changed_stub"],
    actions: ["sync_contact_stub"]
  },
  {
    id: "Notion",
    displayName: "Notion Workspace Stub",
    authType: "Bearer",
    triggers: ["page_edited_stub"],
    actions: ["create_database_item_stub"]
  },
  {
    id: "Github",
    displayName: "GitHub Repo Stub",
    authType: "OAuth",
    triggers: ["on_webhook_push_stub", "on_pull_request_stub"],
    actions: ["create_repo_issue_stub"]
  },
  {
    id: "Sheets",
    displayName: "Google Sheets Stub",
    authType: "OAuth",
    triggers: ["on_sheet_row_added_stub"],
    actions: ["append_sheet_row_stub"]
  },
  {
    id: "Zapier",
    displayName: "Zapier Automation Stub",
    authType: "None",
    triggers: ["catch_hook_stub"],
    actions: ["trigger_zap_stub"]
  },
  {
    id: "Webhook",
    displayName: "Generic Webhook Trigger",
    authType: "None",
    triggers: ["on_webhook_delivered_stub"],
    actions: ["post_payload_stub"]
  }
];

// Helper to validate and reject unsupported integrations or invalid actions
export function validateIntegrationConfig(
  requestedInteg: string,
  requestedAction?: string,
  requestedTrigger?: string
): { valid: boolean; error?: string } {
  const normalizedInteg = requestedInteg.trim().toLowerCase();
  
  const found = INTEGRATION_REGISTRY.find(
    (item) => item.id.toLowerCase() === normalizedInteg || item.displayName.toLowerCase() === normalizedInteg
  );

  if (!found) {
    return {
      valid: false,
      error: `Integration '${requestedInteg}' is not supported in the OneAtlas Registry.`
    };
  }

  if (requestedAction) {
    const actionFound = found.actions.some((a) => a.toLowerCase() === requestedAction.trim().toLowerCase());
    if (!actionFound) {
      return {
        valid: false,
        error: `Action '${requestedAction}' is invalid for integration '${found.id}'. Supported: ${found.actions.join(", ")}`
      };
    }
  }

  if (requestedTrigger) {
    const triggerFound = found.triggers.some((t) => t.toLowerCase() === requestedTrigger.trim().toLowerCase());
    if (!triggerFound) {
      return {
        valid: false,
        error: `Trigger '${requestedTrigger}' is invalid for integration '${found.id}'. Supported: ${found.triggers.join(", ")}`
      };
    }
  }

  return { valid: true };
}

// Automatically analyze the prompt string to extract integration workflows
export function autoExtractWorkflowsFromPrompt(prompt: string): WorkflowStub[] {
  const result: WorkflowStub[] = [];
  const lowercase = prompt.toLowerCase();

  // Let's sweep through all supported integrations to build custom flow examples dynamically!
  if (lowercase.includes("slack") || lowercase.includes("notification")) {
    result.push({
      name: "Slack Instant Alert Workflow",
      trigger: "on_keyword_mention",
      integration: "Slack",
      action: "send_channel_message",
      payload: {
        channel: "#system-alerts",
        text: "Automated Atlas Notification: Event Detected!"
      }
    });
  }

  if (lowercase.includes("stripe") || lowercase.includes("payment") || lowercase.includes("checkout") || lowercase.includes("billing")) {
    result.push({
      name: "Stripe Subscription Lifecycle",
      trigger: "customer_subscription_created",
      integration: "Stripe",
      action: "create_payment_intent",
      payload: {
        amount: 4900,
        currency: "usd",
        description: "Standard Plan Premium Onboarding"
      }
    });
  }

  if (lowercase.includes("whatsapp") || lowercase.includes("twilio") || lowercase.includes("sms") || lowercase.includes("phone")) {
    result.push({
      name: "WhatsApp Quick Template Engine",
      trigger: "incoming_whatsapp_message",
      integration: "WhatsApp via Twilio",
      action: "send_whatsapp_template",
      payload: {
        template: "welcome_onboarding_verified",
        language: "en_US"
      }
    });
  }

  if (lowercase.includes("gmail") || lowercase.includes("email") || lowercase.includes("sendgrid") || lowercase.includes("mail")) {
    result.push({
      name: "Gmail Autoresponder Hook",
      trigger: "incoming_email_received",
      integration: "Gmail",
      action: "send_email_message",
      payload: {
        subject: "Welcome to OneAtlas Premium Portal",
        body: "Hello! Your registration has been fully isolation-tested."
      }
    });
  }

  if (lowercase.includes("jira") || lowercase.includes("ticket") || lowercase.includes("bug") || lowercase.includes("issue")) {
    result.push({
      name: "Jira Escalation Handler",
      trigger: "issue_created",
      integration: "Jira",
      action: "create_jira_issue",
      payload: {
        projectKey: "ATLAS",
        title: "Self-Healing Validation Run Failure Logs",
        priority: "High"
      }
    });
  }

  // Ensure we ALWAYS include at least 2 highly detailed integration workflows if others aren't found!
  if (result.length < 2) {
    if (!result.some(r => r.integration === "Stripe")) {
      result.push({
        name: "Standard Invoice Notification",
        trigger: "invoice_paid",
        integration: "Stripe",
        action: "create_customer",
        payload: {
          email: "customer@oneatlas.io",
          balance: 0
        }
      });
    }
    if (!result.some(r => r.integration === "Slack")) {
      result.push({
        name: "System Monitoring Slack Broadcast",
        trigger: "on_slash_command",
        integration: "Slack",
        action: "send_channel_message",
        payload: {
          channel: "#ops-logs",
          text: "OneAtlas Self-Healing engine fully active."
        }
      });
    }
  }

  return result;
}
