"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticateUser = void 0;
const supabase_js_1 = require("@supabase/supabase-js");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY; // Or SERVICE_ROLE_KEY if needed for admin tasks
if (!supabaseUrl || !supabaseKey) {
    console.warn('Missing Supabase environment variables in backend');
}
const supabase = (0, supabase_js_1.createClient)(supabaseUrl || '', supabaseKey || '');
const authenticateUser = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
        return res.status(401).json({ error: 'No authorization header provided' });
    }
    const token = authHeader.split(' ')[1];
    if (!token) {
        return res.status(401).json({ error: 'Malformed authorization header' });
    }
    try {
        const { data: { user }, error } = await supabase.auth.getUser(token);
        if (error || !user) {
            return res.status(401).json({ error: 'Invalid or expired token' });
        }
        // Attach user to request object (need to extend Request type in real app, but using any for now or extending locally)
        req.user = user;
        next();
    }
    catch (err) {
        return res.status(500).json({ error: 'Internal server error during authentication' });
    }
};
exports.authenticateUser = authenticateUser;
