"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.auditLog = exports.requirePermission = exports.authenticateAdmin = void 0;
const supabase_js_1 = require("@supabase/supabase-js");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const supabase = (0, supabase_js_1.createClient)(process.env.SUPABASE_URL || '', process.env.SUPABASE_SERVICE_ROLE_KEY || '' // Use service role key for admin operations
);
// Middleware to authenticate admin users
const authenticateAdmin = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            console.log('Admin Auth: No token provided');
            return res.status(401).json({ error: 'No token provided' });
        }
        const token = authHeader.substring(7);
        // Verify token with Supabase
        const { data: { user }, error: authError } = await supabase.auth.getUser(token);
        if (authError || !user) {
            console.log('Admin Auth: Invalid token', authError);
            return res.status(401).json({ error: 'Invalid token' });
        }
        // Check if user is an admin
        const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('role, is_verified') // Removed suspended check as it's not in schema
            .eq('id', user.id)
            .single();
        if (profileError || !profile) {
            console.log('Admin Auth: Profile not found for user', user.id, profileError);
            return res.status(403).json({ error: 'Profile not found' });
        }
        console.log('Admin Auth: Profile found', { id: user.id, role: profile.role });
        if (profile.role !== 'super_admin' && profile.role !== 'sub_admin') {
            console.log('Admin Auth: Access denied. Role is', profile.role);
            return res.status(403).json({ error: 'Access denied. Admin privileges required.' });
        }
        // Attach user and admin info to request
        req.user = user;
        req.adminLevel = profile.role; // Using role as adminLevel
        req.permissions = [];
        next();
    }
    catch (error) {
        console.error('Admin authentication error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};
exports.authenticateAdmin = authenticateAdmin;
// Middleware to check specific permission
const requirePermission = (permission) => {
    return (req, res, next) => {
        const adminLevel = req.adminLevel;
        // Super admins have all permissions
        if (adminLevel === 'super_admin') {
            return next();
        }
        // Define permissions for sub_admin
        const subAdminPermissions = [
            'view_users', 'edit_users', 'suspend_users', 'delete_users',
            'view_properties', 'edit_properties', 'delete_properties',
            'view_tickets', 'manage_tickets',
            'view_subscriptions', 'manage_subscriptions',
            'view_analytics'
        ];
        // Check if user has the required permission
        if (adminLevel === 'sub_admin' && subAdminPermissions.includes(permission)) {
            return next();
        }
        return res.status(403).json({
            error: 'Insufficient permissions',
            required: permission
        });
    };
};
exports.requirePermission = requirePermission;
// Middleware to log admin actions for audit trail
const auditLog = (action, entityType) => {
    return async (req, res, next) => {
        const originalSend = res.send;
        res.send = function (data) {
            // Log the action after successful response
            if (res.statusCode >= 200 && res.statusCode < 300) {
                const userId = req.user?.id;
                const entityId = req.params.id || req.body?.id;
                // Don't await this, fire and forget
                (async () => {
                    try {
                        await supabase.rpc('create_audit_log', {
                            p_admin_id: userId,
                            p_action: action,
                            p_entity_type: entityType,
                            p_entity_id: entityId,
                            p_old_values: null,
                            p_new_values: req.body,
                            p_ip_address: req.ip || req.socket.remoteAddress,
                            p_user_agent: req.headers['user-agent']
                        });
                    }
                    catch (err) {
                        console.error('Audit log error:', err);
                    }
                })();
            }
            return originalSend.call(this, data);
        };
        next();
    };
};
exports.auditLog = auditLog;
