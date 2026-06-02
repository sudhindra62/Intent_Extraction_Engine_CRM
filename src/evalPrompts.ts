export const REAL_PROMPTS = [
  "Build a CRM system for a real estate agency with lead tracking and agent assignments.",
  "Create a Hospital management system with patient records, doctor schedules, and billing.",
  "Develop a Banking application supporting account transfers, transaction history, and user authentication.",
  "Build a Hotel booking system with room availability, reservations, and payment processing.",
  "Create a School management platform with student grades, attendance tracking, and parent communication.",
  "Develop an Inventory management system with barcode scanning, stock alerts, and supplier management.",
  "Build a Chat application with real-time messaging, group channels, and file sharing.",
  "Create a HRMS (Human Resource Management System) with employee onboarding, leave requests, and payroll.",
  "Develop an Ecommerce platform with product catalog, shopping cart, and order fulfillment.",
  "Build a Project Management tool with task boards, time tracking, and team collaboration."
];

export const EDGE_PROMPTS = [
  "Build business software", // Vague
  "Create an app with no login but strict role-based access to admin data", // Conflicting
  "Build CRM", // Incomplete
  "Create an API that requires no servers and no code", // Impossible
  "Develop a secure app that is entirely publicly accessible on all endpoints", // Contradictory
  "System with permissions but missing roles", // Missing Roles
  "App with profiles but missing auth", // Missing Auth
  "Data storage app but missing database", // Missing Database
  "Backend server but missing API", // Missing API
  "Only for premium users but no payment system" // Premium-only
];
