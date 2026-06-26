"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const adminController_1 = require("../controllers/adminController");
const adminAuth_1 = require("../middleware/adminAuth");
const router = express_1.default.Router();
// All routes require admin authentication
router.use(adminAuth_1.authenticateAdmin);
// User Management Routes
router.get('/users', (0, adminAuth_1.requirePermission)('view_users'), adminController_1.getUsers);
router.get('/users/:id', (0, adminAuth_1.requirePermission)('view_users'), adminController_1.getUserById);
router.put('/users/:id', (0, adminAuth_1.requirePermission)('edit_users'), (0, adminAuth_1.auditLog)('user_updated', 'profile'), adminController_1.updateUser);
router.post('/users/:id/suspend', (0, adminAuth_1.requirePermission)('suspend_users'), (0, adminAuth_1.auditLog)('user_suspended', 'profile'), adminController_1.suspendUser);
router.post('/users/:id/unsuspend', (0, adminAuth_1.requirePermission)('suspend_users'), (0, adminAuth_1.auditLog)('user_unsuspended', 'profile'), adminController_1.unsuspendUser);
router.delete('/users/:id', (0, adminAuth_1.requirePermission)('delete_users'), (0, adminAuth_1.auditLog)('user_deleted', 'profile'), adminController_1.deleteUser);
// Property Management Routes
router.get('/properties', (0, adminAuth_1.requirePermission)('view_properties'), adminController_1.getProperties);
router.put('/properties/:id', (0, adminAuth_1.requirePermission)('edit_properties'), (0, adminAuth_1.auditLog)('property_updated', 'property'), adminController_1.updateProperty);
router.delete('/properties/:id', (0, adminAuth_1.requirePermission)('delete_properties'), (0, adminAuth_1.auditLog)('property_deleted', 'property'), adminController_1.deleteProperty);
// Support Tickets Routes
router.get('/tickets', (0, adminAuth_1.requirePermission)('view_tickets'), adminController_1.getTickets);
router.get('/tickets/:id', (0, adminAuth_1.requirePermission)('view_tickets'), adminController_1.getTicketById);
router.put('/tickets/:id', (0, adminAuth_1.requirePermission)('manage_tickets'), (0, adminAuth_1.auditLog)('ticket_updated', 'ticket'), adminController_1.updateTicket);
router.post('/tickets/:id/messages', (0, adminAuth_1.requirePermission)('manage_tickets'), adminController_1.addTicketMessage);
// Subscription Management Routes
router.get('/subscriptions', (0, adminAuth_1.requirePermission)('view_subscriptions'), adminController_1.getSubscriptions);
router.get('/subscription-plans', (0, adminAuth_1.requirePermission)('view_subscriptions'), adminController_1.getSubscriptionPlans);
router.put('/subscriptions/:id', (0, adminAuth_1.requirePermission)('manage_subscriptions'), (0, adminAuth_1.auditLog)('subscription_updated', 'subscription'), adminController_1.updateSubscription);
router.put('/subscription-plans/:id', (0, adminAuth_1.requirePermission)('manage_pricing'), (0, adminAuth_1.auditLog)('plan_updated', 'subscription_plan'), adminController_1.updateSubscriptionPlan);
// Analytics Routes
router.get('/analytics/overview', (0, adminAuth_1.requirePermission)('view_analytics'), adminController_1.getAnalyticsOverview);
router.get('/analytics/dau', (0, adminAuth_1.requirePermission)('view_analytics'), adminController_1.getDAUData);
router.get('/analytics/mau', (0, adminAuth_1.requirePermission)('view_analytics'), adminController_1.getMAUData);
// Sub-Admin Management Routes  
router.get('/sub-admins', (0, adminAuth_1.requirePermission)('manage_admins'), adminController_1.getSubAdmins);
router.post('/sub-admins', (0, adminAuth_1.requirePermission)('manage_admins'), (0, adminAuth_1.auditLog)('sub_admin_created', 'profile'), adminController_1.createSubAdmin);
router.put('/sub-admins/:id', (0, adminAuth_1.requirePermission)('manage_admins'), (0, adminAuth_1.auditLog)('sub_admin_updated', 'profile'), adminController_1.updateSubAdmin);
router.delete('/sub-admins/:id', (0, adminAuth_1.requirePermission)('manage_admins'), (0, adminAuth_1.auditLog)('sub_admin_deleted', 'profile'), adminController_1.deleteSubAdmin);
// Audit Logs Routes
router.get('/audit-logs', (0, adminAuth_1.requirePermission)('view_audit_logs'), adminController_1.getAuditLogs);
exports.default = router;
