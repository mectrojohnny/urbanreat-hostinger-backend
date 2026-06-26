"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAuditLogs = exports.deleteSubAdmin = exports.updateSubAdmin = exports.createSubAdmin = exports.getSubAdmins = exports.getMAUData = exports.getDAUData = exports.getAnalyticsOverview = exports.getSubscriptionPlans = exports.updateSubscriptionPlan = exports.updateSubscription = exports.getSubscriptions = exports.addTicketMessage = exports.updateTicket = exports.getTicketById = exports.getTickets = exports.deleteProperty = exports.updateProperty = exports.getProperties = exports.deleteUser = exports.unsuspendUser = exports.suspendUser = exports.updateUser = exports.getUserById = exports.getUsers = void 0;
const supabase_js_1 = require("@supabase/supabase-js");
const supabase = (0, supabase_js_1.createClient)(process.env.SUPABASE_URL || '', process.env.SUPABASE_SERVICE_ROLE_KEY || '');
// User Management
const getUsers = async (req, res) => {
    try {
        const { page = 1, limit = 20, role, subscription, search } = req.query;
        let query = supabase
            .from('profiles')
            .select(`
                *
            `, { count: 'exact' });
        // Apply filters
        if (role)
            query = query.eq('role', role);
        if (search) {
            query = query.or(`first_name.ilike.%${search}%,last_name.ilike.%${search}%,email.ilike.%${search}%`);
        }
        // Pagination
        const from = ((Number(page) - 1) * Number(limit));
        const to = from + Number(limit) - 1;
        query = query.range(from, to);
        const { data, error, count } = await query;
        if (error)
            throw error;
        res.json({
            users: data,
            total: count,
            page: Number(page),
            limit: Number(limit),
            totalPages: Math.ceil((count || 0) / Number(limit))
        });
    }
    catch (error) {
        console.error('Error in getUsers:', error);
        res.status(500).json({ error: error.message });
    }
};
exports.getUsers = getUsers;
const getUserById = async (req, res) => {
    try {
        const { id } = req.params;
        const { data, error } = await supabase
            .from('profiles')
            .select(`
                *,
                subscriptions(*),
                properties(count)
            `)
            .eq('id', id)
            .single();
        if (error)
            throw error;
        res.json(data);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.getUserById = getUserById;
const updateUser = async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;
        const { data, error } = await supabase
            .from('profiles')
            .update(updates)
            .eq('id', id)
            .select()
            .single();
        if (error)
            throw error;
        res.json(data);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.updateUser = updateUser;
const suspendUser = async (req, res) => {
    try {
        const { id } = req.params;
        const { data, error } = await supabase
            .from('profiles')
            .update({ suspended: true, suspended_at: new Date().toISOString() })
            .eq('id', id)
            .select()
            .single();
        if (error)
            throw error;
        res.json({ message: 'User suspended successfully', user: data });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.suspendUser = suspendUser;
const unsuspendUser = async (req, res) => {
    try {
        const { id } = req.params;
        const { data, error } = await supabase
            .from('profiles')
            .update({ suspended: false, suspended_at: null })
            .eq('id', id)
            .select()
            .single();
        if (error)
            throw error;
        res.json({ message: 'User unsuspended successfully', user: data });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.unsuspendUser = unsuspendUser;
const deleteUser = async (req, res) => {
    try {
        const { id } = req.params;
        // Delete from auth.users (cascades to profiles)
        const { error } = await supabase.auth.admin.deleteUser(id);
        if (error)
            throw error;
        res.json({ message: 'User deleted successfully' });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.deleteUser = deleteUser;
// Property Management
const getProperties = async (req, res) => {
    try {
        const { page = 1, limit = 20, status, type, city, search, is_featured } = req.query;
        let query = supabase
            .from('properties')
            .select(`
                *,
                property_images(image_url),
                profiles!owner_id(first_name, last_name, email)
            `, { count: 'exact' });
        if (status)
            query = query.eq('status', status);
        if (type)
            query = query.eq('type', type);
        if (city)
            query = query.ilike('city', `%${city}%`);
        if (search)
            query = query.ilike('title', `%${search}%`);
        if (is_featured !== undefined)
            query = query.eq('is_featured', is_featured === 'true');
        const from = ((Number(page) - 1) * Number(limit));
        const to = from + Number(limit) - 1;
        query = query.range(from, to);
        const { data, error, count } = await query;
        if (error)
            throw error;
        res.json({
            properties: data,
            total: count,
            page: Number(page),
            limit: Number(limit),
            totalPages: Math.ceil((count || 0) / Number(limit))
        });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.getProperties = getProperties;
const updateProperty = async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;
        const { data, error } = await supabase
            .from('properties')
            .update(updates)
            .eq('id', id)
            .select()
            .single();
        if (error)
            throw error;
        res.json(data);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.updateProperty = updateProperty;
const deleteProperty = async (req, res) => {
    try {
        const { id } = req.params;
        const { error } = await supabase
            .from('properties')
            .delete()
            .eq('id', id);
        if (error)
            throw error;
        res.json({ message: 'Property deleted successfully' });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.deleteProperty = deleteProperty;
// Support Tickets
const getTickets = async (req, res) => {
    try {
        const { page = 1, limit = 20, status, priority, category } = req.query;
        let query = supabase
            .from('support_tickets')
            .select(`
                *,
                profiles!user_id(first_name, last_name, email),
                properties(title)
            `, { count: 'exact' });
        if (status)
            query = query.eq('status', status);
        if (priority)
            query = query.eq('priority', priority);
        if (category)
            query = query.eq('category', category);
        const from = ((Number(page) - 1) * Number(limit));
        const to = from + Number(limit) - 1;
        query = query.range(from, to).order('created_at', { ascending: false });
        const { data, error, count } = await query;
        if (error)
            throw error;
        res.json({
            tickets: data,
            total: count,
            page: Number(page),
            limit: Number(limit),
            totalPages: Math.ceil((count || 0) / Number(limit))
        });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.getTickets = getTickets;
const getTicketById = async (req, res) => {
    try {
        const { id } = req.params;
        const { data: ticket, error: ticketError } = await supabase
            .from('support_tickets')
            .select(`
                *,
                profiles!user_id(first_name, last_name, email),
                properties(title)
            `)
            .eq('id', id)
            .single();
        if (ticketError)
            throw ticketError;
        const { data: messages, error: messagesError } = await supabase
            .from('ticket_messages')
            .select(`
                *,
                profiles!sender_id(first_name, last_name)
            `)
            .eq('ticket_id', id)
            .order('created_at', { ascending: true });
        if (messagesError)
            throw messagesError;
        res.json({ ...ticket, messages });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.getTicketById = getTicketById;
const updateTicket = async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;
        const { data, error } = await supabase
            .from('support_tickets')
            .update(updates)
            .eq('id', id)
            .select()
            .single();
        if (error)
            throw error;
        res.json(data);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.updateTicket = updateTicket;
const addTicketMessage = async (req, res) => {
    try {
        const { id } = req.params;
        const { message, is_internal } = req.body;
        const sender_id = req.user.id;
        const { data, error } = await supabase
            .from('ticket_messages')
            .insert({
            ticket_id: id,
            sender_id,
            message,
            is_internal: is_internal || false
        })
            .select()
            .single();
        if (error)
            throw error;
        res.json(data);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.addTicketMessage = addTicketMessage;
// Subscriptions
const getSubscriptions = async (req, res) => {
    try {
        const { page = 1, limit = 20, plan, status } = req.query;
        let query = supabase
            .from('subscriptions')
            .select(`
                *,
                subscription_plans!plan_id(*)
            `, { count: 'exact' });
        if (plan)
            query = query.eq('plan_id', plan);
        if (status)
            query = query.eq('status', status);
        const from = ((Number(page) - 1) * Number(limit));
        const to = from + Number(limit) - 1;
        query = query.range(from, to);
        const { data, error, count } = await query;
        if (error)
            throw error;
        res.json({
            subscriptions: data,
            total: count,
            page: Number(page),
            limit: Number(limit),
            totalPages: Math.ceil((count || 0) / Number(limit))
        });
    }
    catch (error) {
        console.error('Error in getSubscriptions:', error);
        res.status(500).json({ error: error.message });
    }
};
exports.getSubscriptions = getSubscriptions;
const updateSubscription = async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;
        const { data, error } = await supabase
            .from('subscriptions')
            .update(updates)
            .eq('id', id)
            .select()
            .single();
        if (error)
            throw error;
        res.json(data);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.updateSubscription = updateSubscription;
const updateSubscriptionPlan = async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;
        const { data, error } = await supabase
            .from('subscription_plans')
            .update(updates)
            .eq('id', id)
            .select()
            .single();
        if (error)
            throw error;
        res.json(data);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.updateSubscriptionPlan = updateSubscriptionPlan;
const getSubscriptionPlans = async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('subscription_plans')
            .select('*')
            .order('price_monthly', { ascending: true });
        if (error)
            throw error;
        res.json(data);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.getSubscriptionPlans = getSubscriptionPlans;
// Analytics
const getAnalyticsOverview = async (req, res) => {
    try {
        const today = new Date().toISOString().split('T')[0];
        const thisMonth = new Date().toISOString().slice(0, 7) + '-01';
        // Get DAU - Mocked for now as RPC might be missing
        // const { data: dau } = await supabase.rpc('get_dau', { target_date: today });
        const dau = 0;
        // Get MAU - Mocked for now
        // const { data: mau } = await supabase.rpc('get_mau', { target_month: thisMonth });
        const mau = 0;
        // Get total users
        const { count: totalUsers } = await supabase
            .from('profiles')
            .select('*', { count: 'exact', head: true });
        // Get active properties
        const { count: activeProperties } = await supabase
            .from('properties')
            .select('*', { count: 'exact', head: true })
            .eq('status', 'active');
        // Get open tickets
        const { count: openTickets } = await supabase
            .from('support_tickets')
            .select('*', { count: 'exact', head: true })
            .eq('status', 'open');
        // Get revenue stats - Mocked
        // const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        // const { data: revenueStats } = await supabase.rpc('get_revenue_stats', {
        //     start_date: thirtyDaysAgo,
        //     end_date: today
        // });
        const revenueStats = [{}];
        // Get conversion stats - Mocked
        // const { data: conversionStats } = await supabase.rpc('get_conversion_stats');
        const conversionStats = [{}];
        res.json({
            dau: dau || 0,
            mau: mau || 0,
            totalUsers,
            activeProperties,
            openTickets,
            revenue: revenueStats?.[0] || {},
            conversion: conversionStats?.[0] || {}
        });
    }
    catch (error) {
        console.error('Error in getAnalyticsOverview:', error);
        res.status(500).json({ error: error.message });
    }
};
exports.getAnalyticsOverview = getAnalyticsOverview;
const getDAUData = async (req, res) => {
    try {
        // Mock data return
        res.json([]);
        /*
        const { days = 30 } = req.query;
        const endDate = new Date().toISOString().split('T')[0];
        const startDate = new Date(Date.now() - Number(days) * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

        const { data, error } = await supabase.rpc('get_dau_range', {
            start_date: startDate,
            end_date: endDate
        });

        if (error) throw error;

        res.json(data || []);
        */
    }
    catch (error) {
        console.error('Error in getDAUData:', error);
        res.status(500).json({ error: error.message });
    }
};
exports.getDAUData = getDAUData;
const getMAUData = async (req, res) => {
    try {
        // Mock data return
        res.json([]);
        /*
        const { months = 12 } = req.query;
        const endMonth = new Date().toISOString().slice(0, 7) + '-01';
        const startMonth = new Date(Date.now() - Number(months) * 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 7) + '-01';

        const { data, error } = await supabase.rpc('get_mau_range', {
            start_month: startMonth,
            end_month: endMonth
        });

        if (error) throw error;

        res.json(data || []);
        */
    }
    catch (error) {
        console.error('Error in getMAUData:', error);
        res.status(500).json({ error: error.message });
    }
};
exports.getMAUData = getMAUData;
// Sub-Admins
const getSubAdmins = async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('role', 'super_admin'); // Assuming sub-admins are also super_admins for now, or we need a new role
        if (error)
            throw error;
        res.json(data);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.getSubAdmins = getSubAdmins;
const createSubAdmin = async (req, res) => {
    try {
        const { email, password, first_name, last_name, admin_level, permissions } = req.body;
        // Create auth user
        const { data: authData, error: authError } = await supabase.auth.admin.createUser({
            email,
            password,
            email_confirm: true,
            user_metadata: {
                first_name,
                last_name,
                role: 'super_admin' // Defaulting to super_admin for now
            }
        });
        if (authError)
            throw authError;
        // Update profile to make them admin
        const { data, error } = await supabase
            .from('profiles')
            .update({
            role: 'super_admin', // Defaulting to super_admin for now
        })
            .eq('id', authData.user.id)
            .select()
            .single();
        if (error)
            throw error;
        res.json(data);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.createSubAdmin = createSubAdmin;
const updateSubAdmin = async (req, res) => {
    try {
        const { id } = req.params;
        const { admin_level, permissions } = req.body;
        const { data, error } = await supabase
            .from('profiles')
            .update({ role: admin_level }) // Assuming admin_level maps to role
            .eq('id', id)
            .select()
            .single();
        if (error)
            throw error;
        res.json(data);
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.updateSubAdmin = updateSubAdmin;
const deleteSubAdmin = async (req, res) => {
    try {
        const { id } = req.params;
        const { data, error } = await supabase
            .from('profiles')
            .update({ role: 'user' })
            .eq('id', id)
            .select()
            .single();
        if (error)
            throw error;
        res.json({ message: 'Sub-admin access removed', user: data });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.deleteSubAdmin = deleteSubAdmin;
// Audit Logs
const getAuditLogs = async (req, res) => {
    try {
        const { page = 1, limit = 50, admin_id, action, entity_type, start_date, end_date } = req.query;
        let query = supabase
            .from('audit_logs')
            .select(`
                *,
                profiles!admin_id(first_name, last_name, email)
            `, { count: 'exact' });
        if (admin_id)
            query = query.eq('admin_id', admin_id);
        if (action)
            query = query.eq('action', action);
        if (entity_type)
            query = query.eq('entity_type', entity_type);
        if (start_date)
            query = query.gte('created_at', start_date);
        if (end_date)
            query = query.lte('created_at', end_date);
        const from = ((Number(page) - 1) * Number(limit));
        const to = from + Number(limit) - 1;
        query = query.range(from, to).order('created_at', { ascending: false });
        const { data, error, count } = await query;
        if (error)
            throw error;
        res.json({
            logs: data,
            total: count,
            page: Number(page),
            limit: Number(limit),
            totalPages: Math.ceil((count || 0) / Number(limit))
        });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.getAuditLogs = getAuditLogs;
